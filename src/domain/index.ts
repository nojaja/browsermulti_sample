export { mulberry32, selectBlueprintRendezvous } from './math/prng';
export { generateDefaultWorldObjects, resolveWorldObjects } from './placement/objects';
export { type BlockPlacementResult, isWorldPointBlockedByGraph, placeChunkBlocks } from './placement/placement';
export {
  type BuildingCollisionPart,
  buildGroundCarriagewayMask,
  buildProceduralEnvironment,
  buildRoundedBarrelPolygon,
  collectRetainingWalls,
  type DualWaterCellDescriptor,
  type FootprintShape,
  type GrassClumpPlacement,
  type ParkPadDescriptor,
  type ProceduralBuildingDescriptor,
  type ProceduralBuildingLayer,
  type ProceduralEnvironmentResult,
  precomputeMapProject,
  type RetainingWallDescriptor,
  type RoofShape,
  type StructureKind,
  type WaterShoreCurveDescriptor,
} from './placement/proceduralStructures';
export { evaluateEdgeCenterline, quadraticBezierPoint, type Vec2 } from './road/centerline';
export {
  type EdgeCrossing,
  type EdgePointHit,
  findEdgeCrossings,
  nearestPointOnEdge,
  splitEdgeAtPoint,
  splitEdgesAtCrossings,
} from './road/graphNormalize';
export { buildProjectTerrainSurface, collectGroundCorridors, getProjectTerrainSurface } from './road/roadCorridor';
export { type JunctionKind, type RoadLayout, resolveRoadLayout } from './road/roadLayout';
export { buildRoadNetworkGeometry, type ProceduralRoadMeshData, roadWarningSeverity } from './road/roadNetwork';
export {
  collectTrafficSignalJunctions,
  isSignalizedJunction,
  type TrafficSignalJunction,
} from './road/trafficSignals';
export {
  computeViaductCrossingRaises,
  MAX_VIADUCT_HEIGHT_METERS,
  MIN_VIADUCT_HEIGHT_METERS,
  normalizeViaductHeight,
  VIADUCT_HEIGHT_STEP_METERS,
  type ViaductCrossingRaise,
  viaductCrossingRaiseAt,
} from './road/viaductHeight';
export { buildTerrainChunkMeshVertices, evaluateTerrainElevation } from './terrain/terrain';
export {
  buildTerrainSurface,
  type CliffRamp,
  type RoadCorridor,
  TERRAIN_SUBDIVISIONS,
  type TerrainSurface,
} from './terrain/terrainSurface';
