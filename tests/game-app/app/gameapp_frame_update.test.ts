// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { st, TileType, type FrameAccess, createApp, installRenderStubs, input } from '../../helpers/app/frameFixture';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';
describe('GameApp.startGameLoop', () => {
  /**
   * ループを 1 フレームずつ手で回せるようにする。
   * @param app 対象アプリ
   * @returns フレームを進める関数
   */
  function manualRaf(app: FrameAccess) {
    let cb: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((c) => {
      cb = c;
      return 7;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    vi.spyOn(performance, 'now').mockReturnValue(0);
    const step = vi.spyOn(app, 'stepSimulationTick').mockImplementation(() => input());
    vi.spyOn(app, 'updateLocalPlayerPresentation').mockImplementation(() => undefined);
    vi.spyOn(app, 'updateWorldHudAndRender').mockImplementation(() => undefined);
    vi.spyOn(app, 'handleMatchEndIfFinished').mockImplementation(() => undefined);
    return {
      step,
      /**
       * 指定時刻のフレームを実行する
       * @param now 時刻 [ms]
       */
      frame: (now: number) => {
        cb!(now);
      },
    };
  }

  it('前の FPS 表示を片付け、拍手はまだ鳴らさず、隠れた FPS 表示を右上に置いて F3 で切り替える', () => {
    const app = createApp();
    const cleanup = vi.spyOn(app, 'cleanupFpsOverlay');
    const reset = vi.spyOn(app.audioDirector, 'reset');
    const applause = vi.spyOn(app.audio, 'playMatchStartApplause');
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(5);

    app.startGameLoop();

    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
    expect(applause).not.toHaveBeenCalled();
    const fps = document.querySelector<HTMLElement>('[data-fps-overlay]')!;
    expect(fps.style.display).toBe('none');
    expect(fps.style.top).toBe('8px');
    expect(fps.style.right).toBe('8px');
    const other = new KeyboardEvent('keydown', { key: 'F2', cancelable: true });
    window.dispatchEvent(other);
    expect(fps.style.display).toBe('none');
    expect(other.defaultPrevented).toBe(false);
    const f3 = new KeyboardEvent('keydown', { key: 'F3', cancelable: true });
    window.dispatchEvent(f3);
    expect(f3.defaultPrevented).toBe(true);
    expect(fps.style.display).toBe('block');
  });

  it('試合開始の拍手は、開始時の寄りが終わったフレームで 1 回だけ鳴らす', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    const loop = manualRaf(app);
    const applause = vi.spyOn(app.audio, 'playMatchStartApplause');
    const zooming = vi.spyOn(app.cameraCtrl!, 'isSpawnZooming').mockReturnValue(true);
    app.startGameLoop();
    const start = performance.now();
    loop.frame(start + 20);
    loop.frame(start + 40);
    expect(applause).not.toHaveBeenCalled();
    zooming.mockReturnValue(false);
    loop.frame(start + 60);
    zooming.mockReturnValue(true);
    loop.frame(start + 80);
    zooming.mockReturnValue(false);
    loop.frame(start + 100);
    expect(applause).toHaveBeenCalledTimes(1);
  });

  it('ちょうど 1 ティック分の経過で 1 回、ティック番号を 1 から数えて進め、リプレイも同じだけ進める', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    installRenderStubs(app);
    const loop = manualRaf(app);
    const advance = vi.spyOn(app, 'advanceReplay').mockReturnValue(false);
    app.startGameLoop();

    loop.frame(1000 / 60);
    expect(loop.step).toHaveBeenCalledTimes(1);
    // 画面が見えている間は、毎フレーム描く
    expect(app.updateWorldHudAndRender).toHaveBeenCalledTimes(1);
    expect(loop.step).toHaveBeenLastCalledWith(1 / 60, 1);
    expect(advance).toHaveBeenCalledWith(expect.closeTo(1 / 60, 6));
    loop.frame(1000 / 60 + 1000 / 30);
    expect(loop.step).toHaveBeenLastCalledWith(1 / 60, 2);
    // ホストはループ側でワールド時刻を進めない（ステップで進む）
    expect(world.elapsedSec).toBe(0);
  });

  it('止めている間はリプレイを進めず、リプレイが試合を終えたらそのフレームの残りを処理しない', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    const loop = manualRaf(app);
    const advance = vi.spyOn(app, 'advanceReplay').mockReturnValue(true);
    app.startGameLoop();
    app.paused = true;
    loop.frame(100);
    expect(advance).not.toHaveBeenCalled();
    app.paused = false;
    loop.frame(200);
    expect(advance).toHaveBeenCalledTimes(1);
    expect(loop.step).not.toHaveBeenCalled();
  });

  it('画面が隠れて更新が止まると、描画を省いて進行と音を進め、ループを止めるとやめる', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world.addPlayer(app.localPlayerId, 'P', false);
    installRenderStubs(app);
    const loop = manualRaf(app);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    vi.stubGlobal('Worker', undefined);
    app.startGameLoop();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.spyOn(performance, 'now').mockReturnValue(500);
    vi.advanceTimersByTime(20);
    expect(loop.step).toHaveBeenCalled();
    expect(app.updateLocalPlayerPresentation).toHaveBeenCalledTimes(1);
    expect(app.updateWorldHudAndRender).not.toHaveBeenCalled();
    loop.step.mockClear();
    app.cleanupFpsOverlay();
    vi.advanceTimersByTime(200);
    expect(loop.step).not.toHaveBeenCalled();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('ゲストは止めていなければワールド時刻を進め、リプレイのポーズ中は進めない', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    app.isGuest = true;
    installRenderStubs(app);
    const loop = manualRaf(app);
    app.startGameLoop();
    loop.frame(20);
    expect(world.elapsedSec).toBeCloseTo(0.02);
    app.isReplay = true;
    app.paused = true;
    loop.frame(40);
    expect(world.elapsedSec).toBeCloseTo(0.02);
  });
});

describe('GameApp.stepSimulationTick', () => {
  it('ポーズしていなければ入力をサンプルしてワールドへ渡す', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'P', false);
    app.world = world;
    const sampled = input(InputAction.FIRE, 1, 0);
    vi.spyOn(app.input, 'sampleState').mockReturnValue(sampled);
    const apply = vi.spyOn(world, 'applyInput');
    vi.spyOn(app.netBridge, 'broadcastHostCombatEvents').mockImplementation(() => undefined);
    vi.spyOn(app.netBridge, 'broadcastPeriodicHostSync').mockImplementation(() => undefined);
    expect(app.stepSimulationTick(1 / 60, 1)).toBe(sampled);
    expect(apply).toHaveBeenCalledWith('p1', sampled);
  });

  it.each([
    ['ホスト', 'processHostAudioEvents'],
    ['ゲスト', 'processHostCombatAudio'],
  ] as const)('%s は爆発の効果音の通知（%s）から画面の衝撃を起こす', (role, method) => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    app.localPlayerId = 'p1';
    installRenderStubs(app);
    const blast = [1, 2, 3, 'EXPLODE_LARGE', 4, 5];
    vi.spyOn(app.audioDirector, method).mockImplementation((...args) => {
      (args[5] as (...a: unknown[]) => void)(...blast);
    });
    const shock = vi.spyOn(app, 'triggerPostFxShock').mockImplementation(() => undefined);
    app.isGuest = role === 'ゲスト';
    if (app.isGuest) app.updateWorldHudAndRender(p, 0.01);
    else app.stepSimulationTick(1 / 60, 1);
    expect(shock.mock.calls).toEqual([blast]);
  });
});

describe('GameApp.updateLocalPlayerPresentation', () => {
  it.each([
    ['徒歩・生存・近くに乗れる車', true, false, true, true],
    ['徒歩・死亡', false, false, true, false],
    ['乗車中', true, true, true, false],
    ['徒歩・生存・近くに車なし', true, false, false, false],
  ])('%s なら乗車ボタンの表示=%s', (_label, alive, inVehicle, near, expected) => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    p.alive = alive as boolean;
    const veh = world.spawnVehicle('taxi', p.x + 2, p.y, 0);
    if (inVehicle) p.vehicleId = veh.id;
    vi.spyOn(world.vehiclePhysics, 'hasEnterableVehicleNear').mockReturnValue(near as boolean);
    const audio = vi.spyOn(app.audioDirector, 'updatePlayerAudio').mockImplementation(() => undefined);
    const near$ = vi.spyOn(app.touchOverlay, 'setNearEnterableVehicle');
    vi.spyOn(app, 'updateCameraAndSeeThrough').mockImplementation(() => undefined);
    const inp = input();
    app.updateLocalPlayerPresentation(p, 0.02, inp);
    expect(near$).toHaveBeenCalledWith(expected);
    expect(audio).toHaveBeenCalledWith(world, p, inVehicle ? veh : null, 0.02, inp);
  });

  it.each([
    ['tank', true],
    ['taxi', false],
  ] as const)('%s に乗ると、砲の操作ボタンの表示=%s をタッチ操作へ渡す', (category, hasCannon) => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    p.vehicleId = world.spawnVehicle(category, p.x + 2, p.y, 0).id;
    vi.spyOn(app.audioDirector, 'updatePlayerAudio').mockImplementation(() => undefined);
    vi.spyOn(app, 'updateCameraAndSeeThrough').mockImplementation(() => undefined);
    const setInVehicle = vi.spyOn(app.touchOverlay, 'setInVehicle');
    app.updateLocalPlayerPresentation(p, 0.02, input());
    expect(setInVehicle).toHaveBeenCalledWith(true, hasCannon);
  });
});

describe('GameApp のカメラ追従と透かし', () => {
  it('パン操作が無ければ移動入力があってもカメラを振らず、カメラの逆行列を更新する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    app.chunkRenderer = { updateSeeThrough: vi.fn() };
    const view = vi.spyOn(app, 'updateViewCamera');
    p.x = 30;
    p.y = 40;
    app.updateCameraAndSeeThrough(p, null, 0.02, input(0, 1, 1));
    expect(view).toHaveBeenCalledWith(p, null, 0.02, 0, 0);
    const cam = app.cameraCtrl!.camera;
    const product = cam.matrixWorld.clone().multiply(cam.matrixWorldInverse);
    expect(product.equals(new THREE.Matrix4())).toBe(false);
    for (let i = 0; i < 16; i++) {
      expect(product.elements[i]).toBeCloseTo(new THREE.Matrix4().elements[i]!, 5);
    }
  });

  it('旧タイル描画では南隣が建物のときだけ遮蔽とし、頭の高さ（z+0.8）で透かす', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    const updateSeeThrough = vi.fn();
    app.chunkRenderer = { updateSeeThrough };
    p.x = 10;
    p.y = 20;
    p.z = 2;
    const tile = vi.spyOn(world, 'getTileAtWorld').mockReturnValue(TileType.BUILDING);
    app.updateCameraAndSeeThrough(p, null, 0.03, null);
    expect(tile).toHaveBeenCalledWith(10, 20 + world.map.tileSize);
    const [state, dt] = updateSeeThrough.mock.calls[0] as [{ occluded: boolean; head: THREE.Vector3 }, number];
    expect(state.occluded).toBe(true);
    expect(state.head.y).toBeCloseTo(2.8);
    expect(dt).toBe(0.03);
    tile.mockReturnValue(TileType.ROAD);
    app.updateCameraAndSeeThrough(p, null, 0.03, null);
    expect((updateSeeThrough.mock.calls[1]![0] as { occluded: boolean }).occluded).toBe(false);
  });

  it('徒歩は地面からの高さを、乗車中は車の高さを使ってカメラを追従させる', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    vi.spyOn(world, 'getGroundElevationAt').mockReturnValue(1);
    const update = vi.spyOn(app.cameraCtrl!, 'update');
    p.z = 4;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(update.mock.calls[0]![9]).toBe(1);
    expect(update.mock.calls[0]![10]).toBe(3);
    p.z = 0;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(update.mock.calls[1]![10]).toBe(0);
    const veh = { vx: 5, vy: 6, z: 7 };
    p.z = 10;
    app.updateViewCamera(p, veh, 0.02, 0, 0);
    expect(update.mock.calls[2]![2]).toBe(5);
    expect(update.mock.calls[2]![3]).toBe(6);
    expect(update.mock.calls[2]![4]).toBe(true);
    expect(update.mock.calls[2]![9]).toBe(7);
    expect(update.mock.calls[2]![10]).toBe(0);
  });

  it('高架の上で降りた徒歩の自機は、真下の地上ではなく床版を基準に映す', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    vi.spyOn(world, 'getGroundElevationAt').mockImplementation((_x, _y, z = 0) => (z > 18 ? 20 : 0));
    const update = vi.spyOn(app.cameraCtrl!, 'update');
    p.z = 20;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(update.mock.calls[0]!.slice(9)).toEqual([20, 0]);
    p.z = 21;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(update.mock.calls[1]!.slice(9)).toEqual([20, 1]);
  });

  it('自分が復活した瞬間だけ、復活地点へ移して広域表示から寄る', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    const other = world.addPlayer('p2', 'Q', false);
    app.world = world;
    installRenderStubs(app);
    const zoom = vi.spyOn(app.cameraCtrl!, 'startSpawnZoom');
    const snap = vi.spyOn(app.cameraCtrl!, 'snapTo');
    app.updateViewCamera(p, null, 0.02, 0, 0);
    p.alive = false;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(zoom).not.toHaveBeenCalled();
    Object.assign(p, { alive: true, x: 30, y: 40 });
    app.updateViewCamera(p, null, 0.02, 0, 0);
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(zoom).toHaveBeenCalledTimes(1);
    expect(snap.mock.calls).toEqual([[30, 40]]);
    // 1 チャンク = 200m 四方のマップの中心
    expect(zoom).toHaveBeenCalledWith({ x: 100, y: 100, z: expect.any(Number) });
    other.alive = false;
    app.updateViewCamera(other, null, 0.02, 0, 0);
    other.alive = true;
    app.updateViewCamera(other, null, 0.02, 0, 0);
    expect(zoom).toHaveBeenCalledTimes(1);
  });

  it('フリーカメラ中は追従せず、フリーカメラを進めてゲームのカメラへ写す', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    app.freeCamera.toggle(0, 0);
    const follow = vi.spyOn(app.cameraCtrl!, 'update');
    const fcUpdate = vi.spyOn(app.freeCamera, 'update');
    const apply = vi.spyOn(app.freeCamera, 'applyTo');
    app.updateViewCamera(p, null, 0.04, 0, 0);
    expect(follow).not.toHaveBeenCalled();
    expect(fcUpdate).toHaveBeenCalledWith(0.04);
    expect(apply).toHaveBeenCalledWith(app.cameraCtrl!.camera);
  });

  it('v3 の遮蔽判定は 0.1 秒ごとに間引き、カリング中心はフリーカメラ中ならフリーカメラの注視点にする', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    app.v3WorldGroup = new THREE.Group();
    app.v3SeeThrough = {};
    const head = new THREE.Vector3(3, 1, 4);
    const screen = { radiusMeters: 30, nearCutMeters: 1 };
    app.updateV3SeeThrough(head, screen, 0.05);
    expect(st.detectCameraOcclusion).toHaveBeenCalledTimes(1);
    expect(app.v3OcclusionTimer).toBeCloseTo(0.1);
    expect(st.updateSeeThroughUniforms).toHaveBeenLastCalledWith(
      app.v3SeeThrough,
      { ...screen, occluded: true, ceilings: expect.objectContaining({ covered: expect.any(Array) }) },
      0.05,
    );
    expect(st.updateV3SceneCulling).toHaveBeenLastCalledWith(app.v3WorldGroup, 3, 4, app.world.elapsedSec);
    app.updateV3SeeThrough(head, screen, 0.05);
    expect(st.detectCameraOcclusion).toHaveBeenCalledTimes(1);
    expect(app.v3OcclusionTimer).toBeCloseTo(0.05);
    app.v3OcclusionTimer = 0.05;
    app.updateV3SeeThrough(head, screen, 0.05);
    expect(st.detectCameraOcclusion).toHaveBeenCalledTimes(2);

    app.freeCamera.toggle(50, 60);
    const center = app.freeCamera.getCenter();
    const streamer = { dispose: vi.fn(), update: vi.fn() };
    app.v4ChunkStreamer = streamer;
    app.updateV3SeeThrough(head, screen, 0.01);
    expect(streamer.update).toHaveBeenCalledWith(center, app.world.elapsedSec, { cullCenter: center, extraArea: null });
    expect(st.updateV3SceneCulling).toHaveBeenCalledTimes(3);
  });

  it('寄っている間は画面の中央を描き、マップの中心と自分の周りを読み込んだままにする', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
    app.world = world;
    installRenderStubs(app);
    app.v3WorldGroup = new THREE.Group();
    app.v3SeeThrough = {};
    const streamer = { dispose: vi.fn(), update: vi.fn() };
    app.v4ChunkStreamer = streamer;
    const screen = { radiusMeters: 30, nearCutMeters: 1 };
    const area = { x: 200, y: 200, radius: 200 };
    const me = { x: 3, y: 4 };
    app.updateV3SeeThrough(new THREE.Vector3(3, 1, 4), screen, 0.01);
    expect(streamer.update).toHaveBeenLastCalledWith(me, world.elapsedSec, { cullCenter: me, extraArea: null });
    app.cameraCtrl!.startSpawnZoom({ x: 200, y: 200, z: 0 });
    app.updateV3SeeThrough(new THREE.Vector3(3, 1, 4), screen, 0.01);
    expect(streamer.update).toHaveBeenLastCalledWith(me, world.elapsedSec, {
      cullCenter: { x: 200, y: 200 },
      extraArea: area,
    });
  });

  it('倒れている間に、復活で映すマップの中心を読み込んでおく', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    app.v3WorldGroup = new THREE.Group();
    app.v3SeeThrough = {};
    const streamer = { dispose: vi.fn(), update: vi.fn() };
    app.v4ChunkStreamer = streamer;
    p.alive = false;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    const screen = { radiusMeters: 30, nearCutMeters: 1 };
    app.updateV3SeeThrough(new THREE.Vector3(3, 1, 4), screen, 0.01);
    expect(streamer.update).toHaveBeenLastCalledWith({ x: 3, y: 4 }, world.elapsedSec, {
      cullCenter: { x: 3, y: 4 },
      extraArea: { x: 200, y: 200, radius: 200 },
    });
  });
});
