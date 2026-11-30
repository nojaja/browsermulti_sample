import { buildRoadNetworkGeometry, placeChunkBlocks } from '../../domain/index';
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

export interface PreviewSceneDescriptor {
  roadVertices: Float32Array;
  lineVertices: Float32Array;
  modelInstances: PreviewModelInstance[];
}

/**
 * 実ゲームプレビュー用の道路・建物・沿道プロップの 3D 配置記述子を生成する
 */
export function buildPreviewSceneDescriptor(project: MapProject, manifest: AssetManifest): PreviewSceneDescriptor {
  const road = buildRoadNetworkGeometry(project.nodes, project.edges);
  const modelInstances: PreviewModelInstance[] = [];

  for (const st of project.manualStamps) {
    const item = manifest.items[st.assetId];
    if (!item?.modelPath) continue;
    modelInstances.push({
      assetId: st.assetId,
      modelPath: item.modelPath,
      x: st.x,
      y: st.y,
      z: st.z,
      rotationRad: st.rotationRad,
      scale: item.scaleFactor ?? 1.0,
    });
  }

  const buildingPool: BlueprintSlot[] = Object.values(manifest.items)
    .filter((item) => item.assetId.startsWith('building'))
    .slice(0, 12)
    .map((item) => ({
      assetId: item.assetId,
      weight: 1,
      span: item.spanBlocks,
      alignToRoad: Boolean(item.alignToRoad),
    }));

  if (buildingPool.length > 0 && project.zoningAreas.length > 0) {
    for (let cy = 0; cy < project.chunksY; cy++) {
      for (let cx = 0; cx < project.chunksX; cx++) {
        const placed = placeChunkBlocks(project, cx, cy, buildingPool);
        for (const b of placed) {
          const item = manifest.items[b.assetId];
          if (!item?.modelPath) continue;
          modelInstances.push({
            assetId: b.assetId,
            modelPath: item.modelPath,
            x: cx * CHUNK_METERS + (b.bx + 0.5) * PLACEMENT_BLOCK_METERS,
            y: cy * CHUNK_METERS + (b.by + 0.5) * PLACEMENT_BLOCK_METERS,
            z: 0,
            rotationRad: b.rotationRad,
            scale: item.scaleFactor ?? 1.0,
          });
        }
      }
    }
  }

  const propItem = manifest.items['light-square'] ?? manifest.items['light-curved'];
  if (propItem?.modelPath) {
    for (const p of road.layer4PropPlacements) {
      modelInstances.push({
        assetId: propItem.assetId,
        modelPath: propItem.modelPath,
        x: p.x,
        y: p.y,
        z: p.z,
        rotationRad: p.angle,
        scale: propItem.scaleFactor ?? 1.0,
      });
    }
  }

  return {
    roadVertices: road.layer1RoadVertices,
    lineVertices: road.layer2LineVertices,
    modelInstances,
  };
}
