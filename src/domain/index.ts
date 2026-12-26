export { mulberry32, selectBlueprintRendezvous } from './math/prng';
export {
  collectRailSharpAngleWarnings,
  minRailAngleAroundNode,
  RAIL_MIN_INTERIOR_ANGLE_DEG,
  type RailAngleWarning,
} from './rail/railAngle';
export {
  buildRailArcLengths,
  isOutsideSafeArea,
  projectTrainArcDistance,
  type RailCarPose,
  type RailPlayableBounds,
  type RailSpawnState,
  type RailTrack,
  type RailTrackPoint,
  resolveRailSpawn,
  sampleRailTrackAtDistance,
} from './rail/trainTracks';
export { generateDefaultWorldObjects, resolveWorldObjects } from './placement/objects';
export {
  buildParkingLotDescriptor,
  computeBuildingHeightAboveBase,
  hasSufficientParkingSpace,
  isReplaceableByParking,
  PARKING_HIGH_RISE_HEIGHT_METERS,
  PARKING_MAX_ROAD_GAP_METERS,
  PARKING_MIN_DEPTH,
  PARKING_MIN_WIDTH,
  PARKING_REPLACE_PROBABILITY_MOD,
  type ParkingFixtureLocal,
  type ParkingLotDescriptor,
  type ParkingRect,
  type ParkingRoadSegment,
  type ParkingStallDescriptor,
  parkingLocalToWorld,
  parkingRectsOverlap,
  resolveParkingRoadFacing,
  shouldReplaceBuildingWithParking,
} from './placement/parkingLots';
export { type BlockPlacementResult, isWorldPointBlockedByGraph, placeChunkBlocks } from './placement/placement';
export {
  type BuildingCollisionPart,
  buildGroundCarriagewayMask,
  buildProceduralEnvironment,
  buildRoundedBarrelPolygon,
  collectRetainingWalls,
  type BrickCurbDescriptor,
  type DualWaterCellDescriptor,
  type FootprintShape,
  type GrassClumpPlacement,
  type GroundEdgePadDescriptor,
  type ParkPadDescriptor,
  type ProceduralBuildingDescriptor,
  type ProceduralBuildingLayer,
  type ProceduralEnvironmentResult,
  precomputeMapProject,
  type RoofShape,
  type StructureKind,
  type WaterShoreCurveDescriptor,
} from './placement/proceduralStructures';
export type { RetainingWallDescriptor } from './schema/mapSchema';
export { evaluateEdgeCenterline, quadraticBezierPoint, type Vec2 } from './road/centerline';
export {
  type EdgeCrossing,
  type EdgePointHit,
  findEdgeCrossings,
  nearestPointOnEdge,
  splitEdgeAtPoint,
  splitEdgesAtCrossings,
  uniqueId,
} from './road/graphNormalize';
export { buildProjectTerrainSurface, collectGroundCorridors, getProjectTerrainSurface } from './road/roadCorridor';
export { type JunctionKind, type RoadLayout, resolveRoadLayout } from './road/roadLayout';
export {
  buildRoadNetworkGeometry,
  collectRoadWarnings,
  type ProceduralRoadMeshData,
  roadWarningSeverity,
} from './road/roadNetwork';
export { collectTrafficSignalJunctions, isSignalizedJunction, type TrafficSignalJunction } from './road/trafficSignals';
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
