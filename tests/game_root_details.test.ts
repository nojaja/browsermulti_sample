import { describe, expect, it } from 'vitest';
import { createKnockableProp } from '../src/domain/props/knockableProps';
import type { BiomeDefinition } from '../src/domain/schema/mapSchema';
import { MAX_TRAFFIC_NPCS } from '../src/game-app/game/config/npcConfig';
import { VEHICLES } from '../src/game-app/game/constants';
import type { VehicleCategory } from '../src/game-app/game/GameTypes';
import { KnockablePropSystem, type KnockingVehicle } from '../src/game-app/game/KnockablePropSystem';
import {
  type CombatantState,
  KillCause,
  type MatchConfig,
  MatchRulesEngine,
} from '../src/game-app/game/rules/GameRules';
import { formatKillMessage } from '../src/game-app/game/rules/KillMessageFormatter';
import { computeDefaultVariantIndex, createVehicleActor, type VehicleActor } from '../src/game-app/game/VehicleActor';
import { VehiclePool } from '../src/game-app/game/VehiclePool';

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

  it('タクシーの色は番号か ID から決め、他の車は 0 番にする', () => {
    expect([0, 1, 2, 3, -4, 5.9].map((n) => computeDefaultVariantIndex('taxi', 'x', n))).toEqual([0, 1, 2, 0, 1, 2]);
    expect(computeDefaultVariantIndex('bus', 'x', 2)).toBe(0);
    // FNV-1a の剰余
    const byId = ['', 'a', 'b', 'c', 'ab'].map((id) => computeDefaultVariantIndex('taxi', id));
    expect(byId).toEqual(['', 'a', 'b', 'c', 'ab'].map((id) => computeDefaultVariantIndex('taxi', id, Number.NaN)));
    expect(byId).toEqual([2166136261, 3826002220, 3876335077, 3859557458, 1294271946].map((h) => h % 3));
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

describe('キルの文面', () => {
  it.each([
    ['A', 'B', KillCause.WEAPON, undefined, 'Aが武器でBを倒した'],
    ['A', 'B', KillCause.WEAPON, 'unknown', 'Aが武器でBを倒した'],
    ['A', 'B', KillCause.VEHICLE_RAM, undefined, 'Aが車でBをはね飛ばした'],
    ['A', 'B', KillCause.CAR_BOMB, undefined, 'Aが車載爆弾でBを爆死させた'],
    ['A', 'B', KillCause.VEHICLE_RAM, 'pistol', 'AがピストルでBを打ち抜いた'],
    ['A', 'B', KillCause.SUICIDE_OR_COP, undefined, 'Bが警察に倒された'],
    [null, 'B', KillCause.WEAPON, undefined, 'Bが警察に倒された'],
    [null, 'B', KillCause.WEAPON, 'pistol', '警察がピストルでBを打ち抜いた'],
    [null, 'B', KillCause.SUICIDE_OR_COP, 'water', 'Bが水中に落ちて溺死した'],
    ['A', 'B', KillCause.WEAPON, 'suicide', 'Bが自滅した'],
    ['B', 'B', KillCause.WEAPON, undefined, 'Bが自滅した'],
    ['B', 'B', KillCause.SUICIDE_OR_COP, 'cop', 'Bが自滅した'],
    ['B', 'B', KillCause.WEAPON, 'grenade', 'Bが手榴弾でBを爆破した'],
    ['$&', '$1', KillCause.WEAPON, undefined, '$&が武器で$1を倒した'],
  ])('%s → %s（%s・%s）は「%s」', (attackerName, victimName, cause, detail, expected) => {
    expect(formatKillMessage({ attackerName, victimName, cause, detail })).toBe(expected);
  });
});

/**
 * 参加者 2 人の試合を作る（A に鬼の印を付けておく）
 * @param config 設定
 * @param over A に付ける値
 * @returns 試合と参加者
 */
function match(config: Partial<MatchConfig>, over: Partial<CombatantState> = {}) {
  const zero = { isBot: false, score: 0, kills: 0, deaths: 0, tagTimeSec: 0, isTagTarget: false };
  const a: CombatantState = { ...zero, id: 'a', name: 'A', ...over };
  const b: CombatantState = { ...zero, id: 'b', name: 'B' };
  const base = { mode: 'frag', mapId: 'm', targetValue: 0, timeLimitSec: 0, copsEnabled: true, maxWantedLevel: 6 };
  return { rules: new MatchRulesEngine({ ...base, ...config } as MatchConfig, [a, b]), a, b };
}

describe('試合の集計の細部', () => {
  it('鬼ごっこ以外では鬼の印があっても時間を数えず、鬼も移さない', () => {
    const { rules, a, b } = match({ mode: 'frag' }, { isTagTarget: true });
    rules.tick(5);
    expect(a.tagTimeSec).toBe(0);
    rules.recordKill('b', 'a', KillCause.WEAPON);
    rules.recordKill(null, 'a', KillCause.SUICIDE_OR_COP, 'water');
    expect([a.isTagTarget, b.isTagTarget]).toEqual([true, false]);
    expect(rules.killFeed.map((f) => f.message)).toEqual(['Aが水中に落ちて溺死した', 'Bが武器でAを倒した']);
  });

  it('鬼ごっこで鬼以外が自滅しても鬼は変わらず、警察に倒された鬼は交代する', () => {
    const { rules, a, b } = match({ mode: 'tag' });
    rules.recordKill('b', 'b', KillCause.WEAPON);
    expect([a.isTagTarget, b.isTagTarget]).toEqual([true, false]);
    rules.recordKill(null, 'a', KillCause.SUICIDE_OR_COP);
    expect([a.isTagTarget, b.isTagTarget]).toEqual([false, true]);
    expect(rules.killFeed.map((f) => f.message)).toEqual(['Aが警察に倒された', 'Bが自滅した']);
  });

  it('0 点の加算では、既に目標に届いていても決着させない', () => {
    const { rules } = match({ mode: 'points', targetValue: 10 }, { score: 10 });
    rules.addActionPoints('a', 0);
    expect(rules.isFinished()).toBe(false);
    rules.addActionPoints('a', 1);
    expect(rules.getWinner()?.id).toBe('a');
  });

  it('自滅では持ち点の半分を失い、マイナスの持ち点は変えない', () => {
    for (const [score, after] of [
      [9, 5],
      [1, 1],
      [-7, -7],
    ]) {
      const { rules, a } = match({}, { score });
      rules.recordKill('a', 'a', KillCause.WEAPON);
      expect([a.score, a.kills, a.deaths]).toEqual([after, -1, 1]);
    }
  });
});

/**
 * 配置物に当てる車両
 * @param over 上書きする値
 * @returns 長さ 4m・幅 2m で東へ 10m/s で走る車両
 */
function knocker(over: Partial<KnockingVehicle> = {}): KnockingVehicle {
  return {
    x: 0,
    y: 0,
    z: 0,
    angle: 0,
    vx: 10,
    vy: 0,
    isAlive: true,
    spec: { lengthMeters: 4, widthMeters: 2 },
    /**
     * 軌道車両か
     * @returns 常に false
     */
    isRailVehicle: () => false,
    ...over,
  };
}

/**
 * どこも見えていない
 * @returns 常に true
 */
const hidden = (): boolean => true;

/**
 * コーンを並べ、車両を 1 回当てる
 * @param at コーンの位置
 * @param v 車両
 * @param ground 地面の高さ
 * @returns 飛んだコーンの番号
 */
function hitCones(at: [number, number][], v: KnockingVehicle, ground = 0): number[] {
  const sys = new KnockablePropSystem(
    at.map(([x, y], i) => createKnockableProp(i, 'cone', x, y, 0)),
    () => ground,
  );
  sys.step(0, [v], hidden);
  return sys.props.filter((p) => p.state !== 'home').map((p) => p.index);
}

describe('吹き飛ばせる配置物の探し方', () => {
  it('格子の境目や負の座標でも、触れているものだけを飛ばす', () => {
    for (const cx of [-8, 0, 8, 100]) {
      for (const cy of [-16, 0, 24]) {
        for (const angle of [0, Math.PI / 2]) {
          const [dx, dy] = angle === 0 ? [2, 1] : [1, 2];
          const at: [number, number][] = [
            [cx + dx, cy],
            [cx - dx, cy],
            [cx, cy + dy],
            [cx, cy - dy],
            [cx + dx + 1, cy],
            [cx, cy - dy - 1],
            [cx + 64, cy],
            [cx, cy + 64],
          ];
          expect(hitCones(at, knocker({ x: cx, y: cy, angle }))).toEqual([0, 1, 2, 3]);
        }
      }
    }
  });

  it('壊れた車・軌道車両・1m/s 未満の車では飛ばず、縦横どちらの速さでも飛ぶ', () => {
    const cone: [number, number][] = [[2, 0]];
    expect(hitCones(cone, knocker({ isAlive: false }))).toEqual([]);
    expect(hitCones(cone, knocker({ isRailVehicle: hidden }))).toEqual([]);
    expect(hitCones(cone, knocker({ vx: 0.99 }))).toEqual([]);
    expect(hitCones(cone, knocker({ vx: 1 }))).toEqual([0]);
    expect(hitCones(cone, knocker({ vx: 0.9, vy: -0.9 }))).toEqual([0]);
  });

  it('地面との高さの差が 2m ちょうどまでなら当たる', () => {
    const cone: [number, number][] = [[2, 0]];
    expect([9, 7, 5, 9.1, 4.9].map((z) => hitCones(cone, knocker({ z }), 7).length)).toEqual([1, 1, 1, 0, 0]);
  });

  it('1.5m より高く浮いた配置物には当たらず、動いた先のものには当たる', () => {
    const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 2, 0, 0)], () => 0);
    const [cone] = sys.props;
    sys.step(0, [knocker()], hidden);
    for (const [lift, moved] of [
      [1.51, false],
      [1.5, true],
    ] as const) {
      Object.assign(cone, { x: 300, y: 300, lift, vx: 0, vy: 0, vz: 0, cooldown: 0, state: 'moving' });
      sys.step(0, [knocker({ x: 299, y: 300 })], hidden);
      expect(cone.vx > 0).toBe(moved);
    }
  });

  it('1 回に進めるのは 0.05 秒までで、地形の無いマップには何も置かない', () => {
    const sys = new KnockablePropSystem([createKnockableProp(0, 'cone', 2, 0, 0)], () => 0);
    sys.step(0, [knocker()], hidden);
    const { x, vx } = sys.props[0];
    sys.step(10, [], hidden);
    expect(sys.props[0].x).toBeCloseTo(x + vx * 0.05, 9);
    const empty = { terrainCells: [] } as unknown as Parameters<typeof KnockablePropSystem.fromProject>[0];
    for (const project of [null, undefined, empty]) {
      const none = KnockablePropSystem.fromProject(project);
      expect(none.props).toEqual([]);
      expect(() => none.step(1, [knocker()], hidden)).not.toThrow();
    }
  });
});
