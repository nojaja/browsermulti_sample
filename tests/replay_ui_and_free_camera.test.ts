// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../src/app/GameApp';
import type { HostLobbySettings } from '../src/app/StorageService';
import { buildLobbyOverlayHtml, type LobbyScreenContext, readHostLobbySettings } from '../src/app/screens/LobbyScreens';
import { type ResultScreenContext, renderResultScreen } from '../src/app/screens/SettingsAndResultScreens';
import { CameraController, GAME_CAMERA_FAR, GAME_CAMERA_FOV_DEG } from '../src/engine/CameraController';
import { FreeCameraOverride } from '../src/engine/FreeCameraOverride';
import { WorldState } from '../src/game/WorldState';

const SEL_RECORD = '#sel-record';
const BTN_REPLAY_PLAY = '#btn-replay-play';

const INITIAL: HostLobbySettings = {
  mapId: 'shibuya',
  mode: 'points',
  botCount: 2,
  timeLimitSec: 300,
  copsEnabled: true,
  targetValue: 50000,
  maxGuests: 5,
  hostSpectator: false,
  allowMidGameJoin: false,
};

/**
 * ロビー画面 HTML をオーバーレイ要素へ入れる
 * @param isHost ホストロビーか
 * @param hiddenMode 隠しモードか
 * @returns オーバーレイ要素
 */
function mountLobby(isHost: boolean, hiddenMode: boolean): HTMLDivElement {
  const ov = document.createElement('div');
  ov.innerHTML = buildLobbyOverlayHtml(isHost, INITIAL, 'Host', '', hiddenMode);
  document.body.appendChild(ov);
  return ov;
}

describe('隠しモードのロビー表示 (replay_and_free_camera_spec §2.1・§3.1)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('隠しモードのホストロビーだけに「記録」を表示する（既定 OFF）', () => {
    const ov = mountLobby(true, true);
    const sel = ov.querySelector(SEL_RECORD) as HTMLSelectElement;
    expect(sel).not.toBeNull();
    expect(sel.value).toBe('0');
    expect(mountLobby(true, false).querySelector(SEL_RECORD)).toBeNull();
    expect(mountLobby(false, true).querySelector(SEL_RECORD)).toBeNull();
  });

  it('記録の設定はゲストへ送るロビー設定に含めない', () => {
    const ov = mountLobby(true, true);
    (ov.querySelector(SEL_RECORD) as HTMLSelectElement).value = '1';
    const ctx = { setState: vi.fn() } as unknown as LobbyScreenContext;
    const settings = readHostLobbySettings(ov, ctx) as unknown as Record<string, unknown>;
    expect(JSON.stringify(settings)).not.toMatch(/record/i);
  });

  it('隠しモードのマッチ設定（1人 / Bot戦）だけに「リプレイ再生」を表示する', () => {
    expect(mountLobby(false, true).querySelector(BTN_REPLAY_PLAY)).not.toBeNull();
    expect(mountLobby(false, false).querySelector(BTN_REPLAY_PLAY)).toBeNull();
    expect(mountLobby(true, true).querySelector(BTN_REPLAY_PLAY)).toBeNull();
  });
});

describe('リザルト画面のリプレイ (§2.3・§3.2)', () => {
  /**
   * リザルト画面コンテキスト
   * @param patch 上書き
   * @returns コンテキスト
   */
  function makeCtx(patch: Partial<ResultScreenContext>): ResultScreenContext {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    world.addPlayer('p1', 'Host', false);
    return {
      world,
      localPlayerId: 'p1',
      storage: { recordMatchResult: vi.fn() } as never,
      isGuest: false,
      isMultiplayerHost: true,
      hostSessions: [],
      lastMatchConfig: null,
      activeMatchConfig: null,
      lastBotCount: 0,
      lastHostSpectator: false,
      createOverlay: vi.fn((html: string) => {
        const div = document.createElement('div');
        div.innerHTML = html;
        document.body.appendChild(div);
        return div;
      }),
      clearResultAutoTimer: vi.fn(),
      setResultAutoTimerId: vi.fn(),
      returnGuestToLobbyScreen: vi.fn(),
      leaveAndReturnToTitle: vi.fn(),
      showLobbyScreen: vi.fn(),
      startMatchAsHost: vi.fn(),
      showTitleScreen: vi.fn(),
      ...patch,
    };
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('記録があるホストのリザルト画面に「リプレイを保存」を表示し、押すとダウンロードする', () => {
    const download = vi.fn();
    renderResultScreen(makeCtx({ replayDownload: download }));
    const btn = document.querySelector('#btn-replay-download') as HTMLButtonElement;
    expect(btn).not.toBeNull();
    btn.click();
    btn.click();
    expect(download).toHaveBeenCalledTimes(2);
  });

  it('記録が無ければ「リプレイを保存」を表示しない', () => {
    renderResultScreen(makeCtx({}));
    expect(document.querySelector('#btn-replay-download')).toBeNull();
  });

  it('リプレイ再生のリザルトは「タイトルへ戻る」だけで、戦績を記録しない', () => {
    const ctx = makeCtx({ isGuest: true, isMultiplayerHost: false, isReplay: true, localPlayerId: '' });
    renderResultScreen(ctx);
    expect(document.querySelector('#btn-lobby')).toBeNull();
    expect(document.querySelector('#btn-again')).toBeNull();
    (document.querySelector('#btn-quit') as HTMLButtonElement).click();
    expect(ctx.showTitleScreen).toHaveBeenCalled();
    expect(ctx.storage.recordMatchResult).not.toHaveBeenCalled();
  });
});

describe('リザルト画面を離れるとリプレイを破棄する (GameApp, §2.3)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('保持中のリプレイは、それを表示したオーバーレイが消えると破棄される', () => {
    const app = new GameApp(document.getElementById('app') as HTMLElement);
    const internal = app as unknown as {
      pendingReplay: unknown;
      holdReplayOnCurrentOverlay(bytes: Uint8Array, fileName: string): void;
      createOverlay(html: string): HTMLDivElement;
    };
    internal.createOverlay('<p>result</p>');
    internal.holdReplayOnCurrentOverlay(new Uint8Array([1]), 'a.tctreplay');
    expect(internal.pendingReplay).not.toBeNull();
    internal.createOverlay('<p>next</p>');
    expect(internal.pendingReplay).toBeNull();
  });
});

describe('参照モードのフリーカメラ FreeCameraOverride (§4.2)', () => {
  it('ON にするとゲームカメラの注視点から自由俯瞰・従来（FOV 45°・高度 160m）で始まる', () => {
    const free = new FreeCameraOverride();
    expect(free.isActive()).toBe(false);
    expect(free.toggle(100, 200)).toBe(true);
    expect(free.getCenter()).toEqual({ x: 100, y: 200 });
    expect(free.getHeight()).toBe(160);
    const cam = new CameraController(16 / 9).camera;
    const aspect = cam.aspect;
    free.update(1 / 60);
    free.applyTo(cam);
    expect(cam.fov).toBe(45);
    expect(cam.far).toBeGreaterThan(GAME_CAMERA_FAR);
    expect(cam.aspect).toBe(aspect);
    // 注視点の南（+Z）上空から見下ろす
    expect(cam.position.y).toBeGreaterThan(100);
    expect(cam.position.z).toBeGreaterThan(200);
    expect(free.toggle(0, 0)).toBe(false);
  });

  it('矢印キー / WASD で画面の上下左右へ注視点が動き、ON の間だけキーを消費する', () => {
    const free = new FreeCameraOverride();
    expect(free.handleKey('ArrowUp', true)).toBe(false);
    free.toggle(0, 0);
    expect(free.handleKey('KeyW', true)).toBe(true);
    free.update(0.1);
    expect(free.getCenter().y).toBeLessThan(0); // 北（-Y）へ
    expect(free.getCenter().x).toBeCloseTo(0, 6);
    free.handleKey('KeyW', false);
    free.handleKey('ArrowRight', true);
    const before = free.getCenter().x;
    free.update(0.1);
    expect(free.getCenter().x).toBeGreaterThan(before);
    expect(free.handleKey('KeyF', true)).toBe(false);
  });

  it('ホイールで高度が変わり、左ドラッグで向きが回り、右ドラッグで平行移動する', () => {
    const free = new FreeCameraOverride();
    free.toggle(0, 0);
    free.handleWheel(100);
    expect(free.getHeight()).toBeGreaterThan(160);
    free.pointerDown(0, 0, 0);
    free.pointerMove(100, 0);
    free.pointerUp();
    expect(free.getOrbit().yawRad).not.toBe(0);
    free.pointerDown(2, 0, 0);
    free.pointerMove(0, 100);
    free.pointerUp();
    expect(Math.hypot(free.getCenter().x, free.getCenter().y)).toBeGreaterThan(0);
  });

  it('OFF に戻したゲームカメラはゲームの FOV・遠クリップへ戻す', () => {
    const ctrl = new CameraController(1);
    const free = new FreeCameraOverride();
    free.toggle(0, 0);
    free.update(0);
    free.applyTo(ctrl.camera);
    ctrl.restoreProjection();
    expect(ctrl.camera.fov).toBe(GAME_CAMERA_FOV_DEG);
    expect(ctrl.camera.far).toBe(GAME_CAMERA_FAR);
    expect(ctrl.camera.up.equals(new THREE.Vector3(0, 0, -1))).toBe(true);
  });
});
