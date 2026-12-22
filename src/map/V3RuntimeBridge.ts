import {
  buildProceduralEnvironment,
  buildRoadNetworkGeometry,
  buildRoundedBarrelPolygon,
  buildTerrainChunkMeshVertices,
  collectTrafficSignalJunctions,
  computeViaductCrossingRaises,
  evaluateEdgeCenterline,
  getProjectTerrainSurface,
  normalizeViaductHeight,
  type ProceduralEnvironmentResult,
  type RailTrack,
  type RailTrackPoint,
  resolveWorldObjects,
  type TerrainSurface,
  viaductCrossingRaiseAt,
} from '../domain/index';
import {
  buildGroundCarriagewayMask,
  buildProjectDualWaterCells,
  collectRetainingWalls,
  generateProceduralEnvironment,
  type RetainingWallDescriptor,
} from '../domain/placement/proceduralStructures';
import { collectStationSites, type RailPath } from '../domain/rail/trainStations';
import { SCRAMBLE_SIGNAL_CYCLE_SEC, SIGNAL_CYCLE_SEC } from '../domain/road/signalTiming';
import type { ViaductDeckOutline, ViaductPillarBox } from '../domain/road/viaductStructure';
import {
  CHUNK_METERS,
  type ChunkSummary,
  type MapEdge,
  type MapNode,
  type MapProject,
  projectPlayableBounds,
  REGION_CHUNKS,
} from '../domain/schema/mapSchema';
import { compileCityMap, pointInPolygon } from './MapCompiler';
import { getCatalogMapHash, type MapId } from './MapSpecs';
import {
  BIOME_LIST,
  type BiomeId,
  type BiomeSpawnConfig,
  type BuildingCollisionBox,
  type CityMapData,
  ELEVATION_STEP_METERS,
  type ElevatedNetwork,
  type ElevationLevel,
  MAP_TILE_SIZE_METERS,
  TileType,
  type TopologyAnchor,
  type TopologyData,
  type TopologyRoad,
  type TopologyZone,
  type WeaponId,
} from './MapTypes';
import {
  extractTarGzToOpfs,
  hasOpfsMap,
  loadFullProjectFromOpfs,
  loadV4MetaFromOpfs,
  type OpfsMapScope,
} from './opfsMapStorage';

export type ChunkRingState = 'active' | 'visual' | 'summary_only';

export interface AbstractLoopNpc {
  id: string;
  kind: 'bus' | 'train';
  edgeId: string;
  t: number;
  speedMps: number;
  materialized: boolean;
}

/**
 * 3段階ロードリング (Active 3x3 / Visual 5x5 / Summary Only) とリージョン LRU キャッシュ管理
 */
export class RegionStreamManager {
  private readonly maxCachedRegions: number;
  /** 最近使った順（挿入順）に並ぶリージョンキー。先頭が最も古い */
  private readonly regionLru = new Set<string>();
  private readonly summaries = new Map<string, ChunkSummary>();
  private playerCx = 0;
  private playerCy = 0;

  /**
   * @param options キャッシュするリージョン数の上限（1 以上）
   * @param options.maxCachedRegions キャッシュするリージョン数の上限
   */
  constructor(options: { maxCachedRegions: number }) {
    if (options.maxCachedRegions < 1) {
      throw new Error('RegionStreamManager: maxCachedRegions must be >= 1');
    }
    this.maxCachedRegions = options.maxCachedRegions;
  }

  /**
   * プレイヤー位置を更新し、周囲 5x5 チャンクを含むリージョンを LRU の先頭へ移す
   * @param worldX ワールド X
   * @param worldY ワールド Y
   */
  updatePlayerPosition(worldX: number, worldY: number): void {
    this.playerCx = Math.floor(worldX / CHUNK_METERS);
    this.playerCy = Math.floor(worldY / CHUNK_METERS);

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const cx = this.playerCx + dx;
        const cy = this.playerCy + dy;
        if (cx < 0 || cy < 0) continue;
        const rx = Math.floor(cx / REGION_CHUNKS);
        const ry = Math.floor(cy / REGION_CHUNKS);
        this.touchRegion(`${rx}_${ry}`);
      }
    }
  }

  /**
   * リージョンを最近使ったものとして末尾へ移し、上限を超えたら最も古いリージョンを 1 つ捨てる
   *
   * 1 回の呼び出しで増えるのは高々 1 件のため、追い出しも 1 件で上限内に収まる（ループ不要）。
   * @param key リージョンキー（"rx_ry"）
   */
  private touchRegion(key: string): void {
    this.regionLru.delete(key);
    this.regionLru.add(key);
    if (this.regionLru.size <= this.maxCachedRegions) return;
    const [oldestKey] = this.regionLru;
    this.regionLru.delete(oldestKey);
  }

  /**
   * チャンクのロードリング状態
   * @param cx チャンク X
   * @param cy チャンク Y
   * @returns active（3x3）/ visual（5x5）/ summary_only
   */
  getChunkRingState(cx: number, cy: number): ChunkRingState {
    const dx = Math.abs(cx - this.playerCx);
    const dy = Math.abs(cy - this.playerCy);
    if (dx <= 1 && dy <= 1) return 'active';
    if (dx <= 2 && dy <= 2) return 'visual';
    return 'summary_only';
  }

  /**
   * @returns キャッシュ中のリージョンキー（古い順）
   */
  getLoadedRegionKeys(): string[] {
    return Array.from(this.regionLru);
  }

  /**
   * チャンクの要約を登録する
   * @param summary チャンク要約
   */
  setChunkSummary(summary: ChunkSummary): void {
    this.summaries.set(`${summary.cx}_${summary.cy}`, summary);
  }

  /**
   * @param cx チャンク X
   * @param cy チャンク Y
   * @returns チャンク要約（未登録なら undefined）
   */
  getChunkSummary(cx: number, cy: number): ChunkSummary | undefined {
    return this.summaries.get(`${cx}_${cy}`);
  }

  /**
   * 未ロード中に経過したティック数と混雑度を返し、要約の最終更新ティックを進める
   * @param cx チャンク X
   * @param cy チャンク Y
   * @param currentTick 現在のティック
   * @returns 経過ティック数と混雑度
   */
  evaluateDelayedEvents(
    cx: number,
    cy: number,
    currentTick: number,
  ): { elapsedTicks: number; congestionFactor: number } {
    const summary = this.summaries.get(`${cx}_${cy}`);
    if (!summary) {
      throw new Error(`ChunkSummary not found for (${cx}, ${cy})`);
    }
    const elapsedTicks = Math.max(0, currentTick - summary.lastUpdatedTick);
    summary.lastUpdatedTick = currentTick;
    return {
      elapsedTicks,
      congestionFactor: summary.congestionFactor,
    };
  }
}

/**
 * 非ロードチャンクでの周回 NPC（路線バス・電車）の抽象化運行マネージャ
 */
export class AbstractNpcRunner {
  private readonly edgeMap = new Map<string, MapEdge>();
  private readonly npcs = new Map<string, AbstractLoopNpc>();

  /**
   * @param edges 周回 NPC が走れるエッジ
   */
  constructor(edges: MapEdge[]) {
    for (const e of edges) {
      this.edgeMap.set(e.id, e);
    }
  }

  /**
   * 周回 NPC を登録する（未知のエッジなら例外）
   * @param npc 周回 NPC
   */
  registerLoopNpc(npc: AbstractLoopNpc): void {
    if (!this.edgeMap.has(npc.edgeId)) {
      throw new Error(`AbstractNpcRunner: unknown edgeId ${npc.edgeId}`);
    }
    this.npcs.set(npc.id, { ...npc });
  }

  /**
   * 周回位置を進め、いるチャンクがロード中かどうかで実体化の有無を決める
   * @param dtSec 経過秒
   * @param isChunkLoaded チャンクがロード中か
   */
  step(dtSec: number, isChunkLoaded: (cx: number, cy: number) => boolean): void {
    const defaultEdgeLength = CHUNK_METERS;
    for (const npc of this.npcs.values()) {
      const deltaT = (npc.speedMps * dtSec) / defaultEdgeLength;
      npc.t = (npc.t + deltaT) % 1;
      const approxCx = Math.floor((npc.t * defaultEdgeLength) / CHUNK_METERS);
      npc.materialized = isChunkLoaded(approxCx, 0);
    }
  }

  /**
   * @param id NPC ID
   * @returns 周回 NPC（未登録なら undefined）
   */
  getNpc(id: string): AbstractLoopNpc | undefined {
    return this.npcs.get(id);
  }
}

/**
 * 走行サーフェス／高度バンドに基づく多層物理コリジョン判定
 * @param bandA エンティティ A の高度バンド
 * @param bandB エンティティ B の高度バンド
 * @returns 同じバンドなら衝突する
 */
export function canEntitiesCollideByLayer(bandA: number, bandB: number): boolean {
  return bandA === bandB;
}

/**
 * 別タブのマップエディタから BroadcastChannel 経由でプレビュー更新を受信する
 * @param channelName チャンネル名
 * @param onUpdate 更新を受け取ったときの処理
 * @returns 受信を止める関数
 */
export function receiveEditorPreviewSync(
  channelName: string,
  onUpdate: (payload: {
    project: MapProject;
    focusCx: number;
    focusCy: number;
    focusX?: number;
    focusY?: number;
  }) => void,
): () => void {
  if (typeof BroadcastChannel === 'undefined') {
    throw new Error('BroadcastChannel is not available in this environment');
  }
  const channel = new BroadcastChannel(channelName);
  /**
   * エディタからのメッセージのうち MAP_PREVIEW_UPDATE だけを通知する
   * @param event メッセージ
   */
  channel.onmessage = (event: MessageEvent) => {
    const data = event.data as
      | { type?: string; project?: MapProject; focusCx?: number; focusCy?: number; focusX?: number; focusY?: number }
      | undefined;
    if (data?.type === 'MAP_PREVIEW_UPDATE' && data.project) {
      // focusX / focusY はワールド座標の注目点（撮影スクリプト用。エディタはチャンク座標だけを送る）
      onUpdate({
        project: data.project,
        focusCx: data.focusCx ?? 0,
        focusCy: data.focusCy ?? 0,
        focusX: data.focusX,
        focusY: data.focusY,
      });
    }
  };
  return () => {
    channel.close();
  };
}

const DRAFT_STORE_NAME = 'drafts';
const DRAFT_KEY = 'current_project';

/**
 * IndexedDB リクエストの Promise 化
 * @param req IndexedDB リクエスト
 * @param errorMessage 失敗時に error が無い場合のメッセージ
 * @returns リクエスト結果で解決する Promise
 */
function requestToPromise<T>(req: IDBRequest<T>, errorMessage: string): Promise<T> {
  return new Promise((resolve, reject) => {
    /** 成功時に結果で解決する */
    req.onsuccess = () => {
      resolve(req.result);
    };
    /** 失敗時にエラーで棄却する */
    req.onerror = () => {
      reject(req.error ?? new Error(errorMessage));
    };
  });
}

/**
 * ドラフト保存用 IndexedDB を開き、ストアが無ければ作成する
 * @param dbName データベース名
 * @returns 開いたデータベース
 */
function openDraftDb(dbName: string): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB is not available in this environment');
  }
  const req = indexedDB.open(dbName, 1);
  /** 初回作成時にドラフトストアを用意する */
  req.onupgradeneeded = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains(DRAFT_STORE_NAME)) {
      db.createObjectStore(DRAFT_STORE_NAME);
    }
  };
  return requestToPromise(req, 'Failed to open IndexedDB');
}

/**
 * 編集中プロジェクトを IndexedDB のドラフトとして保存する
 * @param project 保存するマッププロジェクト
 * @param dbName データベース名
 */
export async function saveEditorDraftToIndexedDb(project: MapProject, dbName = 'map-editor-drafts'): Promise<void> {
  const db = await openDraftDb(dbName);
  try {
    const store = db.transaction(DRAFT_STORE_NAME, 'readwrite').objectStore(DRAFT_STORE_NAME);
    await requestToPromise(store.put(structuredClone(project), DRAFT_KEY), 'Failed to save draft');
  } finally {
    db.close();
  }
}

/**
 * IndexedDB に保存したエディタドラフトを読み込む
 * @param dbName データベース名
 * @returns 保存済みプロジェクト（無い場合は null）
 */
export async function loadEditorDraftFromIndexedDb(dbName = 'map-editor-drafts'): Promise<MapProject | null> {
  const db = await openDraftDb(dbName);
  try {
    const store = db.transaction(DRAFT_STORE_NAME, 'readonly').objectStore(DRAFT_STORE_NAME);
    const result = await requestToPromise(store.get(DRAFT_KEY), 'Failed to load draft');
    return (result as MapProject | undefined) ?? null;
  } finally {
    db.close();
  }
}

export interface PreviewSceneDescriptor {
  terrainVertices: Float32Array[];
  roadVertices: Float32Array;
  sidewalkVertices: Float32Array;
  lineVertices: Float32Array;
  decalVertices: Float32Array;
  /** 東京らしい白い路面標示（visual_update_daytime_tokyo_spec §4.2） */
  markingVertices: Float32Array;
  /** 路面の色付き層（同 §4.4） */
  tintVertices: Float32Array;
  tintColors: Float32Array;
  /** 中央分離帯の植栽帯（同 §4.3） */
  planterVertices: Float32Array;
  planterColors: Float32Array;
  railSleeperVertices?: Float32Array;
  railTrackVertices?: Float32Array;
  viaductPillarCapVertices?: Float32Array;
  viaductStructureVertices: Float32Array;
  /** 高架の床版の外形（桁の縞の影と高架下の判定。visual_update_daytime_tokyo_spec §7.5） */
  viaductDecks: ViaductDeckOutline[];
  /** 高架の橋脚（橋脚の影。visual_update_daytime_tokyo_spec §7.5） */
  viaductPillars: ViaductPillarBox[];
  crosswalkDecals: Array<{ kind: string; x: number; y: number; z: number; angle: number; width?: number }>;
  pickupMarkers: Array<{ id: string; kind: string; x: number; y: number; z: number }>;
  proceduralEnv: ProceduralEnvironmentResult;
}

/**
 * 配置オブジェクトのワールド標高 Z を解決する
 * @param project マッププロジェクト
 * @param obj 配置オブジェクト
 * @param hasTerrain 地形セルがあるか
 * @param surface 事前計算済みの地形表面（任意）
 * @returns 標高 (m)
 */
function resolveObjectZ(
  project: MapProject,
  obj: ReturnType<typeof resolveWorldObjects>[number],
  hasTerrain: boolean,
  surface?: TerrainSurface,
): number {
  if (obj.heightMode === 'manual' || !hasTerrain || project.precomputed?.objectZPrebaked) return obj.z;
  return (surface ?? getProjectTerrainSurface(project)).meshHeightAt(obj.x, obj.y);
}

/**
 * ワールドオブジェクトのうちアイテム位置マーカーを収集する
 * @param project マッププロジェクト
 * @param surface 事前計算済みの地形表面（任意）
 * @returns アイテム配置位置マーカー
 */
function collectPickupMarkers(project: MapProject, surface?: TerrainSurface): PreviewSceneDescriptor['pickupMarkers'] {
  const pickupMarkers: PreviewSceneDescriptor['pickupMarkers'] = [];
  const hasTerrain = project.terrainCells.length > 0;
  for (const obj of resolveWorldObjects(project)) {
    if (!obj.kind.startsWith('pickup')) continue;
    const resolvedZ = resolveObjectZ(project, obj, hasTerrain, surface);
    pickupMarkers.push({ id: obj.id, kind: obj.kind, x: obj.x, y: obj.y, z: resolvedZ });
  }
  return pickupMarkers;
}

/**
 * 全チャンクの地形メッシュ
 * @param project マッププロジェクト
 * @param surface 地形表面（地形セルが空なら undefined = 平坦）
 * @param chunkKeysFilter 構築対象チャンクキー集合
 * @returns チャンク（行優先）ごとの頂点
 */
function chunkTerrainVertices(
  project: MapProject,
  surface: TerrainSurface | undefined,
  chunkKeysFilter?: Set<string>,
): Float32Array[] {
  const out: Float32Array[] = [];
  const { chunksX, chunksY } = project.spec;
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      if (chunkKeysFilter && !chunkKeysFilter.has(`${cx},${cy}`)) {
        out.push(new Float32Array(0));
      } else {
        out.push(buildTerrainChunkMeshVertices(project, cx, cy, surface));
      }
    }
  }
  return out;
}

/** 同じ編集内容で再利用できる道路・水面・車道マスク・擁壁の記述子 */
export interface PreviewDescriptorCache {
  geometry?: ReturnType<typeof buildRoadNetworkGeometry>;
  water?: ReturnType<typeof buildProjectDualWaterCells>;
  carriagewayMask?: ReturnType<typeof buildGroundCarriagewayMask>;
  retainingWalls?: RetainingWallDescriptor[];
}

/**
 * 実ゲームプレビュー用の 25m 地形・4レイヤー道路・建物・アイテム配置記述子を生成する
 * @param project マッププロジェクト
 * @param chunkKeysFilter 構築対象チャンクキー集合（省略時は全チャンク）
 * @returns シーン記述子
 */
export function buildPreviewSceneDescriptor(
  project: MapProject,
  chunkKeysFilter?: Set<string>,
): PreviewSceneDescriptor {
  const proceduralEnv = buildProceduralEnvironment(project, { chunkKeysFilter });
  return collectSceneDescriptor(project, proceduralEnv, chunkKeysFilter);
}

/**
 * 編集プレビューの環境をチャンクごとに生成し、入力処理に制御を返す
 * @param project マッププロジェクト
 * @param chunkKeysFilter 構築対象チャンク
 * @param cache 編集内容が変わるまで使う道路と水面のキャッシュ
 * @param yieldToMain スライスを終了して中断の有無を確認する処理
 * @returns シーン記述子
 */
export async function buildPreviewSceneDescriptorInSlices(
  project: MapProject,
  chunkKeysFilter: Set<string> | undefined,
  cache: PreviewDescriptorCache,
  yieldToMain: () => Promise<void>,
): Promise<PreviewSceneDescriptor> {
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  cache.water ??= buildProjectDualWaterCells(project);
  await yieldToMain();
  cache.carriagewayMask ??= buildGroundCarriagewayMask(project, surface);
  await yieldToMain();
  cache.retainingWalls ??= collectRetainingWalls(project, surface);
  await yieldToMain();
  const iterator = generateProceduralEnvironment(project, {
    chunkKeysFilter,
    cachedSurface: surface,
    cachedDualWaterCells: cache.water,
    cachedCarriagewayMask: cache.carriagewayMask,
    skipGlobalWaterAndWalls: true,
  });
  let step = iterator.next();
  while (!step.done) {
    await yieldToMain();
    step = iterator.next();
  }
  const env = step.value;
  if (cache.retainingWalls.length > 0) env.retainingWalls = cache.retainingWalls.slice();
  return collectSceneDescriptor(project, env, chunkKeysFilter, cache);
}

/**
 * 生成した環境と道路・地形を共通のシーン記述子へまとめる
 * @param project マッププロジェクト
 * @param proceduralEnv 生成済みの環境
 * @param chunkKeysFilter 構築対象チャンク
 * @param roadCache 編集プレビューの道路キャッシュ
 * @returns シーン記述子
 */
function collectSceneDescriptor(
  project: MapProject,
  proceduralEnv: ProceduralEnvironmentResult,
  chunkKeysFilter?: Set<string>,
  roadCache?: PreviewDescriptorCache,
): PreviewSceneDescriptor {
  // 地形メッシュ・道路・配置は同じ地形表面（地上道路の道路帯で崖をスロープ化したもの）を参照する
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  const terrainVertices = chunkTerrainVertices(project, surface, chunkKeysFilter);
  const road =
    roadCache?.geometry ??
    buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX, surface);
  if (roadCache) roadCache.geometry = road;
  if (road.retainingWalls.length > 0) {
    proceduralEnv.retainingWalls.push(...road.retainingWalls);
  }
  const pickupMarkers = collectPickupMarkers(project, surface);
  return {
    terrainVertices,
    roadVertices: road.layer1RoadVertices,
    sidewalkVertices: road.layer1SidewalkVertices,
    lineVertices: road.layer2LineVertices,
    decalVertices: road.layer3DecalVertices,
    markingVertices: road.layer3MarkingVertices,
    tintVertices: road.layer3TintVertices,
    tintColors: road.layer3TintColors,
    planterVertices: road.medianPlanterVertices,
    planterColors: road.medianPlanterColors,
    railSleeperVertices: road.railSleeperVertices,
    railTrackVertices: road.railTrackVertices,
    viaductPillarCapVertices: road.viaductPillarCapVertices,
    viaductStructureVertices: road.viaductStructureVertices,
    viaductDecks: road.viaductDecks,
    viaductPillars: road.viaductPillars,
    crosswalkDecals: road.layer3DecalPlacements,
    pickupMarkers,
    proceduralEnv,
  };
}

const v3ProjectCache = new Map<string, MapProject>();
const v4MapScopeCache = new Map<string, OpfsMapScope>();
const v4MapHashCache = new Map<string, string>();

/** マップ取得時に HTTP 404 かつフォールバック不可だった場合に送出されるエラー */
export class MapNotFoundError extends Error {
  /** HTTP ステータスコード (404) */
  readonly status = 404;
  /** 要求されたマップ ID */
  readonly mapId: string;

  /**
   * MapNotFoundError を生成する
   * @param mapId 見つからなかったマップ ID
   */
  constructor(mapId: string) {
    super(`Map "${mapId}" was not found (404)`);
    this.name = 'MapNotFoundError';
    this.mapId = mapId;
  }
}

/** v4 マップロード時のオプション */
export interface LoadV4MapOptions {
  /** 静的配信が 404 だった際に tar.gz バイト列を代替取得するコールバック（P2P ホスト配布など） */
  onNotFound?: (mapId: string) => Promise<Uint8Array | null>;
  /** キャッシュを無視して OPFS やネットワークから再読込するか */
  forceReload?: boolean;
  /** 配布カタログの期待コンテンツハッシュ（不一致時は cache スコープを更新する） */
  expectedHash?: string;
  /** 読み込み進捗を通知するコールバック */
  onProgress?: (statusText: string, percent?: number) => void;
}

/**
 * 指定マップがどの OPFS スコープ (`custom` / `cache`) に展開・保存されているか返す
 * @param mapId マップ ID
 * @returns OPFS スコープ（既定 `'cache'`）
 */
export function getV4MapOpfsScope(mapId: string): OpfsMapScope {
  return v4MapScopeCache.get(mapId) ?? 'cache';
}

/**
 * v3/v4 マップのメモリキャッシュを無効化する（OPFS 上書き保存後などに使用）
 * @param mapId マップ ID（省略時は全キャッシュをクリア）
 */
export function invalidateV3MapProjectCache(mapId?: string): void {
  if (mapId) {
    v3ProjectCache.delete(mapId);
    v4MapScopeCache.delete(mapId);
    v4MapHashCache.delete(mapId);
  } else {
    v3ProjectCache.clear();
    v4MapScopeCache.clear();
    v4MapHashCache.clear();
  }
}

/**
 * v3 マップをキャッシュへ登録する（物理・接地判定が参照する）
 * @param mapId マップ ID
 * @param project マッププロジェクト
 */
export function registerV3MapProject(mapId: string, project: MapProject): void {
  v3ProjectCache.set(mapId, project);
}

/**
 * @param mapId マップ ID
 * @returns 登録済みの v3 マップ（未登録なら undefined。テスト時は遅延ローダーがあれば読み込む）
 */
export function getCachedV3MapProject(mapId: string): MapProject | undefined {
  const cached = v3ProjectCache.get(mapId);
  if (cached) return cached;
  const loader = (globalThis as { __v3TestMapLoader?: (id: string) => MapProject | undefined }).__v3TestMapLoader;
  if (loader) {
    const loaded = loader(mapId);
    if (loaded) {
      v3ProjectCache.set(mapId, loaded);
      return loaded;
    }
  }
  return undefined;
}

/**
 * OPFS の cache スコープから鮮度確認済みのマップを読み込む
 * @param mapId マップ ID
 * @param expectedHash 配布カタログの期待ハッシュ
 * @returns 読み込んだプロジェクト（未存在・ハッシュ不一致時は null）
 */
async function tryLoadCachedOpfsMap(mapId: string, expectedHash?: string): Promise<MapProject | null> {
  if (!(await hasOpfsMap(mapId, 'cache'))) return null;
  const meta = await loadV4MetaFromOpfs(mapId, 'cache');
  if (expectedHash && meta?.hash !== expectedHash) return null;
  const cachedOpfs = await loadFullProjectFromOpfs(mapId, 'cache');
  if (!cachedOpfs) return null;
  v4MapScopeCache.set(mapId, 'cache');
  if (meta?.hash) v4MapHashCache.set(mapId, meta.hash);
  v3ProjectCache.set(mapId, cachedOpfs);
  return cachedOpfs;
}

/**
 * 指定マップが OPFS 上に既に存在する場合は読み込む
 * @param mapId マップ ID
 * @param forceReload キャッシュスコープを強制再取得するか
 * @param expectedHash 配布カタログの期待ハッシュ（不一致の cache は再取得させる）
 * @returns 読み込んだプロジェクト（未存在・ハッシュ不一致時は null）
 */
async function tryLoadExistingOpfsMap(
  mapId: string,
  forceReload: boolean,
  expectedHash?: string,
): Promise<MapProject | null> {
  if (await hasOpfsMap(mapId, 'custom')) {
    const customProject = await loadFullProjectFromOpfs(mapId, 'custom');
    if (customProject) {
      v4MapScopeCache.set(mapId, 'custom');
      v4MapHashCache.delete(mapId);
      v3ProjectCache.set(mapId, customProject);
      return customProject;
    }
  }
  return forceReload ? null : tryLoadCachedOpfsMap(mapId, expectedHash);
}

/**
 * メモリキャッシュが最新なら返し、古い場合は無効化して undefined を返す
 * @param mapId マップ ID
 * @param expectedHash 配布カタログの期待ハッシュ
 * @returns 有効なキャッシュプロジェクト（無効・未登録時は undefined）
 */
function tryGetFreshMemoryCache(mapId: string, expectedHash?: string): MapProject | undefined {
  const cached = v3ProjectCache.get(mapId);
  if (!cached) return undefined;
  const scope = v4MapScopeCache.get(mapId);
  const isFresh = scope === 'custom' || !expectedHash || v4MapHashCache.get(mapId) === expectedHash;
  if (isFresh) return cached;
  invalidateV3MapProjectCache(mapId);
  return undefined;
}

/**
 * ネットワークから v4 tar.gz を取得する（404 時は onNotFound フォールバックを使用）
 * @param mapId マップ ID
 * @param onNotFound 404 時フォールバック
 * @param expectedHash 配布カタログの期待ハッシュ（HTTP キャッシュ回避クエリに使用）
 * @returns tar.gz バイト列
 */
async function fetchV4MapTarGz(
  mapId: string,
  onNotFound?: (mapId: string) => Promise<Uint8Array | null>,
  expectedHash?: string,
): Promise<Uint8Array> {
  if (typeof fetch === 'undefined') {
    throw new Error(`loadV4MapProject: fetch is unavailable for ${mapId}`);
  }
  const url = expectedHash
    ? `./maps/v4/${mapId}.tar.gz?v=${encodeURIComponent(expectedHash)}`
    : `./maps/v4/${mapId}.tar.gz`;
  const res = await fetch(url);
  const contentType = res.headers?.get('content-type') ?? '';
  if (res.status === 404 || contentType.includes('text/html')) {
    const fallbackBytes = onNotFound ? await onNotFound(mapId) : null;
    if (!fallbackBytes) throw new MapNotFoundError(mapId);
    return fallbackBytes;
  }
  if (!res.ok) {
    throw new Error(`Failed to load v4 map ${mapId}: HTTP ${res.status}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

/**
 * public/maps/v4/<mapId>.tar.gz または OPFS からマップを非同期ロードし、OPFS へ解凍配置する
 * @param mapId マップ ID
 * @param options ロードオプション（404 時の P2P 配布コールバック等）
 * @returns マッププロジェクト
 */
export async function loadV4MapProject(mapId: string, options: LoadV4MapOptions = {}): Promise<MapProject> {
  const expectedHash = options.expectedHash ?? getCatalogMapHash(mapId);
  if (!options.forceReload) {
    const cached = tryGetFreshMemoryCache(mapId, expectedHash);
    if (cached) {
      options.onProgress?.('マップデータをキャッシュから準備しました', 100);
      return cached;
    }
  }
  options.onProgress?.('OPFS のマップデータを確認しています...', 10);
  const existing = await tryLoadExistingOpfsMap(mapId, Boolean(options.forceReload), expectedHash);
  if (existing) {
    options.onProgress?.('OPFS からマップデータを読み込みました', 100);
    return existing;
  }

  options.onProgress?.('マップデータをダウンロードしています...', 20);
  const tarGzBytes = await fetchV4MapTarGz(mapId, options.onNotFound, expectedHash);
  options.onProgress?.('マップデータを OPFS へ展開しています...', 40);
  const extractedMeta = await extractTarGzToOpfs(
    mapId,
    tarGzBytes,
    'cache',
    (done, total) => {
      const pct = 40 + Math.round((done / Math.max(1, total)) * 45);
      options.onProgress?.(`マップデータを OPFS へ展開しています... (${done}/${total} チャンク)`, pct);
    },
    expectedHash,
  );
  v4MapScopeCache.set(mapId, 'cache');
  const storedHash = extractedMeta.hash ?? expectedHash;
  if (storedHash) v4MapHashCache.set(mapId, storedHash);
  else v4MapHashCache.delete(mapId);
  options.onProgress?.('OPFS からマップデータを読み込んでいます...', 90);
  const project = await loadFullProjectFromOpfs(mapId, 'cache');
  if (!project) {
    throw new Error(`Failed to load extracted v4 map ${mapId} from OPFS`);
  }
  v3ProjectCache.set(mapId, project);
  options.onProgress?.('マップデータの読み込みが完了しました', 100);
  return project;
}

/**
 * 外部配信ファイル (./maps/v4/<mapId>.tar.gz) から MapProject を非同期ロードする（v4 OPFS 対応ラッパー）
 * @param mapId マップ ID
 * @param options ロードオプション
 * @returns マッププロジェクト
 */
export async function loadV3MapProject(mapId: string, options?: LoadV4MapOptions): Promise<MapProject> {
  return loadV4MapProject(mapId, options);
}

const WAYPOINT_MARKER = '_wp_';

/**
 * 処理名: 高架経由点の路線別グルーピング
 *
 * 処理概要:
 * `<路線ID>_wp_<連番>` ノードを路線 ID ごとにまとめ、連番順に並べる（路線 ID が空のノードは対象外）
 *
 * 実装理由:
 * convert:v2 が高架ネットワークを経由点ノードへ展開しているため、路線単位の順序付き経由点列へ戻す必要がある
 * @param nodes v3 マップの全ノード
 * @returns 路線 ID から連番順ノード配列への対応
 */
function groupWaypointNodesByLine(nodes: MapProject['nodes']): Map<string, MapProject['nodes']> {
  const lines = new Map<string, { index: number; node: MapProject['nodes'][number] }[]>();
  for (const node of nodes) {
    const markerAt = node.id.lastIndexOf(WAYPOINT_MARKER);
    if (markerAt <= 0) continue;
    const lineId = node.id.slice(0, markerAt);
    const points = lines.get(lineId) ?? [];
    points.push({ index: Number(node.id.slice(markerAt + WAYPOINT_MARKER.length)), node });
    lines.set(lineId, points);
  }
  const sorted = new Map<string, MapProject['nodes']>();
  for (const [lineId, points] of lines) {
    sorted.set(
      lineId,
      points.sort((a, b) => a.index - b.index).map((p) => p.node),
    );
  }
  return sorted;
}

/**
 * 処理名: 高架ネットワーク復元
 *
 * 処理概要:
 * 路線ごとの経由点列を高架ネットワークへ戻す。
 * 経由エッジが rail なら鉄道、road なら首都高とし、路線 ID が `_loop` で終わる鉄道は外周環状線として扱う。
 *
 * 実装理由:
 * convert:v2 は v2 の elevatedNetworks を路線単位の経由点ノードと viaduct エッジへ展開して保存する。
 * 全経由点を 1 本の環状鉄道へ連結すると、中央線や首都高が地上の線路として道路を分断するため、路線単位で復元する
 * @param project v3 マップ
 * @param ts 1 タイルのメートル数
 * @returns 本体コンパイラ向けの高架ネットワーク配列
 * @internal
 */
export function buildElevatedNetworks(project: MapProject, ts: number): ElevatedNetwork[] {
  const railNodeIds = new Set(project.edges.filter((e) => e.kind === 'rail').flatMap((e) => [e.from, e.to]));
  const networks: ElevatedNetwork[] = [];
  for (const [lineId, points] of groupWaypointNodesByLine(project.nodes)) {
    if (points.length < 2) continue;
    const isRail = points.some((node) => railNodeIds.has(node.id));
    const isLoop = isRail && lineId.endsWith('_loop');
    let type: ElevatedNetwork['type'] = 'expressway_2l';
    if (isRail) type = isLoop ? 'railway_loop' : 'railway_line';
    networks.push({
      id: lineId,
      type,
      elevationOffset: Math.max(1, Math.round(points[0].z / ELEVATION_STEP_METERS)),
      isOuterBoundary: isLoop,
      waypoints: points.map((node): [number, number] => [Math.round(node.x / ts), Math.round(node.y / ts)]),
    });
  }
  return networks;
}

/**
 * 経由点の路線に含まれない rail エッジを線路（ワールド座標）にする。駅の配置に使う
 * @param project マッププロジェクト
 * @returns 線路（端点と制御点を順に結ぶ）
 */
export function buildRailEdgePaths(project: MapProject): RailPath[] {
  const nodeById = new Map(project.nodes.map((n) => [n.id, n]));
  const paths: RailPath[] = [];
  for (const e of project.edges) {
    if (e.kind !== 'rail' || (e.from.includes(WAYPOINT_MARKER) && e.to.includes(WAYPOINT_MARKER))) continue;
    const a = nodeById.get(e.from);
    const b = nodeById.get(e.to);
    if (!a || !b) continue;
    paths.push({
      points: [{ x: a.x, y: a.y }, ...(e.controlPoints ?? []).map(([x, y]) => ({ x, y })), { x: b.x, y: b.y }],
      closed: false,
    });
  }
  return paths;
}

/**
 * 鉄道エッジ 1 本を標高付き点列（曲線・交差かさ上げ反映）へサンプリングする。
 * @param edge 鉄道エッジ
 * @param nodeById ノード辞書
 * @param surface 地形サーフェス（無ければ null）
 * @param crossingRaises 交差かさ上げ辞書
 * @returns 標高付き点列
 */
function sampleRailEdgePoints(
  edge: MapEdge,
  nodeById: ReadonlyMap<string, MapNode>,
  surface: TerrainSurface | null,
  crossingRaises: ReturnType<typeof computeViaductCrossingRaises>,
): RailTrackPoint[] {
  const a = nodeById.get(edge.from);
  const b = nodeById.get(edge.to);
  if (!a || !b) return [];
  const centerline = evaluateEdgeCenterline(edge, a, b);
  const isViaduct = edge.elevationMode === 'viaduct';
  const viaductOff = isViaduct ? normalizeViaductHeight(edge.viaductHeightMeters) : 0;
  const raises = crossingRaises.get(edge.id);
  const n = Math.max(1, centerline.length - 1);
  return centerline.map(([x, y], i) => {
    const t = i / n;
    const fallbackZ = (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * t;
    const groundZ = surface ? surface.evaluate(x, y).z : fallbackZ;
    const z =
      edge.elevationMode === 'custom'
        ? (edge.customHeightMeters ?? groundZ)
        : groundZ + viaductOff + viaductCrossingRaiseAt(raises, [x, y]);
    return { x, y, z };
  });
}

/**
 * 鉄道エッジのノード ID → 接続エッジ隣接リストを構築する。
 * @param railEdges 鉄道エッジ一覧
 * @returns 隣接リスト辞書
 */
function buildRailAdjacency(railEdges: readonly MapEdge[]): Map<string, MapEdge[]> {
  const adj = new Map<string, MapEdge[]>();
  for (const e of railEdges) {
    for (const id of [e.from, e.to]) {
      const list = adj.get(id);
      if (list) list.push(e);
      else adj.set(id, [e]);
    }
  }
  return adj;
}

/**
 * エッジの接続次数（両端の最小接続数）を返す。
 * @param e 対象エッジ
 * @param adj 隣接リスト
 * @returns 最小次数
 */
function edgeMinDegree(e: MapEdge, adj: ReadonlyMap<string, MapEdge[]>): number {
  return Math.min((adj.get(e.from) ?? []).length, (adj.get(e.to) ?? []).length);
}

/**
 * 次の鉄道エッジの標高付き点列を currNode から始まる順へ揃えて追加する。
 * @param pts 出力先点列
 * @param nextEdge 次の鉄道エッジ
 * @param currNode 現在のノード ID
 * @param nodeById ノード辞書
 * @param surface 地形サーフェス
 * @param crossingRaises 交差かさ上げ辞書
 * @returns 次の終端ノード ID
 */
function appendRailEdgePoints(
  pts: RailTrackPoint[],
  nextEdge: MapEdge,
  currNode: string,
  nodeById: ReadonlyMap<string, MapNode>,
  surface: TerrainSurface | null,
  crossingRaises: ReturnType<typeof computeViaductCrossingRaises>,
): string {
  const nextPts = sampleRailEdgePoints(nextEdge, nodeById, surface, crossingRaises);
  if (nextEdge.from !== currNode) nextPts.reverse();
  for (let i = 1; i < nextPts.length; i++) pts.push(nextPts[i]);
  return nextEdge.from === currNode ? nextEdge.to : nextEdge.from;
}

/**
 * 未訪問の鉄道エッジから連結した路線 1 本を辿る（閉ループ判定付き）。
 * @param startEdge 開始エッジ
 * @param used 使用済みエッジ ID 集合
 * @param adj ノード ID → 接続鉄道エッジ一覧
 * @param nodeById ノード辞書
 * @param surface 地形サーフェス
 * @param crossingRaises 交差かさ上げ辞書
 * @returns 構築した鉄道路線（無効なら null）
 */
function traceConnectedRailTrack(
  startEdge: MapEdge,
  used: Set<string>,
  adj: ReadonlyMap<string, MapEdge[]>,
  nodeById: ReadonlyMap<string, MapNode>,
  surface: TerrainSurface | null,
  crossingRaises: ReturnType<typeof computeViaductCrossingRaises>,
): RailTrack | null {
  const pts = sampleRailEdgePoints(startEdge, nodeById, surface, crossingRaises);
  if (pts.length < 2) return null;
  used.add(startEdge.id);
  let currNode = startEdge.to;

  while (currNode !== startEdge.from) {
    const nextEdge = (adj.get(currNode) ?? []).find((e) => !used.has(e.id));
    if (!nextEdge) return { id: startEdge.id, points: pts, closed: false };
    used.add(nextEdge.id);
    currNode = appendRailEdgePoints(pts, nextEdge, currNode, nodeById, surface, crossingRaises);
  }
  pts.pop();
  return { id: startEdge.id, points: pts, closed: true };
}

/**
 * プロジェクト内の全 rail エッジを、連結関係・高架橋の個別高さ・交差かさ上げ込みの運行路線へ変換する。
 * @param project マッププロジェクト
 * @returns 鉄道路線配列
 */
export function buildRailEdgeTracks(project: MapProject): RailTrack[] {
  const railEdges = project.edges.filter((e) => e.kind === 'rail');
  if (railEdges.length === 0) return [];
  const nodeById = new Map(project.nodes.map((n) => [n.id, n]));
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : null;
  const crossingRaises = computeViaductCrossingRaises(project.nodes, project.edges);
  const adj = buildRailAdjacency(railEdges);
  const sorted = [...railEdges].sort((a, b) => edgeMinDegree(a, adj) - edgeMinDegree(b, adj));

  const used = new Set<string>();
  const tracks: RailTrack[] = [];
  for (const edge of sorted) {
    if (used.has(edge.id)) continue;
    const track = traceConnectedRailTrack(edge, used, adj, nodeById, surface, crossingRaises);
    if (track && track.points.length >= 2) tracks.push(track);
  }
  return tracks;
}

/** タイル座標系（CityMapData のグリッド）への変換情報 */
interface TileGrid {
  ts: number;
  width: number;
  height: number;
}

/**
 * ワールド座標 → 外周 1 タイルを除いたタイル座標
 * @param g タイルグリッド
 * @param x ワールド X
 * @param y ワールド Y
 * @returns タイル座標
 */
function clampedGridPos(g: TileGrid, x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(1, Math.min(g.width - 2, Math.round(x / g.ts))),
    y: Math.max(1, Math.min(g.height - 2, Math.round(y / g.ts))),
  };
}

/**
 * 経由点以外のノードをアンカーへ（標高は 0〜2 段に丸める）
 * @param project マッププロジェクト
 * @param g タイルグリッド
 * @returns アンカー
 */
function buildAnchors(project: MapProject, g: TileGrid): TopologyAnchor[] {
  return project.nodes
    .filter((n) => !n.id.includes('_wp_'))
    .map((n) => {
      const elev = getProjectTerrainSurface(project).evaluate(n.x, n.y);
      const elevLevel = Math.max(0, Math.min(2, Math.round((n.z || elev.z) / ELEVATION_STEP_METERS))) as ElevationLevel;
      return {
        id: n.id,
        name: n.id,
        gridPos: clampedGridPos(g, n.x, n.y),
        elevation: elevLevel,
        biome: 'shibuya_neon',
        hasTrafficLight: Boolean(n.hasTrafficLight),
      };
    });
}

/**
 * エッジの属性を引き継いだ地上道路の区間
 * @param e エッジ
 * @param id 区間 ID
 * @param from 始点アンカー ID
 * @param to 終点アンカー ID
 * @param routingStyle 経路の引き方
 * @returns 道路区間
 */
function roadSegment(
  e: MapEdge,
  id: string,
  from: string,
  to: string,
  routingStyle: TopologyRoad['routingStyle'],
): TopologyRoad {
  return {
    id,
    from,
    to,
    roadProfile: e.roadProfile,
    medianStyle: e.medianStyle,
    sidewalkLeft: e.sidewalkLeft,
    sidewalkRight: e.sidewalkRight,
    elevation: 1,
    trafficDensity: 0.7,
    routingStyle,
  };
}

/**
 * 曲線・折れ線の途中点アンカー（始点アンカーの標高・バイオームを引き継ぐ）
 * @param g タイルグリッド
 * @param id アンカー ID
 * @param x ワールド X
 * @param y ワールド Y
 * @param fromAnchor 始点アンカー
 * @returns アンカー
 */
function viaAnchor(g: TileGrid, id: string, x: number, y: number, fromAnchor: TopologyAnchor): TopologyAnchor {
  return {
    id,
    name: id,
    gridPos: clampedGridPos(g, x, y),
    elevation: fromAnchor.elevation,
    biome: fromAnchor.biome,
    hasTrafficLight: false,
  };
}

/** エッジをタイルトポロジーへ変換するときの共有状態 */
interface TopologyBuild {
  g: TileGrid;
  anchors: TopologyAnchor[];
  roads: TopologyRoad[];
}

/**
 * スプラインを 6 区間の折れ線にして道路区間を積む（スプライン評価は道路メッシュと同じ共通ドメイン関数）
 * @param t 共有状態
 * @param e エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param fromAnchor 始点アンカー
 */
function pushControlPointRoads(t: TopologyBuild, e: MapEdge, a: MapNode, b: MapNode, fromAnchor: TopologyAnchor): void {
  const centerline = evaluateEdgeCenterline(e, a, b);
  const sampleCount = Math.min(8, Math.max(2, centerline.length - 1));
  let prevId = e.from;
  for (let i = 1; i < sampleCount; i++) {
    const idx = Math.floor((i * (centerline.length - 1)) / sampleCount);
    const [sx, sy] = centerline[idx];
    const subId = `${e.id}_cp_${i}`;
    t.anchors.push(viaAnchor(t.g, subId, sx, sy, fromAnchor));
    t.roads.push(roadSegment(e, `${e.id}_seg_${i - 1}`, prevId, subId, 'diagonal_allowed'));
    prevId = subId;
  }
  t.roads.push(roadSegment(e, `${e.id}_seg_last`, prevId, e.to, 'diagonal_allowed'));
}

/**
 * 指定高さのエッジが地形より 2m 以上低い（トンネル）か
 * @param project マッププロジェクト
 * @param e エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @returns トンネルなら true
 */
function isTunnelEdge(project: MapProject, e: MapEdge, a: MapNode, b: MapNode): boolean {
  if (e.elevationMode !== 'custom' || project.terrainCells.length === 0) return false;
  const midGroundZ = getProjectTerrainSurface(project).evaluate((a.x + b.x) * 0.5, (a.y + b.y) * 0.5).z;
  return (e.customHeightMeters ?? 0) - midGroundZ <= -2.0;
}

/**
 * 地上・指定高さのエッジを道路区間へ変換する（高架・トンネルは除く）
 * @param project マッププロジェクト
 * @param t 共有状態（アンカーは途中点が追加される）
 */
function pushEdgeRoads(project: MapProject, t: TopologyBuild): void {
  const anchorMap = new Map(t.anchors.map((a) => [a.id, a]));
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  for (const e of project.edges) {
    const ends = surfaceEdgeEnds(project, e, anchorMap, nodeMap);
    if (ends) pushRoadsForEdge(t, e, ends);
  }
}

/** 道路区間へ変換するエッジの両端 */
interface EdgeEnds {
  fromAnchor: TopologyAnchor;
  a: MapNode;
  b: MapNode;
}

/**
 * 道路区間へ変換する地上（または地上扱いの指定高さ）エッジの両端。高架・トンネル・端点不明は null
 * @param project マッププロジェクト
 * @param e エッジ
 * @param anchorMap アンカー ID → アンカー
 * @param nodeMap ノード ID → ノード
 * @returns 両端（変換しないなら null）
 */
function surfaceEdgeEnds(
  project: MapProject,
  e: MapEdge,
  anchorMap: Map<string, TopologyAnchor>,
  nodeMap: Map<string, MapNode>,
): EdgeEnds | null {
  if (e.elevationMode === 'viaduct') return null;
  const fromAnchor = anchorMap.get(e.from);
  const a = nodeMap.get(e.from);
  const b = nodeMap.get(e.to);
  if (!fromAnchor || !anchorMap.get(e.to) || !a || !b) return null;
  return isTunnelEdge(project, e, a, b) ? null : { fromAnchor, a, b };
}

/**
 * エッジの形状（スプライン・直角折れ線・直線）に応じて道路区間を積む
 * @param t 共有状態
 * @param e エッジ
 * @param ends 両端
 */
function pushRoadsForEdge(t: TopologyBuild, e: MapEdge, ends: EdgeEnds): void {
  if (e.controlPoints.length > 0) {
    pushControlPointRoads(t, e, ends.a, ends.b, ends.fromAnchor);
  } else {
    t.roads.push(roadSegment(e, e.id, e.from, e.to, 'diagonal_allowed'));
  }
}

/**
 * 25m 地形標高をタイルの基本標高（段数）へ同期する
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function syncTerrainElevations(cityMap: CityMapData, project: MapProject, ts: number): void {
  if (project.terrainCells.length === 0) return;
  for (let ty = 0; ty < cityMap.height; ty++) {
    for (let tx = 0; tx < cityMap.width; tx++) {
      const elev = getProjectTerrainSurface(project).evaluate((tx + 0.5) * ts, (ty + 0.5) * ts).z;
      cityMap.baseElevations[ty * cityMap.width + tx] = Math.max(
        0,
        Math.min(255, Math.round(elev / ELEVATION_STEP_METERS)),
      );
    }
  }
}

/**
 * 多角形頂点列の外接矩形を算出する
 * @param poly 多角形頂点列
 * @returns 外接矩形
 */
function computePolygonAabb(poly: ReadonlyArray<readonly [number, number]>): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [px, py] of poly) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  return { minX, maxX, minY, maxY };
}

/**
 * 多角形頂点列の重心座標を算出する
 * @param poly 多角形頂点列
 * @returns 重心座標
 */
export function computePolygonCentroid(poly: ReadonlyArray<readonly [number, number]>): { cx: number; cy: number } {
  let sx = 0;
  let sy = 0;
  for (const [px, py] of poly) {
    sx += px;
    sy += py;
  }
  return { cx: sx / poly.length, cy: sy / poly.length };
}

/**
 * 指定ワールド矩形と重なる全タイル座標に対してコールバックを実行する
 * @param cityMap コンパイル済みマップ
 * @param bounds ワールド境界矩形
 * @param bounds.minX 最小 X
 * @param bounds.maxX 最大 X
 * @param bounds.minY 最小 Y
 * @param bounds.maxY 最大 Y
 * @param ts 1 タイルのメートル数
 * @param onTile 各タイルに対する処理
 */
function forEachTileInBounds(
  cityMap: CityMapData,
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  ts: number,
  onTile: (tx: number, ty: number) => void,
): void {
  const tx0 = Math.max(0, Math.floor(bounds.minX / ts));
  const ty0 = Math.max(0, Math.floor(bounds.minY / ts));
  const tx1 = Math.min(cityMap.width - 1, Math.floor(bounds.maxX / ts));
  const ty1 = Math.min(cityMap.height - 1, Math.floor(bounds.maxY / ts));
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      onTile(tx, ty);
    }
  }
}

/**
 * 多角形が完全に内包する 4m タイルのみ BUILDING としてマークする
 * @param cityMap コンパイル済みマップ
 * @param poly 多角形頂点列
 * @param ts 1 タイルのメートル数
 */
export function markPolygonTiles(
  cityMap: CityMapData,
  poly: ReadonlyArray<readonly [number, number]>,
  ts: number,
): void {
  const bounds = computePolygonAabb(poly);
  forEachTileInBounds(cityMap, bounds, ts, (tx, ty) => {
    const x0 = tx * ts;
    const x1 = x0 + ts;
    const y0 = ty * ts;
    const y1 = y0 + ts;
    if (
      pointInPolygon(x0, y0, poly) &&
      pointInPolygon(x1, y0, poly) &&
      pointInPolygon(x1, y1, poly) &&
      pointInPolygon(x0, y1, poly)
    ) {
      markBuildingTile(cityMap, ty * cityMap.width + tx);
    }
  });
}

/**
 * 建物記述子から多角形フットプリント（台形・R面等）を解決する
 * @param b 建物記述子
 * @param b.x 建物中心 X
 * @param b.y 建物中心 Y
 * @param b.w 建物幅
 * @param b.d 建物奥行
 * @param b.footprintShape 平面形状種別
 * @param b.footprintPolygon 明示多角形
 * @returns 多角形頂点列（標準矩形等は undefined）
 */
function resolveBuildingCollisionPolygon(b: {
  x: number;
  y: number;
  w: number;
  d: number;
  footprintShape: string;
  footprintPolygon?: ReadonlyArray<readonly [number, number]>;
}): ReadonlyArray<readonly [number, number]> | undefined {
  if (b.footprintPolygon && b.footprintPolygon.length >= 3) return b.footprintPolygon;
  if (b.footprintShape === 'rounded_barrel') return buildRoundedBarrelPolygon(b.x, b.y, b.w, b.d);
  return undefined;
}

/**
 * 1 棟分の建物から連続当たり判定ボックス配列を生成する
 * @param b 建物記述子
 * @param b.x 建物中心 X
 * @param b.y 建物中心 Y
 * @param b.w 建物幅
 * @param b.d 建物奥行
 * @param b.baseZ 建物基準底面高さ
 * @param b.roofHeight 屋根高さ
 * @param b.layers 建物階層配列
 * @param b.footprintShape 平面形状種別
 * @param b.collisionParts 構成矩形配列
 * @param b.footprintPolygon 台形・多角形クリップ時の平面多角形
 * @returns 当たり判定ボックス配列
 */
export function buildBuildingCollisionBoxes(b: {
  x: number;
  y: number;
  w: number;
  d: number;
  baseZ: number;
  roofHeight: number;
  layers: ReadonlyArray<{ zBottom: number; height: number }>;
  footprintShape: string;
  collisionParts: ReadonlyArray<{ x: number; y: number; w: number; d: number }>;
  footprintPolygon?: ReadonlyArray<readonly [number, number]>;
}): BuildingCollisionBox[] {
  const topZ = b.layers.reduce((acc, l) => Math.max(acc, l.zBottom + l.height), b.baseZ) + b.roofHeight;
  const poly = resolveBuildingCollisionPolygon(b);
  if (poly) {
    const aabb = computePolygonAabb(poly);
    return [{ ...aabb, topZ, polygon: poly }];
  }
  return b.collisionParts.map((p) => ({
    minX: p.x - p.w * 0.5,
    maxX: p.x + p.w * 0.5,
    minY: p.y - p.d * 0.5,
    maxY: p.y + p.d * 0.5,
    topZ,
  }));
}

/**
 * 指定ワールド座標が含まれるタイルを BUILDING としてマークする
 * @param cityMap コンパイル済みマップ
 * @param wx ワールド X 座標
 * @param wy ワールド Y 座標
 * @param ts 1 タイルのメートル数
 * @param allowRail 駅ビル壁など RAIL タイル上の建物ボックス有効化を許可するか
 */
export function markBuildingTileAtWorld(
  cityMap: CityMapData,
  wx: number,
  wy: number,
  ts: number,
  allowRail = false,
): void {
  const tx = Math.max(0, Math.min(cityMap.width - 1, Math.floor(wx / ts)));
  const ty = Math.max(0, Math.min(cityMap.height - 1, Math.floor(wy / ts)));
  const idx = ty * cityMap.width + tx;
  if (allowRail && cityMap.tiles[idx] === TileType.RAIL) {
    cityMap.tiles[idx] = TileType.BUILDING;
    return;
  }
  markBuildingTile(cityMap, idx);
}

/**
 * 旧コンパイラの建物タイルを消し、placeChunkBlocks の配置ブロックと 100% 一致する建物タイルを置く
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
export function applyBlockCollisions(cityMap: CityMapData, project: MapProject, ts: number): void {
  for (let i = 0; i < cityMap.tiles.length; i++) {
    if (cityMap.tiles[i] === TileType.BUILDING) cityMap.tiles[i] = TileType.PARK;
  }
  const { buildings, waterPads } = buildProceduralEnvironment(project, {
    includeVisualDetails: false,
  });
  for (const w of waterPads) {
    markRectTiles(cityMap, w.x, w.y, w.w, w.d, ts, TileType.WATER);
  }
  cityMap.buildingBoxes = buildings.flatMap((b) => buildBuildingCollisionBoxes(b));
  for (const b of buildings) {
    const poly = resolveBuildingCollisionPolygon(b);
    if (poly) {
      markPolygonTiles(cityMap, poly, ts);
      const { cx, cy } = computePolygonCentroid(poly);
      markBuildingTileAtWorld(cityMap, cx, cy, ts);
      const aabb = computePolygonAabb(poly);
      markBuildingTileAtWorld(cityMap, (aabb.minX + aabb.maxX) * 0.5, (aabb.minY + aabb.maxY) * 0.5, ts);
      continue;
    }
    const isStation = b.kind === 'station_complex';
    for (const p of b.collisionParts) {
      markRectTiles(cityMap, p.x, p.y, p.w, p.d, ts, TileType.BUILDING);
      markBuildingTileAtWorld(cityMap, p.x, p.y, ts, isStation);
    }
  }
}

/**
 * 1 タイルを指定タイル種別へ更新する（道路上は上書きしない）
 * @param cityMap コンパイル済みマップ
 * @param idx タイルインデックス
 * @param tileType 設定するタイル種別
 */
function applyTileKind(cityMap: CityMapData, idx: number, tileType: TileType): void {
  if (tileType === TileType.BUILDING) {
    markBuildingTile(cityMap, idx);
    return;
  }
  if (cityMap.tiles[idx] === TileType.SIDEWALK || cityMap.tiles[idx] === TileType.PARK) {
    cityMap.tiles[idx] = tileType;
  }
}

/**
 * タイル座標軸が矩形範囲内に含まれるか判定する
 * @param tileIdx タイル座標 (tx または ty)
 * @param ts タイルサイズ (m)
 * @param minBound 矩形最小端
 * @param maxBound 矩形最大端
 * @param requireFullContain タイル全体の内包を要求するか
 * @returns 含まれる場合 true
 */
function isTileAxisInside(
  tileIdx: number,
  ts: number,
  minBound: number,
  maxBound: number,
  requireFullContain: boolean,
): boolean {
  const tileMin = tileIdx * ts;
  if (requireFullContain) return tileMin >= minBound && tileMin + ts <= maxBound;
  const center = tileMin + ts * 0.5;
  return center >= minBound && center <= maxBound;
}

/**
 * 矩形領域の中心が含まれるタイルを指定タイル種別へ更新する（道路上は上書きしない）
 * @param cityMap コンパイル済みマップ
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param ts 1 タイルのメートル数
 * @param tileType 設定するタイル種別
 */
export function markRectTiles(
  cityMap: CityMapData,
  cx: number,
  cy: number,
  w: number,
  d: number,
  ts: number,
  tileType: TileType,
): void {
  const minX = cx - w * 0.5;
  const maxX = cx + w * 0.5;
  const minY = cy - d * 0.5;
  const maxY = cy + d * 0.5;
  const fullContain = tileType === TileType.BUILDING;
  forEachTileInBounds(cityMap, { minX, maxX, minY, maxY }, ts, (tx, ty) => {
    if (isTileAxisInside(ty, ts, minY, maxY, fullContain) && isTileAxisInside(tx, ts, minX, maxX, fullContain)) {
      applyTileKind(cityMap, ty * cityMap.width + tx, tileType);
    }
  });
}

/** 建物で上書きしてよいタイル種別（道路は旧コンパイラが斜め道路を L 字にタイル化した偽の道路） */
const BUILDING_OVERWRITABLE_TILES: ReadonlySet<TileType> = new Set([TileType.SIDEWALK, TileType.PARK, TileType.ROAD]);

/**
 * 建物の下のタイルを建物タイルにする（水域・線路・施設は変えない）
 * v3 マップでは建物はグラフ（道路・歩道）を避けて実形状で配置するため、建物の下の ROAD タイルは
 * 旧コンパイラが routingStyle: 'diagonal_allowed' を読まずに斜め道路を L 字経路でタイル化した誤りであり、
 * 上書きしないと当たり矩形の中心タイルが ROAD のまま残って当たり判定が無効になる
 * （collision_dent_shadow_and_vehicle_tuning_spec §1）。
 * @param cityMap コンパイル済みマップ
 * @param idx タイル番号
 */
function markBuildingTile(cityMap: CityMapData, idx: number): void {
  if (!BUILDING_OVERWRITABLE_TILES.has(cityMap.tiles[idx] as TileType)) return;
  if (cityMap.tiles[idx] === TileType.ROAD) {
    // 偽の道路に付いた車線矢印・停止線・横断歩道・道路マスクも消す（建物タイルに道路の情報を残さない）
    cityMap.roadArrows[idx] = 0;
    cityMap.stopLines[idx] = 0;
    cityMap.crosswalks[idx] = 0;
    cityMap.roadMask[idx] = 0;
  }
  cityMap.tiles[idx] = TileType.BUILDING;
  cityMap.heights[idx] = Math.max(2, cityMap.heights[idx]);
}

/**
 * 配置オブジェクト（アイテム・施設・信号）をランタイムの各一覧とタイルへ反映する
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
export function applyWorldObjects(cityMap: CityMapData, project: MapProject, ts: number): void {
  // ゲーム本体では自動生成を行わず、project.objects に手動配置されたオブジェクトのみを反映する
  cityMap.pickupSpawns = [];
  cityMap.trafficLightZones = [];
  cityMap.paintShops = [];
  cityMap.crushers = [];
  for (let i = 0; i < cityMap.tiles.length; i++) {
    if (cityMap.tiles[i] === TileType.PAINT_SHOP || cityMap.tiles[i] === TileType.CRUSHER) {
      cityMap.tiles[i] = TileType.PARK;
    }
  }
  for (const obj of project.objects ?? []) {
    const tx = Math.max(0, Math.min(cityMap.width - 1, Math.floor(obj.x / ts)));
    const ty = Math.max(0, Math.min(cityMap.height - 1, Math.floor(obj.y / ts)));
    const tileIdx = ty * cityMap.width + tx;
    switch (obj.kind) {
      case 'pickup_weapon':
        cityMap.pickupSpawns.push({
          id: obj.id,
          x: obj.x,
          y: obj.y,
          kind: 'weapon',
          weaponId: (obj.weaponId as WeaponId | undefined) ?? 'pistol',
        });
        break;
      case 'pickup_health':
        cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'health' });
        break;
      case 'pickup_armor':
        cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'armor' });
        break;
      case 'pickup_powerup':
        cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'powerup', powerupType: 'invuln' });
        break;
      case 'paint_shop':
        cityMap.paintShops.push({ x: obj.x, y: obj.y });
        cityMap.tiles[tileIdx] = TileType.PAINT_SHOP;
        break;
      case 'crusher':
        cityMap.crushers.push({ x: obj.x, y: obj.y });
        cityMap.tiles[tileIdx] = TileType.CRUSHER;
        break;
      case 'vehicle':
        cityMap.vehicleSpawns.push({
          id: obj.id,
          x: obj.x,
          y: obj.y,
          z: obj.heightMode === 'manual' ? obj.z : undefined,
          angle: obj.rotationRad ?? 0,
          category: obj.subKind ?? 'taxi',
        });
        break;
      default:
        break;
    }
  }
  applyProceduralTrafficLights(cityMap, project);
}

/**
 * 交差点のプロシージャル判定から信号機ゾーンを生成する
 * @param cityMap コンパイル済みマップ
 * @param project v3 マッププロジェクト
 */
function applyProceduralTrafficLights(cityMap: CityMapData, project: MapProject): void {
  const signals = collectTrafficSignalJunctions(project.nodes, project.edges);
  for (const sig of signals) {
    cityMap.trafficLightZones.push({
      id: `tl_${sig.nodeId}`,
      x: sig.x,
      y: sig.y,
      radius: sig.radius,
      cycleSec: sig.isScramble ? SCRAMBLE_SIGNAL_CYCLE_SEC : SIGNAL_CYCLE_SEC,
      phaseOffsetSec: sig.phaseOffsetSec,
      ...(sig.isScramble ? { isScramble: true } : {}),
    });
  }
  // スクランブル指定が 2 枝等の非信号交差点に付いている場合もスクランブル信号ゾーンを補完する
  for (const node of project.nodes) {
    if (node.override !== 'scramble') continue;
    if (cityMap.trafficLightZones.some((tl) => Math.hypot(tl.x - node.x, tl.y - node.y) <= 24)) continue;
    cityMap.trafficLightZones.push({
      id: `tl_scramble_${node.id}`,
      x: node.x,
      y: node.y,
      radius: 24,
      cycleSec: SCRAMBLE_SIGNAL_CYCLE_SEC,
      phaseOffsetSec: 0,
      isScramble: true,
    });
  }
}

/**
 * 周囲 3x3 に建物・水域が無く、外周でもないタイルか
 * @param cityMap コンパイル済みマップ
 * @param tx タイル X
 * @param ty タイル Y
 * @returns スポーンに安全なら true
 */
/**
 * 指定座標周辺が連続建物矩形と重なるか判定する
 * @param boxes 建物矩形配列
 * @param wx ワールド X 座標
 * @param wy ワールド Y 座標
 * @param pad 余白半径 [m]
 * @returns 重なる場合は true
 */
function hitsAnyBuildingBox(
  boxes: ReadonlyArray<BuildingCollisionBox> | undefined,
  wx: number,
  wy: number,
  pad: number,
): boolean {
  if (!boxes) return false;
  for (const box of boxes) {
    if (wx + pad > box.minX && wx - pad < box.maxX && wy + pad > box.minY && wy - pad < box.maxY) {
      return true;
    }
  }
  return false;
}

/**
 * 指定タイルおよび周囲 8 タイルが建物・水域に重ならずプレイ可能境界内か判定する
 * @param cityMap コンパイル済みマップ
 * @param tx タイル X 座標
 * @param ty タイル Y 座標
 * @returns スポーンに適していれば true
 */
export function isSafeSpawnTile(cityMap: CityMapData, tx: number, ty: number): boolean {
  if (tx < 1 || ty < 1 || tx >= cityMap.width - 1 || ty >= cityMap.height - 1) return false;
  const wx = (tx + 0.5) * cityMap.tileSize;
  const wy = (ty + 0.5) * cityMap.tileSize;
  const pb = cityMap.playableBounds;
  if (pb?.hasBorder && (wx < pb.minX + 10 || wx > pb.maxX - 10 || wy < pb.minY + 10 || wy > pb.maxY - 10)) {
    return false;
  }
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const t = cityMap.tiles[(ty + dy) * cityMap.width + (tx + dx)];
      if (t === TileType.BUILDING || t === TileType.WATER) return false;
    }
  }
  return !hitsAnyBuildingBox(cityMap.buildingBoxes, wx, wy, 0.8);
}

/**
 * 建物・水域にかかるスポーン地点を除き、4 か所未満ならノード周辺、さらに足りなければ格子状に補う
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
export function ensureSpawnPoints(cityMap: CityMapData, project: MapProject, ts: number): void {
  cityMap.spawnPoints = cityMap.spawnPoints.filter((sp) =>
    isSafeSpawnTile(cityMap, Math.floor(sp.x / ts), Math.floor(sp.y / ts)),
  );
  // まずノード座標の周辺（道路・交差点）から安全なスポーン地点を探索（最大6人対戦向けに最低6か所確保）
  if (cityMap.spawnPoints.length < 6) addNodeSpawnPoints(cityMap, project, ts);
  // 8か所未満なら四隅寄りの遠方地点を補う（不足数の判定は addGridSpawnPoints 側で行う）
  addGridSpawnPoints(cityMap, ts);
}

/**
 * ノードのあるタイルのうち安全なものをスポーン地点に加える
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function addNodeSpawnPoints(cityMap: CityMapData, project: MapProject, ts: number): void {
  for (const n of project.nodes) {
    const ntx = Math.floor(n.x / ts);
    const nty = Math.floor(n.y / ts);
    if (isSafeSpawnTile(cityMap, ntx, nty)) cityMap.spawnPoints.push({ x: (ntx + 0.5) * ts, y: (nty + 0.5) * ts });
  }
}

/**
 * 候補座標から既存スポーン地点までの最短距離を返す
 * @param c 候補座標
 * @param c.x 候補 X 座標
 * @param c.y 候補 Y 座標
 * @param spawnPoints 既存スポーン地点配列
 * @returns 最短距離 [m]
 */
function minDistToSpawnPoints(
  c: { x: number; y: number },
  spawnPoints: ReadonlyArray<{ x: number; y: number }>,
): number {
  let minDist = Infinity;
  for (const sp of spawnPoints) {
    minDist = Math.min(minDist, Math.hypot(c.x - sp.x, c.y - sp.y));
  }
  return minDist;
}

/**
 * 4 タイル間隔の格子上で安全なスポーン候補座標を収集する
 * @param cityMap コンパイル済みマップ
 * @param ts 1 タイルのメートル数
 * @returns 候補座標の配列
 */
function collectSafeSpawnCandidates(cityMap: CityMapData, ts: number): Array<{ x: number; y: number }> {
  const candidates: Array<{ x: number; y: number }> = [];
  for (let ty = 2; ty < cityMap.height - 2; ty += 4) {
    for (let tx = 2; tx < cityMap.width - 2; tx += 4) {
      if (isSafeSpawnTile(cityMap, tx, ty)) {
        candidates.push({ x: (tx + 0.5) * ts, y: (ty + 0.5) * ts });
      }
    }
  }
  return candidates;
}

/**
 * 既存スポーン地点から最も遠い安全なタイル（四隅寄り）を合計 8 か所になるまで追加する
 *
 * 追加数を先に確定させた回数固定ループにし、候補が尽きても必ず終了するようにしている。
 * @param cityMap コンパイル済みマップ
 * @param ts 1 タイルのメートル数
 */
function addGridSpawnPoints(cityMap: CityMapData, ts: number): void {
  const candidates = collectSafeSpawnCandidates(cityMap, ts);
  const slots = Math.min(8 - cityMap.spawnPoints.length, candidates.length);
  for (let n = 0; n < slots; n++) {
    let bestIdx = 0;
    let bestMinDist = -1;
    for (let i = 0; i < candidates.length; i++) {
      const minDist = minDistToSpawnPoints(candidates[i], cityMap.spawnPoints);
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestIdx = i;
      }
    }
    const [picked] = candidates.splice(bestIdx, 1);
    cityMap.spawnPoints.push(picked);
  }
}

/**
 * マップメタ情報のバイオーム定義からランタイム用出現テーブルを生成する
 * @param project マッププロジェクト
 * @returns バイオーム別出現テーブル
 */
function buildBiomeSpawnsFromMeta(project: MapProject): Record<BiomeId, BiomeSpawnConfig> {
  const table = {} as Record<BiomeId, BiomeSpawnConfig>;
  for (const b of project.spec.biomes) {
    const pedCounts = {
      civilian: Math.max(0, Math.round(b.civilianCount ?? 0)),
      cop: Math.max(0, Math.round(b.policePedCount ?? 0)),
      car_thief: Math.max(0, Math.round(b.carthiefCount ?? 0)),
      mugger: Math.max(0, Math.round(b.muggerCount ?? 0)),
      side_by_side_walker: Math.max(0, Math.round(b.sideBySideWalkerCount ?? 0)),
      hansya_member: Math.max(0, Math.round(b.hansyaCharCount ?? 0)),
    };
    const totalPeds =
      pedCounts.civilian +
      pedCounts.cop +
      pedCounts.car_thief +
      pedCounts.mugger +
      pedCounts.side_by_side_walker +
      pedCounts.hansya_member;
    const carCounts = {
      good_car: Math.max(0, Math.round(b.goodCarCount ?? 0)),
      bad_car: Math.max(0, Math.round(b.badCarCount ?? 0)),
      police: Math.max(0, Math.round(b.policeCarCount ?? 0)),
      hansya_car: Math.max(0, Math.round(b.hansyaCarCount ?? 0)),
    };
    const totalCars = carCounts.good_car + carCounts.bad_car + carCounts.police + carCounts.hansya_car;
    table[b.id as BiomeId] = {
      car_density: totalCars > 0 ? 600 : 0,
      ped_density: totalPeds > 0 ? 600 : 0,
      car_multiplier: b.carMultiplier ?? 1.0,
      car_counts: carCounts,
      ped_counts: pedCounts,
      good_car_ratio: b.goodCarRatio,
      bad_car_ratio: b.badCarRatio,
      police_car_ratio: b.policeCarRatio,
      hansya_car_ratio: b.hansyaCarRatio,
    };
  }
  return table;
}

/**
 * プロジェクト定義の全バイオームを含むインデックス対応表を構築する
 * @param project マッププロジェクト
 * @returns バイオーム ID 一覧と ID→インデックスのマップ
 */
function buildBiomeIndexMap(project: MapProject): { biomeIds: string[]; idxOf: Map<string, number> } {
  const biomeIds = [...BIOME_LIST] as string[];
  const idxOf = new Map<string, number>(biomeIds.map((id, idx) => [id, idx]));
  for (const b of project.spec.biomes) {
    if (!idxOf.has(b.id)) {
      idxOf.set(b.id, biomeIds.length);
      biomeIds.push(b.id);
    }
  }
  return { biomeIds, idxOf };
}

/**
 * chunkBiomes の設定を CityMapData.biomes へ同期する
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function applyChunkBiomes(cityMap: CityMapData, project: MapProject, ts: number): void {
  const { biomeIds, idxOf } = buildBiomeIndexMap(project);
  cityMap.biomeIds = biomeIds;
  const chunkBiomes = project.chunkBiomes;
  if (!chunkBiomes) return;
  for (let ty = 0; ty < cityMap.height; ty++) {
    const cy = Math.floor((ty * ts) / CHUNK_METERS);
    for (let tx = 0; tx < cityMap.width; tx++) {
      const cx = Math.floor((tx * ts) / CHUNK_METERS);
      const bId = chunkBiomes[`${cx},${cy}`];
      const resolved = bId !== undefined ? idxOf.get(bId) : undefined;
      if (resolved !== undefined) {
        cityMap.biomes[ty * cityMap.width + tx] = resolved;
      }
    }
  }
}

interface CompiledCityMapCacheEntry {
  nodesRef: MapProject['nodes'];
  edgesRef: MapProject['edges'];
  cellsRef: MapProject['terrainCells'];
  map: CityMapData;
}

const compiledCityMapCache = new WeakMap<MapProject, Map<MapId, CompiledCityMapCacheEntry>>();

/**
 * キャッシュ済みの CityMapData をテストやワールド間のミューテーションから隔離するため軽量複製する
 * @param base コンパイル済み CityMapData
 * @returns 複製された CityMapData
 */
function cloneCityMapData(base: CityMapData): CityMapData {
  return {
    ...base,
    tiles: base.tiles.slice(),
    buildingBoxes: base.buildingBoxes?.slice(),
    heights: base.heights.slice(),
    baseElevations: base.baseElevations.slice(),
    slopeTiles: base.slopeTiles.slice(),
    elevatedTiles: base.elevatedTiles.slice(),
    elevatedHeights: base.elevatedHeights.slice(),
    medianTiles: base.medianTiles.slice(),
    sidewalkStyles: base.sidewalkStyles.slice(),
    biomes: base.biomes.slice(),
    biomeIds: base.biomeIds?.slice(),
    crosswalks: base.crosswalks.slice(),
    roadMask: base.roadMask.slice(),
    roadArrows: base.roadArrows.slice(),
    stopLines: base.stopLines.slice(),
    tunnelBlockers: base.tunnelBlockers.slice(),
    spawnPoints: base.spawnPoints.slice(),
    vehicleSpawns: base.vehicleSpawns.slice(),
    pickupSpawns: base.pickupSpawns.map((p) => ({ ...p })),
    paintShops: base.paintShops.slice(),
    crushers: base.crushers.slice(),
    mapZones: base.mapZones.map((z) => ({ ...z })),
    facilityZones: base.facilityZones.map((f) => ({ ...f })),
  };
}

/**
 * キャッシュからコンパイル済み CityMapData の複製を取得する
 * @param project マッププロジェクト
 * @param mapId マップ ID
 * @returns キャッシュヒット時は複製された CityMapData、未登録・変更時は undefined
 */
function getCachedCompiledCityMap(project: MapProject, mapId: MapId): CityMapData | undefined {
  const cached = compiledCityMapCache.get(project)?.get(mapId);
  if (!cached) return undefined;
  if (
    cached.nodesRef !== project.nodes ||
    cached.edgesRef !== project.edges ||
    cached.cellsRef !== project.terrainCells
  ) {
    return undefined;
  }
  return cloneCityMapData(cached.map);
}

/**
 * コンパイル済み CityMapData を WeakMap キャッシュへ保存する
 * @param project マッププロジェクト
 * @param mapId マップ ID
 * @param cityMap コンパイル済み CityMapData
 */
function storeCompiledCityMap(project: MapProject, mapId: MapId, cityMap: CityMapData): void {
  let byMapId = compiledCityMapCache.get(project);
  if (!byMapId) {
    byMapId = new Map();
    compiledCityMapCache.set(project, byMapId);
  }
  byMapId.set(mapId, {
    nodesRef: project.nodes,
    edgesRef: project.edges,
    cellsRef: project.terrainCells,
    map: cityMap,
  });
}

/**
 * v3 MapProject を本体ランタイム用 CityMapData へコンパイルする
 * 同一 MapProject（かつ主要配列参照が一致）に対しては WeakMap キャッシュから複製を返す。
 * @param project マッププロジェクト
 * @param mapId マップ ID
 * @returns ランタイム用マップ
 */
export function compileV3ProjectToCityMap(project: MapProject, mapId: MapId): CityMapData {
  const cached = getCachedCompiledCityMap(project, mapId);
  if (cached) return cached;
  const ts = MAP_TILE_SIZE_METERS;
  const g: TileGrid = {
    ts,
    width: Math.max(32, Math.round((project.spec.chunksX * CHUNK_METERS) / ts)),
    height: Math.max(32, Math.round((project.spec.chunksY * CHUNK_METERS) / ts)),
  };
  const build: TopologyBuild = { g, anchors: buildAnchors(project, g), roads: [] };
  pushEdgeRoads(project, build);

  const zones: TopologyZone[] = project.zoningAreas.map((z) => ({
    id: z.id,
    biome: (z.biome as BiomeId) || 'shibuya_neon',
    baseElevation: 1,
    polygon: z.polygon.map(([px, py]): [number, number] => [Math.round(px / ts), Math.round(py / ts)]),
  }));
  const topology: TopologyData = {
    version: '2.0',
    gridSize: { width: g.width, height: g.height },
    chunkSize: 16,
    tileMeters: ts,
    anchors: build.anchors,
    roads: build.roads,
    elevatedNetworks: buildElevatedNetworks(project, ts),
    zones,
    biomeSpawns: buildBiomeSpawnsFromMeta(project),
    railPaths: buildRailEdgePaths(project),
    railTracks: buildRailEdgeTracks(project),
    stationSites: collectStationSites(project.tileRoles),
  };
  // 乱数の種はマップファイルの spec を正とする（組み込みのマップ一覧に無い ID でも同じに動く）
  const cityMap = compileCityMap(topology, { blocks: {} }, { patches: [] }, mapId, { seed: project.spec.seed });
  const pb = projectPlayableBounds(project);
  cityMap.playableBounds = pb;
  if (pb.hasBorder) {
    const pw = pb.maxX - pb.minX;
    const ph = pb.maxY - pb.minY;
    for (const f of cityMap.facilityZones) {
      if (f.kind === 'police_station') {
        f.x = pb.minX + pw * 0.25;
        f.y = pb.minY + ph * 0.25;
      } else if (f.kind === 'fire_station') {
        f.x = pb.minX + pw * 0.75;
        f.y = pb.minY + ph * 0.25;
      } else if (f.kind === 'hospital') {
        f.x = pb.minX + pw * 0.25;
        f.y = pb.minY + ph * 0.75;
      }
    }
  }

  // 10m 配置ブロック (placeChunkBlocks) の建物・公園・水域と、25m 地形標高 (terrainCells) を物理マップへ同期する
  syncTerrainElevations(cityMap, project, ts);
  cityMap.biomeSpawns = buildBiomeSpawnsFromMeta(project);
  applyChunkBiomes(cityMap, project, ts);
  applyBlockCollisions(cityMap, project, ts);
  applyWorldObjects(cityMap, project, ts);
  ensureSpawnPoints(cityMap, project, ts);
  storeCompiledCityMap(project, mapId, cityMap);
  return cloneCityMapData(cityMap);
}
