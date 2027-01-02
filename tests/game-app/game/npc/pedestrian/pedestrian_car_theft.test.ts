import { describe, expect, it } from 'vitest';
import { setup, makePed, makeVehicle } from '../../../../helpers/game/pedestrianWalkFixture';
describe('updateStealCarPedestrian: 自動車泥棒の車両強奪', () => {
  /**
   * 強奪できる状況を作る
   * @param extra - 車両の追加値
   * @returns セットアップ一式と泥棒・車両
   */
  function setupTheft(extra: Record<string, unknown> = {}) {
    const ctx = setup();
    const car = makeVehicle('car1', { x: 30, y: 30, doorTimer: 0.2, ...extra });
    ctx.world.vehicles.set(car.id, car);
    const thief = makePed('car_thief', 29, 30, { state: 'steal_car', targetId: car.id });
    return { ...ctx, car, thief };
  }

  it('泥棒以外の役割は何もしない', () => {
    const { ai, car, thief, dodge } = setupTheft();
    thief.role = 'civilian';
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(dodge.approachVehicleToEnter).not.toHaveBeenCalled();
    expect(car.driverId).toBeNull();
    expect(thief.alive).toBe(true);
  });

  it.each([
    ['対象がない', { targetId: 'missing' }, {}],
    ['対象が爆発済み', {}, { exploded: true }],
    ['対象が警察車両', {}, { category: 'police' }],
  ])('%s場合は近づかない', (_label, pedExtra, carExtra) => {
    const { ai, car, thief, dodge } = setupTheft(carExtra);
    Object.assign(thief, pedExtra);
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(dodge.approachVehicleToEnter).not.toHaveBeenCalled();
    expect(car.driverId).toBeNull();
  });

  it('乗車位置に着くまでは奪わない', () => {
    const { ai, car, thief, dodge } = setupTheft();
    dodge.approachVehicleToEnter.mockReturnValue(false);
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(dodge.approachVehicleToEnter).toHaveBeenCalledWith(thief, car, 0.1);
    expect(car.driverId).toBeNull();
    expect(thief.alive).toBe(true);
  });

  it('乗り込むと暴走運転の AI を付けて、本人が運転席に着く（経路がなければ undefined）', () => {
    const { ai, car, thief, eject, world } = setupTheft();
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(eject).not.toHaveBeenCalled();
    expect(world.forceExitVehicle).not.toHaveBeenCalled();
    expect(car.driverId).toBe(thief.id);
    expect(car.isNpc).toBe(true);
    expect(car.doorTimer).toBeCloseTo(0.6, 10);
    expect(car.aiDriver).toEqual({
      role: 'car_thief',
      state: 'panic_drive',
      aggression: true,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: true,
      stateTimer: 45.0,
      boardingDoorTimer: 0.6,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: 'none',
      threatReaction: 'none',
      crewDeployed: false,
      missionOrder: null,
      thiefRoutePoints: undefined,
      thiefRouteIndex: 0,
    });
    expect(thief).toMatchObject({ alive: true, vehicleId: car.id });
    expect(car.npcDriver).toBe(thief);
  });

  it('ドアの開閉タイマーが長ければ短くしない', () => {
    const { ai, car, thief } = setupTheft({ doorTimer: 1.5 });
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(car.doorTimer).toBe(1.5);
  });

  it('NPC が運転中なら強制降車コールバックで降ろす', () => {
    const { ai, car, thief, eject, world } = setupTheft({ isNpc: true, driverId: 'npc_driver' });
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(eject).toHaveBeenCalledWith(car, thief.id, null);
    expect(world.forceExitVehicle).not.toHaveBeenCalled();
  });

  it('プレイヤーが運転中ならワールドの強制降車で降ろす', () => {
    const { ai, thief, eject, world } = setupTheft({ isNpc: false, driverId: 'p1' });
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(world.forceExitVehicle).toHaveBeenCalledWith('p1', 2.0);
    expect(eject).not.toHaveBeenCalled();
  });

  it('勢力車を奪うと半径 25m 未満の同勢力の生存メンバーだけが泥棒と交戦する', () => {
    const { ai, thief, pedestrians } = setupTheft({ hansyaId: 'g1' });
    const near = makePed('hansya_member', 40, 30, { id: 'm1', hansyaId: 'g1' });
    const edge = makePed('hansya_member', 30, 55, { id: 'm2', hansyaId: 'g1' });
    const dead = makePed('hansya_member', 31, 30, { id: 'm3', hansyaId: 'g1', alive: false });
    const otherGang = makePed('hansya_member', 31, 30, { id: 'm4', hansyaId: 'g2' });
    const civilian = makePed('civilian', 31, 30, { id: 'm5', hansyaId: 'g1' });
    pedestrians.push(near, edge, dead, otherGang, civilian);
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(near.state).toBe('combat');
    expect(near.targetId).toBe(thief.id);
    for (const ped of [edge, dead, otherGang, civilian]) {
      expect(ped.state).toBe('walk');
      expect(ped.targetId).toBeUndefined();
    }
  });

  it('勢力車でなければ周囲の勢力メンバーは反応しない', () => {
    const { ai, thief, pedestrians } = setupTheft();
    const member = makePed('hansya_member', 31, 30, { id: 'm1' });
    pedestrians.push(member);
    ai.updateStealCarPedestrian(thief, 0.1);
    expect(member.state).toBe('walk');
  });
});

describe('updateStealCarPedestrian: 奪った車の逃走経路（道路グラフの BFS）', () => {
  /**
   * 道路グラフ付きで強奪する
   * @param nodes - ノード座標
   * @param edges - 経路の両端
   * @param randomValue - ゴール選択の乱数値
   * @param carPos - 車両位置
   * @returns 設定された逃走経路
   */
  function stealWithGraph(
    nodes: Record<string, [number, number]>,
    edges: Array<[string | undefined, string | undefined]>,
    randomValue: number,
    carPos: [number, number] = [11, 5],
  ) {
    const { ai, world } = setup();
    world.laneNetwork = {
      nodes: new Map(Object.entries(nodes).map(([id, [x, y]]) => [id, { x, y }])),
      paths: new Map(edges.map(([fromNodeId, toNodeId], i) => [`p${i}`, { fromNodeId, toNodeId }])),
    };
    world.randomValue = randomValue;
    const car = makeVehicle('car1', { x: carPos[0], y: carPos[1] });
    world.vehicles.set(car.id, car);
    const thief = makePed('car_thief', carPos[0], carPos[1], { state: 'steal_car', targetId: car.id });
    ai.updateStealCarPedestrian(thief, 0.1);
    return car.aiDriver?.thiefRoutePoints;
  }

  const line: Record<string, [number, number]> = { A: [10, 5], B: [20, 5], C: [30, 5] };

  it('最寄りノードから BFS 順の候補を乱数で選び、起点からゴールまでの座標列にする', () => {
    expect(
      stealWithGraph(
        line,
        [
          ['A', 'B'],
          ['B', 'C'],
        ],
        0,
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
    ]);
    expect(
      stealWithGraph(
        line,
        [
          ['A', 'B'],
          ['B', 'C'],
        ],
        0.99,
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
      { x: 30, y: 5 },
    ]);
  });

  it('経路は向きを問わず双方向につながる', () => {
    expect(
      stealWithGraph(
        line,
        [
          ['B', 'A'],
          ['C', 'B'],
        ],
        0.99,
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
      { x: 30, y: 5 },
    ]);
  });

  it('最寄りノードが同距離なら先に見つかったノードを起点にする', () => {
    const nodes: Record<string, [number, number]> = { A: [10, 5], B: [12, 5], C: [30, 5] };
    expect(
      stealWithGraph(
        nodes,
        [
          ['A', 'C'],
          ['B', 'C'],
        ],
        0.99,
        [11, 5],
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 30, y: 5 },
      { x: 12, y: 5 },
    ]);
  });

  it('最寄りノードは座標差の距離で選ぶ', () => {
    const nodes: Record<string, [number, number]> = { A: [-50, -50], B: [100, 100], C: [120, 100] };
    expect(
      stealWithGraph(
        nodes,
        [
          ['A', 'C'],
          ['B', 'C'],
        ],
        0,
        [100, 100],
      ),
    ).toEqual([
      { x: 100, y: 100 },
      { x: 120, y: 100 },
    ]);
  });

  it('同じ組の経路が重複しても候補は重複しない', () => {
    expect(
      stealWithGraph(
        line,
        [
          ['A', 'B'],
          ['A', 'B'],
          ['B', 'A'],
          ['B', 'C'],
        ],
        0.6,
      ),
    ).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
      { x: 30, y: 5 },
    ]);
  });

  it('自己ループや端点の欠けた経路は隣接に含めない', () => {
    expect(
      stealWithGraph(
        line,
        [
          ['A', 'A'],
          ['A', undefined],
          [undefined, 'B'],
        ],
        0.5,
      ),
    ).toBeUndefined();
  });

  it('ノードが 2 未満なら経路を作らない', () => {
    expect(stealWithGraph({ A: [10, 5] }, [], 0)).toBeUndefined();
    expect(stealWithGraph({ A: [10, 5], B: [20, 5] }, [['A', 'B']], 0)).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
    ]);
  });

  it('座標のないノードをゴールに選ぶと 2 点に満たず経路なしになる', () => {
    expect(stealWithGraph(line, [['A', 'ghost']], 0.5)).toBeUndefined();
  });

  it('巡回するグラフでも各ノードを一度だけ訪れる', () => {
    const square: Record<string, [number, number]> = { A: [10, 5], B: [20, 5], C: [20, 15], D: [10, 15] };
    const edges: Array<[string, string]> = [
      ['A', 'B'],
      ['B', 'C'],
      ['C', 'D'],
      ['D', 'A'],
    ];
    expect(stealWithGraph(square, edges, 0.99)).toEqual([
      { x: 10, y: 5 },
      { x: 20, y: 5 },
      { x: 20, y: 15 },
    ]);
    expect(stealWithGraph(square, edges, 0.5)).toEqual([
      { x: 10, y: 5 },
      { x: 10, y: 15 },
    ]);
  });
});
