import * as THREE from 'three';
import { CHUNK_METERS, type MapProject } from '../domain/schema/mapSchema';
import { buildNightGlowMeshInSlices } from '../map/lighting/NightGlowMesh';
import {
  CHUNK_CULL_RADIUS_METERS,
  type PopulateV3SceneOptions,
  populateV3SceneGroup,
  type V3ChunkRenderEntry,
  type V3PreviewSceneCache,
} from '../map/V3SceneBuilder';

/** 注視点のチャンクと、その周辺を描画するための対象プロジェクト */
interface PreviewRequest {
  project: MapProject;
  cx: number;
  cy: number;
  wanted: Set<string>;
}

/**
 * 2つのチャンクキー集合が一致するか判定する
 * @param a 比較元の集合
 * @param b 比較先の集合
 * @returns 要素が完全一致すれば true
 */
function sameChunkKeys(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const key of a) if (!b.has(key)) return false;
  return true;
}

/** エディタ 3D プレビューのストリーミング動作オプション */
export interface EditorPreviewSceneOptions {
  /** ロード半径 (m)。省略時は CHUNK_CULL_RADIUS_METERS (380m) */
  loadRadiusMeters?: number;
  /** アンロード（保持）半径 (m)。省略時は loadRadiusMeters と同じ */
  unloadRadiusMeters?: number;
  /** チャンクごとに逐次コミットして手前から表示するか */
  progressive?: boolean;
}

/**
 * 中心が半径以内にあるチャンクの番号（1 軸分、小さい順）
 * @param count チャンクの数
 * @param at 注視点の座標 (m)
 * @param radiusMeters 対象半径 (m)
 * @returns チャンクの番号
 */
function nearbyChunkIndices(count: number, at: number, radiusMeters: number): number[] {
  const all = Array.from({ length: count }, (_, i) => i);
  return all.filter((i) => Math.abs((i + 0.5) * CHUNK_METERS - at) <= radiusMeters);
}

/**
 * 指定半径（チェビシェフ距離）以内のチャンクだけを列挙する
 * @param project 対象プロジェクト
 * @param x 注視点の X 座標 (m)
 * @param y 注視点の Y 座標 (m)
 * @param radiusMeters 対象半径 (m)
 * @returns 描画用メッシュの構築対象キー集合
 */
function nearbyChunkKeys(project: MapProject, x: number, y: number, radiusMeters: number): Set<string> {
  const columns = nearbyChunkIndices(project.spec.chunksX, x, radiusMeters);
  const rows = nearbyChunkIndices(project.spec.chunksY, y, radiusMeters);
  return new Set(rows.flatMap((cy) => columns.map((cx) => `${cx},${cy}`)));
}

/**
 * チャンク同士のチェビシェフ距離
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param focus 注視点のチャンク
 * @returns 距離 [チャンク]
 */
function chunkDistance(cx: number, cy: number, focus: PreviewRequest): number {
  return Math.max(Math.abs(cx - focus.cx), Math.abs(cy - focus.cy));
}

/**
 * チャンクキー配列を注視点チャンクからのチェビシェフ距離が近い順に並べる
 * @param keys チャンクキー集合
 * @param focus 注視点のチャンク
 * @returns 距離順のキー配列
 */
function sortKeysByDistance(keys: Iterable<string>, focus: PreviewRequest): string[] {
  const items = [...keys].map((key) => {
    const [cx, cy] = key.split(',').map(Number);
    return { key, distance: chunkDistance(cx, cy, focus) };
  });
  return items.sort((a, b) => a.distance - b.distance).map(({ key }) => key);
}

/**
 * シーンが参照するジオメトリとマテリアルを集める
 * @param group 調べるシーン
 * @param disposeInstances インスタンスのバッファも解放するか
 * @returns シーンのGPUリソース
 */
function previewResources(group: THREE.Group, disposeInstances = false) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  group.traverse((object) => {
    if (disposeInstances && object instanceof THREE.InstancedMesh) object.dispose();
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of [object.material].flat()) materials.add(material);
  });
  return { geometries, materials };
}

/**
 * 差し替えで外れたシーンから、そのシーンだけが使うGPUリソースを解放する
 * @param group 解放するシーン
 * @param retained 表示が続くシーン
 */
function releasePreviewGroup(group: THREE.Group, retained?: THREE.Group): void {
  const borderTexture = group.userData.worldBorderTexture as THREE.Texture | undefined;
  if (group.children.length === 0 && !borderTexture) {
    group.userData = {};
    return;
  }
  const { geometries, materials } = previewResources(group, true);
  const keep = retained && previewResources(retained);
  for (const geometry of geometries) if (!keep?.geometries.has(geometry)) geometry.dispose();
  for (const material of materials) if (!keep?.materials.has(material)) material.dispose();
  borderTexture?.dispose();
  group.clear();
  group.userData = {};
}

/** 編集中のマップから、注視点周辺の3Dプレビューを非同期に構築・差し替えする */
export class EditorPreviewScene {
  readonly group = new THREE.Group();
  private requested: PreviewRequest | null = null;
  private displayed: PreviewRequest | null = null;
  private work: Promise<void> | undefined;
  private active: AbortController | undefined;
  private loadedKeys = new Set<string>();
  private cache: V3PreviewSceneCache = {};
  private nightLighting = false;

  private readonly loadRadiusMeters: number;
  private readonly unloadRadiusMeters: number;
  private readonly progressive: boolean;

  /**
   * 共通シーンビルダーの描画設定と構築後の通知先を保持する
   * @param options 描画設定
   * @param onReady 新しいシーンの描画通知
   * @param sceneOptions ストリーミング半径や逐次コミット設定
   */
  constructor(
    private readonly options: PopulateV3SceneOptions,
    private readonly onReady: (group: THREE.Group) => void,
    sceneOptions: EditorPreviewSceneOptions = {},
  ) {
    this.loadRadiusMeters = sceneOptions.loadRadiusMeters ?? CHUNK_CULL_RADIUS_METERS;
    this.unloadRadiusMeters = Math.max(this.loadRadiusMeters, sceneOptions.unloadRadiusMeters ?? this.loadRadiusMeters);
    this.progressive = sceneOptions.progressive ?? false;
  }

  /**
   * 注視点周辺の表示範囲を更新する。可視チャンク集合が変わらない移動ではシーンを再構築しない
   * @param project 編集中のマップ
   * @param x 注視点の X 座標
   * @param y 注視点の Y 座標
   * @returns 新たに開始した構築処理
   */
  update(project: MapProject, x: number, y: number): Promise<void> | undefined {
    const cx = THREE.MathUtils.clamp(Math.floor(x / CHUNK_METERS), 0, project.spec.chunksX - 1);
    const cy = THREE.MathUtils.clamp(Math.floor(y / CHUNK_METERS), 0, project.spec.chunksY - 1);
    const wanted = nearbyChunkKeys(project, x, y, this.loadRadiusMeters);
    if (this.requested?.project === project && sameChunkKeys(this.requested.wanted, wanted)) {
      return undefined;
    }
    const currentProject = this.requested?.project ?? this.displayed?.project;
    if (currentProject && currentProject !== project) this.clear();
    this.requested = { project, cx, cy, wanted };
    this.active?.abort();
    if (this.work) return undefined;
    return this.startWork();
  }

  /**
   * 日没後にだけ照明メッシュを構築する。昼に戻ったら生成を中断する。
   * @param visible 照明が表示される時間帯か
   * @returns 構築処理
   */
  setNightLighting(visible: boolean): Promise<void> | undefined {
    const enabled = visible && this.options.nightLights === true;
    if (this.nightLighting === enabled) return this.work;
    this.nightLighting = enabled;
    if (!enabled && this.requested === this.displayed) this.active?.abort();
    return enabled && this.requested ? this.startWork() : undefined;
  }

  /** 3Dビューを一時的に閉じた際、キャッシュと表示済みメッシュを保ったまま進行中の構築だけを中断する */
  pause(): void {
    this.active?.abort();
    this.requested = this.displayed;
  }

  /** マップ更新や3Dビュー終了時に現在の表示と構築中の要求を破棄する */
  clear(): void {
    this.requested = null;
    this.displayed = null;
    this.active?.abort();
    this.loadedKeys.clear();
    this.cache = {};
    releasePreviewGroup(this.group);
  }

  /**
   * フレームに制御を返してから、未構築の地形と照明の処理を始める
   * @returns 実行中の処理
   */
  private startWork(): Promise<void> {
    this.work ??= new Promise<void>((resolve) => setTimeout(resolve, 0))
      .then(() => this.rebuild())
      .finally(() => {
        this.work = undefined;
      });
    return this.work;
  }

  /**
   * 範囲が連続して変化しても一度に1件だけ構築し、最新の要求だけを表示する
   * @returns 構築の完了
   */
  private async rebuild(): Promise<void> {
    while (this.requested) {
      const request = this.requested;
      this.active = new AbortController();
      const { signal } = this.active;
      await this.buildRequestedScene(request, signal);
      if (request === this.requested && (!signal.aborted || !this.nightLighting)) return;
    }
  }

  /**
   * 最新の範囲と時刻に必要なリソースを生成し、中断された要求を破棄する
   * @param request 最新の描画対象
   * @param signal 中断通知
   * @returns 範囲と照明の構築完了
   */
  private async buildRequestedScene(request: PreviewRequest, signal: AbortSignal): Promise<void> {
    try {
      if (request !== this.displayed) await this.updateRange(request, signal);
      if (this.nightLighting && !signal.aborted) await this.addNightLighting(request, signal);
    } catch (error) {
      if (signal.aborted) return;
      this.requested = null;
      throw error;
    }
  }

  /**
   * 範囲外のチャンクを解放しつつ、新しいチャンクだけを保持セットに加えて返す
   * @param request 最新の描画対象
   * @returns アンロード後に保持すべきキー集合
   */
  private computeRetainedKeys(request: PreviewRequest): Set<string> {
    if (this.unloadRadiusMeters <= this.loadRadiusMeters) return request.wanted;
    const x = (request.cx + 0.5) * CHUNK_METERS;
    const y = (request.cy + 0.5) * CHUNK_METERS;
    const keep = nearbyChunkKeys(request.project, x, y, this.unloadRadiusMeters);
    const retained = new Set(request.wanted);
    for (const key of this.loadedKeys) {
      if (keep.has(key)) retained.add(key);
    }
    return retained;
  }

  /**
   * 新しく範囲に入ったチャンクだけを構築し、最新の要求に対して取り付ける
   * @param request 最新の描画対象
   * @param signal パンやビュー終了による中断通知
   * @returns チャンク差し替えの完了
   */
  private async updateRange(request: PreviewRequest, signal: AbortSignal): Promise<void> {
    const { wanted } = request;
    const missing = new Set([...wanted].filter((key) => !this.loadedKeys.has(key)));
    const retained = this.computeRetainedKeys(request);
    if (this.progressive && missing.size > 0) {
      await this.updateRangeProgressive(request, missing, retained, signal);
      return;
    }
    await this.appendChunks(request, missing, retained, signal);
    this.displayed = request;
    this.onReady(this.group);
  }

  /**
   * 注視点に近いチャンクから1つずつ構築・即座にシーンへ反映する（パン途中でも手前のチャンクを失わない）
   * @param request 最新の描画対象
   * @param missing 未構築チャンクキー集合
   * @param retained 完了後に保持すべきキー集合
   * @param signal 中断通知
   */
  private async updateRangeProgressive(
    request: PreviewRequest,
    missing: Set<string>,
    retained: Set<string>,
    signal: AbortSignal,
  ): Promise<void> {
    for (const key of sortKeysByDistance(missing, request)) {
      signal.throwIfAborted();
      await this.appendChunks(request, new Set([key]), new Set([...this.loadedKeys, key]), signal);
      this.onReady(this.group);
    }
    this.commitRange(new THREE.Group(), retained, true);
    this.displayed = request;
  }

  /**
   * チャンクを構築して現在のシーンへ取り付け、保持しないチャンクを外す
   * @param request 最新の描画対象
   * @param keys 構築するチャンク（空なら外すだけ）
   * @param keep 取り付け後に保持するキー
   * @param signal 中断通知
   */
  private async appendChunks(
    request: PreviewRequest,
    keys: Set<string>,
    keep: Set<string>,
    signal: AbortSignal,
  ): Promise<void> {
    const append = this.displayed !== null || this.loadedKeys.size > 0;
    const next = new THREE.Group();
    try {
      if (keys.size > 0) {
        await populateV3SceneGroup(next, request.project, {
          ...this.options,
          chunkKeysFilter: keys,
          skipWorldBorder: append,
          preview: { cache: this.cache, append, signal },
        });
      }
      signal.throwIfAborted();
      this.commitRange(next, keep, append);
    } finally {
      releasePreviewGroup(next, this.group);
    }
  }

  /**
   * 重複チャンクと全域リソースを保持し、範囲外のチャンクを解放する
   * @param next 新しいチャンク用の一時シーン
   * @param wanted 取り付け後に保持するキー
   * @param append 既存シーンへの追加か
   */
  private commitRange(next: THREE.Group, wanted: Set<string>, append: boolean): void {
    const retired = new THREE.Group();
    const entries = this.chunkEntries().filter(({ cx, cy, group }) => {
      if (wanted.has(`${cx},${cy}`)) return true;
      retired.add(group);
      return false;
    });
    entries.push(...this.chunkEntries(next));
    if (!append) {
      this.group.userData = next.userData;
      next.userData = {};
    }
    this.group.userData.v3ChunkEntries = entries;
    if (next.children.length > 0) this.group.add(...next.children);
    this.loadedKeys = wanted;
    releasePreviewGroup(retired, this.group);
  }

  /**
   * 描画済みチャンクの照明を、注視点に近い順で追加する
   * @param request 現在の範囲
   * @param signal 中断通知
   * @returns 照明の構築完了
   */
  private async addNightLighting(request: PreviewRequest, signal: AbortSignal): Promise<void> {
    const entries = [...this.chunkEntries()].sort(
      (a, b) => chunkDistance(a.cx, a.cy, request) - chunkDistance(b.cx, b.cy, request),
    );
    for (const entry of entries) {
      if (signal.aborted) return;
      const glow = entry.nightGlow;
      if (!glow) continue;
      const mesh = await buildNightGlowMeshInSlices(glow.quads, glow.groundAt, signal);
      if (!mesh) return;
      if (signal.aborted) {
        mesh.geometry.dispose();
        return;
      }
      entry.group.add(mesh);
      entry.nightGlow = undefined;
      this.onReady(this.group);
    }
  }

  /**
   * 共通ビルダーが生成したチャンク一覧を取り出す
   * @param group 対象シーン
   * @returns 取り付け済みのチャンク一覧
   */
  private chunkEntries(group = this.group): V3ChunkRenderEntry[] {
    return (group.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
  }
}
