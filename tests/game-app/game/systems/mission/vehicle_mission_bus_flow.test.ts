import { describe, expect, it } from 'vitest';
import type { MapProject } from '../../../../../src/domain/schema/mapSchema';
import { doorExitPoint } from '../../../../helpers/game/boarding';
import {
  board,
  finishNpcExits,
  makeCivilian,
  makeMissionPort,
  type MissionContext,
  makePlayer,
} from '../../../../helpers/game/missionPortFixture';
import { seatPassengers } from '../../../../helpers/world/occupants';

/** 東向き停留所の停車位置の Y 座標（道路 e0 の y=100 から路肩側へ寄った位置） */
const EAST_Y = 94.6;

/**
 * 4 車線道路を持つバス停テスト用プロジェクトを作る。
 * 道路 e0 は (0,100)→(600,100)、追加道路は指定の両端で作る。
 * e0 の東向き停留所は x = 31.5 + 120k（y = 94.6）、西向きは x = 88 + 120k（y = 105.4）に並ぶ。
 * @param extraRoads 追加道路の両端
 * @param mainRoad 主道路 e0 の両端
 * @param spec プロジェクト仕様の上書き
 * @returns マッププロジェクト
 */
function busProject(
  extraRoads: Array<[[number, number], [number, number]]> = [],
  mainRoad: [[number, number], [number, number]] = [
    [0, 100],
    [600, 100],
  ],
  spec: Record<string, unknown> = {},
): MapProject {
  const roads: Array<[[number, number], [number, number]]> = [mainRoad, ...extraRoads];
  return {
    version: '3.0',
    spec: {
      name: 'bus',
      description: '',
      chunksX: 3,
      chunksY: 2,
      seed: 42,
      hasCircularTrain: false,
      biomes: [],
      ...spec,
    },
    nodes: roads.flatMap(([a, b], i) => [
      { id: `a${i}`, x: a[0], y: a[1], z: 0 },
      { id: `b${i}`, x: b[0], y: b[1], z: 0 },
    ]),
    edges: roads.map((_, i) => ({
      id: `e${i}`,
      kind: 'road',
      from: `a${i}`,
      to: `b${i}`,
      geometryType: 'line',
      roadProfile: 'R2_4L',
      elevationMode: 'ground',
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
      controlPoints: [],
    })),
    zoningAreas: [],
    terrainCells: [],
    objects: [],
  } as unknown as MapProject;
}

/**
 * バスに乗車させる。
 * @param x 車両X
 * @param y 車両Y
 * @param angle 車両の向き
 * @param project マッププロジェクト
 * @param randoms 乱数列
 * @returns テスト文脈
 */
function startBus(x: number, y: number, angle = 0, project: MapProject | null = busProject(), randoms = [0]) {
  return board(makeMissionPort({ project, randoms }), 'bus', x, y, angle);
}

/**
 * バスを指定位置へ移動して停車させ、1 ティック進める。
 * @param ctx テスト文脈
 * @param x 停車X
 * @param y 停車Y
 * @param dt 経過時間
 */
function stopAt(ctx: MissionContext, x: number, y = EAST_Y, dt = 0.1): void {
  ctx.car.x = x;
  ctx.car.y = y;
  ctx.car.vx = 0;
  ctx.car.vy = 0;
  ctx.sys.step(dt);
}

/**
 * 指定位置の周囲に市民NPCを並べる。
 * @param ctx テスト文脈
 * @param offsets バスからの相対位置
 * @returns 追加したNPCのID
 */
function addCivilians(ctx: MissionContext, offsets: Array<[number, number]>): string[] {
  return offsets.map(([dx, dy], i) => {
    const id = `civ_${ctx.port.pedestrians.length}_${i}`;
    ctx.port.pedestrians.push(makeCivilian(id, ctx.car.x + dx, ctx.car.y + dy));
    return id;
  });
}

/**
 * 最初の停留所 (31.5) に着いて乗客 3 人を乗せ始めた状態にする。
 * @param randoms 乱数列
 * @returns テスト文脈と乗客ID
 */
function boardThreeAtFirstStop(randoms = [0]): { ctx: MissionContext; ids: string[] } {
  const ctx = startBus(0, EAST_Y, 0, busProject(), randoms);
  stopAt(ctx, 31.5);
  const ids = addCivilians(ctx, [
    [2.6, 0],
    [10, 0],
    [0, 15],
  ]);
  stopAt(ctx, 31.5);
  return { ctx, ids };
}

/**
 * 3 人を乗せ終えて次の停留所 (271.5) へ向かう状態にする。
 * @param randoms 乱数列
 * @returns テスト文脈
 */
function driveWithThree(randoms = [0]): MissionContext {
  const { ctx } = boardThreeAtFirstStop(randoms);
  ctx.car.x = 131.5;
  ctx.sys.step(4.5);
  return ctx;
}

/**
 * 現在のミッションを返す。
 * @param ctx テスト文脈
 * @returns ミッション
 */
function mission(ctx: MissionContext) {
  return ctx.sys.getMissionByVehicle(ctx.car.id);
}

describe('バスミッション: 最初の停留所', () => {
  it('乗車時に同じ進行方向の最寄り停留所を目的地にし、乗客状態を初期化する', () => {
    const ctx = startBus(0, EAST_Y);
    expect(mission(ctx)).toMatchObject({
      mode: 'bus',
      phase: 'driving',
      hasDestination: true,
      destX: 31.5,
      destY: EAST_Y,
      destYaw: 0,
      destKind: 'road',
      startX: 0,
      distanceMeters: 31.5,
      rewardPlayerId: null,
      passengerNpcIds: [],
      onboardPassengerCount: 0,
      passengerCapacity: 12,
      hasDropoff: false,
      pickupStop: { key: 'e0:1:32', x: 31.5, y: EAST_Y, yaw: 0 },
      alightCount: 0,
      recentBusStopKeys: [],
    });
    expect(mission(ctx)?.passengerCooldownSec).toBeUndefined();
    expect(ctx.sys.recentEvents).toEqual([expect.objectContaining({ type: 'started', x: 31.5 })]);
    expect(ctx.port.recentHudNotices).toEqual([{ playerId: 'p1', kind: 'pickup', text: '最初の停留所へ向かえ！' }]);
  });

  it('停車範囲（10m 以内）の停留所はそのまま選び、通り過ぎていれば次の停留所を選ぶ', () => {
    expect(mission(startBus(21.6, EAST_Y))?.destX).toBe(31.5);
    expect(mission(startBus(41.5, EAST_Y))?.destX).toBe(31.5);
    expect(mission(startBus(41.6, EAST_Y))?.destX).toBe(151.5);
  });

  it('西向きなら西向きの停留所を選ぶ', () => {
    expect(mission(startBus(600, 105.4, Math.PI))).toMatchObject({ destX: 568, destY: 105.4 });
  });

  it('進行方向と 60 度以上ずれた停留所しか無ければ目的地なしで待つ', () => {
    const ctx = startBus(0, EAST_Y, (70 * Math.PI) / 180);
    expect(mission(ctx)).toMatchObject({ phase: 'idle_taxi', hasDestination: false });
    expect(ctx.sys.recentEvents).toHaveLength(0);
  });

  it('停留所の無いマップでは目的地なしで待ち、乗客を出さない', () => {
    const ctx = startBus(0, 0, 0, null);
    expect(mission(ctx)).toMatchObject({ phase: 'idle_taxi', hasDestination: false, npcId: null });
    expect(ctx.port.pedestrians).toHaveLength(0);
    expect(ctx.port.recentHudNotices).toHaveLength(0);
  });

  it('タクシーにはバス停の目的地を付けない', () => {
    const ctx = board(makeMissionPort({ project: busProject() }), 'taxi', 0, EAST_Y);
    expect(mission(ctx)).toMatchObject({ mode: 'taxi', phase: 'idle_taxi', hasDestination: false });
  });

  it('同じ車線（横ずれ 6.5m 以内）の前方停留所を、別車線のより近い停留所より優先する', () => {
    const project = busProject([
      [
        [60, 150],
        [660, 150],
      ],
    ]);
    expect(mission(startBus(180, EAST_Y, 0, project))?.destX).toBe(271.5);
    expect(mission(startBus(180, EAST_Y + 6.5, 0, project))?.destX).toBe(271.5);
    expect(mission(startBus(180, EAST_Y + 6.6, 0, project))?.destX).toBe(211.5);
  });

  it('同じ車線でも後方の停留所は選ばない', () => {
    expect(mission(startBus(300, EAST_Y))?.destX).toBe(391.5);
  });

  it('別車線の停留所は進行方向との内積 0.25 以上のものだけを選ぶ', () => {
    expect(mission(startBus(11.5, EAST_Y + 100))?.destX).toBe(151.5);
    expect(mission(startBus(0, EAST_Y + 100, Math.PI / 3))?.destX).toBe(391.5);
  });

  it('セーフエリアに境界線があれば、余白 6.5m の内側の停留所だけを選ぶ', () => {
    const bordered = busProject(
      [],
      [
        [50, 300],
        [800, 300],
      ],
      { chunksX: 4, chunksY: 3, hasBorderPadding: true },
    );
    expect(mission(startBus(150, 294.6, 0, bordered))?.destX).toBe(321.5);
    const open = busProject(
      [],
      [
        [-27, 100],
        [600, 100],
      ],
    );
    expect(mission(startBus(-20, EAST_Y, 0, open))?.destX).toBe(4.5);
  });

  it('別車線の停留所は 420m 以内のものだけを選ぶ', () => {
    expect(mission(startBus(-380, EAST_Y + 10))?.destX).toBe(31.5);
    expect(mission(startBus(-400, EAST_Y + 10))?.hasDestination).toBe(false);
  });
});

describe('バスミッション: 停留所での乗車', () => {
  it('乗客ゼロで停留所に着いても乗車マーカーを残し、付近に市民がいなければ待機する', () => {
    const ctx = startBus(0, EAST_Y);
    stopAt(ctx, 31.5);
    expect(mission(ctx)).toMatchObject({
      phase: 'idle_taxi',
      hasDestination: true,
      destX: 31.5,
      pickupStop: { key: 'e0:1:32' },
      passengerNpcIds: [],
      npcId: null,
      recentBusStopKeys: ['e0:1:32'],
      currentBusStopKey: 'e0:1:32',
    });
  });

  it('停留所 10m 以内で停車中に付近の市民を乗車待ちにする', () => {
    const { ctx, ids } = boardThreeAtFirstStop();
    expect(mission(ctx)).toMatchObject({
      phase: 'waiting_passenger',
      passengerNpcIds: ids,
      npcId: ids[0],
      phaseElapsedSec: 0,
    });
    for (const id of ids) {
      expect(ctx.port.pedestrians.find((p) => p.id === id)?.missionOwnerId).toBe(ctx.car.id);
    }
  });

  it('車両のそばに着いた乗客から乗り込み、残りは歩き続ける', () => {
    const { ctx, ids } = boardThreeAtFirstStop();
    ctx.sys.step(0.1);
    const [first, second] = ctx.port.pedestrians;
    expect(first.boarding).toMatchObject({ kind: 'enter', side: -1, asPassenger: true });
    expect(second.boarding).toBeNull();
    expect(second.x).toBeCloseTo(41.5 - 0.42, 9);
    for (let i = 0; i < 60 && ctx.port.pedestrians.includes(first); i++) ctx.sys.step(0.05);
    expect(mission(ctx)).toMatchObject({ passengerNpcIds: [ids[1], ids[2]], onboardPassengerCount: 1 });
    expect(ctx.port.pedestrians.map((p) => p.id)).toEqual([ids[1], ids[2]]);
  });

  it('4.5 秒経つと残りの乗客も乗り込み、次の停留所を目的地にする', () => {
    const { ctx } = boardThreeAtFirstStop();
    ctx.car.x = 131.5;
    ctx.sys.step(0.5);
    ctx.sys.step(3.5);
    expect(mission(ctx)?.passengerNpcIds).toHaveLength(3);
    ctx.sys.clearTickEvents();
    ctx.sys.step(0.5);
    expect(mission(ctx)).toMatchObject({
      phase: 'driving',
      hasDestination: true,
      destX: 271.5,
      startX: 131.5,
      distanceMeters: 140,
      onboardPassengerCount: 3,
      passengerNpcIds: [],
      npcId: null,
    });
    expect(ctx.port.pedestrians).toHaveLength(0);
    expect(ctx.sys.recentEvents).toEqual([expect.objectContaining({ type: 'started', x: 271.5 })]);
    expect(ctx.port.recentHudNotices.at(-1)).toEqual({
      playerId: 'p1',
      kind: 'pickup',
      text: '乗客3人乗車！次の停留所へ向かえ！',
    });
  });

  it('乗車待ちの乗客が死亡したら人数に数えず、全員いなくなれば待機に戻る', () => {
    const { ctx, ids } = boardThreeAtFirstStop();
    for (const p of ctx.port.pedestrians) {
      if (p.id === ids[1]) p.state = 'dead';
      else p.alive = false;
    }
    ctx.sys.step(0.1);
    expect(mission(ctx)).toMatchObject({
      phase: 'idle_taxi',
      onboardPassengerCount: 0,
      passengerNpcIds: [],
      npcId: null,
      hasDropoff: false,
    });
  });

  it('乗車できるのは生きている未割り当ての市民で、18m 以内の者だけ', () => {
    const ctx = startBus(0, EAST_Y);
    stopAt(ctx, 31.5);
    const peds = [
      makeCivilian('dead', 32, EAST_Y, { alive: false }),
      makeCivilian('deadState', 32, EAST_Y, { state: 'dead' }),
      makeCivilian('cop', 32, EAST_Y, { role: 'cop' }),
      makeCivilian('owned', 32, EAST_Y, { missionOwnerId: 'other' }),
      makeCivilian('noTaxi', 32, EAST_Y, { noTaxiBoarding: true }),
      makeCivilian('alighted', 32, EAST_Y),
      makeCivilian('farX', 31.5 + 100, EAST_Y),
      makeCivilian('farY', 31.5, EAST_Y + 30),
      makeCivilian('justOut', 31.5 + 18.01, EAST_Y),
      makeCivilian('edge', 31.5 + 18, EAST_Y),
    ];
    ctx.port.pedestrians.push(...peds);
    ctx.sys.alightedTaxiNpcIds.add('alighted');
    stopAt(ctx, 31.5);
    expect(mission(ctx)?.passengerNpcIds).toEqual(['edge']);
  });

  it('一度に乗るのは最大 4 人まで', () => {
    const ctx = startBus(0, EAST_Y);
    stopAt(ctx, 31.5);
    const ids = addCivilians(
      ctx,
      Array.from({ length: 6 }, (_, i) => [i + 1, 0] as [number, number]),
    );
    stopAt(ctx, 31.5);
    expect(mission(ctx)?.passengerNpcIds).toEqual(ids.slice(0, 4));
  });

  it('定員 12 人の空きを超えては乗せない', () => {
    const ctx = startBus(0, EAST_Y);
    stopAt(ctx, 31.5);
    seatPassengers(ctx.car, 10);
    const ids = addCivilians(ctx, [
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    stopAt(ctx, 31.5);
    expect(mission(ctx)?.passengerNpcIds).toEqual(ids.slice(0, 2));
  });

  it('満員なら乗車マーカーを消し、乗車させずに次の停留所へ向かう', () => {
    const ctx = startBus(0, EAST_Y);
    stopAt(ctx, 31.5);
    seatPassengers(ctx.car, 12);
    addCivilians(ctx, [[1, 0]]);
    stopAt(ctx, 31.5);
    expect(mission(ctx)).toMatchObject({
      phase: 'driving',
      destX: 151.5,
      hasDropoff: true,
      onboardPassengerCount: 12,
    });
    expect(mission(ctx)?.pickupStop).toBeUndefined();
    expect(ctx.port.pedestrians[0].missionOwnerId).toBeNull();
  });

  it('乗客がいて先に停留所が無ければ、向きを問わず最寄りの別の停留所を降車地点にする', () => {
    const ctx = startBus(500, EAST_Y);
    stopAt(ctx, 511.5);
    seatPassengers(ctx.car, 12);
    ctx.sys.clearTickEvents();
    stopAt(ctx, 511.5);
    expect(mission(ctx)).toMatchObject({ phase: 'driving', hasDropoff: true, destX: 568, destY: 105.4 });
    expect(ctx.sys.recentEvents).toEqual([expect.objectContaining({ type: 'started', x: 568 })]);
  });

  it('停車していない・運転者不在・停留所から遠い場合は乗車させない', () => {
    const moving = startBus(0, EAST_Y);
    stopAt(moving, 31.5);
    addCivilians(moving, [[1, 0]]);
    moving.car.vx = 1.21;
    moving.sys.step(0.1);
    expect(mission(moving)?.phase).toBe('idle_taxi');

    const slow = startBus(0, EAST_Y);
    stopAt(slow, 31.5);
    addCivilians(slow, [[1, 0]]);
    slow.car.vx = 1.2;
    slow.sys.step(0.1);
    expect(mission(slow)?.phase).toBe('waiting_passenger');

    const empty = startBus(0, EAST_Y);
    stopAt(empty, 31.5);
    addCivilians(empty, [[1, 0]]);
    empty.sys.onPlayerExitVehicle(empty.player, empty.car);
    empty.sys.step(0.1);
    expect(mission(empty)?.phase).toBe('idle_taxi');

    const near = startBus(0, EAST_Y);
    stopAt(near, 31.5);
    stopAt(near, 36.5);
    addCivilians(near, [[1, 0]]);
    near.sys.step(0.1);
    expect(mission(near)?.phase).toBe('waiting_passenger');

    const offRoad = startBus(0, EAST_Y);
    stopAt(offRoad, 31.5);
    stopAt(offRoad, 31.5, EAST_Y + 50);
    addCivilians(offRoad, [[1, 0]]);
    offRoad.sys.step(0.1);
    expect(mission(offRoad)).toMatchObject({ phase: 'driving', passengerNpcIds: [] });
  });

  it('目的地の停留所から 10m 以内で停車したときだけ到着とする', () => {
    /**
     * 指定位置で停車させたときに到着して待機へ移るかを返す
     * @param x 停車X
     * @param vx 停車時の速度X
     * @param exit 運転者を降ろすか
     * @returns 到着していれば true
     */
    const at = (x: number, vx = 0, exit = false) => {
      const ctx = startBus(0, EAST_Y);
      if (exit) ctx.sys.onPlayerExitVehicle(ctx.player, ctx.car);
      ctx.car.x = x;
      ctx.car.y = EAST_Y;
      ctx.car.vx = vx;
      ctx.sys.step(0.1);
      return mission(ctx)?.phase === 'idle_taxi';
    };
    expect(at(41.5)).toBe(true);
    expect(at(41.51)).toBe(false);
    expect(at(31.5, 1.21)).toBe(false);
    expect(at(31.5, 0, true)).toBe(false);
  });
});

describe('バスミッション: 停留所の巡回履歴', () => {
  /**
   * 最初の停留所に満員で停車させ、次の停留所を選ばせる。
   * @param recent 事前の巡回履歴
   * @returns 選ばれた停留所のX（無ければ null）とミッション
   */
  function nextStopWithHistory(recent: string[]) {
    const ctx = startBus(0, EAST_Y);
    stopAt(ctx, 31.5);
    const m = mission(ctx);
    if (m) m.recentBusStopKeys = recent;
    seatPassengers(ctx.car, 12);
    stopAt(ctx, 31.5);
    const after = mission(ctx);
    return { destX: after?.hasDestination ? after.destX : null, mission: after };
  }

  it('直近に巡回した停留所は次の目的地から外す', () => {
    expect(nextStopWithHistory(['e0:1:152']).destX).toBe(271.5);
  });

  it('前方の停留所がすべて履歴にあれば、現在の停留所以外から選ぶ', () => {
    expect(nextStopWithHistory(['e0:1:152', 'e0:1:272', 'e0:1:392', 'e0:1:512']).destX).toBe(151.5);
  });

  it('履歴は重複を末尾へ移し、直近 5 件だけ残す', () => {
    expect(nextStopWithHistory(['k1', 'k2', 'k3', 'k4', 'k5']).mission?.recentBusStopKeys).toEqual([
      'k2',
      'k3',
      'k4',
      'k5',
      'e0:1:32',
    ]);
    expect(nextStopWithHistory(['e0:1:32', 'k2']).mission?.recentBusStopKeys).toEqual(['k2', 'e0:1:32']);
  });
});

describe('バスミッション: 降車と報酬', () => {
  it('停留所に着くと乱数で決めた人数を左（歩道側）の扉から順に降ろす', () => {
    const ctx = driveWithThree([0.5]);
    const riders = [...ctx.car.passengers];
    stopAt(ctx, 271.5);
    const m = mission(ctx);
    expect(m).toMatchObject({
      phase: 'alighting',
      alightCount: 2,
      lockedHpRatio: 1,
      rewardPlayerId: 'p1',
      recentBusStopKeys: ['e0:1:32', 'e0:1:272'],
    });
    const ids = m?.passengerNpcIds ?? [];
    expect(ids).toHaveLength(2);
    expect(m?.npcId).toBe(ids[0]);
    // 先に乗った本人から降りる
    const out = ctx.port.pedestrians.filter((p) => ids.includes(p.id));
    expect(out).toEqual(riders.slice(0, 2));
    expect(ctx.car.passengers).toEqual(riders.slice(2));
    expect(out.map((p) => p.boarding?.side)).toEqual([-1, -1]);
    expect(out.map((p) => p.boarding?.time)).toEqual([expect.closeTo(0, 9), expect.closeTo(-0.3, 9)]);
    finishNpcExits(ctx);
    for (const p of out) expect(p.y).toBeCloseTo(doorExitPoint(ctx.car, -1).y, 9);
  });

  it('降車人数は 1 人〜乗車人数の範囲で決まる', () => {
    /**
     * 乱数値に対する降車人数を返す
     * @param r 乱数値
     * @returns 降車人数
     */
    const count = (r: number) => {
      const ctx = driveWithThree([r]);
      stopAt(ctx, 271.5);
      return mission(ctx)?.alightCount;
    };
    expect(count(0)).toBe(1);
    expect(count(0.99)).toBe(3);
  });

  it('降車客は 1.2 秒歩いてから解放され、人数倍の報酬を受け取る', () => {
    const ctx = driveWithThree([0.5]);
    stopAt(ctx, 271.5);
    const ids = mission(ctx)?.passengerNpcIds ?? [];
    const [first, second] = ids.map((id) => ctx.port.pedestrians.find((p) => p.id === id));
    finishNpcExits(ctx);
    const doorY = doorExitPoint(ctx.car, -1).y;
    if (second) second.state = 'dead';
    ctx.sys.step(0.6);
    expect(first?.y).toBeCloseTo(doorY - 4.2 * 0.6, 9);
    expect(second?.y).toBeCloseTo(doorY, 9);
    expect(mission(ctx)?.phase).toBe('alighting');

    ctx.sys.step(0.6);
    expect(ctx.scores.get('p1')).toBe(1780);
    expect(ctx.port.recentHudNotices.at(-1)?.text).toMatch(/^2人降車完了！ \+\$1,780$/);
    expect(mission(ctx)).toMatchObject({
      phase: 'driving',
      onboardPassengerCount: 1,
      passengerNpcIds: [],
      npcId: null,
      hasDropoff: true,
      destX: 391.5,
      lockedHpRatio: null,
      alightCount: 0,
    });
    expect(first?.missionOwnerId).toBeNull();
    expect(second?.missionOwnerId).toBeNull();
    expect(ctx.sys.alightedTaxiNpcIds.has(first?.id ?? '')).toBe(true);
  });

  it('降車中に乗り換えたプレイヤーではなく、運んだプレイヤーに報酬を払う', () => {
    const ctx = driveWithThree([0.5]);
    stopAt(ctx, 271.5);
    ctx.sys.onPlayerExitVehicle(ctx.player, ctx.car);
    ctx.sys.onPlayerEnterVehicle(makePlayer('p2'), ctx.car);
    finishNpcExits(ctx);
    ctx.sys.step(1.2);
    expect(ctx.scores.get('p1')).toBe(1780);
    expect(ctx.scores.has('p2')).toBe(false);
  });

  it('降車完了後は降車客を除く付近の市民を乗せる', () => {
    const ctx = driveWithThree([0.5]);
    stopAt(ctx, 271.5);
    const [civ] = addCivilians(ctx, [[1, -1]]);
    finishNpcExits(ctx);
    ctx.sys.step(1.2);
    expect(mission(ctx)).toMatchObject({ phase: 'waiting_passenger', passengerNpcIds: [civ] });
  });
});

describe('バスミッション: 乗車マーカーと降車マーカー（§4.7）', () => {
  it('乗客が乗ると降車マーカーを出し、乗車マーカーも停留所に残す', () => {
    const ctx = startBus(0, EAST_Y);
    stopAt(ctx, 31.5);
    addCivilians(ctx, [[2.6, 0]]);
    stopAt(ctx, 31.5);
    ctx.sys.step(4.5);
    expect(mission(ctx)).toMatchObject({
      hasDropoff: true,
      destX: 151.5,
      onboardPassengerCount: 1,
      passengerCapacity: 12,
      pickupStop: { x: 31.5 },
    });
  });

  it('停車を続ければ、定員に達するまで続けて乗せる', () => {
    const ctx = startBus(0, EAST_Y);
    stopAt(ctx, 31.5);
    addCivilians(
      ctx,
      Array.from({ length: 14 }, (_, i) => [2.6 + i * 0.5, 0] as [number, number]),
    );
    for (let i = 0; i < 600 && ctx.car.passengers.length < 12; i++) {
      ctx.sys.step(0.1);
      if (ctx.car.passengers.length < 12) expect(mission(ctx)?.pickupStop?.x).toBe(31.5);
    }
    ctx.sys.step(0.1);
    ctx.sys.step(0.1);
    expect(ctx.car.passengersCount).toBe(12);
    expect(mission(ctx)?.pickupStop).toBeUndefined();
    expect(ctx.port.pedestrians.filter((p) => p.missionOwnerId === null)).toHaveLength(2);
  });

  it('見つからなかった停留所も、運転中に進行方向へ現れたらすぐに出す', () => {
    const ctx = startBus(560, EAST_Y);
    expect(mission(ctx)).toMatchObject({ hasDestination: false });
    expect(ctx.sys.getMission('p1')).toBeNull();
    ctx.car.vx = 10;
    ctx.car.y = 105.4;
    ctx.car.angle = Math.PI;
    ctx.sys.step(0.5);
    expect(mission(ctx)).toMatchObject({ phase: 'driving', hasDestination: true, destX: 568 });
  });

  it('停まらずに通り過ぎた停留所の代わりに、次の停留所を出す', () => {
    const ctx = startBus(0, EAST_Y);
    ctx.car.vx = 10;
    ctx.car.x = 60;
    ctx.sys.step(0.1);
    expect(mission(ctx)).toMatchObject({ destX: 151.5, pickupStop: { x: 151.5 } });
  });

  it('乗客を乗せたまま乗り直すと、降車マーカーを出す', () => {
    const fx = makeMissionPort({ project: busProject() });
    const first = board(fx, 'bus', 0, EAST_Y);
    seatPassengers(first.car, 2);
    first.sys.step(0.1);
    expect(mission(first)).toMatchObject({ hasDropoff: true, onboardPassengerCount: 2, destX: 151.5 });
  });
});

describe('バスミッション: キャンセル', () => {
  it('キャンセルでは乗車待ちの乗客をすべて消す', () => {
    const { ctx } = boardThreeAtFirstStop();
    ctx.port.vehicles.delete(ctx.car.id);
    ctx.sys.step(0.1);
    expect(mission(ctx)).toBeNull();
    expect(ctx.port.pedestrians).toHaveLength(0);
  });

  it('失敗終了では乗車待ちの乗客を残して専用フラグを外す', () => {
    const { ctx, ids } = boardThreeAtFirstStop();
    ctx.sys.cancelMission(ctx.car.id, 'npc_dead');
    expect(ctx.port.pedestrians.map((p) => [p.id, p.missionOwnerId])).toEqual(ids.map((id) => [id, null]));
  });

  it('プレイヤーの乗り換えでは停留所の目的地を変えない', () => {
    const ctx = startBus(0, EAST_Y);
    ctx.sys.onPlayerEnterVehicle(makePlayer('p2'), ctx.car);
    expect(mission(ctx)).toMatchObject({ destX: 31.5, activePlayerId: 'p2' });
  });
});
