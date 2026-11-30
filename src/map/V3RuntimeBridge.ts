import {
  buildRoadNetworkGeometry,
  buildTerrainChunkMeshVertices,
  evaluateTerrainElevation,
  placeChunkBlocks,
  resolveWorldObjects,
} from '../../domain/index';
import {
  type AssetManifest,
  type AssetRenderMode,
  type BlueprintSlot,
  CHUNK_METERS,
  type ChunkSummary,
  type MapEdge,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  REGION_CHUNKS,
} from '../../domain/schema/mapSchema';
import { compileCityMap } from './MapCompiler';
import type { MapId } from './MapSpecs';
import { DEFAULT_BIOME_SPAWNS } from './MapTopology';
import {
  type BiomeId,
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

  constructor(options: { maxCachedRegions: number }) {
    if (options.maxCachedRegions < 1) {
      throw new Error('RegionStreamManager: maxCachedRegions must be >= 1');
    }
    this.maxCachedRegions = options.maxCachedRegions;
  }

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

  getChunkRingState(cx: number, cy: number): ChunkRingState {
    const dx = Math.abs(cx - this.playerCx);
    const dy = Math.abs(cy - this.playerCy);
    if (dx <= 1 && dy <= 1) return 'active';
    if (dx <= 2 && dy <= 2) return 'visual';
    return 'summary_only';
  }

  getLoadedRegionKeys(): string[] {
    return Array.from(this.regionLru.keys());
  }

  setChunkSummary(summary: ChunkSummary): void {
    this.summaries.set(`${summary.cx}_${summary.cy}`, summary);
  }

  getChunkSummary(cx: number, cy: number): ChunkSummary | undefined {
    return this.summaries.get(`${cx}_${cy}`);
  }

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

  constructor(edges: MapEdge[]) {
    for (const e of edges) {
      this.edgeMap.set(e.id, e);
    }
  }

  registerLoopNpc(npc: AbstractLoopNpc): void {
    if (!this.edgeMap.has(npc.edgeId)) {
      throw new Error(`AbstractNpcRunner: unknown edgeId ${npc.edgeId}`);
    }
    this.npcs.set(npc.id, { ...npc });
  }

  step(dtSec: number, isChunkLoaded: (cx: number, cy: number) => boolean): void {
    const defaultEdgeLength = CHUNK_METERS;
    for (const npc of this.npcs.values()) {
      const deltaT = (npc.speedMps * dtSec) / defaultEdgeLength;
      npc.t = (npc.t + deltaT) % 1;
      const approxCx = Math.floor((npc.t * defaultEdgeLength) / CHUNK_METERS);
      npc.materialized = isChunkLoaded(approxCx, 0);
    }
  }

  getNpc(id: string): AbstractLoopNpc | undefined {
    return this.npcs.get(id);
  }
}

/**
 * 論理アセット ID から描画方式 (mesh_3d / sprite_stack) を解決する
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
 */
export function canEntitiesCollideByLayer(bandA: number, bandB: number): boolean {
  return bandA === bandB;
}

/**
 * 別タブのマップエディタから BroadcastChannel 経由でプレビュー更新を受信する
 */
export function receiveEditorPreviewSync(
  channelName: string,
  onUpdate: (payload: { project: MapProject; focusCx: number; focusCy: number }) => void,
): () => void {
  if (typeof BroadcastChannel === 'undefined') {
    throw new Error('BroadcastChannel is not available in this environment');
  }
  const channel = new BroadcastChannel(channelName);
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
  crosswalkDecals: Array<{ kind: string; x: number; y: number; z: number; angle: number; width?: number }>;
  pickupMarkers: Array<{ id: string; kind: string; x: number; y: number; z: number }>;
  modelInstances: PreviewModelInstance[];
  v2Buildings: PreviewV2Building[];
}

/**
 * 実ゲームプレビュー用の 25m 地形・4レイヤー道路・建物・沿道プロップ・アイテム配置記述子を生成する
 */
export function buildPreviewSceneDescriptor(project: MapProject, manifest: AssetManifest): PreviewSceneDescriptor {
  const terrainVertices: Float32Array[] = [];
  for (let cy = 0; cy < project.chunksY; cy++) {
    for (let cx = 0; cx < project.chunksX; cx++) {
      terrainVertices.push(buildTerrainChunkMeshVertices(project, cx, cy));
    }
  }

  const road = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.chunksX);
  const modelInstances: PreviewModelInstance[] = [];

  for (const st of project.manualStamps) {
    const item = manifest.items[st.assetId];
    if (!item?.modelPath) continue;
    const groundZ = evaluateTerrainElevation(project.terrainCells, project.chunksX, st.x, st.y).z;
    modelInstances.push({
      assetId: st.assetId,
      modelPath: item.modelPath,
      x: st.x,
      y: st.y,
      z: Math.max(st.z, groundZ),
      rotationRad: st.rotationRad,
      scale: item.scaleFactor ?? 1.0,
    });
  }

  const isV2Buildings = project.style?.buildingStyle === 'v2_window_box';
  const v2Buildings: PreviewV2Building[] = [];
  const buildingPool: BlueprintSlot[] = Object.values(manifest.items)
    .filter((item) => item.assetId.startsWith('building'))
    .slice(0, 12)
    .map((item) => ({
      assetId: item.assetId,
      weight: 1,
      span: item.spanBlocks,
      alignToRoad: Boolean(item.alignToRoad),
    }));

  if (isV2Buildings) {
    const v2Slot: BlueprintSlot[] = [{ assetId: 'v2_building_box', weight: 1, span: [1, 1], alignToRoad: false }];
    const v2Palette = [0x94a3b8, 0xa5b4fc, 0x99f6e4, 0xcbd5e1, 0x93c5fd];
    for (let cy = 0; cy < project.chunksY; cy++) {
      for (let cx = 0; cx < project.chunksX; cx++) {
        const placed = placeChunkBlocks(project, cx, cy, v2Slot);
        for (const b of placed) {
          const wx = cx * CHUNK_METERS + (b.bx + 0.5) * PLACEMENT_BLOCK_METERS;
          const wy = cy * CHUNK_METERS + (b.by + 0.5) * PLACEMENT_BLOCK_METERS;
          const groundZ = evaluateTerrainElevation(project.terrainCells, project.chunksX, wx, wy).z;
          const hash = Math.abs((cx * 16 + b.bx) * 17 + (cy * 16 + b.by) * 31 + project.seed);
          const h = 10 + (hash % 7) * 4.5;
          v2Buildings.push({
            x: wx,
            y: wy,
            z: groundZ,
            w: PLACEMENT_BLOCK_METERS * 0.94,
            d: PLACEMENT_BLOCK_METERS * 0.94,
            h,
            colorHex: v2Palette[hash % v2Palette.length],
          });
        }
      }
    }
  } else if (buildingPool.length > 0) {
    for (let cy = 0; cy < project.chunksY; cy++) {
      for (let cx = 0; cx < project.chunksX; cx++) {
        const placed = placeChunkBlocks(project, cx, cy, buildingPool);
        for (const b of placed) {
          const item = manifest.items[b.assetId];
          if (!item?.modelPath) continue;
          const wx = cx * CHUNK_METERS + (b.bx + 0.5) * PLACEMENT_BLOCK_METERS;
          const wy = cy * CHUNK_METERS + (b.by + 0.5) * PLACEMENT_BLOCK_METERS;
          const groundZ = evaluateTerrainElevation(project.terrainCells, project.chunksX, wx, wy).z;
          modelInstances.push({
            assetId: b.assetId,
            modelPath: item.modelPath,
            x: wx,
            y: wy,
            z: groundZ,
            rotationRad: b.rotationRad,
            scale: item.scaleFactor ?? 1.0,
          });
        }
      }
    }
  }

  const pickupMarkers: PreviewSceneDescriptor['pickupMarkers'] = [];
  const objAssetMap: Record<string, string> = {
    lamp: 'light-square',
    vending: 'vending_machine',
    traffic_light: 'traffic_light_standard',
    paint_shop: 'paint_shop_gate',
    crusher: 'car_crusher_unit',
  };

  for (const obj of resolveWorldObjects(project)) {
    if (obj.kind.startsWith('pickup')) {
      pickupMarkers.push({ id: obj.id, kind: obj.kind, x: obj.x, y: obj.y, z: obj.z });
      continue;
    }
    const assetId = objAssetMap[obj.kind];
    const item = assetId ? manifest.items[assetId] : undefined;
    if (item?.modelPath) {
      modelInstances.push({
        assetId: item.assetId,
        modelPath: item.modelPath,
        x: obj.x,
        y: obj.y,
        z: obj.z,
        rotationRad: 0,
        scale: item.scaleFactor ?? 1.0,
      });
    }
  }

  return {
    terrainVertices,
    roadVertices: road.layer1RoadVertices,
    sidewalkVertices: road.layer1SidewalkVertices,
    lineVertices: road.layer2LineVertices,
    crosswalkDecals: road.layer3DecalPlacements,
    pickupMarkers,
    modelInstances,
    v2Buildings,
  };
}

const v3ProjectCache = new Map<string, MapProject>();

export function registerV3MapProject(mapId: string, project: MapProject): void {
  v3ProjectCache.set(mapId, project);
}

export function getCachedV3MapProject(mapId: string): MapProject | undefined {
  return v3ProjectCache.get(mapId);
}

/**
 * 外部配信ファイル (./maps/v3/<mapId>.json) から v3 MapProject を非同期ロードする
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

/**
 * v3 MapProject を本体ランタイム用 CityMapData へコンパイルする
 */
export function compileV3ProjectToCityMap(project: MapProject, mapId: MapId): CityMapData {
  const ts = MAP_TILE_SIZE_METERS;
  const width = Math.max(32, Math.round((project.chunksX * CHUNK_METERS) / ts));
  const height = Math.max(32, Math.round((project.chunksY * CHUNK_METERS) / ts));

  const anchors: TopologyAnchor[] = project.nodes
    .filter((n) => !n.id.includes('_wp_'))
    .map((n) => {
      const elev = evaluateTerrainElevation(project.terrainCells, project.chunksX, n.x, n.y);
      const elevLevel = Math.max(0, Math.min(2, Math.round((n.z || elev.z) / ELEVATION_STEP_METERS))) as ElevationLevel;
      return {
        id: n.id,
        name: n.id,
        gridPos: {
          x: Math.max(1, Math.min(width - 2, Math.round(n.x / ts))),
          y: Math.max(1, Math.min(height - 2, Math.round(n.y / ts))),
        },
        elevation: elevLevel,
        biome: 'shibuya_neon',
        hasTrafficLight: Boolean(n.hasTrafficLight),
      };
    });

  const anchorMap = new Map(anchors.map((a) => [a.id, a]));
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  const roads: TopologyRoad[] = [];

  for (const e of project.edges) {
    if (e.elevationMode === 'viaduct') continue;
    const fromAnchor = anchorMap.get(e.from);
    const toAnchor = anchorMap.get(e.to);
    const fromNode = nodeMap.get(e.from);
    const toNode = nodeMap.get(e.to);
    if (!fromAnchor || !toAnchor || !fromNode || !toNode) continue;
    if (e.elevationMode === 'custom' && project.terrainCells.length > 0) {
      const midGroundZ = evaluateTerrainElevation(
        project.terrainCells,
        project.chunksX,
        (fromNode.x + toNode.x) * 0.5,
        (fromNode.y + toNode.y) * 0.5,
      ).z;
      if ((e.customHeightMeters ?? 0) - midGroundZ <= -2.0) continue;
    }

    if (e.geometryType === 'spline' && e.controlPoints.length > 0) {
      const ctrl = e.controlPoints[0];
      const steps = 6;
      let prevId = e.from;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const inv = 1 - t;
        const sx = inv * inv * fromNode.x + 2 * inv * t * ctrl[0] + t * t * toNode.x;
        const sy = inv * inv * fromNode.y + 2 * inv * t * ctrl[1] + t * t * toNode.y;
        const subId = `${e.id}_sp_${i}`;
        anchors.push({
          id: subId,
          name: subId,
          gridPos: {
            x: Math.max(1, Math.min(width - 2, Math.round(sx / ts))),
            y: Math.max(1, Math.min(height - 2, Math.round(sy / ts))),
          },
          elevation: fromAnchor.elevation,
          biome: fromAnchor.biome,
          hasTrafficLight: false,
        });
        roads.push({
          id: `${e.id}_seg_${i - 1}`,
          from: prevId,
          to: subId,
          roadProfile: e.roadProfile,
          medianStyle: e.medianStyle,
          sidewalkLeft: e.sidewalkLeft,
          sidewalkRight: e.sidewalkRight,
          elevation: 1,
          trafficDensity: 0.7,
          routingStyle: 'diagonal_allowed',
        });
        prevId = subId;
      }
      roads.push({
        id: `${e.id}_seg_${steps - 1}`,
        from: prevId,
        to: e.to,
        roadProfile: e.roadProfile,
        medianStyle: e.medianStyle,
        sidewalkLeft: e.sidewalkLeft,
        sidewalkRight: e.sidewalkRight,
        elevation: 1,
        trafficDensity: 0.7,
        routingStyle: 'diagonal_allowed',
      });
    } else if (e.geometryType === 'orthogonal' && e.controlPoints.length > 0) {
      let prevId = e.from;
      for (let i = 0; i < e.controlPoints.length; i++) {
        const [cx, cy] = e.controlPoints[i];
        const subId = `${e.id}_cp_${i}`;
        anchors.push({
          id: subId,
          name: subId,
          gridPos: {
            x: Math.max(1, Math.min(width - 2, Math.round(cx / ts))),
            y: Math.max(1, Math.min(height - 2, Math.round(cy / ts))),
          },
          elevation: fromAnchor.elevation,
          biome: fromAnchor.biome,
          hasTrafficLight: false,
        });
        roads.push({
          id: `${e.id}_seg_${i}`,
          from: prevId,
          to: subId,
          roadProfile: e.roadProfile,
          medianStyle: e.medianStyle,
          sidewalkLeft: e.sidewalkLeft,
          sidewalkRight: e.sidewalkRight,
          elevation: 1,
          trafficDensity: 0.7,
          routingStyle: 'orthogonal_auto',
        });
        prevId = subId;
      }
      roads.push({
        id: `${e.id}_seg_last`,
        from: prevId,
        to: e.to,
        roadProfile: e.roadProfile,
        medianStyle: e.medianStyle,
        sidewalkLeft: e.sidewalkLeft,
        sidewalkRight: e.sidewalkRight,
        elevation: 1,
        trafficDensity: 0.7,
        routingStyle: 'orthogonal_auto',
      });
    } else {
      roads.push({
        id: e.id,
        from: e.from,
        to: e.to,
        roadProfile: e.roadProfile,
        medianStyle: e.medianStyle,
        sidewalkLeft: e.sidewalkLeft,
        sidewalkRight: e.sidewalkRight,
        elevation: 1,
        trafficDensity: 0.7,
        routingStyle: e.geometryType === 'line' ? 'diagonal_allowed' : 'orthogonal_auto',
      });
    }
  }

  const elevatedNetworks: ElevatedNetwork[] = [];
  const railWaypoints = project.nodes
    .filter((n) => n.id.includes('_wp_'))
    .map((n): [number, number] => [Math.round(n.x / ts), Math.round(n.y / ts)]);
  if (railWaypoints.length >= 2) {
    elevatedNetworks.push({
      id: 'v3_elevated_net',
      type: 'railway_loop',
      elevationOffset: 2,
      isOuterBoundary: mapId === 'yamanote_full',
      waypoints: railWaypoints,
    });
  }

  const zones: TopologyZone[] = project.zoningAreas.map((z) => ({
    id: z.id,
    biome: (z.biome as BiomeId) || 'shibuya_neon',
    baseElevation: 1,
    polygon: z.polygon.map(([px, py]): [number, number] => [Math.round(px / ts), Math.round(py / ts)]),
  }));

  const topology: TopologyData = {
    version: '2.0',
    gridSize: { width, height },
    chunkSize: 16,
    tileMeters: ts,
    anchors,
    roads,
    elevatedNetworks,
    zones,
    biomeSpawns: DEFAULT_BIOME_SPAWNS,
  };

  const cityMap = compileCityMap(topology, { blocks: {} }, { patches: [] }, mapId);

  // 10m 配置ブロック (placeChunkBlocks) の建物・公園・水域と、25m 地形標高 (terrainCells) を物理マップへ同期する
  if (project.terrainCells.length > 0) {
    for (let ty = 0; ty < cityMap.height; ty++) {
      for (let tx = 0; tx < cityMap.width; tx++) {
        const wx = (tx + 0.5) * ts;
        const wy = (ty + 0.5) * ts;
        const elev = evaluateTerrainElevation(project.terrainCells, project.chunksX, wx, wy).z;
        cityMap.baseElevations[ty * cityMap.width + tx] = Math.max(
          0,
          Math.min(255, Math.round(elev / ELEVATION_STEP_METERS)),
        );
      }
    }
  }

  // まず旧コンパイラの建物タイルをクリアし、placeChunkBlocks の結果と 100% 一致させる
  for (let i = 0; i < cityMap.tiles.length; i++) {
    if (cityMap.tiles[i] === TileType.BUILDING) {
      cityMap.tiles[i] = TileType.PARK;
    }
  }
  const collisionSlot: BlueprintSlot[] = [{ assetId: 'collision_block', weight: 1, span: [1, 1], alignToRoad: false }];
  for (let cy = 0; cy < project.chunksY; cy++) {
    for (let cx = 0; cx < project.chunksX; cx++) {
      const placed = placeChunkBlocks(project, cx, cy, collisionSlot);
      for (const b of placed) {
        const x0 = cx * CHUNK_METERS + b.bx * PLACEMENT_BLOCK_METERS;
        const y0 = cy * CHUNK_METERS + b.by * PLACEMENT_BLOCK_METERS;
        const tx0 = Math.max(0, Math.floor(x0 / ts));
        const ty0 = Math.max(0, Math.floor(y0 / ts));
        const tx1 = Math.min(cityMap.width - 1, Math.floor((x0 + PLACEMENT_BLOCK_METERS - 0.1) / ts));
        const ty1 = Math.min(cityMap.height - 1, Math.floor((y0 + PLACEMENT_BLOCK_METERS - 0.1) / ts));
        for (let ty = ty0; ty <= ty1; ty++) {
          for (let tx = tx0; tx <= tx1; tx++) {
            const idx = ty * cityMap.width + tx;
            if (cityMap.tiles[idx] === TileType.SIDEWALK || cityMap.tiles[idx] === TileType.PARK) {
              cityMap.tiles[idx] = TileType.BUILDING;
              cityMap.heights[idx] = Math.max(2, cityMap.heights[idx]);
            }
          }
        }
      }
    }
  }

  for (const obj of project.objects ?? []) {
    const tx = Math.max(0, Math.min(cityMap.width - 1, Math.floor(obj.x / ts)));
    const ty = Math.max(0, Math.min(cityMap.height - 1, Math.floor(obj.y / ts)));
    if (obj.kind === 'pickup_weapon') {
      cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'weapon', weaponId: 'pistol' });
    } else if (obj.kind === 'pickup_health') {
      cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'health' });
    } else if (obj.kind === 'pickup_armor') {
      cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'armor' });
    } else if (obj.kind === 'pickup_powerup') {
      cityMap.pickupSpawns.push({ id: obj.id, x: obj.x, y: obj.y, kind: 'powerup', powerupType: 'invuln' });
    } else if (obj.kind === 'paint_shop') {
      cityMap.paintShops.push({ x: obj.x, y: obj.y });
      cityMap.tiles[ty * cityMap.width + tx] = TileType.PAINT_SHOP;
    } else if (obj.kind === 'crusher') {
      cityMap.crushers.push({ x: obj.x, y: obj.y });
      cityMap.tiles[ty * cityMap.width + tx] = TileType.CRUSHER;
    } else if (obj.kind === 'traffic_light') {
      cityMap.trafficLightZones.push({
        id: obj.id,
        x: obj.x,
        y: obj.y,
        radius: 14,
        cycleSec: 12,
        phaseOffsetSec: 0,
      });
    }
  }

  const isSafeSpawnTile = (tx: number, ty: number): boolean => {
    if (tx < 1 || ty < 1 || tx >= cityMap.width - 1 || ty >= cityMap.height - 1) return false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const t = cityMap.tiles[(ty + dy) * cityMap.width + (tx + dx)];
        if (t === TileType.BUILDING || t === TileType.WATER) return false;
      }
    }
    return true;
  };

  cityMap.spawnPoints = cityMap.spawnPoints.filter((sp) => {
    const tx = Math.floor(sp.x / ts);
    const ty = Math.floor(sp.y / ts);
    return isSafeSpawnTile(tx, ty);
  });

  if (cityMap.spawnPoints.length < 4) {
    // まずノード座標の周辺（道路・交差点）から安全なスポーン地点を探索
    for (const n of project.nodes) {
      const ntx = Math.floor(n.x / ts);
      const nty = Math.floor(n.y / ts);
      if (isSafeSpawnTile(ntx, nty)) {
        cityMap.spawnPoints.push({ x: (ntx + 0.5) * ts, y: (nty + 0.5) * ts });
      }
    }
  }

  if (cityMap.spawnPoints.length < 4) {
    for (let ty = 2; ty < cityMap.height - 2 && cityMap.spawnPoints.length < 8; ty += 2) {
      for (let tx = 2; tx < cityMap.width - 2 && cityMap.spawnPoints.length < 8; tx += 2) {
        if (isSafeSpawnTile(tx, ty)) {
          cityMap.spawnPoints.push({ x: (tx + 0.5) * ts, y: (ty + 0.5) * ts });
        }
      }
    }
  }

  return cityMap;
}
