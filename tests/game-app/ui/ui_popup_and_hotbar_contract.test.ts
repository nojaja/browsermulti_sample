import { describe, expect, it } from 'vitest';
import { FLOATING_SCORE_POOL_SIZE, FloatingScorePool, getScorePopupStyle } from '../../../src/game-app/ui/FloatingScorePool';
import { WASTED_OVERLAY_TEXT } from '../../../src/game-app/ui/NotificationStack';
import { resolveHotbarHud } from '../../../src/game-app/ui/ScoreHudController';

const HANDGUN_ICON = '🔫';

describe('フローティングスコアの表示', () => {
  it.each([
    [[49], '#86efac', '#22c55e', 0.6],
    [[50, 99], '#ffffff', '#bae6fd', 0.95],
    [[100, 249], '#fef08a', '#38bdf8', 0.9],
    [[250, 999], '#f8fafc', '#94a3b8', 1],
    [[1000, 1999], '#ffffff', '#84cc16', 1.15],
    [[2000], '#fef08a', '#ef4444', 1.25],
  ] as const)('%j点のポップアップに対応する上下の色と倍率を選ぶ', (amounts, topColor, bottomColor, scaleMultiplier) => {
    for (const amount of amounts) {
      expect(getScorePopupStyle(amount, 'minor_hit')).toEqual({ topColor, bottomColor, scaleMultiplier });
    }
  });

  it.each([
    ['kill_weapon', '#ef4444'],
    ['kill_bomb', '#ef4444'],
    ['kill_ram', '#84cc16'],
    ['vehicle_destroy', '#94a3b8'],
    ['vehicle_hit', '#38bdf8'],
    ['mission_complete', '#bae6fd'],
  ] as const)('%s の演出は低得点でもアクション種別の色になる', (category, bottomColor) => {
    expect(getScorePopupStyle(1, category).bottomColor).toBe(bottomColor);
  });

  it('ミッションクリアの演出は高額報酬でも共通の白〜水色スタイルになる', () => {
    expect(getScorePopupStyle(3000, 'mission_complete')).toEqual({
      topColor: '#ffffff',
      bottomColor: '#bae6fd',
      scaleMultiplier: 0.95,
    });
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

  it('満杯の32スロットを古い順に再利用し、最新のポップアップを残す', () => {
    const pool = new FloatingScorePool();
    expect(pool.capacity).toBe(FLOATING_SCORE_POOL_SIZE);
    expect(pool.capacity).toBe(32);

    const total = 35;
    for (let x = 0; x < total; x++) {
      pool.spawn(x, 0, 0.5, 2000, 'kill_weapon');
    }

    expect(pool.activeCount).toBe(32);
    const activeX = pool
      .getActiveItems()
      .map((score) => score.x)
      .sort((a, b) => a - b);
    expect(activeX).toEqual(Array.from({ length: 32 }, (_, index) => total - 32 + index));
  });

  it('途中のスロットに空きができたら、表示中の最古ポップアップを残したまま追加する', () => {
    const pool = new FloatingScorePool();
    pool.spawn(0, 0, 0, 10, 'minor_hit', 1.1);
    pool.spawn(0, 0, 0, 20, 'minor_hit', 0.8);
    pool.update(0.8);

    pool.spawn(0, 0, 0, 30, 'minor_hit');
    expect(pool.getActiveItems().map((popup) => popup.amount)).toEqual([10, 30]);
  });

  it('出現時に減速しながら拡大し、寿命の35%を過ぎると半透明に切り替わる', () => {
    const pool = new FloatingScorePool();
    pool.spawn(10, 20, 0.5, 2000, 'kill_weapon', 1);
    const [popup] = pool.getActiveItems();
    expect(popup).toMatchObject({ scale: 0.6, alpha: 0.95 });

    pool.update(0.125);
    expect(popup.scale).toBeCloseTo(2.4375);
    pool.update(0.125);
    expect(popup.scale).toBeCloseTo(2.7);
    pool.update(0.35 - 0.25);
    expect(popup).toMatchObject({ scale: 2.7, alpha: 0.95 });

    pool.update(0.65 / 2);
    expect(popup.scale).toBeCloseTo(2.7);
    expect(popup.alpha).toBeCloseTo(0.275);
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
