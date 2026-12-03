import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AssetManifest, MapProject } from '../../domain/schema/mapSchema';
import {
  type BuildingAtlasMeta,
  buildDualWaterBoundaryMeshes,
  buildGrassClumpGroup,
  buildParkPadsMesh,
  buildPlazaPadsMesh,
  buildProceduralBuildingsMesh,
  buildProceduralRoofsMesh,
  buildRetainingWallsMesh,
  buildWaterPadsMesh,
  buildWaterShoreCurvesMesh,
  type WindUniform,
} from './ProceduralMeshBuilder';
import { buildPreviewSceneDescriptor } from './V3RuntimeBridge';

let cachedManifestPromise: Promise<AssetManifest> | null = null;
const sharedLoader = new GLTFLoader();
const sharedTextureLoader = new THREE.TextureLoader();
const sharedGltfCache = new Map<string, Promise<THREE.Object3D>>();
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
        if (typeof fetch === 'undefined') return { meta: null, tex: null };
        const res = await fetch('./assets/buildings/building_atlas_meta.json');
        if (!res.ok) return { meta: null, tex: null };
        const meta = (await res.json()) as BuildingAtlasMeta;
        const tex = configurePixelTexture(sharedTextureLoader.load('./assets/buildings/building_atlas.png'));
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

/**
 * ./assets/v3/asset-manifest.json を読み込みキャッシュする
 * @returns アセットマニフェスト
 */
export function loadV3AssetManifest(): Promise<AssetManifest> {
  if (!cachedManifestPromise) {
    cachedManifestPromise = fetch('./assets/v3/asset-manifest.json').then((res) => {
      if (!res.ok) {
        cachedManifestPromise = null;
        throw new Error(`asset-manifest.json の読込に失敗しました (HTTP ${res.status})`);
      }
      return res.json() as Promise<AssetManifest>;
    });
  }
  return cachedManifestPromise;
}

/**
 * GLB モデルのプロトタイプをロードしてキャッシュする
 * @param modelPath ./assets/v3/ からのモデルパス
 * @returns モデルのプロトタイプ（複製して使う）
 */
export function loadV3ModelPrototype(modelPath: string): Promise<THREE.Object3D> {
  let cached = sharedGltfCache.get(modelPath);
  if (!cached) {
    cached = sharedLoader.loadAsync(`./assets/v3/${modelPath}`).then((gltf) => gltf.scene);
    sharedGltfCache.set(modelPath, cached);
  }
  return cached;
}

export interface PopulateV3SceneOptions {
  includePickupMarkers?: boolean;
}

type PreviewSceneDescriptor = ReturnType<typeof buildPreviewSceneDescriptor>;

/**
 * 25m 連続スロープ＆崖地形メッシュ（標高に応じた頂点カラーで起伏を視認しやすくする）
 * @param worldGroup 追加先
 * @param terrainVertices チャンクごとの地形頂点
 */
function addTerrainMeshes(worldGroup: THREE.Group, terrainVertices: Float32Array[]): void {
  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  for (const verts of terrainVertices) {
    if (verts.length === 0) continue;
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    const colors = new Float32Array(verts.length);
    for (let i = 0; i < verts.length; i += 3) {
      const t = Math.max(0, Math.min(1, (verts[i + 1] + 5) / 25));
      colors[i] = 0.09 + t * 0.25;
      colors[i + 1] = 0.16 + t * 0.32;
      colors[i + 2] = 0.22 + t * 0.18;
    }
    tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    tGeo.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(tGeo, terrainMat));
  }
}

/**
 * 三角形頂点列を 1 枚のメッシュとして追加する（空なら何もしない）
 * @param worldGroup 追加先
 * @param verts 三角形頂点（[x, 高さ, y]）
 * @param material マテリアル
 */
function addTriangleMesh(worldGroup: THREE.Group, verts: Float32Array, material: THREE.Material): void {
  if (verts.length === 0) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  worldGroup.add(new THREE.Mesh(geo, material));
}

/**
 * 4 レイヤー道路（車道・歩道・区画線）と路面標示（横断歩道・停止線・スクランブル表示）
 * @param worldGroup 追加先
 * @param desc シーン記述子
 */
function addRoadLayers(worldGroup: THREE.Group, desc: PreviewSceneDescriptor): void {
  addTriangleMesh(
    worldGroup,
    desc.roadVertices,
    new THREE.MeshLambertMaterial({ color: 0x262b33, side: THREE.DoubleSide }),
  );
  addTriangleMesh(
    worldGroup,
    desc.sidewalkVertices,
    new THREE.MeshLambertMaterial({ color: 0x64748b, side: THREE.DoubleSide }),
  );
  addTriangleMesh(
    worldGroup,
    desc.lineVertices,
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide }),
  );
  // 坂で片側が沈まないよう、ドメインが地形に密着させたメッシュをそのまま描く（terrain_elevation_and_road_draping_spec §7）
  addTriangleMesh(
    worldGroup,
    desc.decalVertices,
    new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide }),
  );
}

/** チャンク単位の可視制御エントリ */
export interface V3ChunkRenderEntry {
  cx: number;
  cy: number;
  centerX: number;
  centerY: number;
  group: THREE.Group;
  grassGroup: THREE.Group | null;
}

interface ChunkEnvBucket {
  cx: number;
  cy: number;
  buildings: PreviewSceneDescriptor['proceduralEnv']['buildings'];
  parkPads: PreviewSceneDescriptor['proceduralEnv']['parkPads'];
  plazaPads: PreviewSceneDescriptor['proceduralEnv']['plazaPads'];
  waterPads: PreviewSceneDescriptor['proceduralEnv']['waterPads'];
  waterShoreCurves: PreviewSceneDescriptor['proceduralEnv']['waterShoreCurves'];
  dualWaterCells: PreviewSceneDescriptor['proceduralEnv']['dualWaterCells'];
  grassClumps: PreviewSceneDescriptor['proceduralEnv']['grassClumps'];
  retainingWalls: PreviewSceneDescriptor['proceduralEnv']['retainingWalls'];
}

const CHUNK_SIZE_METERS = 200;
const CHUNK_CULL_RADIUS_METERS = 380;
const GRASS_CULL_RADIUS_METERS = 190;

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
      parkPads: [],
      plazaPads: [],
      waterPads: [],
      waterShoreCurves: [],
      dualWaterCells: [],
      grassClumps: [],
      retainingWalls: [],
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
function toChunkIdx(coord: number): number {
  return Math.max(0, Math.floor(coord / CHUNK_SIZE_METERS));
}

/**
 * プロシージャル環境記述子をチャンクごとに分割する
 * @param env 環境記述子
 * @returns チャンクバケット辞書
 */
function splitEnvByChunk(env: PreviewSceneDescriptor['proceduralEnv']): Map<string, ChunkEnvBucket> {
  const buckets = new Map<string, ChunkEnvBucket>();
  for (const b of env.buildings) getOrCreateChunkBucket(buckets, b.cx, b.cy).buildings.push(b);
  for (const p of env.parkPads) getOrCreateChunkBucket(buckets, toChunkIdx(p.x), toChunkIdx(p.y)).parkPads.push(p);
  for (const p of env.plazaPads) getOrCreateChunkBucket(buckets, toChunkIdx(p.x), toChunkIdx(p.y)).plazaPads.push(p);
  for (const w of env.waterPads) getOrCreateChunkBucket(buckets, toChunkIdx(w.x), toChunkIdx(w.y)).waterPads.push(w);
  for (const s of env.waterShoreCurves)
    getOrCreateChunkBucket(buckets, toChunkIdx(s.x0), toChunkIdx(s.y0)).waterShoreCurves.push(s);
  for (const d of env.dualWaterCells)
    getOrCreateChunkBucket(buckets, toChunkIdx(d.cx), toChunkIdx(d.cy)).dualWaterCells.push(d);
  for (const g of env.grassClumps)
    getOrCreateChunkBucket(buckets, toChunkIdx(g.x), toChunkIdx(g.y)).grassClumps.push(g);
  for (const rw of env.retainingWalls)
    getOrCreateChunkBucket(buckets, toChunkIdx(rw.x0), toChunkIdx(rw.y0)).retainingWalls.push(rw);
  return buckets;
}

/**
 * 1 チャンク分のプロシージャル構造物メッシュ群を構築する
 * @param bucket チャンク環境バケット
 * @param meta アトラスメタデータ
 * @param tex アトラステクスチャ
 * @param plazaTex 広場テクスチャ
 * @param grassTex 草シェルテクスチャ
 * @param windUniform 共有風時間 uniform
 * @returns チャンク可視制御エントリ
 */
function buildChunkEnvGroup(
  bucket: ChunkEnvBucket,
  meta: Awaited<ReturnType<typeof loadBuildingAtlas>>['meta'],
  tex: Awaited<ReturnType<typeof loadBuildingAtlas>>['tex'],
  plazaTex: THREE.Texture | null,
  grassTex: THREE.Texture | null,
  windUniform: WindUniform,
): V3ChunkRenderEntry {
  const group = new THREE.Group();
  const candidates: Array<THREE.Object3D | null> = [
    buildProceduralBuildingsMesh(bucket.buildings, meta, tex),
    buildProceduralRoofsMesh(bucket.buildings, meta, tex),
    buildParkPadsMesh(bucket.parkPads),
    buildPlazaPadsMesh(bucket.plazaPads, plazaTex),
    buildWaterPadsMesh(bucket.waterPads),
    buildWaterShoreCurvesMesh(bucket.waterShoreCurves),
  ];
  const dualMeshes = buildDualWaterBoundaryMeshes(bucket.dualWaterCells, meta, tex);
  candidates.push(dualMeshes.shoreMesh, dualMeshes.wallMesh, buildRetainingWallsMesh(bucket.retainingWalls, meta, tex));
  const grassGroup = buildGrassClumpGroup(
    bucket.grassClumps,
    grassTex,
    { sliceCount: 16, widthMeters: 1.4, heightMeters: 0.65 },
    windUniform,
  );
  candidates.push(grassGroup);
  for (const obj of candidates) {
    if (obj) group.add(obj);
  }
  return {
    cx: bucket.cx,
    cy: bucket.cy,
    centerX: (bucket.cx + 0.5) * CHUNK_SIZE_METERS,
    centerY: (bucket.cy + 0.5) * CHUNK_SIZE_METERS,
    group,
    grassGroup,
  };
}

/**
 * プロシージャル構造物（5層箱ビル・屋根・公園・草スタック・擁壁）をチャンク単位に分割してシーンへ追加する
 * @param worldGroup 追加先
 * @param env プロシージャル環境記述子
 */
async function addProceduralEnvironment(
  worldGroup: THREE.Group,
  env: PreviewSceneDescriptor['proceduralEnv'],
): Promise<void> {
  const { meta, tex } = await loadBuildingAtlas();
  const plazaTex = getPlazaTexture();
  const grassTex = getGrassShellTexture();
  const windUniform = { value: 0 };
  const buckets = splitEnvByChunk(env);
  const entries: V3ChunkRenderEntry[] = [];
  for (const bucket of buckets.values()) {
    const entry = buildChunkEnvGroup(bucket, meta, tex, plazaTex, grassTex, windUniform);
    worldGroup.add(entry.group);
    entries.push(entry);
  }
  worldGroup.userData.v3ChunkEntries = entries;
  worldGroup.userData.gpuWindUniform = windUniform;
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
  const entries = worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined;
  if (!entries) return;
  for (const entry of entries) {
    const dist = Math.max(Math.abs(entry.centerX - camX), Math.abs(entry.centerY - camY));
    entry.group.visible = dist <= CHUNK_CULL_RADIUS_METERS;
    if (entry.grassGroup) {
      entry.grassGroup.visible = dist <= GRASS_CULL_RADIUS_METERS;
    }
  }
}

/**
 * アイテム配置位置マーカー（プレビュー用、実ゲームでは SpriteStackRenderer が描画）
 * @param worldGroup 追加先
 * @param markers マーカー位置
 */
function addPickupMarkers(worldGroup: THREE.Group, markers: PreviewSceneDescriptor['pickupMarkers']): void {
  const pickupGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
  const pickupMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  for (const pk of markers) {
    const marker = new THREE.Mesh(pickupGeo, pickupMat);
    marker.position.set(pk.x, pk.z + 1.0, pk.y);
    worldGroup.add(marker);
  }
}

/**
 * 正規化済み 3D モデル（建物・街灯・自販機・信号機・施設）
 * @param worldGroup 追加先
 * @param instances モデルの配置
 */
async function addModelInstances(
  worldGroup: THREE.Group,
  instances: PreviewSceneDescriptor['modelInstances'],
): Promise<void> {
  await Promise.all(
    instances.map(async (inst) => {
      const proto = await loadV3ModelPrototype(inst.modelPath);
      const clone = proto.clone();
      clone.position.set(inst.x, inst.z, inst.y);
      clone.rotation.y = inst.rotationRad;
      clone.scale.setScalar(inst.scale);
      worldGroup.add(clone);
    }),
  );
}

/**
 * 共通ドメイン (buildPreviewSceneDescriptor) を使って Three.js グループに
 * 25m連続地形メッシュ・4レイヤープロシージャル道路・横断歩道・停止線・v2/v3ビル・GLB 3Dアセットを構築する。
 * 実ゲーム (GameApp) と実ゲームプレビュー (V3PreviewRunner) で完全に同一の描画結果を生成する。
 * @param worldGroup 構築先（既存の子は取り除く）
 * @param project マッププロジェクト
 * @param manifest アセットマニフェスト
 * @param options アイテム配置マーカーを描くか等
 */
export async function populateV3SceneGroup(
  worldGroup: THREE.Group,
  project: MapProject,
  manifest: AssetManifest,
  options: PopulateV3SceneOptions = {},
): Promise<void> {
  while (worldGroup.children.length > 0) {
    worldGroup.remove(worldGroup.children[0]);
  }
  const desc = buildPreviewSceneDescriptor(project, manifest);
  addTerrainMeshes(worldGroup, desc.terrainVertices);
  addRoadLayers(worldGroup, desc);
  await addProceduralEnvironment(worldGroup, desc.proceduralEnv);
  if (options.includePickupMarkers) addPickupMarkers(worldGroup, desc.pickupMarkers);
  await addModelInstances(worldGroup, desc.modelInstances);
  worldGroup.traverse((obj) => {
    obj.frustumCulled = false;
  });
}
