// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

type Fn = ReturnType<typeof vi.fn>;

/** 描画エラーの検証で触る GameApp の内部 */
interface FailureAccess {
  world: WorldState | null;
  rafId: number | null;
  contextLost: boolean;
  renderFailed: boolean;
  matchInProgress: boolean;
  startApplausePending: boolean;
  onContextLost: (() => void) | null;
  cameraCtrl: { snapTo: Fn; startSpawnZoom: Fn } | null;
  initThreeScene: (world: WorldState) => void;
  waitForSpriteAssetsReady: (update?: (text: string, percent?: number) => void) => Promise<void>;
  mountHud: () => void;
  startGameLoop: () => void;
  stopGameLoop: () => void;
  togglePauseMenu: () => void;
  leaveAndReturnToTitle: () => void;
  openMatchScene: (world: WorldState, update: () => void, onReady: () => void) => Promise<void>;
}

const RETRY = '#btn-render-retry';
let app: GameApp;
let parts: FailureAccess;
let world: WorldState;
let init: Fn;
let wait: Fn;
let loop: Fn;
let logged: Fn;

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  app = new GameApp(document.getElementById('app')!);
  parts = gameAppParts<FailureAccess>(app);
  world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  world.addPlayer('p1', 'P', false);
  parts.world = world;
  init = vi.spyOn(parts, 'initThreeScene').mockImplementation(() => {
    parts.cameraCtrl = { snapTo: vi.fn(), startSpawnZoom: vi.fn() };
  }) as unknown as Fn;
  wait = vi.spyOn(parts, 'waitForSpriteAssetsReady').mockResolvedValue(undefined) as unknown as Fn;
  vi.spyOn(parts, 'mountHud').mockImplementation(() => undefined);
  loop = vi.spyOn(parts, 'startGameLoop').mockImplementation(() => {
    parts.rafId = 1;
    parts.startApplausePending = true;
  }) as unknown as Fn;
  logged = vi.spyOn(console, 'error').mockImplementation(() => undefined) as unknown as Fn;
});

afterEach(() => {
  app.dispose();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/**
 * 画面のボタンを押す
 * @param selector ボタンのセレクタ
 */
function click(selector: string): void {
  document.querySelector<HTMLButtonElement>(selector)!.click();
}

describe('3D シーンを準備できないとき', () => {
  it.each([
    ['描画器を作れない', () => init.mockImplementationOnce(() => { throw new Error('Error creating WebGL context.'); })],
    ['読み込み中に例外が出る', () => wait.mockRejectedValueOnce(new Error('boom'))],
    ['読み込み中にコンテキストを失う', () => wait.mockImplementationOnce(async () => { parts.contextLost = true; })],
  ])('%sと、エラー画面を出して試合を始めず、やり直すと同じワールドで始める', async (_name, breakScene) => {
    breakScene();
    const onReady = vi.fn();
    await parts.openMatchScene(world, vi.fn(), onReady);
    expect(onReady).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="alert"]')!.textContent).toContain('WebGL2');
    expect(parts.renderFailed).toBe(true);

    parts.contextLost = false;
    click(RETRY);
    expect(document.querySelector('#loading-status-text')).not.toBeNull();
    expect(parts.renderFailed).toBe(false);
    await vi.waitFor(() => expect(onReady).toHaveBeenCalledTimes(1));
    expect(init.mock.calls).toEqual([[world], [world]]);
  });

  it('やり直しても準備できなければ、もう一度エラー画面を出す', async () => {
    wait.mockRejectedValue(new Error('boom'));
    await parts.openMatchScene(world, vi.fn(), vi.fn());
    click(RETRY);
    await vi.waitFor(() => expect(document.querySelector(RETRY)).not.toBeNull());
    expect(init).toHaveBeenCalledTimes(2);
  });

  it('タイトルへ戻るを選ぶと試合をやめる', async () => {
    wait.mockRejectedValueOnce(new Error('boom'));
    const leave = vi.spyOn(parts, 'leaveAndReturnToTitle');
    await parts.openMatchScene(world, vi.fn(), vi.fn());
    click('#btn-render-leave');
    expect(leave).toHaveBeenCalledTimes(1);
    expect(parts.renderFailed).toBe(false);
    expect(document.querySelector('#btn-solo')).not.toBeNull();
  });
});

describe('試合中に描画コンテキストを失ったとき', () => {
  it('ループを止めて再開の画面を出し、再開すると拍手を鳴らさずに同じワールドの続きから始める', async () => {
    parts.rafId = 1;
    const stop = vi.spyOn(parts, 'stopGameLoop');
    world.elapsedSec = 42;
    parts.onContextLost!();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(document.querySelector(RETRY)!.textContent).toContain('再開');

    click(RETRY);
    await vi.waitFor(() => expect(loop).toHaveBeenCalledTimes(1));
    expect(init).toHaveBeenCalledWith(world);
    const p = world.players.get('p1')!;
    expect(parts.cameraCtrl!.snapTo).toHaveBeenCalledWith(p.x, p.y);
    expect(parts.startApplausePending).toBe(false);
    expect(world.elapsedSec).toBe(42);
  });

  it('ループが動いていない間と、ワールドが無いときは画面を出さない', () => {
    parts.rafId = null;
    parts.onContextLost!();
    parts.rafId = 1;
    parts.world = null;
    parts.onContextLost!();
    expect(document.querySelector(RETRY)).toBeNull();
  });

  it('エラー画面の間は、Esc でポーズメニューに置き換えない', () => {
    parts.rafId = 1;
    parts.matchInProgress = true;
    const toggle = vi.spyOn(parts, 'togglePauseMenu').mockImplementation(() => undefined);
    parts.onContextLost!();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    expect(toggle).not.toHaveBeenCalled();
    parts.renderFailed = false;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    expect(toggle).toHaveBeenCalledTimes(1);
  });
});
