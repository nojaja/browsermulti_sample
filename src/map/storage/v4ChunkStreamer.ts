import type * as THREE from 'three';
import { assembleMapProjectFromV4, type V4MapChunkData, type V4MapMeta } from '../../domain/map/v4ChunkArchive';
import { CHUNK_METERS, type MapProject } from '../../domain/schema/mapSchema';
import {
  appendV3SceneChunks,
  CHUNK_CULL_RADIUS_METERS,
  disposeV3ChunkEntry,
  type PopulateV3SceneOptions,
  populateV3SceneGroup,
  updateV3SceneCulling,
  type V3ChunkRenderEntry,
  type V3StreamSceneCache,
} from '../V3SceneBuilder';
import { loadV4ChunkFromOpfs, loadV4MetaFromOpfs, type OpfsMapScope } from './opfsMapStorage';

/** チャンクごとに分けて配信されるデータの、マップ全域分 */
export type WholeMapData = Pick<MapProject, 'terrainCells' | 'tileRoles' | 'objects'>;

/** チャンクの番号 */
interface ChunkCoord {
  cx: number;
  cy: number;
}

/** ワールド上の位置 [m] */
interface MapPoint {
  x: number;
  y: number;
}

/** 注目点とは別に読み込んでおく範囲（スポーンの寄りを始めるマップの中心など） */
export interface ExtraLoadArea extends MapPoint {
  /** 読み込み半径 (m。チャンク中心からのチェビシェフ距離) */
  radius: number;
}

/** 毎フレームの更新のオプション */
export interface V4ChunkUpdateView {
  /** 描く範囲の中心（省略時は注目点） */
  cullCenter?: MapPoint;
  /** 注目点の周りに加えて、読み込んだままにする範囲（無ければ null） */
  extraArea?: ExtraLoadArea | null;
}

/** V4ChunkSceneStreamer の設定オプション */
export interface V4ChunkStreamerOptions {
  /** OPFS からチャンクをロードする半径 (m)。既定 380m */
  loadRadiusMeters?: number;
  /** メモリ節約のためシーンからアンロードする半径 (m)。既定 650m */
  unloadRadiusMeters?: number;
  /**
   * マップ全域の地形・区画の用途・配置物。道路・沿道の飾り・街灯は最初に全域分を決めて使い回すため、
   * 省略すると未読み込みのチャンクを「高さ 0m の平地で、用途の指定が無い」ものとして扱い、
   * 車道が接地面とずれたり、空き地に日除け・のぼり旗が置かれたりする。
   */
  wholeMap?: WholeMapData;
  /** シーン構築オプション */
  sceneOptions?: PopulateV3SceneOptions;
  /** 新規チャンク追加時にシェーダやライト等を適用するフック */
  onChunksAdded?: (added: V3ChunkRenderEntry[]) => void;
}

/**
 * チャンクの中心から点までのチェビシェフ距離 [m]
 * @param entry チャンク
 * @param p 点
 * @returns 距離
 */
function chebyshevToEntry(entry: V3ChunkRenderEntry, p: MapPoint): number {
  return Math.max(Math.abs(entry.centerX - p.x), Math.abs(entry.centerY - p.y));
}

/**
 * マップ内で重ならないチャンクの通し番号（左上から行ごと）
 * @param meta マップのメタデータ
 * @param chunk チャンク
 * @returns 通し番号
 */
function chunkId(meta: V4MapMeta, chunk: ChunkCoord): number {
  return chunk.cy * meta.spec.chunksX + chunk.cx;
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
  private readonly wholeMap?: WholeMapData;
  private readonly sceneOptions: PopulateV3SceneOptions;
  private readonly onChunksAdded?: (added: V3ChunkRenderEntry[]) => void;

  private meta: V4MapMeta | null = null;
  /** 読み込んだチャンクのデータ（キーは chunkId） */
  private readonly loadedChunkData = new Map<number, V4MapChunkData>();
  /**
   * 読み込みを頼んだチャンク（読み込み中・読み込み済み・データが無かったもの。キーは chunkId）。
   * シーンから外したときに消し、また近づいたら読み込み直す。
   */
  private readonly requestedIds = new Set<number>();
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
    this.wholeMap = options.wholeMap;
    this.sceneOptions = options.sceneOptions ?? {};
    this.onChunksAdded = options.onChunksAdded;
  }

  /**
   * 初期座標周辺の規定範囲チャンクを OPFS からロードし、初期 3D シーンを構築する
   * @param centerX 初期注目 X 座標 (m)
   * @param centerY 初期注目 Y 座標 (m)
   * @param extraArea 追加で読み込む範囲（無ければ null）
   */
  async initAt(centerX: number, centerY: number, extraArea: ExtraLoadArea | null = null): Promise<void> {
    const meta = await loadV4MetaFromOpfs(this.mapId, this.scope);
    if (!meta || this.disposed) return;
    this.meta = meta;
    const filterKeys = await this.fetchChunksFromOpfs(
      meta,
      this.requestMissingChunks(meta, { x: centerX, y: centerY }, extraArea),
    );
    if (this.disposed) return;
    const partialProject = this.assemblePartialProject(meta);
    await populateV3SceneGroup(this.worldGroup, partialProject, {
      ...this.sceneOptions,
      chunkKeysFilter: filterKeys,
      enableStreamCache: true,
    });
  }

  /**
   * 毎フレームの更新: 既存チャンクのカリングを更新し、規定範囲内の未ロードチャンクを OPFS からロード・範囲外をアンロードする
   * @param focus 注目点（この周りを読み込む）
   * @param elapsedSec 経過時間（秒）
   * @param view 描く範囲の中心と、追加で読み込む範囲
   */
  update(focus: MapPoint, elapsedSec: number, view: V4ChunkUpdateView = {}): void {
    const { cullCenter = focus, extraArea = null } = view;
    updateV3SceneCulling(this.worldGroup, cullCenter.x, cullCenter.y, elapsedSec);
    const { meta } = this;
    if (!meta || this.disposed) return;

    // 1. 範囲外チャンクのアンロード
    this.unloadOutOfRangeChunks(meta, focus, extraArea);

    // 2. 規定範囲内の未ロードチャンクを OPFS から直列非同期ロード
    const missingCoords = this.requestMissingChunks(meta, focus, extraArea);
    if (missingCoords.length === 0) return;
    this.loadQueue = this.loadQueue
      .then(() => this.loadAndMountChunks(meta, missingCoords))
      .catch((error: unknown) => console.error('[V4ChunkSceneStreamer] チャンクを読み込めませんでした', error));
  }

  /**
   * ここまでに頼んだチャンクロードがすべて終わるまで待機する（主にテスト用）
   * @returns 読み込みの完了
   */
  waitForPendingLoads(): Promise<void> {
    return this.loadQueue;
  }

  /**
   * 現在シーンにマウントされているチャンクキー一覧 (`"cx,cy"`) を返す
   * @returns チャンクキー配列
   */
  getLoadedChunkKeys(): string[] {
    return this.mountedEntries().map((e) => `${e.cx},${e.cy}`);
  }

  /**
   * ストリーマーを破棄する
   */
  dispose(): void {
    this.disposed = true;
    this.loadedChunkData.clear();
  }

  /**
   * シーンに置いてあるチャンクの一覧（シーンが持つ配列そのもの）
   * @returns チャンクエントリの配列
   */
  private mountedEntries(): V3ChunkRenderEntry[] {
    return (this.worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
  }

  /**
   * 範囲外チャンクをワールドグループからアンロードする。
   * 一覧の配列はその場で詰める（チャンクを作っている途中の処理が同じ配列へ追加するため、作り直すと解放した分が一覧に戻る）。
   * @param meta マップのメタデータ
   * @param focus 注目点
   * @param extraArea 解放せずに残す範囲（無ければ null）
   */
  private unloadOutOfRangeChunks(meta: V4MapMeta, focus: MapPoint, extraArea: ExtraLoadArea | null): void {
    const entries = this.mountedEntries();
    let kept = 0;
    for (const entry of entries) {
      const isInExtra = extraArea !== null && chebyshevToEntry(entry, extraArea) <= extraArea.radius;
      if (isInExtra || chebyshevToEntry(entry, focus) <= this.unloadRadiusMeters) entries[kept++] = entry;
      else this.unloadChunk(meta, entry);
    }
    entries.length = kept;
  }

  /**
   * チャンク 1 つをシーンから外して解放する
   * @param meta マップのメタデータ
   * @param entry 解放するチャンク
   */
  private unloadChunk(meta: V4MapMeta, entry: V3ChunkRenderEntry): void {
    const cache = this.worldGroup.userData.v3StreamCache as V3StreamSceneCache | undefined;
    const id = chunkId(meta, entry);
    this.worldGroup.remove(entry.group);
    disposeV3ChunkEntry(entry, cache?.standbyRoadObjects);
    this.loadedChunkData.delete(id);
    this.requestedIds.delete(id);
  }

  /**
   * 読み込む範囲（注目点の周り ＋ 追加の範囲）のうち、まだ頼んでいないチャンクを返し、頼んだことにする
   * @param meta マップのメタデータ
   * @param focus 注目点
   * @param extraArea 追加の範囲（無ければ null）
   * @returns これから読み込むチャンク（重複なし）
   */
  private requestMissingChunks(meta: V4MapMeta, focus: MapPoint, extraArea: ExtraLoadArea | null): ChunkCoord[] {
    const missing: ChunkCoord[] = [];
    this.collectMissingChunks(meta, focus, this.loadRadiusMeters, missing);
    if (extraArea) this.collectMissingChunks(meta, extraArea, extraArea.radius, missing);
    return missing;
  }

  /**
   * 中心が点から半径以内（チェビシェフ距離。表示判定と同じ物差し）にある、まだ頼んでいないチャンクを加える。
   * 毎フレーム呼ばれるので、頼み済みのチャンクにはオブジェクトも文字列も作らない。
   * @param meta マップのメタデータ
   * @param at 範囲の中心
   * @param radius 半径 [m]
   * @param out 書き込み先
   */
  private collectMissingChunks(meta: V4MapMeta, at: MapPoint, radius: number, out: ChunkCoord[]): void {
    for (let cy = 0; cy < meta.spec.chunksY; cy++) {
      if (Math.abs((cy + 0.5) * CHUNK_METERS - at.y) > radius) continue;
      for (let cx = 0; cx < meta.spec.chunksX; cx++) {
        const id = cy * meta.spec.chunksX + cx;
        if (Math.abs((cx + 0.5) * CHUNK_METERS - at.x) > radius || this.requestedIds.has(id)) continue;
        this.requestedIds.add(id);
        out.push({ cx, cy });
      }
    }
  }

  /**
   * 未ロードチャンクを OPFS から読み込みシーンへマウントする
   * @param meta マップのメタデータ
   * @param coords チャンク座標配列
   */
  private async loadAndMountChunks(meta: V4MapMeta, coords: ChunkCoord[]): Promise<void> {
    if (this.disposed) return;
    const targetKeys = await this.fetchChunksFromOpfs(meta, coords);
    const partialProject = this.assemblePartialProject(meta);
    for (const key of targetKeys) {
      if (this.disposed) return;
      await this.mountSingleChunk(partialProject, key);
    }
  }

  /**
   * 読み込み済みのチャンクからプロジェクトを組み立てる
   * 道路・接地面・沿道の飾りは最初に全域分を作って使い回すため、渡されていれば全域のデータを使う。
   * @param meta マップのメタデータ
   * @returns 読み込み済みの範囲のプロジェクト
   */
  private assemblePartialProject(meta: V4MapMeta): MapProject {
    const project = assembleMapProjectFromV4(meta, Array.from(this.loadedChunkData.values()));
    if (!this.wholeMap) return project;
    const { terrainCells, tileRoles, objects } = this.wholeMap;
    return { ...project, terrainCells, tileRoles, objects };
  }

  /**
   * OPFS から指定座標群のチャンクデータを読み込み、ロード済みキー集合を返す
   * @param meta マップのメタデータ
   * @param coords チャンク座標配列
   * @returns 読み込めたチャンクキー集合
   */
  private async fetchChunksFromOpfs(meta: V4MapMeta, coords: ChunkCoord[]): Promise<Set<string>> {
    const loaded = await Promise.all(coords.map(({ cx, cy }) => loadV4ChunkFromOpfs(this.mapId, cx, cy, this.scope)));
    const targetKeys = new Set<string>();
    for (const chunk of loaded) {
      if (!chunk) continue;
      this.loadedChunkData.set(chunkId(meta, chunk), chunk);
      targetKeys.add(`${chunk.cx},${chunk.cy}`);
    }
    return targetKeys;
  }

  /**
   * 1チャンク分をシーンへマウントし、完了後メインスレッドへフレームを譲る
   * @param partialProject 対象チャンクを含むプロジェクト
   * @param key チャンクキー (`"cx,cy"`)
   */
  private async mountSingleChunk(partialProject: MapProject, key: string): Promise<void> {
    const added = await appendV3SceneChunks(this.worldGroup, partialProject, new Set([key]), this.sceneOptions);
    if (!this.disposed && added.length > 0) this.onChunksAdded?.(added);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
}
