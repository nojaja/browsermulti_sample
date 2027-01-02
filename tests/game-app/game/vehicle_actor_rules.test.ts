import { describe, expect, it } from 'vitest';
import type { BiomeDefinition } from '../../../src/domain/schema/mapSchema';
import type { VehicleCategory } from '../../../src/game-app/game/GameTypes';
import { createVehicleActor, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import { VehiclePool } from '../../../src/game-app/game/VehiclePool';
import { MAX_TRAFFIC_NPCS } from '../../../src/game-app/game/config/npcConfig';
import { VEHICLES } from '../../../src/game-app/game/constants';

/**
 * 車両を作る
 * @param category 車種
 * @returns 原点の車両
 */
function make(category: VehicleCategory): VehicleActor {
  return createVehicleActor(category, 'v', undefined, 0, 0, 0);
}

describe('車両アクターの細部', () => {
  it('ダメージは体力 0 で止まり、当たった量をそのまま返す', () => {
    const v = make('taxi');
    v.hp = 30;
    expect([v.applyDamage(10, 'k'), v.hp, v.lastDamageBy]).toEqual([10, 20, 'k']);
    expect([v.applyDamage(50, null), v.hp, v.lastDamageBy]).toEqual([50, 0, null]);
  });

  it('地面より下へは落ちず、足元 0.1m ちょうどまでを水没とみなす', () => {
    const v = make('taxi');
    v.z = -3;
    expect([v.stepZGravity(0.1, 0), v.z, v.vz]).toEqual([0, 0, 0]);
    expect([v.stepZGravity(0.1, 2), v.z, v.vz]).toEqual([2, 2, 0]);
    v.vz = 5;
    v.stepZGravity(0.1, 2);
    expect([v.z, v.vz]).toEqual([2.5, expect.closeTo(3.2, 9)]);
    Object.assign(v, { z: 0.1 });
    expect(v.isWaterSubmerged(0, true)).toBe(true);
    v.z = 0.11;
    expect(v.isWaterSubmerged(0, true)).toBe(false);
  });

  it('車種の変更では運転者や位置を残し、体力だけを新しい上限に収める', () => {
    const v = make('tank');
    Object.assign(v, { x: 4, driverId: 'd', hp: VEHICLES.tank.maxHp });
    v.resetCategory('taxi');
    expect([v.category, v.x, v.driverId, v.maxHp, v.hp]).toEqual([
      'taxi',
      4,
      'd',
      VEHICLES.taxi.maxHp,
      VEHICLES.taxi.maxHp,
    ]);
    v.hp = 1;
    v.resetCategory('tank');
    expect([v.maxHp, v.hp]).toEqual([VEHICLES.tank.maxHp, 1]);
  });

  it('時間とともに各タイマーを 0 まで減らし、衝突していない車には操作不能の時間を作らない', () => {
    const v = make('taxi');
    Object.assign(v, { doorTimer: 1, hitFlashTimer: 0.5 });
    v.tickTimers(0.4);
    expect([v.doorTimer, v.hitFlashTimer, v.collisionRecoilTimer]).toEqual([
      expect.closeTo(0.6, 9),
      expect.closeTo(0.1, 9),
      undefined,
    ]);
    v.collisionRecoilTimer = 0.5;
    v.tickTimers(0.4);
    expect([v.hitFlashTimer, v.collisionRecoilTimer]).toEqual([0, expect.closeTo(0.1, 9)]);
    v.tickTimers(0.4);
    expect([v.doorTimer, v.collisionRecoilTimer]).toEqual([0, 0]);
  });

  it('衝突時の重さは踏ん張り中と体当たり中だけ増え、車体の強さは諸元の値を使う', () => {
    const v = make('bus');
    const { massRatio, antiStrength } = VEHICLES.bus;
    expect([v.getEffectiveMassRatio(), v.getCollisionDamageMultiplier()]).toEqual([massRatio, antiStrength]);
    v.isAnchorPinning = true;
    expect(v.getEffectiveMassRatio()).toBeCloseTo(massRatio * 2.85, 9);
    v.policeRamMassMult = 2;
    expect(v.getEffectiveMassRatio()).toBeCloseTo(massRatio * 5.7, 9);
  });

  it('能力の判定は車種の諸元に従う', () => {
    /**
     * 判定が真になる車種
     * @param test 判定
     * @returns 車種の一覧
     */
    const having = (test: (v: VehicleActor) => boolean): string[] =>
      (Object.keys(VEHICLES) as VehicleCategory[]).filter((c) => test(make(c)));
    /**
     * 特殊装備が一致する車種
     * @param actions 特殊装備
     * @returns 車種の一覧
     */
    const withAction = (...actions: string[]): string[] =>
      Object.entries(VEHICLES)
        .filter(([, s]) => actions.includes(s.specialAction as string))
        .map(([c]) => c);
    expect(having((v) => v.hasSiren())).toEqual(withAction('siren', 'siren_heal', 'water_cannon'));
    expect(having((v) => v.hasTurret())).toEqual(withAction('cannon', 'turret'));
    expect(having((v) => v.hasWaterCannon())).toEqual(withAction('water_cannon'));
    expect(having((v) => v.isTrailer())).toEqual(['truck_trailer']);
    expect(having((v) => v.hasTrailerCoupler())).toEqual(['truck']);
    const rail = having((v) => v.isRailVehicle());
    expect(rail).toContain('train');
    expect(having((v) => !v.canBeDamagedByCollision(make('taxi'))).sort()).toEqual([...rail, 'tank'].sort());
  });

  it('プールの容量は最も密度の高いバイオームの 4 倍に余裕 24 を足した数にする', () => {
    /**
     * 密度だけのバイオーム
     * @param carDensity 車の密度
     * @returns バイオーム
     */
    const biome = (carDensity?: number): BiomeDefinition => ({ carDensity }) as BiomeDefinition;
    const base = MAX_TRAFFIC_NPCS + 24;
    expect([VehiclePool.computeMaxPoolCapacity(), VehiclePool.computeMaxPoolCapacity([])]).toEqual([base, base]);
    expect(VehiclePool.computeMaxPoolCapacity([biome(), biome(100.1), biome(50)])).toBe(401 + 24);
  });
});
