import { describe, expect, it, vi } from 'vitest';
import { GameRandom } from '../../../../../src/game-app/game/GameRandom';
import type { VehicleCategory } from '../../../../../src/game-app/game/GameTypes';
import type { VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import type { PlayerEntity } from '../../../../../src/game-app/game/WorldTypes';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { KillCause } from '../../../../../src/game-app/game/rules/GameRules';
import { computeInitialTrailerPose } from '../../../../../src/game-app/game/systems/vehicle/TrailerArticulation';
import {
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  isVehicleObbWithinDist,
} from '../../../../../src/game-app/game/systems/vehicle/VehicleObbGeometry';
import { car, dot, HALF, person, rotate, setup, TL, TW, type Vec } from '../../../../helpers/game/vehiclePairFixture';

/**
 * 車両の 4 隅
 * @param v 車両
 * @returns 4 隅の位置
 */
function cornersOf(v: VehicleActor): Vec[] {
  const [l, w] = HALF[v.category];
  return (
    [
      [l, w],
      [l, -w],
      [-l, -w],
      [-l, w],
    ] as Vec[]
  ).map((c) => {
    const [x, y] = rotate(c, v.angle);
    return [v.x + x, v.y + y];
  });
}

/** 重なりの深さと法線 */
interface Overlap {
  depth: number;
  n: Vec;
}

/**
 * 頂点の、ある向きへの投影の最大値
 * @param points 頂点
 * @param n 向き
 * @returns 最大値
 */
function reach(points: Vec[], n: Vec): number {
  return Math.max(...points.map((c) => dot(c, n)));
}

/**
 * 最も浅い重なり（同じ深さなら先のもの）
 * @param list 重なりの候補
 * @returns 最も浅い重なり
 */
function shallowest(list: Overlap[]): Overlap {
  return list.reduce((p, q) => (q.depth < p.depth - 1e-12 ? q : p));
}

/**
 * 相対速度を考慮して押し戻す向きを選ぶ
 * @param found 各軸の重なり
 * @param rel 相対速度
 * @returns 選んだ重なり
 */
function chooseOverlap(found: Overlap[], rel: Vec): Overlap {
  const nearest = shallowest(found);
  const facing = found.filter((f) => dot(rel, f.n) > 0.5);
  if (facing.length === 0) return nearest;
  const approach = shallowest(facing);
  return approach.depth <= nearest.depth * 1.8 ? approach : nearest;
}

/**
 * 頂点の投影だけで求めた車両同士の重なり（実装とは別の求め方）
 * @param a 車両A
 * @param b 車両B
 * @param rel 相対速度
 * @returns 重なりの深さ・法線・接触点（離れていれば null）
 */
function referenceOverlap(a: VehicleActor, b: VehicleActor, rel: Vec): (Overlap & { at: Vec }) | null {
  const [ca, cb] = [cornersOf(a), cornersOf(b)];
  const found = [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2].map((rad): Overlap => {
    const axis = rotate([1, 0], rad);
    const back: Vec = [-axis[0], -axis[1]];
    const ahead = dot([b.x - a.x, b.y - a.y], axis) >= 0;
    return {
      depth: ahead ? reach(ca, axis) + reach(cb, back) : reach(ca, back) + reach(cb, axis),
      n: ahead ? axis : back,
    };
  });
  if (found.some((f) => f.depth <= 0)) return null;
  const best = chooseOverlap(found, rel);
  const back: Vec = [-best.n[0], -best.n[1]];
  const points = [
    ...ca.filter((c) => reach(ca, best.n) - dot(c, best.n) < 0.25),
    ...cb.filter((c) => reach(cb, back) - dot(c, back) < 0.25),
  ];
  const sum = points.reduce((t, c): Vec => [t[0] + c[0], t[1] + c[1]], [0, 0] as Vec);
  return { ...best, at: [sum[0] / points.length, sum[1] / points.length] };
}

/**
 * 近くに居る 2 台を乱数で作る
 * @param rng 乱数
 * @param i 番号（車種の組み合わせを変える）
 * @param speed 速さの成分の上限
 * @returns A と B
 */
function rollPair(rng: GameRandom, i: number, speed: number): [VehicleActor, VehicleActor] {
  const categories: VehicleCategory[] = ['taxi', 'compact', 'bus', 'police'];
  /**
   * 範囲内の乱数
   * @param range 絶対値の上限
   * @returns -range〜range
   */
  const rand = (range: number): number => (rng.next() * 2 - 1) * range;
  const [x, y] = [rand(40), rand(40)];
  /**
   * 向きと運動を乱数で決める
   * @returns 向きと運動
   */
  const roll = () => ({ angle: rand(3), vx: rand(speed), vy: rand(speed), omega: rand(2) });
  return [
    car({ category: categories[i % 4], x, y, ...roll() }),
    car({ id: 'b', category: categories[(i >> 2) % 4], x: x + rand(4), y: y + rand(4), ...roll() }),
  ];
}

/** 車の運動の状態 */
type Motion = Pick<VehicleActor, 'x' | 'y' | 'vx' | 'vy' | 'omega'>;

/**
 * 外積
 * @param p ベクトル
 * @param q ベクトル
 * @returns 外積の大きさ（符号付き）
 */
function cross(p: Vec, q: Vec): number {
  return p[0] * q[1] - p[1] * q[0];
}

/** 接触点から見た剛体 */
interface Body {
  mass: number;
  inertia: number;
  r: Vec;
  vel: Vec;
}

/**
 * 反発 0.4・摩擦 0.3 の衝突で B が受ける力積
 * @param bodies A と B
 * @param n 法線（A → B）
 * @returns 力積
 */
function referenceImpulse(bodies: [Body, Body], n: Vec): Vec {
  const t: Vec = [-n[1], n[0]];
  const rel: Vec = [bodies[1].vel[0] - bodies[0].vel[0], bodies[1].vel[1] - bodies[0].vel[1]];
  /**
   * 軸方向の有効質量の逆数
   * @param axis 軸
   * @returns 有効質量の逆数
   */
  const resist = (axis: Vec): number => bodies.reduce((s, m) => s + 1 / m.mass + cross(m.r, axis) ** 2 / m.inertia, 0);
  const vn = dot(rel, n);
  if (vn >= -0.05) return [0, 0];
  const jn = (-1.4 * vn) / resist(n);
  const jt = Math.max(-0.3 * jn, Math.min(0.3 * jn, -dot(rel, t) / resist(t)));
  return [jn * n[0] + jt * t[0], jn * n[1] + jt * t[1]];
}

/**
 * 2 台の衝突後の状態を剛体の式から求める（実装とは別の書き方）
 * @param a 車両A
 * @param b 車両B
 * @param mult 質量の倍率
 * @returns 衝突後の A と B の状態
 */
function referenceImpact(a: VehicleActor, b: VehicleActor, mult: Vec = [1, 1]): [Motion, Motion] {
  const hit = referenceOverlap(a, b, [a.vx - b.vx, a.vy - b.vy]);
  if (!hit) throw new Error('重なっていない');
  const { n, at } = hit;
  const masses = [a, b].map((v, i) => VEHICLES[v.category].massRatio * mult[i]);
  const push = (Math.max(hit.depth - 0.01, 0) * 0.8) / (1 / masses[0] + 1 / masses[1]);
  const [ma, mb] = [a, b].map((v, i) => {
    const mass = masses[i];
    const side = i * 2 - 1;
    const { lengthMeters: l, widthMeters: w } = VEHICLES[v.category];
    const pos: Vec = [v.x + (side * n[0] * push) / mass, v.y + (side * n[1] * push) / mass];
    const r: Vec = [at[0] - pos[0], at[1] - pos[1]];
    const vel: Vec = [v.vx - v.omega * r[1], v.vy + v.omega * r[0]];
    return { v, side, mass, inertia: (mass * (l * l + w * w)) / 12, pos, r, vel };
  });
  const j = referenceImpulse([ma, mb], n);
  /**
   * 力積を加えた後の状態
   * @param m 剛体
   * @returns 運動の状態
   */
  const after = (m: typeof ma): Motion => ({
    x: m.pos[0],
    y: m.pos[1],
    vx: m.v.vx + (m.side * j[0]) / m.mass,
    vy: m.v.vy + (m.side * j[1]) / m.mass,
    omega: m.v.omega + (m.side * cross(m.r, j)) / m.inertia,
  });
  return [after(ma), after(mb)];
}

/**
 * 運動の状態だけを取り出す
 * @param v 車両
 * @returns 運動の状態
 */
function motionOf(v: VehicleActor): Motion {
  const { x, y, vx, vy, omega } = v;
  return { x, y, vx, vy, omega };
}

/**
 * 運動の状態を誤差を許して比べる形にする
 * @param m 運動の状態
 * @returns 比較用の値
 */
function near(m: Motion): Record<string, unknown> {
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, expect.closeTo(v, 7)]));
}

/** 電動キックボードの乗員の突き落としの条件 */
interface StrikeCase {
  /** 並ぶ向き（タクシーからキックボードへ） */
  heading: number;
  /** タクシーの速度（並ぶ向き・左向き） */
  taxi: Vec;
  /** キックボードの速度（並ぶ向き・左向き） */
  board?: Vec;
  /** 乗員がプレイヤーなら、はねられない猶予の残り [秒] */
  grace?: number;
  exploded?: boolean;
}

/**
 * タクシーの前に触れているキックボードを置いて、衝突を解決する
 * @param c 条件
 * @returns 降ろされた記録と乗員
 */
function strikeKickboard(c: StrikeCase) {
  const [vx, vy] = rotate(c.taxi, c.heading);
  const [bvx, bvy] = rotate(c.board ?? [0, 0], c.heading);
  const [x, y] = rotate([TL + HALF.kickboard[0] - 0.05, 0], c.heading);
  const taxi = car({ id: 't', angle: c.heading, vx, vy });
  const board = car({ id: 'k', category: 'kickboard', angle: c.heading, x, y, vx: bvx, vy: bvy, driverId: 'p' });
  board.exploded = c.exploded ?? false;
  const rider = person({ vehicleId: 'k', vehicleRamCooldown: c.grace ?? 0 });
  const { world, resolver } = setup([taxi, board], c.grace === undefined ? [] : [rider]);
  const forceExitVehicle = vi.fn();
  const knockOffRider = vi.fn();
  Object.assign(world, { forceExitVehicle });
  Object.assign(world.npcManager, { knockOffRider });
  resolver.resolveVehicleCollisions();
  return { board, rider, forced: forceExitVehicle.mock.calls, npc: knockOffRider.mock.calls };
}

describe('車両の箱と円の接触', () => {
  it('外側では最も近い面からの距離と外向きの法線を返す', () => {
    const angle = 0.6;
    const v = car({ x: 3, y: -2, angle });
    for (const [local, normal, dist] of [
      [[TL + 0.3, 0.2], [1, 0], 0.3],
      [[-TL - 0.3, 0.2], [-1, 0], 0.3],
      [[0.4, TW + 0.2], [0, 1], 0.2],
      [[0.4, -TW - 0.2], [0, -1], 0.2],
      [[TL + 0.3, TW + 0.4], [0.6, 0.8], 0.5],
    ] as [Vec, Vec, number][]) {
      const p = rotate(local, angle);
      const n = rotate(normal, angle);
      for (const radius of [0.6, 0.1]) {
        const c = computeVehicleObbContact(3 + p[0], -2 + p[1], radius, v);
        expect(c.hit).toBe(radius > dist);
        expect(c.surfaceDist).toBeCloseTo(dist, 9);
        expect(c.penetration).toBeCloseTo(Math.max(0, radius - dist), 9);
        expect([c.nx, c.ny, c.damageNx, c.damageNy]).toEqual([n[0], n[1], n[0], n[1]].map((e) => expect.closeTo(e, 9)));
      }
      expect(isVehicleObbWithinDist(3 + p[0], -2 + p[1], v, dist + 1e-6)).toBe(true);
      expect(isVehicleObbWithinDist(3 + p[0], -2 + p[1], v, dist - 1e-6)).toBe(false);
    }
    // ちょうど触れる距離: 円は当たりにせず、距離の判定は含める
    expect(computeVehicleObbContact(0, TW + 0.5, 0.5, car()).hit).toBe(false);
    expect(isVehicleObbWithinDist(0, TW + 0.5, car(), 0.5)).toBe(true);
  });

  it('内側では近い面へ押し出し、当たりの向きは車体の比率で決める', () => {
    const angle = -0.9;
    const v = car({ angle });
    for (const [local, normal, depth] of [
      [[TL - 0.1, 0.2], [1, 0], 0.1],
      [[-TL + 0.1, 0.2], [-1, 0], 0.1],
      [[0.3, TW - 0.1], [0, 1], 0.1],
      [[0.3, -TW + 0.1], [0, -1], 0.1],
    ] as [Vec, Vec, number][]) {
      const p = rotate(local, angle);
      const n = rotate(normal, angle);
      const scaled: Vec = [local[0] / TL, local[1] / TW];
      const len = Math.hypot(...scaled);
      const d = rotate([scaled[0] / len, scaled[1] / len], angle);
      const c = computeVehicleObbContact(p[0], p[1], 0.4, v);
      expect([c.hit, c.surfaceDist]).toEqual([true, 0]);
      expect(c.penetration).toBeCloseTo(depth + 0.4, 9);
      expect([c.nx, c.ny, c.damageNx, c.damageNy]).toEqual([...n, ...d].map((e) => expect.closeTo(e, 9)));
    }
    // 中心ちょうどでは横（+Y）へ出す
    const center = computeVehicleObbContact(0, 0, 0.4, car());
    expect([center.nx, center.ny, center.damageNx, center.damageNy]).toEqual([0, 1, 0, 1]);
    // 大きさのない円は内側でも当たらない
    expect(computeVehicleObbContact(0, 0, 0, car())).toMatchObject({ hit: false, nx: 0, ny: 0, penetration: 0 });
  });
});

describe('車両の箱同士の重なり', () => {
  it('頂点の投影から求めた深さ・法線・接触点と一致する', () => {
    const rng = new GameRandom(20261223);
    let hits = 0;
    for (let i = 0; i < 600; i++) {
      const [a, b] = rollPair(rng, i, [0, 0.5, 15][i % 3]);
      const rel: Vec = [a.vx - b.vx, a.vy - b.vy];
      const ref = referenceOverlap(a, b, rel);
      const [depth, nx, ny, cx, cy] = ref ? [ref.depth, ...ref.n, ...ref.at] : [0, 0, 0, 0, 0];
      hits += Number(ref !== null);
      expect(computeVehicleObbObbCollision(a, b, ...rel)).toEqual({
        hit: ref !== null,
        nx: expect.closeTo(nx, 8),
        ny: expect.closeTo(ny, 8),
        penetration: expect.closeTo(depth, 8),
        contactX: expect.closeTo(cx, 8),
        contactY: expect.closeTo(cy, 8),
      });
    }
    expect(hits).toBeGreaterThan(200);
    expect(hits).toBeLessThan(550);
  });

  it('ちょうど接しているだけなら離れている扱いにし、中心が同じなら車の前後を法線にしない', () => {
    expect(computeVehicleObbObbCollision(car(), car({ x: 2 * TL })).hit).toBe(false);
    // 隅だけが触れる斜めの並び（中心どうしは車体の長さより離れている）でも当たる
    // 近づく速さがちょうど 0.5 では、近づく向きを優先しない（浅い横向きへ押し出す）
    const overlapping = car({ x: 2 * TL - 0.15, y: 2 * TW - 0.1 });
    expect(computeVehicleObbObbCollision(car(), overlapping, 0.5, 0).ny).toBeCloseTo(1, 9);
    expect(computeVehicleObbObbCollision(car(), overlapping, 0.51, 0).nx).toBeCloseTo(1, 9);
    for (const [sx, sy] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const corner = car({ x: sx * (2 * TL - 0.05), y: sy * (2 * TW - 0.05) });
      expect(computeVehicleObbObbCollision(car(), corner).penetration).toBeCloseTo(0.05);
    }
    const same = computeVehicleObbObbCollision(car(), car());
    expect([same.hit, same.penetration]).toEqual([true, expect.closeTo(2 * TW, 9)]);
    expect(Math.abs(same.ny)).toBeCloseTo(1, 9);
  });
});

describe('車とプレイヤーの接触', () => {
  const top = VEHICLES.taxi.heightMeters;

  it('速い車に当たると外へ押し出し、ダメージを与えて 0.6m 跳ね、0.45 秒は重ねて受けない', () => {
    const angle = 0.5;
    const [ux, uy] = rotate([1, 0], angle);
    const at = rotate([TL + 0.1, 0], angle);
    const v = car({ x: 5, y: 6, angle, vx: ux * 10, vy: uy * 10, driverId: 'd' });
    const p = person({ x: 5 + at[0], y: 6 + at[1] });
    const { world, resolver } = setup([v], [p]);
    resolver.resolveVehiclePlayerRamming(v);
    const mass = Math.max(0.85, Math.min(1.4, Math.sqrt(VEHICLES.taxi.massRatio)));
    expect(world.damagePlayer.mock.calls).toEqual([
      ['p', expect.closeTo(7.5 * 6.5 * mass, 6), 'd', KillCause.VEHICLE_RAM, 'vehicle_ram'],
    ]);
    const touch = TL + 0.4;
    expect(world.recentVehicleRunOvers).toEqual([
      { x: expect.closeTo(5 + ux * touch, 6), y: expect.closeTo(6 + uy * touch, 6), speed: expect.closeTo(10, 9) },
    ]);
    expect(p.x).toBeCloseTo(5 + ux * (touch + 0.6), 6);
    expect(p.y).toBeCloseTo(6 + uy * (touch + 0.6), 6);
    expect([p.vehicleRamCooldown, v.tireCoat]).toEqual([0.45, 2]);

    // 猶予の間は押し出すだけ
    Object.assign(p, { x: 5 + at[0], y: 6 + at[1] });
    resolver.resolveVehiclePlayerRamming(v);
    expect(world.damagePlayer).toHaveBeenCalledTimes(1);
    expect(p.x).toBeCloseTo(5 + ux * touch, 6);
  });

  it('塞がれた先へは押し出さず、跳ね飛ばしもしない', () => {
    const v = car({ vx: 10 });
    const p = person({ x: TL + 0.1, y: 0.2 });
    const { world, resolver } = setup([v], [p]);
    world.isPointBlocked.mockReturnValue(true);
    resolver.resolveVehiclePlayerRamming(v);
    expect([p.x, p.y]).toEqual([TL + 0.1, 0.2]);
    expect(world.damagePlayer).toHaveBeenCalledTimes(1);
    expect(world.isPointBlocked.mock.calls).toEqual([
      [expect.closeTo(TL + 0.4, 9), 0.2, 0.4],
      [expect.closeTo(TL + 0.7, 9), 0.2, 0.4],
    ]);
  });

  it('遅い車・離れていく側・触れていない相手にはダメージを与えない', () => {
    for (const [v, x] of [
      [car({ vx: 2.5 }), TL + 0.1],
      [car({ vx: 10 }), -TL - 0.1],
      [car({ vx: 10 }), TL + 0.5],
    ] as [VehicleActor, number][]) {
      const { world, resolver } = setup([v], [person({ x, stunTimer: 1 })]);
      resolver.resolveVehiclePlayerRamming(v);
      expect(world.damagePlayer).not.toHaveBeenCalled();
      expect(v.tireCoat).toBe(0);
    }
    const v = car({ vx: 3 });
    const { world, resolver } = setup([v], [person({ x: TL + 0.1, stunTimer: 1 })]);
    resolver.resolveVehiclePlayerRamming(v);
    expect(world.damagePlayer.mock.calls[0][1]).toBe(100);
  });

  it('死んだ人・車に乗った人・運転手本人・屋根の上の人には触れない', () => {
    const v = car({ vx: 10, driverId: 'me', z: 2 });
    for (const [over, hit] of [
      [{ alive: false }, false],
      [{ vehicleId: 'x' }, false],
      [{ id: 'me' }, false],
      [{ z: 2 + top - 0.1 }, false],
      [{ z: 2 + top - 0.11 }, true],
    ] as [Partial<PlayerEntity>, boolean][]) {
      const { world, resolver } = setup([v], [person({ x: TL + 0.1, ...over })]);
      resolver.resolveVehiclePlayerRamming(v);
      expect(world.damagePlayer.mock.calls.length > 0).toBe(hit);
    }
  });

  it('血のタイヤ跡は、誰も轢かずに 0.5 を超える速さで走ると消える', () => {
    for (const [coat, vx, expected] of [
      [2, 0.6, 0],
      [2, 0.5, 2],
      [1, 5, 1],
    ] as [VehicleActor['tireCoat'], number, number][]) {
      const v = car({ tireCoat: coat, vx });
      setup([v]).resolver.resolveVehiclePlayerRamming(v);
      expect(v.tireCoat).toBe(expected);
    }
    // 傷つけない速さで人に触れただけなら、轢いたことにはしない
    const slow = car({ tireCoat: 2, vx: 2.5 });
    setup([slow], [person({ x: TL + 0.1 })]).resolver.resolveVehiclePlayerRamming(slow);
    expect(slow.tireCoat).toBe(0);
    const v = car({ tireCoat: 2, vx: 10 });
    setup([v], [person({ x: TL + 0.1 })]).resolver.resolveVehiclePlayerRamming(v);
    expect(v.tireCoat).toBe(2);
  });
});

describe('車同士の衝突', () => {
  it('押し戻し・反発・摩擦・回転が剛体の式と一致する', () => {
    const rng = new GameRandom(77);
    let bounced = 0;
    for (let i = 0; i < 400; i++) {
      const [a, b] = rollPair(rng, i, [0.3, 12, 12][i % 3]);
      // 踏ん張っている車と体当たり中の警察車両は重い
      const mult = (
        [
          [1, 1],
          [2.85, 1],
          [1, 1.7],
          [1, 2.85],
          [1.7, 1],
        ] as Vec[]
      )[i % 5];
      for (const [v, m] of [
        [a, mult[0]],
        [b, mult[1]],
      ] as [VehicleActor, number][]) {
        v.isAnchorPinning = m === 2.85;
        if (m === 1.7) v.policeRamMassMult = m;
      }
      if (!referenceOverlap(a, b, [a.vx - b.vx, a.vy - b.vy])) continue;
      const [ea, eb] = referenceImpact(a, b, mult);
      bounced += Number(Math.abs(ea.vx - a.vx) > 1e-6);
      const { resolver, building } = setup([a, b]);
      resolver.resolveVehicleCollisions();
      expect(motionOf(a)).toEqual(near(ea));
      expect(motionOf(b)).toEqual(near(eb));
      expect(building.mock.calls.map(([v, flag]) => `${v.id}:${flag}`).sort()).toEqual(['a:false', 'b:false']);
    }
    expect(bounced).toBeGreaterThan(80);
  });

  it('接触点の近づく速さが 0.05 以下なら速度を変えない', () => {
    for (const [vx, changed] of [
      [0.049, false],
      [0.06, true],
    ] as const) {
      const a = car({ vx });
      const b = car({ id: 'b', x: 2 * TL - 0.1 });
      setup([a, b]).resolver.resolveVehicleCollisions();
      expect(b.vx !== 0).toBe(changed);
    }
  });

  it('0.8 を超える速さで当たった NPC の車だけ 0.16 秒の操作不能にし、長い残り時間は縮めない', () => {
    /**
     * 正面衝突後の操作不能の時間
     * @param vx 速さ
     * @param over 両車に付ける値
     * @returns A と B の操作不能の時間
     */
    const recoil = (vx: number, over: Partial<VehicleActor>): (number | undefined)[] => {
      const a = car({ vx, ...over });
      const b = car({ id: 'b', x: 2 * TL - 0.1, ...over });
      setup([a, b]).resolver.resolveVehicleCollisions();
      return [a.collisionRecoilTimer, b.collisionRecoilTimer];
    };
    expect(recoil(0.9, { isNpc: true })).toEqual([0.16, 0.16]);
    expect(recoil(0.7, { isNpc: true })).toEqual([undefined, undefined]);
    expect(recoil(0.9, {})).toEqual([undefined, undefined]);
    expect(recoil(0.9, { isNpc: true, exploded: true })).toEqual([undefined, undefined]);
    expect(recoil(0.9, { isNpc: true, collisionRecoilTimer: 1 })).toEqual([1, 1]);
  });

  it('連結中の 2 台・離れた 2 台・列車は動かさず、並び順によらず近い組だけを解決する', () => {
    for (const link of [
      [{ attachedTrailerId: 'b' }, {}],
      [{}, { attachedTrailerId: 'a' }],
      [{ category: 'train' as VehicleCategory }, {}],
      [{}, { category: 'train' as VehicleCategory }],
    ] as Partial<VehicleActor>[][]) {
      const { building, resolver } = setup([car(link[0]), car({ id: 'b', x: 1, ...link[1] })]);
      resolver.resolveVehicleCollisions();
      expect(building).not.toHaveBeenCalled();
    }
    const list = [
      car({ id: 'c', x: 60 }),
      car({ id: 'b', x: 61 }),
      car({ id: 'far', x: 30 }),
      car({ id: 'a', x: 1 }),
      car({ id: 'z', x: 0 }),
    ];
    const { building, resolver } = setup(list);
    resolver.resolveVehicleCollisions();
    expect(building.mock.calls.map(([v]) => v.id).sort()).toEqual(['a', 'b', 'c', 'z']);
    expect(list[2].x).toBe(30);
  });

  it('重なる 2 台の間に離れた車両が登録されていても、毎回 X 座標順に調べて見落とさない', () => {
    const list = [car({ id: 'a' }), car({ id: 'far', x: 30 }), car({ id: 'b', x: 1 })];
    const { building, resolver } = setup(list);
    for (const [ax, farX, bx] of [
      [0, 30, 1],
      [61, 30, 60],
    ]) {
      building.mockClear();
      [ax, farX, bx].forEach((x, i) => (list[i].x = x));
      resolver.resolveVehicleCollisions();
      expect(building.mock.calls.map(([v]) => v.id).sort()).toEqual(['a', 'b']);
    }
  });

  it('接続部が触れたトラクタとトレーラは押し戻さずに連結する', () => {
    const tractor = car({ category: 'truck' });
    const trailer = car({ id: 'b', category: 'truck_trailer', ...computeInitialTrailerPose(tractor, 'truck_trailer') });
    const { building, resolver } = setup([tractor, trailer]);
    resolver.resolveVehicleCollisions();
    expect([tractor.attachedTrailerId, trailer.towingTractorId]).toEqual(['b', 'a']);
    expect(building).not.toHaveBeenCalled();
  });
});

describe('ぶつけられたキックボードの乗員', () => {
  // どちらの車が西にあるか（計算の順番）も入れ替わる向き
  const HEADINGS = [0.7, 2.4, -0.9, -2.3];

  it('2m/s 以上でぶつけられると、2 秒倒れた状態で降ろされ、1 秒は続けてはねられない', () => {
    for (const heading of HEADINGS) {
      const { rider, forced, npc } = strikeKickboard({ heading, taxi: [2.1, 0], grace: 0.3 });
      expect([forced, npc, rider.vehicleRamCooldown]).toEqual([[['p', 2]], [], 1]);
    }
    expect(strikeKickboard({ heading: 0.7, taxi: [2.1, 0], grace: 5 }).rider.vehicleRamCooldown).toBe(5);
  });

  it('乗員が NPC なら、NPC として降ろす', () => {
    for (const heading of HEADINGS) {
      const { board, forced, npc } = strikeKickboard({ heading, taxi: [2.1, 0] });
      expect(forced).toEqual([]);
      expect(npc).toEqual([[board]]);
    }
  });

  it.each<[string, Omit<StrikeCase, 'heading'>]>([
    ['2m/s に満たない', { taxi: [1.9, 0] }],
    ['横へ滑っているだけの', { taxi: [0, 9] }],
    ['離れていく', { taxi: [-9, 0] }],
    ['自分から止まった車へ当たった', { taxi: [0, 0], board: [-9, 0] }],
    ['爆発した後の', { taxi: [9, 0], exploded: true }],
  ])('%s場合は降ろされない', (_label, c) => {
    for (const heading of HEADINGS) {
      const { forced, npc } = strikeKickboard({ ...c, heading });
      expect([forced, npc]).toEqual([[], []]);
    }
  });
});
