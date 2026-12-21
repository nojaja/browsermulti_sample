import * as THREE from 'three';
import { buildGroundCarriagewayMask, buildProceduralEnvironment, buildTerrainChunkMeshVertices } from '../domain/index';
import { planBuildingSignage } from '../domain/placement/buildingSignage';
import { collectCrowRoostCandidates, collectGapRoosts, createCrowPerchFn } from '../domain/placement/crowRoosts';
import {
  buildingShadowCasters,
  computeProjectedShadowPolygon,
  createShadowField,
  projectElevatedTrianglesToGround,
  type ShadowCaster,
  type ShadowField,
} from '../domain/placement/projectedShadow';
import type { RooftopShadow } from '../domain/placement/rooftopMesh';
import { sampleSidewalkFrontage } from '../domain/placement/sidewalkFrontage';
import {
  type AwningPlacement,
  awningShadowCaster,
  type EntrancePlacement,
  type FlagPlacement,
  planStreetDressing,
  type StreetDressingPlan,
  type StreetDressingSurfaces,
} from '../domain/placement/streetDressing';
import { createStreetGroundFn, getProjectStreetFront } from '../domain/placement/streetFront';
import { planGuardrails } from '../domain/placement/streetFurniture';
import {
  planStreetLights,
  type StreetLightPlacement,
  streetLightShadowCasters,
} from '../domain/placement/streetLights';
import { createSunShadowField, elevatedTriangleCasters } from '../domain/placement/sunShadowField';
import { planTactilePaving, type TactileTile } from '../domain/placement/tactilePaving';
import { type BusStopPlacement, planBusStops } from '../domain/road/busStops';
import { getProjectTerrainSurface } from '../domain/road/roadCorridor';
import { planSignalPoles, type SignalPole } from '../domain/road/signalPoles';
import { buildViaductCatenaryVertices } from '../domain/road/viaductCatenary';
import { createUnderDeckField, viaductPillarShadowCasters } from '../domain/road/viaductShade';
import { getProjectRoadSurfaces } from '../domain/road/walkSurface';
import { type MapProject, projectPlayableBounds } from '../domain/schema/mapSchema';
import type { TerrainSurface } from '../domain/terrain/terrainSurface';
import type { CrowRoost } from '../domain/vfx/crows';
import { buildBuildingSignageMesh } from './BuildingSignageMesh';
import { buildBusStopPolesGroup, busStopShadowCasters } from './BusStopMesh';
import { buildGlassGlareMesh } from './GlassGlareMesh';
import { addNightGlow, buildNightGlowMesh, collectNightGlowQuads } from './NightGlowMesh';
import { buildParkingLotsMesh } from './ParkingLotMesh';
import { buildParkTreeMesh } from './ParkTreeMesh';
import {
  type BuildingAtlasMeta,
  buildGrassClumpGroup,
  buildParkPadsMesh,
  buildPlazaPadsMesh,
  buildProceduralBuildingsMesh,
  buildProceduralBuildingsXrayCapsMesh,
  buildProceduralRoofsMesh,
  buildRetainingWallsMesh,
  buildWaterShoreCurvesMesh,
  GRASS_MAX_INSTANCES_PER_CHUNK,
  GRASS_SHELL_LAYERS,
  selectGrassInstancesForBudget,
  type WindUniform,
} from './ProceduralMeshBuilder';
import { sleeperColors, sleeperMaterial, viaductFinish } from './RailFinish';
import { getRoadDecalMaterial, getRoadLineMaterial } from './RoadMarkingMaterial';
import {
  composeRoadLayerArrays,
  createRoadLayerMaterials,
  markSidewalkEdges,
  type RoadSurfaceOptions,
  splitColoredTrianglesByChunk,
} from './RoadSurfaceLayers';
import {
  addAviationLights,
  type BiomeLookup,
  createBiomeLookup,
  planChunkRooftops,
  type RooftopOptions,
  updateV3AviationLights,
} from './RooftopLayer';
import {
  buildAwningAndPoleMesh,
  buildFlagClothMesh,
  buildGuardrailMesh,
  flagShadowCasters,
} from './StreetDressingMesh';
import { getLiveSun } from './SunShadow';
import { buildSignalPoleMesh, signalShadowCasters, TrafficSignalLights } from './TrafficSignalMesh';
import {
  buildPreviewSceneDescriptor,
  buildPreviewSceneDescriptorInSlices,
  type PreviewDescriptorCache,
} from './V3RuntimeBridge';
import { buildDualGridWaterMeshes } from './WaterSurfaceBuilder';
import { setWindowMaskTexture } from './WindowGlowShader';
import {
  buildFootprintAoMesh,
  buildGrassShadowMesh,
  buildParkTreeShadowMesh,
  buildRooftopShadowMesh,
  buildShadowCastersMesh,
  buildShadowTrianglesMesh,
  type GroundHeightFn,
} from './WorldShadowBuilder';

const sharedTextureLoader = new THREE.TextureLoader();
let cachedBuildingAtlasPromise: Promise<{ meta: BuildingAtlasMeta | null; tex: THREE.Texture | null }> | null = null;
let cachedGrassShellTex: THREE.Texture | null = null;
let cachedPlazaTex: THREE.Texture | null = null;

/**
 * ピクセルアート調テクスチャのフィルタと色空間を設定する
 * @param tex 対象テクスチャ
 * @returns 設定済みテクスチャ
 */
function configurePixelTexture(tex: THREE.Texture): THREE.Texture {
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 4面図建物アトラス (building_atlas.png + building_atlas_meta.json) を読み込んでキャッシュする
 * @returns メタデータとテクスチャ（取得不可時は null）
 */
function loadBuildingAtlas(): Promise<{ meta: BuildingAtlasMeta | null; tex: THREE.Texture | null }> {
  if (!cachedBuildingAtlasPromise) {
    cachedBuildingAtlasPromise = (async () => {
      try {
        // fetch の無い環境では呼び出しが例外になり、下の catch で「アトラス無し」になる
        const res = await fetch('./assets/buildings/building_atlas_meta.json');
        if (!res.ok) return { meta: null, tex: null };
        const meta = (await res.json()) as BuildingAtlasMeta;
        const tex = configurePixelTexture(sharedTextureLoader.load('./assets/buildings/building_atlas.png'));
        // 夜の窓の発光の位置（アトラスと同じ並び。visual_update_daytime_tokyo_spec §10.2）
        if (meta.windowMask) {
          setWindowMaskTexture(
            configurePixelTexture(sharedTextureLoader.load(`./assets/buildings/${meta.windowMask}`)),
          );
        }
        return { meta, tex };
      } catch {
        return { meta: null, tex: null };
      }
    })();
  }
  return cachedBuildingAtlasPromise;
}

/**
 * 草シェル断面テクスチャ (grass_shells.png) を取得する
 * @returns テクスチャ（ブラウザ外では null）
 */
function getGrassShellTexture(): THREE.Texture | null {
  if (typeof Image === 'undefined') return null;
  if (!cachedGrassShellTex) {
    cachedGrassShellTex = configurePixelTexture(sharedTextureLoader.load('./assets/terrain/grass_shells.png'));
  }
  return cachedGrassShellTex;
}

/**
 * 駅前広場タイル舗装テクスチャ (plaza_pavement.png) を取得する
 * @returns テクスチャ（ブラウザ外では null）
 */
function getPlazaTexture(): THREE.Texture | null {
  if (typeof Image === 'undefined') return null;
  if (!cachedPlazaTex) {
    cachedPlazaTex = configurePixelTexture(sharedTextureLoader.load('./assets/terrain/plaza_pavement.png'));
    cachedPlazaTex.wrapS = THREE.RepeatWrapping;
    cachedPlazaTex.wrapT = THREE.RepeatWrapping;
  }
  return cachedPlazaTex;
}

export interface PopulateV3SceneOptions {
  includePickupMarkers?: boolean;
  /** 建物の足元の接地 AO 帯を描くか（visual_update_daytime_tokyo_spec §3.4。省略時は描かない） */
  footprintAo?: boolean;
  /** 路面ディテール・路面標示・中央分離帯の植栽（visual_update_daytime_tokyo_spec §4。省略時は従来の描画） */
  roadSurface?: RoadSurfaceOptions;
  /** 屋上設備・縁の帯・航空障害灯（visual_update_daytime_tokyo_spec §5。省略時は従来の描画） */
  rooftop?: RooftopOptions;
  /** 窓ガラスの照り返し（visual_update_daytime_tokyo_spec §7.3。省略時は描かない） */
  glassGlare?: boolean;
  /** 公園の木（visual_update_daytime_tokyo_spec §7.2。省略時は描かない） */
  parkTrees?: boolean;
  /** のぼり旗・日除け（visual_update_daytime_tokyo_spec §9.2。省略時は描かない） */
  streetDressing?: boolean;
  /**
   * カラスの止まり場の候補を userData.crowRoostCandidates に置くか（同 §9.1。省略時は置かない）。
   * 地形セルのあるマップでは 1 羽ずつの止まる面の高さ（CrowPerchFn）も userData.crowPerchAt に置く
   */
  crowRoosts?: boolean;
  /** 日本の信号機（柱・灯器・灯火）をプロシージャルに描くか（後方互換のため残置。常にプロシージャル信号機を描く） */
  japaneseSignals?: boolean;
  /** ネオン看板・街灯の光（加算合成の板。visual_update_daytime_tokyo_spec §10.3。省略時は置かない） */
  nightLights?: boolean;
  /** 道路沿いの街灯（visual_update_daytime_tokyo_spec §10.8。地形セルのあるマップだけ。省略時は置かない） */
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
interface V3PreviewRoadChunkData {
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
interface V3PreviewRoadCache {
  detailKey: string;
  markingsKey: string;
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
  signalPolesByChunk?: Map<string, SignalPole[]>;
  roadCache?: V3PreviewRoadCache;
}

/** 増分チャンクロード時に道路・影・アセットを再計算せず使い回すためのキャッシュ */
export interface V3StreamSceneCache {
  surface?: TerrainSurface;
  carriagewayMask?: ReturnType<typeof buildGroundCarriagewayMask>;
  terrainMaterial: THREE.MeshLambertMaterial;
  groundAt: GroundHeightFn;
  shadowField: ShadowField;
  assets: ChunkEnvAssets;
  streetDressing?: StreetDressingPlan;
  tactile?: TactileTile[];
  streetLights: StreetLightPlacement[];
  busStops: BusStopPlacement[];
  standbyRoadObjects: Map<string, THREE.Object3D[]>;
}

type PreviewSceneDescriptor = ReturnType<typeof buildPreviewSceneDescriptor>;

/**
 * チャンクバケット辞書またはエントリ辞書から (cx, cy) のレンダリングエントリを取得・作成する
 * @param entries エントリ辞書
 * @param worldGroup 親グループ
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns V3ChunkRenderEntry
 */
export function ensureChunkEntry(
  entries: Map<string, V3ChunkRenderEntry>,
  worldGroup: THREE.Group,
  cx: number,
  cy: number,
): V3ChunkRenderEntry {
  const key = `${cx},${cy}`;
  let entry = entries.get(key);
  if (!entry) {
    const group = new THREE.Group();
    worldGroup.add(group);
    entry = {
      cx,
      cy,
      centerX: (cx + 0.5) * CHUNK_SIZE_METERS,
      centerY: (cy + 0.5) * CHUNK_SIZE_METERS,
      group,
      grassGroup: null,
    };
    entries.set(key, entry);
  }
  return entry;
}

/** 1 三角形あたりの頂点配列の要素数（3 頂点 × xyz） */
const TRIANGLE_STRIDE = 9;

/**
 * 三角形頂点配列 (9要素/三角形) の各三角形の先頭オフセットを列挙する。
 * 比較で終端を判定するループを持たないため、変異で無限ループにならない。
 * @param verts 三角形頂点列
 * @returns 各三角形の先頭要素のオフセット（末尾の端数は含めない）
 */
export function triangleOffsets(verts: ArrayLike<number>): number[] {
  return strideOffsets(verts, TRIANGLE_STRIDE);
}

/**
 * 一定の要素数ごとに区切った各要素組の先頭オフセットを列挙する（末尾の端数は含めない）。
 * 比較で終端を判定するループを持たないため、変異で無限ループにならない。
 * @param values 数値列
 * @param stride 1 組あたりの要素数
 * @returns 各組の先頭要素のオフセット
 */
export function strideOffsets(values: ArrayLike<number>, stride: number): number[] {
  return Array.from({ length: Math.floor(values.length / stride) }, (_, k) => k * stride);
}

/**
 * 三角形頂点配列 (9要素/三角形) をチャンク (cx, cy) ごとに分割する
 * @param verts 三角形頂点列 ([x, y, z, ...])
 * @param heights 頂点ごとの影を落とす高さ（省略時は 0）
 * @param filter 構築対象のチャンクキー集合（省略時は全チャンク）
 * @returns チャンク座標と Float32Array のリスト
 */
export function splitTrianglesByChunk(
  verts: Float32Array,
  heights?: ArrayLike<number>,
  filter?: Set<string>,
): Array<{ cx: number; cy: number; verts: Float32Array; heights: Float32Array }> {
  const buckets = new Map<string, { cx: number; cy: number; arr: number[]; h: number[] }>();
  for (const i of triangleOffsets(verts)) {
    const cx = toChunkIdx((verts[i] + verts[i + 3] + verts[i + 6]) / 3);
    const cy = toChunkIdx((verts[i + 2] + verts[i + 5] + verts[i + 8]) / 3);
    const key = `${cx},${cy}`;
    if (filter && !filter.has(key)) continue;
    let b = buckets.get(key);
    if (!b) {
      b = { cx, cy, arr: [], h: [] };
      buckets.set(key, b);
    }
    const v = i / 3;
    b.h.push(heights?.[v] ?? 0, heights?.[v + 1] ?? 0, heights?.[v + 2] ?? 0);
    b.arr.push(
      verts[i],
      verts[i + 1],
      verts[i + 2],
      verts[i + 3],
      verts[i + 4],
      verts[i + 5],
      verts[i + 6],
      verts[i + 7],
      verts[i + 8],
    );
  }
  const out: Array<{ cx: number; cy: number; verts: Float32Array; heights: Float32Array }> = [];
  for (const b of buckets.values()) {
    out.push({ cx: b.cx, cy: b.cy, verts: new Float32Array(b.arr), heights: new Float32Array(b.h) });
  }
  return out;
}

/**
 * 25m 連続スロープ＆崖地形メッシュ（標高に応じた頂点カラーで起伏を視認しやすくする）
 * @param worldGroup 追加先
 * @param terrainVertices チャンクごとの地形頂点
 * @param chunksX 横チャンク数
 * @param chunkEntries チャンクエントリ辞書
 */
export function addTerrainMeshes(
  worldGroup: THREE.Group,
  terrainVertices: Float32Array[],
  chunksX: number,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
): void {
  const terrainMat = createTerrainMaterial();
  terrainVertices.forEach((verts, idx) => {
    addTerrainChunkMesh(worldGroup, verts, terrainMat, idx % chunksX, Math.floor(idx / chunksX), chunkEntries);
  });
}

/**
 * 地形メッシュのマテリアル（頂点色・両面）
 * 公園パッド等の polygonOffset (+1, +1) より常に奥へ描画し、遠距離で下地地形が前面に出るのを防ぐ
 * @returns マテリアル
 */
export function createTerrainMaterial(): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });
}

/**
 * 地形頂点の標高に応じた頂点カラー（低い所は暗い青緑、高い所は明るい色。-5m〜20m で線形）
 * @param verts 地形頂点（[x, 高さ, y]）
 * @returns 頂点ごとの線形 RGB
 */
export function terrainHeightColors(verts: Float32Array): Float32Array {
  const colors = new Float32Array(verts.length);
  for (const i of strideOffsets(verts, 3)) {
    const t = Math.max(0, Math.min(1, (verts[i + 1] + 5) / 25));
    colors[i] = 0.14 + t * 0.28;
    colors[i + 1] = 0.22 + t * 0.32;
    colors[i + 2] = 0.25 + t * 0.18;
  }
  return colors;
}

/**
 * 1 チャンク分の地形メッシュをチャンクエントリへ追加する（頂点が空なら何もしない）
 * @param worldGroup 追加先
 * @param verts 地形頂点（[x, 高さ, y]）
 * @param material 地形マテリアル
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param chunkEntries チャンクエントリ辞書
 */
export function addTerrainChunkMesh(
  worldGroup: THREE.Group,
  verts: Float32Array,
  material: THREE.Material,
  cx: number,
  cy: number,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
): void {
  if (verts.length === 0) return;
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  tGeo.setAttribute('color', new THREE.BufferAttribute(terrainHeightColors(verts), 3));
  tGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(tGeo, material);
  terrainMesh.name = 'terrainMesh';
  terrainMesh.userData.noOcclusion = true;
  terrainMesh.userData.v3TerrainOrEnv = true;
  ensureChunkEntry(chunkEntries, worldGroup, cx, cy).group.add(terrainMesh);
}

/**
 * 三角形頂点列をチャンク分割してメッシュを追加する（空なら何もしない）
 * @param worldGroup 追加先
 * @param verts 三角形頂点（[x, 高さ, y]）
 * @param material マテリアル
 * @param chunkEntries チャンクエントリ辞書
 * @param userDataTag 任意の userData フラグ名
 * @param name メッシュ名（省略時は無名）
 * @param extraUserDataTag 追加の userData フラグ名（省略可）
 * @param filter 構築対象のチャンクキー集合（省略時は全チャンク）
 */
export function addChunkedTriangleMesh(
  worldGroup: THREE.Group,
  verts: Float32Array,
  material: THREE.Material,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  userDataTag?: string,
  name?: string,
  extraUserDataTag?: string,
  filter?: Set<string>,
): void {
  for (const part of splitTrianglesByChunk(verts, undefined, filter)) {
    addSingleChunkMesh(
      ensureChunkEntry(chunkEntries, worldGroup, part.cx, part.cy).group,
      part.verts,
      material,
      undefined,
      userDataTag,
      name,
      extraUserDataTag,
    );
  }
}

/**
 * 道路・歩道の三角形列を「地上・スロープ面」と「高架面」に分離する
 * @param verts 三角形頂点列 ([x, y, z, ...])
 * @param groundAt 地面高さ取得関数
 * @param minElevatedHeight 高架とみなす地面からの最小高さ [m]
 * @param filter 構築対象のチャンクキー集合（省略時は全チャンク）
 * @returns 地上・スロープ頂点列と高架頂点列
 */
export function splitRoadTrianglesByElevation(
  verts: Float32Array,
  groundAt: GroundHeightFn,
  minElevatedHeight: number,
  filter?: Set<string>,
): { ground: Float32Array; elevated: Float32Array } {
  const ground: number[] = [];
  const elevated: number[] = [];
  for (const i of triangleOffsets(verts)) {
    const cx = (verts[i] + verts[i + 3] + verts[i + 6]) / 3;
    const cy = (verts[i + 1] + verts[i + 4] + verts[i + 7]) / 3;
    const cz = (verts[i + 2] + verts[i + 5] + verts[i + 8]) / 3;
    if (filter && !filter.has(`${toChunkIdx(cx)},${toChunkIdx(cz)}`)) continue;
    const target = cy - groundAt(cx, cz) >= minElevatedHeight ? elevated : ground;
    for (let k = 0; k < 9; k++) target.push(verts[i + k]);
  }
  return { ground: new Float32Array(ground), elevated: new Float32Array(elevated) };
}

/**
 * 路面の色付き層（黒ずみ・マンホール・バス専用レーン・植栽帯。visual_update_daytime_tokyo_spec §4.4）をチャンクへ追加する
 * @param worldGroup 追加先
 * @param verts 三角形頂点
 * @param colors 頂点ごとの線形 RGB
 * @param material 頂点色のマテリアル
 * @param chunkEntries チャンクエントリ辞書
 * @param filter 構築対象のチャンクキー集合（省略時は全チャンク）
 */
export function addChunkedTintMesh(
  worldGroup: THREE.Group,
  verts: Float32Array,
  colors: Float32Array,
  material: THREE.Material,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  filter?: Set<string>,
): void {
  for (const part of splitColoredTrianglesByChunk(verts, colors, filter)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(part.verts, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(part.colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = 'roadTint';
    mesh.userData.noOcclusion = true;
    ensureChunkEntry(chunkEntries, worldGroup, part.cx, part.cy).group.add(mesh);
  }
}

/**
 * 4 レイヤー道路（車道・歩道・区画線）と路面標示（横断歩道・停止線・スクランブル表示）
 * @param worldGroup 追加先
 * @param desc シーン記述子
 * @param chunkEntries チャンクエントリ辞書
 * @param roadSurface 路面ディテール・路面標示・植栽（visual_update_daytime_tokyo_spec §4）
 * @param groundAt 地面高さ取得関数（地上・スロープ面と高架面の分離に使用）
 * @param filter 構築対象のチャンクキー集合（省略時は全チャンク）
 */
export function addRoadLayers(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  roadSurface: RoadSurfaceOptions,
  groundAt?: GroundHeightFn,
  filter?: Set<string>,
): void {
  const mats = createRoadLayerMaterials(roadSurface.detail, desc.roadVertices);
  const layers = composeRoadLayerArrays(desc, roadSurface);
  if (groundAt) {
    const roadSplit = splitRoadTrianglesByElevation(desc.roadVertices, groundAt, ELEVATED_SHADOW_MIN_HEIGHT, filter);
    const swSplit = splitRoadTrianglesByElevation(desc.sidewalkVertices, groundAt, ELEVATED_SHADOW_MIN_HEIGHT, filter);
    addChunkedTriangleMesh(
      worldGroup,
      roadSplit.ground,
      mats.road,
      chunkEntries,
      'noOcclusion',
      'roadSurface',
      'noSeeThrough',
      filter,
    );
    addChunkedTriangleMesh(
      worldGroup,
      roadSplit.elevated,
      mats.road,
      chunkEntries,
      undefined,
      'roadSurface',
      undefined,
      filter,
    );
    addChunkedTriangleMesh(
      worldGroup,
      swSplit.ground,
      mats.sidewalk,
      chunkEntries,
      'noOcclusion',
      'sidewalkSurface',
      'noSeeThrough',
      filter,
    );
    addChunkedTriangleMesh(
      worldGroup,
      swSplit.elevated,
      mats.sidewalk,
      chunkEntries,
      undefined,
      'sidewalkSurface',
      undefined,
      filter,
    );
  } else {
    addChunkedTriangleMesh(
      worldGroup,
      desc.roadVertices,
      mats.road,
      chunkEntries,
      undefined,
      'roadSurface',
      undefined,
      filter,
    );
    addChunkedTriangleMesh(
      worldGroup,
      desc.sidewalkVertices,
      mats.sidewalk,
      chunkEntries,
      undefined,
      'sidewalkSurface',
      undefined,
      filter,
    );
  }
  addChunkedTintMesh(worldGroup, layers.tintVertices, layers.tintColors, mats.tint, chunkEntries, filter);
  addChunkedTriangleMesh(
    worldGroup,
    desc.lineVertices,
    getRoadLineMaterial(),
    chunkEntries,
    'noOcclusion',
    undefined,
    undefined,
    filter,
  );
  // 坂で片側が沈まないよう、ドメインが地形に密着させたメッシュをそのまま描く（terrain_elevation_and_road_draping_spec §7）
  addChunkedTriangleMesh(
    worldGroup,
    layers.decalVertices,
    getRoadDecalMaterial(),
    chunkEntries,
    'noOcclusion',
    undefined,
    undefined,
    filter,
  );
  // 床版の陰の橋脚は暗くする（visual_update_daytime_tokyo_spec §7.5）
  const finish = viaductFinish(desc.viaductStructureVertices, desc.viaductDecks);
  addChunkedTintMesh(
    worldGroup,
    finish.verts,
    finish.colors,
    new THREE.MeshLambertMaterial({ color: 0x9aa3ad, vertexColors: true, side: THREE.DoubleSide }),
    chunkEntries,
    filter,
  );
  addChunkedTriangleMesh(
    worldGroup,
    buildViaductCatenaryVertices(desc.viaductDecks),
    new THREE.MeshLambertMaterial({ color: 0x64748b, side: THREE.DoubleSide }),
    chunkEntries,
    'noOcclusion',
    undefined,
    undefined,
    filter,
  );
  addChunkedTriangleMesh(
    worldGroup,
    desc.railSleeperVertices ?? EMPTY_VERTICES,
    sleeperMaterial(),
    chunkEntries,
    undefined,
    undefined,
    undefined,
    filter,
  );
  addChunkedTriangleMesh(
    worldGroup,
    desc.viaductPillarCapVertices ?? EMPTY_VERTICES,
    new THREE.MeshLambertMaterial({ color: 0x9aa3ad, side: THREE.DoubleSide }),
    chunkEntries,
    'noSeeThrough',
    undefined,
    undefined,
    filter,
  );
  addChunkedTriangleMesh(
    worldGroup,
    desc.railTrackVertices ?? EMPTY_VERTICES,
    new THREE.MeshLambertMaterial({ color: 0xe5e7eb, side: THREE.DoubleSide }),
    chunkEntries,
    'noOcclusion',
    undefined,
    undefined,
    filter,
  );
}

/** 頂点の無い三角形列（任意レイヤーが無いとき） */
const EMPTY_VERTICES = new Float32Array(0);

/** 影を落とす高架とみなす地面からの高さ [m] */
const ELEVATED_SHADOW_MIN_HEIGHT = 2;

/**
 * フィルタ対象チャンクおよびその隣接1チャンク（影の投影ずれを吸収）のキー集合を返す
 * @param filter 構築対象のチャンクキー集合
 * @returns 隣接1チャンクまで拡張したキー集合
 */
function expandNeighborChunkKeys(filter: Set<string>): Set<string> {
  const expanded = new Set<string>();
  for (const key of filter) {
    const [cx, cy] = key.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) expanded.add(`${cx + dx},${cy + dy}`);
    }
  }
  return expanded;
}

/**
 * フィルタ対象チャンクおよびその隣接1チャンク（影の投影ずれを吸収）に重心が入る三角形だけを抽出する
 * @param verts 三角形頂点列
 * @param filter 構築対象のチャンクキー集合
 * @returns 絞り込んだ三角形頂点列
 */
function filterTrianglesWithNeighborMargin(verts: Float32Array, filter: Set<string>): Float32Array {
  const expanded = expandNeighborChunkKeys(filter);
  const out: number[] = [];
  for (const i of triangleOffsets(verts)) {
    const cx = toChunkIdx((verts[i] + verts[i + 3] + verts[i + 6]) / 3);
    const cy = toChunkIdx((verts[i + 2] + verts[i + 5] + verts[i + 8]) / 3);
    if (!expanded.has(`${cx},${cy}`)) continue;
    for (let k = 0; k < 9; k++) out.push(verts[i + k]);
  }
  return new Float32Array(out);
}

/**
 * 高架の床版・高架歩道の投影シャドウ（地面から 2m 以上高い道路・歩道の三角形を地面へ投影）
 * @param worldGroup 追加先
 * @param desc シーン記述子
 * @param groundAt 地面の高さ
 * @param chunkEntries チャンクエントリ辞書
 * @param filter 構築対象のチャンクキー集合（省略時は全チャンク）
 */
export function addElevatedShadows(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  groundAt: GroundHeightFn,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  filter?: Set<string>,
): void {
  for (const verts of [desc.roadVertices, desc.sidewalkVertices]) {
    // 頂点ごとの高さで今の太陽へずらす（visual_update_daytime_tokyo_spec §10.6）
    const source = filter ? filterTrianglesWithNeighborMargin(verts, filter) : verts;
    const heights: number[] = [];
    const projected = projectElevatedTrianglesToGround(source, groundAt, ELEVATED_SHADOW_MIN_HEIGHT, heights);
    for (const part of splitTrianglesByChunk(projected, heights, filter)) {
      const mesh = buildShadowTrianglesMesh(part.verts, part.heights);
      if (!mesh) continue;
      mesh.userData.elevatedShadow = true;
      mesh.userData.noOcclusion = true;
      ensureChunkEntry(chunkEntries, worldGroup, part.cx, part.cy).group.add(mesh);
    }
  }
  addPillarShadows(worldGroup, desc, groundAt, chunkEntries, filter);
}

/**
 * 高架の橋脚の影（チャンクごとに 1 メッシュ。床版の影と同じマテリアル。visual_update_daytime_tokyo_spec §7.5）
 * @param worldGroup ワールドグループ
 * @param desc シーン記述子
 * @param groundAt 地面の高さ
 * @param chunkEntries チャンクごとの描画エントリ
 * @param filter 構築対象のチャンクキー集合（省略時は全チャンク）
 */
function addPillarShadows(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  groundAt: GroundHeightFn,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  filter?: Set<string>,
): void {
  const byChunk = new Map<string, { cx: number; cy: number; casters: ShadowCaster[] }>();
  for (const c of viaductPillarShadowCasters(desc.viaductPillars)) {
    const cx = toChunkIdx(c.polygon[0][0]);
    const cy = toChunkIdx(c.polygon[0][1]);
    const key = `${cx},${cy}`;
    if (filter && !filter.has(key)) continue;
    let bucket = byChunk.get(key);
    if (!bucket) {
      bucket = { cx, cy, casters: [] };
      byChunk.set(key, bucket);
    }
    bucket.casters.push(c);
  }
  for (const b of byChunk.values()) {
    const mesh = buildShadowCastersMesh(b.casters, groundAt);
    if (!mesh) continue;
    mesh.name = 'viaductPillarShadow';
    mesh.userData.elevatedShadow = true;
    mesh.userData.noOcclusion = true;
    ensureChunkEntry(chunkEntries, worldGroup, b.cx, b.cy).group.add(mesh);
  }
}

/**
 * 三角形列からフィルタ対象チャンクの高架投影影ポリゴンを追加する
 * @param polygons 出力先ポリゴン配列
 * @param verts 三角形頂点列
 * @param groundAt 地面の高さ
 * @param filter 対象チャンクキー集合（省略時は全チャンク）
 */
function appendElevatedShadowPolygons(
  polygons: Array<Array<[number, number]>>,
  verts: Float32Array,
  groundAt: GroundHeightFn,
  filter?: Set<string>,
): void {
  const source = filter ? filterTrianglesWithNeighborMargin(verts, filter) : verts;
  const tris = projectElevatedTrianglesToGround(source, groundAt, ELEVATED_SHADOW_MIN_HEIGHT);
  for (const t of triangleOffsets(tris)) {
    const cx = toChunkIdx((tris[t] + tris[t + 3] + tris[t + 6]) / 3);
    const cy = toChunkIdx((tris[t + 2] + tris[t + 5] + tris[t + 8]) / 3);
    if (filter && !filter.has(`${cx},${cy}`)) continue;
    polygons.push([
      [tris[t], tris[t + 2]],
      [tris[t + 3], tris[t + 5]],
      [tris[t + 6], tris[t + 8]],
    ]);
  }
}

/**
 * 建物と高架の影の場（影の中の草・車両・人物を暗くするため。shadow_sfx_and_casual_controls_spec §1.4）
 * @param desc シーン記述子
 * @param groundAt 地面の高さ
 * @param filter 対象チャンクキー集合（省略時は全チャンク）
 * @returns 影の場
 */
export function buildSceneShadowField(
  desc: PreviewSceneDescriptor,
  groundAt: GroundHeightFn,
  filter?: Set<string>,
): ShadowField {
  const polygons: Array<Array<[number, number]>> = desc.proceduralEnv.buildings
    .flatMap(buildingShadowCasters)
    .map((c) => computeProjectedShadowPolygon(c.polygon, c.height, c.baseHeight));
  for (const c of viaductPillarShadowCasters(desc.viaductPillars)) {
    if (filter && !filter.has(`${toChunkIdx(c.polygon[0][0])},${toChunkIdx(c.polygon[0][1])}`)) continue;
    polygons.push(computeProjectedShadowPolygon(c.polygon, c.height, c.baseHeight));
  }
  appendElevatedShadowPolygons(polygons, desc.roadVertices, groundAt, filter);
  appendElevatedShadowPolygons(polygons, desc.sidewalkVertices, groundAt, filter);
  return createShadowField(polygons);
}

/**
 * 今の太陽で判定する影の場（影の中の車両・人物を暗くする。visual_update_daytime_tokyo_spec §10.6）
 * 建物・橋脚は柱、高架の床版・高架歩道は宙に浮いた板として登録し、太陽が動いても作り直さない。
 * @param desc シーン記述子
 * @param groundAt 地面の高さ
 * @returns 影の場（今の太陽 getLiveSun を参照する）
 */
function buildSceneSunShadowField(desc: PreviewSceneDescriptor, groundAt: GroundHeightFn): ShadowField {
  const casters = desc.proceduralEnv.buildings.flatMap(buildingShadowCasters);
  casters.push(...viaductPillarShadowCasters(desc.viaductPillars));
  for (const verts of [desc.roadVertices, desc.sidewalkVertices]) {
    casters.push(...elevatedTriangleCasters(verts, groundAt, ELEVATED_SHADOW_MIN_HEIGHT));
  }
  return createSunShadowField(casters, getLiveSun());
}

/**
 * 影を貼る地面の高さ（地形と地上の車道・歩道の上面の高い方。高架の床版は含まない）
 * @param project マッププロジェクト
 * @returns 地面の高さ
 */
function createShadowGroundFn(project: MapProject): GroundHeightFn {
  return createStreetGroundFn(project);
}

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

interface ChunkEnvBucket {
  cx: number;
  cy: number;
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'];
  parkingLots: PreviewSceneDescriptor['proceduralEnv']['parkingLots'];
  parkPads: PreviewSceneDescriptor['proceduralEnv']['parkPads'];
  plazaPads: PreviewSceneDescriptor['proceduralEnv']['plazaPads'];
  waterShoreCurves: PreviewSceneDescriptor['proceduralEnv']['waterShoreCurves'];
  dualWaterCells: PreviewSceneDescriptor['proceduralEnv']['dualWaterCells'];
  grassClumps: PreviewSceneDescriptor['proceduralEnv']['grassClumps'];
  parkTrees: PreviewSceneDescriptor['proceduralEnv']['parkTrees'];
  retainingWalls: PreviewSceneDescriptor['proceduralEnv']['retainingWalls'];
  /** 日除け・のぼり旗（visual_update_daytime_tokyo_spec §9.2） */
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
}

const CHUNK_SIZE_METERS = 200;
/** カラスの街路の止まり場の候補の間隔と交差点側の空き [m] */
const CROW_STREET_SPACING_METERS = 40;
const CROW_STREET_END_MARGIN_METERS = 10;
/** チャンク中心と注視点のチェビシェフ距離による描画上限 [m] */
export const CHUNK_CULL_RADIUS_METERS = 380;
/** 草を描くチャンクの距離 [m]（チャンク中心とのチェビシェフ距離。collision_dent_shadow_and_vehicle_tuning_spec §4） */
export const GRASS_CULL_RADIUS_METERS = 150;
/** 草パッチを細分化カリングするサブセル幅 [m]（2x2分割でドローコール増を抑えつつカリング） */
const GRASS_SUB_CELL_METERS = 100;
/** カメラ注目点から草サブセルを表示する距離 [m] */
const GRASS_SUB_CULL_RADIUS_METERS = 105;
/** カメラ注目点から草の影サブセルを表示する距離 [m] */
const GRASS_SHADOW_CULL_RADIUS_METERS = 75;
/** 近景ディテール（屋上影・日除け・足元AO・ガラス照り返し・のぼり旗）を表示する距離 [m] */
export const DETAIL_CULL_RADIUS_METERS = 360;
/** 近景ディテール距離カリングの対象メッシュ名 */
const DETAIL_CULL_NAMES = new Set(['rooftopShadows', 'streetAwnings', 'footprintAo', 'glassGlare', 'noboriFlags']);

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
      grassClumps: [],
      parkTrees: [],
      retainingWalls: [],
      awnings: [],
      entrances: [],
      flags: [],
      tactile: [],
      streetLights: [],
      busStops: [],
    };
    buckets.set(key, b);
  }
  return b;
}

/**
 * ワールド座標をチャンクインデックスへ変換する
 * @param coord ワールド座標 (m)
 * @returns チャンクインデックス
 */
export function toChunkIdx(coord: number): number {
  return Math.max(0, Math.floor(coord / CHUNK_SIZE_METERS));
}

/**
 * プロシージャル環境記述子をチャンクごとに分割する
 * @param env 環境記述子
 * @param dressing のぼり旗・日除け（描かなければ undefined）
 * @param tactile 点字ブロック
 * @param streetLights 道路沿いの街灯
 * @param busStops 4車線道路のバス停標識柱
 * @returns チャンクバケット辞書
 */
export function splitEnvByChunk(
  env: PreviewSceneDescriptor['proceduralEnv'],
  dressing?: StreetDressingPlan,
  tactile: readonly TactileTile[] = [],
  streetLights: readonly StreetLightPlacement[] = [],
  busStops: readonly BusStopPlacement[] = [],
): Map<string, ChunkEnvBucket> {
  const buckets = new Map<string, ChunkEnvBucket>();
  for (const b of env.buildings) getOrCreateChunkBucket(buckets, b.cx, b.cy).buildings.push(b);
  for (const p of env.parkingLots ?? []) getOrCreateChunkBucket(buckets, p.cx, p.cy).parkingLots.push(p);
  for (const p of env.parkPads) getOrCreateChunkBucket(buckets, toChunkIdx(p.x), toChunkIdx(p.y)).parkPads.push(p);
  for (const p of env.plazaPads) getOrCreateChunkBucket(buckets, toChunkIdx(p.x), toChunkIdx(p.y)).plazaPads.push(p);
  for (const s of env.waterShoreCurves)
    getOrCreateChunkBucket(buckets, toChunkIdx(s.x0), toChunkIdx(s.y0)).waterShoreCurves.push(s);
  for (const d of env.dualWaterCells)
    getOrCreateChunkBucket(buckets, toChunkIdx(d.cx), toChunkIdx(d.cy)).dualWaterCells.push(d);
  for (const g of env.grassClumps)
    getOrCreateChunkBucket(buckets, toChunkIdx(g.x), toChunkIdx(g.y)).grassClumps.push(g);
  for (const t of env.parkTrees ?? [])
    getOrCreateChunkBucket(buckets, toChunkIdx(t.x), toChunkIdx(t.y)).parkTrees.push(t);
  for (const rw of env.retainingWalls)
    getOrCreateChunkBucket(buckets, toChunkIdx(rw.x0), toChunkIdx(rw.y0)).retainingWalls.push(rw);
  splitDressingByChunk(buckets, dressing, tactile, streetLights, busStops);
  return buckets;
}

/**
 * 沿道の飾り（のぼり旗・日除け・点字ブロック・街灯）をチャンクのバケットへ振り分ける
 * @param buckets チャンクバケット辞書
 * @param dressing のぼり旗・日除け（描かなければ undefined）
 * @param tactile 点字ブロック
 * @param streetLights 道路沿いの街灯
 * @param busStops 4車線道路のバス停標識柱
 */
function splitDressingByChunk(
  buckets: Map<string, ChunkEnvBucket>,
  dressing: StreetDressingPlan | undefined,
  tactile: readonly TactileTile[],
  streetLights: readonly StreetLightPlacement[],
  busStops: readonly BusStopPlacement[],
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
  for (const bs of busStops)
    getOrCreateChunkBucket(buckets, toChunkIdx(bs.poleX), toChunkIdx(bs.poleY)).busStops.push(bs);
}

/** チャンク構築に使う共有アセット */
interface ChunkEnvAssets {
  meta: Awaited<ReturnType<typeof loadBuildingAtlas>>['meta'];
  tex: Awaited<ReturnType<typeof loadBuildingAtlas>>['tex'];
  plazaTex: THREE.Texture | null;
  grassTex: THREE.Texture | null;
  windUniform: WindUniform;
  groundAt: GroundHeightFn;
  shadowField: ShadowField;
  surface?: TerrainSurface;
  /** 建物の足元の接地 AO 帯を描くか */
  footprintAo: boolean;
  /** 屋上設備（無ければ従来の屋根） */
  rooftop?: { biomeAt: BiomeLookup; triangleBudget: number; parapets: boolean };
  /** 窓ガラスの照り返しを描くか */
  glassGlare: boolean;
  /** 公園の木を描くか */
  parkTrees: boolean;
  /** 道路・歩道の範囲判定（壁面サイネージ・街路樹・ガードレール配置用） */
  roadSurfaces?: StreetDressingSurfaces;
}

/** 草パッチの幅・高さ [m] */
const GRASS_WIDTH_METERS = 1.4;
const GRASS_HEIGHT_METERS = 0.65;

/**
 * オブジェクトに透かし遮蔽判定除外フラグを付与して返す。
 * @param obj 対象オブジェクト
 * @returns 同じオブジェクト（null の場合は null）
 */
function markNoOcclusion<T extends THREE.Object3D | null>(obj: T): T {
  if (obj) obj.userData.noOcclusion = true;
  return obj;
}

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
  grassGroup.userData.noOcclusion = true;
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
 * 公園の木と木の影（チャンクごとに各 1 メッシュ。影を先に描く。visual_update_daytime_tokyo_spec §7.2）
 * @param trees チャンク内の木
 * @param assets 共有アセット
 * @returns 影と木（描かない指定なら空、木が無ければ null）
 */
function buildChunkParkTrees(
  trees: PreviewSceneDescriptor['proceduralEnv']['parkTrees'],
  assets: ChunkEnvAssets,
): Array<THREE.Object3D | null> {
  if (!assets.parkTrees) return [];
  return [
    buildParkTreeShadowMesh(trees, assets.groundAt),
    buildParkTreeMesh(trees, assets.windUniform, assets.shadowField),
  ];
}

/**
 * 建物の影を落とす物体に、同じ影のメッシュで描く日除け・のぼり旗を加える（足元 AO には加えない。visual_update_daytime_tokyo_spec §9.2）
 * @param buildingCasters 建物の影を落とす物体
 * @param bucket チャンク環境バケット
 * @returns 影を落とす物体（新しい配列）
 */
function withDressingCasters(buildingCasters: ShadowCaster[], bucket: ChunkEnvBucket): ShadowCaster[] {
  const casters = [...buildingCasters];
  for (const a of bucket.awnings) casters.push(awningShadowCaster(a));
  for (const f of bucket.flags) casters.push(...flagShadowCasters(f));
  for (const l of bucket.streetLights) casters.push(...streetLightShadowCasters(l));
  for (const bs of bucket.busStops) casters.push(...busStopShadowCasters(bs));
  return casters;
}

/**
 * 1 チャンク分のプロシージャル構造物メッシュ群を構築する
 * @param bucket チャンク環境バケット
 * @param assets 共有アセット（アトラス・テクスチャ・風 uniform・地面の高さ）
 * @param entry チャンク可視制御エントリ
 * @returns チャンク可視制御エントリ
 */
function buildChunkEnvGroup(
  bucket: ChunkEnvBucket,
  assets: ChunkEnvAssets,
  entry: V3ChunkRenderEntry,
): V3ChunkRenderEntry {
  const { meta, tex, plazaTex, windUniform, groundAt } = assets;
  const group = entry.group;
  const roofs = buildProceduralRoofsMesh(
    bucket.buildings,
    meta,
    tex,
    assets.rooftop
      ? planChunkRooftops(
          bucket.buildings,
          assets.rooftop.biomeAt,
          assets.rooftop.triangleBudget,
          assets.rooftop.parapets,
        )
      : undefined,
  );
  const candidates: Array<THREE.Object3D | null> = [
    buildProceduralBuildingsMesh(bucket.buildings, meta, tex, { roofFinish: Boolean(assets.rooftop) }),
    buildProceduralBuildingsXrayCapsMesh(bucket.buildings),
    roofs,
    markNoOcclusion(buildParkPadsMesh(bucket.parkPads, assets.surface)),
    markNoOcclusion(buildPlazaPadsMesh(bucket.plazaPads, plazaTex, assets.surface)),
    markNoOcclusion(buildParkingLotsMesh(bucket.parkingLots, groundAt)),
    markNoOcclusion(buildWaterShoreCurvesMesh(bucket.waterShoreCurves)),
  ];
  // 水面は四角い水域パッドではなく Dual-Grid の表示格子セルで描く（env_water_grass_and_emergency_vfx_spec §3・§4）
  const water = buildDualGridWaterMeshes(bucket.dualWaterCells, meta, tex, windUniform);
  candidates.push(
    markNoOcclusion(water.bedMesh),
    markNoOcclusion(water.waterMesh),
    water.wallMesh,
    buildRetainingWallsMesh(bucket.retainingWalls, meta, tex),
  );
  candidates.push(...buildChunkShadowMeshes(bucket, assets, roofs));
  // 窓ガラスの照り返し（チャンクごとに 1 メッシュ。visual_update_daytime_tokyo_spec §7.3）
  if (assets.glassGlare) candidates.push(buildGlassGlareMesh(bucket.buildings, groundAt));
  candidates.push(...buildChunkParkTrees(bucket.parkTrees, assets));
  // のぼり旗・日除け（チャンクごとに静的メッシュ 1 つと旗の布の InstancedMesh 1 つ。§9.2）
  candidates.push(
    markNoOcclusion(
      buildAwningAndPoleMesh(bucket.awnings, bucket.flags, bucket.tactile, bucket.entrances, bucket.streetLights),
    ),
  );
  candidates.push(markNoOcclusion(buildFlagClothMesh(bucket.flags, windUniform)));
  candidates.push(markNoOcclusion(buildBusStopPolesGroup(bucket.busStops)));
  candidates.push(...buildChunkSignageAndFurniture(bucket, assets));
  const builtGrass = buildChunkGrassGroup(bucket.grassClumps, assets);
  // 草が無ければエントリ作成時の既定（grassGroup = null・サブセル無し）のまま
  if (builtGrass) {
    candidates.push(builtGrass.grassGroup);
    entry.grassGroup = builtGrass.grassGroup;
    entry.grassSubCells = builtGrass.subCells;
  }
  const detailObjects: THREE.Object3D[] = [];
  for (const obj of candidates) {
    if (!obj) continue;
    group.add(obj);
    if (DETAIL_CULL_NAMES.has(obj.name)) detailObjects.push(obj);
  }
  if (detailObjects.length > 0) entry.detailObjects = detailObjects;
  return entry;
}

/**
 * チャンク内の壁面サイネージと大通り沿いの白いガードレールを構築する
 * @param bucket チャンクバケット
 * @param assets 共有アセット
 * @returns メッシュ候補配列
 */
function buildChunkSignageAndFurniture(bucket: ChunkEnvBucket, assets: ChunkEnvAssets): Array<THREE.Object3D | null> {
  const out: Array<THREE.Object3D | null> = [];
  if (assets.roadSurfaces) {
    out.push(markNoOcclusion(buildBuildingSignageMesh(planBuildingSignage(bucket.buildings, assets.roadSurfaces))));
  }
  if (bucket.streetLights.length > 0) {
    const isSidewalk = assets.roadSurfaces
      ? (x: number, y: number) => assets.roadSurfaces!.isSidewalk(x, y)
      : undefined;
    out.push(markNoOcclusion(buildGuardrailMesh(planGuardrails(bucket.streetLights, assets.groundAt, isSidewalk))));
  }
  return out;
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
    // 建物の足元の接地 AO 帯（影と同じ描画順で影より先に追加する。visual_update_daytime_tokyo_spec §3.4）
    const ao = markNoOcclusion(buildFootprintAoMesh(buildingCasters, groundAt));
    if (ao) ao.name = 'footprintAo';
    out.push(ao);
  }
  // 建物の投影シャドウ（collision_dent_shadow_and_vehicle_tuning_spec §3）
  out.push(markNoOcclusion(buildShadowCastersMesh(withDressingCasters(buildingCasters, bucket), groundAt)));
  // 屋上設備・パラペットの影（屋上設備のあるチャンクだけ 1 メッシュ。今の太陽へずらす。visual_update_daytime_tokyo_spec §10.6）
  const rooftopShadows = roofs?.userData.rooftopShadows as RooftopShadow[] | undefined;
  if (rooftopShadows) out.push(markNoOcclusion(buildRooftopShadowMesh(rooftopShadows)));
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
 * @param extra.footprintAo 建物の足元の接地 AO 帯を描くか
 * @param extra.rooftop 屋上設備（バイオームを引く関数と三角形の上限）
 * @param extra.glassGlare 窓ガラスの照り返しを描くか
 * @param extra.parkTrees 公園の木を描くか
 * @param extra.streetDressing のぼり旗・日除けの配置（描かなければ undefined）
 * @param extra.tactile 点字ブロック（地形セルの無いマップは undefined）
 * @param extra.streetLights 道路沿いの街灯
 * @param extra.busStops 4車線道路のバス停標識柱
 * @param extra.roadSurfaces 道路・歩道の範囲判定
 * @param extra.chunkKeysFilter メッシュを生成するチャンクの集合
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
    footprintAo?: boolean;
    rooftop?: ChunkEnvAssets['rooftop'];
    glassGlare?: boolean;
    parkTrees?: boolean;
    streetDressing?: StreetDressingPlan;
    tactile?: TactileTile[];
    streetLights?: StreetLightPlacement[];
    busStops?: BusStopPlacement[];
    roadSurfaces?: StreetDressingSurfaces;
    chunkKeysFilter?: Set<string>;
    signal?: AbortSignal;
  } = {},
): Promise<ChunkEnvAssets> {
  const { surface } = extra;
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
    footprintAo: extra.footprintAo ?? false,
    rooftop: extra.rooftop,
    glassGlare: extra.glassGlare ?? false,
    parkTrees: extra.parkTrees ?? false,
    roadSurfaces: extra.roadSurfaces,
  };
  const buckets = splitEnvByChunk(env, extra.streetDressing, extra.tactile, extra.streetLights, extra.busStops);
  for (const [key, bucket] of buckets) {
    extra.signal?.throwIfAborted();
    if (extra.chunkKeysFilter && !extra.chunkKeysFilter.has(key)) continue;
    const entry = ensureChunkEntry(chunkEntries, worldGroup, bucket.cx, bucket.cy);
    const prevLen = entry.group.children.length;
    buildChunkEnvGroup(bucket, assets, entry);
    for (let i = prevLen; i < entry.group.children.length; i++) {
      entry.group.children[i].userData.v3TerrainOrEnv = true;
    }
    await maybeYieldToMain(sliceState);
  }
  worldGroup.userData.gpuWindUniform = windUniform;
  return assets;
}

/**
 * チャンク内の草・草影サブセルの可視状態をカメラ距離に応じて更新する。
 * @param subCells 草サブセル一覧
 * @param camX カメラ注目 X (m)
 * @param camY カメラ注目 Y (m)
 */
function updateGrassSubCellsCulling(subCells: GrassSubCellEntry[], camX: number, camY: number): void {
  for (let i = 0; i < subCells.length; i++) {
    const sub = subCells[i];
    const subDist = Math.max(Math.abs(sub.centerX - camX), Math.abs(sub.centerY - camY));
    if (sub.grass) sub.grass.visible = subDist <= GRASS_SUB_CULL_RADIUS_METERS;
    if (sub.shadow) sub.shadow.visible = subDist <= GRASS_SHADOW_CULL_RADIUS_METERS;
  }
}

/**
 * 近景ディテールメッシュの可視状態を距離に応じて切り替える
 * @param objects 対象メッシュ一覧
 * @param dist チャンク中心と注視点のチェビシェフ距離 (m)
 */
function updateDetailObjectsCulling(objects: THREE.Object3D[] | undefined, dist: number): void {
  if (!objects) return;
  const visible = dist <= DETAIL_CULL_RADIUS_METERS;
  for (const obj of objects) obj.visible = visible;
}

/**
 * チャンク内の草グループおよびサブセルの可視状態を更新する
 * @param entry 対象チャンク
 * @param camX カメラ注目 X (m)
 * @param camY カメラ注目 Y (m)
 * @param dist チャンク中心と注視点のチェビシェフ距離 (m)
 */
function updateChunkGrassCulling(entry: V3ChunkRenderEntry, camX: number, camY: number, dist: number): void {
  if (!entry.grassGroup) return;
  const grassVisible = dist <= GRASS_CULL_RADIUS_METERS;
  entry.grassGroup.visible = grassVisible;
  if (grassVisible && entry.grassSubCells) {
    updateGrassSubCellsCulling(entry.grassSubCells, camX, camY);
  }
}

/**
 * カメラ位置に応じて描画範囲外の v3 チャンク・草グループを非表示カリングし、GPU 風時間を更新する
 * @param worldGroup v3 ワールドグループ
 * @param camX カメラ注目 X (m)
 * @param camY カメラ注目 Y (m)
 * @param elapsedSec 経過時間（秒）
 */
export function updateV3SceneCulling(worldGroup: THREE.Group, camX: number, camY: number, elapsedSec: number): void {
  const windUniform = worldGroup.userData.gpuWindUniform as { value: number } | undefined;
  if (windUniform) windUniform.value = elapsedSec;
  updateV3AviationLights(worldGroup, elapsedSec);
  const borderTex = worldGroup.userData.worldBorderTexture as THREE.Texture | undefined;
  if (borderTex) {
    borderTex.offset.x = (elapsedSec * 0.15) % 1;
    borderTex.offset.y = -(elapsedSec * 0.1) % 1;
  }
  const entries = worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined;
  if (!entries) return;
  for (const entry of entries) {
    const dist = Math.max(Math.abs(entry.centerX - camX), Math.abs(entry.centerY - camY));
    const chunkVisible = dist <= CHUNK_CULL_RADIUS_METERS;
    entry.group.visible = chunkVisible;
    if (!chunkVisible) continue;
    updateDetailObjectsCulling(entry.detailObjects, dist);
    updateChunkGrassCulling(entry, camX, camY, dist);
  }
}

/**
 * アイテム配置位置マーカー（プレビュー用、実ゲームでは SpriteStackRenderer が描画）
 * @param worldGroup 追加先
 * @param markers マーカー位置
 */
export function addPickupMarkers(worldGroup: THREE.Group, markers: PreviewSceneDescriptor['pickupMarkers']): void {
  const pickupGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
  const pickupMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  for (const pk of markers) {
    const marker = new THREE.Mesh(pickupGeo, pickupMat);
    marker.name = 'pickupMarker';
    marker.position.set(pk.x, pk.z + 1.0, pk.y);
    worldGroup.add(marker);
  }
}

/**
 * アイテムマーカーを描画対象チャンクへ追加し、地形と一緒にカリングする
 * @param worldGroup ワールド
 * @param entries チャンクエントリ辞書
 * @param markers アイテム位置
 * @param filter 描画対象のチャンク
 */
function addScenePickupMarkers(
  worldGroup: THREE.Group,
  entries: Map<string, V3ChunkRenderEntry>,
  markers: PreviewSceneDescriptor['pickupMarkers'],
  filter?: Set<string>,
): void {
  if (!filter) {
    addPickupMarkers(worldGroup, markers);
    return;
  }
  const byChunk = new Map<string, PreviewSceneDescriptor['pickupMarkers']>();
  for (const marker of markers) pushByChunk(byChunk, marker);
  for (const [key, list] of byChunk) {
    if (!filter.has(key)) continue;
    const [cx, cy] = key.split(',').map(Number);
    addPickupMarkers(ensureChunkEntry(entries, worldGroup, cx, cy).group, list);
  }
}

/**
 * 位置を持つ物をチャンクごとの一覧に足す
 * @param byChunk チャンクの鍵 → 一覧
 * @param item 物
 */
export function pushByChunk<T extends { x: number; y: number }>(byChunk: Map<string, T[]>, item: T): void {
  const key = `${toChunkIdx(item.x)},${toChunkIdx(item.y)}`;
  const list = byChunk.get(key);
  if (list) list.push(item);
  else byChunk.set(key, [item]);
}

/**
 * 信号機の灯火と路面光をグループへ追加する
 * @param parent 追加先グループ
 * @param poles 対象の柱一覧
 * @returns 生成した灯火コントローラ
 */
function mountTrafficSignalLights(parent: THREE.Group, poles: readonly SignalPole[]): TrafficSignalLights {
  const lights = new TrafficSignalLights(poles);
  lights.update(0);
  parent.add(markNoOcclusion(lights.mesh));
  // 灯りが照らす路面の光（§10.12。強さは灯りの強さ）
  parent.add(markNoOcclusion(lights.glowMesh));
  return lights;
}

/**
 * 1 チャンク分の信号柱・影・（プレビュー時は）灯火をグループへ追加する
 * @param group チャンクのグループ
 * @param list チャンク内の信号柱
 * @param groundAt 路面の高さ
 * @param includeLights チャンク内に灯火も含めるか
 */
function mountSignalChunk(
  group: THREE.Group,
  list: SignalPole[],
  groundAt: GroundHeightFn,
  includeLights: boolean,
): void {
  const shadow = markNoOcclusion(buildShadowCastersMesh(list.flatMap(signalShadowCasters), groundAt));
  if (shadow) group.add(shadow);
  const mesh = markNoOcclusion(buildSignalPoleMesh(list));
  if (mesh) group.add(mesh);
  if (includeLights) mountTrafficSignalLights(group, list);
}

/**
 * 信号柱のチャンク別辞書を取得または構築する（プレビュー時はキャッシュを再利用する）
 * @param project マッププロジェクト
 * @param groundAt 路面の高さ
 * @param cache プレビュー用キャッシュ（任意）
 * @returns チャンク別信号柱辞書
 */
function resolveSignalPolesByChunk(
  project: MapProject,
  groundAt: GroundHeightFn,
  cache?: V3PreviewSceneCache,
): Map<string, SignalPole[]> {
  if (cache?.signalPolesByChunk) return cache.signalPolesByChunk;
  const poles = planSignalPoles(project.nodes, project.edges, groundAt);
  const map = new Map<string, SignalPole[]>();
  for (const p of poles) pushByChunk(map, p);
  if (cache) cache.signalPolesByChunk = map;
  return map;
}

/**
 * 日本の信号機を置く（柱・灯器の箱はチャンクごとの静的メッシュと影、灯は通常時マップ全体で 1 つの InstancedMesh。Phase 7 フィードバック）
 * @param worldGroup 追加先
 * @param project マッププロジェクト
 * @param groundAt 路面の高さ
 * @param chunkEntries チャンクエントリ辞書
 * @param options 範囲指定時は対象チャンクの柱・灯火のみを構築し、編集プレビューではチャンクごとに灯火を配置する
 */
function addTrafficSignals(
  worldGroup: THREE.Group,
  project: MapProject,
  groundAt: GroundHeightFn,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  options: PopulateV3SceneOptions,
): void {
  const byChunk = resolveSignalPolesByChunk(project, groundAt, options.preview?.cache);
  if (byChunk.size === 0) return;
  const filter = options.chunkKeysFilter;
  const batches = [...byChunk].filter(([key]) => filter?.has(key) !== false);
  for (const [key, list] of batches) {
    const [cx, cy] = key.split(',').map(Number);
    mountSignalChunk(
      ensureChunkEntry(chunkEntries, worldGroup, cx, cy).group,
      list,
      groundAt,
      Boolean(options.preview),
    );
  }
  if (options.preview) return;
  const lightPoles = filter ? batches.flatMap(([, list]) => list) : [...byChunk.values()].flat();
  if (lightPoles.length === 0) return;
  worldGroup.userData.trafficSignalLights = mountTrafficSignalLights(worldGroup, lightPoles);
}

/**
 * 航空障害灯（§5.3）と、ネオン看板・街灯の光（§10.3）を置く
 * @param worldGroup ワールド
 * @param project マップ
 * @param buildings 全建物
 * @param groundAt 地面の高さ
 * @param options シーン構築の指定
 * @param streetLights 道路沿いの街灯（§10.8）
 * @param chunkEntries 範囲指定プレビューのチャンクエントリ
 * @param previewStreetDressing プレビュー用に事前計算した通り沿いの配置（任意）
 */
export function addSceneLights(
  worldGroup: THREE.Group,
  project: MapProject,
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'],
  groundAt: GroundHeightFn,
  options: PopulateV3SceneOptions,
  streetLights: readonly StreetLightPlacement[],
  chunkEntries?: Map<string, V3ChunkRenderEntry>,
  previewStreetDressing?: StreetDressingPlan,
): void {
  const scoped = options.preview && chunkEntries;
  addSceneAviationLights(worldGroup, buildings, project, options.rooftop, scoped);
  if (!options.nightLights) return;
  // 屋上広告塔は屋上設備を描くときだけ置かれる
  const biomeAt = options.rooftop?.equipment ? createBiomeLookup(project) : null;
  // 道路沿いの街灯の光・窓明かりのこぼれ光・店舗の 1 階の明かりも同じメッシュへ（§10.8・§10.10・§10.11）
  // 店先の明かりは日除けを描くなら日除けの下、描かないなら入口の前（§10.11）
  const front = previewStreetDressing ?? getProjectStreetFront(project);
  const args: Parameters<typeof collectNightGlowQuads> = [
    project,
    buildings,
    groundAt,
    biomeAt,
    {
      streetLights,
      windowSpill: true,
      shopFront: { awnings: front.awnings, entrances: front.entrances, underAwnings: options.streetDressing === true },
    },
  ];
  if (scoped && options.chunkKeysFilter) {
    preparePreviewNightGlow(worldGroup, scoped, options.chunkKeysFilter, args);
  } else if (chunkEntries && options.chunkKeysFilter && !options.enableStreamCache) {
    addChunkNightGlows(worldGroup, chunkEntries, options.chunkKeysFilter, args);
  } else {
    addNightGlow(worldGroup, ...args);
  }
}

/**
 * 航空障害灯を、増分表示では建物のチャンクへ、通常描画ではワールドへ置く
 * @param worldGroup ワールド
 * @param buildings 対象の建物
 * @param project マップ
 * @param options 屋上の描画設定
 * @param entries 増分構築中のチャンク
 */
function addSceneAviationLights(
  worldGroup: THREE.Group,
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'],
  project: MapProject,
  options?: RooftopOptions,
  entries?: Map<string, V3ChunkRenderEntry>,
): void {
  if (!options?.aviationLights) return;
  const biomeAt = options.equipment ? createBiomeLookup(project) : null;
  if (!entries) {
    addAviationLights(worldGroup, buildings, biomeAt);
    return;
  }
  const byChunk = new Map<string, typeof buildings>();
  for (const building of buildings) pushByChunk(byChunk, building);
  for (const [key, items] of byChunk) {
    const entry = entries.get(key);
    if (entry) addAviationLights(entry.group, items, biomeAt);
  }
}

/**
 * 光の配置だけを準備する。建物の明かりは発生元のチャンクに保持する。
 * @param worldGroup ワールド
 * @param entries 構築中のチャンク
 * @param filter 構築対象
 * @param args 光の配置を求める引数
 */
function preparePreviewNightGlow(
  worldGroup: THREE.Group,
  entries: Map<string, V3ChunkRenderEntry>,
  filter: Set<string>,
  args: Parameters<typeof collectNightGlowQuads>,
): void {
  const [project, buildings, groundAt, biomeAt, extra] = args;
  const globalGlow = collectNightGlowQuads(project, [], groundAt, null, extra);
  const byChunk = groupNightGlowQuads(worldGroup, entries, filter, globalGlow);
  const buildingGroups = new Map<string, Array<(typeof buildings)[number]>>();
  for (const building of buildings) pushByChunk(buildingGroups, building);
  const noPlacedLamps = { ...project, objects: [] };
  for (const [key, items] of buildingGroups) {
    const quads = collectNightGlowQuads(noPlacedLamps, items, groundAt, biomeAt, { windowSpill: true });
    const existing = byChunk.get(key);
    if (existing) byChunk.set(key, existing.concat(quads));
    else byChunk.set(key, quads);
  }
  for (const [key, quads] of byChunk) {
    const entry = entries.get(key);
    if (entry && quads.length > 0) entry.nightGlow = { quads, groundAt };
  }
}

/**
 * 夜の光をチャンクに分け、範囲内の光だまりだけを地形に沿って分割する
 * @param worldGroup ワールド
 * @param entries チャンクエントリ辞書
 * @param filter 描画対象のチャンク
 * @param args 光の配置を求める引数
 */
function addChunkNightGlows(
  worldGroup: THREE.Group,
  entries: Map<string, V3ChunkRenderEntry>,
  filter: Set<string>,
  args: Parameters<typeof collectNightGlowQuads>,
): void {
  const byChunk = groupNightGlowQuads(worldGroup, entries, filter, collectNightGlowQuads(...args));
  for (const [key, quads] of byChunk) {
    const mesh = buildNightGlowMesh(quads, args[2]);
    if (mesh) entries.get(key)?.group.add(mesh);
  }
}

/**
 * 固定位置の光を中心座標のチャンクに振り分ける
 * @param worldGroup ワールド
 * @param entries 構築中のチャンク
 * @param filter 構築対象
 * @param quads 光る板
 * @returns チャンク別の光る板
 */
function groupNightGlowQuads(
  worldGroup: THREE.Group,
  entries: Map<string, V3ChunkRenderEntry>,
  filter: Set<string>,
  quads: ReturnType<typeof collectNightGlowQuads>,
): Map<string, typeof quads> {
  const byChunk = new Map<string, typeof quads>();
  for (const quad of quads) {
    const [a, , c] = quad.corners;
    const cx = toChunkIdx((a[0] + c[0]) * 0.5);
    const cy = toChunkIdx((a[1] + c[1]) * 0.5);
    const key = `${cx},${cy}`;
    if (!filter.has(key)) continue;
    ensureChunkEntry(entries, worldGroup, cx, cy);
    const list = byChunk.get(key) ?? [];
    list.push(quad);
    byChunk.set(key, list);
  }
  return byChunk;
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
    ? planTactilePaving(project, getProjectRoadSurfaces(project), groundAt, options.chunkKeysFilter)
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
    streetDressing:
      options.streetDressing && hasCells ? (previewStreetDressing ?? getProjectStreetFront(project)) : undefined,
    // 点字ブロックは歩道の一部として常に描く（静的メッシュで日除けと同じドローコール）
    tactile,
    streetLights,
    busStops,
    roadSurfaces: hasCells ? getProjectRoadSurfaces(project) : undefined,
    chunkKeysFilter: options.chunkKeysFilter,
    signal: options.preview?.signal,
  };
}

/**
 * 道路キャッシュのチャンクデータエントリを取得・作成する
 * @param chunks チャンク辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns チャンクデータ
 */
function ensureRoadChunk(chunks: Map<string, V3PreviewRoadChunkData>, cx: number, cy: number): V3PreviewRoadChunkData {
  const key = `${cx},${cy}`;
  let data = chunks.get(key);
  if (!data) {
    data = { cx, cy, elevatedShadows: [], pillarCasters: [], elevatedShadowPolygons: [] };
    chunks.set(key, data);
  }
  return data;
}

/**
 * 道路キャッシュへ投影済みの高架床版・橋脚シャドウを登録する
 * @param chunks チャンク辞書
 * @param elevatedVerts 高架頂点列配列
 * @param pillars 高架橋脚一覧
 * @param groundAt 地面高さ取得関数
 */
function populateRoadCacheShadows(
  chunks: Map<string, V3PreviewRoadChunkData>,
  elevatedVerts: Float32Array[],
  pillars: PreviewSceneDescriptor['viaductPillars'],
  groundAt: GroundHeightFn,
): void {
  for (const verts of elevatedVerts) {
    const heights: number[] = [];
    const projected = projectElevatedTrianglesToGround(verts, groundAt, ELEVATED_SHADOW_MIN_HEIGHT, heights);
    for (const p of splitTrianglesByChunk(projected, heights)) {
      const target = ensureRoadChunk(chunks, p.cx, p.cy);
      target.elevatedShadows.push({ verts: p.verts, heights: p.heights });
      for (const t of triangleOffsets(p.verts)) {
        target.elevatedShadowPolygons.push([
          [p.verts[t], p.verts[t + 2]],
          [p.verts[t + 3], p.verts[t + 5]],
          [p.verts[t + 6], p.verts[t + 8]],
        ]);
      }
    }
  }
  for (const c of viaductPillarShadowCasters(pillars)) {
    const target = ensureRoadChunk(chunks, toChunkIdx(c.polygon[0][0]), toChunkIdx(c.polygon[0][1]));
    target.pillarCasters.push(c);
    target.elevatedShadowPolygons.push(computeProjectedShadowPolygon(c.polygon, c.height, c.baseHeight));
  }
}

/**
 * 頂点列をチャンク分割してキャッシュの各フィールドへ格納する
 * @param chunks チャンク辞書
 * @param verts 三角形頂点列
 * @param field 格納先フィールド名
 */
function assignChunkVerts(
  chunks: Map<string, V3PreviewRoadChunkData>,
  verts: Float32Array,
  field:
    | 'roadGround'
    | 'roadElevated'
    | 'sidewalkGround'
    | 'sidewalkElevated'
    | 'line'
    | 'decal'
    | 'viaductCatenary'
    | 'railSleeper'
    | 'viaductPillarCap'
    | 'railTrack',
): void {
  for (const p of splitTrianglesByChunk(verts)) ensureRoadChunk(chunks, p.cx, p.cy)[field] = p.verts;
}

/**
 * 道路・高架・レール・投影影を初回に1度だけチャンク別へ分割してキャッシュする
 * @param desc シーン記述子
 * @param roadSurface 路面描画設定
 * @param groundAt 地面高さ取得関数
 * @returns チャンク別道路キャッシュ
 */
function buildPreviewRoadCache(
  desc: PreviewSceneDescriptor,
  roadSurface: RoadSurfaceOptions,
  groundAt: GroundHeightFn,
): V3PreviewRoadCache {
  const chunks = new Map<string, V3PreviewRoadChunkData>();
  const mats = createRoadLayerMaterials(roadSurface.detail, desc.roadVertices);
  const layers = composeRoadLayerArrays(desc, roadSurface);
  const roadSplit = splitRoadTrianglesByElevation(desc.roadVertices, groundAt, ELEVATED_SHADOW_MIN_HEIGHT);
  const swSplit = splitRoadTrianglesByElevation(desc.sidewalkVertices, groundAt, ELEVATED_SHADOW_MIN_HEIGHT);
  assignChunkVerts(chunks, roadSplit.ground, 'roadGround');
  assignChunkVerts(chunks, roadSplit.elevated, 'roadElevated');
  assignChunkVerts(chunks, swSplit.ground, 'sidewalkGround');
  assignChunkVerts(chunks, swSplit.elevated, 'sidewalkElevated');
  for (const p of splitColoredTrianglesByChunk(layers.tintVertices, layers.tintColors)) {
    ensureRoadChunk(chunks, p.cx, p.cy).tint = p;
  }
  assignChunkVerts(chunks, desc.lineVertices, 'line');
  assignChunkVerts(chunks, layers.decalVertices, 'decal');
  const finish = viaductFinish(desc.viaductStructureVertices, desc.viaductDecks);
  for (const p of splitColoredTrianglesByChunk(finish.verts, finish.colors)) {
    ensureRoadChunk(chunks, p.cx, p.cy).viaductStructure = p;
  }
  assignChunkVerts(chunks, buildViaductCatenaryVertices(desc.viaductDecks), 'viaductCatenary');
  assignChunkVerts(chunks, desc.railSleeperVertices ?? EMPTY_VERTICES, 'railSleeper');
  assignChunkVerts(chunks, desc.viaductPillarCapVertices ?? EMPTY_VERTICES, 'viaductPillarCap');
  assignChunkVerts(chunks, desc.railTrackVertices ?? EMPTY_VERTICES, 'railTrack');
  populateRoadCacheShadows(chunks, [roadSplit.elevated, swSplit.elevated], desc.viaductPillars, groundAt);
  return {
    detailKey: JSON.stringify(roadSurface.detail ?? null),
    markingsKey: `${roadSurface.markings ?? false}:${roadSurface.medianPlanting ?? false}`,
    chunks,
    mats,
    viaductMat: new THREE.MeshLambertMaterial({ color: 0x9aa3ad, vertexColors: true, side: THREE.DoubleSide }),
    catenaryMat: new THREE.MeshLambertMaterial({ color: 0x5a6573, side: THREE.DoubleSide }),
    sleeperMat: sleeperMaterial(),
    pillarCapMat: new THREE.MeshLambertMaterial({ color: 0x9aa3ad, side: THREE.DoubleSide }),
    railTrackMat: new THREE.MeshLambertMaterial({ color: 0xe5e7eb, side: THREE.DoubleSide }),
  };
}

/**
 * 単一チャンク頂点列からメッシュを構築してチャンクグループへ追加する
 * @param group 親チャンクグループ
 * @param verts 三角形頂点列
 * @param material マテリアル
 * @param colors 頂点カラー列（任意）
 * @param userDataTag 任意の userData フラグ名
 * @param name メッシュ名
 * @param extraUserDataTag 追加の userData フラグ名
 */
function addSingleChunkMesh(
  group: THREE.Group,
  verts: Float32Array | undefined,
  material: THREE.Material,
  colors?: Float32Array,
  userDataTag?: string,
  name?: string,
  extraUserDataTag?: string,
): void {
  if (!verts || verts.length === 0) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  if (name === 'sidewalkSurface') markSidewalkEdges(geo, material, verts);
  if (material.name === 'railSleepers') geo.setAttribute('color', new THREE.BufferAttribute(sleeperColors(verts), 3));
  if (colors) geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  if (name) mesh.name = name;
  if (userDataTag) mesh.userData[userDataTag] = true;
  if (extraUserDataTag) mesh.userData[extraUserDataTag] = true;
  group.add(mesh);
}

/**
 * 1チャンク分の高架床版・橋脚シャドウメッシュを追加する
 * @param group 親チャンクグループ
 * @param data チャンクデータ
 * @param groundAt 地面高さ取得関数
 */
function addCachedChunkShadows(group: THREE.Group, data: V3PreviewRoadChunkData, groundAt: GroundHeightFn): void {
  for (const sh of data.elevatedShadows) {
    const mesh = buildShadowTrianglesMesh(sh.verts, sh.heights);
    if (!mesh) continue;
    mesh.userData.elevatedShadow = true;
    mesh.userData.noOcclusion = true;
    group.add(mesh);
  }
  if (data.pillarCasters.length > 0) {
    const mesh = buildShadowCastersMesh(data.pillarCasters, groundAt);
    if (!mesh) return;
    mesh.name = 'viaductPillarShadow';
    mesh.userData.elevatedShadow = true;
    mesh.userData.noOcclusion = true;
    group.add(mesh);
  }
}

/**
 * キャッシュ済みの道路・高架・影から対象チャンク分だけを取り出してシーンへ追加する
 * @param worldGroup 追加先
 * @param roadCache 事前分割済み道路キャッシュ
 * @param entries 構築中のチャンク
 * @param groundAt 地面高さ取得関数
 * @param filter 対象チャンクキー集合
 */
function mountCachedRoadChunks(
  worldGroup: THREE.Group,
  roadCache: V3PreviewRoadCache,
  entries: Map<string, V3ChunkRenderEntry>,
  groundAt: GroundHeightFn,
  filter?: Set<string>,
): void {
  const keys = filter ? [...filter] : [...roadCache.chunks.keys()];
  const { mats } = roadCache;
  for (const key of keys) {
    const data = roadCache.chunks.get(key);
    if (!data) continue;
    const group = ensureChunkEntry(entries, worldGroup, data.cx, data.cy).group;
    addSingleChunkMesh(group, data.roadGround, mats.road, undefined, 'noOcclusion', 'roadSurface', 'noSeeThrough');
    addSingleChunkMesh(group, data.roadElevated, mats.road, undefined, undefined, 'roadSurface');
    addSingleChunkMesh(
      group,
      data.sidewalkGround,
      mats.sidewalk,
      undefined,
      'noOcclusion',
      'sidewalkSurface',
      'noSeeThrough',
    );
    addSingleChunkMesh(group, data.sidewalkElevated, mats.sidewalk, undefined, undefined, 'sidewalkSurface');
    addSingleChunkMesh(group, data.tint?.verts, mats.tint, data.tint?.colors, 'noOcclusion', 'roadTint');
    addSingleChunkMesh(group, data.line, getRoadLineMaterial(), undefined, 'noOcclusion');
    addSingleChunkMesh(group, data.decal, getRoadDecalMaterial(), undefined, 'noOcclusion');
    addSingleChunkMesh(group, data.viaductStructure?.verts, roadCache.viaductMat, data.viaductStructure?.colors);
    addSingleChunkMesh(group, data.viaductCatenary, roadCache.catenaryMat, undefined, 'noOcclusion');
    addSingleChunkMesh(group, data.railSleeper, roadCache.sleeperMat);
    addSingleChunkMesh(group, data.viaductPillarCap, roadCache.pillarCapMat, undefined, 'noSeeThrough');
    addSingleChunkMesh(group, data.railTrack, roadCache.railTrackMat, undefined, 'noOcclusion');
    addCachedChunkShadows(group, data, groundAt);
  }
}

/**
 * 地面を覆う道路と高架の影を構築する。範囲外チャンクは後段の pruneOutOfFilterChunks で解放する
 * @param worldGroup 追加先
 * @param desc マップの描画記述子
 * @param entries 構築中のチャンク
 * @param groundAt 地面の高さ
 * @param options シーン構築の指定
 */
function addSceneRoads(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  entries: Map<string, V3ChunkRenderEntry>,
  groundAt: GroundHeightFn,
  options: PopulateV3SceneOptions,
): void {
  const roadSurface = options.roadSurface ?? {};
  const previewCache = options.preview?.cache;
  if (previewCache) {
    const detailKey = JSON.stringify(roadSurface.detail ?? null);
    const markingsKey = `${roadSurface.markings ?? false}:${roadSurface.medianPlanting ?? false}`;
    if (
      !previewCache.roadCache ||
      previewCache.roadCache.detailKey !== detailKey ||
      previewCache.roadCache.markingsKey !== markingsKey
    ) {
      previewCache.roadCache = buildPreviewRoadCache(desc, roadSurface, groundAt);
    }
    mountCachedRoadChunks(worldGroup, previewCache.roadCache, entries, groundAt, options.chunkKeysFilter);
    return;
  }
  const roadFilter = options.preview ? options.chunkKeysFilter : undefined;
  addRoadLayers(worldGroup, desc, entries, roadSurface, groundAt, roadFilter);
  addElevatedShadows(worldGroup, desc, groundAt, entries, roadFilter);
}

/**
 * マップ全域の街灯位置を求め、編集内容が変わるまで再利用する
 * @param project マップ
 * @param options シーン構築の指定
 * @param groundAt 地面の高さ
 * @returns 街灯位置
 */
function sceneStreetLights(
  project: MapProject,
  options: PopulateV3SceneOptions,
  groundAt: GroundHeightFn,
): StreetLightPlacement[] {
  if (!options.streetLights || project.terrainCells.length === 0) return [];
  const cache = options.preview?.cache;
  if (!cache) return planStreetLights(project, groundAt);
  cache.streetLights ??= planStreetLights(project, groundAt);
  return cache.streetLights;
}

/**
 * マップ全域の4車線道路上のバス停位置を求め、編集内容が変わるまで再利用する
 * @param project マップ
 * @param options シーン構築の指定
 * @param groundAt 地面の高さ
 * @returns バス停位置
 */
function sceneBusStops(
  project: MapProject,
  options: PopulateV3SceneOptions,
  groundAt: GroundHeightFn,
): BusStopPlacement[] {
  const cache = options.preview?.cache;
  if (!cache) return planBusStops(project, groundAt);
  cache.busStops ??= planBusStops(project, groundAt);
  return cache.busStops;
}

/**
 * 草と樹木の接地陰影を用意する。
 * プレビューでは全域の建物を再生成せず、構築対象チャンクの記述子（desc）から影の場を作る。
 * @param worldGroup 影情報の格納先
 * @param desc マップの描画記述子
 * @param groundAt 地面の高さ
 * @param isPreview 編集プレビューか
 * @param filter 対象チャンクキー集合（任意）
 * @param roadCache 事前分割済み道路キャッシュ（任意）
 * @returns 固定太陽による影の場
 */
function sceneShadows(
  worldGroup: THREE.Group,
  desc: PreviewSceneDescriptor,
  groundAt: GroundHeightFn,
  isPreview: boolean,
  filter?: Set<string>,
  roadCache?: V3PreviewRoadCache,
): ShadowField {
  if (!isPreview) {
    worldGroup.userData.shadowField = buildSceneSunShadowField(desc, groundAt);
    worldGroup.userData.underDeckField = createUnderDeckField(desc.viaductDecks);
    return buildSceneShadowField(desc, groundAt);
  }
  if (roadCache) {
    const polygons: Array<Array<[number, number]>> = desc.proceduralEnv.buildings
      .flatMap(buildingShadowCasters)
      .map((c) => computeProjectedShadowPolygon(c.polygon, c.height, c.baseHeight));
    const keys = filter ? [...filter] : [...roadCache.chunks.keys()];
    for (const key of keys) {
      const data = roadCache.chunks.get(key);
      if (data) polygons.push(...data.elevatedShadowPolygons);
    }
    return createShadowField(polygons);
  }
  return buildSceneShadowField(desc, groundAt, filter);
}

/**
 * カラスの止まり場の候補（陸屋根の屋上・歩道・ビルの間の空き地。visual_update_daytime_tokyo_spec §9.1）
 * @param project マッププロジェクト
 * @param buildings 建物
 * @param groundAt 地面の高さ
 * @returns 候補
 */
export function collectSceneCrowRoosts(
  project: MapProject,
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'],
  groundAt: GroundHeightFn,
): CrowRoost[] {
  const frontage = sampleSidewalkFrontage(project, CROW_STREET_SPACING_METERS, CROW_STREET_END_MARGIN_METERS);
  const area = projectPlayableBounds(project);
  const candidates = collectCrowRoostCandidates(buildings, frontage, groundAt, area);
  // ビルの間の空き地（路地）にも止まらせる（歩道の範囲は地形セルのあるマップでだけ求まる）
  if (project.terrainCells.length > 0) {
    candidates.push(...collectGapRoosts(buildings, getProjectRoadSurfaces(project), groundAt, area));
  }
  return candidates;
}

/**
 * 共通ドメイン (buildPreviewSceneDescriptor) を使って Three.js グループに
 * 25m連続地形メッシュ・4レイヤープロシージャル道路・横断歩道・停止線・v2/v3ビル・GLB 3Dアセットを構築する。
 * 実ゲーム (GameApp) と実ゲームプレビュー (V3PreviewRunner) で完全に同一の描画結果を生成する。
 * @param worldGroup 構築先（既存の子は取り除く）
 * @param project マッププロジェクト
 * @param options アイテム配置マーカーを描くか等
 */
export async function populateV3SceneGroup(
  worldGroup: THREE.Group,
  project: MapProject,
  options: PopulateV3SceneOptions = {},
): Promise<void> {
  worldGroup.clear();
  const sliceState = { sliceStart: performance.now() };
  const chunkEntries = new Map<string, V3ChunkRenderEntry>();
  const signal = options.preview?.signal;
  /**
   * 生成の区切りで入力を処理し、取り消された範囲の構築を止める
   * @returns 制御を返した後、中断要求がなければ完了
   */
  const yieldPreview = async () => {
    await maybeYieldToMain(sliceState, 6);
    signal?.throwIfAborted();
  };
  const desc = options.preview
    ? await buildPreviewSceneDescriptorInSlices(project, options.chunkKeysFilter, options.preview.cache, yieldPreview)
    : buildPreviewSceneDescriptor(project, options.chunkKeysFilter);
  await maybeYieldToMain(sliceState);
  signal?.throwIfAborted();
  addTerrainMeshes(worldGroup, desc.terrainVertices, project.spec.chunksX, chunkEntries);
  await maybeYieldToMain(sliceState);
  signal?.throwIfAborted();
  const groundAt = createShadowGroundFn(project);
  addSceneRoads(worldGroup, desc, chunkEntries, groundAt, options);
  await maybeYieldToMain(sliceState);
  signal?.throwIfAborted();
  const streetLights = sceneStreetLights(project, options, groundAt);
  const busStops = sceneBusStops(project, options, groundAt);
  // 草・公園の木の影の中の暗さは固定の太陽で焼き、車両・人物の減光は今の太陽で判定する（§10.6）
  const shadowField = sceneShadows(
    worldGroup,
    desc,
    groundAt,
    Boolean(options.preview),
    options.chunkKeysFilter,
    options.preview?.cache.roadCache,
  );
  await maybeYieldToMain(sliceState);
  const previewStreetDressing =
    options.preview && project.terrainCells.length > 0 && (options.streetDressing || options.nightLights)
      ? planStreetDressing(desc.proceduralEnv.buildings, getProjectRoadSurfaces(project), groundAt)
      : undefined;
  const envExtra = proceduralEnvExtra(project, options, groundAt, streetLights, previewStreetDressing, busStops);
  const envAssets = await addProceduralEnvironment(
    worldGroup,
    desc.proceduralEnv,
    groundAt,
    shadowField,
    chunkEntries,
    sliceState,
    envExtra,
  );
  addSceneLights(
    worldGroup,
    project,
    desc.proceduralEnv.buildings,
    groundAt,
    options,
    streetLights,
    chunkEntries,
    previewStreetDressing,
  );
  if (options.crowRoosts) {
    worldGroup.userData.crowRoostCandidates = collectSceneCrowRoosts(project, desc.proceduralEnv.buildings, groundAt);
    if (project.terrainCells.length > 0) {
      worldGroup.userData.crowPerchAt = createCrowPerchFn(groundAt, getProjectRoadSurfaces(project));
    }
  }
  addTrafficSignals(worldGroup, project, groundAt, chunkEntries, options);
  // 工事現場のカラーコーン・バリケードは車両で吹き飛ばせる配置物として KnockablePropRenderer が描く
  if (!options.skipWorldBorder) {
    addWorldBorderWalls(worldGroup, project);
  }
  const standbyRoadObjects = new Map<string, THREE.Object3D[]>();
  pruneOutOfFilterChunks(
    worldGroup,
    chunkEntries,
    options.chunkKeysFilter,
    options.enableStreamCache ? standbyRoadObjects : undefined,
  );
  if (options.includePickupMarkers) {
    addScenePickupMarkers(worldGroup, chunkEntries, desc.pickupMarkers, options.chunkKeysFilter);
  }
  if (options.enableStreamCache) {
    worldGroup.userData.v3StreamCache = {
      surface: envExtra?.surface,
      carriagewayMask: buildGroundCarriagewayMask(project, envExtra?.surface),
      terrainMaterial: createTerrainMaterial(),
      groundAt,
      shadowField,
      assets: envAssets,
      streetDressing: envExtra?.streetDressing,
      tactile: envExtra?.tactile,
      streetLights,
      busStops,
      standbyRoadObjects,
    } satisfies V3StreamSceneCache;
  }
  worldGroup.userData.v3ChunkEntries = Array.from(chunkEntries.values());
}

/**
 * チャンクエントリから再利用可能な道路・信号オブジェクトを待機マップへ退避する
 * @param entry チャンクエントリ
 * @param standbyRoadObjects 退避先マップ
 */
function stashReusableRoadObjects(entry: V3ChunkRenderEntry, standbyRoadObjects?: Map<string, THREE.Object3D[]>): void {
  if (!standbyRoadObjects) return;
  const key = `${entry.cx},${entry.cy}`;
  const reusable: THREE.Object3D[] = [];
  for (const child of [...entry.group.children]) {
    if (child.userData.v3TerrainOrEnv !== true) {
      entry.group.remove(child);
      reusable.push(child);
    }
  }
  if (reusable.length > 0) {
    standbyRoadObjects.set(key, reusable);
  }
}

/**
 * フィルタ対象外のチャンクエントリをワールドグループから取り除きジオメトリを解放する
 * @param worldGroup ワールドグループ
 * @param chunkEntries チャンクエントリ辞書
 * @param filter 許可するチャンクキー集合
 * @param standbyRoadObjects ストリーミング再利用時に道路メッシュを退避する先
 */
function pruneOutOfFilterChunks(
  worldGroup: THREE.Group,
  chunkEntries: Map<string, V3ChunkRenderEntry>,
  filter?: Set<string>,
  standbyRoadObjects?: Map<string, THREE.Object3D[]>,
): void {
  if (!filter) return;
  for (const [key, entry] of chunkEntries) {
    if (filter.has(key)) continue;
    worldGroup.remove(entry.group);
    disposeV3ChunkEntry(entry, standbyRoadObjects);
    chunkEntries.delete(key);
  }
}

/**
 * チャンクエントリ配下のジオメトリを解放する（再利用可能な道路系オブジェクトは除外可）
 * @param entry 解放対象のチャンクエントリ
 * @param standbyRoadObjects 道路メッシュを退避する場合はそのマップ
 */
export function disposeV3ChunkEntry(
  entry: V3ChunkRenderEntry,
  standbyRoadObjects?: Map<string, THREE.Object3D[]>,
): void {
  stashReusableRoadObjects(entry, standbyRoadObjects);
  entry.group.traverse((obj) => {
    const mesh = obj as { geometry?: { dispose?: () => void } };
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
  });
}

/** 増分チャンクロード用のフレーム予算 (ms) */
const STREAM_YIELD_BUDGET_MS = 3;

/**
 * キャッシュを利用して1チャンク分の地形・環境・道路メッシュを非ブロッキング構築する
 * @param worldGroup 追加先ワールドグループ
 * @param cache 事前構築済みキャッシュ
 * @param project 対象プロジェクト
 * @param key チャンクキー (`"cx,cy"`)
 * @param entries チャンクエントリ辞書
 * @param sliceState スライス状態
 * @param sliceState.sliceStart スライス開始時刻 (ms)
 * @returns 構築されたチャンクエントリ
 */
async function buildSingleChunkFromCache(
  worldGroup: THREE.Group,
  cache: V3StreamSceneCache,
  project: MapProject,
  key: string,
  entries: Map<string, V3ChunkRenderEntry>,
  sliceState: { sliceStart: number },
): Promise<V3ChunkRenderEntry> {
  const [cxStr, cyStr] = key.split(',');
  const cx = Number(cxStr);
  const cy = Number(cyStr);
  const entry = ensureChunkEntry(entries, worldGroup, cx, cy);

  if (project.terrainCells.length > 0) {
    const verts = buildTerrainChunkMeshVertices(project, cx, cy, cache.surface);
    addTerrainChunkMesh(worldGroup, verts, cache.terrainMaterial, cx, cy, entries);
  }
  await maybeYieldToMain(sliceState, STREAM_YIELD_BUDGET_MS);

  const env = buildProceduralEnvironment(project, {
    chunkKeysFilter: new Set([key]),
    cachedSurface: cache.surface,
    cachedCarriagewayMask: cache.carriagewayMask,
    skipGlobalWaterAndWalls: true,
  });
  await maybeYieldToMain(sliceState, STREAM_YIELD_BUDGET_MS);
  const bucket = splitEnvByChunk(env, cache.streetDressing, cache.tactile, cache.streetLights, cache.busStops).get(key);
  if (bucket) buildChunkEnvGroup(bucket, cache.assets, entry);
  for (const child of entry.group.children) {
    child.userData.v3TerrainOrEnv = true;
  }

  for (const obj of cache.standbyRoadObjects.get(key) ?? []) {
    entry.group.add(obj);
  }
  cache.standbyRoadObjects.delete(key);
  return entry;
}

/**
 * キャッシュ済みの道路・影・アセットを再利用し、1チャンク分だけを非ブロッキング構築して追加する
 * @param worldGroup 追加先ワールドグループ
 * @param cache 事前構築済みキャッシュ
 * @param project 対象チャンクを含むプロジェクト
 * @param targetChunkKeys 追加対象チャンクキー集合
 * @returns 新規追加されたチャンクエントリ配列
 */
async function appendChunksUsingStreamCache(
  worldGroup: THREE.Group,
  cache: V3StreamSceneCache,
  project: MapProject,
  targetChunkKeys: Set<string>,
): Promise<V3ChunkRenderEntry[]> {
  const existing = (worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
  const existingKeys = new Set(existing.map((e) => `${e.cx},${e.cy}`));
  const entries = new Map<string, V3ChunkRenderEntry>();
  const sliceState = { sliceStart: performance.now() };
  const added: V3ChunkRenderEntry[] = [];

  for (const key of targetChunkKeys) {
    if (existingKeys.has(key)) continue;
    const entry = await buildSingleChunkFromCache(worldGroup, cache, project, key, entries, sliceState);
    existing.push(entry);
    added.push(entry);
    await maybeYieldToMain(sliceState, STREAM_YIELD_BUDGET_MS);
  }

  worldGroup.userData.v3ChunkEntries = existing;
  return added;
}

/**
 * 既存のワールドグループへ指定チャンク群の 3D メッシュを増分追加する（OPFS ストリーミング用）
 * @param worldGroup 追加先のワールドグループ
 * @param project 対象チャンクを含む（部分的）マッププロジェクト
 * @param targetChunkKeys 追加対象チャンクキー（`"cx,cy"`）
 * @param options シーン構築オプション
 * @returns 新規に追加されたチャンクエントリ配列
 */
export async function appendV3SceneChunks(
  worldGroup: THREE.Group,
  project: MapProject,
  targetChunkKeys: Set<string>,
  options: PopulateV3SceneOptions = {},
): Promise<V3ChunkRenderEntry[]> {
  if (targetChunkKeys.size === 0) return [];
  const cache = worldGroup.userData.v3StreamCache as V3StreamSceneCache | undefined;
  if (cache) {
    return appendChunksUsingStreamCache(worldGroup, cache, project, targetChunkKeys);
  }
  const tempGroup = new THREE.Group();
  await populateV3SceneGroup(tempGroup, project, {
    ...options,
    chunkKeysFilter: targetChunkKeys,
    skipWorldBorder: true,
  });
  const built = (tempGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
  const existing = (worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
  const existingKeys = new Set(existing.map((e) => `${e.cx},${e.cy}`));
  const added: V3ChunkRenderEntry[] = [];
  for (const entry of built) {
    const key = `${entry.cx},${entry.cy}`;
    if (existingKeys.has(key)) {
      disposeV3ChunkEntry(entry);
      continue;
    }
    // add は元の親（一時グループ）から自動で外す
    worldGroup.add(entry.group);
    existing.push(entry);
    added.push(entry);
  }
  worldGroup.userData.v3ChunkEntries = existing;
  return added;
}

/**
 * ワールドエンド（マイクラ風半透明ストライプ境界壁）用テクスチャを作成する
 * @returns テクスチャ（ブラウザ外では null）
 */
export function createWorldBorderTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
  ctx.lineWidth = 10;
  for (let i = -64; i <= 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 64, 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * プレイ可能境界（外周1チャンクの内側）にワールドエンドの半透明バリア壁を構築する
 * @param worldGroup 追加先ワールドグループ
 * @param project マッププロジェクト
 */
export function addWorldBorderWalls(worldGroup: THREE.Group, project: MapProject): void {
  const bounds = projectPlayableBounds(project);
  if (!bounds.hasBorder) return;
  const widthX = bounds.maxX - bounds.minX;
  const widthY = bounds.maxY - bounds.minY;
  const cx = (bounds.minX + bounds.maxX) * 0.5;
  const cy = (bounds.minY + bounds.maxY) * 0.5;
  const wallH = 36;
  const wallCenterZ = 14;
  const tex = createWorldBorderTexture();
  if (tex) {
    tex.repeat.set(Math.max(4, Math.round(Math.max(widthX, widthY) / 8)), 4);
    worldGroup.userData.worldBorderTexture = tex;
  }
  const mat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    map: tex,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const walls: Array<{ w: number; x: number; y: number; rotY: number }> = [
    { w: widthX, x: cx, y: bounds.minY, rotY: 0 },
    { w: widthX, x: cx, y: bounds.maxY, rotY: 0 },
    { w: widthY, x: bounds.minX, y: cy, rotY: Math.PI / 2 },
    { w: widthY, x: bounds.maxX, y: cy, rotY: Math.PI / 2 },
  ];
  for (const w of walls) {
    const geo = new THREE.PlaneGeometry(w.w, wallH);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(w.x, wallCenterZ, w.y);
    mesh.name = 'worldBorderWall';
    mesh.rotation.y = w.rotY;
    mesh.userData.noOcclusion = true;
    worldGroup.add(mesh);
  }
}
