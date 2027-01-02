import { describe, expect, it } from 'vitest';
import {
  ENTRANCE_WIDTH,
  KICKBOARD_MAX_PER_ENTRANCE,
  KICKBOARD_SPACING,
  KICKBOARD_WALL_OFFSET,
  type KickboardPlacement,
} from '../../../src/domain/placement/streetDressing';
import { getProjectStreetFront } from '../../../src/domain/placement/streetFront';
import { getProjectRoadSurfaces } from '../../../src/domain/road/walkSurface';
import { ACTOR_ROLE_CONFIGS } from '../../../src/game-app/game/config/actorConfig';
import { VEHICLES } from '../../../src/game-app/game/constants';
import {
  KICKBOARD_ACTIVATE_DISTANCE,
  KICKBOARD_RELEASE_DISTANCE,
  KickboardParking,
} from '../../../src/game-app/game/npc/KickboardParking';
import { createVehicleActor, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { readTestMapProject } from '../../helpers/map/testMaps';

const project = readTestMapProject('shibuya');
const surfaces = getProjectRoadSurfaces(project);
const front = getProjectStreetFront(project);

/**
 * 最寄りの入口を基準に、キックボードの壁に沿った距離と壁からの距離を求める
 * @param k キックボード
 * @returns 入口の番号と、壁に沿った距離・壁からの距離
 */
function relativeToEntrance(k: KickboardPlacement) {
  const rel = front.entrances.map((e, index) => {
    const dx = k.x - e.x;
    const dy = k.y - e.y;
    return {
      index,
      sameWall: Math.abs(Math.cos(e.angle - k.angle) - 1) < 1e-9,
      along: -dx * Math.sin(e.angle) + dy * Math.cos(e.angle),
      out: dx * Math.cos(e.angle) + dy * Math.sin(e.angle),
      dist: Math.hypot(dx, dy),
    };
  });
  return rel
    .filter((r) => r.sameWall && Math.abs(r.out - KICKBOARD_WALL_OFFSET) < 1e-6)
    .sort((a, b) => a.dist - b.dist)[0];
}

describe('商業ビルの入口の横のキックボードの配置', () => {
  it('入口の一部（中くらいの確率）に、扉をふさがず 1〜4 台を等間隔で並べ、車道には置かない', () => {
    const groups = new Map<number, number[]>();
    for (const k of front.kickboards) {
      const r = relativeToEntrance(k);
      groups.set(r.index, [...(groups.get(r.index) ?? []), r.along]);
      expect(Math.abs(r.along)).toBeGreaterThan(ENTRANCE_WIDTH / 2 + VEHICLES.kickboard.widthMeters / 2);
      expect(surfaces.isRoad(k.x, k.y)).toBe(false);
    }
    const ratio = groups.size / front.entrances.length;
    expect(ratio).toBeGreaterThan(0.15);
    expect(ratio).toBeLessThan(0.5);
    for (const alongs of groups.values()) {
      expect(alongs.length).toBeLessThanOrEqual(KICKBOARD_MAX_PER_ENTRANCE);
      const sorted = [...alongs].sort((a, b) => a - b);
      for (let i = 1; i < sorted.length; i++) expect(sorted[i] - sorted[i - 1]).toBeCloseTo(KICKBOARD_SPACING, 6);
    }
    expect(new Set([...groups.values()].map((g) => g.length)).size).toBeGreaterThan(1);
  });

  it('スタンド看板とのぼり旗に重ならない', () => {
    for (const k of front.kickboards) {
      for (const o of [...front.signs, ...front.flags]) {
        expect(Math.hypot(k.x - o.x, k.y - o.y)).toBeGreaterThan(VEHICLES.kickboard.widthMeters / 2);
      }
    }
  });

  it('耐久度は一般の NPC と同じ', () => {
    expect(VEHICLES.kickboard.maxHp).toBe(ACTOR_ROLE_CONFIGS.civilian.maxHp);
  });
});

/**
 * 停め場所 1 か所（原点）だけの偽ワールドを作る
 * @returns 出し入れの対象と、位置・視界・障害物を変えられるワールド
 */
function createParkingFixture() {
  const player = { x: 0, y: 0, alive: true };
  const vehicles = new Map<string, VehicleActor>();
  const world = {
    players: new Map([['p1', player]]),
    vehicles,
    visible: true,
    blocked: false,
    seq: 0,
    /**
     * 車両を出す
     * @param category 車種
     * @param x X 座標
     * @param y Y 座標
     * @param angle 向き
     * @returns 車両
     */
    spawnVehicle(category: 'kickboard', x: number, y: number, angle: number) {
      const v = createVehicleActor(category, `k${++world.seq}`, world.seq, x, y, angle);
      vehicles.set(v.id, v);
      return v;
    },
    /**
     * 車両を消す
     * @param id 車両 ID
     * @returns なし
     */
    despawnVehicle: (id: string) => void vehicles.delete(id),
    /** @returns 場所がふさがっているか */
    isPointBlocked: () => world.blocked,
    /** @returns だれの画面にも映らないか */
    isOutsideAllPlayersVisibility: () => !world.visible,
  };
  const parking = new KickboardParking(world as never, [{ x: 0, y: 0, angle: 0.5 }]);
  /** @returns なし（1 秒進める） */
  const tick = () => parking.step(1);
  return { world, player, vehicles, parking, tick };
}

describe('キックボードの出し入れ', () => {
  it('プレイヤーが近づいたら無人で出し、離れたら片付け、戻ればまた出す', () => {
    const { player, vehicles, tick } = createParkingFixture();
    player.x = KICKBOARD_ACTIVATE_DISTANCE + 1;
    tick();
    expect(vehicles.size).toBe(0);
    player.x = KICKBOARD_ACTIVATE_DISTANCE - 1;
    tick();
    tick();
    expect([...vehicles.values()]).toMatchObject([{ category: 'kickboard', angle: 0.5, driverId: null }]);
    player.x = KICKBOARD_RELEASE_DISTANCE - 1;
    tick();
    expect(vehicles.size).toBe(1);
    player.x = KICKBOARD_RELEASE_DISTANCE + 1;
    tick();
    expect(vehicles.size).toBe(0);
    player.x = 0;
    tick();
    expect(vehicles.size).toBe(1);
  });

  it('ちょうど 80m で出し、ちょうど 100m では片付けない', () => {
    const { player, vehicles, tick } = createParkingFixture();
    player.x = KICKBOARD_ACTIVATE_DISTANCE;
    tick();
    expect(vehicles.size).toBe(1);
    player.x = KICKBOARD_RELEASE_DISTANCE;
    tick();
    expect(vehicles.size).toBe(1);
  });

  it('0.6 秒ごとにだけ、出し入れを確かめる', () => {
    const { player, vehicles, parking } = createParkingFixture();
    player.x = KICKBOARD_RELEASE_DISTANCE;
    parking.step(0);
    player.x = 0;
    parking.step(0.5);
    expect(vehicles.size).toBe(0);
    parking.step(0.6 - 0.5);
    expect(vehicles.size).toBe(1);
  });

  it('誰かが乗っている間と、爆発した残骸は片付けない', () => {
    const { player, vehicles, tick } = createParkingFixture();
    tick();
    const [v] = vehicles.values();
    player.x = KICKBOARD_RELEASE_DISTANCE + 1;
    v.driverId = 'p2';
    tick();
    v.driverId = null;
    v.exploded = true;
    tick();
    expect(vehicles.size).toBe(1);
    v.exploded = false;
    tick();
    expect(vehicles.size).toBe(0);
  });

  it('無くなった後は、見えていない間に出し直す。塞がれた場所には出さない', () => {
    const { world, vehicles, tick } = createParkingFixture();
    tick();
    vehicles.clear();
    tick();
    tick();
    expect(vehicles.size).toBe(0);
    world.visible = false;
    world.blocked = true;
    tick();
    expect(vehicles.size).toBe(0);
    world.blocked = false;
    tick();
    expect(vehicles.size).toBe(1);
  });

  it('実際のワールドでは、入口の近くにいるプレイヤーの周りだけに出る', () => {
    const config = {
      mapId: 'shibuya' as const,
      mode: 'points' as const,
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    };
    const world = new WorldState(config, { project, seed: 1 });
    const p = world.addPlayer('p1', 'A', false);
    [p.x, p.y] = [front.kickboards[0].x + 5, front.kickboards[0].y + 5];
    world.step(1 / 60);
    const parked = [...world.vehicles.values()].filter((v) => v.category === 'kickboard' && !v.driverId);
    expect(parked.length).toBeGreaterThan(0);
    for (const v of parked) expect(Math.hypot(v.x - p.x, v.y - p.y)).toBeLessThan(KICKBOARD_RELEASE_DISTANCE);
  });
});
