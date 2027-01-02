import { describe, expect, it } from 'vitest';
import { ACTOR_COLLISION_RADIUS } from '../../../src/game-app/game/config/actorConfig';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import { mapCenter as center, createEmptyFlatWorld as makeWorld } from '../../helpers/world/worldStateTestKit';

/**
 * アクター同士の押し出し（WorldState.resolveActorCollisions）を、平坦な公園マップ上で直接検証する。
 * 押し出し量・押し出し方向・対象から外すアクター・17体以上のスイープ経路・押し出し後の車両めり込み補正を確かめる。
 */

/**
 * 2点間の水平距離
 * @param a 点A
 * @param a.x 点AのX座標
 * @param a.y 点AのY座標
 * @param b 点B
 * @param b.x 点BのX座標
 * @param b.y 点BのY座標
 * @returns 距離 [m]
 */
function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * 座標の一覧を取り出す（押し出し前後で動いていないことの比較用）
 * @param actors アクター一覧
 * @returns 座標の一覧
 */
function positionsOf(actors: { x: number; y: number }[]): { x: number; y: number }[] {
  return actors.map(({ x, y }) => ({ x, y }));
}

/**
 * 歩行者を指定座標に置く
 * @param world ワールド
 * @param x X座標
 * @param y Y座標
 * @returns 歩行者
 */
function placePed(world: WorldState, x: number, y: number) {
  const ped = world.npcManager.spawnPedestrian('civilian', x, y);
  ped.x = x;
  ped.y = y;
  ped.z = world.getGroundElevationAt(x, y);
  return ped;
}

describe('WorldState.resolveActorCollisions: 2体の押し出し', () => {
  it('重なった2体は中点を保ったまま半径の和ちょうどの距離へ押し離される', () => {
    const world = makeWorld();
    const c = center(world);
    const a = placePed(world, c.x, c.y);
    const b = placePed(world, c.x + 0.3, c.y + 0.1);
    const minDist = a.radius + b.radius;

    world.resolveActorCollisions();

    expect(dist(a, b)).toBeCloseTo(minDist, 6);
    expect((a.x + b.x) / 2).toBeCloseTo(c.x + 0.15, 6);
    expect((a.y + b.y) / 2).toBeCloseTo(c.y + 0.05, 6);
    // 押し出し方向は重なり方向（a→b）のまま
    expect(b.x - a.x).toBeCloseTo((0.3 / Math.hypot(0.3, 0.1)) * minDist, 6);
    expect(b.y - a.y).toBeCloseTo((0.1 / Math.hypot(0.3, 0.1)) * minDist, 6);
  });

  it('完全に同じ位置の2体は、組の番号から決まる 45 度刻みの方向（0番と1番なら 225 度）へ押し離される', () => {
    const world = makeWorld();
    const c = center(world);
    const a = placePed(world, c.x, c.y);
    const b = placePed(world, c.x, c.y);
    const minDist = a.radius + b.radius;

    world.resolveActorCollisions();

    const angle = (5 * Math.PI) / 4;
    expect(b.x - a.x).toBeCloseTo(Math.cos(angle) * minDist, 6);
    expect(b.y - a.y).toBeCloseTo(Math.sin(angle) * minDist, 6);
  });

  it('半径の和以上離れた2体、および X/Y のどちらかだけで半径の和以上離れた2体は動かない', () => {
    const world = makeWorld();
    const c = center(world);
    const a = placePed(world, c.x, c.y);
    const r = a.radius * 2;
    const b = placePed(world, c.x + r, c.y);
    const d0 = placePed(world, c.x + 10, c.y);
    const d = placePed(world, c.x + 10, c.y + r);
    const e0 = placePed(world, c.x + 20, c.y);
    const e = placePed(world, c.x + 20 + r * 0.72, c.y + r * 0.72);

    const peds = [a, b, d0, d, e0, e];
    const before = positionsOf(peds);

    world.resolveActorCollisions();

    expect(positionsOf(peds)).toEqual(before);
  });

  it('3体が一列に重なっていても、複数回の解決パスで全ての組が離れる', () => {
    const world = makeWorld();
    const c = center(world);
    const peds = [placePed(world, c.x, c.y), placePed(world, c.x + 0.4, c.y), placePed(world, c.x + 0.8, c.y)];
    const minDist = peds[0].radius * 2;

    world.resolveActorCollisions();

    expect(dist(peds[0], peds[1])).toBeGreaterThan(minDist - 0.02);
    expect(dist(peds[1], peds[2])).toBeGreaterThan(minDist - 0.02);
  });
});

describe('WorldState.resolveActorCollisions: 押し出し対象の選別', () => {
  it('死亡・乗車中・地面から 1m 以上浮いたプレイヤー、死亡歩行者・浮いた歩行者、倒れたガードは押し出しに加わらない', () => {
    const world = makeWorld();
    const c = center(world);
    const anchor = placePed(world, c.x, c.y);
    const ground = world.getGroundElevationAt(c.x, c.y);

    const dead = world.addPlayer('dead', 'dead', false);
    const driving = world.addPlayer('driving', 'driving', false);
    const flying = world.addPlayer('flying', 'flying', false);
    for (const p of [dead, driving, flying]) {
      p.x = c.x + 0.1;
      p.y = c.y;
      p.z = ground;
    }
    dead.alive = false;
    driving.vehicleId = 'veh_dummy';
    flying.z = ground + 1.0;
    const deadPed = placePed(world, c.x - 0.1, c.y);
    deadPed.alive = false;
    const flyingPed = placePed(world, c.x, c.y - 0.1);
    flyingPed.z = ground + 1.0;
    world.guards.push({ id: 'guard_down', ownerId: 'x', x: c.x, y: c.y + 0.1, hp: 0, fireCooldown: 0 });

    world.resolveActorCollisions();

    expect(anchor.x).toBe(c.x);
    expect(anchor.y).toBe(c.y);
    expect(world.guards[0].y).toBeCloseTo(c.y + 0.1, 9);
  });

  it('地面から 1m 未満の高さのプレイヤーと生きたガードは押し出しに加わる', () => {
    const world = makeWorld();
    const c = center(world);
    const ground = world.getGroundElevationAt(c.x, c.y);
    const p = world.addPlayer('low', 'low', false);
    p.x = c.x;
    p.y = c.y;
    p.z = ground + 0.9;
    world.guards.push({ id: 'guard_up', ownerId: 'x', x: c.x + 5, y: c.y, hp: 50, fireCooldown: 0 });
    const ped = placePed(world, c.x + 0.2, c.y);
    const pedNearGuard = placePed(world, c.x + 5.2, c.y);

    world.resolveActorCollisions();

    expect(dist(p, ped)).toBeCloseTo(p.radius + ped.radius, 6);
    expect(world.guards[0].x).toBeLessThan(c.x + 5);
    expect(pedNearGuard.x - world.guards[0].x).toBeCloseTo(ACTOR_COLLISION_RADIUS + pedNearGuard.radius, 6);
  });

  it('前フレームの収集スロットを再利用しても、今フレームのアクターだけが押し出される', () => {
    const world = makeWorld();
    const c = center(world);
    const first = placePed(world, c.x, c.y);
    const second = placePed(world, c.x + 0.2, c.y);
    world.resolveActorCollisions();

    first.alive = false;
    const firstX = first.x;
    const third = placePed(world, second.x + 0.2, second.y);
    world.resolveActorCollisions();

    expect(first.x).toBe(firstX);
    expect(dist(second, third)).toBeCloseTo(second.radius + third.radius, 6);
  });
});

describe('WorldState.resolveActorCollisions: 17体以上（X軸スイープ）', () => {
  it('X座標順に並んでいない多数の組（組の片方ずつを先に全部置く）でも、すべての重なりが解決される', () => {
    const world = makeWorld();
    const c = center(world);
    const xs = [9, 2, 7, 0, 5, 3, 8, 1, 6, 4].map((k) => c.x - 20 + k * 3);
    const firsts = xs.map((x, k) => placePed(world, x + 0.3, c.y + (k % 2) * 0.05));
    const pairs = xs.map((x, k) => [firsts[k], placePed(world, x, c.y + (k % 2) * 0.05)] as const);

    world.resolveActorCollisions();

    for (const [a, b] of pairs) {
      expect(dist(a, b)).toBeCloseTo(a.radius + b.radius, 6);
    }
  });

  it('X が近くても Y が半径の和以上離れた組は押し出さない', () => {
    const world = makeWorld();
    const c = center(world);
    const column = [];
    for (let k = 0; k < 18; k++) {
      column.push(placePed(world, c.x + k * 0.01, c.y + k * 0.81));
    }

    const before = positionsOf(column);

    world.resolveActorCollisions();

    expect(positionsOf(column)).toEqual(before);
  });

  it('押し出し後、停止車両の車体内にいるアクターは車体の外へ出される（17体以上でも同じ）', () => {
    for (const count of [2, 18]) {
      const world = makeWorld();
      const c = center(world);
      const car = world.spawnVehicle('taxi', c.x, c.y, 0);
      const inside = placePed(world, car.x, car.y);
      for (let k = 1; k < count; k++) placePed(world, c.x - 15 - k * 2, c.y + 8);

      world.resolveActorCollisions();

      expect(dist(inside, car)).toBeGreaterThan(1.0);
    }
  });
});

/**
 * マップ左下隅（マップ外は進入不可）に押し付けた歩行者と、その斜め外側で重なる歩行者を置く
 * @param world ワールド
 * @param cornerIsFirst 隅の歩行者を先に置く（収集順で前になる）なら true
 * @returns 隅の歩行者・外側の歩行者・隅の歩行者の初期位置
 */
function placeCornerPair(world: WorldState, cornerIsFirst: boolean) {
  const cornerPos = { x: 0.41, y: 0.41 };
  const outerPos = { x: cornerPos.x + 0.3, y: cornerPos.y + 0.3 };
  const [firstPos, secondPos] = cornerIsFirst ? [cornerPos, outerPos] : [outerPos, cornerPos];
  const first = placePed(world, firstPos.x, firstPos.y);
  const second = placePed(world, secondPos.x, secondPos.y);
  return cornerIsFirst ? { corner: first, outer: second, cornerPos } : { corner: second, outer: first, cornerPos };
}

describe('WorldState.resolveActorCollisions: 片側が壁で動けない場合', () => {
  it.each([true, false])(
    'マップの隅に押し付けられて動けない側の代わりに、相手側が重なり全量だけ押し出される（隅が先: %s）',
    (cornerIsFirst) => {
      const world = makeWorld();
      const { corner, outer, cornerPos } = placeCornerPair(world, cornerIsFirst);
      expect(world.isPointBlocked(corner.x - 0.1, corner.y - 0.1, corner.radius, corner.z)).toBe(true);

      world.resolveActorCollisions();

      expect(corner.x).toBeCloseTo(cornerPos.x, 6);
      expect(corner.y).toBeCloseTo(cornerPos.y, 6);
      expect(dist(corner, outer)).toBeCloseTo(corner.radius + outer.radius, 6);
    },
  );
});
