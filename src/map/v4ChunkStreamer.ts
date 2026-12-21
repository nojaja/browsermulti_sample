import type * as THREE from 'three';
import { assembleMapProjectFromV4, type V4MapChunkData, type V4MapMeta } from '../domain/map/v4ChunkArchive';
import { CHUNK_METERS } from '../domain/schema/mapSchema';
import {
  loadV4ChunkFromOpfs,
  loadV4ChunksInRangeFromOpfs,
  loadV4MetaFromOpfs,
  type OpfsMapScope,
} from './opfsMapStorage';
import {
  appendV3SceneChunks,
  CHUNK_CULL_RADIUS_METERS,
  disposeV3ChunkEntry,
  type PopulateV3SceneOptions,
  populateV3SceneGroup,
  updateV3SceneCulling,
  type V3ChunkRenderEntry,
  type V3StreamSceneCache,
} from './V3SceneBuilder';

/** V4ChunkSceneStreamer の設定オプション */
export interface V4ChunkStreamerOptions {
  /** OPFS からチャンクをロードする半径 (m)。既定 380m */
  loadRadiusMeters?: number;
  /** メモリ節約のためシーンからアンロードする半径 (m)。既定 650m */
  unloadRadiusMeters?: number;
  /** シーン構築オプション */
  sceneOptions?: PopulateV3SceneOptions;
  /** 新規チャンク追加時にシェーダやライト等を適用するフック */
  onChunksAdded?: (added: V3ChunkRenderEntry[]) => void;
}

/**
 * OPFS から規定範囲のチャンクのみを非同期ロードし、範囲外チャンクをアンロードするストリーマー
 */
export class V4ChunkSceneStreamer {
  private readonly worldGroup: THREE.Group;
  private readonly mapId: string;
  private readonly scope: OpfsMapScope;
  private readonly loadRadiusMeters: number;
  private readonly unloadRadiusMeters: number;
  private readonly sceneOptions: PopulateV3SceneOptions;
  private readonly onChunksAdded?: (added: V3ChunkRenderEntry[]) => void;

  private meta: V4MapMeta | null = null;
  private readonly loadedChunkData = new Map<string, V4MapChunkData>();
  private readonly attemptedKeys = new Set<string>();
  private readonly loadingKeys = new Set<string>();
  private pendingTasks: Promise<void>[] = [];
  private loadQueue: Promise<void> = Promise.resolve();
  private disposed = false;

  /**
   * ストリーマーを初期化する
   * @param worldGroup シーンのワールドグループ
   * @param mapId マップ ID
   * @param scope OPFS スコープ
   * @param options ストリーミング設定
   */
  constructor(
    worldGroup: THREE.Group,
    mapId: string,
    scope: OpfsMapScope = 'cache',
    options: V4ChunkStreamerOptions = {},
  ) {
    this.worldGroup = worldGroup;
    this.mapId = mapId;
    this.scope = scope;
    this.loadRadiusMeters = options.loadRadiusMeters ?? CHUNK_CULL_RADIUS_METERS;
    this.unloadRadiusMeters = options.unloadRadiusMeters ?? 650;
    this.sceneOptions = options.sceneOptions ?? {};
    this.onChunksAdded = options.onChunksAdded;
  }

  /**
   * 初期座標周辺の規定範囲チャンクを OPFS からロードし、初期 3D シーンを構築する
   * @param centerX 初期注目 X 座標 (m)
   * @param centerY 初期注目 Y 座標 (m)
   */
  async initAt(centerX: number, centerY: number): Promise<void> {
    const result = await loadV4ChunksInRangeFromOpfs(this.mapId, centerX, centerY, this.loadRadiusMeters, this.scope);
    if (!result || this.disposed) return;
    this.meta = result.meta;
    const filterKeys = new Set<string>();
    for (const chunk of result.chunks) {
      const key = `${chunk.cx},${chunk.cy}`;
      this.loadedChunkData.set(key, chunk);
      this.attemptedKeys.add(key);
      filterKeys.add(key);
    }
    const partialProject = assembleMapProjectFromV4(this.meta, result.chunks);
    await populateV3SceneGroup(this.worldGroup, partialProject, {
      ...this.sceneOptions,
      chunkKeysFilter: filterKeys,
      enableStreamCache: true,
    });
  }

  /**
   * 毎フレームの更新: 既存チャンクのカリングを更新し、規定範囲内の未ロードチャンクを OPFS からロード・範囲外をアンロードする
   * @param camX カメラ注目 X (m)
   * @param camY カメラ注目 Y (m)
   * @param elapsedSec 経過時間（秒）
   */
  update(camX: number, camY: number, elapsedSec: number): void {
    updateV3SceneCulling(this.worldGroup, camX, camY, elapsedSec);
    if (!this.meta || this.disposed) return;

    const entries = (this.worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
    const mountedKeys = new Set(entries.map((e) => `${e.cx},${e.cy}`));

    // 1. 範囲外チャンクのアンロード
    this.unloadOutOfRangeChunks(entries, camX, camY);

    // 2. 規定範囲内の未ロードチャンクを OPFS から直列非同期ロード
    const missingCoords = this.findMissingChunksInRange(camX, camY, mountedKeys);
    if (missingCoords.length > 0) {
      const task = this.loadQueue.then(() => this.loadAndMountChunks(missingCoords));
      this.loadQueue = task.catch(() => {});
      this.pendingTasks.push(task);
      void task.finally(() => {
        this.pendingTasks = this.pendingTasks.filter((t) => t !== task);
      });
    }
  }

  /**
   * 進行中の非同期チャンクロードがすべて完了するまで待機する（主にテスト用）
   */
  async waitForPendingLoads(): Promise<void> {
    while (this.pendingTasks.length > 0) {
      await Promise.all([...this.pendingTasks]);
    }
  }

  /**
   * 現在シーンにマウントされているチャンクキー一覧 (`"cx,cy"`) を返す
   * @returns チャンクキー配列
   */
  getLoadedChunkKeys(): string[] {
    const entries = (this.worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
    return entries.map((e) => `${e.cx},${e.cy}`);
  }

  /**
   * ストリーマーを破棄する
   */
  dispose(): void {
    this.disposed = true;
    this.loadedChunkData.clear();
    this.attemptedKeys.clear();
    this.loadingKeys.clear();
  }

  /**
   * 範囲外チャンクをワールドグループからアンロードする
   * @param entries 現在のチャンクエントリ配列
   * @param camX カメラ X (m)
   * @param camY カメラ Y (m)
   */
  private unloadOutOfRangeChunks(entries: V3ChunkRenderEntry[], camX: number, camY: number): void {
    const remaining: V3ChunkRenderEntry[] = [];
    const cache = this.worldGroup.userData.v3StreamCache as V3StreamSceneCache | undefined;
    let removed = false;
    for (const entry of entries) {
      const dist = Math.max(Math.abs(entry.centerX - camX), Math.abs(entry.centerY - camY));
      const key = `${entry.cx},${entry.cy}`;
      if (dist > this.unloadRadiusMeters) {
        this.worldGroup.remove(entry.group);
        disposeV3ChunkEntry(entry, cache?.standbyRoadObjects);
        this.loadedChunkData.delete(key);
        this.attemptedKeys.delete(key);
        removed = true;
      } else {
        remaining.push(entry);
      }
    }
    if (removed) {
      this.worldGroup.userData.v3ChunkEntries = remaining;
    }
  }

  /**
   * 範囲内の未ロードチャンク座標一覧を返す
   * @param camX カメラ注目 X (m)
   * @param camY カメラ注目 Y (m)
   * @param mountedKeys マウント済みチャンクキー集合
   * @returns 未ロードチャンク座標配列
   */
  private findMissingChunksInRange(
    camX: number,
    camY: number,
    mountedKeys: Set<string>,
  ): Array<{ cx: number; cy: number }> {
    if (!this.meta) return [];
    const minCx = Math.max(0, Math.floor((camX - this.loadRadiusMeters) / CHUNK_METERS));
    const maxCx = Math.min(this.meta.spec.chunksX - 1, Math.floor((camX + this.loadRadiusMeters) / CHUNK_METERS));
    const minCy = Math.max(0, Math.floor((camY - this.loadRadiusMeters) / CHUNK_METERS));
    const maxCy = Math.min(this.meta.spec.chunksY - 1, Math.floor((camY + this.loadRadiusMeters) / CHUNK_METERS));

    const missing: Array<{ cx: number; cy: number }> = [];
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        if (this.shouldQueueChunkLoad(cx, cy, camX, camY, mountedKeys)) {
          missing.push({ cx, cy });
          this.loadingKeys.add(`${cx},${cy}`);
        }
      }
    }
    return missing;
  }

  /**
   * 指定チャンクを新規ロード対象とすべきか判定する
   * @param cx チャンク X
   * @param cy チャンク Y
   * @param camX カメラ X (m)
   * @param camY カメラ Y (m)
   * @param mountedKeys マウント済みキー集合
   * @returns ロード対象なら true
   */
  private shouldQueueChunkLoad(cx: number, cy: number, camX: number, camY: number, mountedKeys: Set<string>): boolean {
    const key = `${cx},${cy}`;
    if (mountedKeys.has(key) || this.attemptedKeys.has(key) || this.loadingKeys.has(key)) return false;
    const centerX = (cx + 0.5) * CHUNK_METERS;
    const centerY = (cy + 0.5) * CHUNK_METERS;
    return Math.max(Math.abs(centerX - camX), Math.abs(centerY - camY)) <= this.loadRadiusMeters;
  }

  /**
   * 未ロードチャンクを OPFS から読み込みシーンへマウントする
   * @param coords チャンク座標配列
   */
  private async loadAndMountChunks(coords: Array<{ cx: number; cy: number }>): Promise<void> {
    try {
      const targetKeys = await this.fetchChunksFromOpfs(coords);
      if (!this.meta || this.disposed || targetKeys.size === 0) return;

      const partialProject = assembleMapProjectFromV4(this.meta, Array.from(this.loadedChunkData.values()));
      for (const key of targetKeys) {
        if (this.disposed) return;
        await this.mountSingleChunk(partialProject, key);
      }
    } finally {
      for (const { cx, cy } of coords) {
        const key = `${cx},${cy}`;
        this.attemptedKeys.add(key);
        this.loadingKeys.delete(key);
      }
    }
  }

  /**
   * OPFS から指定座標群のチャンクデータを読み込み、ロード済みキー集合を返す
   * @param coords チャンク座標配列
   * @returns 読み込めたチャンクキー集合
   */
  private async fetchChunksFromOpfs(coords: Array<{ cx: number; cy: number }>): Promise<Set<string>> {
    this.meta ??= await loadV4MetaFromOpfs(this.mapId, this.scope);
    if (!this.meta || this.disposed) return new Set();
    const loaded = await Promise.all(coords.map(({ cx, cy }) => loadV4ChunkFromOpfs(this.mapId, cx, cy, this.scope)));
    const targetKeys = new Set<string>();
    for (const chunk of loaded) {
      if (!chunk) continue;
      const key = `${chunk.cx},${chunk.cy}`;
      this.loadedChunkData.set(key, chunk);
      targetKeys.add(key);
    }
    return targetKeys;
  }

  /**
   * 1チャンク分をシーンへマウントし、完了後メインスレッドへフレームを譲る
   * @param partialProject 対象チャンクを含むプロジェクト
   * @param key チャンクキー (`"cx,cy"`)
   */
  private async mountSingleChunk(
    partialProject: ReturnType<typeof assembleMapProjectFromV4>,
    key: string,
  ): Promise<void> {
    const added = await appendV3SceneChunks(this.worldGroup, partialProject, new Set([key]), this.sceneOptions);
    if (!this.disposed && added.length > 0 && this.onChunksAdded) {
      this.onChunksAdded(added);
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
}
