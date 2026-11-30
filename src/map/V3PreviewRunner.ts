import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { evaluateTerrainElevation } from '../../domain/index';
import { type AssetManifest, CHUNK_METERS, type MapProject } from '../../domain/schema/mapSchema';
import { MapEditorStore } from '../../editor/MapEditorStore';
import { buildPreviewSceneDescriptor, RegionStreamManager, receiveEditorPreviewSync } from './V3RuntimeBridge';

/**
 * 別タブのマップエディタと連携する実ゲームプレビューモードを起動する (?preview=1)
 */
export async function startV3PreviewMode(root: HTMLElement): Promise<void> {
  root.innerHTML = '';
  root.style.position = 'relative';
  root.style.width = '100vw';
  root.style.height = '100vh';
  root.style.overflow = 'hidden';

  const hud = document.createElement('div');
  hud.style.cssText =
    'position:fixed;top:12px;left:12px;z-index:20;background:rgba(15,23,42,0.88);color:#f8fafc;padding:10px 14px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;';
  hud.textContent = 'TOKYO 2.5D 実ゲームプレビューモード 起動中...';
  root.appendChild(hud);

  const manifestRes = await fetch('./assets/v3/asset-manifest.json');
  if (!manifestRes.ok) {
    throw new Error(`asset-manifest.json の読込に失敗しました (HTTP ${manifestRes.status})`);
  }
  const manifest = (await manifestRes.json()) as AssetManifest;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  root.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 3000);
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.1));
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.2);
  sun.position.set(150, 350, 180);
  scene.add(sun);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const loader = new GLTFLoader();
  const gltfCache = new Map<string, Promise<THREE.Object3D>>();
  const streamer = new RegionStreamManager({ maxCachedRegions: 16 });

  let camX = 550;
  let camY = 500;
  let camHeight = 120;
  const keys = new Set<string>();
  window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  renderer.domElement.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      camHeight = Math.max(40, Math.min(500, camHeight * (e.deltaY > 0 ? 1.12 : 0.89)));
    },
    { passive: false },
  );

  const loadModelProto = (modelPath: string): Promise<THREE.Object3D> => {
    let cached = gltfCache.get(modelPath);
    if (!cached) {
      cached = loader.loadAsync(`./assets/v3/${modelPath}`).then((gltf) => gltf.scene);
      gltfCache.set(modelPath, cached);
    }
    return cached;
  };

  const rebuildScene = async (project: MapProject) => {
    while (worldGroup.children.length > 0) {
      worldGroup.remove(worldGroup.children[0]);
    }

    const groundMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    for (let cy = 0; cy < project.chunksY; cy++) {
      for (let cx = 0; cx < project.chunksX; cx++) {
        const elev = evaluateTerrainElevation(
          project.terrainCells,
          project.chunksX,
          (cx + 0.5) * CHUNK_METERS,
          (cy + 0.5) * CHUNK_METERS,
        );
        const tile = new THREE.Mesh(new THREE.BoxGeometry(CHUNK_METERS - 0.5, 0.5, CHUNK_METERS - 0.5), groundMat);
        tile.position.set((cx + 0.5) * CHUNK_METERS, elev.z - 0.25, (cy + 0.5) * CHUNK_METERS);
        worldGroup.add(tile);
      }
    }

    const desc = buildPreviewSceneDescriptor(project, manifest);
    if (desc.roadVertices.length > 0) {
      const geo1 = new THREE.BufferGeometry();
      geo1.setAttribute('position', new THREE.BufferAttribute(desc.roadVertices, 3));
      geo1.computeVertexNormals();
      worldGroup.add(new THREE.Mesh(geo1, new THREE.MeshLambertMaterial({ color: 0x475569, side: THREE.DoubleSide })));
    }
    if (desc.lineVertices.length > 0) {
      const geo2 = new THREE.BufferGeometry();
      geo2.setAttribute('position', new THREE.BufferAttribute(desc.lineVertices, 3));
      geo2.computeVertexNormals();
      worldGroup.add(new THREE.Mesh(geo2, new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })));
    }

    await Promise.all(
      desc.modelInstances.map(async (inst) => {
        const proto = await loadModelProto(inst.modelPath);
        const clone = proto.clone();
        clone.position.set(inst.x, inst.z, inst.y);
        clone.rotation.y = inst.rotationRad;
        clone.scale.setScalar(inst.scale);
        worldGroup.add(clone);
      }),
    );
  };

  const initialDraft = await MapEditorStore.loadDraftFromIndexedDb();
  if (!initialDraft) {
    throw new Error('IndexedDB にプレビュー対象プロジェクトが見つかりません。エディタから起動してください。');
  }
  if (initialDraft.nodes.length > 0) {
    camX = initialDraft.nodes[0].x;
    camY = initialDraft.nodes[0].y;
  }
  await rebuildScene(initialDraft);

  receiveEditorPreviewSync('map-preview-channel', (payload) => {
    camX = (payload.focusCx + 0.5) * CHUNK_METERS;
    camY = (payload.focusCy + 0.5) * CHUNK_METERS;
    void rebuildScene(payload.project);
  });

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  const animate = () => {
    const speed = 4.0;
    if (keys.has('w') || keys.has('arrowup')) camY -= speed;
    if (keys.has('s') || keys.has('arrowdown')) camY += speed;
    if (keys.has('a') || keys.has('arrowleft')) camX -= speed;
    if (keys.has('d') || keys.has('arrowright')) camX += speed;

    streamer.updatePlayerPosition(camX, camY);
    const cx = Math.floor(camX / CHUNK_METERS);
    const cy = Math.floor(camY / CHUNK_METERS);
    hud.innerHTML =
      `<b>実ゲームプレビュー (?preview=1)</b><br/>` +
      `カメラ: (${Math.round(camX)}m, ${Math.round(camY)}m) | 高度: ${Math.round(camHeight)}m | チャンク: (${cx}, ${cy}) [${streamer.getChunkRingState(cx, cy)}]<br/>` +
      `キャッシュリージョン: ${streamer.getLoadedRegionKeys().join(', ')}<br/>` +
      `操作: WASD / 矢印キーで移動, ホイールでズーム`;

    camera.position.set(camX, camHeight, camY + camHeight * 0.65);
    camera.lookAt(camX, 0, camY);
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  };
  animate();
}
