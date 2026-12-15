import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type LaneNetwork, type LanePath, lanePointAt } from '../src/domain/road/laneNetwork';
import { LaneDriver, snapToLane } from '../src/game-app/game/npc/LaneDriving';
import type { VehicleActor } from '../src/game-app/game/WorldState';
import {
  carAt,
  type LaneDriverInternals,
  pathById,
  setupCrossLanes,
  straightLane,
  vanAt,
} from './helpers/laneDriverFixture';

/**
 * LaneDriving の境界値（ちょうど境界の距離・車間・弧長での判定）と、通常の配置では通らない分岐の仕様。
 * 合成した直線の経路（座標は 2 進数で正確に表せる値）と全長 5m の車両で、丸めなしに境界ちょうどの状態を作る。
 */

const DT = 1 / 60;
/** 東向き 0 番車線（eW>J#0）から交差点で直進する接続路 */
const STRAIGHT_FROM_LANE0 = 'eW>J#0@J>eE>E#0';

/**
 * 車両の aiDriver を取り出す（無ければ例外）
 * @param v 車両
 * @returns aiDriver
 */
function aiOf(v: VehicleActor): NonNullable<VehicleActor['aiDriver']> {
  if (!v.aiDriver) throw new Error('aiDriver がありません');
  return v.aiDriver;
}

/**
 * 十字路のワールドに、操舵を何もしない LaneDriver と合成の直線経路を用意する
 * （T: (0,0)→(128,0) の東向き車線。交差点の直進の接続路へ続く）
 * @returns ワールド・車線ネットワーク・LaneDriver・合成経路
 */
function setup() {
  const ctx = setupCrossLanes(false);
  const driver = new LaneDriver(ctx.world, () => undefined) as unknown as LaneDriverInternals;
  const lane = straightLane('T', [0, 0], [128, 0], { next: [STRAIGHT_FROM_LANE0] });
  ctx.net.paths.set(lane.id, lane);
  return { ...ctx, driver, lane };
}

/**
 * 経路をネットワークへ登録して返す
 * @param net 車線ネットワーク
 * @param path 経路
 * @returns 経路
 */
function register(net: LaneNetwork, path: LanePath): LanePath {
  net.paths.set(path.id, path);
  return path;
}

describe('snapToLane: 向きで見つからないときの探し直し', () => {
  it('向きを問わずに探し直すときも接続路を候補に含め、弧長は終端から 0.5m 内側に留める', () => {
    const path = straightLane('P', [0, 0], [128, 0]);
    const calls: Array<{ heading: number | undefined; connectors: boolean | undefined }> = [];
    const net = {
      /**
       * 向きを問わず接続路を含めて探したときだけ車線の終端を返す最寄り車線の検索
       * @param _x X 座標
       * @param _y Y 座標
       * @param heading 望ましい向き
       * @param connectors 接続路を含めるか
       * @returns 最寄りの経路と弧長（見つからなければ null）
       */
      nearestLane: (_x: number, _y: number, heading?: number, connectors?: boolean) => {
        calls.push({ heading, connectors });
        return heading === undefined && connectors ? { path, s: 128, dist: 0 } : null;
      },
    } as unknown as LaneNetwork;
    const r = snapToLane(net, 130, 0, 0);
    expect(calls).toEqual([
      { heading: 0, connectors: true },
      { heading: undefined, connectors: true },
    ]);
    expect(r).toEqual({ x: 127.5, y: 0, angle: 0, path, s: 127.5 });
  });
});

describe('LaneDriver.drive: 境界ちょうどの判定', () => {
  const ctx = setup();

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.world.laneClosures.clear();
    ctx.driver.setSortedVehicles(null);
  });

  it('交差点の 40m 手前ちょうどでは進路も次の経路も決めない（40m 未満で決める）', () => {
    const at40 = vanAt(ctx.world, 88, 0, 'T');
    expect(ctx.driver.drive(at40, 20, DT)).toBe(true);
    expect(aiOf(at40).laneRouteEdgeId).toBeNull();
    expect(aiOf(at40).laneNextId).toBeNull();

    const inside = vanAt(ctx.world, 88.5, 0, 'T');
    ctx.driver.drive(inside, 20, DT);
    expect(aiOf(inside).laneRouteEdgeId).toBe('eE');
    expect(aiOf(inside).laneNextId).toBe(STRAIGHT_FROM_LANE0);
  });

  it('車線を移らなかったフレームでは前の車を 1 回だけ探す', () => {
    const v = vanAt(ctx.world, 40, 0, 'T');
    const spy = vi.spyOn(ctx.driver, 'findVehicleAhead');
    ctx.driver.drive(v, 20, DT);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('目標速度がちょうど 0.05m/s なら止めない（0.05 未満で速度 0 にする）', () => {
    const v = vanAt(ctx.world, 40, 0, 'T');
    v.vx = 1;
    // 前の車との車間 47.5 - 40 - 5 = 2.5m（追従の車間ちょうど）→ 目標速度 = 前の車の速度 0.05
    const front = vanAt(ctx.world, 47.5, 0);
    front.vx = 0.05;
    ctx.driver.drive(v, 20, DT);
    expect(v.vx).toBe(1);
    expect(v.braking).toBe(false);
  });

  it('経路の終端の 0.3m 手前ちょうどで次の経路へ進む', () => {
    const v = vanAt(ctx.world, 128 - 0.3, 0, 'T');
    aiOf(v).laneNextId = 'eE>E#0';
    ctx.driver.drive(v, 20, DT);
    expect(aiOf(v).laneId).toBe('eE>E#0');
  });

  it('終端に達した経路を 1 フレームで進めるのは 3 本まで', () => {
    // 長さ 0.25m（常に終端の 0.3m 以内）の車線を 6 本つなぐ
    for (let i = 1; i <= 6; i++) {
      register(ctx.net, straightLane(`c${i}`, [0, 0], [0.25, 0], { next: i < 6 ? [`c${i + 1}`] : [] }));
    }
    const v = vanAt(ctx.world, 0, 0, 'c1');
    ctx.driver.drive(v, 20, DT);
    expect(aiOf(v).laneId).toBe('c4');
  });

  it('今の車線からちょうど 6m なら車線を保つ', () => {
    const v = vanAt(ctx.world, 64, 6, 'T');
    expect(ctx.driver.drive(v, 20, DT)).toBe(true);
    expect(aiOf(v).laneId).toBe('T');
  });

  it('車線を探し直すとき、最寄りの車線がちょうど 6m なら選ぶ', () => {
    // 東向き 1 番車線（y = 198.375）から 6m 南
    const v = vanAt(ctx.world, 100, 204.375, null);
    aiOf(v).preferRightLane = true; // 選んだ 1 番車線から 0 番車線へ移らないようにする
    expect(ctx.driver.drive(v, 20, DT)).toBe(true);
    expect(aiOf(v).laneId).toBe('eW>J#1');
  });
});

describe('LaneDriver: 進路と次の経路の補足', () => {
  const ctx = setup();

  beforeEach(() => ctx.world.vehicles.clear());

  it('進める先の無い車線では進路を決めない', () => {
    const v = vanAt(ctx.world, 100, 0, 'T');
    const deadEnd = straightLane('D', [0, 0], [128, 0]);
    expect(() => ctx.driver.decideRoute(v, ctx.net, deadEnd)).not.toThrow();
    expect(aiOf(v).laneRouteEdgeId).toBeNull();
    expect(aiOf(v).laneRouteTurn ?? null).toBeNull();
  });

  it('接続路の次は決めた進路に関わらず先頭の経路', () => {
    const v = vanAt(ctx.world, 100, 0, 'T');
    aiOf(v).laneRouteEdgeId = 'eN';
    const connector = { ...pathById(ctx.net, STRAIGHT_FROM_LANE0), next: ['eE>E#0', 'eN>N#0'] };
    expect(ctx.driver.pickNext(v, connector)).toBe('eE>E#0');
  });

  it('経路の終点ちょうどの点では次の経路を覚えない', () => {
    const v = carAt(ctx.world, ctx.lane0, 100);
    aiOf(v).laneNextId = null;
    expect(ctx.driver.pointAhead(v, ctx.net, ctx.lane0, ctx.lane0.length)).toEqual(
      lanePointAt(ctx.lane0, ctx.lane0.length),
    );
    expect(aiOf(v).laneNextId).toBeNull();
  });
});

describe('LaneDriver.selectLane: 境界ちょうどの判定', () => {
  const ctx = setup();
  const left = register(ctx.net, straightLane('A', [0, 0], [128, 0], { laneCount: 2, rightId: 'B' }));
  register(ctx.net, straightLane('B', [0, 3], [128, 3], { laneIndex: 1, laneCount: 2, leftId: 'A' }));

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.world.laneClosures.clear();
    ctx.driver.setSortedVehicles(null);
  });

  it('車線の終端の 6m 手前ちょうどでは車線を選ぶ（前の車も調べる）', () => {
    const v = vanAt(ctx.world, 122, 0, 'T');
    const r = ctx.driver.selectLane(v, ctx.net, ctx.lane, 122, 20);
    expect(r.laneChanged).toBe(false);
    expect(r.ahead).toBeNull();
  });

  it('右車線を好んで移るとき、前の車がちょうど 14m 先なら追い越し中の時間を設定しない', () => {
    const v = vanAt(ctx.world, 40, 0, 'A');
    aiOf(v).preferRightLane = true;
    vanAt(ctx.world, 59, 0); // 車間 59 - 40 - 5 = 14m
    const r = ctx.driver.selectLane(v, ctx.net, left, 40, 20);
    expect(r.laneChanged).toBe(true);
    expect(r.path.id).toBe('B');
    expect(aiOf(v).laneOvertakeTimer ?? 0).toBe(0);
  });
});

describe('LaneDriver: 車線変更先の空きの境界', () => {
  const ctx = setup();
  const vertical = straightLane('V', [0, 0], [0, 128]);

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.world.laneClosures.clear();
    ctx.driver.setSortedVehicles(null);
  });

  it.each([
    { label: '経路から 2m ちょうど', x: 64, y: 2 },
    { label: '8m 後ろちょうど', x: 56, y: 0 },
    { label: '10m 前ちょうど', x: 74, y: 0 },
  ])('$label の車は塞いでいない', ({ x, y }) => {
    const other = vanAt(ctx.world, x, y);
    expect(ctx.driver.isVehicleBlockingLane(ctx.lane, 64, other)).toBe(false);
  });

  it.each([
    { label: '横にちょうど 25m（確認の範囲内）', lane: 'V', me: [-25, 64], other: [0, 64], clear: false },
    { label: '縦にちょうど 25m（確認の範囲内）', lane: 'T', me: [64, -25], other: [64, 0], clear: false },
    { label: '25m を少し超える（24, 9）', lane: 'V', me: [-24, 64], other: [0, 73], clear: true },
    { label: '30m 離れた車', lane: 'T', me: [64, -30], other: [64, 0], clear: true },
  ])('移る先を塞ぐ車が $label → 空き $clear', ({ lane, me, other, clear }) => {
    const path = lane === 'V' ? vertical : ctx.lane;
    const v = vanAt(ctx.world, me[0], me[1]);
    const o = vanAt(ctx.world, other[0], other[1]);
    expect(ctx.driver.isLaneClear(v, path)).toBe(clear);
    ctx.driver.setSortedVehicles([v, o].sort((a, b) => a.x - b.x));
    expect(ctx.driver.isLaneClear(v, path)).toBe(clear);
  });
});

describe('LaneDriver: 前の車・塞いだ区間の境界', () => {
  const ctx = setup();
  const nextLane = straightLane('N', [128, 0], [256, 0]);

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.world.laneClosures.clear();
    ctx.driver.setSortedVehicles(null);
  });

  it('経路・次の経路からちょうど 1.8m 横の車は前の車としない', () => {
    const onPath = vanAt(ctx.world, 64, 1.8);
    expect(ctx.driver.measureAheadGap(onPath, ctx.lane, undefined, 40, 2.5)).toBe(Infinity);
    const onNext = vanAt(ctx.world, 200, 1.8);
    expect(ctx.driver.measureAheadGap(onNext, ctx.lane, nextLane, 40, 2.5)).toBe(Infinity);
    onNext.y = 1.75;
    expect(ctx.driver.measureAheadGap(onNext, ctx.lane, nextLane, 40, 2.5)).toBe(128 - 40 + 72 - 5);
  });

  it.each([{ sorted: false }, { sorted: true }])(
    '前を見る範囲はちょうど 26m（前方・横）まで含む（ソート済み $sorted）',
    ({ sorted }) => {
      const me = vanAt(ctx.world, 40, 0, 'T');
      const ahead = vanAt(ctx.world, 66, 0);
      if (sorted) ctx.driver.setSortedVehicles([me, ahead]);
      expect(ctx.driver.findMovingVehicleAhead(me, ctx.net, ctx.lane, 40)).toMatchObject({ gap: 21 });

      const side = vanAt(ctx.world, 40, -26, 'T');
      ctx.world.vehicles.delete(me.id);
      ahead.x = 40;
      if (sorted) ctx.driver.setSortedVehicles([side, ahead]);
      expect(ctx.driver.findMovingVehicleAhead(side, ctx.net, ctx.lane, 30)).toMatchObject({ gap: 5 });
    },
  );

  it('前の車と塞いだ区間が同じ車間なら前の車とする', () => {
    const me = vanAt(ctx.world, 40, 0, 'T');
    const car = vanAt(ctx.world, 53, 0); // 車間 53 - 40 - 5 = 8m
    car.vx = 3;
    ctx.world.laneClosures.set('T', [{ start: 50.5, end: 70 }]); // 車間 50.5 - 40 - 2.5 = 8m
    expect(ctx.driver.findVehicleAhead(me, ctx.net, ctx.lane, 40)).toEqual({ gap: 8, speed: 3, unmanned: false });
  });

  it('塞いだ区間はちょうど 26m 先まで前の障害物とする', () => {
    const me = vanAt(ctx.world, 40, 0, 'T');
    ctx.world.laneClosures.set('T', [{ start: 68.5, end: 90 }]);
    expect(ctx.driver.findClosureAhead(me, ctx.lane, 40)).toEqual({ gap: 26, speed: 0, unmanned: true });
  });
});

describe('LaneDriver: 速度と停止線の境界', () => {
  const ctx = setup();
  const stopLane = straightLane('S', [0, 0], [128, 0], { stopS: 100 });

  beforeEach(() => ctx.world.vehicles.clear());

  it('直進の接続路の終わり近くでは、決めた進路が曲がりでも速度を落とさない', () => {
    const connector = pathById(ctx.net, STRAIGHT_FROM_LANE0);
    const v = vanAt(ctx.world, 0, 0);
    aiOf(v).laneRouteTurn = 'left';
    expect(ctx.driver.targetSpeed(v, ctx.net, connector, connector.length - 1, 20, null, DT)).toBe(20);
  });

  it('曲がる交差点のちょうど 15m 手前ではまだ速度を落とさない', () => {
    const s = ctx.lane0.length - 15;
    const v = carAt(ctx.world, ctx.lane0, s);
    aiOf(v).laneStopDoneId = ctx.lane0.id;
    aiOf(v).laneRouteTurn = 'left';
    expect(ctx.driver.targetSpeed(v, ctx.net, ctx.lane0, s, 20, null, DT)).toBe(20);
  });

  it('前端が停止線のちょうど 0.05m 先なら、まだ停止線で止める', () => {
    const s = 100 + 0.05 - 2.5;
    const v = vanAt(ctx.world, s, 0);
    expect(ctx.driver.stopLineSpeed(v, ctx.net, stopLane, s, DT)).toBe(0);
  });

  it('停止線までちょうど 1m、またはちょうど 0.3m/s で動いている間は一時停止の時間を数えない', () => {
    // 前端 = 96 + 2.5 = 98.5 → 停止線の手前の余裕 0.5m を除いた残り 1m
    const v = vanAt(ctx.world, 96, 0);
    ctx.driver.stopLineSpeed(v, ctx.net, stopLane, 96, 0.5);
    expect(aiOf(v).laneStopTimer ?? 0).toBe(0);
    v.vx = 0.3;
    ctx.driver.stopLineSpeed(v, ctx.net, stopLane, 96.5, 0.5);
    expect(aiOf(v).laneStopTimer ?? 0).toBe(0);
  });
});

describe('LaneDriver.trackBlocked: 接続路の上で無人の車に塞がれたとき', () => {
  const ctx = setup();

  it('接続路の上には移れる隣の車線が無いので、すぐに切り返す', () => {
    const v = vanAt(ctx.world, 0, 0, STRAIGHT_FROM_LANE0);
    ctx.driver.trackBlocked(v, 0, { gap: 1, speed: 0, unmanned: true }, DT);
    expect(aiOf(v).laneFallbackTimer).toBe(4);
  });
});
