// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  DESTINATION_MARKER_COLORS,
  PLAYER_COLORS,
  CLOUD_SHADOW_DEPTH,
  cloudOffsetAt,
  getNightGlowMaterial,
  getWorldLightUniforms,
  getTimeOfDayPalette,
  MISSION_MARKER_SIZE_METERS,
  type MarkerStub,
  type FrameAccess,
  createApp,
  installRenderStubs,
} from '../../helpers/app/frameFixture';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';
describe('GameApp の目的地マーカー同期', () => {
  /**
   * 目的地マーカーの代役を作る。
   * @returns 代役
   */
  function markerStub(): MarkerStub {
    return {
      show: vi.fn(),
      setTransform: vi.fn(),
      setKind: vi.fn(),
      setLabel: vi.fn(),
      hide: vi.fn(),
      update: vi.fn(),
    };
  }

  /**
   * 目的地マーカーの代役を入れる。
   * @param app 対象アプリ
   * @returns 売却・降車のマーカーと乗車のマーカーの代役
   */
  function installMarkers(app: FrameAccess) {
    const markers = { main: markerStub(), pickup: markerStub() };
    app.destinationMarkers = markers;
    return markers;
  }
  const mission = { id: 'm1', destX: 1, destY: 2, destZ: 3, destYaw: 0.5, hasDestination: true };

  it('新しい目的地で表示し、同じ目的地では位置だけ更新し、毎回アニメーションを進める', () => {
    const app = createApp();
    const { main, pickup } = installMarkers(app);
    app.syncDestinationMarkerVfx(mission, 'p1', 0.1);
    expect(main.show).toHaveBeenCalledWith(1, 2, 3, 0.5, MISSION_MARKER_SIZE_METERS);
    expect(app.shownMarkerKeys).toEqual({ main: 'm1:1:2', pickup: null });
    app.syncDestinationMarkerVfx({ ...mission, destYaw: 0.6 }, 'p1', 0.2);
    expect(main.show).toHaveBeenCalledTimes(1);
    expect(main.setTransform).toHaveBeenCalledWith(1, 2, 3, 0.6);
    expect(main.update.mock.calls).toEqual([[0.1], [0.2]]);
    expect(pickup.show).not.toHaveBeenCalled();
    app.syncDestinationMarkerVfx({ ...mission, destX: 9, marker: { x: 4, y: 5, yaw: 0.7, size: 13 } }, 'p1', 0);
    expect(main.show).toHaveBeenLastCalledWith(4, 5, 3, 0.7, 13);
    app.shownMarkerKeys.main = null;
    app.syncDestinationMarkerVfx(null, 'p1', 0.3);
    expect(main.hide).not.toHaveBeenCalled();
    expect(main.update).toHaveBeenLastCalledWith(0.3);
  });

  it('同じミッションのまま乗車地点から降車地点へ変わったら、乗車マーカーを消して降車マーカーを出す', () => {
    const app = createApp();
    const { main, pickup } = installMarkers(app);
    app.syncDestinationMarkerVfx({ ...mission, mode: 'taxi', phase: 'pickup' }, 'p1', 0.1);
    expect(pickup.setKind).toHaveBeenCalledWith('pickup');
    expect(main.show).not.toHaveBeenCalled();
    app.syncDestinationMarkerVfx({ ...mission, mode: 'taxi', phase: 'driving', destX: 8 }, 'p1', 0.1);
    expect(pickup.hide).toHaveBeenCalledWith('cancelled');
    expect(main.setKind).toHaveBeenCalledWith('dropoff');
    expect(main.show).toHaveBeenCalledTimes(1);
  });

  it('乗客のいるバスは、降車マーカーと人数つきの乗車マーカーを同時に出す（§4.7）', () => {
    const app = createApp();
    const { main, pickup } = installMarkers(app);
    const stop = { x: 40, y: 2, z: 0, marker: { x: 40, y: 0, yaw: 0, size: 13 } };
    const bus = { ...mission, mode: 'bus', phase: 'driving', passengerCapacity: 12, pickupStop: stop };
    app.syncDestinationMarkerVfx({ ...bus, onboardPassengerCount: 3 }, 'p1', 0.1);
    app.syncDestinationMarkerVfx({ ...bus, onboardPassengerCount: 4 }, 'p1', 0.1);
    expect(main.setLabel).toHaveBeenLastCalledWith(null);
    expect(main.show).toHaveBeenCalledTimes(1);
    expect(pickup.show.mock.calls).toEqual([[40, 0, 0, 0, 13]]);
    expect(pickup.setLabel.mock.calls).toEqual([['3/12'], ['4/12']]);
  });

  it.each([
    ['本人のミッション完了', [{ ownerId: 'p1', missionId: 'm1', type: 'completed' }], 'reached'],
    [
      '他の完了も混ざっている',
      [
        { ownerId: 'p2', missionId: 'm9', type: 'completed' },
        { ownerId: 'p1', missionId: 'm1', type: 'completed' },
      ],
      'reached',
    ],
    ['別人の完了', [{ ownerId: 'p2', missionId: 'm1', type: 'completed' }], 'cancelled'],
    ['別ミッションの完了', [{ ownerId: 'p1', missionId: 'm2', type: 'completed' }], 'cancelled'],
    ['失敗', [{ ownerId: 'p1', missionId: 'm1', type: 'failed' }], 'cancelled'],
    ['イベントなし', [], 'cancelled'],
  ])('ミッションが消えたら %s なら %s で隠す', (_label, events, expected) => {
    const app = createApp();
    const { main } = installMarkers(app);
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    world.vehicleMissions.recentEvents.push(
      ...(events as Array<{ ownerId: string; missionId: string; type: 'completed' }>).map((e) => ({
        ...e,
        vehicleId: 'v',
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
      })),
    );
    app.shownMarkerKeys.main = 'm1:1:2';
    app.syncDestinationMarkerVfx(null, 'p1', 0.1);
    expect(main.hide).toHaveBeenCalledWith(expected);
    expect(app.shownMarkerKeys.main).toBeNull();
  });

  it('自機・観戦対象のミッションだけを表示し、プレイヤー情報のバッファを埋める', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const me = world.addPlayer('p1', 'P', false);
    const other = world.addPlayer('b1', 'B', true);
    app.world = world;
    installRenderStubs(app);
    app.worldHudRenderer = { sync: vi.fn() };
    const own = { id: 'mine' };
    const getMission = vi.spyOn(world.vehicleMissions, 'getMission').mockReturnValue(own as never);
    const sync = vi.spyOn(app, 'syncDestinationMarkerVfx').mockImplementation(() => undefined);
    const fill = vi.spyOn(app.hudUpdater, 'fillHudPlayerBuffers');
    app.syncLocalWorldHud(me, 0.1);
    expect(getMission).toHaveBeenCalledWith('p1');
    expect(sync).toHaveBeenLastCalledWith(own, 'p1', 0.1);
    expect(fill).toHaveBeenCalledWith(world);
    app.syncLocalWorldHud(other, 0.1);
    expect(sync).toHaveBeenLastCalledWith(null, 'b1', 0.1);
    app.isSpectator = true;
    app.syncLocalWorldHud(other, 0.1);
    expect(getMission).toHaveBeenLastCalledWith('b1');
    expect(sync).toHaveBeenLastCalledWith(own, 'b1', 0.1);
  });
});

describe('GameApp のミニマップ', () => {
  it('試合の HUD と一緒に置き、自機・他プレイヤー・自分のミッションの場所を渡し、試合を終えると片付ける', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const me = world.addPlayer('p1', 'P', false);
    const other = world.addPlayer('b1', 'B', true, 1);
    Object.assign(me, { x: 50, y: 60, angle: 0.5 });
    Object.assign(other, { x: 80, y: 100 });
    app.world = world;
    installRenderStubs(app);
    app.mountHud();
    expect(document.querySelectorAll('.hud-layer > .hud-minimap')).toHaveLength(1);

    app.worldHudRenderer = { sync: vi.fn() };
    const update = vi.spyOn(app.minimap!, 'update').mockImplementation(() => undefined);
    const mission = { id: 'm1', mode: 'taxi', phase: 'pickup', destX: 1, destY: 2, destZ: 3, destYaw: 0 };
    const getMission = vi
      .spyOn(world.vehicleMissions, 'getMission')
      .mockReturnValue({ ...mission, hasDestination: true } as never);
    app.syncLocalWorldHud(me, 0.1);
    expect(update).toHaveBeenLastCalledWith(
      { x: 50, y: 60, angle: 0.5, colorHex: PLAYER_COLORS[me.colorIndex] },
      [expect.objectContaining({ id: 'b1', distanceMeters: 50, colorHex: PLAYER_COLORS[other.colorIndex] })],
      [{ x: 1, y: 2, colorHex: DESTINATION_MARKER_COLORS.pickup.primary }],
    );
    getMission.mockReturnValue(null);
    app.syncLocalWorldHud(me, 0.1);
    expect(update.mock.lastCall![2]).toEqual([]);

    app.stopGameLoop();
    expect(app.minimap).toBeNull();
    expect(document.querySelector('.hud-minimap')).toBeNull();
  });
});

describe('GameApp.updateWorldHudAndRender', () => {
  /**
   * 毎フレーム更新される部品の代役を入れる。
   * @param app 対象アプリ
   * @returns 代役
   */
  function installFrameParts(app: FrameAccess) {
    const parts = {
      postFx: {
        update: vi.fn(),
        render: vi.fn(),
        setDayBlend: vi.fn(),
        setNightTone: vi.fn(),
        setZoomBlur: vi.fn(),
        dispose: vi.fn(),
      },
      crow: { update: vi.fn(), dispose: vi.fn() },
      pigeon: { update: vi.fn(), dispose: vi.fn() },
      signal: { update: vi.fn(), setGlowStrength: vi.fn() },
      knockables: { props: [{ id: 'k' }], step: vi.fn() },
      knockableRenderer: { update: vi.fn(), dispose: vi.fn() },
    };
    app.postFx = parts.postFx;
    app.crowRenderer = parts.crow;
    app.pigeonRenderer = parts.pigeon;
    app.signalLights = parts.signal;
    app.knockables = parts.knockables;
    app.knockableRenderer = parts.knockableRenderer;
    return parts;
  }

  it('HUD・時計・空気遠近・光・鳥・信号・配置物を経過時間だけ進めて描く', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    world.elapsedSec = 12;
    const { sprite } = installRenderStubs(app);
    const parts = installFrameParts(app);
    app.worldLightTime = 1;
    app.dayClockHours = 9;
    const score = vi.spyOn(app.scoreHud, 'update');
    const timer = vi.spyOn(app.timerHud, 'update');
    const notice = vi.spyOn(app.noticeStack, 'update');
    const floating = vi.spyOn(app.floatingPool, 'update');
    const haze = vi.spyOn(app, 'updateHeightHaze');
    const clearTick = vi.spyOn(world, 'clearTickEvents');

    app.updateWorldHudAndRender(p, 0.05);

    expect(score).toHaveBeenCalledWith(0.05);
    expect(timer).toHaveBeenCalledWith(world.rules.getRemainingSec(), 0.05);
    expect(notice).toHaveBeenCalledWith(0.05);
    expect(floating).toHaveBeenCalledWith(0.05);
    expect(haze).toHaveBeenCalled();
    expect(app.worldLightTime).toBeCloseTo(1.05);
    expect(parts.postFx.update).toHaveBeenCalledWith(0.05, app.cameraCtrl!.camera);
    expect(parts.postFx.render).toHaveBeenCalled();
    expect(parts.postFx.update).toHaveBeenCalledBefore(parts.postFx.render);
    expect(parts.postFx.setZoomBlur).toHaveBeenCalledWith(0);
    expect(parts.crow.update).toHaveBeenCalledWith(0.05, expect.anything(), expect.any(Boolean));
    expect(parts.pigeon.update).toHaveBeenCalledWith(0.05, expect.anything(), expect.any(Boolean));
    expect(parts.signal.update).toHaveBeenCalledWith(12);
    expect(parts.knockables.step).toHaveBeenCalled();
    expect(parts.knockableRenderer.update).toHaveBeenCalledWith(parts.knockables.props);
    expect(sprite.sync).toHaveBeenCalledWith(world, 0.05, 'p1');
    // ホストはティックのイベントを消さない（ステップ側で消す）
    expect(clearTick).not.toHaveBeenCalled();
  });

  it.each([
    [9, true, false],
    [15, false, true],
    [22, false, false],
  ])('%s 時のカラスの出番は %s、ハトの出番は %s', (hours, crow, pigeon) => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    const parts = installFrameParts(app);
    app.dayClockHours = hours;
    app.updateWorldHudAndRender(undefined, 0.05);
    expect(parts.crow.update.mock.calls[0]![2]).toBe(crow);
    expect(parts.pigeon.update.mock.calls[0]![2]).toBe(pigeon);
  });

  it('毎フレーム時計を進め、空・灯り・雲の影をその時刻の見た目にする', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    const light = getWorldLightUniforms();
    for (const [hours, tod, cloudDepth] of [
      [12, 'noon', CLOUD_SHADOW_DEPTH],
      [22, 'night', 0],
    ] as const) {
      app.dayClockHours = hours;
      app.worldLightTime = 100;
      app.updateWorldHudAndRender(undefined, 0.05);
      expect(app.dayClockHours).toBeGreaterThan(hours);
      expect((app.scene!.background as THREE.Color).getHex()).toBe(getTimeOfDayPalette(tod).skyHex);
      expect(getNightGlowMaterial().visible).toBe(tod === 'night');
      expect(light.uCloudDepth.value).toBeCloseTo(cloudDepth, 9);
      expect(light.uCloudOffset.value.x).toBeCloseTo(cloudOffsetAt(100.05, 'x'), 9);
    }
  });

  it('時計が無くても毎フレーム空気遠近を更新する', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    app.dayClockHours = null;
    const haze = vi.spyOn(app, 'updateHeightHaze');
    app.updateWorldHudAndRender(undefined, 0.01);
    expect(haze).toHaveBeenCalledTimes(1);
  });

  it('観戦中は観戦対象（未決定なら自機 ID）を中心にスプライトを同期する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    app.localPlayerId = 'me';
    const { sprite } = installRenderStubs(app);
    app.isSpectator = true;
    app.spectateTargetId = 'b3';
    app.updateWorldHudAndRender(undefined, 0.01);
    expect(sprite.sync).toHaveBeenLastCalledWith(world, 0.01, 'b3');
    app.spectateTargetId = null;
    app.updateWorldHudAndRender(undefined, 0.01);
    expect(sprite.sync).toHaveBeenLastCalledWith(world, 0.01, 'me');
    app.isSpectator = false;
    app.spectateTargetId = 'b3';
    app.updateWorldHudAndRender(undefined, 0.01);
    expect(sprite.sync).toHaveBeenLastCalledWith(world, 0.01, 'me');
  });
});

describe('GameApp の灯り・空気遠近', () => {
  it('路面照射は夜の強さ（日中も最低 0.4）で、フリーカメラ中はその注視点を中心に置く', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    installRenderStubs(app);
    const pools = { update: vi.fn(), dispose: vi.fn() };
    app.vehicleLightPools = pools;
    app.nightStrength = 0.9;
    app.dayClockHours = 20.5;
    world.elapsedSec = 7;
    app.updateNightLights(undefined);
    expect(pools.update.mock.calls[0]![1]).toBe(0.9);
    // 点灯状態（ロービーム・パッシング）は時刻と経過時間で決まる
    expect(pools.update.mock.calls[0]!.slice(4, 6)).toEqual([20.5, 7]);
    expect(pools.update.mock.calls[0]![2]).toBe(app.cameraCtrl!.getCenterX());
    app.nightStrength = 0;
    app.updateNightLights(undefined);
    expect(pools.update.mock.calls[1]![1]).toBe(0.4);
    app.freeCamera.toggle(70, 80);
    const c = app.freeCamera.getCenter();
    app.updateNightLights(undefined);
    expect(pools.update.mock.calls[2]![2]).toBe(c.x);
    expect(pools.update.mock.calls[2]![3]).toBe(c.y);
  });

  it('霧の範囲をカメラの高度に比例させる', () => {
    const app = createApp();
    installRenderStubs(app);
    const fog = new THREE.Fog(0xffffff, 1, 2);
    app.scene!.fog = fog;
    vi.spyOn(app.cameraCtrl!, 'getHeight').mockReturnValue(50);
    app.updateHeightHaze();
    const noon = getTimeOfDayPalette('noon');
    expect(fog.near).toBeCloseTo(50 * noon.hazeNearRatio, 9);
    expect(fog.far).toBeCloseTo(50 * noon.hazeFarRatio, 9);
  });

  it('フリーカメラ中はフリーカメラの高度でかすませる', () => {
    const app = createApp();
    installRenderStubs(app);
    app.scene!.fog = new THREE.Fog(0xffffff, 1, 2);
    app.freeCamera.toggle(0, 0);
    const fcHeight = vi.spyOn(app.freeCamera, 'getHeight');
    const camHeight = vi.spyOn(app.cameraCtrl!, 'getHeight');
    app.updateHeightHaze();
    expect(fcHeight).toHaveBeenCalled();
    expect(camHeight).not.toHaveBeenCalled();
  });
});

describe('GameApp の試合終了・ループ停止・破棄', () => {
  it('ゲストは試合終了を自分から配らずリザルトへ移る', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    app.isGuest = true;
    vi.spyOn(world.rules, 'isFinished').mockReturnValue(true);
    const send = vi.spyOn(app.netBridge, 'sendToOpenGuests').mockImplementation(() => undefined);
    const result = vi.spyOn(app, 'showResultScreen').mockImplementation(() => undefined);
    app.handleMatchEndIfFinished();
    expect(send).not.toHaveBeenCalled();
    expect(app.matchEndedSent).toBe(false);
    expect(result).toHaveBeenCalledTimes(1);
  });

  it('stopGameLoop はフリーカメラ・音・HUD・タッチ操作を片付ける', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.mountHud();
    const hud = app.hudLayer!;
    const root = app.touchOverlay.root;
    expect(root.isConnected).toBe(true);
    app.freeCamera.toggle(0, 0);
    const stopLoops = vi.spyOn(app.audio, 'stopAllGameLoops');
    const touchReset = vi.spyOn(app.touchOverlay, 'reset');
    const fs = vi.spyOn(app, 'updateFullscreenButtons');
    app.stopGameLoop();
    expect(app.freeCamera.isActive()).toBe(false);
    expect(stopLoops).toHaveBeenCalledTimes(1);
    expect(hud.isConnected).toBe(false);
    expect(app.hudLayer).toBeNull();
    expect(touchReset).toHaveBeenCalled();
    expect(root.isConnected).toBe(false);
    expect(fs).toHaveBeenCalled();
  });

  it('レンダラーが無い、または破棄できないものなら描画資源を捨てない', () => {
    const app = createApp();
    const sprite = { dispose: vi.fn() };
    app.spriteRenderer = sprite;
    app.renderer = null;
    app.stopGameLoop();
    expect(app.spriteRenderer).toBe(sprite);
    app.renderer = {};
    app.stopGameLoop();
    app.dispose();
    expect(app.spriteRenderer).toBe(sprite);
    expect(sprite.dispose).not.toHaveBeenCalled();
  });

  it('dispose はレンダラーがあれば描画資源を捨て、Bot 目標表示も片付ける', () => {
    const app = createApp();
    const renderer = { dispose: vi.fn() };
    app.renderer = renderer;
    const botOverlay = { dispose: vi.fn() };
    app.botGoalOverlay = botOverlay;
    const disposeScene = vi.spyOn(app, 'disposeThreeScene');
    app.dispose();
    expect(disposeScene).toHaveBeenCalledTimes(1);
    expect(renderer.dispose).toHaveBeenCalledTimes(1);
    expect(botOverlay.dispose).toHaveBeenCalledTimes(1);
    expect(app.botGoalOverlay).toBeNull();
  });
});

it('チャンクの解放を繰り返してもストリーマーを二重に破棄しない', () => {
  const app = createApp();
  const { chunks } = app;
  const dispose = vi.fn();
  app.v4ChunkStreamer = { dispose, update: vi.fn() };
  chunks.dispose();
  chunks.dispose();
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(app.v4ChunkStreamer).toBeNull();
});
