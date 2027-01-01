// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type WeaponId, WEAPONS } from '../src/game-app/game/constants';
import { MatchTimerHud } from '../src/game-app/ui/MatchTimerHud';
import { NotificationStack } from '../src/game-app/ui/NotificationStack';
import {
  type ActiveBuffInput,
  computeHeartCount,
  resolveActiveBuffsHud,
  resolveHotbarHud,
  resolveVehicleHealthHud,
  updateScoreDisplay,
} from '../src/game-app/ui/ScoreHudController';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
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
