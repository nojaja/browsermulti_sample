import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AssetManifest, MapProject } from '../../domain/schema/mapSchema';
import { buildPreviewSceneDescriptor } from './V3RuntimeBridge';

let cachedManifestPromise: Promise<AssetManifest> | null = null;
const sharedLoader = new GLTFLoader();
const sharedTextureLoader = new THREE.TextureLoader();
const sharedGltfCache = new Map<string, Promise<THREE.Object3D>>();
let cachedV2WindowTexture: THREE.Texture | null = null;

/**
 * v2 変換マップのビル窓テクスチャ（初回だけ読み込んでキャッシュする）
 * @returns テクスチャ
 */
function getV2WindowTexture(): THREE.Texture {
  if (!cachedV2WindowTexture) {
    cachedV2WindowTexture = sharedTextureLoader.load('./assets/terrain/building_window_noon.png');
    cachedV2WindowTexture.magFilter = THREE.NearestFilter;
    cachedV2WindowTexture.minFilter = THREE.NearestFilter;
    cachedV2WindowTexture.colorSpace = THREE.SRGBColorSpace;
  }
  return cachedV2WindowTexture;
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

/**
 * v2 変換マップ用ビル群（building_window_noon テクスチャ付き InstancedMesh）
 * @param worldGroup 追加先
 * @param buildings ビル
 */
function addV2Buildings(worldGroup: THREE.Group, buildings: PreviewSceneDescriptor['v2Buildings']): void {
  if (buildings.length === 0) return;
  const instMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshLambertMaterial({ map: getV2WindowTexture() }),
    buildings.length,
  );
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  buildings.forEach((b, idx) => {
    dummy.position.set(b.x, b.z + b.h * 0.5, b.y);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    instMesh.setMatrixAt(idx, dummy.matrix);
    color.setHex(b.colorHex);
    instMesh.setColorAt(idx, color);
  });
  instMesh.instanceMatrix.needsUpdate = true;
  if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
  worldGroup.add(instMesh);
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
  addV2Buildings(worldGroup, desc.v2Buildings);
  if (options.includePickupMarkers) addPickupMarkers(worldGroup, desc.pickupMarkers);
  await addModelInstances(worldGroup, desc.modelInstances);
  worldGroup.traverse((obj) => {
    obj.frustumCulled = false;
  });
}
