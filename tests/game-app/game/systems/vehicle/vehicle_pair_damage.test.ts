import { describe, expect, it } from 'vitest';
import type { VehicleCategory } from '../../../../../src/game-app/game/GameTypes';
import type { VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import type { PlayerEntity } from '../../../../../src/game-app/game/WorldTypes';
import { CRIME_SCORE_WEIGHTS, VEHICLES } from '../../../../../src/game-app/game/constants';
import { KillCause } from '../../../../../src/game-app/game/rules/GameRules';
import {
  applyVehicleQuadrantDamage,
  computeVehiclePedestrianImpactDamage,
  findVehicleTopInList,
  getVehicleDamageStage,
} from '../../../../../src/game-app/game/systems/vehicle/VehicleObbGeometry';
import { car, dot, HALF, person, rotate, setup, TL, TW, type Vec } from '../../../../helpers/game/vehiclePairFixture';

describe('轢いたときのダメージと損傷の段階', () => {
  it('法線方向の速さが 2.5 を超えた分に車の重さを掛け、倒れている相手には 100 を与える', () => {
    for (const category of ['compact', 'bus', 'taxi'] as const) {
      const factor = Math.max(0.85, Math.min(1.4, Math.sqrt(VEHICLES[category].massRatio)));
      const v = { vx: 6, vy: 8, category };
      expect(computeVehiclePedestrianImpactDamage(v, 0.6, 0.8, false)).toBeCloseTo(7.5 * 6.5 * factor, 9);
      expect(computeVehiclePedestrianImpactDamage(v, -0.6, 0.8, false)).toBeCloseTo(0.3 * 6.5 * factor, 9);
      expect(computeVehiclePedestrianImpactDamage(v, 0.6, 0.8, true)).toBe(100);
      expect(computeVehiclePedestrianImpactDamage(v, -0.6, -0.8, true)).toBe(0);
    }
    expect(computeVehiclePedestrianImpactDamage({ vx: 2.5, vy: 0, category: 'taxi' }, 1, 0, true)).toBe(0);
  });

  it.each([
    [{ exploded: true, hp: 0 }, 5],
    [{ hp: 0 }, 4],
    [{ hp: 100, burnGraceTimer: 0.1 }, 4],
    [{ hp: 20 }, 3],
    [{ hp: 20.1 }, 2],
    [{ hp: 45 }, 2],
    [{ hp: 45.1 }, 1],
    [{ hp: 75 }, 1],
    [{ hp: 75.1 }, 0],
    [{ hp: 5, maxHp: Infinity }, 0],
    [{ hp: 5, maxHp: -1 }, 0],
  ])('%o の損傷は段階 %d', (over, stage) => {
    expect(getVehicleDamageStage(car(over))).toBe(stage);
  });

  it('当たった場所の前後左右を損傷に加えて光らせる', () => {
    const angle = 0.7;
    for (const [local, bit] of [
      [[1, -0.4], 1],
      [[1, 0.4], 2],
      [[-1, -0.4], 4],
      [[-1, 0.4], 8],
      [[0.2, -1], 1],
      [[-0.2, 1], 8],
    ] as [Vec, number][]) {
      const v = car({ x: 10, y: -7, angle, damageMask: 16 });
      const p = rotate(local, angle);
      applyVehicleQuadrantDamage(v, 10 + p[0], -7 + p[1]);
      expect([v.damageMask, v.hitFlashTimer]).toEqual([16 | bit, 0.05]);
    }
    // 車体がどちらを向いていても、当たった場所は車体から見た前後左右で決まる
    for (const heading of [0.2, 1.3, 1.8, 2.9, -0.4, -1.4, -2, -2.8]) {
      for (const [local, bit] of [
        [[1.9, 0.8], 2],
        [[1.9, -0.8], 1],
        [[-1.9, 0.8], 8],
        [[-1.9, -0.8], 4],
        [[0.3, 0.8], 2],
        [[-0.3, -0.8], 4],
      ] as [Vec, number][]) {
        const v = car({ x: 10, y: -7, angle: heading });
        const p = rotate(local, heading);
        applyVehicleQuadrantDamage(v, 10 + p[0], -7 + p[1]);
        expect(v.damageMask).toBe(bit);
      }
    }
    const center = car({ x: 10, y: -7 });
    applyVehicleQuadrantDamage(center, 10, -7);
    expect(center.damageMask).toBe(2);
  });

  it('重なっている列車以外の車の、最も高い上面を返す', () => {
    const height = VEHICLES.taxi.heightMeters;
    const low = car({ z: 1 });
    const high = car({ z: 3 });
    expect(findVehicleTopInList(0, 0, 0.4, [])).toBeNull();
    for (const list of [
      [low, high],
      [high, low],
    ]) {
      expect(findVehicleTopInList(0, 0, 0.4, list)).toBeCloseTo(3 + height, 9);
    }
    expect(findVehicleTopInList(0, 0, 0.4, [car({ category: 'train' as VehicleCategory })])).toBeNull();
    expect(findVehicleTopInList(TL + 0.3, 0, 0.4, [low])).toBeCloseTo(1 + height, 9);
    expect(findVehicleTopInList(TL + 0.5, 0, 0.4, [low])).toBeNull();
    // 縁にちょうど触れるだけなら乗っていない。広い範囲で探せば、その分だけ遠くの車も見つかる
    expect(findVehicleTopInList(0, TW + 0.5, 0.5, [low])).toBeNull();
    expect(findVehicleTopInList(TL + 4.9, 0, 5, [low])).toBeCloseTo(1 + height, 9);
    expect(findVehicleTopInList(0, TW + 4.9, 5, [low])).toBeCloseTo(1 + height, 9);
    expect(findVehicleTopInList(0, 40, 0.4, [low])).toBeNull();
    expect(findVehicleTopInList(40, 0, 0.4, [low])).toBeNull();
  });
});

describe('車同士の衝突のダメージ', () => {
  /**
   * 東向きに走る A が前の B に追突する組
   * @param over A に付ける値
   * @param overB B に付ける値
   * @returns A と B
   */
  function rearEnd(over: Partial<VehicleActor> = {}, overB: Partial<VehicleActor> = {}): [VehicleActor, VehicleActor] {
    const a = car({ vx: 10, ...over });
    const b = car({ id: 'b', ...overB });
    b.x = HALF[a.category][0] + HALF[b.category][0] - 0.1;
    return [a, b];
  }

  it('重さの比と車体の強さに応じて減らし、破片を両車の向きへ飛ばす', () => {
    const [a, b] = rearEnd({ z: 1 }, { category: 'bus', z: 2 });
    const { world, resolver } = setup([a, b]);
    resolver.resolveVehicleCollisions();
    const { taxi, bus } = VEHICLES;
    const total = taxi.massRatio + bus.massRatio;
    // 跳ね返った A は法線と逆へ、押された B も自分の外向きの法線と逆へ動くため、向きの係数は下限の 0.25
    const aligned = a.vx > 0 ? 1 : 0.25;
    expect(a.hp).toBeCloseTo(100 - 10 * 0.9 * aligned * (bus.massRatio / total) * taxi.antiStrength, 9);
    expect(b.hp).toBeCloseTo(100 - 10 * 0.9 * 0.25 * (taxi.massRatio / total) * bus.antiStrength, 9);
    const at = { x: expect.closeTo(TL - 0.05, 9), y: expect.closeTo(0, 9) };
    expect(world.recentCollisions).toEqual([{ ...at, speed: 10 }]);
    const mean = (a.vx + b.vx) / 2;
    const debris = { ...at, vy: expect.closeTo(0, 9), kind: 'crash_debris', impact: 10 };
    expect(world.recentSparks).toEqual([
      { ...debris, vx: expect.closeTo(mean - 5, 9), paintHex: taxi.colorHex, z: 1 },
      { ...debris, vx: expect.closeTo(mean + 5, 9), paintHex: bus.colorHex, z: 2 },
    ]);
  });

  it('斜めの衝突では、進む向きと当たった向きの一致度で減らす', () => {
    const angle = 0.8;
    const dir = rotate([1, 0], angle);
    const side = rotate([0, 1], angle);
    const a = car({ angle, vx: dir[0] * 10 + side[0] * 7, vy: dir[1] * 10 + side[1] * 7 });
    const b = car({ id: 'b', category: 'bus', angle });
    const gap = TL + HALF.bus[0] - 0.05;
    // 止まっている B が動き出す分も含めて、衝突後の速度から向きの係数を求める
    Object.assign(b, { x: dir[0] * gap, y: dir[1] * gap, vx: -dir[0] * 30, vy: -dir[1] * 30 });
    const { world, resolver } = setup([a, b]);
    resolver.resolveVehicleCollisions();
    /**
     * 向きの係数
     * @param v 車両
     * @param n 外向きの法線
     * @returns 0.25 以上の係数
     */
    const align = (v: VehicleActor, n: Vec): number => Math.max(0.25, dot([v.vx, v.vy], n) / Math.hypot(v.vx, v.vy));
    const { taxi, bus } = VEHICLES;
    const total = taxi.massRatio + bus.massRatio;
    const back: Vec = [-dir[0], -dir[1]];
    expect(align(b, back)).toBeGreaterThan(0.3);
    expect(align(b, back)).toBeLessThan(1);
    expect(a.hp).toBeCloseTo(100 - 36 * align(a, dir) * (bus.massRatio / total) * taxi.antiStrength, 6);
    expect(b.hp).toBeCloseTo(100 - 36 * align(b, back) * (taxi.massRatio / total) * bus.antiStrength, 6);
    const [spark] = world.recentSparks as { vx: number; vy: number }[];
    expect(spark.vx).toBeCloseTo((a.vx + b.vx) / 2 - dir[0] * 20, 6);
    expect(spark.vy).toBeCloseTo((a.vy + b.vy) / 2 - dir[1] * 20, 6);
  });

  it('近づく速さが 3 以下、または片方が爆発済みならダメージを与えない', () => {
    for (const [over, overB, collisions] of [
      [{ vx: 3 }, {}, 0],
      [{ exploded: true }, {}, 1],
      [{}, { exploded: true }, 1],
    ] as [Partial<VehicleActor>, Partial<VehicleActor>, number][]) {
      const [a, b] = rearEnd(over, overB);
      const { world, resolver } = setup([a, b]);
      resolver.resolveVehicleCollisions();
      expect([a.hp, b.hp, world.recentCollisions.length, world.recentSparks.length]).toEqual([100, 100, collisions, 0]);
    }
  });

  it('同じ組は左右が入れ替わっても 0.25 秒が過ぎるまで重ねてダメージを受けない', () => {
    const [a, b] = rearEnd();
    const { resolver } = setup([a, b]);
    resolver.resolveVehicleCollisions();
    const hits: number[] = [];
    for (let tick = 1; tick <= 20; tick++) {
      const before = a.hp;
      const flip = tick % 2 ? 1 : -1;
      Object.assign(a, { x: 0, y: 0, vx: 10 * flip, vy: 0, omega: 0 });
      Object.assign(b, { x: flip * (2 * TL - 0.1), y: 0, vx: 0, vy: 0, omega: 0 });
      resolver.resolveVehicleCollisions();
      if (a.hp < before) hits.push(tick);
    }
    expect(hits).toEqual([16]);
  });

  it('戦車は相手だけを壊し、戦車同士では減らない', () => {
    for (const [first, second, hpA, hpB] of [
      ['tank', 'taxi', 100, 0],
      ['taxi', 'tank', 0, 100],
      ['tank', 'tank', 100, 100],
    ] as [VehicleCategory, VehicleCategory, number, number][]) {
      const [a, b] = rearEnd({ category: first }, { category: second });
      setup([a, b]).resolver.resolveVehicleCollisions();
      expect([a.hp, b.hp]).toEqual([hpA, hpB]);
    }
  });
});

describe('車の爆発', () => {
  it('状態を残骸に切り替え、1 回だけ通知と爆発を起こす', () => {
    const v = car({
      x: 1,
      y: 2,
      z: 3,
      chainExplosionTimer: 1,
      bombTimer: 1,
      burnGraceTimer: 1,
      isSmoking: true,
      isBurning: true,
      onFire: true,
      honking: true,
      sirenActive: true,
    });
    const { world, resolver } = setup([v]);
    resolver.explodeVehicle(v);
    resolver.explodeVehicle(v);
    expect(v).toMatchObject({
      exploded: true,
      wreckTimer: 20,
      chainExplosionTimer: 0,
      bombTimer: 0,
      burnGraceTimer: 0,
      isSmoking: false,
      isBurning: false,
      onFire: false,
      honking: false,
      sirenActive: false,
      hp: 0,
    });
    expect(world.npcManager.handleVehicleExploded.mock.calls).toEqual([[v]]);
    expect(world.triggerExplosionEvent.mock.calls).toEqual([
      [1, 2, 'EXPLODE_NORMAL', 120, null, KillCause.WEAPON, 3, undefined, 'vehicle_explosion'],
    ]);
    expect([world.damagePlayer.mock.calls.length, world.addCrimeScore.mock.calls.length]).toEqual([0, 0]);
  });

  it('規模と車種から爆発の種類と死因を決める', () => {
    /**
     * 爆発の種類・死因・名前
     * @param category 車種
     * @param args 規模と、車爆弾として扱うか
     * @returns 種類・死因・名前
     */
    const blast = (
      category: VehicleCategory,
      ...args: [('EXPLODE_NORMAL' | 'EXPLODE_LARGE')?, boolean?]
    ): unknown[] => {
      const { world, resolver } = setup();
      resolver.explodeVehicle(car({ category }), args[0], null, args[1]);
      const call = world.triggerExplosionEvent.mock.calls[0];
      return [call[2], call[5], call[8]];
    };
    const bomb = ['EXPLODE_LARGE', KillCause.CAR_BOMB, 'car_bomb'];
    const large = ['EXPLODE_LARGE', KillCause.WEAPON, 'vehicle_explosion'];
    expect(blast('taxi', 'EXPLODE_LARGE')).toEqual(bomb);
    expect(blast('taxi', 'EXPLODE_LARGE', false)).toEqual(large);
    expect(blast('taxi', 'EXPLODE_NORMAL', true)).toEqual(['EXPLODE_NORMAL', KillCause.CAR_BOMB, 'car_bomb']);
    expect([blast('tank'), blast('truck')]).toEqual([large, large]);
  });

  it('犯人の罪は壊した車種で決まり、自分の車・犯人不明・警察なしの試合では数えない', () => {
    const w = CRIME_SCORE_WEIGHTS;
    /**
     * 加算された罪
     * @param category 車種
     * @param attacker 攻撃者
     * @param over 車に付ける値
     * @param copsEnabled 警察が居る試合か
     * @returns 罪を加える呼び出し
     */
    const crimes = (category: VehicleCategory, attacker: string | null, over = {}, copsEnabled = true): unknown[][] => {
      const { world, resolver } = setup();
      world.rules.config.copsEnabled = copsEnabled;
      resolver.explodeVehicle(car({ category, x: 7, y: 8, ...over }), undefined, attacker);
      return world.addCrimeScore.mock.calls;
    };
    for (const [category, score] of [
      ['taxi', w.civilianVehicleExplode],
      ['police', w.policeCarExplode],
      ['swat', w.swatVehicleExplode],
      ['agent_car', w.agentVehicleExplode],
      ['tank', w.militaryVehicleExplode],
      ['apc', w.militaryVehicleExplode],
      ['land_roamer', w.militaryVehicleExplode],
      ['armed_land_roamer', w.militaryVehicleExplode],
    ] as [VehicleCategory, number][]) {
      expect(crimes(category, 'k')).toEqual([['k', score, 7, 8]]);
    }
    expect(crimes('taxi', null, { lastDamageBy: 'q' })).toEqual([['q', w.civilianVehicleExplode, 7, 8]]);
    expect(crimes('taxi', 'k', { lastDamageBy: 'q' })[0][0]).toBe('k');
    expect(crimes('taxi', 'k', { driverId: 'k' })).toEqual([]);
    expect(crimes('taxi', 'k', {}, false)).toEqual([]);
  });

  it('生きている運転手は無敵や防具によらず焼け死に、犯人が居なければ自滅にする', () => {
    /**
     * 運転手を乗せて爆発させる
     * @param attacker 攻撃者
     * @param over 運転手に付ける値
     * @returns 運転手・ダメージの呼び出し・爆発の犯人
     */
    const kill = (attacker: string | null, over: Partial<PlayerEntity> = {}) => {
      const driver = person({ id: 'd', invulnTimer: 5, armor: 50, ...over });
      const { world, resolver } = setup([], [driver]);
      resolver.explodeVehicle(car({ driverId: 'd' }), undefined, attacker);
      return { driver, hits: world.damagePlayer.mock.calls, culprit: world.triggerExplosionEvent.mock.calls[0][4] };
    };
    const byOther = kill('k');
    expect(byOther.driver).toMatchObject({ invulnTimer: 0, armor: 0, isCharred: true });
    expect([byOther.hits, byOther.culprit]).toEqual([[['d', 999, 'k', KillCause.WEAPON, 'vehicle_explosion']], 'k']);
    const suicide = [['d', 999, 'd', KillCause.SUICIDE_OR_COP, 'vehicle_explosion']];
    for (const attacker of [null, 'd']) {
      const r = kill(attacker);
      expect([r.hits, r.culprit]).toEqual([suicide, 'd']);
    }
    const dead = kill('k', { alive: false });
    expect([dead.hits, dead.driver.armor]).toEqual([[], 50]);
    const { world, resolver } = setup();
    expect(() => resolver.explodeVehicle(car({ driverId: 'gone' }))).not.toThrow();
    expect(world.damagePlayer).not.toHaveBeenCalled();
  });
});
