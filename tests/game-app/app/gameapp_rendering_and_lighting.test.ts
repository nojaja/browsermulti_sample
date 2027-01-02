// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import { createSeeThroughUniforms, type SeeThroughState } from '../../../src/map/shaders/SeeThroughShader';
import { createDayLook } from '../../../src/shared/DayLook';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

interface RenderingLightingAccess {
  world: ReturnType<typeof createMinimalTestWorld> | null;
  scene: THREE.Scene | null;
  hemiLight: THREE.HemisphereLight | null;
  sunLight: THREE.DirectionalLight | null;
  renderer: { render: (s: THREE.Scene, c: THREE.Camera) => void } | null;
  postFx: {
    render: (s: THREE.Scene, c: THREE.Camera) => void;
    triggerShock: (x: number, y: number, z: number, strength: number) => void;
    setDayBlend: (b: number) => void;
    setNightTone: (e: number, g: number) => void;
  } | null;
  cameraCtrl: {
    camera: THREE.PerspectiveCamera;
    getCenterX: () => number;
    getCenterY: () => number;
    getHeight: () => number;
    isSpawnZooming?: () => boolean;
  } | null;
  spriteRenderer: { setTimeOfDay: (t: string) => void } | null;
  chunkRenderer: { setTimeOfDay: (t: string) => void } | null;
  vehicleLightPools: { update: (...args: unknown[]) => void } | null;
  signalLights: { setGlowStrength: (s: number) => void } | null;
  searchlight: { update: (...args: unknown[]) => void; group: { visible: boolean } } | null;
  crowRenderer: { group: THREE.Object3D; dispose: () => void } | null;
  pigeonRenderer: { group: THREE.Object3D; dispose: () => void } | null;
  v3WorldGroup: THREE.Group | null;
  v3SeeThrough: ReturnType<typeof createSeeThroughUniforms> | null;
  v3OcclusionTimer: number;
  v3Occluded: boolean;
  dayClockHours: number | null;
  dayLook: ReturnType<typeof createDayLook>;
  dominantTod: string;
  nightStrength: number;
  graphicsFeatures: { crows: boolean; pigeons: boolean; windowGlow: boolean; heightHaze: boolean };
  renderScene: () => void;
  triggerPostFxShock: (
    x: number,
    y: number,
    z: number,
    cls: 'EXPLODE_NORMAL' | 'EXPLODE_LARGE',
    lx: number,
    ly: number,
  ) => void;
  applyNightTuning: (t: {
    windowSpill: number;
    shopFront: number;
    ambient: number;
    exposure: number;
    fog: number;
  }) => void;
  updateDayCycle: (dt: number) => void;
  applyDayBlend: (force: boolean) => void;
  mountCrows: (worldGroup: THREE.Group, seed: number) => void;
  updateNightLights: (local: unknown) => void;
  updateHeightHaze: () => void;
  updateV3SeeThrough: (head: THREE.Vector3, screen: Omit<SeeThroughState, 'occluded'>, rawDt: number) => void;
}

/**
 * テスト用 GameApp インスタンスを生成する。
 * @returns テストアクセス用 GameApp
 */
function createApp(): RenderingLightingAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<RenderingLightingAccess>(app);
}

const createdApps: GameApp[] = [];

describe('GameApp の描画・昼夜サイクル・ライティング・透視制御', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    for (const app of createdApps.splice(0)) {
      app.dispose();
    }
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('renderScene は postFx の有無で描画経路を切り替え、triggerPostFxShock は強度を伝える', () => {
    const app = createApp();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const renderMock = vi.fn();
    const postRenderMock = vi.fn();
    const shockMock = vi.fn();

    app.scene = scene;
    app.cameraCtrl = { camera, getCenterX: vi.fn(() => 0), getCenterY: vi.fn(() => 0), getHeight: vi.fn(() => 40) };
    app.renderer = { render: renderMock };

    app.renderScene();
    expect(renderMock).toHaveBeenCalledWith(scene, camera);

    app.postFx = {
      render: postRenderMock,
      triggerShock: shockMock,
      setDayBlend: vi.fn(),
      setNightTone: vi.fn(),
    };
    app.renderScene();
    expect(postRenderMock).toHaveBeenCalledWith(scene, camera);

    app.triggerPostFxShock(10, 0, 0, 'EXPLODE_LARGE', 0, 0);
    expect(shockMock).toHaveBeenCalledTimes(1);
  });

  it('applyNightTuning / updateDayCycle / applyDayBlend / updateHeightHaze が時間帯と見た目を更新する', () => {
    const app = createApp();
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x000000, 10, 100);
    app.scene = scene;
    app.hemiLight = new THREE.HemisphereLight();
    app.sunLight = new THREE.DirectionalLight();
    app.cameraCtrl = {
      camera: new THREE.PerspectiveCamera(),
      getCenterX: vi.fn(() => 0),
      getCenterY: vi.fn(() => 0),
      getHeight: vi.fn(() => 50),
    };
    const setDayBlend = vi.fn();
    const setNightTone = vi.fn();
    app.postFx = { render: vi.fn(), triggerShock: vi.fn(), setDayBlend, setNightTone };
    const spriteTod = vi.fn();
    const chunkTod = vi.fn();
    app.spriteRenderer = { setTimeOfDay: spriteTod };
    app.chunkRenderer = { setTimeOfDay: chunkTod };

    // dayClockHours === null のときは updateDayCycle は何もしない
    app.dayClockHours = null;
    app.updateDayCycle(10);
    expect(setDayBlend).not.toHaveBeenCalled();

    // 時刻を設定して applyNightTuning と updateDayCycle を実行
    app.dayClockHours = 22;
    app.applyNightTuning({ windowSpill: 1.2, shopFront: 1.3, ambient: 1.4, exposure: 1.1, fog: 1.0 });
    expect(app.dayLook.tuning.ambient).toBeCloseTo(1.4);
    expect(setDayBlend).toHaveBeenCalled();
    expect(setNightTone).toHaveBeenCalled();
    expect(spriteTod).toHaveBeenCalled();
    expect(chunkTod).toHaveBeenCalled();

    const prevHours = app.dayClockHours;
    app.updateDayCycle(1.0);
    expect(app.dayClockHours).not.toBe(prevHours);
  });

  it('mountCrows は候補がある場合のみカラス・ハトを配置し、既存インスタンスを破棄する', () => {
    const app = createApp();
    app.scene = new THREE.Scene();
    const worldGroup = new THREE.Group();

    // 候補なしなら何もしない
    app.mountCrows(worldGroup, 1);
    expect(app.crowRenderer).toBeNull();

    // 候補ありなら生成・再生成時に古い方を dispose
    worldGroup.userData.crowRoostCandidates = [{ x: 10, y: 20, z: 5, radius: 3 }];
    app.graphicsFeatures.crows = true;
    app.graphicsFeatures.pigeons = true;
    app.mountCrows(worldGroup, 1);
    const firstCrow = app.crowRenderer!;
    const firstPigeon = app.pigeonRenderer!;
    expect(firstCrow).not.toBeNull();
    expect(firstPigeon).not.toBeNull();

    const crowDispose = vi.spyOn(firstCrow, 'dispose');
    const pigeonDispose = vi.spyOn(firstPigeon, 'dispose');
    app.mountCrows(worldGroup, 2);
    expect(crowDispose).toHaveBeenCalledTimes(1);
    expect(pigeonDispose).toHaveBeenCalledTimes(1);
  });

  it('updateNightLights と updateV3SeeThrough がライト・サーチライト・遮蔽タイマーを更新する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p1 = world.addPlayer('p1', 'Player1', false);
    app.world = world;
    app.cameraCtrl = {
      camera: new THREE.PerspectiveCamera(),
      getCenterX: vi.fn(() => 5),
      getCenterY: vi.fn(() => 6),
      getHeight: vi.fn(() => 30),
      isSpawnZooming: vi.fn(() => false),
    };

    const poolUpdate = vi.fn();
    const sigGlow = vi.fn();
    const searchUpdate = vi.fn();
    app.vehicleLightPools = { update: poolUpdate };
    app.signalLights = { setGlowStrength: sigGlow };
    app.searchlight = { update: searchUpdate, group: { visible: true } };
    app.nightStrength = 0.8;

    app.updateNightLights(p1);
    expect(poolUpdate).toHaveBeenCalledTimes(1);
    expect(sigGlow).toHaveBeenCalledWith(0.8);
    expect(searchUpdate).toHaveBeenCalledTimes(1);

    app.updateNightLights(undefined);
    expect(app.searchlight.group.visible).toBe(false);

    // updateV3SeeThrough
    app.v3WorldGroup = new THREE.Group();
    app.v3SeeThrough = createSeeThroughUniforms();
    app.v3OcclusionTimer = 0.01;
    const head = new THREE.Vector3(0, 1, 0);
    app.updateV3SeeThrough(head, { head, radiusMeters: 14, nearCutMeters: 0 }, 0.05);
    expect(app.v3OcclusionTimer).toBeGreaterThan(0.01);
  });
});
