import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../src/game-app/game/constants';
import { BotPathfinder, MinScoreHeap, type PathPoint } from '../src/game-app/game/systems/BotPathfinder';
import type { IWorldState, VehicleActor } from '../src/game-app/game/WorldTypes';
import { TileType } from '../src/map/MapData';

/** 静的障害物の判定関数（半径は無視する）。 */
type BlockedFn = (x: number, y: number, z: number | undefined) => boolean;
/** 位置ごとの真偽判定関数。 */
type PointFn = (x: number, y: number) => boolean;
/** 位置ごとの高度関数。 */
type ElevationFn = (x: number, y: number) => number;

/** isPointBlocked への問い合わせ1件。 */
interface BlockedCall {
  x: number;
  y: number;
  z: number | undefined;
}

/**
 * どの地点も該当しないことを表す既定の判定。
 * @returns 常に false
 */
function nowhere(): boolean {
  return false;
}

/**
 * 平らな地面を表す既定の高度。
 * @returns 常に 0
 */
function flatGround(): number {
  return 0;
}

/**
 * 経路探索器が参照する最小限の world。
 * isPointBlocked は車両を判定しないため、車両の回避は経路探索器自身の判定だけで決まる。
 * マップは 50×50 タイル（1 タイル 4m、200m 四方）。
 */
class StubWorld {
  readonly map = { width: 50, height: 50, tileSize: 4 };
  readonly vehicles = new Map<string, VehicleActor>();
  readonly blockedCalls: BlockedCall[] = [];
  readonly elevationCalls: PathPoint[] = [];
  private blockedFn: BlockedFn = nowhere;
  private waterFn: PointFn = nowhere;
  private elevationFn: ElevationFn = flatGround;

  /**
   * 静的障害物の判定を設定する。
   * @param fn 判定関数
   * @returns 自身
   */
  withBlocked(fn: BlockedFn): this {
    this.blockedFn = fn;
    return this;
  }

  /**
   * 水域の判定を設定する。
   * @param fn 判定関数
   * @returns 自身
   */
  withWater(fn: PointFn): this {
    this.waterFn = fn;
    return this;
  }

  /**
   * 地面高度を設定する。
   * @param fn 高度関数
   * @returns 自身
   */
  withElevation(fn: ElevationFn): this {
    this.elevationFn = fn;
    return this;
  }

  /**
   * 車両を配置する。
   * @param list 車両
   * @returns 自身
   */
  withVehicles(list: VehicleActor[]): this {
    for (const v of list) this.vehicles.set(v.id, v);
    return this;
  }

  /**
   * タイル種別を返す。
   * @param x X座標
   * @param y Y座標
   * @returns 水域なら WATER、それ以外は ROAD
   */
  getTileAtWorld(x: number, y: number): TileType {
    return this.waterFn(x, y) ? TileType.WATER : TileType.ROAD;
  }

  /**
   * 地面高度を返す。
   * @param x X座標
   * @param y Y座標
   * @returns 高度
   */
  getGroundElevationAt(x: number, y: number): number {
    this.elevationCalls.push({ x, y });
    return this.elevationFn(x, y);
  }

  /**
   * 問い合わせを記録して静的障害物を判定する。
   * @param x X座標
   * @param y Y座標
   * @param _radius 半径（無視する）
   * @param z 現在高度
   * @returns 塞がれていれば true
   */
  isPointBlocked(x: number, y: number, _radius: number, z?: number): boolean {
    this.blockedCalls.push({ x, y, z });
    return this.blockedFn(x, y, z);
  }

  /**
   * この world を参照する経路探索器を作る。
   * @returns 経路探索器
   */
  pathfinder(): BotPathfinder {
    return new BotPathfinder(this as unknown as IWorldState);
  }
}

/**
 * 経路探索器が参照する項目だけを持つスタブ車両（セダン）を作る。
 * @param id 車両ID
 * @param x X座標
 * @param y Y座標
 * @param angle 向き（ラジアン）
 * @returns スタブ車両
 */
function stubSedan(id: string, x: number, y: number, angle: number): VehicleActor {
  return { id, category: 'sedan', x, y, angle } as unknown as VehicleActor;
}

/**
 * 2m セルの座標を返す。
 * @param w ワールド座標
 * @returns セル座標
 */
function cellOf(w: number): number {
  return Math.floor(w / 2);
}

/**
 * x=12 を中心とする幅 0.8m・無限長の壁か判定する（セル中心 x=11, 13 は通行可、境界 x=12 は通行不可）。
 * @param x X座標
 * @returns 壁の上なら true
 */
function onWallAt12(x: number): boolean {
  return Math.abs(x - 12) < 0.4;
}

/**
 * 経路の各区間が（車両なしで）見通せることを確認する。
 * @param pathfinder 経路探索器
 * @param start 開始点
 * @param path 経路
 */
function expectSegmentsVisible(pathfinder: BotPathfinder, start: PathPoint, path: PathPoint[]): void {
  let prev = start;
  for (const point of path) {
    expect(pathfinder.hasLineOfSight(prev.x, prev.y, point.x, point.y, 0.5, [])).toBe(true);
    prev = point;
  }
}

/**
 * 問い合わせのうちセル中心（奇数座標）だけを取り出す。
 * @param calls 問い合わせ記録
 * @returns セル中心の問い合わせ
 */
function cellCenterCalls(calls: BlockedCall[]): BlockedCall[] {
  return calls.filter((c) => Math.abs(c.x % 2) === 1 && Math.abs(c.y % 2) === 1);
}

describe('A* のオープンリスト（最小ヒープ）', () => {
  it('空のヒープは -1 を返し、追加とクリアに応じて空判定が変わる', () => {
    const heap = new MinScoreHeap();
    expect(heap.isEmpty).toBe(true);
    expect(heap.pop()).toBe(-1);
    heap.push(7, 1);
    expect(heap.isEmpty).toBe(false);
    heap.clear();
    expect(heap.isEmpty).toBe(true);
    expect(heap.pop()).toBe(-1);
  });

  it('初期容量を超えて追加しても、取り出しはスコア昇順になる', () => {
    const heap = new MinScoreHeap();
    const count = 2000;
    const scores = new Map<number, number>();
    for (let i = 0; i < count; i++) {
      const score = (i * 7919) % 2003;
      scores.set(i, score);
      heap.push(i, score);
    }
    const popped: number[] = [];
    while (!heap.isEmpty) popped.push(heap.pop());

    expect(popped).toHaveLength(count);
    expect(new Set(popped).size).toBe(count);
    const ordered = popped.map((index) => scores.get(index) ?? Number.NaN);
    expect(ordered).toEqual([...ordered].sort((a, b) => a - b));
  });

  it('取り出しと追加を交互に行っても、常に残りの最小スコアを返す', () => {
    const heap = new MinScoreHeap();
    const remaining = new Map<number, number>();
    let next = 0;
    for (let round = 0; round < 300; round++) {
      for (let k = 0; k < 3; k++) {
        const score = (next * 37) % 101;
        heap.push(next, score);
        remaining.set(next, score);
        next++;
      }
      const index = heap.pop();
      expect(remaining.get(index)).toBe(Math.min(...remaining.values()));
      remaining.delete(index);
    }
  });

  it('1 回の探索で登録され得る件数（開始セル＋900 回×8 近傍）を超えると例外になる', () => {
    const heap = new MinScoreHeap();
    const capacity = 1 + 900 * 8;
    for (let i = 0; i < capacity; i++) heap.push(i, capacity - i);
    expect(() => heap.push(capacity, 0)).toThrow(new RangeError('A* open set exceeded its capacity'));
    expect(heap.pop()).toBe(capacity - 1);
  });
});

describe('BOT 経路探索の車両判定（world 側は車両を判定しない）', () => {
  const angle = Math.PI / 6;
  const car = stubSedan('car', 100, 100, angle);
  const { lengthMeters, widthMeters } = VEHICLES.sedan;

  /**
   * 車両ローカル座標（前方・左方向）をワールド座標へ変換する。
   * @param along 前方距離
   * @param across 左方向距離
   * @returns ワールド座標
   */
  function aroundCar(along: number, across: number): PathPoint {
    return {
      x: car.x + along * Math.cos(angle) - across * Math.sin(angle),
      y: car.y + along * Math.sin(angle) + across * Math.cos(angle),
    };
  }

  it.each([
    { scenario: '左側面の内側', along: 0, across: widthMeters / 2 + 0.3, visible: false },
    { scenario: '右側面の内側', along: 0, across: -(widthMeters / 2 + 0.3), visible: false },
    { scenario: '前端の内側', along: lengthMeters / 2 + 0.3, across: 0, visible: false },
    { scenario: '後端の内側', along: -(lengthMeters / 2 + 0.3), across: 0, visible: false },
    { scenario: '右前の角の内側', along: lengthMeters / 2 + 0.2, across: -(widthMeters / 2 + 0.2), visible: false },
    { scenario: '左前の角の内側', along: lengthMeters / 2 + 0.2, across: widthMeters / 2 + 0.2, visible: false },
    { scenario: '右側面の外側', along: 0, across: -(widthMeters / 2 + 0.6), visible: true },
    { scenario: '前端の外側', along: lengthMeters / 2 + 0.6, across: 0, visible: true },
    {
      scenario: '右前の角から半径より遠い',
      along: lengthMeters / 2 + 0.4,
      across: -(widthMeters / 2 + 0.4),
      visible: true,
    },
  ])('斜めの車両の $scenario を終点とする見通しを判定する', ({ along, across, visible }) => {
    const pathfinder = new StubWorld().pathfinder();
    const end = aroundCar(along, across);
    expect(pathfinder.hasLineOfSight(end.x - 0.2, end.y, end.x, end.y, 0.5, [car])).toBe(visible);
  });

  it('車両の真横を通る経路は、world が車両を判定しなくても車両を迂回する', () => {
    const blocker = stubSedan('blocker', 101, 101, Math.PI / 2);
    const pathfinder = new StubWorld().withVehicles([blocker]).pathfinder();
    const start = { x: 101, y: 93 };
    const goal = { x: 101, y: 109 };

    const path = pathfinder.findPath(start.x, start.y, goal.x, goal.y, { clearanceRadius: 0.5 });

    expect(path.length).toBeGreaterThan(1);
    expect(path.at(-1)).toEqual(goal);
    let prev: PathPoint = start;
    for (const point of path) {
      expect(pathfinder.hasLineOfSight(prev.x, prev.y, point.x, point.y, 0.5, [blocker])).toBe(true);
      prev = point;
    }
  });
});

describe('BOT 経路探索の見通し判定', () => {
  it('0.1m 以内の移動は終点が塞がれていても見通せる', () => {
    const stub = new StubWorld().withBlocked(() => true);
    const pathfinder = stub.pathfinder();
    expect(pathfinder.hasLineOfSight(10, 10, 10.05, 10, 0.5, [])).toBe(true);
    expect(pathfinder.hasLineOfSight(0, 10, 0.1, 10, 0.5, [])).toBe(true);
    expect(stub.blockedCalls).toHaveLength(0);
    expect(pathfinder.hasLineOfSight(10, 10, 10.2, 10, 0.5, [])).toBe(false);
  });

  it('0.65m 間隔で標本を取り、細い障害物も見落とさない', () => {
    const pathfinder = new StubWorld().withBlocked((x) => x >= 4.9 && x <= 5.1).pathfinder();
    expect(pathfinder.hasLineOfSight(0, 10, 10, 10, 0.5, [])).toBe(false);
    expect(pathfinder.hasLineOfSight(0, 10, 4.8, 10, 0.5, [])).toBe(true);
  });

  it('各標本の段差判定には、指定した開始高度と直前の標本地点の地面高度を使う', () => {
    const stub = new StubWorld().withElevation((x) => x * 10);
    const pathfinder = stub.pathfinder();

    expect(pathfinder.hasLineOfSight(0, 0, 1.3, 0, 0.5, [], 3)).toBe(true);
    expect(stub.blockedCalls.map((c) => c.x)).toEqual([0.65, 1.3]);
    expect(stub.blockedCalls.map((c) => c.z)).toEqual([3, 6.5]);

    stub.blockedCalls.length = 0;
    expect(pathfinder.hasLineOfSight(1, 0, 2.3, 0, 0.5, [])).toBe(true);
    expect(stub.blockedCalls.map((c) => c.z)).toEqual([10, 16.5]);
  });

  it('水域は障害物として扱う', () => {
    const pathfinder = new StubWorld().withWater((x) => x > 5).pathfinder();
    expect(pathfinder.hasLineOfSight(0, 10, 4.9, 10, 0.5, [])).toBe(true);
    expect(pathfinder.hasLineOfSight(0, 10, 5.5, 10, 0.5, [])).toBe(false);
  });
});

describe('BOT 経路探索の探索範囲', () => {
  /**
   * y=101 の 1 セル幅の通路だけが通行でき、wallX の壁でゴールに到達できない world を作る。
   * @param wallX 壁のX座標
   * @returns スタブ world
   */
  function corridorWorld(wallX: number): StubWorld {
    return new StubWorld().withBlocked((x, y) => cellOf(y) !== 50 || Math.abs(x - wallX) < 0.4);
  }

  it('開始・ゴールから 36m の余白までを探索し、その外のセルは調べない（左方向）', () => {
    const stub = corridorWorld(98);
    const path = stub.pathfinder().findPath(111, 101, 91, 101, { clearanceRadius: 0.5 });

    expect(path.at(-1)).toEqual({ x: 99, y: 101 });
    // 余白込みの範囲: min(111, 91) - 36 = 55m → セル 27、max(111, 91) + 36 = 147m → セル 73
    const xs = cellCenterCalls(stub.blockedCalls).map((c) => c.x);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(55);
    expect(Math.max(...xs)).toBe(147);
  });

  it('開始・ゴールから 36m の余白までを探索し、その外のセルは調べない（右方向）', () => {
    const stub = corridorWorld(104);
    const path = stub.pathfinder().findPath(91, 101, 111, 101, { clearanceRadius: 0.5 });

    expect(path.at(-1)).toEqual({ x: 103, y: 101 });
    const xs = cellCenterCalls(stub.blockedCalls).map((c) => c.x);
    expect(Math.min(...xs)).toBe(55);
    expect(Math.max(...xs)).toBeLessThanOrEqual(147);
  });

  it('縦方向の探索範囲も 36m の余白で区切る', () => {
    const stub = new StubWorld().withBlocked((x, y) => cellOf(x) !== 50 || Math.abs(y - 104) < 0.4);
    const path = stub.pathfinder().findPath(101, 91, 101, 111, { clearanceRadius: 0.5 });

    expect(path.at(-1)).toEqual({ x: 101, y: 103 });
    const ys = cellCenterCalls(stub.blockedCalls).map((c) => c.y);
    expect(Math.min(...ys)).toBe(55);
  });

  it.each([
    { scenario: '左上端', start: 5, goal: 25, edge: 1 },
    { scenario: '右下端', start: 195, goal: 175, edge: 199 },
  ])('マップの$scenarioではマップ内のセルだけを探索する', ({ start, goal, edge }) => {
    const wall = (start + goal) / 2 + 1;
    const stub = new StubWorld().withBlocked((x) => Math.abs(x - wall) < 0.4);
    stub.pathfinder().findPath(start, start, goal, start, { clearanceRadius: 0.5 });

    const centers = cellCenterCalls(stub.blockedCalls);
    const xs = centers.map((c) => c.x);
    const ys = centers.map((c) => c.y);
    expect(xs).toContain(edge);
    expect(ys).toContain(edge);
    expect(Math.min(...xs, ...ys)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...xs, ...ys)).toBeLessThanOrEqual(199);
  });

  it('探索範囲（＋6m）の内側にある車両だけを障害物として取り込む', () => {
    // 開始 (101,101)・ゴール (111,101): X はセル 32〜73 → 58〜154m、Y はセル 32〜68 → 58〜144m
    const read: string[] = [];

    /**
     * 向きを読まれたこと（＝障害物として取り込まれたこと）を記録するスタブ車両を作る。
     * @param id 車両ID
     * @param x X座標
     * @param y Y座標
     * @returns スタブ車両
     */
    function spy(id: string, x: number, y: number): VehicleActor {
      return {
        id,
        category: 'sedan',
        x,
        y,
        /**
         * 読み取りを記録して向きを返す。
         * @returns 向き（0）
         */
        get angle(): number {
          read.push(id);
          return 0;
        },
      } as unknown as VehicleActor;
    }
    const vehicles = [
      spy('minX', 58, 100),
      spy('maxX', 154, 100),
      spy('minY', 100, 58),
      spy('maxY', 100, 144),
      spy('beforeMinX', 57.9, 100),
      spy('afterMaxX', 154.1, 100),
      spy('beforeMinY', 100, 57.9),
      spy('afterMaxY', 100, 144.1),
      spy('outsideCorner', 57.9, 144.1),
    ];
    const pathfinder = new StubWorld().withVehicles(vehicles).pathfinder();

    expect(pathfinder.findPath(101, 101, 111, 101, { clearanceRadius: 0.5 })).toEqual([{ x: 111, y: 101 }]);
    expect([...new Set(read)].sort()).toEqual(['maxX', 'maxY', 'minX', 'minY']);
  });
});

describe('BOT 経路探索の A* 結果', () => {
  it('ゴールに到達できないときは、ゴールに最も近い到達セルまでの経路を返す', () => {
    const pathfinder = new StubWorld().withBlocked(onWallAt12).pathfinder();
    expect(pathfinder.findPath(1, 101, 20, 101, { clearanceRadius: 0.5 })).toEqual([{ x: 11, y: 101 }]);
  });

  it('到達セルがゴールから 1.5 セル（3m）以内なら最終点をゴール座標に置き換える', () => {
    const pathfinder = new StubWorld().withBlocked(onWallAt12).pathfinder();
    expect(pathfinder.findPath(1, 101, 14, 101, { clearanceRadius: 0.5 }).at(-1)).toEqual({ x: 14, y: 101 });
    expect(pathfinder.findPath(1, 101, 14.1, 101, { clearanceRadius: 0.5 }).at(-1)).toEqual({ x: 11, y: 101 });
  });

  it('ゴールがセルの角付近にあっても、到達した最終点はゴール座標そのものになる', () => {
    // x=8 の壁に y=121 付近だけ通り抜けがある
    const pathfinder = new StubWorld().withBlocked((x, y) => Math.abs(x - 8) < 0.4 && cellOf(y) !== 60).pathfinder();
    const goal = { x: 11.95, y: 101.95 };
    expect(pathfinder.findPath(3, 101, goal.x, goal.y, { clearanceRadius: 0.5 }).at(-1)).toEqual(goal);
  });

  it('ゴール地点が障害物内でも、ゴールセル自体は通行可として扱う', () => {
    // セル (10, 50) の柱と、y=96 の横壁（x<30 のみ）
    const pathfinder = new StubWorld()
      .withBlocked((x, y) => (cellOf(x) === 10 && cellOf(y) === 50) || (Math.abs(y - 96) < 0.4 && x < 30))
      .pathfinder();
    const target = { x: 21.2, y: 101.2 };
    expect(pathfinder.findPath(21, 91, target.x, target.y, { clearanceRadius: 0.5 }).at(-1)).toEqual(target);
  });

  it('開始地点が閉じ込められていると空の経路を返す', () => {
    const pathfinder = new StubWorld().withBlocked((x, y) => cellOf(x) !== 50 || cellOf(y) !== 50).pathfinder();
    expect(pathfinder.findPath(101, 101, 121, 101, { clearanceRadius: 0.5 })).toEqual([]);
  });

  it('斜めに接するだけの障害物セルの間はすり抜けない', () => {
    // セル座標 cx + cy = 100 の斜め一列の壁（角だけで接している）
    const pathfinder = new StubWorld().withBlocked((x, y) => cellOf(x) + cellOf(y) === 100).pathfinder();
    const path = pathfinder.findPath(91, 91, 111, 111, { clearanceRadius: 0.5 });
    expect(path.length).toBeGreaterThan(0);
    for (const point of path) expect(cellOf(point.x) + cellOf(point.y)).toBeLessThan(100);
  });

  it('壁の短い側を回り込む最短経路を選ぶ', () => {
    // x=112 の壁が y=92〜122 を塞ぎ、上端側の方が開始・ゴールに近い。
    const pathfinder = new StubWorld().withBlocked((x, y) => Math.abs(x - 112) < 0.4 && y > 92 && y < 122).pathfinder();
    const start = { x: 101, y: 97 };
    const goal = { x: 123, y: 97 };
    const path = pathfinder.findPath(start.x, start.y, goal.x, goal.y, { clearanceRadius: 0.5 });

    expect(path.at(-1)).toEqual(goal);
    expect(path.length).toBeGreaterThan(1);
    expect(path.slice(0, -1).every((p) => p.y < 92)).toBe(true);
    expect(Math.min(...path.map((p) => p.y))).toBeGreaterThanOrEqual(89);
    expectSegmentsVisible(pathfinder, start, path);
  });

  it('L 字の通路では角の 1 点を経由する 2 点の経路に間引く', () => {
    const pathfinder = new StubWorld()
      .withBlocked(
        (x, y) => !((y >= 100 && y < 104 && x >= 100 && x < 130) || (x >= 126 && x < 130 && y >= 100 && y < 140)),
      )
      .pathfinder();
    const start = { x: 101, y: 102 };
    const goal = { x: 128, y: 138 };
    const path = pathfinder.findPath(start.x, start.y, goal.x, goal.y, { clearanceRadius: 0.5 });

    expect(path).toHaveLength(2);
    expect(path[1]).toEqual(goal);
    expectSegmentsVisible(pathfinder, start, path);
  });

  it('続けて探索しても前回の探索状態の影響を受けない', () => {
    const pathfinder = new StubWorld().withBlocked(onWallAt12).pathfinder();
    const first = pathfinder.findPath(1, 101, 20, 101, { clearanceRadius: 0.5 });
    expect(pathfinder.findPath(1, 101, 20, 101, { clearanceRadius: 0.5 })).toEqual(first);
  });
});

/**
 * 呼び出し記録から重複を除いたセル数を数える。
 * @param points 呼び出し座標
 * @returns セル数
 */
function distinctCells(points: PathPoint[]): number {
  return new Set(points.map((p) => `${cellOf(p.x)},${cellOf(p.y)}`)).size;
}

describe('A* のオープンリスト（取り出し後の残骸）', () => {
  it('追加と取り出しの比率が偏っても、常に残りの最小スコアを返す', () => {
    const heap = new MinScoreHeap();
    const remaining = new Map<number, number>();
    let seed = 12345;
    let next = 0;
    for (let step = 0; step < 4000; step++) {
      seed = (seed * 48271) % 2147483647;
      const pushHeavy = Math.floor(step / 400) % 2 === 0;
      const doPush = remaining.size === 0 || (pushHeavy ? seed % 4 !== 0 : seed % 4 === 0);
      if (doPush) {
        const score = seed % 1000;
        heap.push(next, score);
        remaining.set(next, score);
        next++;
        continue;
      }
      const index = heap.pop();
      expect(remaining.get(index)).toBe(Math.min(...remaining.values()));
      remaining.delete(index);
    }
  });
});

describe('BOT 経路探索のマップ外ゴール', () => {
  it('見通せるならマップ外のゴールでもゴール座標へ直行する', () => {
    const pathfinder = new StubWorld().pathfinder();
    expect(pathfinder.findPath(190, 101, 205, 101, { clearanceRadius: 0.5 })).toEqual([{ x: 205, y: 101 }]);
  });

  it.each([
    { scenario: '右', start: { x: 181, y: 101 }, goal: { x: 205, y: 101 }, edge: { x: 199, y: 101 } },
    { scenario: '下', start: { x: 101, y: 181 }, goal: { x: 101, y: 205 }, edge: { x: 101, y: 199 } },
  ])('迂回が必要なとき、マップ$scenario外のゴールはマップ端のセルまでの経路になる', ({ start, goal, edge }) => {
    // 開始とゴールの間に、1 か所だけ通り抜けのある壁を置く
    const vertical = start.y === goal.y;
    const pathfinder = new StubWorld()
      .withBlocked((x, y) => {
        const [along, across] = vertical ? [x, y] : [y, x];
        return Math.abs(along - 190) < 0.4 && cellOf(across) !== 60;
      })
      .pathfinder();
    const path = pathfinder.findPath(start.x, start.y, goal.x, goal.y, { clearanceRadius: 0.5 });
    expect(path.at(-1)).toEqual(edge);
  });

  it('下方向の探索範囲もゴール側 36m の余白で区切る', () => {
    const stub = new StubWorld().withBlocked((x, y) => cellOf(x) !== 50 || Math.abs(y - 98) < 0.4);
    const path = stub.pathfinder().findPath(101, 111, 101, 91, { clearanceRadius: 0.5 });

    expect(path.at(-1)).toEqual({ x: 101, y: 99 });
    const ys = cellCenterCalls(stub.blockedCalls).map((c) => c.y);
    expect(Math.max(...ys)).toBe(147);
  });
});

describe('BOT 経路探索の状態再利用', () => {
  /**
   * x=12 の壁を作る判定を返す（gapRow を指定するとそのセル行だけ通り抜けられる）。
   * @param gapRow 通り抜けのセル行
   * @returns 判定関数
   */
  function wallWithGap(gapRow?: number): BlockedFn {
    return (x, y) => onWallAt12(x) && cellOf(y) !== gapRow;
  }

  it('探索世代が一巡しても、前回の探索結果を引き継がない', () => {
    const stub = new StubWorld().withBlocked((x) => cellOf(x) === 6);
    const pathfinder = stub.pathfinder();
    pathfinder.findPath(1, 101, 20, 101, { clearanceRadius: 0.5 });

    (pathfinder as unknown as { searchGen: number }).searchGen = 0x7ffffff0;
    stub.withBlocked((x, y) => cellOf(x) === 6 && cellOf(y) !== 55);
    const wrapped = pathfinder.findPath(1, 101, 20, 101, { clearanceRadius: 0.5 });

    expect(wrapped).toEqual(stub.pathfinder().findPath(1, 101, 20, 101, { clearanceRadius: 0.5 }));
    expect(wrapped.at(-1)).toEqual({ x: 20, y: 101 });
  });

  it('探索世代が一巡しても、前回の探索で読んだ地面高度を使い回さない', () => {
    // 1 回目: x>112.5 が高さ 2 の段で登れない。段上のセルの高度 2 がキャッシュされる。
    const stub = new StubWorld()
      .withElevation((x) => (x > 112.5 ? 2 : 0))
      .withBlocked((x, _y, z) => z !== undefined && x > 112.5 && 2 > z + 0.65);
    const pathfinder = stub.pathfinder();
    expect(pathfinder.findPath(101, 101, 121, 101, { clearanceRadius: 0.5 })).toEqual([{ x: 111, y: 101 }]);

    // 2 回目: 平地。高度 1 を超える地点からは進めず、x=106〜108 の壁は y=110〜112 だけ通り抜けられる。
    (pathfinder as unknown as { searchGen: number }).searchGen = 0x7ffffff0;
    stub
      .withElevation(() => 0)
      .withBlocked((x, y, z) => (z !== undefined && z > 1) || (cellOf(x) === 53 && cellOf(y) !== 55));
    expect(pathfinder.findPath(101, 101, 121, 101, { clearanceRadius: 0.5 }).at(-1)).toEqual({ x: 121, y: 101 });
  });

  it('前回ゴールに到達して残ったオープンリストを、次の探索に持ち込まない', () => {
    const stub = new StubWorld().withBlocked(wallWithGap(55));
    const pathfinder = stub.pathfinder();
    expect(pathfinder.findPath(1, 101, 20, 101, { clearanceRadius: 0.5 }).at(-1)).toEqual({ x: 20, y: 101 });

    stub.withBlocked(wallWithGap());
    expect(pathfinder.findPath(1, 101, 20, 101, { clearanceRadius: 0.5 })).toEqual([{ x: 11, y: 101 }]);
  });
});

describe('BOT 経路探索の探索量', () => {
  it('ゴールに到達できないときも、展開は 900 セルで打ち切る', () => {
    // ゴールセル (90, 50) の周囲 2 セルを塞いで到達不能にする
    const stub = new StubWorld().withBlocked((x, y) => {
      const d = Math.max(Math.abs(cellOf(x) - 90), Math.abs(cellOf(y) - 50));
      return d >= 1 && d <= 2;
    });
    const path = stub.pathfinder().findPath(21, 101, 181, 101, { clearanceRadius: 0.5 });

    expect(path.length).toBeGreaterThan(0);
    expect(distinctCells(stub.elevationCalls)).toBeLessThan(1500);
  });

  it('ゴールセルを取り出した時点で探索を終える', () => {
    const stub = new StubWorld().withBlocked((x, y) => onWallAt12(x) && cellOf(y) !== 51);
    const path = stub.pathfinder().findPath(1, 101, 20, 101, { clearanceRadius: 0.5 });

    expect(path.at(-1)).toEqual({ x: 20, y: 101 });
    expect(distinctCells(stub.elevationCalls)).toBeLessThan(200);
  });

  it('開始セルと同じセル内のゴールは、間に障害物があってもゴール座標を返す', () => {
    const pathfinder = new StubWorld().withBlocked((x) => Math.abs(x - 101) < 0.3).pathfinder();
    const goal = { x: 101.8, y: 100.5 };
    expect(pathfinder.findPath(100.2, 100.5, goal.x, goal.y, { clearanceRadius: 0.5 })).toEqual([goal]);
  });
});

describe('BOT 経路探索の高度', () => {
  it('指定した現在高度は開始セルからの移動だけに使い、以降は地面高度で判定する', () => {
    // 高度 3 より上では x>110 が塞がれる（例: 高架の終端）。地上は x=106〜108 の壁に y=110〜112 の通り抜け。
    const pathfinder = new StubWorld()
      .withBlocked((x, y, z) => (z !== undefined && z > 3 && x > 110) || (cellOf(x) === 53 && cellOf(y) !== 55))
      .pathfinder();
    const goal = { x: 121, y: 101 };
    const path = pathfinder.findPath(101, 101, goal.x, goal.y, { clearanceRadius: 0.5, currentZ: 5 });
    expect(path.at(-1)).toEqual(goal);
  });

  it('0.65m を超える段差を登る移動は、移動先を中間点の高度で判定する', () => {
    // x>112.5 が高さ 2 の段。中間点 (x=112) は地面高度 0 のまま。
    const stub = new StubWorld()
      .withElevation((x) => (x > 112.5 ? 2 : 0))
      .withBlocked((x, _y, z) => z !== undefined && x > 112.5 && 2 > z + 0.65);
    const path = stub.pathfinder().findPath(101, 101, 121, 101, { clearanceRadius: 0.5 });
    expect(path).toEqual([{ x: 111, y: 101 }]);
  });
});
