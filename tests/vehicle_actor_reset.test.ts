import { describe, expect, it } from 'vitest';
import { computeDefaultVariantIndex, createVehicleActor } from '../src/game-app/game/VehicleActor';

/** 生成引数がそのまま入る項目 */
const IDENTITY = new Set([
  'id',
  'numericId',
  'category',
  'x',
  'y',
  'angle',
  'turretAngle',
  'hp',
  'maxHp',
  'variantIndex',
]);
/** 初期値が 0 でない数値項目 */
const NON_ZERO: Record<string, number> = { gear: 1, direction: 1 };
/** 生成直後は未設定の項目 */
const OPTIONAL_KEYS = [
  'drifting',
  'isAnchorPinning',
  'policeRamMassMult',
  'isNpc',
  'antennaAngle',
  'jammedAccelerator',
  'hansyaId',
  'isRoadblock',
  'collisionRecoilTimer',
  'aiDriver',
];

/**
 * 値を必ず別の値へ変える
 * @param value 元の値
 * @returns 変えた値
 */
function dirtyValue(value: unknown): unknown {
  if (typeof value === 'boolean') return !value;
  if (typeof value === 'number') return value + 7;
  return 'dirty';
}

describe.each(['taxi', 'police', 'tank', 'train', 'truck'] as const)('VehicleActor の初期状態: %s', (category) => {
  /**
   * 比較の基準にする新品の車両を作る
   * @returns 車両
   */
  const fresh = () => createVehicleActor(category, 'v1', 5, 10, 20, 0.5);

  it('新品は真偽値がすべて偽、数値はギア・進行方向・扉の側を除いて 0', () => {
    for (const [key, value] of Object.entries(fresh())) {
      if (IDENTITY.has(key)) continue;
      if (typeof value === 'boolean') expect(value, key).toBe(false);
      if (typeof value === 'number') expect(value, key).toBe(NON_ZERO[key] ?? 0);
    }
  });

  it('全項目を書き換えても reset で新品と同じ状態に戻る', () => {
    const v = fresh();
    const fields = v as unknown as Record<string, unknown>;
    for (const key of new Set([...Object.keys(v), ...OPTIONAL_KEYS])) fields[key] = dirtyValue(fields[key]);
    v.reset(category, 'v1', 5, 10, 20, 0.5);
    // honking は未設定と false が同じ意味
    expect(v).toEqual(Object.assign(fresh(), { honking: false }));
  });
});

describe('computeDefaultVariantIndex: タクシーの見た目の種類', () => {
  it('数値 ID があれば絶対値の整数部を 3 で割った余りにする', () => {
    expect([0, 1, 2, 3, -4, 5.9].map((n) => computeDefaultVariantIndex('taxi', 'a', n))).toEqual([0, 1, 2, 0, 1, 2]);
  });

  it('数値 ID がなければ文字列 ID の FNV-1a ハッシュで決める', () => {
    // FNV-1a (32bit) の公開テストベクトル: "" 811c9dc5 / "a" e40c292c / "foobar" bf9cf968
    const expected = [0x811c9dc5 % 3, 0xe40c292c % 3, 0xbf9cf968 % 3];
    expect(['', 'a', 'foobar'].map((id) => computeDefaultVariantIndex('taxi', id))).toEqual(expected);
    expect(computeDefaultVariantIndex('taxi', 'foobar', Number.NaN)).toBe(expected[2]);
  });

  it('タクシー以外は常に 0', () => {
    expect(computeDefaultVariantIndex('bus', 'foobar', 5)).toBe(0);
  });
});
