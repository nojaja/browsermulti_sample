/**
 * 建物・草・街の設備をチャンクごとに組み立てる
 */
import * as THREE from 'three';
import { planBuildingSignage } from '../../domain/placement/buildingSignage';
import { type ForestCrown, splitForestRim } from '../../domain/placement/forestCanopy';
import { latticeTowerShadowCasters } from '../../domain/placement/latticeTower';
import type {
  BrickCurbDescriptor,
  GroundEdgePadDescriptor,
  LatticeTowerDescriptor,
} from '../../domain/placement/proceduralStructures';
import { type ShadowCaster, type ShadowField, buildingShadowCasters } from '../../domain/placement/projectedShadow';
import type { RooftopShadow } from '../../domain/placement/rooftopMesh';
import {
  type AwningPlacement,
  type EntrancePlacement,
  type FlagPlacement,
  type StreetDressingPlan,
  type StreetDressingSurfaces,
  awningShadowCaster,
} from '../../domain/placement/streetDressing';
import { getProjectStreetFront } from '../../domain/placement/streetFront';
import { planGuardrails, type RoadLineLookup } from '../../domain/placement/streetFurniture';
import { type StreetLightPlacement, streetLightShadowCasters } from '../../domain/placement/streetLights';
import type { StreetTreePlacement } from '../../domain/placement/streetTrees';
import { type TactileTile, planTactilePaving } from '../../domain/placement/tactilePaving';
import type { StationStructure } from '../../domain/rail/stationStructure';
import type { BusStopPlacement } from '../../domain/road/busStops';
import type { GroundFootprint } from '../../domain/road/groundFootprint';
import { getProjectTerrainSurface } from '../../domain/road/roadCorridor';
import { getCachedRoadLayout } from '../../domain/road/roadLayout';
import { getProjectRoadSurfaces } from '../../domain/road/walkSurface';
import type { MapProject } from '../../domain/schema/mapSchema';
import type { TerrainSurface } from '../../domain/terrain/terrainSurface';
import { buildBuildingSignageMesh } from '../buildings/BuildingSignageMesh';
import { buildGiantVisionGlowMesh, buildGiantVisionMesh } from '../buildings/GiantVisionMesh';
import { buildLatticeTowerHullMesh, buildLatticeTowerMesh } from '../buildings/LatticeTowerMesh';
import { createBiomeLookup, planChunkRooftops } from '../buildings/RooftopLayer';
import { buildStationGroup, stationShadowCasters } from '../buildings/StationMesh';
import { buildParkTreeMesh } from '../environment/ParkTreeMesh';
import {
  buildAwningAndPoleMesh,
  buildFlagClothMesh,
  buildGuardrailMesh,
  flagShadowCasters,
} from '../environment/StreetDressingMesh';
import { compactStaticGeometry } from '../geometry/CompactGeometry';
import {
  GRASS_MAX_INSTANCES_PER_CHUNK,
  GRASS_SHELL_LAYERS,
  buildGrassClumpGroup,
  selectGrassInstancesForBudget,
} from '../geometry/GrassShellMesh';
import {
  buildParkPadsMesh,
  buildPlazaPadsMesh,
  buildProceduralBuildingsMesh,
  buildProceduralBuildingsXrayCapsMesh,
  buildProceduralRoofsMesh,
  buildRetainingWallsMesh,
  buildWaterShoreCurvesMesh,
  type RooftopMeshInput,
} from '../geometry/ProceduralMeshBuilder';
import { buildGlassGlareMesh } from '../lighting/GlassGlareMesh';
import {
  type GroundHeightFn,
  buildFootprintAoMesh,
  buildGrassShadowMesh,
  buildParkTreeShadowMesh,
  buildRooftopShadowMesh,
  buildShadowCastersMesh,
} from '../lighting/WorldShadowBuilder';
import { buildBusStopPolesGroup, busStopShadowCasters } from '../roads/BusStopMesh';
import { buildBrickCurbMesh, buildGroundEdgeMesh } from '../roads/GroundEdgeMesh';
import { buildParkingLotsMesh } from '../roads/ParkingLotMesh';
import { buildDualGridWaterMeshes, buildRiverWaterMeshes } from '../surfaces/WaterSurfaceBuilder';
import { DETAIL_CULL_NAMES, GRASS_SUB_CELL_METERS } from './ChunkCulling';
import {
  ensureChunkEntry,
  markGround,
  markNoOcclusion,
  markSeeThroughKind,
  reusableChunkFilter,
  toChunkIdx,
} from './ChunkMeshes';
import { getGrassShellTexture, getPlazaTexture, loadBuildingAtlas } from './SceneTextures';
import type {
  ChunkEnvAssets,
  GrassSubCellEntry,
  PopulateV3SceneOptions,
  PreviewSceneDescriptor,
  V3ChunkRenderEntry,
} from './SceneTypes';

interface ChunkEnvBucket {
  cx: number;
  cy: number;
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'];
  parkingLots: PreviewSceneDescriptor['proceduralEnv']['parkingLots'];
  parkPads: PreviewSceneDescriptor['proceduralEnv']['parkPads'];
  plazaPads: PreviewSceneDescriptor['proceduralEnv']['plazaPads'];
  waterShoreCurves: PreviewSceneDescriptor['proceduralEnv']['waterShoreCurves'];
  dualWaterCells: PreviewSceneDescriptor['proceduralEnv']['dualWaterCells'];
  /** 種別が混ざるセルの地面と、岸のレンガの縁（env_water_grass_and_emergency_vfx.md §3.5・§3.6） */
  groundEdgePads: GroundEdgePadDescriptor[];
  brickCurbs: BrickCurbDescriptor[];
  /** 河川エッジの水面の帯（river_and_bridge §4） */
  riverStrips: PreviewSceneDescriptor['proceduralEnv']['riverStrips'];
  grassClumps: PreviewSceneDescriptor['proceduralEnv']['grassClumps'];
  parkTrees: PreviewSceneDescriptor['proceduralEnv']['parkTrees'];
  /** 森の樹冠（visual_update_daytime_tokyo.md §7.2.2） */
  forestRim: ForestCrown[];
  /** 森の内側の木（幹と影を省く） */
  forestInner: ForestCrown[];
  retainingWalls: PreviewSceneDescriptor['proceduralEnv']['retainingWalls'];
  /** 日除け・のぼり旗（visual_update_daytime_tokyo.md §9.2） */
  awnings: AwningPlacement[];
  /** 日除けの下の入口（Phase 7 フィードバック） */
  entrances: EntrancePlacement[];
  flags: FlagPlacement[];
  /** 点字ブロック（Phase 7 フィードバック） */
  tactile: TactileTile[];
  /** 道路沿いの街灯（§10.8） */
  streetLights: StreetLightPlacement[];
  /** 4車線道路のバス停標識柱 */
  busStops: BusStopPlacement[];
  /** 街路樹（visual_update_daytime_tokyo.md §7.2.1） */
  streetTrees: StreetTreePlacement[];
  /** 駅のホーム・上屋・駅舎と看板（rail_station §3） */
  station: StationStructure;
  /** 鉄塔（roppongi_plateau_map §6.2） */
  latticeTowers: LatticeTowerDescriptor[];
}

/**
 * 森の木を、縁と内側に分けてチャンクへ振り分ける。
 * 縁はチャンクの中の木だけで決める（隣のチャンクを読み込んでいるかどうかで、描く物が変わらないように）
 * @param buckets チャンクバケット
 * @param crowns 森の木
 */
function distributeForest(buckets: Map<string, ChunkEnvBucket>, crowns: readonly ForestCrown[]): void {
  const byChunk = new Map<ChunkEnvBucket, ForestCrown[]>();
  for (const t of crowns) {
    const bucket = getOrCreateChunkBucket(buckets, toChunkIdx(t.x), toChunkIdx(t.y));
    const list = byChunk.get(bucket);
    if (list) list.push(t);
    else byChunk.set(bucket, [t]);
  }
  for (const [bucket, list] of byChunk) {
    const { rim, inner } = splitForestRim(list);
    bucket.forestRim = rim;
    bucket.forestInner = inner;
  }
}

/**
 * チャンク単位のバケットを取得または初期化する
 * @param buckets バケット辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns チャンクバケット
 */
function getOrCreateChunkBucket(buckets: Map<string, ChunkEnvBucket>, cx: number, cy: number): ChunkEnvBucket {
  const key = `${cx},${cy}`;
  let b = buckets.get(key);
  if (!b) {
    b = {
      cx,
      cy,
      buildings: [],
      parkingLots: [],
      parkPads: [],
      plazaPads: [],
      waterShoreCurves: [],
      dualWaterCells: [],
      groundEdgePads: [],
      brickCurbs: [],
      riverStrips: [],
      grassClumps: [],
      parkTrees: [],
      forestRim: [],
      forestInner: [],
      retainingWalls: [],
      awnings: [],
      entrances: [],
      flags: [],
      tactile: [],
      streetLights: [],
      busStops: [],
      streetTrees: [],
      station: { solids: [], signs: [] },
      latticeTowers: [],
    };
    buckets.set(key, b);
  }
  return b;
}

/**
 * プロシージャル環境記述子をチャンクごとに分割する
 * @param env 環境記述子
 * @param dressing のぼり旗・日除け（描かなければ undefined）
 * @param tactile 点字ブロック
 * @param streetLights 道路沿いの街灯
 * @param busStops 4車線道路のバス停標識柱
 * @param streetTrees 街路樹
 * @returns チャンクバケット辞書
 */
export function splitEnvByChunk(
  env: PreviewSceneDescriptor['proceduralEnv'],
  dressing?: StreetDressingPlan,
  tactile: readonly TactileTile[] = [],
  streetLights: readonly StreetLightPlacement[] = [],
  busStops: readonly BusStopPlacement[] = [],
  streetTrees: readonly StreetTreePlacement[] = [],
): Map<string, ChunkEnvBucket> {
  const buckets = new Map<string, ChunkEnvBucket>();
  splitBuildingsByChunk(buckets, env);
  for (const p of env.parkingLots ?? []) getOrCreateChunkBucket(buckets, p.cx, p.cy).parkingLots.push(p);
  for (const p of env.parkPads) getOrCreateChunkBucket(buckets, toChunkIdx(p.x), toChunkIdx(p.y)).parkPads.push(p);
  for (const p of env.plazaPads) getOrCreateChunkBucket(buckets, toChunkIdx(p.x), toChunkIdx(p.y)).plazaPads.push(p);
  for (const s of env.waterShoreCurves)
    getOrCreateChunkBucket(buckets, toChunkIdx(s.x0), toChunkIdx(s.y0)).waterShoreCurves.push(s);
  for (const d of env.dualWaterCells)
    getOrCreateChunkBucket(buckets, toChunkIdx(d.cx), toChunkIdx(d.cy)).dualWaterCells.push(d);
  splitGroundEdgesByChunk(buckets, env);
  for (const r of env.riverStrips ?? []) {
    const [[x0, y0], [x1, y1]] = r.center;
    getOrCreateChunkBucket(buckets, toChunkIdx((x0 + x1) / 2), toChunkIdx((y0 + y1) / 2)).riverStrips.push(r);
  }
  for (const g of env.grassClumps)
    getOrCreateChunkBucket(buckets, toChunkIdx(g.x), toChunkIdx(g.y)).grassClumps.push(g);
  for (const t of env.parkTrees ?? [])
    getOrCreateChunkBucket(buckets, toChunkIdx(t.x), toChunkIdx(t.y)).parkTrees.push(t);
  distributeForest(buckets, env.forestCrowns ?? []);
  for (const rw of env.retainingWalls)
    getOrCreateChunkBucket(buckets, toChunkIdx(rw.x0), toChunkIdx(rw.y0)).retainingWalls.push(rw);
  splitStationsByChunk(buckets, env.stations);
  splitDressingByChunk(buckets, dressing, tactile, streetLights, busStops, streetTrees);
  return buckets;
}

/**
 * 境界の地面と岸のレンガの縁をチャンクのバケットへ振り分ける
 * @param buckets チャンクバケット辞書
 * @param env 環境記述子
 */
function splitGroundEdgesByChunk(
  buckets: Map<string, ChunkEnvBucket>,
  env: PreviewSceneDescriptor['proceduralEnv'],
): void {
  for (const p of env.groundEdgePads ?? [])
    getOrCreateChunkBucket(buckets, toChunkIdx(p.x), toChunkIdx(p.y)).groundEdgePads.push(p);
  for (const c of env.brickCurbs ?? [])
    getOrCreateChunkBucket(buckets, toChunkIdx(c.cx), toChunkIdx(c.cy)).brickCurbs.push(c);
}

/**
 * 建物と鉄塔をチャンクのバケットへ振り分ける
 * @param buckets チャンクバケット辞書
 * @param env 環境記述子
 */
function splitBuildingsByChunk(
  buckets: Map<string, ChunkEnvBucket>,
  env: PreviewSceneDescriptor['proceduralEnv'],
): void {
  for (const b of env.buildings) getOrCreateChunkBucket(buckets, b.cx, b.cy).buildings.push(b);
  for (const t of env.latticeTowers ?? []) getOrCreateChunkBucket(buckets, t.cx, t.cy).latticeTowers.push(t);
}

/**
 * 駅の部材と看板をチャンクのバケットへ振り分ける
 * @param buckets チャンクバケット辞書
 * @param stations 駅（無ければ undefined）
 */
function splitStationsByChunk(buckets: Map<string, ChunkEnvBucket>, stations: StationStructure | undefined): void {
  for (const solid of stations?.solids ?? []) {
    const [x, y] = solid.base[0];
    getOrCreateChunkBucket(buckets, toChunkIdx(x), toChunkIdx(y)).station.solids.push(solid);
  }
  for (const s of stations?.signs ?? []) {
    getOrCreateChunkBucket(buckets, toChunkIdx(s.x), toChunkIdx(s.y)).station.signs.push(s);
  }
}

/**
 * 沿道の飾り（のぼり旗・日除け・点字ブロック・街灯・街路樹）をチャンクのバケットへ振り分ける
 * @param buckets チャンクバケット辞書
 * @param dressing のぼり旗・日除け（描かなければ undefined）
 * @param tactile 点字ブロック
 * @param streetLights 道路沿いの街灯
 * @param busStops 4車線道路のバス停標識柱
 * @param streetTrees 街路樹
 */
function splitDressingByChunk(
  buckets: Map<string, ChunkEnvBucket>,
  dressing: StreetDressingPlan | undefined,
  tactile: readonly TactileTile[],
  streetLights: readonly StreetLightPlacement[],
  busStops: readonly BusStopPlacement[],
  streetTrees: readonly StreetTreePlacement[],
): void {
  dressing?.awnings.forEach((a, i) => {
    const bucket = getOrCreateChunkBucket(buckets, toChunkIdx(a.x), toChunkIdx(a.y));
    bucket.awnings.push(a);
    const e = dressing.entrances[i];
    if (e) bucket.entrances.push(e);
  });
  for (const f of dressing?.flags ?? [])
    getOrCreateChunkBucket(buckets, toChunkIdx(f.x), toChunkIdx(f.y)).flags.push(f);
  for (const t of tactile) getOrCreateChunkBucket(buckets, toChunkIdx(t.x), toChunkIdx(t.y)).tactile.push(t);
  for (const l of streetLights) getOrCreateChunkBucket(buckets, toChunkIdx(l.x), toChunkIdx(l.y)).streetLights.push(l);
  for (const t of streetTrees) getOrCreateChunkBucket(buckets, toChunkIdx(t.x), toChunkIdx(t.y)).streetTrees.push(t);
  for (const bs of busStops)
    getOrCreateChunkBucket(buckets, toChunkIdx(bs.poleX), toChunkIdx(bs.poleY)).busStops.push(bs);
}

/**
 * チャンクを読み直すときに作り直さず使い回す印を付ける（擁壁は全域の道路から求めるので、チャンク 1 つ分だけでは作れない）
 * @param obj 対象オブジェクト
 * @returns 同じオブジェクト（null の場合は null）
 */
function markStreamReusable<T extends THREE.Object3D | null>(obj: T): T {
  if (obj) obj.userData.streamReusable = true;
  return obj;
}

/** 草パッチの幅・高さ [m] */
const GRASS_WIDTH_METERS = 1.4;

const GRASS_HEIGHT_METERS = 0.65;

/**
 * チャンク内の草パッチを 50m サブセル単位に分割し、視界外 GPU 描画を削減する草グループを構築する。
 * @param clumps チャンク内の全草パッチ
 * @param assets 共有アセット
 * @returns 草グループとサブセル一覧（草がない場合は null）
 */
export function buildChunkGrassGroup(
  clumps: PreviewSceneDescriptor['proceduralEnv']['grassClumps'],
  assets: ChunkEnvAssets,
): { grassGroup: THREE.Group; subCells: GrassSubCellEntry[] } | null {
  const selected = selectGrassInstancesForBudget(clumps, GRASS_MAX_INSTANCES_PER_CHUNK);
  if (selected.length === 0) return null;

  const cellBuckets = new Map<string, PreviewSceneDescriptor['proceduralEnv']['grassClumps']>();
  for (const c of selected) {
    const sx = Math.floor(c.x / GRASS_SUB_CELL_METERS);
    const sy = Math.floor(c.y / GRASS_SUB_CELL_METERS);
    const key = `${sx},${sy}`;
    let list = cellBuckets.get(key);
    if (!list) {
      list = [];
      cellBuckets.set(key, list);
    }
    list.push(c);
  }

  const grassGroup = new THREE.Group();
  markGround(grassGroup);
  grassGroup.userData.gpuWindUniform = assets.windUniform;
  const subCells: GrassSubCellEntry[] = [];

  for (const [key, list] of cellBuckets.entries()) {
    const [sxStr, syStr] = key.split(',');
    const centerX = (Number(sxStr) + 0.5) * GRASS_SUB_CELL_METERS;
    const centerY = (Number(syStr) + 0.5) * GRASS_SUB_CELL_METERS;
    const subGrass = markNoOcclusion(
      buildGrassClumpGroup(
        list,
        assets.grassTex,
        {
          sliceCount: GRASS_SHELL_LAYERS,
          widthMeters: GRASS_WIDTH_METERS,
          heightMeters: GRASS_HEIGHT_METERS,
          shadowField: assets.shadowField,
        },
        assets.windUniform,
      ),
    );
    const subShadow = markNoOcclusion(
      buildGrassShadowMesh(list, GRASS_WIDTH_METERS, GRASS_HEIGHT_METERS, Number.POSITIVE_INFINITY, assets.groundAt),
    );
    if (subGrass) grassGroup.add(subGrass);
    if (subShadow) grassGroup.add(subShadow);
    subCells.push({ centerX, centerY, grass: subGrass, shadow: subShadow });
  }
  return { grassGroup, subCells };
}

/**
 * 公園の木・街路樹・森と、その影（チャンクごとに各 1 メッシュ。影を先に描く。visual_update_daytime_tokyo.md §7.2）
 * @param bucket チャンクバケット
 * @param assets 共有アセット
 * @returns 影と木（描かない指定なら空、木が無ければ null）
 */
function buildChunkParkTrees(bucket: ChunkEnvBucket, assets: ChunkEnvAssets): Array<THREE.Object3D | null> {
  if (!assets.parkTrees) return [];
  // 街路樹と森の縁の木は公園の木と同じメッシュにまとめる（ドローコールを増やさない）
  const trees = [...bucket.parkTrees, ...bucket.streetTrees, ...bucket.forestRim];
  return [
    markSeeThroughKind(buildParkTreeShadowMesh(trees, assets.groundAt), 'ground'),
    markSeeThroughKind(buildParkTreeMesh(trees, assets.windUniform, assets.shadowField), 'foliage'),
    markSeeThroughKind(buildParkTreeMesh(bucket.forestInner, assets.windUniform, assets.shadowField, false), 'foliage'),
  ];
}

/**
 * 建物の影を落とす物体に、同じ影のメッシュで描く日除け・のぼり旗を加える（足元 AO には加えない。visual_update_daytime_tokyo.md §9.2）
 * @param buildingCasters 建物の影を落とす物体
 * @param bucket チャンク環境バケット
 * @param groundAt 地面の高さ
 * @returns 影を落とす物体（新しい配列）
 */
function withDressingCasters(
  buildingCasters: ShadowCaster[],
  bucket: ChunkEnvBucket,
  groundAt: GroundHeightFn,
): ShadowCaster[] {
  const casters = [...buildingCasters];
  for (const a of bucket.awnings) casters.push(awningShadowCaster(a));
  for (const f of bucket.flags) casters.push(...flagShadowCasters(f));
  for (const l of bucket.streetLights) casters.push(...streetLightShadowCasters(l));
  for (const bs of bucket.busStops) casters.push(...busStopShadowCasters(bs));
  casters.push(...stationShadowCasters(bucket.station.solids, groundAt));
  casters.push(...bucket.latticeTowers.flatMap(latticeTowerShadowCasters));
  return casters;
}

/**
 * 1 チャンク分の擁壁（チャンクを読み直すときに使い回す）
 * @param bucket チャンク環境バケット
 * @param assets 共有アセット
 * @returns メッシュ（擁壁が無ければ null）
 */
function buildChunkRetainingWalls(bucket: ChunkEnvBucket, assets: ChunkEnvAssets): THREE.Object3D | null {
  const mesh = buildRetainingWallsMesh(bucket.retainingWalls, assets.meta, assets.tex);
  return markStreamReusable(markSeeThroughKind(mesh, 'ground'));
}

/**
 * まだ読み込まないチャンクの擁壁を作っておく（後から読み込むときに待機から取り出す）
 * @param group チャンクのグループ
 * @param bucket チャンク環境バケット
 * @param assets 共有アセット
 */
function addRetainingWalls(group: THREE.Group, bucket: ChunkEnvBucket, assets: ChunkEnvAssets): void {
  const walls = buildChunkRetainingWalls(bucket, assets);
  if (!walls) return;
  compactStaticGeometry(walls);
  group.add(walls);
}

/**
 * 1 チャンク分のプロシージャル構造物メッシュ群を、メッシュの種類ごとに区切りながら構築する
 * 途中のチャンクが画面に出ないよう、グループへはすべて作り終えてからまとめて加える。
 * @param bucket チャンク環境バケット
 * @param assets 共有アセット（アトラス・テクスチャ・風 uniform・地面の高さ）
 * @param entry チャンク可視制御エントリ
 * @yields 1 種類のメッシュを作り終えた区切り
 * @returns チャンク可視制御エントリ
 */
function* writeChunkEnvGroup(
  bucket: ChunkEnvBucket,
  assets: ChunkEnvAssets,
  entry: V3ChunkRenderEntry,
): Generator<void, V3ChunkRenderEntry, void> {
  const candidates: Array<THREE.Object3D | null> = [];
  for (const build of chunkEnvStages(bucket, assets, entry)) {
    candidates.push(...build());
    yield;
  }
  const objects = candidates.filter((obj) => obj !== null);
  for (const obj of objects) {
    compactStaticGeometry(obj);
    yield;
  }
  if (objects.length > 0) entry.group.add(...objects);
  entry.detailObjects = objects.filter((obj) => DETAIL_CULL_NAMES.has(obj.name));
  return entry;
}

/**
 * 1 チャンク分のプロシージャル構造物メッシュ群を、途中で制御を返しながら構築する
 * @param bucket チャンク環境バケット
 * @param assets 共有アセット
 * @param entry チャンク可視制御エントリ
 * @param pause メッシュの種類ごとの区切りで呼ぶ処理（予算を超えていれば制御を返す）
 * @returns チャンク可視制御エントリ
 */
export async function buildChunkEnvGroup(
  bucket: ChunkEnvBucket,
  assets: ChunkEnvAssets,
  entry: V3ChunkRenderEntry,
  pause: () => Promise<void>,
): Promise<V3ChunkRenderEntry> {
  const writer = writeChunkEnvGroup(bucket, assets, entry);
  let step = writer.next();
  while (!step.done) {
    await pause();
    step = writer.next();
  }
  return step.value;
}

/** メッシュの候補を作る処理（無いものは null） */
type ChunkEnvStage = () => Array<THREE.Object3D | null>;

/**
 * 1 チャンク分のメッシュを作る処理を、描画へ加える順に並べる
 * @param bucket チャンク環境バケット
 * @param assets 共有アセット
 * @param entry チャンク可視制御エントリ（草のサブセルを記録する）
 * @returns メッシュを作る処理
 */
function chunkEnvStages(bucket: ChunkEnvBucket, assets: ChunkEnvAssets, entry: V3ChunkRenderEntry): ChunkEnvStage[] {
  const { groundAt, windUniform } = assets;
  let roofs: THREE.Mesh | null = null;
  let roofPlans: RooftopMeshInput | undefined;
  return [
    () => [
      markSeeThroughKind(
        buildProceduralBuildingsMesh(bucket.buildings, assets.meta, assets.tex, {
          roofFinish: Boolean(assets.rooftop),
        }),
        'solid',
      ),
    ],
    () => [buildProceduralBuildingsXrayCapsMesh(bucket.buildings)],
    () => {
      roofPlans = planChunkRoofs(bucket, assets);
      return [];
    },
    () => {
      roofs = buildProceduralRoofsMesh(bucket.buildings, assets.meta, assets.tex, roofPlans);
      return [markSeeThroughKind(roofs, 'solid')];
    },
    ...chunkGroundStages(bucket, assets),
    () => buildChunkShadowMeshes(bucket, assets, roofs),
    // 窓ガラスの照り返し（チャンクごとに 1 メッシュ。visual_update_daytime_tokyo.md §7.3）
    () => (assets.glassGlare ? [markSeeThroughKind(buildGlassGlareMesh(bucket.buildings, groundAt), 'solid')] : []),
    () => buildChunkParkTrees(bucket, assets),
    // のぼり旗・日除け（チャンクごとに静的メッシュ 1 つと旗の布の InstancedMesh 1 つ。§9.2）
    () => [
      markNoOcclusion(
        buildAwningAndPoleMesh(bucket.awnings, bucket.flags, bucket.tactile, bucket.entrances, bucket.streetLights, {
          trees: bucket.streetTrees,
          groundAt,
        }),
      ),
      markNoOcclusion(buildFlagClothMesh(bucket.flags, windUniform)),
      markNoOcclusion(buildBusStopPolesGroup(bucket.busStops)),
      buildStationGroup(bucket.station),
    ],
    // 遮蔽の判定は外形を包むメッシュで行い、骨組みの細かい三角形は調べない
    () => [
      markSeeThroughKind(markNoOcclusion(buildLatticeTowerMesh(bucket.latticeTowers)), 'solid'),
      buildLatticeTowerHullMesh(bucket.latticeTowers),
    ],
    () => buildChunkSignageAndFurniture(bucket, assets),
    () => {
      const grass = buildChunkGrassGroup(bucket.grassClumps, assets);
      // 草が無ければエントリ作成時の既定（grassGroup = null・サブセル無し）のまま
      if (!grass) return [];
      entry.grassGroup = grass.grassGroup;
      entry.grassSubCells = grass.subCells;
      return [grass.grassGroup];
    },
  ];
}

/**
 * 1 チャンク分の屋上設備の配置を求める
 * @param bucket チャンク環境バケット
 * @param assets 共有アセット
 * @returns 屋根メッシュへの入力（屋上設備を描かなければ undefined）
 */
function planChunkRoofs(bucket: ChunkEnvBucket, assets: ChunkEnvAssets): RooftopMeshInput | undefined {
  const { rooftop } = assets;
  return rooftop
    ? planChunkRooftops(bucket.buildings, rooftop.biomeAt, rooftop.triangleBudget, rooftop.parapets)
    : undefined;
}

/**
 * 地面に敷くメッシュ（公園・広場・駐車場・水際・水面・地面の境界・擁壁）を作る処理
 * @param bucket チャンク環境バケット
 * @param assets 共有アセット
 * @returns メッシュを作る処理（描画へ加える順）
 */
function chunkGroundStages(bucket: ChunkEnvBucket, assets: ChunkEnvAssets): ChunkEnvStage[] {
  const { plazaTex, windUniform, surface, footprint } = assets;
  return [
    () => [markGround(buildParkPadsMesh(bucket.parkPads, surface, footprint))],
    () => [markGround(buildPlazaPadsMesh(bucket.plazaPads, plazaTex, surface, footprint))],
    () => [
      markGround(buildParkingLotsMesh(bucket.parkingLots, assets.groundAt)),
      markGround(buildWaterShoreCurvesMesh(bucket.waterShoreCurves)),
    ],
    () => {
      // 水面は四角い水域パッドではなく Dual-Grid の表示格子セルで描く（env_water_grass_and_emergency_vfx.md §3・§4）
      const water = buildDualGridWaterMeshes(bucket.dualWaterCells, windUniform);
      const river = buildRiverWaterMeshes(bucket.riverStrips, windUniform);
      return [river.bedMesh, river.waterMesh, water.bedMesh, water.waterMesh].map(markGround);
    },
    () => [
      markGround(buildGroundEdgeMesh(bucket.groundEdgePads, plazaTex, surface, footprint)),
      markSeeThroughKind(buildBrickCurbMesh(bucket.brickCurbs), 'ground'),
      buildChunkRetainingWalls(bucket, assets),
    ],
  ];
}

/**
 * チャンク内の壁面サイネージ・巨大ビジョンと大通り沿いの白いガードレールを構築する
 * @param bucket チャンクバケット
 * @param assets 共有アセット
 * @returns メッシュ候補配列
 */
function buildChunkSignageAndFurniture(bucket: ChunkEnvBucket, assets: ChunkEnvAssets): Array<THREE.Object3D | null> {
  const surfaces = assets.roadSurfaces;
  // 歩道の範囲は地形セルのあるマップでだけ求まる。街灯もそのときだけ置かれる
  if (!surfaces) return [];
  const guardrails = planGuardrails(
    bucket.streetLights,
    assets.groundAt,
    (x, y) => surfaces.isSidewalk(x, y),
    assets.roadLineOf,
  );
  const signage = planBuildingSignage(bucket.buildings, surfaces);
  return [
    markSeeThroughKind(buildBuildingSignageMesh(signage), 'solid'),
    markSeeThroughKind(buildGiantVisionMesh(signage), 'solid'),
    assets.nightLights ? markGround(buildGiantVisionGlowMesh(signage, assets.groundAt)) : null,
    markNoOcclusion(buildGuardrailMesh(guardrails)),
  ];
}

/**
 * チャンクの影のメッシュ（足元の AO 帯・建物と配置物の投影影・屋上設備とパラペットの影）
 * @param bucket チャンクバケット
 * @param assets 共有アセット
 * @param roofs 屋根メッシュ（屋上の影を userData.rooftopShadows に持つ）
 * @returns メッシュの候補
 */
function buildChunkShadowMeshes(
  bucket: ChunkEnvBucket,
  assets: ChunkEnvAssets,
  roofs: THREE.Mesh | null,
): Array<THREE.Object3D | null> {
  const { groundAt } = assets;
  const out: Array<THREE.Object3D | null> = [];
  const buildingCasters = bucket.buildings.flatMap(buildingShadowCasters);
  if (assets.footprintAo) {
    // 建物の足元の接地 AO 帯（影と同じ描画順で影より先に追加する。visual_update_daytime_tokyo.md §3.4）
    const ao = markGround(buildFootprintAoMesh(buildingCasters, groundAt));
    if (ao) ao.name = 'footprintAo';
    out.push(ao);
  }
  // 建物の投影シャドウ（collision_dent_shadow_and_vehicle_tuning.md §3）
  out.push(markGround(buildShadowCastersMesh(withDressingCasters(buildingCasters, bucket, groundAt), groundAt)));
  // 屋上設備・パラペットの影（屋上設備のあるチャンクだけ 1 メッシュ。今の太陽へずらす。visual_update_daytime_tokyo.md §10.6）
  const rooftopShadows = roofs?.userData.rooftopShadows as RooftopShadow[] | undefined;
  if (rooftopShadows) out.push(markSeeThroughKind(markNoOcclusion(buildRooftopShadowMesh(rooftopShadows)), 'solid'));
  return out;
}

/**
 * プロシージャル構造物（5層箱ビル・屋根・公園・草シェル・Dual-Grid 水域・擁壁）をチャンク単位に分割してシーンへ追加する
 * @param worldGroup 追加先
 * @param env プロシージャル環境記述子
 * @param groundAt 地面の高さ（影を貼る面）
 * @param shadowField 建物・高架の影の場（影の中の草を暗くする）
 * @param chunkEntries チャンクエントリ辞書
 */
const SCENE_BUILD_YIELD_BUDGET_MS = 12;

/**
 * 連続処理時間がバジェットを超えた場合のみイベントループへ制御を返し、メインスレッドの長時間ブロッキングを防ぐ。
 * @param state 現在のタイムスライス開始時刻を保持するオブジェクト
 * @param state.sliceStart タイムスライス開始時刻（ms）
 */
/**
 * メインスレッドを占有しすぎないよう指定予算を超えたらフレームを譲る
 * @param state スライス開始時刻状態
 * @param state.sliceStart スライス開始時刻 (ms)
 * @param budgetMs 許容スライス時間 (ms)
 */
export async function maybeYieldToMain(
  state: { sliceStart: number },
  budgetMs = SCENE_BUILD_YIELD_BUDGET_MS,
): Promise<void> {
  if (performance.now() - state.sliceStart < budgetMs) return;
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  state.sliceStart = performance.now();
}

/**
 * チャンク単位でプロシージャル環境（建物・公園・草・広場・水際）をシーンへ追加する。
 * @param worldGroup 構築先グループ
 * @param env プロシージャル環境データ
 * @param groundAt 地面高度取得関数
 * @param shadowField 建物・高架の影フィールド
 * @param chunkEntries チャンクエントリ辞書
 * @param sliceState タイムスライス管理状態
 * @param sliceState.sliceStart タイムスライス開始時刻（ms）
 * @param extra 追加の指定
 * @param extra.surface 地形表面（タイルを歩道と同じ地形メッシュへ厳密密着させるため）
 * @param extra.footprint 道路・歩道・道路脇の斜面が覆う範囲
 * @param extra.footprintAo 建物の足元の接地 AO 帯を描くか
 * @param extra.rooftop 屋上設備（バイオームを引く関数と三角形の上限）
 * @param extra.glassGlare 窓ガラスの照り返しを描くか
 * @param extra.parkTrees 公園の木を描くか
 * @param extra.nightLights 巨大ビジョンが夜の路面を照らす光を置くか
 * @param extra.streetDressing のぼり旗・日除けの配置（描かなければ undefined）
 * @param extra.tactile 点字ブロック（地形セルの無いマップは undefined）
 * @param extra.streetLights 道路沿いの街灯
 * @param extra.busStops 4車線道路のバス停標識柱
 * @param extra.streetTrees 街路樹
 * @param extra.roadSurfaces 道路・歩道の範囲判定
 * @param extra.roadLineOf 道路の線（ガードレールをカーブに沿わせる）
 * @param extra.chunkKeysFilter メッシュを生成するチャンクの集合
 * @param extra.keepsOtherWalls 逐次読込のために、範囲外のチャンクの擁壁も作っておくか
 * @param extra.signal チャンク構築の中断通知
 * @returns 構築に使用した共有アセット一式
 */
export async function addProceduralEnvironment(
  worldGroup: THREE.Group,
  env: PreviewSceneDescriptor['proceduralEnv'],
  groundAt: GroundHeightFn,
  shadowField: ShadowField,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  sliceState: { sliceStart: number },
  extra: {
    surface?: TerrainSurface;
    footprint?: GroundFootprint;
    footprintAo?: boolean;
    rooftop?: ChunkEnvAssets['rooftop'];
    glassGlare?: boolean;
    parkTrees?: boolean;
    nightLights?: boolean;
    streetDressing?: StreetDressingPlan;
    tactile?: TactileTile[];
    streetLights?: StreetLightPlacement[];
    busStops?: BusStopPlacement[];
    streetTrees?: StreetTreePlacement[];
    roadSurfaces?: StreetDressingSurfaces;
    roadLineOf?: RoadLineLookup;
    chunkKeysFilter?: Set<string>;
    keepsOtherWalls?: boolean;
    signal?: AbortSignal;
  } = {},
): Promise<ChunkEnvAssets> {
  const { surface, footprint } = extra;
  const { meta, tex } = await loadBuildingAtlas();
  const windUniform = { value: 0 };
  const assets: ChunkEnvAssets = {
    meta,
    tex,
    plazaTex: getPlazaTexture(),
    grassTex: getGrassShellTexture(),
    windUniform,
    groundAt,
    shadowField,
    surface,
    footprint,
    footprintAo: extra.footprintAo ?? false,
    rooftop: extra.rooftop,
    glassGlare: extra.glassGlare ?? false,
    parkTrees: extra.parkTrees ?? false,
    nightLights: extra.nightLights ?? false,
    roadSurfaces: extra.roadSurfaces,
    roadLineOf: extra.roadLineOf,
  };
  const buckets = splitEnvByChunk(
    env,
    extra.streetDressing,
    extra.tactile,
    extra.streetLights,
    extra.busStops,
    extra.streetTrees,
  );
  for (const [key, bucket] of buckets) {
    extra.signal?.throwIfAborted();
    const isInside = extra.chunkKeysFilter?.has(key) !== false;
    if (!isInside && !(extra.keepsOtherWalls && bucket.retainingWalls.length > 0)) continue;
    const entry = ensureChunkEntry(chunkEntries, worldGroup, bucket.cx, bucket.cy);
    if (!isInside) {
      addRetainingWalls(entry.group, bucket, assets);
      continue;
    }
    const prevLen = entry.group.children.length;
    await buildChunkEnvGroup(bucket, assets, entry, () => maybeYieldToMain(sliceState));
    for (let i = prevLen; i < entry.group.children.length; i++) {
      const child = entry.group.children[i];
      child.userData.v3TerrainOrEnv = child.userData.streamReusable !== true;
    }
    await maybeYieldToMain(sliceState);
  }
  worldGroup.userData.gpuWindUniform = windUniform;
  return assets;
}

/**
 * プロシージャル環境の追加の指定（屋上設備・日除け・点字ブロックなど）
 * @param project マッププロジェクト
 * @param options シーン構築の指定
 * @param groundAt 地面の高さ
 * @param streetLights 道路沿いの街灯（§10.8）
 * @param previewStreetDressing プレビュー用に事前計算した通り沿いの配置（任意）
 * @param busStops 4車線道路のバス停標識柱
 * @returns 追加の指定
 */
export function proceduralEnvExtra(
  project: MapProject,
  options: PopulateV3SceneOptions,
  groundAt: GroundHeightFn,
  streetLights: StreetLightPlacement[],
  previewStreetDressing?: StreetDressingPlan,
  busStops: BusStopPlacement[] = [],
): Parameters<typeof addProceduralEnvironment>[6] {
  // 地形セルのあるマップでだけ地形・歩道の範囲が求まる
  const hasCells = project.terrainCells.length > 0;
  const tactile = hasCells
    ? planTactilePaving(project, getProjectRoadSurfaces(project), groundAt, reusableChunkFilter(options))
    : undefined;
  return {
    surface: hasCells ? getProjectTerrainSurface(project) : undefined,
    footprintAo: options.footprintAo,
    rooftop: options.rooftop?.equipment
      ? {
          biomeAt: createBiomeLookup(project),
          triangleBudget: options.rooftop.triangleBudget,
          parapets: options.rooftop.parapets,
        }
      : undefined,
    glassGlare: options.glassGlare,
    parkTrees: options.parkTrees,
    nightLights: options.nightLights,
    streetDressing:
      options.streetDressing && hasCells ? (previewStreetDressing ?? getProjectStreetFront(project)) : undefined,
    // 点字ブロックは歩道の一部として常に描く（静的メッシュで日除けと同じドローコール）
    tactile,
    streetLights,
    busStops,
    roadSurfaces: hasCells ? getProjectRoadSurfaces(project) : undefined,
    /**
     * 道路の中心線
     * @param edgeId エッジ ID
     * @returns 中心線（道路でなければ undefined）
     */
    roadLineOf: (edgeId) => getCachedRoadLayout(project.nodes, project.edges).edges.get(edgeId)?.base,
    chunkKeysFilter: options.chunkKeysFilter,
    keepsOtherWalls: options.enableStreamCache,
    signal: options.preview?.signal,
  };
}
