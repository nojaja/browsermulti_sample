import { describe, expect, it } from 'vitest';
import type { LaneNetwork, LanePath } from '../../../src/domain/road/laneNetwork';
import { VEHICLES } from '../../../src/game-app/game/constants';
import { hasPriorityOncomingVehicle, rightTurnYieldSpeed } from '../../../src/game-app/game/npc/traffic/lane/RightTurnYield';
import type { VehicleActor } from '../../../src/game-app/game/WorldTypes';

/**
 * 経路を作る
 * @param patch 上書きする値
 * @returns 経路
 */
function lanePath(patch: Partial<LanePath>): LanePath {
  return {
    id: 'turn',
    kind: 'connector',
    edgeId: null,
    nodeId: 'cross',
    fromNodeId: null,
    toNodeId: null,
    laneIndex: 0,
    laneCount: 1,
    points: [
      [0, 0],
      [LENGTH * DIR_X, LENGTH * DIR_Y],
    ],
    cum: [0, LENGTH],
    length: LENGTH,
    next: [],
    stopS: null,
    turn: 'right',
    leftId: null,
    rightId: null,
    ...patch,
  };
}

/** 右折接続路の向き [rad]・長さ [m] と、交差予定点（長さの 55%）。対向車はこの逆の向きに走る */
const HEADING = 0.5;
const LENGTH = 20;
const [DIR_X, DIR_Y] = [Math.cos(HEADING), Math.sin(HEADING)];
const CROSS = [11 * DIR_X, 11 * DIR_Y] as const;
const TURN = lanePath({});
const NET = {
  paths: new Map(
    [
      TURN,
      lanePath({ id: 'turnElsewhere', nodeId: 'other' }),
      lanePath({ id: 'straight', turn: 'straight' }),
      lanePath({ id: 'laneIn', kind: 'lane', nodeId: null, toNodeId: 'cross', turn: 'straight' }),
      lanePath({ id: 'laneAway', kind: 'lane', nodeId: null, toNodeId: 'other', turn: 'straight' }),
    ].map((p) => [p.id, p]),
  ),
} as unknown as LaneNetwork;

/** 対向車の指定 */
interface Oncoming {
  /** 交差予定点までの距離 [m]（通り過ぎていれば負） */
  along?: number;
  lateral?: number;
  speed?: number;
  /** 真っすぐ向かってくる向きからのずれ [度] */
  turnDeg?: number;
  id?: string;
  exploded?: boolean;
  aiDriver?: Partial<NonNullable<VehicleActor['aiDriver']>> | null;
}

/**
 * 交差予定点へ向かう対向車を作る
 * @param o 指定
 * @returns 車両
 */
function oncoming(o: Oncoming = {}): VehicleActor {
  const { along = 20, lateral = 0, speed = 10, turnDeg = 0, id = 'other', exploded = false, aiDriver = null } = o;
  const angle = HEADING + Math.PI + (turnDeg * Math.PI) / 180;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return {
    id,
    exploded,
    aiDriver,
    angle,
    x: CROSS[0] - c * along + s * lateral,
    y: CROSS[1] - s * along - c * lateral,
    vx: c * speed,
    vy: s * speed,
    category: 'compact',
  } as unknown as VehicleActor;
}

const SELF = oncoming({ id: 'self' });

/**
 * 対向車に譲るか（一覧から探す場合と、X 順の一覧から探す場合で同じ結果になることも確かめる）
 * @param cars 他の車両
 * @param path 右折接続路
 * @returns 譲るなら true
 */
function yields(cars: VehicleActor[], path = TURN): boolean {
  const all = [SELF, ...cars].sort((a, b) => a.x - b.x);
  const scanned = hasPriorityOncomingVehicle(SELF, NET, path, all, null);
  expect(hasPriorityOncomingVehicle(SELF, NET, path, [], all)).toBe(scanned);
  return scanned;
}

describe('右折車が譲る対向車の範囲', () => {
  it.each<[string, Oncoming, boolean]>([
    ['30m 手前まで', { along: 29.9 }, true],
    ['30m より遠い', { along: 30.1, speed: 20 }, false],
    ['交差予定点を 2.5m 過ぎるまで', { along: -2.4 }, true],
    ['2.5m より通り過ぎた', { along: -2.6 }, false],
    ['横へ 12m まで', { lateral: 11.9 }, true],
    ['反対の横へ 12m まで', { lateral: -11.9 }, true],
    ['横へ 12m より離れた', { lateral: 12.1 }, false],
    ['反対の横へ 12m より離れた', { lateral: -12.1 }, false],
    ['向きのずれが 40 度以内', { turnDeg: 39 }, true],
    ['向きのずれが 40 度を超える', { turnDeg: 41 }, false],
    ['反対側へ向きのずれが 40 度を超える', { turnDeg: -41 }, false],
    ['同じ向きに走っている', { turnDeg: 180, along: 5 }, false],
    ['4 秒以内に着く', { along: 20, speed: 5.01 }, true],
    ['着くまで 4 秒を超える', { along: 20, speed: 4.9 }, false],
    ['6m より手前で止まっている', { along: 6.1, speed: 0.4 }, false],
    ['6m より手前で 4 秒を超える', { along: 6.1, speed: 1.5 }, false],
    ['交差点の中を低速で通過中', { along: 5.9, speed: 0.2 }, true],
    ['交差点の中で止まっている', { along: 5.9, speed: 0.19 }, false],
    ['爆発した車両', { exploded: true }, false],
    ['自分', { id: 'self' }, false],
  ])('%s', (_label, spec, expected) => {
    expect(yields([oncoming(spec)])).toBe(expected);
  });

  it('範囲外の車両に混ざっていても、X 順の一覧から見つける', () => {
    const far = [-60, -30, 45, 60, 90].map((along, i) => oncoming({ along, id: `far${i}` }));
    expect(yields(far)).toBe(false);
    expect(yields([...far, oncoming({ along: 29 })])).toBe(true);
    expect(yields([...far, oncoming({ along: -2 })])).toBe(true);
  });

  it('斜めに進む速さは、向きによらず大きさで測る', () => {
    const car = oncoming({ along: 5 });
    Object.assign(car, { vx: 0, vy: 0.3 });
    expect(yields([car])).toBe(true);
  });
});

describe('範囲のちょうど端', () => {
  // 端数の出ない東向きの接続路（交差予定点は (11, 0)、対向車は西向き）
  const east = lanePath({
    points: [
      [0, 0],
      [LENGTH, 0],
    ],
  });

  it.each([
    { along: 20, speed: 5, why: 'ちょうど 4 秒で着く' },
    { along: 6, speed: 0.2, why: 'ちょうど 6m 手前を最低の速さで通過中' },
    { along: 30, speed: 10, why: 'ちょうど 30m 手前' },
    { along: -2.5, speed: 10, why: 'ちょうど 2.5m 過ぎた' },
  ])('$why なら譲る', ({ along, speed }) => {
    const car = Object.assign(oncoming(), { angle: Math.PI, x: 11 + along, y: 0, vx: -speed, vy: 0 });
    expect(yields([car], east)).toBe(true);
  });
});

describe('対向の右折車には譲らない', () => {
  it.each<[string, Oncoming['aiDriver'], boolean]>([
    ['同じ交差点を右折中', { laneId: 'turn' }, false],
    ['別の交差点を右折中', { laneId: 'turnElsewhere' }, true],
    ['直進の接続路を走行中', { laneId: 'straight' }, true],
    ['この交差点へ入る車線で右折予定', { laneId: 'laneIn', laneRouteTurn: 'right' }, false],
    ['この交差点へ入る車線で直進予定', { laneId: 'laneIn', laneRouteTurn: 'straight' }, true],
    ['別の交差点へ入る車線で右折予定', { laneId: 'laneAway', laneRouteTurn: 'right' }, true],
    ['次にこの交差点の右折路へ入る', { laneId: 'laneAway', laneRouteTurn: 'right', laneNextId: 'turn' }, false],
    ['次に別の交差点の右折路へ入る', { laneRouteTurn: 'right', laneNextId: 'turnElsewhere' }, true],
    ['次に直進路へ入る', { laneRouteTurn: 'right', laneNextId: 'straight' }, true],
    ['次に車線へ入る', { laneRouteTurn: 'right', laneNextId: 'laneIn' }, true],
    ['経路の無い車両', {}, true],
  ])('%s', (_label, aiDriver, expected) => {
    expect(yields([oncoming({ aiDriver })])).toBe(expected);
  });

  it('交差点の番号が無い接続路では、右折中・右折予定ならどこでも譲らない', () => {
    const path = lanePath({ nodeId: null });
    expect(yields([oncoming({ aiDriver: { laneId: 'turnElsewhere' } })], path)).toBe(false);
    expect(yields([oncoming({ aiDriver: { laneRouteTurn: 'right' } })], path)).toBe(false);
    expect(yields([oncoming({ aiDriver: { laneRouteTurn: 'left' } })], path)).toBe(true);
  });
});

describe('譲るときの速度の上限', () => {
  const half = VEHICLES.compact.lengthMeters / 2;

  /**
   * 車体の前端の位置から速度の上限を求める
   * @param front 接続路に沿った前端の位置 [m]
   * @param opts 経路・経過時間・対向車がいるか
   * @param opts.path 経路
   * @param opts.dt 経過時間 [s]
   * @param opts.cars 他の車両
   * @returns 速度の上限 [m/s]
   */
  function limit(front: number, opts: { path?: LanePath; dt?: number; cars?: VehicleActor[] } = {}): number {
    const { path = TURN, dt = 0.01, cars = [oncoming()] } = opts;
    return rightTurnYieldSpeed(SELF, NET, path, front - half, dt, cars, null);
  }

  it('待機位置（接続路の 35%）の 0.5m 手前で止まれる速度に抑える', () => {
    expect(limit(2)).toBeCloseTo(Math.sqrt(2 * 9 * 4.5), 9);
    expect(limit(6.4)).toBeCloseTo(Math.sqrt(2 * 9 * 0.1), 6);
    expect(limit(6.6)).toBe(0);
  });

  it('1 回の更新で待機位置を越えない', () => {
    expect(limit(6, { dt: 0.5 })).toBeCloseTo(1, 9);
    expect(limit(6.499, { dt: 0 })).toBeCloseTo(Math.sqrt(2 * 9 * 0.001), 6);
    expect(limit(6.49999, { dt: 0 })).toBeCloseTo(0.01, 6);
  });

  it('待機位置を 1.5m 越えていれば、そのまま抜ける', () => {
    expect(limit(8.4)).toBe(0);
    expect(limit(8.5)).toBe(0);
    expect(limit(8.6)).toBe(Infinity);
  });

  it('対向車がいない・右折の接続路でないときは抑えない', () => {
    expect(limit(2, { cars: [] })).toBe(Infinity);
    expect(limit(2, { path: lanePath({ turn: 'left' }) })).toBe(Infinity);
    expect(limit(2, { path: lanePath({ kind: 'lane' }) })).toBe(Infinity);
  });
});
