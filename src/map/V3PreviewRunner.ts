import * as THREE from 'three';
import { CHUNK_METERS, type MapProject } from '../../domain/schema/mapSchema';
import { MapEditorStore } from '../../editor/MapEditorStore';
import { RegionStreamManager, receiveEditorPreviewSync } from './V3RuntimeBridge';
import { loadV3AssetManifest, populateV3SceneGroup } from './V3SceneBuilder';

/**
 * 別タブのマップエディタと連携する実ゲームプレビューモードを起動する (?preview=1)
 * 共通ドメイン (25m地形メッシュ・4レイヤープロシージャル道路・10m配置ブロック・resolveWorldObjects) により
 * 2D編集・3D簡易プレビューと完全に一致した実3Dアセット表示を行う。
 */
export async function startV3PreviewMode(root: HTMLElement): Promise<void> {
  root.innerHTML = '';
  root.style.position = 'relative';
  root.style.width = '100vw';
  root.style.height = '100vh';
  root.style.overflow = 'hidden';

  const hud = document.createElement('div');
  hud.style.cssText =
    'position:fixed;top:12px;left:12px;z-index:20;background:rgba(15,23,42,0.88);color:#f8fafc;padding:10px 14px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;pointer-events:none;';
  hud.textContent = 'TOKYO 2.5D 実ゲームプレビューモード 起動中...';
  root.appendChild(hud);

  const manifest = await loadV3AssetManifest();

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  root.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 3000);
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.1));
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.1);
  sun.position.set(150, 350, 180);
  scene.add(sun);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const streamer = new RegionStreamManager({ maxCachedRegions: 16 });

  let camX = 200;
  let camY = 200;
  let camHeight = 160;
  const keys = new Set<string>();
  window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  let dragging = false;
  let dragStart = { x: 0, y: 0, camX: 0, camY: 0 };
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  renderer.domElement.addEventListener('mousedown', (e) => {
    dragging = true;
    dragStart = { x: e.clientX, y: e.clientY, camX, camY };
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const scale = camHeight / 400;
    camX = dragStart.camX - (e.clientX - dragStart.x) * scale;
    camY = dragStart.camY - (e.clientY - dragStart.y) * scale;
  });
  window.addEventListener('mouseup', () => {
    dragging = false;
  });
  renderer.domElement.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      camHeight = Math.max(40, Math.min(800, camHeight * (e.deltaY > 0 ? 1.12 : 0.89)));
    },
    { passive: false },
  );

  const rebuildScene = (project: MapProject) =>
    populateV3SceneGroup(worldGroup, project, manifest, { includePickupMarkers: true });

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
      `<b>実ゲームプレビュー (?preview=1 / 4レイヤー道路・25m地形統一)</b><br/>` +
      `カメラ: (${Math.round(camX)}m, ${Math.round(camY)}m) | 高度: ${Math.round(camHeight)}m | チャンク: (${cx}, ${cy}) [${streamer.getChunkRingState(cx, cy)}]<br/>` +
      `キャッシュリージョン: ${streamer.getLoadedRegionKeys().join(', ')}<br/>` +
      `操作: マウスドラッグで移動 / ホイールでズーム`;

    camera.position.set(camX, camHeight, camY + camHeight * 0.65);
    camera.lookAt(camX, 0, camY);
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  };
  animate();
}
