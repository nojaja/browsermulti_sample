import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AssetManifest, MapProject } from '../../domain/schema/mapSchema';
import { buildPreviewSceneDescriptor } from './V3RuntimeBridge';

let cachedManifestPromise: Promise<AssetManifest> | null = null;
const sharedLoader = new GLTFLoader();
const sharedTextureLoader = new THREE.TextureLoader();
const sharedGltfCache = new Map<string, Promise<THREE.Object3D>>();
let cachedV2WindowTexture: THREE.Texture | null = null;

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

/**
 * 共通ドメイン (buildPreviewSceneDescriptor) を使って Three.js グループに
 * 25m連続地形メッシュ・4レイヤープロシージャル道路・横断歩道・停止線・v2/v3ビル・GLB 3Dアセットを構築する。
 * 実ゲーム (GameApp) と実ゲームプレビュー (V3PreviewRunner) で完全に同一の描画結果を生成する。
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

  // 1. 25m 連続スロープ＆崖地形メッシュ（標高に応じた頂点カラーで起伏を視認しやすくする）
  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  for (const verts of desc.terrainVertices) {
    if (verts.length === 0) continue;
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    const colors = new Float32Array(verts.length);
    for (let i = 0; i < verts.length; i += 3) {
      const yElev = verts[i + 1];
      const t = Math.max(0, Math.min(1, (yElev + 5) / 25));
      colors[i] = 0.09 + t * 0.25;
      colors[i + 1] = 0.16 + t * 0.32;
      colors[i + 2] = 0.22 + t * 0.18;
    }
    tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    tGeo.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(tGeo, terrainMat));
  }

  // 2. 4レイヤープロシージャル道路メッシュ (車道アスファルト + 歩道コンクリート + 路肩実線/車線破線)
  if (desc.roadVertices.length > 0) {
    const geo1 = new THREE.BufferGeometry();
    geo1.setAttribute('position', new THREE.BufferAttribute(desc.roadVertices, 3));
    geo1.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(geo1, new THREE.MeshLambertMaterial({ color: 0x262b33, side: THREE.DoubleSide })));
  }
  if (desc.sidewalkVertices.length > 0) {
    const geoSw = new THREE.BufferGeometry();
    geoSw.setAttribute('position', new THREE.BufferAttribute(desc.sidewalkVertices, 3));
    geoSw.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(geoSw, new THREE.MeshLambertMaterial({ color: 0x64748b, side: THREE.DoubleSide })));
  }
  if (desc.lineVertices.length > 0) {
    const geo2 = new THREE.BufferGeometry();
    geo2.setAttribute('position', new THREE.BufferAttribute(desc.lineVertices, 3));
    geo2.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(geo2, new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })));
  }

  // 3. Layer 3 ゼブラ横断歩道・停止線・スクランブル横断歩道デカール
  const decalMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  const stripeGeo = new THREE.BoxGeometry(2.4, 0.04, 0.48);
  const stopLineGeo = new THREE.BoxGeometry(0.45, 0.04, 1);
  for (const decal of desc.crosswalkDecals) {
    if (decal.kind === 'stop_line') {
      const sl = new THREE.Mesh(stopLineGeo, decalMat);
      sl.scale.set(1, 1, decal.width ?? 4.0);
      sl.position.set(decal.x, decal.z + 0.36, decal.y);
      sl.rotation.y = -decal.angle;
      worldGroup.add(sl);
      continue;
    }
    // ゼブラストライプ横断歩道
    const cwGroup = new THREE.Group();
    const totalW = decal.width ?? 6.0;
    const pitch = 1.05;
    const count = Math.max(3, Math.floor(totalW / pitch));
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) * 0.5) * pitch;
      const stripe = new THREE.Mesh(stripeGeo, decalMat);
      stripe.position.set(0, 0, offset);
      cwGroup.add(stripe);
    }
    cwGroup.position.set(decal.x, decal.z + 0.36, decal.y);
    cwGroup.rotation.y = -decal.angle;
    worldGroup.add(cwGroup);
  }

  // 4. v2 変換マップ用ビル群 (building_window_noon テクスチャ付き InstancedMesh)
  if (desc.v2Buildings.length > 0) {
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const v2Mat = new THREE.MeshLambertMaterial({ map: getV2WindowTexture() });
    const instMesh = new THREE.InstancedMesh(boxGeo, v2Mat, desc.v2Buildings.length);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    desc.v2Buildings.forEach((b, idx) => {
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

  // 5. アイテム配置位置マーカー (プレビュー用、実ゲームでは SpriteStackRenderer が描画)
  if (options.includePickupMarkers) {
    const pickupGeo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
    const pickupMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    for (const pk of desc.pickupMarkers) {
      const marker = new THREE.Mesh(pickupGeo, pickupMat);
      marker.position.set(pk.x, pk.z + 1.0, pk.y);
      worldGroup.add(marker);
    }
  }

  // 6. 正規化済み 3D モデル (建物・街灯・自販機・信号機・施設)
  await Promise.all(
    desc.modelInstances.map(async (inst) => {
      const proto = await loadV3ModelPrototype(inst.modelPath);
      const clone = proto.clone();
      clone.position.set(inst.x, inst.z, inst.y);
      clone.rotation.y = inst.rotationRad;
      clone.scale.setScalar(inst.scale);
      worldGroup.add(clone);
    }),
  );

  worldGroup.traverse((obj) => {
    obj.frustumCulled = false;
  });
}
