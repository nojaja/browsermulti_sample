import * as THREE from 'three';
import { computeSunLightPosition } from '../../domain/placement/projectedShadow';
import { CHUNK_METERS, type MapProject } from '../../domain/schema/mapSchema';
import { MapEditorStore } from '../../editor/MapEditorStore';
import { RegionStreamManager, receiveEditorPreviewSync } from './V3RuntimeBridge';
import { loadV3AssetManifest, type PopulateV3SceneOptions, populateV3SceneGroup } from './V3SceneBuilder';

/**
 * 実ゲームプレビューが利用するカメラリグの契約
 * map レイヤーは engine へ依存できないため、エントリポイントから実装 (PreviewCameraRig) を注入する。
 */
export interface PreviewCameraRigPort {
  getCamera(): THREE.PerspectiveCamera;
  getCenter(): { x: number; y: number };
  setCenter(x: number, y: number): void;
  focusOn(x: number, y: number): void;
  getHeight(): number;
  getDragScale(): number;
  zoom(deltaY: number): void;
  resize(width: number, height: number): void;
  update(dt: number, moveX: number, moveY: number): void;
}

/** 実ゲームプレビュー起動オプション */
export interface V3PreviewOptions {
  /** カメラリグを生成する（アスペクト比を受け取る） */
  createCameraRig: (aspect: number) => PreviewCameraRigPort;
  /** カメラモード切替 UI を配置する（任意） */
  mountCameraControls?: (root: HTMLElement, rig: PreviewCameraRigPort) => void;
  /** HUD に表示する現在のカメラモード名を返す（任意） */
  describeCameraMode?: () => string;
  /** FPS 計測＆遷移グラフオーバーレイを生成する（任意） */
  mountFpsMonitor?: (root: HTMLElement) => { update(dtMs: number): void; toggle(): boolean };
  /** シーン構築の描画機能（任意。map レイヤーは engine の機能フラグへ依存できないため、エントリポイントから注入する） */
  sceneOptions?: Pick<PopulateV3SceneOptions, 'footprintAo' | 'roadSurface'>;
}

/**
 * 別タブのマップエディタと連携する実ゲームプレビューモードを起動する (?preview=1)
 * 共通ドメイン (25m地形メッシュ・4レイヤープロシージャル道路・10m配置ブロック・resolveWorldObjects) により
 * 2D編集・3D簡易プレビューと完全に一致した実3Dアセット表示を行う。
 * カメラは注入されたリグにより「標準」「航空写真」（ゲーム本体と同一ロジック）と自由俯瞰 3 種（標準角度・航空写真角度・従来斜め）を切り替えられる。
 * @param root 描画先のルート要素
 * @param options カメラリグ等の注入オプション
 */
export async function startV3PreviewMode(root: HTMLElement, options: V3PreviewOptions): Promise<void> {
  root.innerHTML = '';
  root.style.position = 'relative';
  root.style.width = '100vw';
  root.style.height = '100vh';
  root.style.overflow = 'hidden';

  const hud = document.createElement('div');
  hud.style.cssText =
    'position:fixed;top:12px;left:12px;z-index:20;background:rgba(15,23,42,0.88);color:#f8fafc;padding:10px 14px;border-radius:6px;font:12px/1.5 system-ui,sans-serif;border:1px solid #334155;pointer-events:none;';
  hud.textContent = 'Tokyo Car Thief 実ゲームプレビューモード 起動中...';
  root.appendChild(hud);

  const manifest = await loadV3AssetManifest();

  const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  root.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  const rig = options.createCameraRig(window.innerWidth / Math.max(1, window.innerHeight));
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.1));
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.1);
  // 光と投影影の向きを一致させる（visual_update_daytime_tokyo_spec §3.2）
  const sunPos = computeSunLightPosition(400);
  sun.position.set(sunPos.x, sunPos.y, sunPos.z);
  scene.add(sun);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const streamer = new RegionStreamManager({ maxCachedRegions: 16 });

  rig.focusOn(200, 200);
  options.mountCameraControls?.(root, rig);
  const keys = new Set<string>();
  const fpsOverlay = options.mountFpsMonitor?.(root);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'F3') {
      e.preventDefault();
      fpsOverlay?.toggle();
      return;
    }
    keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  let dragging = false;
  let dragStart = { x: 0, y: 0, camX: 0, camY: 0 };
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  renderer.domElement.addEventListener('mousedown', (e) => {
    dragging = true;
    const center = rig.getCenter();
    dragStart = { x: e.clientX, y: e.clientY, camX: center.x, camY: center.y };
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const scale = rig.getDragScale();
    rig.setCenter(
      dragStart.camX - (e.clientX - dragStart.x) * scale,
      dragStart.camY - (e.clientY - dragStart.y) * scale,
    );
  });
  window.addEventListener('mouseup', () => {
    dragging = false;
  });
  renderer.domElement.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      rig.zoom(e.deltaY);
    },
    { passive: false },
  );

  /**
   * プレビューシーン再構築
   * @param project 描画対象のマッププロジェクト
   * @returns 構築完了を待つ Promise
   */
  const rebuildScene = (project: MapProject) =>
    populateV3SceneGroup(worldGroup, project, manifest, { includePickupMarkers: true, ...options.sceneOptions });

  const initialDraft = await MapEditorStore.loadDraftFromIndexedDb();
  if (!initialDraft) {
    throw new Error('IndexedDB にプレビュー対象プロジェクトが見つかりません。エディタから起動してください。');
  }
  if (initialDraft.nodes.length > 0) {
    rig.focusOn(initialDraft.nodes[0].x, initialDraft.nodes[0].y);
  }
  await rebuildScene(initialDraft);

  receiveEditorPreviewSync('map-preview-channel', (payload) => {
    rig.focusOn(
      payload.focusX ?? (payload.focusCx + 0.5) * CHUNK_METERS,
      payload.focusY ?? (payload.focusCy + 0.5) * CHUNK_METERS,
    );
    void rebuildScene(payload.project);
  });

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    rig.resize(window.innerWidth, window.innerHeight);
  });

  let lastTime = performance.now();
  /** フレーム更新（入力反映・カメラ更新・HUD 更新・描画） */
  const animate = () => {
    const now = performance.now();
    const dtMs = Math.max(0.5, now - lastTime);
    const dt = Math.min(0.1, Math.max(0, dtMs / 1000));
    lastTime = now;
    fpsOverlay?.update(dtMs);
    const moveX = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const moveY = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    rig.update(dt, moveX, moveY);

    const { x: camX, y: camY } = rig.getCenter();
    streamer.updatePlayerPosition(camX, camY);
    const cx = Math.floor(camX / CHUNK_METERS);
    const cy = Math.floor(camY / CHUNK_METERS);
    const modeLabel = options.describeCameraMode?.() ?? '';
    hud.innerHTML =
      `<b>実ゲームプレビュー (?preview=1 / 4レイヤー道路・25m地形統一)</b><br/>` +
      `カメラ: (${Math.round(camX)}m, ${Math.round(camY)}m) | 高度: ${Math.round(rig.getHeight())}m | チャンク: (${cx}, ${cy}) [${streamer.getChunkRingState(cx, cy)}]<br/>` +
      (modeLabel ? `カメラモード: ${modeLabel}<br/>` : '') +
      `キャッシュリージョン: ${streamer.getLoadedRegionKeys().join(', ')}<br/>` +
      `操作: マウスドラッグ / WASD で移動 / ホイールでズーム（自由俯瞰系のみ。標準・航空写真はゲーム本体同様の速度連動ズーム）`;

    renderer.render(scene, rig.getCamera());
    requestAnimationFrame(animate);
  };
  animate();
}
