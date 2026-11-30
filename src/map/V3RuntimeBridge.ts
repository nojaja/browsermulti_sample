import type { AssetManifest, AssetRenderMode, ChunkSummary, MapEdge, MapProject } from '../../domain/schema/mapSchema';

export type ChunkRingState = 'active' | 'visual' | 'summary_only';

export interface AbstractLoopNpc {
  id: string;
  kind: 'bus' | 'train';
  edgeId: string;
  t: number;
  speedMps: number;
  materialized: boolean;
}

export class RegionStreamManager {
  constructor(_options: { maxCachedRegions: number }) {
    throw new Error('Not implemented: RegionStreamManager');
  }

  updatePlayerPosition(_worldX: number, _worldY: number): void {
    throw new Error('Not implemented: updatePlayerPosition');
  }

  getChunkRingState(_cx: number, _cy: number): ChunkRingState {
    throw new Error('Not implemented: getChunkRingState');
  }

  getLoadedRegionKeys(): string[] {
    throw new Error('Not implemented: getLoadedRegionKeys');
  }

  getChunkSummary(_cx: number, _cy: number): ChunkSummary | undefined {
    throw new Error('Not implemented: getChunkSummary');
  }
}

export class AbstractNpcRunner {
  constructor(_edges: MapEdge[]) {
    throw new Error('Not implemented: AbstractNpcRunner');
  }

  registerLoopNpc(_npc: AbstractLoopNpc): void {
    throw new Error('Not implemented: registerLoopNpc');
  }

  step(_dtSec: number, _isChunkLoaded: (cx: number, cy: number) => boolean): void {
    throw new Error('Not implemented: step');
  }

  getNpc(_id: string): AbstractLoopNpc | undefined {
    throw new Error('Not implemented: getNpc');
  }
}

export function resolveRenderModeForAsset(_manifest: AssetManifest, _assetId: string): AssetRenderMode {
  throw new Error('Not implemented: resolveRenderModeForAsset');
}

export function canEntitiesCollideByLayer(_bandA: number, _bandB: number): boolean {
  throw new Error('Not implemented: canEntitiesCollideByLayer');
}

export function receiveEditorPreviewSync(
  _channelName: string,
  _onUpdate: (payload: { project: MapProject; focusCx: number; focusCy: number }) => void,
): () => void {
  throw new Error('Not implemented: receiveEditorPreviewSync');
}
