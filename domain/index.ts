import type {
  BlueprintSlot,
  MapEdge,
  MapNode,
  MapProject,
  TerrainCell,
} from './schema/mapSchema';

export function mulberry32(_seed: number): () => number {
  throw new Error('Not implemented: mulberry32');
}

export function selectBlueprintRendezvous(
  _candidates: BlueprintSlot[],
  _worldX: number,
  _worldY: number,
  _seed: number,
): BlueprintSlot {
  throw new Error('Not implemented: selectBlueprintRendezvous');
}

export function evaluateTerrainElevation(
  _cells: TerrainCell[],
  _chunksX: number,
  _worldX: number,
  _worldY: number,
): { z: number; slopeRadians: number; isCliffEdge: boolean } {
  throw new Error('Not implemented: evaluateTerrainElevation');
}

export interface BlockPlacementResult {
  bx: number;
  by: number;
  assetId: string;
  rotationRad: number;
  isFallback: boolean;
}

export function placeChunkBlocks(
  _project: MapProject,
  _cx: number,
  _cy: number,
  _blueprintPool: BlueprintSlot[],
): BlockPlacementResult[] {
  throw new Error('Not implemented: placeChunkBlocks');
}

export interface ProceduralRoadMeshData {
  layer1RoadVertices: Float32Array;
  layer2LineVertices: Float32Array;
  layer3DecalPlacements: Array<{ kind: string; x: number; y: number; z: number; angle: number }>;
  layer4PropPlacements: Array<{ assetId: string; x: number; y: number; z: number; angle: number }>;
  intersectionCores: Array<{ nodeId: string; polygon: Array<[number, number]> }>;
  warnings: Array<{ code: string; nodeId?: string; edgeId?: string; x: number; y: number }>;
}

export function buildRoadNetworkGeometry(
  _nodes: MapNode[],
  _edges: MapEdge[],
): ProceduralRoadMeshData {
  throw new Error('Not implemented: buildRoadNetworkGeometry');
}
