// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WEAPONS, type WeaponId } from '../src/game-app/game/constants';
import { MatchRulesEngine } from '../src/game-app/game/rules/GameRules';
import type { ConnectionDiagnostics } from '../src/game-app/net/ConnectionDiagnostics';
import { BotGoalDebugOverlay } from '../src/game-app/ui/BotGoalDebugOverlay';
import { ConnectionStatusPanel } from '../src/game-app/ui/ConnectionStatusPanel';
import { FloatingScorePool } from '../src/game-app/ui/FloatingScorePool';
import { FpsGraphOverlay, FpsTracker } from '../src/game-app/ui/FpsMonitor';
import {
  isFullscreenActive,
  isFullscreenSupported,
  shouldShowFullscreenControl,
  toggleDocumentFullscreen,
} from '../src/game-app/ui/fullscreen';
import { escapeHtml, LobbyRoomPanel } from '../src/game-app/ui/LobbyRoomPanel';
import { MatchTimerHud } from '../src/game-app/ui/MatchTimerHud';
import { NotificationStack } from '../src/game-app/ui/NotificationStack';
import { buildResultBoardData } from '../src/game-app/ui/ResultBoard';
import {
  type ActiveBuffInput,
  computeHeartCount,
  resolveActiveBuffsHud,
  resolveHotbarHud,
  resolveVehicleHealthHud,
  updateScoreDisplay,
} from '../src/game-app/ui/ScoreHudController';
import {
  computeScreenPointer,
  PlayerPointerOverlay,
  POINTER_EDGE_MARGIN_PX,
  type ScreenPointer,
  unprojectToHeight,
} from '../src/game-app/ui/ScreenPointer';
import { WorldHudRenderer } from '../src/game-app/ui/WorldHudRenderer';
import { installRecordingCanvas2d } from './helpers/recordingCanvas2d';

/** 繰り返し使う描画命令とセレクタ */
const BEGIN_PATH = 'beginPath()';
const STROKE = 'stroke()';
const BLACK_STROKE = 'strokeStyle=#000000';
const CONNECTING = 'is-connecting';
const CLEAR_64 = 'clearRect(0,0,64,64)';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/**
 * 1 つ目の子要素のインラインスタイル
 * @param root 親要素
 * @returns スタイル
 */
function firstStyle(root: HTMLElement): CSSStyleDeclaration {
  return (root.firstElementChild as HTMLElement).style;
}

describe('リザルトの表', () => {
  it('順位は 1 から始め、色の指定が無い人は既定の色にし、勝者が居なければ - とする', () => {
    const rules = new MatchRulesEngine(
      { mode: 'frag' } as ConstructorParameters<typeof MatchRulesEngine>[0],
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ] as ConstructorParameters<typeof MatchRulesEngine>[1],
    );
    const board = buildResultBoardData(rules, 'a', { a: '#111111' });
    expect(board.fragsRows.map((r) => [r.rank, r.id, r.colorHex])).toEqual([
      [1, 'a', '#111111'],
      [2, 'b', '#38bdf8'],
    ]);
    expect(board.columns.map((c) => c.colorHex)).toEqual(['#111111', '#38bdf8']);
    expect(board.killsMatrix.map((k) => k.colorHex)).toEqual(['#111111', '#38bdf8']);
    expect([board.winnerName, board.outcomeLabel]).toEqual(['-', 'YOU LOSE!']);
  });
});

describe('FPS の計測とグラフ', () => {
  it('履歴が無ければ 0 を返し、数値でない時間は 60fps 相当、短すぎる時間は 240fps として数える', () => {
    const tracker = new FpsTracker(150);
    expect(tracker.getStats()).toEqual({
      currentFps: 0,
      avgFps: 0,
      minFps: 0,
      maxFps: 0,
      onePercentLowFps: 0,
      frameTimeMs: 0,
      samples: [],
    });
    tracker.recordFrame(Number.NaN);
    expect(tracker.getStats().frameTimeMs).toBe(16.67);
    tracker.recordFrame(0.1);
    expect([tracker.getStats().frameTimeMs, tracker.getStats().currentFps]).toEqual([0.5, 240]);
  });

  it('下位 1% は遅い方から切り上げた件数の平均にする', () => {
    const tracker = new FpsTracker(150);
    for (let i = 0; i < 148; i++) tracker.recordFrame(10);
    tracker.recordFrame(100);
    tracker.recordFrame(50);
    expect(tracker.getStats().onePercentLowFps).toBeCloseTo(15, 9);
  });

  it('既定では右上に 120 件分の枠を置き、位置は指定で変えられる', () => {
    const root = document.createElement('div');
    const overlay = new FpsGraphOverlay(root);
    const box = root.firstElementChild as HTMLElement;
    expect(box.getAttribute('data-fps-overlay')).toBe('true');
    expect(box.style.cssText).toContain('position: fixed');
    expect([box.style.top, box.style.right, box.style.padding, box.style.borderRadius]).toEqual([
      '52px',
      '12px',
      '8px 10px',
      '6px',
    ]);
    expect([box.style.pointerEvents, box.style.display]).toEqual(['none', 'none']);
    const label = box.querySelector('[data-fps-label="true"]') as HTMLElement;
    expect(label.style.marginBottom).toBe('4px');
    expect(label.textContent).toBe('FPS: -- | Avg: -- | Min: -- | 1%Low: -- | -- ms');
    expect((box.querySelector('canvas') as HTMLElement).style.borderRadius).toBe('4px');
    overlay.update(20);
    expect(label.textContent).toContain('--');
    for (let i = 0; i < 119; i++) overlay.update(10);
    overlay.setVisible(true);
    overlay.update(10);
    expect(label.textContent).toBe('FPS: 100 | Avg: 100 | Min: 100 | 1%Low: 100 | 10.0 ms');

    const moved = document.createElement('div');
    const shown = new FpsGraphOverlay(moved, { initiallyVisible: true, maxSamples: 1, topPx: 3, rightPx: 4 });
    expect([firstStyle(moved).top, firstStyle(moved).right, firstStyle(moved).display]).toEqual([
      '3px',
      '4px',
      'block',
    ]);
    shown.update(100);
    shown.update(10);
    expect(moved.textContent).toContain('Min: 100');
  });

  it('60 と 30 の基準線を引き、2 件以上あれば折れ線を左から右へ描く', () => {
    const rec = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const overlay = new FpsGraphOverlay(document.createElement('div'), { initiallyVisible: true });
    const base = [
      'clearRect(0,0,220,60)',
      BEGIN_PATH,
      'strokeStyle=rgba(74, 222, 128, 0.35)',
      'lineWidth=1',
      'moveTo(0,12)',
      'lineTo(220,12)',
      STROKE,
      BEGIN_PATH,
      'strokeStyle=rgba(250, 204, 21, 0.35)',
      'lineWidth=1',
      'moveTo(0,36)',
      'lineTo(220,36)',
      STROKE,
    ];
    overlay.update(1000 / 15);
    expect(rec.log).toEqual(base);
    rec.log.length = 0;
    overlay.update(1);
    const line = [BEGIN_PATH, 'strokeStyle=#38bdf8', 'lineWidth=1.5', 'moveTo(0,48)'];
    expect(rec.log).toEqual([...base, ...line, 'lineTo(220,0)', STROKE]);
    rec.log.length = 0;
    overlay.update(1000 / 30);
    expect(rec.log).toEqual([...base, ...line, 'lineTo(110,0)', 'lineTo(220,36)', STROKE]);
  });
});

/** 全画面 API の代用ドキュメント */
type FakeDocument = Record<string, unknown> & { documentElement: Record<string, unknown> };

/**
 * 代用ドキュメントを Document として渡す
 * @param doc 代用ドキュメント
 * @returns Document
 */
function asDocument(doc: FakeDocument): Document {
  return doc as unknown as Document;
}

/**
 * 後から完了させられる処理を作る
 * @returns 呼び出しの記録と、完了させる関数
 */
function deferred(): { fn: ReturnType<typeof vi.fn>; resolve: () => void } {
  let resolve: () => void = vi.fn();
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { fn: vi.fn(() => promise), resolve };
}

describe('全画面の切り替え', () => {
  it('引数を省くと実際の document を使い、document が無ければ対応なしとする', async () => {
    const root = { requestFullscreen: vi.fn(() => Promise.resolve()) };
    vi.stubGlobal('document', { fullscreenEnabled: true, fullscreenElement: {}, documentElement: root });
    expect([isFullscreenSupported(), isFullscreenActive(), shouldShowFullscreenControl(false)]).toEqual([
      true,
      true,
      true,
    ]);
    vi.stubGlobal('document', { fullscreenEnabled: true, fullscreenElement: null, documentElement: root });
    expect([isFullscreenActive(), await toggleDocumentFullscreen()]).toEqual([false, true]);
    expect(root.requestFullscreen).toHaveBeenCalledWith({ navigationUI: 'hide' });
    vi.stubGlobal('document', undefined);
    expect([isFullscreenSupported(), isFullscreenActive(), shouldShowFullscreenControl(true)]).toEqual([
      false,
      false,
      false,
    ]);
    expect(await toggleDocumentFullscreen()).toBe(false);
  });

  it('要求の関数が無い・無効・要素が無い環境は対応なしとする', () => {
    const request = vi.fn();
    expect(isFullscreenSupported(asDocument({ fullscreenEnabled: true, documentElement: {} }))).toBe(false);
    expect(
      isFullscreenSupported(
        asDocument({ webkitFullscreenEnabled: true, documentElement: { webkitRequestFullscreen: request } }),
      ),
    ).toBe(true);
    expect(isFullscreenSupported(asDocument({ documentElement: { requestFullscreen: request } }))).toBe(false);
    expect(isFullscreenSupported({ fullscreenEnabled: true, documentElement: null } as unknown as Document)).toBe(
      false,
    );
  });

  it.each([
    ['標準', { fullscreenEnabled: true, fullscreenElement: {} }, 'exitFullscreen', 'requestFullscreen'],
    [
      'webkit',
      { webkitFullscreenEnabled: true, webkitFullscreenElement: {} },
      'webkitExitFullscreen',
      'webkitRequestFullscreen',
    ],
  ])('%s の API は開始も解除も完了を待ち、失敗したら false を返す', async (_name, state, exitName, requestName) => {
    for (const [active, name] of [
      [true, exitName],
      [false, requestName],
    ] as const) {
      const wait = deferred();
      const doc: FakeDocument = {
        ...(active ? state : { fullscreenEnabled: true }),
        documentElement: { [requestName]: vi.fn() },
      };
      const target = active ? doc : doc.documentElement;
      target[name] = wait.fn;
      const done = vi.fn();
      const result = toggleDocumentFullscreen(asDocument(doc)).then((v) => {
        done();
        return v;
      });
      await new Promise((r) => setTimeout(r, 0));
      expect([wait.fn.mock.calls.length, done.mock.calls.length]).toEqual([1, 0]);
      wait.resolve();
      expect(await result).toBe(!active);
      target[name] = vi.fn(() => Promise.reject(new Error('拒否')));
      expect(await toggleDocumentFullscreen(asDocument(doc))).toBe(false);
    }
  });

  it('解除の関数が無くても失敗にしない', async () => {
    const doc = { fullscreenEnabled: true, fullscreenElement: {}, documentElement: { requestFullscreen: vi.fn() } };
    expect(await toggleDocumentFullscreen(asDocument(doc))).toBe(false);
    expect(doc.documentElement.requestFullscreen).not.toHaveBeenCalled();
  });
});

describe('スコア・武器・強化の表示', () => {
  it('スコアは 1 フレームで差の 12dt 倍（最低 1）だけ動き、行き過ぎない', () => {
    /**
     * 1 フレーム進めた表示値
     * @param from 表示値
     * @param to 目標
     * @param dt 経過時間
     * @returns 進めた後の表示値
     */
    const step = (from: number, to: number, dt: number): number => {
      const state = { displayScore: from, targetScore: to };
      updateScoreDisplay(state, dt);
      return state.displayScore;
    };
    expect(step(0, 100, 0.01)).toBe(12);
    expect(step(100, 0, 0.01)).toBe(88);
    expect(step(0, 5, 0.001)).toBe(1);
    expect(step(0, 0.5, 0.001)).toBe(0.5);
    expect(step(0, 100, 1)).toBe(100);
    expect(step(7, 7, 0.01)).toBe(7);
  });

  it('体力 0 以下・上限 0 以下ならハートは 0 個', () => {
    expect([computeHeartCount(-5, 100), computeHeartCount(5, 0), computeHeartCount(-5, -10)]).toEqual([0, 0, 0]);
    expect([computeHeartCount(0.1, 100), computeHeartCount(200, 100)]).toEqual([1, 5]);
  });

  it('ホットバーは武器ごとのアイコンを出し、車載武器があれば末尾の車載武器だけを選択中にする', () => {
    const icons: Record<string, string> = {
      fist: '✊',
      pistol: '🔫',
      dual_pistol: '🔫',
      smg: '🔫',
      silenced_smg: '🔇',
      shotgun: '💥',
      rocket: '🚀',
      flamethrower: '🔥',
      electro: '⚡',
      grenade: '💣',
      molotov: '🍾',
    };
    const ids = Object.keys(WEAPONS) as WeaponId[];
    const slots = ids.map((id) => ({ id, ammo: 2.9 }));
    const foot = resolveHotbarHud(slots, 1, null);
    expect(foot.map((s) => [s.weaponKey, s.icon])).toEqual(ids.map((id) => [id, icons[id] ?? '🔫']));
    expect(foot.map((s) => s.slotIndex)).toEqual(ids.map((_id, i) => i));
    expect(foot.filter((s) => s.selected).map((s) => s.slotIndex)).toEqual([1]);
    expect(foot.every((s) => !s.isVehicleWeapon && s.ammoText === '2')).toBe(true);

    const vehicleIcons = { machine_gun: '⚙️', oil_slick: '🛢️', mine: '💣', car_bomb: '⏱️', laser: '🔫' };
    for (const [weapon, icon] of Object.entries(vehicleIcons)) {
      const vehicle = { vehicleWeapon: weapon, vehicleWeaponAmmo: -1 };
      const all = resolveHotbarHud(slots.slice(0, 2), 1, vehicle);
      expect(all.map((s) => [s.slotIndex, s.selected, s.isVehicleWeapon])).toEqual([
        [0, false, false],
        [1, false, false],
        [2, true, true],
      ]);
      expect([all[2].weaponKey, all[2].icon, all[2].ammoText]).toEqual([weapon, icon, '0']);
      expect(resolveHotbarHud(slots, 1, vehicle, true)).toEqual([{ ...all[2], slotIndex: 0 }]);
    }
    const unarmed = { vehicleWeapon: null, vehicleWeaponAmmo: 0 };
    expect(resolveHotbarHud(slots, 1, unarmed, true)).toEqual(foot);
    expect(resolveHotbarHud([{ id: 'fist', ammo: Number.POSITIVE_INFINITY }], 0, null)[0].ammoText).toBe('∞');
  });

  it('強化は残っているものだけを決まった名前・色・記号で並べる', () => {
    const none: ActiveBuffInput = {
      alive: true,
      armor: 0,
      doubleDamageTimer: 0,
      fastReloadTimer: 0,
      electroTimer: 0,
      invulnTimer: 0,
      invisTimer: 0,
      guardCount: 0,
    };
    const expected = {
      armor: { type: 'armor', label: 'Armor', color: '#38bdf8', symbol: '🛡', valueText: '1' },
      doubleDamageTimer: { type: 'double_damage', label: 'Double Damage', color: '#22c55e', symbol: '✚' },
      fastReloadTimer: { type: 'fast_reload', label: 'Fast Reload', color: '#ef4444', symbol: '✚' },
      electroTimer: { type: 'electro', label: 'ElectroFingers', color: '#67e8f9', symbol: '⚡' },
      invulnTimer: { type: 'invuln', label: 'Invulnerability', color: '#facc15', symbol: '★' },
      invisTimer: { type: 'invis', label: 'Invisibility', color: '#cbd5e1', symbol: '👻' },
      guardCount: { type: 'hansya', label: 'Hansya', color: '#a855f7', symbol: '👥', valueText: '1' },
    };
    expect(resolveActiveBuffsHud(none)).toEqual([]);
    for (const [key, item] of Object.entries(expected)) {
      expect(resolveActiveBuffsHud({ ...none, [key]: 1 })).toEqual([item]);
    }
  });

  it('車両の耐久は 20% ちょうどまで赤、45% ちょうどまで黄にする', () => {
    /**
     * 耐久ゲージの色
     * @param hp 耐久
     * @returns 色
     */
    const color = (hp: number): string | undefined => resolveVehicleHealthHud({ hp, maxHp: 100 })?.color;
    expect([20, 20.1, 45, 45.1].map(color)).toEqual(['#ef4444', '#facc15', '#facc15', '#22c55e']);
  });
});

describe('通知とタイマー', () => {
  it('中央通知は新しい順に 4 件、チャットは古い順に 6 件まで残し、番号は増やす', () => {
    const stack = new NotificationStack();
    expect(stack.getLayoutState().wastedVisible).toBe(false);
    for (let i = 0; i < 5; i++) stack.pushCenterNotice(`n${i}`, 'kill', 1 + i);
    for (let i = 0; i < 7; i++) stack.pushChatMessage('p', 'P', '#fff', ` c${i} `, 1 + i);
    stack.pushChatMessage('p', 'P', '#fff', '   ');
    const s = stack.getLayoutState();
    expect(s.centerNotices.map((n) => [n.id, n.text])).toEqual([
      [5, 'n4'],
      [4, 'n3'],
      [3, 'n2'],
      [2, 'n1'],
    ]);
    expect(s.chatMessages.map((c) => [c.id, c.text])).toEqual([1, 2, 3, 4, 5, 6].map((i) => [6 + i, `c${i}`]));
  });

  it('残り時間が 0 ちょうどになった通知だけを消す', () => {
    const stack = new NotificationStack();
    stack.showVehicleBanner('car', 2);
    for (const ttl of [2, 3]) {
      stack.pushCenterNotice(`n${ttl}`, 'pickup', ttl);
      stack.pushChatMessage('p', 'P', '#fff', `c${ttl}`, ttl);
    }
    stack.update(1);
    expect(stack.getLayoutState().vehicleBanner).toEqual({ text: 'car', ttl: 1 });
    expect(stack.getLayoutState().centerNotices.map((n) => n.ttl)).toEqual([2, 1]);
    stack.update(1);
    const s = stack.getLayoutState();
    expect(s.vehicleBanner).toBeNull();
    expect([s.centerNotices.map((n) => n.text), s.chatMessages.map((c) => c.text)]).toEqual([['n3'], ['c3']]);
  });

  it('節目ちょうどで始めたら再表示せず、次の節目ちょうどと同期の合図で表示し直す', () => {
    const hud = new MatchTimerHud([60, 30], 2);
    hud.update(60, 1);
    expect(hud.isVisible()).toBe(true);
    hud.update(59, 2);
    expect(hud.isVisible()).toBe(false);
    hud.update(58, 1);
    expect(hud.isVisible()).toBe(false);
    hud.update(30, 1);
    expect(hud.isVisible()).toBe(true);
    hud.update(29, 1);
    expect(hud.isVisible()).toBe(false);
    hud.triggerCheckpoint();
    expect(hud.isVisible()).toBe(true);
    hud.update(null, 0);
    expect(hud.isVisible()).toBe(false);
    expect([hud.formatTime(null), hud.formatTime(65.9), hud.formatTime(-3)]).toEqual(['ENDLESS', '01:05', '00:00']);
  });
});

/**
 * 矢印の結果の入れ物
 * @returns 空の結果
 */
function blank(): ScreenPointer {
  return { mode: 'far', x: 0, y: 0, angleRad: 0, blend: 0 };
}

describe('相手を指す画面の矢印', () => {
  const W = 1000;
  const H = 500;
  const M = POINTER_EDGE_MARGIN_PX;

  it.each([
    [1, 0.5, 'onscreen', W, H / 4, Math.PI / 2, 1],
    [2, 1, 'edge', W - M, H / 4, Math.atan2(-H, 2 * W), 1],
    [-1, 2, 'edge', W / 4, M, Math.atan2(-2 * H, -W), 1],
    [2.2, 0, 'edge', W - M, H / 2, 0, 1],
    [0, -2.35, 'transition', W / 2, H - M, Math.PI / 2, 0.5],
    [-2.5, 1.25, 'transition', M, H / 4, Math.atan2(-1.25 * H, -2.5 * W), 0],
  ])('(%d, %d) は %s になる', (nx, ny, mode, x, y, angle, blend) => {
    const p = computeScreenPointer(nx, ny, false, W, H, blank());
    expect(p.mode).toBe(mode);
    for (const [actual, expected] of [
      [p.x, x],
      [p.y, y],
      [p.angleRad, angle],
      [p.blend, blend],
    ]) {
      expect(actual).toBeCloseTo(expected, 9);
    }
  });

  it('計算できない位置は遠い扱いにする', () => {
    expect(computeScreenPointer(Number.NaN, 0, false, W, H, { ...blank(), mode: 'edge' }).mode).toBe('far');
  });

  it('カメラと同じ高さや視線の後ろにある面とは交わらない', () => {
    const camera = new THREE.PerspectiveCamera(50, 2, 0.1, 100);
    camera.position.set(0, 10, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const out = new THREE.Vector3();
    expect(unprojectToHeight(camera, 0, 0, 10, out)).toBe(false);
    expect(unprojectToHeight(camera, 0, 0, 11, out)).toBe(false);
    expect(unprojectToHeight(camera, 0, 0, 4, out)).toBe(true);
    expect(out.y).toBeCloseTo(4, 9);
  });

  it('矢印の要素は見えない状態で用意し、用意した数を超えた分や画面に出さない矢印は無視する', () => {
    const root = document.createElement('div');
    const overlay = new PlayerPointerOverlay(root, 1);
    const [arrow, outline] = [...root.children] as HTMLElement[];
    expect([arrow.className, outline.className]).toEqual(['player-pointer', 'destination-pointer-outline']);
    for (const el of [arrow, outline]) {
      expect([el.style.position, el.style.pointerEvents, el.style.display]).toEqual(['absolute', 'none', 'none']);
      expect(el.style.filter).toContain('drop-shadow');
    }
    expect(arrow.style.cssText).toContain('border-left');
    expect(outline.style.transformOrigin).toContain('center');
    expect(outline.innerHTML).toContain('<svg');
    expect(outline.innerHTML).toContain('<polygon');

    const p: ScreenPointer = { mode: 'onscreen', x: 100, y: 200, angleRad: Math.PI, blend: 1 };
    overlay.begin();
    overlay.push('#ff0000', { ...p, mode: 'far' });
    overlay.push('#ff0000', { ...p, mode: 'transition' });
    overlay.pushOutline('#ff0000', { ...p, mode: 'far' });
    overlay.pushOutline('#ff0000', { ...p, mode: 'transition' });
    overlay.end();
    expect([arrow.style.display, outline.style.display]).toEqual(['none', 'none']);

    overlay.begin();
    overlay.push('#ff0000', p);
    expect(() => overlay.push('#00ff00', p)).not.toThrow();
    overlay.pushOutline('#0000ff', { ...p, mode: 'edge' });
    overlay.end();
    const turn = `rotate(${Math.PI / 2}rad) scale(1)`;
    expect(arrow.style.transform).toBe(`translate(89px, 157px) ${turn}`);
    expect(outline.style.transform).toBe(`translate(88px, 189px) ${turn}`);
    expect([arrow.dataset.mode, arrow.dataset.color, arrow.style.color]).toEqual(['onscreen', '#ff0000', '#ff0000']);
    expect([outline.dataset.mode, outline.dataset.color, outline.style.color]).toEqual(['edge', '#0000ff', '#0000ff']);
    expect([arrow.style.display, outline.style.display]).toEqual(['block', 'block']);

    overlay.begin();
    overlay.end();
    expect([arrow.style.display, outline.style.display]).toEqual(['none', 'none']);
    overlay.dispose();
    expect(root.childElementCount).toBe(0);
    overlay.begin();
    expect(() => overlay.push('#ff0000', p)).not.toThrow();
  });
});

describe('ロビーの参加者とチャット', () => {
  it('特殊文字は何度出てきてもすべて置き換える', () => {
    expect(escapeHtml('&&<<>>""')).toBe('&amp;&amp;&lt;&lt;&gt;&gt;&quot;&quot;');
  });

  it('役割の名前・区切り・空のときの案内を表示する', () => {
    const root = document.createElement('div');
    const panel = new LobbyRoomPanel();
    panel.mount(root, vi.fn());
    const log = root.querySelector('#lobby-chat-log') as HTMLElement;
    const list = root.querySelector('#lobby-participants') as HTMLElement;
    expect(log.textContent).toBe('チャットメッセージはまだありません');
    panel.setParticipants([
      { id: 'h', name: 'H', colorIndex: 0, role: 'host' },
      { id: 'g', name: 'G', colorIndex: 1, role: 'guest' },
    ]);
    expect(list.textContent?.replace(/\s+/g, ' ').trim()).toBe('H ホスト G ゲスト');
    panel.addSystemMessage('入室');
    panel.addSystemMessage('退室');
    expect(log.textContent).toBe('[システム] 入室[システム] 退室');
    expect(panel.getMessages()[0]).toEqual({
      senderId: 'system',
      senderName: 'システム',
      colorHex: '#22c55e',
      text: '入室',
      isSystem: true,
    });
  });
});

describe('Bot の目標パネル', () => {
  it('左上に等幅の枠を置き、表示行を改行でつないで出す', () => {
    const root = document.createElement('div');
    const overlay = new BotGoalDebugOverlay(root);
    const box = root.firstElementChild as HTMLElement;
    expect(box.getAttribute('data-bot-goal-overlay')).toBe('true');
    expect([box.style.position, box.style.whiteSpace, box.style.padding]).toEqual(['fixed', 'pre', '8px 10px']);
    expect([box.style.borderRadius, box.style.pointerEvents, box.style.display]).toEqual(['6px', 'none', 'none']);
    overlay.toggle();
    expect(box.style.display).toBe('none');
    overlay.render(['a', 'b']);
    expect([box.textContent, box.style.display, overlay.isEnabled()]).toEqual(['a\nb', 'block', true]);
    overlay.render(null);
    expect([box.textContent, box.style.display]).toEqual(['a\nb', 'none']);
  });
});

/**
 * 通信診断の結果を作る
 * @param over 上書きする値
 * @returns 通信診断の結果
 */
function diagnostics(over: Partial<ConnectionDiagnostics> = {}): ConnectionDiagnostics {
  return {
    role: 'host',
    roomId: 'R',
    stage: 'relay_connecting',
    statusLabel: '接続<中>',
    elapsedSec: 3,
    relaySummary: { total: 0, open: 0, connecting: 0, closed: 0, urls: [] },
    peerSummary: { peerCount: 0, directConnected: 0, iceStates: [] },
    lastError: null,
    stalledStage: null,
    stalledReason: null,
    advice: [],
    steps: [],
    ...over,
  };
}

describe('通信状況のパネル', () => {
  /**
   * 診断結果を描画した要素
   * @param over 上書きする値
   * @returns 描画先
   */
  function show(over: Partial<ConnectionDiagnostics> = {}): HTMLElement {
    const root = document.createElement('div');
    const panel = new ConnectionStatusPanel();
    panel.update(diagnostics(over));
    expect(root.innerHTML).toBe('');
    panel.mount(root);
    return root;
  }

  /**
   * 要素の表示文字列（空白を詰める）
   * @param root 親要素
   * @param selector セレクタ
   * @returns 一致した要素ごとの文字列
   */
  function texts(root: HTMLElement, selector: string): string[] {
    return [...root.querySelectorAll(selector)].map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim());
  }

  it('状態に合わせて枠の種類を変え、異常なときだけ案内を出す', () => {
    for (const [over, tone, hasIssue] of [
      [{}, CONNECTING, false],
      [{ stage: 'connected' }, 'is-connected', false],
      [{ stage: 'error' }, 'is-error', true],
      [{ stage: 'disconnected' }, 'is-error', true],
      [{ stalledStage: '中継' }, 'is-stalled', true],
    ] as const) {
      const root = show(over);
      expect((root.firstElementChild as HTMLElement).className).toBe(`conn-diag-panel ${tone}`);
      expect([...root.querySelectorAll('.conn-issue-box')].map((e) => e.className)).toEqual(
        hasIssue ? [`conn-issue-box ${tone}`] : [],
      );
    }
    expect(texts(show(), '.conn-diag-status')).toEqual(['接続<中>']);
    expect(texts(show(), '.conn-diag-meta')).toEqual(['リレー 探索中 ・ 経過 3秒']);
    // 案内が無い箇所に余計な文字を出さない
    expect(texts(show(), '.conn-diag-panel')).toEqual([
      '接続<中> リレー 探索中 ・ 経過 3秒 リレー接続状況・詳細 (探索中) 公開リレー一覧リレーソケット情報はまだありません',
    ]);
    expect(texts(show({ stage: 'error' }), '.conn-issue-box')).toEqual(['']);
  });

  it('停滞箇所・原因・対処方法を順に出す', () => {
    const root = show({ stalledStage: '中継', stalledReason: '<原因>', advice: ['甲', '乙'] });
    expect(texts(root, '.conn-issue-box > *')).toEqual(['⚠ 停滞箇所: 中継', '<原因>', '対処方法', '甲乙']);
    expect(texts(root, '.conn-advice-list > li')).toEqual(['甲', '乙']);
  });

  it('手順は状態ごとの記号と種類で並べ、詳細があれば添える', () => {
    const visuals = [
      ['done', '✓', 'is-done'],
      ['active', '…', 'is-active'],
      ['stalled', '!', 'is-stalled'],
      ['error', '✕', 'is-error'],
      ['pending', '○', 'is-pending'],
    ] as const;
    const root = show({
      steps: visuals.map(([status], i) => ({
        id: status,
        label: `手順${i}`,
        status,
        detail: i === 0 ? '<済>' : undefined,
      })),
    });
    expect([...root.querySelectorAll('.conn-steps > li')].map((e) => e.className)).toEqual(
      visuals.map(([, , cls]) => `conn-step ${cls}`),
    );
    expect(texts(root, '.conn-steps > li')).toEqual(
      visuals.map(([, icon], i) => `${icon} 手順${i}${i === 0 ? ' <済>' : ''}`),
    );
    expect(texts(root, '.conn-steps')).toEqual(['✓ 手順0 <済> … 手順1 ! 手順2 ✕ 手順3 ○ 手順4']);
  });

  it('リレーと P2P の状態を一覧にし、相手の番号は 12 文字までにする', () => {
    const root = show({
      relaySummary: {
        total: 3,
        open: 1,
        connecting: 1,
        closed: 1,
        urls: [
          { url: 'a', state: 'open' },
          { url: 'b', state: 'connecting' },
          { url: 'c', state: 'closed' },
        ],
      },
      peerSummary: {
        peerCount: 2,
        directConnected: 1,
        iceStates: [
          { peerId: '1234567890abcdef', iceConnectionState: 'connected', connectionState: 'x', direct: true },
          { peerId: 'q', iceConnectionState: 'checking', connectionState: 'x', direct: false },
        ],
      },
    });
    expect(texts(root, 'summary')).toEqual(['リレー接続状況・詳細 (1/3)']);
    expect(texts(root, '.conn-sub-title')).toEqual(['公開リレー一覧', 'P2P 接続状態 (ICE)']);
    expect(texts(root, '.conn-relay-list')).toEqual(['a接続中b試行中c未接続', '1234567890abconnectedqchecking']);
    expect([...root.querySelectorAll('.conn-relay-badge')].map((e) => e.className)).toEqual(
      ['is-open', CONNECTING, 'is-closed', 'is-open', CONNECTING].map((c) => `conn-relay-badge ${c}`),
    );
  });

  it('詳細の開閉は利用者の操作に従って引き継ぎ、消去すると閉じた状態に戻す', () => {
    const root = document.createElement('div');
    const panel = new ConnectionStatusPanel();
    expect(() => panel.clear()).not.toThrow();
    panel.mount(root);
    expect(root.innerHTML).toBe('');
    /**
     * 詳細の要素
     * @returns 詳細
     */
    const details = (): HTMLDetailsElement => root.querySelector('.conn-details') as HTMLDetailsElement;
    panel.update(diagnostics());
    details().open = true;
    details().dispatchEvent(new Event('toggle'));
    root.innerHTML = '';
    panel.update(diagnostics());
    expect(details().open).toBe(true);
    panel.clear();
    panel.update(diagnostics());
    expect(details().open).toBe(false);
  });
});

describe('ワールド HUD の絵', () => {
  const outline = [BEGIN_PATH, 'moveTo(32,6)', 'lineTo(54,54)', 'lineTo(32,42)', 'lineTo(10,54)', 'closePath()'];

  /**
   * 照準の十字 1 回分の描画命令
   * @param color 線の色
   * @param width 線幅
   * @returns 描画命令
   */
  function cross(color: string, width: number): string[] {
    return [
      `strokeStyle=${color}`,
      `lineWidth=${width}`,
      'lineCap=round',
      BEGIN_PATH,
      'moveTo(32,6)',
      'lineTo(32,22)',
      'moveTo(32,42)',
      'lineTo(32,58)',
      'moveTo(6,32)',
      'lineTo(22,32)',
      'moveTo(42,32)',
      'lineTo(58,32)',
      STROKE,
      BEGIN_PATH,
      'arc(32,32,13,0,6.283185)',
      STROKE,
    ];
  }

  it('矢印は白塗り、目的地の矢印は縁だけ、照準は黒縁の黄色い十字と中心の点で描く', () => {
    const rec = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const { group } = new WorldHudRenderer();
    expect(rec.canvases.map((c) => [c.width, c.height])).toEqual([
      [64, 64],
      [64, 64],
      [64, 64],
    ]);
    expect(rec.opsOf(0)).toEqual([
      CLEAR_64,
      ...outline,
      'lineWidth=6',
      BLACK_STROKE,
      STROKE,
      'fillStyle=#ffffff',
      'fill()',
    ]);
    expect(rec.opsOf(1)).toEqual([
      CLEAR_64,
      ...outline,
      'lineJoin=miter',
      'lineWidth=10',
      BLACK_STROKE,
      STROKE,
      'lineWidth=5',
      'strokeStyle=#ffffff',
      STROKE,
    ]);
    expect(rec.opsOf(2)).toEqual([
      CLEAR_64,
      ...cross('#000000', 8),
      ...cross('#fde047', 4),
      'fillStyle=#fb7185',
      BEGIN_PATH,
      'arc(32,32,3.5,0,6.283185)',
      'fill()',
    ]);
    const meshes = group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh);
    for (const mesh of meshes) {
      const { map } = mesh.material as THREE.MeshBasicMaterial;
      expect([map?.magFilter, map?.minFilter]).toEqual([THREE.NearestFilter, THREE.NearestFilter]);
    }
    /**
     * 板の大きさ
     * @param mesh 板
     * @returns 幅と高さ
     */
    const size = (mesh: THREE.Mesh): number[] => {
      const { width, height } = (mesh.geometry as THREE.PlaneGeometry).parameters;
      return [width, height];
    };
    expect([size(meshes[0]), size(meshes[8]), size(meshes[9])]).toEqual([
      [1.5, 1.5],
      [1.5, 1.5],
      [1.7, 1.7],
    ]);
  });

  it('スコアは縦のグラデーション、名前は指定の色で、どちらも黒縁を付けて描き、同じ内容は使い回す', () => {
    const renderer = new WorldHudRenderer();
    const rec = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const pool = new FloatingScorePool();
    pool.spawn(1, 2, 0, 500, 'kill_weapon', 1);
    pool.spawn(3, 4, 0, 500, 'kill_weapon', 1);
    const [{ style }] = pool.getActiveItems();
    const tag = { id: 'p', name: 'Foo', worldX: 0, worldY: 0, worldZ: 0, colorHex: '#123456', inVehicle: false };
    renderer.sync(pool, [], [tag, tag]);
    renderer.sync(pool, [], [tag]);
    expect(rec.canvases.map((c) => [c.width, c.height])).toEqual([
      [256, 96],
      [512, 96],
    ]);
    const text = ['textAlign=center', 'textBaseline=middle'];
    expect(rec.opsOf(0)).toEqual([
      'clearRect(0,0,256,96)',
      'font=900 58px Impact, "Arial Black", sans-serif',
      ...text,
      'createLinearGradient(0,16,0,80)',
      `grad.addColorStop(0,${style.topColor})`,
      `grad.addColorStop(1,${style.bottomColor})`,
      'lineWidth=10',
      BLACK_STROKE,
      'strokeText(500,128,48)',
      'fillStyle=[object Object]',
      'fillText(500,128,48)',
    ]);
    expect(rec.opsOf(1)).toEqual([
      'clearRect(0,0,512,96)',
      'font=bold 52px system-ui, sans-serif',
      ...text,
      'lineWidth=12',
      BLACK_STROKE,
      'strokeText(Foo,256,48)',
      'fillStyle=#123456',
      'fillText(Foo,256,48)',
    ]);
    const shown = renderer.group.children.filter((c): c is THREE.Sprite => c instanceof THREE.Sprite && c.visible);
    expect(shown).toHaveLength(3);
    expect(new Set(shown.map((s) => s.material.map)).size).toBe(2);
    expect(shown.map((s) => s.material.map?.minFilter)).toEqual(Array<number>(3).fill(THREE.LinearFilter));
  });

  it('目的地の矢印は他の矢印の 1.15 倍で置き、薄くなったら隠す', () => {
    const renderer = new WorldHudRenderer();
    const pool = new FloatingScorePool();
    const mesh = renderer.group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh)[8];
    const arrow = {
      id: 'd',
      worldX: 3,
      worldY: 4,
      angleRad: 0.5,
      colorHex: '#ff8800',
      alpha: 0.4,
      scale: 0.5,
      distanceMeters: 9,
      isTagTarget: false,
    };
    renderer.sync(pool, [], [], 2, null, arrow);
    expect(mesh.visible).toBe(true);
    expect(mesh.position.toArray()).toEqual([3, 0.45, 4]);
    expect(mesh.rotation.z).toBeCloseTo(-0.5 - Math.PI / 2, 9);
    expect(mesh.scale.x).toBeCloseTo(1.15, 9);
    const material = mesh.material as THREE.MeshBasicMaterial;
    expect([material.color.getHexString(), material.opacity]).toEqual(['ff8800', 0.4]);
    renderer.sync(pool, [], [], 2, null, { ...arrow, alpha: 0.001 });
    expect(mesh.visible).toBe(false);
    renderer.sync(pool, [], [], 1, null, arrow);
    expect(mesh.visible).toBe(true);
    renderer.sync(pool, [], []);
    expect(mesh.visible).toBe(false);
  });
});
