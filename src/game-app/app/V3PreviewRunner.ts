import * as THREE from 'three';
import { getProjectTerrainSurface } from '../../domain/road/roadCorridor';
import { CHUNK_METERS, type MapProject } from '../../domain/schema/mapSchema';
import type { TerrainSurface } from '../../domain/terrain/terrainSurface';
import { updateGiantVisions } from '../../map/buildings/GiantVisionMesh';
import { addPreviewLights } from '../../map/preview/PreviewLights';
import { createPreviewSeeThrough } from '../../map/preview/PreviewSeeThrough';
import {
  applyWorldLightToGroup,
  getWorldLightUniforms,
  updateWorldLightUniforms,
  type WorldLightOptions,
} from '../../map/shaders/WorldLightShader';
import { loadEditorDraftFromIndexedDb, RegionStreamManager, receiveEditorPreviewSync } from '../../map/V3RuntimeBridge';
import { type PopulateV3SceneOptions, populateV3SceneGroup, releaseGpuGeometry } from '../../map/V3SceneBuilder';
import { BackgroundFrames } from './BackgroundFrames';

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
  /** 自由俯瞰系のモードか（X-Ray を使わない） */
  isFreeView(): boolean;
  getDragScale(): number;
  zoom(deltaY: number): void;
  resize(width: number, height: number): void;
  update(dt: number, moveX: number, moveY: number): void;
}

/** 実ゲームプレビューのポストエフェクト（engine の PostFxPipeline。map レイヤーは engine へ依存できないため注入する） */
export interface PreviewPostFxPort {
  setSize(): void;
  update(dt: number, camera: THREE.Camera): void;
  render(scene: THREE.Object3D, camera: THREE.Camera): void;
  triggerShock(worldX: number, worldY: number, height: number, strength: number): void;
}

/** 実ゲームプレビューの Mob（プレイヤー以外の NPC 車両・歩行者・列車） */
export interface PreviewMobsPort {
  /** 車・人物・エフェクト・鳥のグループ */
  readonly group: THREE.Group;
  attach(scene: THREE.Scene, worldGroup: THREE.Group): void;
  update(dt: number, focus: { x: number; y: number }, cloudTime: number): void;
  dispose(): void;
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
  sceneOptions?: Pick<
    PopulateV3SceneOptions,
    | 'footprintAo'
    | 'roadSurface'
    | 'rooftop'
    | 'glassGlare'
    | 'parkTrees'
    | 'streetDressing'
    | 'japaneseSignals'
    | 'crowRoosts'
  >;
  /** 雲の影・木漏れ日（任意。visual_update_daytime_tokyo.md §7.1・§7.2） */
  worldLight?: WorldLightOptions;
  /**
   * ゲーム本体と同じ描画環境（トーンマッピング・空の色・高さのかすみ・光）を作る（任意。省略時はプレビュー共通のライトだけ）
   * map レイヤーは engine の描画環境へ依存できないため、エントリポイントから注入する（visual_update_daytime_tokyo.md §3.5）。
   */
  setupScene?: (renderer: THREE.WebGLRenderer, scene: THREE.Scene) => { updateHaze(cameraDistance: number): void };
  /** ポストエフェクトを作る（任意。無効・非対応なら null を返し、シーンを直接描く） */
  createPostFx?: (renderer: THREE.WebGLRenderer) => PreviewPostFxPort | null;
  /** マップの Mob を作る（任意。省略時は出さない） */
  createMobs?: (project: MapProject) => PreviewMobsPort;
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

  const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  root.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  const rig = options.createCameraRig(window.innerWidth / Math.max(1, window.innerHeight));
  // 光と投影影の向きを一致させる（visual_update_daytime_tokyo.md §3.2）。エディタの 3D 簡易プレビューと共通
  // ゲーム本体と同じ描画環境（注入が無ければプレビュー共通のライトだけ）
  const daylight = options.setupScene?.(renderer, scene) ?? null;
  if (!daylight) addPreviewLights(scene);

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

  // ゲーム本体と同じ See-Through（注視点を自機とみなし、手前の建物・高架を透かす）
  const seeThrough = createPreviewSeeThrough();
  let surface: TerrainSurface | null = null;
  /**
   * 地面の高さ（地形が無ければ 0）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 高さ [m]
   */
  const groundAt = (x: number, y: number): number => surface?.meshHeightAt(x, y) ?? 0;
  let mobs: PreviewMobsPort | null = null;
  let buildSeq = 0;
  /** 直前の構築の終わり（失敗しても次へ進む） */
  let lastBuild: Promise<void> = Promise.resolve();
  /**
   * シーンの構築（待っている間に次の更新が届いていれば何もしない）
   * @param project 描画対象のマッププロジェクト
   * @param seq 構築の番号
   */
  const buildScene = async (project: MapProject, seq: number): Promise<void> => {
    if (seq !== buildSeq) return;
    // グループを空にするだけでは、古い形状が GPU に残る
    releaseGpuGeometry(worldGroup);
    await populateV3SceneGroup(worldGroup, project, { includePickupMarkers: true, ...options.sceneOptions });
    surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : null;
    if (options.worldLight) applyWorldLightToGroup(worldGroup, getWorldLightUniforms(), options.worldLight);
    seeThrough.attach(worldGroup);
    if (seq !== buildSeq) return;
    mobs = options.createMobs?.(project) ?? null;
    mobs?.attach(scene, worldGroup);
  };
  /**
   * プレビューシーン再構築（同じグループへ同時に書き込まないよう、1 つずつ行う）
   * @param project 描画対象のマッププロジェクト
   * @returns 構築完了を待つ Promise
   */
  const rebuildScene = (project: MapProject): Promise<void> => {
    const seq = ++buildSeq;
    // 古いマップの Mob を、作り直し中の新しいマップの上で動かさない
    mobs?.dispose();
    mobs = null;
    const build = lastBuild.then(() => buildScene(project, seq));
    lastBuild = build.catch(() => undefined);
    return build;
  };

  const initialDraft = await loadEditorDraftFromIndexedDb();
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
    rebuildScene(payload.project).catch((error: unknown) => {
      console.error('プレビューの作り直しに失敗しました', error);
    });
  });

  // ポストエフェクト（visual_update_daytime_tokyo.md §6）。X キーで画面中央に爆発の衝撃（陽炎・色収差）を起こして確認できる
  const postFx = options.createPostFx?.(renderer) ?? null;
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'x') return;
    const c = rig.getCenter();
    postFx?.triggerShock(c.x, c.y, groundAt(c.x, c.y), 1);
  });

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    postFx?.setSize();
    rig.resize(window.innerWidth, window.innerHeight);
  });

  /**
   * See-Through の更新（自由俯瞰では自機を追わないため使わない）
   * @param camera 描画カメラ
   * @param x 注視点 X
   * @param y 注視点 Y
   * @param dt 経過時間 [秒]
   */
  const updateSeeThrough = (camera: THREE.Camera, x: number, y: number, dt: number) => {
    if (rig.isFreeView()) {
      seeThrough.disable();
      return;
    }
    seeThrough.update(camera, worldGroup, { x, y, z: groundAt(x, y) }, dt);
  };

  let shownHud = '';
  let lastTime = performance.now();
  let worldLightTime = 0;
  /**
   * 前のフレームからの経過時間を求め、時刻を進める
   * @returns 経過時間 [ms]
   */
  const advanceClock = (): number => {
    const now = performance.now();
    const dtMs = Math.max(0.5, now - lastTime);
    lastTime = now;
    return dtMs;
  };
  // 画面が隠れている間は、描画を省いて Mob と音だけを進める
  const backgroundFrames = new BackgroundFrames(() => {
    const dt = Math.min(0.1, advanceClock() / 1000);
    worldLightTime += dt;
    mobs?.update(dt, rig.getCenter(), worldLightTime);
  });
  /** フレーム更新（入力反映・カメラ更新・HUD 更新・描画） */
  const animate = () => {
    backgroundFrames.noteFrame();
    const dtMs = advanceClock();
    const dt = Math.min(0.1, dtMs / 1000);
    fpsOverlay?.update(dtMs);
    const moveX = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const moveY = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    rig.update(dt, moveX, moveY);
    daylight?.updateHaze(rig.getHeight());
    worldLightTime += dt;
    // プレビューは昼固定（雲の影は最大の強さ）
    updateWorldLightUniforms(getWorldLightUniforms(), worldLightTime, 1);
    updateGiantVisions(worldLightTime);

    const { x: camX, y: camY } = rig.getCenter();
    const camera = rig.getCamera();
    camera.updateMatrixWorld(true);
    updateSeeThrough(camera, camX, camY, dt);
    if (mobs) {
      mobs.update(dt, { x: camX, y: camY }, worldLightTime);
      seeThrough.attachActors(mobs.group);
    }
    streamer.updatePlayerPosition(camX, camY);
    const cx = Math.floor(camX / CHUNK_METERS);
    const cy = Math.floor(camY / CHUNK_METERS);
    const modeLabel = options.describeCameraMode?.() ?? '';
    const hudHtml =
      `<b>実ゲームプレビュー (?preview=1 / 4レイヤー道路・25m地形統一)</b><br/>` +
      `カメラ: (${Math.round(camX)}m, ${Math.round(camY)}m) | 高度: ${Math.round(rig.getHeight())}m | チャンク: (${cx}, ${cy}) [${streamer.getChunkRingState(cx, cy)}]<br/>` +
      (modeLabel ? `カメラモード: ${modeLabel}<br/>` : '') +
      `キャッシュリージョン: ${streamer.getLoadedRegionKeys().join(', ')}<br/>` +
      `操作: マウスドラッグ / WASD で移動 / ホイールでズーム（自由俯瞰系のみ。標準・航空写真はゲーム本体同様の速度連動ズーム）`;
    // 同じ内容でも書き直すと DOM が作り直されるため、変わったときだけ書く
    if (hudHtml !== shownHud) {
      shownHud = hudHtml;
      hud.innerHTML = hudHtml;
    }

    if (postFx) {
      postFx.update(dt, camera);
      postFx.render(scene, camera);
    } else {
      renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);
  };
  animate();
}
