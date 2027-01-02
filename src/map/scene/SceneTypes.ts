/**
 * シーン構築で受け渡すオプション・キャッシュ・チャンクの型
 */
import * as THREE from 'three';
import { buildGroundCarriagewayMask } from '../../domain/index';
import type { ShadowCaster, ShadowField } from '../../domain/placement/projectedShadow';
import type { StreetDressingPlan, StreetDressingSurfaces } from '../../domain/placement/streetDressing';
import type { RoadLineLookup } from '../../domain/placement/streetFurniture';
import type { StreetLightPlacement } from '../../domain/placement/streetLights';
import type { StreetTreePlacement } from '../../domain/placement/streetTrees';
import type { TactileTile } from '../../domain/placement/tactilePaving';
import type { BusStopPlacement } from '../../domain/road/busStops';
import type { GroundFootprint } from '../../domain/road/groundFootprint';
import type { SignalPole } from '../../domain/road/signalPoles';
import type { MapProject } from '../../domain/schema/mapSchema';
import type { TerrainSurface } from '../../domain/terrain/terrainSurface';
import type { BiomeLookup, RooftopOptions } from '../buildings/RooftopLayer';
import type { WindUniform } from '../geometry/ShellWindShader';
import type { AviationLightUniforms } from '../lighting/AviationLights';
import { collectNightGlowQuads } from '../lighting/NightGlowMesh';
import type { GroundHeightFn } from '../lighting/WorldShadowBuilder';
import { type RoadSurfaceOptions, createRoadLayerMaterials } from '../surfaces/RoadSurfaceLayers';
import { type PreviewDescriptorCache, buildPreviewSceneDescriptor } from '../V3RuntimeBridge';
import { loadBuildingAtlas } from './SceneTextures';

export interface PopulateV3SceneOptions {
  includePickupMarkers?: boolean;
  /** 建物の足元の接地 AO 帯を描くか（visual_update_daytime_tokyo.md §3.4。省略時は描かない） */
  footprintAo?: boolean;
  /** 路面ディテール・路面標示・中央分離帯の植栽（visual_update_daytime_tokyo.md §4。省略時は従来の描画） */
  roadSurface?: RoadSurfaceOptions;
  /** 屋上設備・縁の帯・航空障害灯（visual_update_daytime_tokyo.md §5。省略時は従来の描画） */
  rooftop?: RooftopOptions;
  /** 窓ガラスの照り返し（visual_update_daytime_tokyo.md §7.3。省略時は描かない） */
  glassGlare?: boolean;
  /** 公園の木と街路樹（visual_update_daytime_tokyo.md §7.2。省略時は描かない） */
  parkTrees?: boolean;
  /** のぼり旗・日除け（visual_update_daytime_tokyo.md §9.2。省略時は描かない） */
  streetDressing?: boolean;
  /**
   * カラスの止まり場の候補を userData.crowRoostCandidates に置くか（同 §9.1。省略時は置かない）。
   * 地形セルのあるマップでは 1 羽ずつの止まる面の高さ（CrowPerchFn）も userData.crowPerchAt に置く
   */
  crowRoosts?: boolean;
  /** 日本の信号機（柱・灯器・灯火）をプロシージャルに描くか（後方互換のため残置。常にプロシージャル信号機を描く） */
  japaneseSignals?: boolean;
  /** ネオン看板・街灯の光（加算合成の板。visual_update_daytime_tokyo.md §10.3。省略時は置かない） */
  nightLights?: boolean;
  /** 道路沿いの街灯（visual_update_daytime_tokyo.md §10.8。地形セルのあるマップだけ。省略時は置かない） */
  streetLights?: boolean;
  /** 構築対象とするチャンクキー（`"cx,cy"`）のフィルタ。省略時は全チャンクを構築する */
  chunkKeysFilter?: Set<string>;
  /** ワールド境界壁の生成をスキップするか（増分チャンク追加時は true） */
  skipWorldBorder?: boolean;
  /** 増分チャンクストリーミング用の不変データキャッシュを構築するか */
  enableStreamCache?: boolean;
  /** 編集中の同じマップで、範囲外を解放しながらチャンクを増分構築する設定 */
  preview?: {
    cache: V3PreviewSceneCache;
    append: boolean;
    signal: AbortSignal;
  };
}

/** 1チャンク分の分割済み三角形頂点データ */
interface ChunkTriangles {
  cx: number;
  cy: number;
  verts: Float32Array;
  heights?: Float32Array;
  colors?: Float32Array;
}

/** 1チャンク分の道路・高架・影の事前分割キャッシュ */
export interface V3PreviewRoadChunkData {
  cx: number;
  cy: number;
  roadGround?: Float32Array;
  roadElevated?: Float32Array;
  sidewalkGround?: Float32Array;
  sidewalkElevated?: Float32Array;
  tint?: ChunkTriangles;
  line?: Float32Array;
  decal?: Float32Array;
  viaductStructure?: ChunkTriangles;
  viaductCatenary?: Float32Array;
  railSleeper?: Float32Array;
  viaductPillarCap?: Float32Array;
  railTrack?: Float32Array;
  elevatedShadows: Array<{ verts: Float32Array; heights: Float32Array }>;
  pillarCasters: ShadowCaster[];
  elevatedShadowPolygons: Array<Array<[number, number]>>;
}

/** 3Dエディタでマップの編集内容が変わるまで再利用する道路・影のチャンク別キャッシュ */
export interface V3PreviewRoadCache {
  /** 分割したときの路面描画設定（変わったら作り直す） */
  surfaceKey: string;
  chunks: Map<string, V3PreviewRoadChunkData>;
  mats: ReturnType<typeof createRoadLayerMaterials>;
  viaductMat: THREE.MeshLambertMaterial;
  catenaryMat: THREE.MeshLambertMaterial;
  sleeperMat: THREE.MeshLambertMaterial;
  pillarCapMat: THREE.MeshLambertMaterial;
  railTrackMat: THREE.MeshLambertMaterial;
}

/** 3Dエディタでマップの編集内容が変わるまで再利用するCPU側の描画データ */
export interface V3PreviewSceneCache extends PreviewDescriptorCache {
  streetLights?: StreetLightPlacement[];
  busStops?: BusStopPlacement[];
  streetTrees?: StreetTreePlacement[];
  signalPolesByChunk?: Map<string, SignalPole[]>;
  roadCache?: V3PreviewRoadCache;
}

/** 増分チャンクロード時に道路・影・アセットを再計算せず使い回すためのキャッシュ */
export interface V3StreamSceneCache {
  surface?: TerrainSurface;
  /** 道路・歩道・道路脇の斜面が覆う範囲 */
  footprint?: GroundFootprint;
  carriagewayMask?: ReturnType<typeof buildGroundCarriagewayMask>;
  terrainMaterial: THREE.MeshLambertMaterial;
  groundAt: GroundHeightFn;
  shadowField: ShadowField;
  assets: ChunkEnvAssets;
  streetDressing?: StreetDressingPlan;
  tactile?: TactileTile[];
  streetLights: StreetLightPlacement[];
  busStops: BusStopPlacement[];
  streetTrees: StreetTreePlacement[];
  standbyRoadObjects: Map<string, THREE.Object3D[]>;
  /** 建物の光の作り方（後から読み込むチャンクにも、最初のチャンクと同じ光を付ける） */
  buildingLights: ChunkBuildingLights;
}

/** チャンクごとに作る建物の光の指定 */
export interface ChunkBuildingLights {
  /** 配置物を除いたマップ（街灯・地下鉄の出入口の光は、マップ全体のメッシュが持つ） */
  project: MapProject;
  groundAt: GroundHeightFn;
  /** バイオームを引く関数（屋上設備を描かないときは null） */
  biomeAt: BiomeLookup | null;
  /** 夜の光を描くか */
  nightLights: boolean;
  /** 航空障害灯がそろって使う uniform（灯を描かないときは無し） */
  aviation?: AviationLightUniforms;
}

export type PreviewSceneDescriptor = ReturnType<typeof buildPreviewSceneDescriptor>;

/** 草サブセル単位の可視制御エントリ */
export interface GrassSubCellEntry {
  centerX: number;
  centerY: number;
  grass: THREE.Object3D | null;
  shadow: THREE.Object3D | null;
}

/** チャンク単位の可視制御エントリ */
export interface V3ChunkRenderEntry {
  cx: number;
  cy: number;
  centerX: number;
  centerY: number;
  group: THREE.Group;
  grassGroup: THREE.Group | null;
  grassSubCells?: GrassSubCellEntry[];
  /** 近距離でのみ表示するディテールメッシュ（屋上影・日除け・足元AO・ガラス照り返し・のぼり旗） */
  detailObjects?: THREE.Object3D[];
  /** 夜間にだけメッシュ化する光の配置 */
  nightGlow?: { quads: ReturnType<typeof collectNightGlowQuads>; groundAt: GroundHeightFn };
}

/** チャンク構築に使う共有アセット */
export interface ChunkEnvAssets {
  meta: Awaited<ReturnType<typeof loadBuildingAtlas>>['meta'];
  tex: Awaited<ReturnType<typeof loadBuildingAtlas>>['tex'];
  plazaTex: THREE.Texture | null;
  grassTex: THREE.Texture | null;
  windUniform: WindUniform;
  groundAt: GroundHeightFn;
  shadowField: ShadowField;
  surface?: TerrainSurface;
  /** 道路・歩道・道路脇の斜面が覆う範囲（その上に出る地面を切り取る） */
  footprint?: GroundFootprint;
  /** 建物の足元の接地 AO 帯を描くか */
  footprintAo: boolean;
  /** 屋上設備（無ければ従来の屋根） */
  rooftop?: { biomeAt: BiomeLookup; triangleBudget: number; parapets: boolean };
  /** 窓ガラスの照り返しを描くか */
  glassGlare: boolean;
  /** 公園の木を描くか */
  parkTrees: boolean;
  /** 巨大ビジョンが夜の路面を照らす光を置くか */
  nightLights: boolean;
  /** 道路・歩道の範囲判定（壁面サイネージ・街路樹・ガードレール配置用） */
  roadSurfaces?: StreetDressingSurfaces;
  /** 道路の線（ガードレールをカーブに沿わせる） */
  roadLineOf?: RoadLineLookup;
}
