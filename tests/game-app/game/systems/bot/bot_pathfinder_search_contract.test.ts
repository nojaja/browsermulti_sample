import { describe, expect, it, vi } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { MinScoreHeap, type PathfinderOptions } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import { TileType } from '../../../../../src/map/MapData';
import {
  cellCenterCalls,
  cellOf,
  onWallAt12,
  recordExpansions,
  StubWorld,
  stubSedan,
} from '../../../../helpers/world/pathfinderStubWorld';

/** 探索範囲を 40m〜160m 四方に絞るプレイ可能境界。 */
const PLAYABLE = { minX: 40, maxX: 160, minY: 40, maxY: 160 };

/**
 * ヒープへ (index, score) を順に追加し、追加件数だけ取り出した順を返す。
 * @param entries 追加する要素
 * @returns 取り出したインデックスの列
 */
function popOrder(entries: ReadonlyArray<readonly [number, number]>): number[] {
  const heap = new MinScoreHeap();
  for (const [index, score] of entries) heap.push(index, score);
  return entries.map(() => heap.pop());
}

/**
 * 1 セル幅の通路だけが通行でき、wall の位置の壁でゴールに到達できない world を作る。
 * @param axis 通路の向き（x: y=101 の横通路、y: x=101 の縦通路）
 * @param wall 壁の位置（通路方向の座標）
 * @returns スタブ world
 */
function corridor(axis: 'x' | 'y', wall: number): StubWorld {
  return new StubWorld().withBlocked((x, y) => {
    const [along, across] = axis === 'x' ? [x, y] : [y, x];
    return cellOf(across) !== 50 || Math.abs(along - wall) < 0.4;
  });
}

/**
 * 通路方向の座標をワールド座標へ変換する。
 * @param axis 通路の向き
 * @param along 通路方向の座標
 * @returns ワールド座標
 */
function onCorridor(axis: 'x' | 'y', along: number): { x: number; y: number } {
  return axis === 'x' ? { x: along, y: 101 } : { x: 101, y: along };
}

describe('A* のオープンリスト（同点の扱い）', () => {
  it('親と同点の要素は親より上へ上げず、子と同点の要素は下へ下げない', () => {
    expect(popOrder([0, 1, 2, 3, 4].map((i) => [i, 5] as const))).toEqual([0, 4, 3, 2, 1]);
  });

  it('左右の子が同点なら左の子を上げる', () => {
    expect(
      popOrder([
        [0, 1],
        [1, 5],
        [2, 5],
        [3, 9],
      ]),
    ).toEqual([0, 1, 2, 3]);
  });
});

describe('BOT 経路探索のプレイ可能境界', () => {
  it('境界外のゴールは Y 方向も境界内へ寄せ、境界内のゴールはそのまま使う', () => {
    const pathfinder = new StubWorld().pathfinder();
    const options = { clearanceRadius: 0.5, playableBounds: PLAYABLE };
    expect(pathfinder.findPath(100, 100, 100, 190, options)).toEqual([{ x: 100, y: 160 }]);
    expect(pathfinder.findPath(100, 100, 100, 10, options)).toEqual([{ x: 100, y: 40 }]);
    expect(pathfinder.findPath(100, 100, 120, 130, options)).toEqual([{ x: 120, y: 130 }]);
  });

  it.each([
    { axis: 'x', side: '最小', start: 55, goal: 70, wall: 62, reached: 61, edge: 41 },
    { axis: 'x', side: '最大', start: 145, goal: 130, wall: 138, reached: 139, edge: 159 },
    { axis: 'y', side: '最小', start: 55, goal: 70, wall: 62, reached: 61, edge: 41 },
    { axis: 'y', side: '最大', start: 145, goal: 130, wall: 138, reached: 139, edge: 159 },
  ] as const)(
    '$axis 方向の$side側は境界内のセル（中心 $edge）までだけ探索する',
    ({ axis, start, goal, wall, reached, edge }) => {
      const stub = corridor(axis, wall);
      const s = onCorridor(axis, start);
      const g = onCorridor(axis, goal);
      const path = stub.pathfinder().findPath(s.x, s.y, g.x, g.y, { clearanceRadius: 0.5, playableBounds: PLAYABLE });

      expect(path.at(-1)).toEqual(onCorridor(axis, reached));
      const along = cellCenterCalls(stub.blockedCalls).map((c) => (axis === 'x' ? c.x : c.y));
      expect(start < goal ? Math.min(...along) : Math.max(...along)).toBe(edge);
    },
  );

  it('境界の端の半セル分にあるゴールは、端のセルに到達した時点で探索を終える', () => {
    // y=160 は端のセル（中心 159）の外側。y=150 の短い壁で直進を塞ぐ。
    const stub = new StubWorld().withBlocked((x, y) => Math.abs(y - 150) < 0.4 && Math.abs(x - 101) < 6);
    const pathfinder = stub.pathfinder();
    const expanded = recordExpansions(pathfinder);
    const path = pathfinder.findPath(101, 141, 101, 160, { clearanceRadius: 0.5, playableBounds: PLAYABLE });

    expect(path.at(-1)).toEqual({ x: 101, y: 160 });
    expect(expanded.length).toBeLessThan(100);
  });
});

describe('BOT 経路探索の道路優先', () => {
  it('道路優先でなければ、道路以外の地面も見通して間引く', () => {
    // 直線上のセル (58, 50) だけを塞ぐ。A* の経路は数か所で曲がるが、見通し判定で 2 点に縮む。
    /**
     * セル (58, 50) の上か判定する。
     * @param x X座標
     * @param y Y座標
     * @returns 塞がれていれば true
     */
    const blocked = (x: number, y: number): boolean => cellOf(x) === 58 && cellOf(y) === 50;
    const onRoad = new StubWorld().withBlocked(blocked).pathfinder();
    const onSidewalk = new StubWorld()
      .withBlocked(blocked)
      .withTiles(() => TileType.SIDEWALK)
      .pathfinder();
    const options = { clearanceRadius: 0.5 };

    const path = onSidewalk.findPath(101, 101, 131, 101, options);
    expect(path).toEqual(onRoad.findPath(101, 101, 131, 101, options));
    expect(path).toHaveLength(2);
    expect(path[1]).toEqual({ x: 131, y: 101 });
  });

  it('道路優先なら、L 字の道路の内側を横切らず、間引いた後も道路の上だけを通る', () => {
    /**
     * L 字の道路（x=100〜104 の縦と y=136〜140 の横）の上か判定する。
     * @param x X座標
     * @param y Y座標
     * @returns 道路なら true
     */
    const isRoad = (x: number, y: number): boolean =>
      (x >= 100 && x < 104 && y >= 100 && y < 140) || (y >= 136 && y < 140 && x >= 100 && x < 144);
    const pathfinder = new StubWorld()
      .withTiles((x, y) => (isRoad(x, y) ? TileType.ROAD : TileType.SIDEWALK))
      .pathfinder();
    const path = pathfinder.findPath(101, 101, 139, 137, { clearanceRadius: 0.5, preferRoad: true });

    expect(path.at(-1)).toEqual({ x: 139, y: 137 });
    let prev = { x: 101, y: 101 };
    for (const p of path) {
      const points = Array.from({ length: 41 }, (_, k) => k / 40).map((t) => [
        prev.x + (p.x - prev.x) * t,
        prev.y + (p.y - prev.y) * t,
      ]);
      expect(points.filter(([x, y]) => !isRoad(x, y))).toEqual([]);
      prev = p;
    }
  });
});

describe('BOT 経路探索の探索世代', () => {
  it('探索世代が型の上限に達していても、世代を巻き戻して探索できる', () => {
    const stub = new StubWorld().withBlocked((x, y) => onWallAt12(x) && cellOf(y) !== 55);
    const pathfinder = stub.pathfinder();
    (pathfinder as unknown as { searchGen: number }).searchGen = 0xffffffff;
    const path = pathfinder.findPath(1, 101, 20, 101, { clearanceRadius: 0.5 });

    expect(path.at(-1)).toEqual({ x: 20, y: 101 });
    expect(path).toEqual(stub.pathfinder().findPath(1, 101, 20, 101, { clearanceRadius: 0.5 }));
  });
});

describe('BOT 経路探索の展開', () => {
  it.each([
    { dir: '右下', goal: { x: 121, y: 121 } },
    { dir: '右上', goal: { x: 121, y: 81 } },
    { dir: '左下', goal: { x: 81, y: 121 } },
    { dir: '左上', goal: { x: 81, y: 81 } },
    // 4 セル斜め＋6 セル直進。最短経路は複数あるが、同点はより進んだセルを優先する。
    { dir: '斜めと直進を含む', goal: { x: 121, y: 109 } },
  ])('障害物のない$dir方向へは、最短経路上の 10 セルだけを展開する', ({ goal }) => {
    const pathfinder = new StubWorld().pathfinder();
    const expanded = recordExpansions(pathfinder);
    const options: PathfinderOptions = { clearanceRadius: 0.5, preferRoad: true };

    expect(pathfinder.findPath(101, 101, goal.x, goal.y, options)).toEqual([goal]);
    expect(expanded).toHaveLength(10);
  });

  it.each([
    { goal: { x: 121, y: 101 }, cells: 10 },
    { goal: { x: 121, y: 109 }, cells: 4 * Math.SQRT2 + 6 },
    { goal: { x: 93, y: 81 }, cells: 4 * Math.SQRT2 + 6 },
    { goal: { x: 109, y: 109 }, cells: 4 * Math.SQRT2 },
  ])(
    'ゴール $goal までの見積もりは、斜めと直進で進む最短の長さ（同点を崩す 1% 未満の上乗せ）にする',
    ({ goal, cells }) => {
      const push = vi.spyOn(MinScoreHeap.prototype, 'push');
      try {
        new StubWorld().pathfinder().findPath(101, 101, goal.x, goal.y, { clearanceRadius: 0.5, preferRoad: true });
        const estimate = push.mock.calls[0][1];
        expect(estimate).toBeGreaterThanOrEqual(cells);
        expect(estimate).toBeLessThan(cells * 1.01);
      } finally {
        push.mockRestore();
      }
    },
  );

  it('開始セルの中心が塞がれていても、まっすぐ隣のセルへは出られる', () => {
    // 1 セル幅の横通路。開始セルは中心の近くだけが塞がれている
    const stub = new StubWorld().withBlocked((x, y) => cellOf(y) !== 50 || Math.hypot(x - 101, y - 101) < 0.3);
    const path = stub.pathfinder().findPath(101.9, 101, 111, 101, { clearanceRadius: 0.5, preferRoad: true });
    expect(path.at(-1)).toEqual({ x: 111, y: 101 });
  });

  it('斜めの移動では、進む側の隣のセルが塞がれていれば回り込む', () => {
    // 開始セル (50, 50) の右隣だけが、中心の近くを塞がれている
    const stub = new StubWorld().withBlocked((x, y) => Math.hypot(x - 103, y - 101) < 0.4);
    const pathfinder = stub.pathfinder();
    const expanded = recordExpansions(pathfinder);
    const path = pathfinder.findPath(101, 101, 103, 103, { clearanceRadius: 0.5, preferRoad: true });
    expect(path.at(-1)).toEqual({ x: 103, y: 103 });
    expect(expanded).toHaveLength(2);
  });

  it('開始セルが最もゴールに近くても、開始セル以外で最もゴールに近い到達セルへの経路を返す', () => {
    const pathfinder = new StubWorld().withBlocked(onWallAt12).pathfinder();
    expect(pathfinder.findPath(11, 101, 20, 101, { clearanceRadius: 0.5 })).toEqual([{ x: 11, y: 103 }]);
  });
});

describe('BOT 経路探索の段差', () => {
  it('開始セルの現在高度からちょうど 0.65m 上の段へは、移動先を中間点の高度で判定せずに登れる', () => {
    // x>112.5 が高さ 1 の段、手前の地面は 0.35。中間点の地面高度（0.35）で判定すると移動先が塞がれる。
    // 高度キャッシュは Float32 のため、ちょうど 0.65m の差になるのは倍精度の現在高度を使う開始セルだけ。
    const stub = new StubWorld()
      .withElevation((x) => (x > 112.5 ? 1 : 0.35))
      .withBlocked((x, _y, z) => z !== undefined && x > 112.5 && z < 0.5);
    const path = stub.pathfinder().findPath(111, 101, 121, 101, { clearanceRadius: 0.5, currentZ: 0.35 });
    expect(path.at(-1)).toEqual({ x: 121, y: 101 });
  });
});

describe('BOT 経路探索のキャッシュ', () => {
  it.each([
    { scenario: '探索範囲の内側', y: 101, gapRow: 55 },
    { scenario: '探索範囲の上端の行', y: 3, gapRow: 5 },
  ])('セルの通行可否は 1 回の探索でセルごとに 1 回だけ world へ問い合わせる（$scenario）', ({ y, gapRow }) => {
    const stub = new StubWorld().withBlocked((x, wy) => onWallAt12(x) && cellOf(wy) !== gapRow);
    stub.pathfinder().findPath(1, y, 20, y, { clearanceRadius: 0.5 });

    // 高度を渡さない問い合わせ（セル中心の通行可否）だけを数える
    const cellQueries = stub.blockedCalls.filter((c) => c.z === undefined).map((c) => `${c.x},${c.y}`);
    expect(cellQueries.length).toBeGreaterThan(10);
    expect(new Set(cellQueries).size).toBe(cellQueries.length);
  });

  it('セルの地面高度は 1 回の探索でセルごとに 1 回だけ読む', () => {
    const stub = new StubWorld().withBlocked((x, y) => onWallAt12(x) && cellOf(y) !== 55);
    const path = stub.pathfinder().findPath(1, 101, 20, 101, { clearanceRadius: 0.5 });

    const centerReads = stub.elevationCalls.filter((c) => c.x % 2 === 1 && c.y % 2 === 1).map((c) => `${c.x},${c.y}`);
    expect(centerReads.length).toBeGreaterThan(10);
    // 重複は、開始点（セル中心）と各経由点を見通し判定の起点として読み直す分だけ
    expect(centerReads.length - new Set(centerReads).size).toBeLessThanOrEqual(path.length + 1);
  });
});

describe('BOT 経路探索の共線間引き', () => {
  it('2 点だけの経路は間引かず、見通せない区間は手前の点を経由する', () => {
    // 開始セル中心 (101,101) からゴール (105,101) の間、x=103.3 に細い障害物がある
    // （見通しの標本 101+4k/7 の k=4 に当たる）。
    // セル中心と中間点だけを調べる A* は通過できるが、0.65m 間隔の見通し判定では塞がれる。
    const pathfinder = new StubWorld().withBlocked((x) => Math.abs(x - 103.3) < 0.05).pathfinder();
    expect(pathfinder.findPath(101, 101, 105, 101, { clearanceRadius: 0.5 })).toEqual([
      { x: 103, y: 101 },
      { x: 105, y: 101 },
    ]);
  });
});

describe('BOT 経路探索の車両判定（外接円の近く）', () => {
  it('外接円のすぐ内側で車体の角に接する地点は、車両に塞がれていると判定する', () => {
    const { lengthMeters, widthMeters } = VEHICLES.taxi;
    const halfL = lengthMeters / 2;
    const halfW = widthMeters / 2;
    // 車体の角（前・左）が +Y 方向を向くように回転させる
    const car = stubSedan('car', 100, 100, Math.PI / 2 - Math.atan2(halfW, halfL));
    const radius = 0.5;
    // 角から 0.05m 内側（外接円の半径＋クリアランスより 0.05m 近い）、X はわずかにずらす
    const end = { x: 100.01, y: 100 + Math.hypot(halfL, halfW) + radius - 0.05 };
    const pathfinder = new StubWorld().pathfinder();

    expect(pathfinder.hasLineOfSight(end.x, end.y + 1, end.x, end.y, radius, [car])).toBe(false);
  });
});
