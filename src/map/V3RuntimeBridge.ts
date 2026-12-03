import {
  buildRoadNetworkGeometry,
  buildTerrainChunkMeshVertices,
  evaluateEdgeCenterline,
  getProjectTerrainSurface,
  placeChunkBlocks,
  resolveWorldObjects,
  type TerrainSurface,
} from '../../domain/index';
import {
  type AssetManifest,
  type AssetRenderMode,
  type BlueprintSlot,
  CHUNK_METERS,
  type ChunkSummary,
  type MapEdge,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  REGION_CHUNKS,
} from '../../domain/schema/mapSchema';
import { compileCityMap } from './MapCompiler';
import type { MapId } from './MapSpecs';
import {
  BIOME_INDEX,
  type BiomeId,
  type BiomeSpawnConfig,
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
  private readonly regionLru = new Map<string, number>();
  private readonly summaries = new Map<string, ChunkSummary>();
  private playerCx = 0;
  private playerCy = 0;
  private tickCounter = 0;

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
    this.tickCounter++;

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
   * リージョンを最近使ったものとして記録し、上限を超えた古いリージョンを捨てる
   * @param key リージョンキー（"rx_ry"）
   */
  private touchRegion(key: string): void {
    if (this.regionLru.has(key)) {
      this.regionLru.delete(key);
    }
    this.regionLru.set(key, this.tickCounter);
    while (this.regionLru.size > this.maxCachedRegions) {
      const oldestKey = this.regionLru.keys().next().value;
      if (oldestKey !== undefined) {
        this.regionLru.delete(oldestKey);
      }
    }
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
    return Array.from(this.regionLru.keys());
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
 * 論理アセット ID から描画方式 (mesh_3d / sprite_stack) を解決する
 * @param manifest アセットマニフェスト
 * @param assetId 論理アセット ID
 * @returns 描画方式
 */
export function resolveRenderModeForAsset(manifest: AssetManifest, assetId: string): AssetRenderMode {
  const item = manifest.items[assetId];
  if (!item) {
    throw new Error(`Asset not found in manifest: ${assetId}`);
  }
  return item.renderMode;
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
  onUpdate: (payload: { project: MapProject; focusCx: number; focusCy: number }) => void,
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
    const data = event.data as { type?: string; project?: MapProject; focusCx?: number; focusCy?: number } | undefined;
    if (data?.type === 'MAP_PREVIEW_UPDATE' && data.project) {
      onUpdate({
        project: data.project,
        focusCx: data.focusCx ?? 0,
        focusCy: data.focusCy ?? 0,
      });
    }
  };
  return () => {
    channel.close();
  };
}

export interface PreviewModelInstance {
  assetId: string;
  modelPath: string;
  x: number;
  y: number;
  z: number;
  rotationRad: number;
  scale: number;
}

export interface PreviewV2Building {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  colorHex: number;
}

export interface PreviewSceneDescriptor {
  terrainVertices: Float32Array[];
  roadVertices: Float32Array;
  sidewalkVertices: Float32Array;
  lineVertices: Float32Array;
  decalVertices: Float32Array;
  crosswalkDecals: Array<{ kind: string; x: number; y: number; z: number; angle: number; width?: number }>;
  pickupMarkers: Array<{ id: string; kind: string; x: number; y: number; z: number }>;
  modelInstances: PreviewModelInstance[];
  v2Buildings: PreviewV2Building[];
}

/** ワールドオブジェクトの種類 → 描画アセット ID */
const WORLD_OBJECT_ASSETS: Record<string, string> = {
  lamp: 'light-square',
  vending: 'vending_machine',
  traffic_light: 'traffic_light_standard',
  paint_shop: 'paint_shop_gate',
  crusher: 'car_crusher_unit',
};
/** v2 変換マップのビル色 */
const V2_PALETTE = [0x94a3b8, 0xa5b4fc, 0x99f6e4, 0xcbd5e1, 0x93c5fd];

/**
 * 全チャンクについて配置ブロックの中心（ワールド座標）ごとに処理する
 * @param project マッププロジェクト
 * @param slots 配置に使うブループリント
 * @param visit ブロックごとの処理
 */
function forEachPlacedBlock(
  project: MapProject,
  slots: BlueprintSlot[],
  visit: (b: ReturnType<typeof placeChunkBlocks>[number], cx: number, cy: number, wx: number, wy: number) => void,
): void {
  const { chunksX, chunksY } = project.spec;
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      for (const b of placeChunkBlocks(project, cx, cy, slots)) {
        const wx = cx * CHUNK_METERS + (b.bx + 0.5) * PLACEMENT_BLOCK_METERS;
        const wy = cy * CHUNK_METERS + (b.by + 0.5) * PLACEMENT_BLOCK_METERS;
        visit(b, cx, cy, wx, wy);
      }
    }
  }
}

/**
 * v2 変換マップ用の箱ビル（配置ブロックごとに高さと色を決定論的に決める）
 * @param project マッププロジェクト
 * @returns 箱ビル
 */
function v2BuildingBoxes(project: MapProject): PreviewV2Building[] {
  const out: PreviewV2Building[] = [];
  const v2Slot: BlueprintSlot[] = [{ assetId: 'v2_building_box', weight: 1, span: [1, 1], alignToRoad: false }];
  forEachPlacedBlock(project, v2Slot, (b, cx, cy, wx, wy) => {
    const hash = Math.abs((cx * 16 + b.bx) * 17 + (cy * 16 + b.by) * 31 + project.spec.seed);
    out.push({
      x: wx,
      y: wy,
      z: getProjectTerrainSurface(project).meshHeightAt(wx, wy),
      w: PLACEMENT_BLOCK_METERS * 0.94,
      d: PLACEMENT_BLOCK_METERS * 0.94,
      h: 10 + (hash % 7) * 4.5,
      colorHex: V2_PALETTE[hash % V2_PALETTE.length],
    });
  });
  return out;
}

/**
 * マニフェストの建物ブループリントで配置ブロックを埋め、モデル配置を積む
 * @param project マッププロジェクト
 * @param manifest アセットマニフェスト
 * @param out 出力先
 */
function pushBlueprintInstances(project: MapProject, manifest: AssetManifest, out: PreviewModelInstance[]): void {
  const buildingPool: BlueprintSlot[] = Object.values(manifest.items)
    .filter((item) => item.assetId.startsWith('building'))
    .slice(0, 12)
    .map((item) => ({
      assetId: item.assetId,
      weight: 1,
      span: item.spanBlocks,
      alignToRoad: Boolean(item.alignToRoad),
    }));
  if (buildingPool.length === 0) return;
  forEachPlacedBlock(project, buildingPool, (b, _cx, _cy, wx, wy) => {
    const item = manifest.items[b.assetId];
    if (!item?.modelPath) return;
    out.push({
      assetId: b.assetId,
      modelPath: item.modelPath,
      x: wx,
      y: wy,
      z: getProjectTerrainSurface(project).meshHeightAt(wx, wy),
      rotationRad: b.rotationRad,
      scale: item.scaleFactor ?? 1.0,
    });
  });
}

/**
 * 配置オブジェクトのワールド標高 Z を解決する
 * @param project マッププロジェクト
 * @param obj 配置オブジェクト
 * @param hasTerrain 地形セルがあるか
 * @returns 標高 (m)
 */
function resolveObjectZ(
  project: MapProject,
  obj: ReturnType<typeof resolveWorldObjects>[number],
  hasTerrain: boolean,
): number {
  if (obj.heightMode === 'manual' || !hasTerrain) return obj.z;
  return getProjectTerrainSurface(project).meshHeightAt(obj.x, obj.y);
}

/**
 * ワールドオブジェクト（アイテム位置マーカー・街灯・自販機・信号機・施設・その他アセット）
 * @param project マッププロジェクト
 * @param manifest アセットマニフェスト
 * @param models モデル配置の出力先
 * @returns アイテム配置位置マーカー
 */
function collectWorldObjects(
  project: MapProject,
  manifest: AssetManifest,
  models: PreviewModelInstance[],
): PreviewSceneDescriptor['pickupMarkers'] {
  const pickupMarkers: PreviewSceneDescriptor['pickupMarkers'] = [];
  const hasTerrain = project.terrainCells.length > 0;
  for (const obj of resolveWorldObjects(project)) {
    const resolvedZ = resolveObjectZ(project, obj, hasTerrain);
    if (obj.kind.startsWith('pickup')) {
      pickupMarkers.push({ id: obj.id, kind: obj.kind, x: obj.x, y: obj.y, z: resolvedZ });
      continue;
    }
    const assetId = obj.kind === 'other_asset' ? obj.assetId : WORLD_OBJECT_ASSETS[obj.kind];
    const item = assetId ? manifest.items[assetId] : undefined;
    if (!item?.modelPath) continue;
    models.push({
      assetId: item.assetId,
      modelPath: item.modelPath,
      x: obj.x,
      y: obj.y,
      z: resolvedZ,
      rotationRad: obj.rotationRad ?? 0,
      scale: item.scaleFactor ?? 1.0,
    });
  }
  return pickupMarkers;
}

/**
 * 全チャンクの地形メッシュ
 * @param project マッププロジェクト
 * @param surface 地形表面（地形セルが空なら undefined = 平坦）
 * @returns チャンク（行優先）ごとの頂点
 */
function chunkTerrainVertices(project: MapProject, surface: TerrainSurface | undefined): Float32Array[] {
  const out: Float32Array[] = [];
  const { chunksX, chunksY } = project.spec;
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) out.push(buildTerrainChunkMeshVertices(project, cx, cy, surface));
  }
  return out;
}

/**
 * 実ゲームプレビュー用の 25m 地形・4レイヤー道路・建物・沿道プロップ・アイテム配置記述子を生成する
 * @param project マッププロジェクト
 * @param manifest アセットマニフェスト
 * @returns シーン記述子
 */
export function buildPreviewSceneDescriptor(project: MapProject, manifest: AssetManifest): PreviewSceneDescriptor {
  // 地形メッシュ・道路・配置は同じ地形表面（地上道路の道路帯で崖をスロープ化したもの）を参照する
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  const terrainVertices = chunkTerrainVertices(project, surface);
  const road = buildRoadNetworkGeometry(
    project.nodes,
    project.edges,
    project.terrainCells,
    project.spec.chunksX,
    surface,
  );
  const modelInstances: PreviewModelInstance[] = [];
  const isV2Buildings = project.style?.buildingStyle === 'v2_window_box';
  const v2Buildings = isV2Buildings ? v2BuildingBoxes(project) : [];
  if (!isV2Buildings) pushBlueprintInstances(project, manifest, modelInstances);
  const pickupMarkers = collectWorldObjects(project, manifest, modelInstances);
  return {
    terrainVertices,
    roadVertices: road.layer1RoadVertices,
    sidewalkVertices: road.layer1SidewalkVertices,
    lineVertices: road.layer2LineVertices,
    decalVertices: road.layer3DecalVertices,
    crosswalkDecals: road.layer3DecalPlacements,
    pickupMarkers,
    modelInstances,
    v2Buildings,
  };
}

const v3ProjectCache = new Map<string, MapProject>();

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
 * @returns 登録済みの v3 マップ（未登録なら undefined）
 */
export function getCachedV3MapProject(mapId: string): MapProject | undefined {
  return v3ProjectCache.get(mapId);
}

/**
 * 外部配信ファイル (./maps/v3/<mapId>.json) から v3 MapProject を非同期ロードする
 * @param mapId マップ ID
 * @returns マッププロジェクト（キャッシュ済みならそれを返す）
 */
export async function loadV3MapProject(mapId: string): Promise<MapProject> {
  const cached = v3ProjectCache.get(mapId);
  if (cached) return cached;

  if (typeof fetch === 'undefined') {
    throw new Error(`loadV3MapProject: fetch is unavailable for ${mapId}`);
  }
  const res = await fetch(`./maps/v3/${mapId}.json`);
  if (!res.ok) {
    throw new Error(`Failed to load v3 map ${mapId}: HTTP ${res.status}`);
  }
  const project = (await res.json()) as MapProject;
  v3ProjectCache.set(mapId, project);
  return project;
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
 * 旧コンパイラの建物タイルを消し、placeChunkBlocks の配置ブロックと 100% 一致する建物タイルを置く
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function applyBlockCollisions(cityMap: CityMapData, project: MapProject, ts: number): void {
  for (let i = 0; i < cityMap.tiles.length; i++) {
    if (cityMap.tiles[i] === TileType.BUILDING) cityMap.tiles[i] = TileType.PARK;
  }
  const collisionSlot: BlueprintSlot[] = [{ assetId: 'collision_block', weight: 1, span: [1, 1], alignToRoad: false }];
  forEachPlacedBlock(project, collisionSlot, (_b, _cx, _cy, wx, wy) => {
    const x0 = wx - PLACEMENT_BLOCK_METERS * 0.5;
    const y0 = wy - PLACEMENT_BLOCK_METERS * 0.5;
    const tx0 = Math.max(0, Math.floor(x0 / ts));
    const ty0 = Math.max(0, Math.floor(y0 / ts));
    const tx1 = Math.min(cityMap.width - 1, Math.floor((x0 + PLACEMENT_BLOCK_METERS - 0.1) / ts));
    const ty1 = Math.min(cityMap.height - 1, Math.floor((y0 + PLACEMENT_BLOCK_METERS - 0.1) / ts));
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) markBuildingTile(cityMap, ty * cityMap.width + tx);
    }
  });
}

/**
 * 歩道・公園タイルを建物タイルにする（道路・水域などは変えない）
 * @param cityMap コンパイル済みマップ
 * @param idx タイル番号
 */
function markBuildingTile(cityMap: CityMapData, idx: number): void {
  if (cityMap.tiles[idx] !== TileType.SIDEWALK && cityMap.tiles[idx] !== TileType.PARK) return;
  cityMap.tiles[idx] = TileType.BUILDING;
  cityMap.heights[idx] = Math.max(2, cityMap.heights[idx]);
}

/**
 * 配置オブジェクト（アイテム・施設・信号）をランタイムの各一覧とタイルへ反映する
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function applyWorldObjects(cityMap: CityMapData, project: MapProject, ts: number): void {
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
      case 'traffic_light':
        cityMap.trafficLightZones.push({ id: obj.id, x: obj.x, y: obj.y, radius: 14, cycleSec: 12, phaseOffsetSec: 0 });
        break;
      default:
        break;
    }
  }
}

/**
 * 周囲 3x3 に建物・水域が無く、外周でもないタイルか
 * @param cityMap コンパイル済みマップ
 * @param tx タイル X
 * @param ty タイル Y
 * @returns スポーンに安全なら true
 */
function isSafeSpawnTile(cityMap: CityMapData, tx: number, ty: number): boolean {
  if (tx < 1 || ty < 1 || tx >= cityMap.width - 1 || ty >= cityMap.height - 1) return false;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const t = cityMap.tiles[(ty + dy) * cityMap.width + (tx + dx)];
      if (t === TileType.BUILDING || t === TileType.WATER) return false;
    }
  }
  return true;
}

/**
 * 建物・水域にかかるスポーン地点を除き、4 か所未満ならノード周辺、さらに足りなければ格子状に補う
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function ensureSpawnPoints(cityMap: CityMapData, project: MapProject, ts: number): void {
  cityMap.spawnPoints = cityMap.spawnPoints.filter((sp) =>
    isSafeSpawnTile(cityMap, Math.floor(sp.x / ts), Math.floor(sp.y / ts)),
  );
  // まずノード座標の周辺（道路・交差点）から安全なスポーン地点を探索（最大6人対戦向けに最低6か所確保）
  if (cityMap.spawnPoints.length < 6) addNodeSpawnPoints(cityMap, project, ts);
  // 8か所未満または全スポーン地点が狭域に偏っている場合、四隅寄りの遠方地点を補う
  if (cityMap.spawnPoints.length < 8) addGridSpawnPoints(cityMap, ts);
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
 * @param cityMap コンパイル済みマップ
 * @param ts 1 タイルのメートル数
 */
function addGridSpawnPoints(cityMap: CityMapData, ts: number): void {
  const candidates = collectSafeSpawnCandidates(cityMap, ts);
  while (cityMap.spawnPoints.length < 8 && candidates.length > 0) {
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
    table[b.id as BiomeId] = {
      car_density: b.carDensity ?? 600,
      ped_density: b.pedDensity ?? 600,
      car_multiplier: b.carMultiplier ?? 1.0,
      ped_multiplier: b.pedMultiplier ?? 1.0,
      good_car_ratio: b.goodCarRatio,
      bad_car_ratio: b.badCarRatio,
      police_car_ratio: b.policeCarRatio,
      gang_car_ratio: b.gangCarRatio,
      carthief_ratio: b.carthiefRatio,
      mugger_ratio: b.muggerRatio,
      elvis_ratio: b.elvisRatio,
      gang_char_ratio: b.gangCharRatio,
      police_ped_ratio: b.policePedRatio,
    };
  }
  return table;
}

/**
 * chunkBiomes の設定を CityMapData.biomes へ同期する
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function applyChunkBiomes(cityMap: CityMapData, project: MapProject, ts: number): void {
  const chunkBiomes = project.chunkBiomes;
  if (!chunkBiomes) return;
  for (let ty = 0; ty < cityMap.height; ty++) {
    const cy = Math.floor((ty * ts) / CHUNK_METERS);
    for (let tx = 0; tx < cityMap.width; tx++) {
      const cx = Math.floor((tx * ts) / CHUNK_METERS);
      const bId = chunkBiomes[`${cx},${cy}`] as BiomeId | undefined;
      if (bId && BIOME_INDEX[bId] !== undefined) {
        cityMap.biomes[ty * cityMap.width + tx] = BIOME_INDEX[bId];
      }
    }
  }
}

/**
 * v3 MapProject を本体ランタイム用 CityMapData へコンパイルする
 * @param project マッププロジェクト
 * @param mapId マップ ID
 * @returns ランタイム用マップ
 */
export function compileV3ProjectToCityMap(project: MapProject, mapId: MapId): CityMapData {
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
  };
  const cityMap = compileCityMap(topology, { blocks: {} }, { patches: [] }, mapId);

  // 10m 配置ブロック (placeChunkBlocks) の建物・公園・水域と、25m 地形標高 (terrainCells) を物理マップへ同期する
  syncTerrainElevations(cityMap, project, ts);
  applyChunkBiomes(cityMap, project, ts);
  applyBlockCollisions(cityMap, project, ts);
  applyWorldObjects(cityMap, project, ts);
  ensureSpawnPoints(cityMap, project, ts);
  return cityMap;
}
