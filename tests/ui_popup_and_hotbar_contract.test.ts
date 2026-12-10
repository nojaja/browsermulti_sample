import { describe, expect, it } from 'vitest';
import { FloatingScorePool, getScorePopupStyle } from '../src/ui/FloatingScorePool';
import { WASTED_OVERLAY_TEXT } from '../src/ui/NotificationStack';
import { resolveHotbarHud } from '../src/ui/ScoreHudController';

const HANDGUN_ICON = '🔫';

describe('フローティングスコアの表示', () => {
  it.each([
    [[49], '#86efac', '#22c55e', 0.6],
    [[50, 99], '#ffffff', '#bae6fd', 0.95],
    [[100, 249], '#fef08a', '#38bdf8', 0.9],
    [[250, 999], '#f8fafc', '#94a3b8', 1],
    [[1000, 1999], '#ffffff', '#84cc16', 1.15],
    [[2000], '#fef08a', '#ef4444', 1.25],
  ] as const)(
    '%j点のポップアップに対応する上下の色と倍率を選ぶ',
    (amounts, topColor, bottomColor, scaleMultiplier) => {
      for (const amount of amounts) {
        expect(getScorePopupStyle(amount, 'minor_hit')).toEqual({ topColor, bottomColor, scaleMultiplier });
      }
    },
  );

  it.each([
    ['kill_weapon', '#ef4444'],
    ['kill_bomb', '#ef4444'],
    ['kill_ram', '#84cc16'],
    ['vehicle_destroy', '#94a3b8'],
    ['vehicle_hit', '#38bdf8'],
    ['carjack', '#bae6fd'],
  ] as const)('%s の演出は低得点でもアクション種別の色になる', (category, bottomColor) => {
    expect(getScorePopupStyle(1, category).bottomColor).toBe(bottomColor);
  });

  it('表示前は空で、指定した寿命を上下限に収めて期限を迎えた順に隠す', () => {
    const pool = new FloatingScorePool();
    expect(pool.activeCount).toBe(0);
    expect(pool.getActiveItems()).toEqual([]);

    pool.spawn(1, 2, 3, 10, 'minor_hit', 0.2);
    pool.spawn(4, 5, 6, 20, 'minor_hit', 2);
    expect(pool.getActiveItems().map((score) => score.duration)).toEqual([0.8, 1.1]);

    pool.update(0.8);
    expect(pool.getActiveItems().map((score) => score.amount)).toEqual([20]);
    pool.update(0.35);
    expect(pool.activeCount).toBe(0);
  });
});

describe('HUDの表示内容', () => {
  it('死亡時のオーバーレイ文言を表示用に公開する', () => {
    expect(WASTED_OVERLAY_TEXT).toBe('おだぶつだ！');
  });

  it('携行武器の種別に合わせたアイコンをインベントリの順に表示する', () => {
    const weapons = [
      { id: 'fist', ammo: Infinity },
      { id: 'pistol', ammo: 1 },
      { id: 'dual_pistol', ammo: 1 },
      { id: 'smg', ammo: 1 },
      { id: 'silenced_smg', ammo: 1 },
      { id: 'shotgun', ammo: 1 },
      { id: 'rocket', ammo: 1 },
      { id: 'flamethrower', ammo: 1 },
      { id: 'grenade', ammo: 1 },
      { id: 'molotov', ammo: 1 },
    ] as const;

    expect(resolveHotbarHud(weapons, 0, null).map((slot) => slot.icon)).toEqual([
      '✊',
      HANDGUN_ICON,
      HANDGUN_ICON,
      HANDGUN_ICON,
      '🔇',
      '💥',
      '🚀',
      '🔥',
      '💣',
      '🍾',
    ]);
  });

  it.each([
    ['machine_gun', '⚙️', 'Vehicle Machine Guns', 12.8, '12'],
    ['oil_slick', '🛢️', 'Oil Slick', Infinity, '∞'],
    ['mine', '💣', 'Vehicle Mine', -1, '0'],
    ['car_bomb', '⏱️', 'Car Bomb', 1, '1'],
  ])('車載武器 %s のアイコン、名称、残数を表示する', (vehicleWeapon, icon, label, vehicleWeaponAmmo, ammoText) => {
    expect(resolveHotbarHud([{ id: 'fist', ammo: Infinity }], 0, { vehicleWeapon, vehicleWeaponAmmo }, true)).toEqual([
      { slotIndex: 0, weaponKey: vehicleWeapon, icon, label, ammoText, selected: true, isVehicleWeapon: true },
    ]);
  });
});
