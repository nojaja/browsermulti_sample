import { beforeEach, describe, expect, it } from 'vitest';
import { buildExpresswayLanes, type ExpresswayLanes } from '../../../../../src/domain/road/expresswayLanes';
import { buildLaneNetwork, type LanePath, lanePointAt, projectOnLane } from '../../../../../src/domain/road/laneNetwork';
import type { MapEdge, MapNode } from '../../../../../src/domain/schema/mapSchema';
import { MAX_EXPRESSWAY_NPCS } from '../../../../../src/game-app/game/config/npcConfig';
import type { VehicleCategory } from '../../../../../src/game-app/game/constants';
import {
  canUseExpressway,
  isDrivingExpressway,
  isOnExpressway,
} from '../../../../../src/game-app/game/npc/traffic/lane/ExpresswayDriving';
import { ExpresswaySpawner } from '../../../../../src/game-app/game/npc/traffic/spawning/ExpresswaySpawner';
import type { VehicleActor, WorldState } from '../../../../../src/game-app/game/WorldState';
import { crossRoads, gedge, gnode, makeRoadGraphWorld, runWorld } from '../../../../helpers/world/roadGraphWorld';

/** 本線の高さ [m] */
const DECK = 10;
/** 本線 A→D→M→B の y */
const MAIN_Y = 300;

/**
 * 高速道路の線（片道 2 車線の一方通行）
 * @param id ID
 * @param from 始点
 * @param to 終点
 * @param extra 追加項目
 * @returns エッジ
 */
function deckEdge(id: string, from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge {
  return gedge(id, from, to, {
    roadClass: 'expressway',
    roadProfile: 'R1_2L',
    onewayDirection: 'forward',
    elevationMode: 'viaduct',
    viaductHeightMeters: DECK,
    deckProfile: 'smooth',
    ...extra,
  });
}

/**
 * 東行きの本線に、北へ下りる出口（D→X）と南から上がる入口（S→M）が付いた道路
 * @returns ノードとエッジ
 */
function expresswayGraph(): { nodes: MapNode[]; edges: MapEdge[] } {
  return {
    nodes: [
      gnode('A', 30, MAIN_Y),
      gnode('D', 200, MAIN_Y),
      gnode('M', 450, MAIN_Y),
      gnode('B', 760, MAIN_Y),
      gnode('S', 150, 420),
      gnode('W', 60, 456),
      gnode('T', 150, 600),
      gnode('X', 520, 160),
      gnode('Y', 640, 107.5),
      gnode('Z', 520, 40),
    ],
    edges: [
      deckEdge('main0', 'A', 'D'),
      deckEdge('main1', 'D', 'M'),
      deckEdge('main2', 'M', 'B'),
      deckEdge('off', 'D', 'X', { elevationMode: 'ramp' }),
      deckEdge('on', 'S', 'M', { elevationMode: 'ramp' }),
      gedge('sW', 'W', 'S'),
      gedge('sT', 'S', 'T'),
      gedge('xY', 'X', 'Y'),
      gedge('xZ', 'X', 'Z'),
    ],
  };
}

/**
 * 高速道路の車線網（無ければ失敗）
 * @param world ワールド
 * @returns 車線網
 */
function lanesOf(world: Pick<WorldState, 'expresswayLanes'>): ExpresswayLanes {
  if (!world.expresswayLanes) throw new Error('高速道路の車線網がありません');
  return world.expresswayLanes;
}

/**
 * 経路を ID で引く
 * @param paths 経路
 * @param id ID
 * @returns 経路
 */
function pathOf(paths: Map<string, LanePath>, id: string): LanePath {
  const path = paths.get(id);
  if (!path) throw new Error(`${id} がありません`);
  return path;
}

/**
 * 高速道路の車線の上へ車を置く
 * @param world ワールド
 * @param laneId 車線
 * @param s 車線の上の位置
 * @param category 車種
 * @returns 車両
 */
function putOnDeck(world: WorldState, laneId: string, s: number, category: VehicleCategory = 'compact'): VehicleActor {
  const at = lanePointAt(pathOf(lanesOf(world).deck.paths, laneId), s);
  const z = world.getGroundElevationAt(at.x, at.y, DECK + 1);
  const v = world.npcManager.trafficManager.spawnExpresswayVehicle(category, {
    x: at.x,
    y: at.y,
    z,
    angle: at.heading,
    laneId,
  });
  if (v.aiDriver) v.aiDriver.preferRightLane = false;
  return v;
}

describe('高速道路の車線網', () => {
  const { nodes, edges } = expresswayGraph();
  const ground = buildLaneNetwork(nodes, edges);
  const lanes = buildExpresswayLanes(nodes, edges, ground);
  if (!lanes) throw new Error('高速道路の車線網がありません');
  const { deck, driving } = lanes;

  it('分岐・合流では止まらず、街の交差点へ下りる端だけに停止線がある', () => {
    const stops = [...deck.paths.values()].filter((l) => l.stopS !== null).map((l) => l.edgeId);
    expect([...new Set(stops)]).toEqual(['off']);
  });

  it('高速道路の無い道路では作らない', () => {
    const cross = crossRoads(false);
    expect(buildExpresswayLanes(cross.nodes, cross.edges, buildLaneNetwork(cross.nodes, cross.edges))).toBeNull();
  });

  it('一方通行の 2 車線を同じ向きに並べ、左の車線を 0 番にする', () => {
    const [left, right] = [0, 1].map((i) => pathOf(deck.paths, `main1>M#${i}`));
    for (const lane of [left, right]) expect(lane.points[0][0]).toBeLessThan(lane.points.at(-1)?.[0] ?? 0);
    expect(left.points[0][1]).toBeCloseTo(MAIN_Y - 1.45, 5);
    expect(right.points[0][1]).toBeCloseTo(MAIN_Y + 1.45, 5);
    expect([left.rightId, right.leftId]).toEqual([right.id, left.id]);
    expect([...deck.paths.keys()].some((id) => id.startsWith('main1>D'))).toBe(false);
  });

  it('分岐へは寄っている側の車線だけから入り、本線はそのまま続く', () => {
    /**
     * 車線から進める先のエッジ
     * @param id 車線
     * @returns エッジ ID
     */
    const outs = (id: string) =>
      pathOf(deck.paths, id).next.map((n) => pathOf(deck.paths, pathOf(deck.paths, n).next[0]).edgeId);
    expect(outs('main0>D#0').sort()).toEqual(['main1', 'off']);
    expect(outs('main0>D#1')).toEqual(['main1']);
  });

  it('右から合流する線は 2 車線とも右の車線へ入り、同じ車線へ入る経路どうしを譲り合う相手にする', () => {
    const merging = ['on>M#0', 'on>M#1'].map((id) => pathOf(deck.paths, pathOf(deck.paths, id).next[0]));
    expect(merging.map((c) => c.next[0])).toEqual(['main2>B#1', 'main2>B#1']);
    expect(merging[0].mergeIds).toHaveLength(2);
    expect(merging[0].mergeIds).toContain(pathOf(deck.paths, 'main1>M#1').next[0]);
    expect(pathOf(deck.paths, pathOf(deck.paths, 'main1>M#0').next[0]).mergeIds).toBeUndefined();
  });

  it('経路の各点に地面からの高さの目安を持つ（取付道路は街の高さから上がる）', () => {
    expect(new Set(pathOf(deck.paths, 'main1>M#0').lifts)).toEqual(new Set([DECK]));
    const ramp = pathOf(deck.paths, 'on>M#0').lifts ?? [];
    expect(ramp[0]).toBe(0);
    expect(ramp.at(-1)).toBe(DECK);
    const exit = pathOf(deck.paths, pathOf(deck.paths, 'off>X#0').next[0]);
    expect(exit.lifts?.at(-1)).toBe(0);
  });

  it('マップの端の行き止まりでは折り返さない', () => {
    expect(pathOf(deck.paths, 'main2>B#0').next).toEqual([]);
  });

  it('一般道の車線網は変えず、走行用の車線網だけに入口への進路を足す', () => {
    const street = pathOf(ground.paths, 'sW>S#0');
    const entry = pathOf(driving.paths, 'sW>S#0').next.filter((id) => deck.paths.has(id));
    expect([...ground.paths.keys()].some((id) => deck.paths.has(id))).toBe(false);
    expect(street.next.some((id) => deck.paths.has(id))).toBe(false);
    expect(entry).toHaveLength(1);
    expect(pathOf(driving.paths, 'xY>Y#0')).toBe(pathOf(ground.paths, 'xY>Y#0'));
  });
});

describe('高速道路を走る一般車', () => {
  let world: WorldState;
  beforeEach(() => {
    world = makeRoadGraphWorld(expresswayGraph()).world;
    world.players.clear();
  });

  it('床版の上を車線に沿って一般道より速く走り、落ちない', () => {
    const car = putOnDeck(world, 'main1>M#0', 5);
    let [minZ, maxDev, top] = [Infinity, 0, 0];
    runWorld(world, 15, () => {
      minZ = Math.min(minZ, car.z);
      top = Math.max(top, Math.hypot(car.vx, car.vy));
      maxDev = Math.max(maxDev, Math.abs(car.y - (MAIN_Y - 1.45)));
    });
    expect(car.x).toBeGreaterThan(420);
    expect(minZ).toBeGreaterThan(DECK - 0.5);
    expect(maxDev).toBeLessThan(0.5);
    expect(top).toBeGreaterThan(16);
  });

  it('一般道から入口を上がって本線へ合流する', () => {
    const lane = lanePointAt(pathOf(lanesOf(world).driving.paths, 'sW>S#0'), 10);
    const car = world.npcManager.spawnNpcVehicle('compact', lane.x, lane.y, lane.heading);
    if (car.aiDriver) car.aiDriver.laneRouteEdgeId = 'on';
    let merged = false;
    runWorld(world, 45, () => {
      merged ||= pathOf(lanesOf(world).driving.paths, car.aiDriver?.laneId ?? '').edgeId === 'main2';
    });
    expect(merged).toBe(true);
    expect(car.z).toBeGreaterThan(DECK - 0.5);
  });

  it('出口を下りて一般道の車線へ戻る', () => {
    const car = putOnDeck(world, 'main0>D#0', 100);
    if (car.aiDriver) car.aiDriver.laneRouteEdgeId = 'off';
    let onStreet = false;
    runWorld(world, 45, () => {
      onStreet ||= !isOnExpressway(world, car) && world.laneNetwork?.paths.has(car.aiDriver?.laneId ?? '') === true;
    });
    expect(onStreet).toBe(true);
    expect(car.z).toBeLessThan(1);
  });

  it('合流では 1 台ずつ順番に入り、ぶつからない', () => {
    /**
     * 合流点まで同じ距離に車を置く
     * @param edge 線
     * @param lane 車線番号
     * @returns 車両
     */
    const before = (edge: string, lane: number) => {
      const id = `${edge}>M#${lane}`;
      return putOnDeck(world, id, pathOf(lanesOf(world).deck.paths, id).length - 30);
    };
    const cars = [before('main1', 1), before('on', 1), before('on', 0)];
    if (cars[0].aiDriver) cars[0].aiDriver.preferRightLane = true;
    const hp = cars.map((c) => c.hp);
    runWorld(world, 12);
    expect(cars.map((c) => c.hp)).toEqual(hp);
    for (const c of cars) expect(c.x).toBeGreaterThan(500);
  });

  it('地上で爆発が起きても、高架の車は傷付かず、運転手も逃げ出さない', () => {
    const car = putOnDeck(world, 'main1>M#0', 60);
    const below = world.spawnVehicle('compact', car.x, car.y, 0);
    const [deckHp, streetHp] = [car.hp, below.hp];
    world.triggerExplosionEvent(car.x, car.y, 'EXPLODE_NORMAL', 50, null);
    expect(car.hp).toBe(deckHp);
    expect(car.aiDriver?.state).toBe('patrol');
    expect(below.hp).toBeLessThan(streetHp);
    world.triggerExplosionEvent(car.x + 2, car.y, 'EXPLODE_NORMAL', 50, null, undefined, car.z);
    expect(car.hp).toBeLessThan(deckHp);
    expect(car.aiDriver?.state).toBe('panic_drive');
  });

  it('真下にいる車・人とはぶつからず、人からは乗れない', () => {
    const car = putOnDeck(world, 'main1>M#0', 60);
    const below = world.spawnVehicle('compact', car.x, car.y, 0);
    const ped = world.npcManager.spawnPedestrian('civilian', car.x + 1, car.y, undefined, 'fist');
    const hp = ped.hp;
    runWorld(world, 1);
    expect([below.x, below.vx]).toEqual([below.x, 0]);
    expect(ped.hp).toBe(hp);
    expect(car.x).toBeGreaterThan(below.x + 10);
  });

  it('高架の上で車から降りた運転手は床版の上に立ち、街へ落ちない', () => {
    const car = putOnDeck(world, 'main1>M#0', 60);
    const ped = world.npcManager.pedManager.ejectDriverAsPedestrian(car, 'walk', null);
    if (!ped) throw new Error('運転手がいません');
    let lowest = Infinity;
    runWorld(world, 1, () => {
      lowest = Math.min(lowest, ped.z);
    });
    expect(lowest).toBeGreaterThan(DECK - 0.5);
  });

  it('高架の上の爆発で吹き飛んだ歩行者は、床版に落ちたところで死ぬ', () => {
    const at = lanePointAt(pathOf(lanesOf(world).deck.paths, 'main1>M#0'), 60);
    const ped = world.npcManager.spawnPedestrian('civilian', at.x, at.y, undefined, 'fist');
    Object.assign(ped, { z: DECK, onDeck: true });
    world.triggerExplosionEvent(at.x, at.y, 'EXPLODE_NORMAL', 50, null, undefined, DECK);
    expect(ped.pendingExplosionKill).not.toBeNull();
    runWorld(world, 4);
    expect([ped.alive, ped.pendingExplosionKill]).toEqual([false, null]);
  });

  it('同じ場所の上下の段にいる人どうしは押し合わず、同じ高架の上なら押し合う', () => {
    const at = lanePointAt(pathOf(lanesOf(world).deck.paths, 'main1>M#0'), 60);
    const [upper, lower] = ['upper', 'lower'].map((id) => world.addPlayer(id, id, false));
    Object.assign(upper, { x: at.x, y: at.y, z: DECK });
    Object.assign(lower, { x: at.x + 0.2, y: at.y, z: world.getGroundElevationAt(at.x, at.y) });
    runWorld(world, 0.1);
    expect(Math.hypot(upper.x - lower.x, upper.y - lower.y)).toBeCloseTo(0.2, 3);
    Object.assign(lower, { z: upper.z });
    runWorld(world, 0.1);
    expect(Math.hypot(upper.x - lower.x, upper.y - lower.y)).toBeGreaterThan(0.4);
  });

  it('街で吹き飛ばされて高く上がった歩行者は、高架に乗らず街へ落ちる', () => {
    const at = lanePointAt(pathOf(lanesOf(world).deck.paths, 'main1>M#0'), 60);
    const ped = world.npcManager.spawnPedestrian('civilian', at.x, at.y, undefined, 'fist');
    ped.z = DECK + 1;
    runWorld(world, 3);
    expect(ped.z).toBeLessThan(1);
  });

  it('床版の上の前方に人がいれば止まり、暴走中の車は止まらない', () => {
    const braked = [false, true].map((aggression) => {
      const car = putOnDeck(world, 'main1>M#0', 60);
      if (car.aiDriver) car.aiDriver.aggression = aggression;
      const walker = world.addPlayer(`walker_${aggression}`, 'Walker', false);
      Object.assign(walker, { x: car.x + Math.cos(car.angle) * 6, y: car.y + Math.sin(car.angle) * 6, z: car.z });
      world.step(1 / 60);
      world.vehicles.delete(car.id);
      return car.braking;
    });
    expect(braked).toEqual([true, false]);
  });

  it('乗客を拾うために高架の上で止まらない', () => {
    const taxi = putOnDeck(world, 'main0>D#1', 5, 'taxi');
    if (taxi.aiDriver) taxi.aiDriver.laneRouteEdgeId = 'main1';
    let slowest = Infinity;
    runWorld(world, 25, (t) => {
      if (t > 1 && isDrivingExpressway(world, taxi)) slowest = Math.min(slowest, Math.hypot(taxi.vx, taxi.vy));
    });
    expect(slowest).toBeGreaterThan(5);
  });
});

describe('高速道路へ入る車種', () => {
  it('路肩を走る乗り物・路線バス・荷台を引く車・緊急車両は入らない', () => {
    const allowed: VehicleCategory[] = ['compact', 'taxi', 'van', 'sports'];
    const barred: VehicleCategory[] = [
      'kickboard',
      'bus',
      'police',
      'ambulance',
      'firetruck',
      'truck_trailer',
      'train',
    ];
    expect(allowed.filter((c) => !canUseExpressway(c))).toEqual([]);
    expect(barred.filter((c) => canUseExpressway(c))).toEqual([]);
  });
});

describe('高速道路の一般車の補充', () => {
  /**
   * 補充だけを行うワールドを作る
   * @returns ワールドと補充の処理
   */
  function setup(): { world: WorldState; spawner: ExpresswaySpawner } {
    const { world } = makeRoadGraphWorld(expresswayGraph());
    world.players.clear();
    const spawner = new ExpresswaySpawner(world, (category, at) =>
      world.npcManager.trafficManager.spawnExpresswayVehicle(category, at),
    );
    return { world, spawner };
  }

  it('斜めの車線でも、車線の向きへ流れに乗った速さで走り出す', () => {
    const { world } = setup();
    const laneId = [...lanesOf(world).deck.paths.values()][0].id;
    const at = { x: 400, y: MAIN_Y, z: DECK, angle: 0.6, laneId };
    const car = world.npcManager.trafficManager.spawnExpresswayVehicle('compact', at);
    expect(Math.atan2(car.vy, car.vx)).toBeCloseTo(0.6, 9);
    expect(Math.hypot(car.vx, car.vy)).toBeGreaterThan(5);
  });

  it('周りの高架の車線の上へ、上限まで出す', () => {
    const { world, spawner } = setup();
    for (let i = 0; i < 100; i++) spawner.replenish({ x: 400, y: MAIN_Y });
    const cars = [...world.vehicles.values()];
    expect(cars.length).toBeGreaterThan(4);
    expect(cars.length).toBeLessThanOrEqual(MAX_EXPRESSWAY_NPCS);
    for (const car of cars) {
      const lane = pathOf(lanesOf(world).deck.paths, car.aiDriver?.laneId ?? '');
      expect(projectOnLane(lane, car.x, car.y).dist).toBeLessThan(0.01);
      expect(car.z).toBeGreaterThan(DECK - 0.5);
      expect(canUseExpressway(car.category)).toBe(true);
    }
  });

  it('高速道路から離れた所では出さない', () => {
    const { world, spawner } = setup();
    for (let i = 0; i < 20; i++) spawner.replenish({ x: 400, y: 700 });
    expect(world.vehicles.size).toBe(0);
  });

  it('マップの端まで走り切った車だけを片付けの対象にする', () => {
    const { world, spawner } = setup();
    const { length } = pathOf(lanesOf(world).deck.paths, 'main2>B#0');
    expect(spawner.hasReachedEnd(putOnDeck(world, 'main2>B#0', length - 5))).toBe(true);
    expect(spawner.hasReachedEnd(putOnDeck(world, 'main2>B#0', length - 60))).toBe(false);
    expect(spawner.hasReachedEnd(putOnDeck(world, 'main1>M#0', 60))).toBe(false);
  });
});
