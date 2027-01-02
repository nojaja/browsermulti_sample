import { describe, expect, it } from 'vitest';
import { collectCrowRoostCandidates, collectGapRoosts, createCrowPerchFn } from '../../../src/domain/placement/crowRoosts';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';
import type { SidewalkFrontageSample } from '../../../src/domain/placement/sidewalkFrontage';
import {
  type AwningPlacement,
  awningShadowCaster,
  buildingGroundWalls,
  type FacadeWall,
  planStreetDressing,
  ringWalls,
  type StreetDressingPlan,
  type StreetDressingSurfaces,
  setbackToSidewalk,
  wallFacesSidewalk,
} from '../../../src/domain/placement/streetDressing';

type Point = [number, number];

/**
 * 1 階だけの商業ビル（陸屋根。1 階の床は 2m、上端は 6m）
 * @param x 中心 X
 * @param y 中心 Y
 * @param w 幅
 * @param d 奥行き
 * @param extra 上書きする項目
 * @returns 建物
 */
function building(
  x: number,
  y: number,
  w: number,
  d: number,
  extra: Partial<ProceduralBuildingDescriptor> = {},
): ProceduralBuildingDescriptor {
  return {
    kind: 'commercial_building',
    roofShape: 'flat_parapet',
    x,
    y,
    w,
    d,
    baseZ: 1,
    layers: [{ role: 'ground', zBottom: 2, height: 4 }],
    collisionParts: [{ x, y, w, d }],
    ...extra,
  } as ProceduralBuildingDescriptor;
}

/**
 * 条件で決める街路
 * @param isSidewalk 歩道か
 * @param isRoad 車道か
 * @returns 街路
 */
const street = (
  isSidewalk: (x: number, y: number) => boolean,
  isRoad: (x: number, y: number) => boolean = () => false,
): StreetDressingSurfaces => ({ isSidewalk, isRoad });
/**
 * どこも当てはまらない
 * @returns 常に false
 */
const NOWHERE = () => false;
/**
 * どこも当てはまる
 * @returns 常に true
 */
const EVERYWHERE = () => true;

/**
 * 地面の高さ
 * @param x X
 * @param y Y
 * @returns 高さ
 */
const slope = (x: number, y: number) => x / 10 + y / 100;

/**
 * 小数第 3 位までの文字列にする
 * @param values 値
 * @returns 空白区切りの文字列
 */
const line = (...values: Array<number | boolean>) =>
  values.map((v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 + 0 : v)).join(' ');

/**
 * 配置を 1 行ずつの文字列にする
 * @param plan 配置
 * @returns 種類ごとの行
 */
const rowsOf = (plan: StreetDressingPlan) => ({
  awnings: plan.awnings.map((a) =>
    line(a.x, a.y, a.angle, a.width, a.depth, a.zTop, a.zBottom, a.groundZ, a.color, a.striped),
  ),
  entrances: plan.entrances.map((e) => line(e.x, e.y, e.angle, e.width, e.floorZ, e.spawnX, e.spawnY)),
  signs: plan.signs.map((s) => line(s.x, s.y, s.angle, s.color)),
  flags: plan.flags.map((f) => line(f.x, f.y, f.z, f.angle, f.color)),
});

describe('建物の壁', () => {
  it('頂点の回る向きによらず、外向きの法線を付け、長さの無い辺は除く', () => {
    const ring: Point[] = [
      [0, 0],
      [8, 0],
      [8, 0],
      [8, 6],
      [0, 6],
    ];
    const ahead = ringWalls(ring);
    expect(ahead.map((w) => [w.nx + 0, w.ny + 0, w.length])).toEqual([
      [0, -1, 8],
      [1, 0, 6],
      [0, 1, 8],
      [-1, 0, 6],
    ]);
    expect(ringWalls([...ring].reverse()).map((w) => [w.nx + 0, w.ny + 0])).toEqual([
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]);
    expect([ahead[1].a, ahead[1].b]).toEqual([
      [8, 0],
      [8, 6],
    ]);
  });

  it('外形の多角形があればその辺を、無ければ当たり矩形ごとの 4 辺を使う', () => {
    const triangle: Point[] = [
      [0, 0],
      [9, 0],
      [0, 9],
    ];
    expect(buildingGroundWalls(building(5, 5, 8, 8, { footprintPolygon: triangle }))).toHaveLength(3);
    expect(buildingGroundWalls(building(5, 5, 8, 8, { footprintPolygon: triangle.slice(0, 2) }))).toHaveLength(4);
    const parts = [
      { x: 0, y: 0, w: 8, d: 4 },
      { x: 10, y: 0, w: 4, d: 4 },
    ];
    expect(buildingGroundWalls(building(5, 5, 8, 8, { collisionParts: parts }))).toHaveLength(8);
  });
});

describe('通りに面した壁', () => {
  /** (10, 20) から (10, 30) へ伸びる、東向きの壁 */
  const WALL: FacadeWall = { a: [10, 20], b: [10, 30], nx: 1, ny: 0, length: 10 };

  it('壁から 0.5m おきに 12m 先まで歩道を探し、先に車道に当たればやめる', () => {
    /**
     * 歩道と車道が始まる所までの距離を決めて、歩道までの距離を調べる
     * @param sidewalk 歩道までの距離
     * @param road 車道までの距離
     * @returns 見つかった距離（無ければ null）
     */
    const setback = (sidewalk: number, road = 99) =>
      setbackToSidewalk(
        WALL,
        0.5,
        street(
          (x) => x >= 10 + sidewalk,
          (x) => x >= 10 + road,
        ),
      );
    expect([setback(0.1), setback(5), setback(5.2), setback(12), setback(12.1)]).toEqual([0.5, 5, 5.5, 12, null]);
    expect([setback(5, 4.5), setback(5, 5)]).toEqual([null, 5]);
  });

  it('壁の真ん中と、1/4 か 3/4 の所のどちらかから歩道に出られれば面している', () => {
    /**
     * 歩道がある Y を決めて、壁が歩道に面しているかを調べる
     * @param at 歩道がある Y
     * @returns 面していれば true
     */
    const faces = (...at: number[]) =>
      wallFacesSidewalk(
        WALL,
        street((_, y) => at.includes(y)),
      );
    expect([faces(25), faces(25, 22.5), faces(25, 27.5), faces(22.5, 27.5)]).toEqual([false, true, true, false]);
  });
});

describe('日除け・入口・看板・旗の配置', () => {
  /** 壁の長さを変えながら並べた商業ビル */
  const ROW = Array.from({ length: 24 }, (_, i) => building(i * 40, i * 7, 3.6 + i * 0.4, 4 + i * 0.7));

  it('置く数・位置・色は、建物の位置と壁の番号だけで決まる', () => {
    expect(rowsOf(planStreetDressing(ROW, street(EVERYWHERE), slope))).toMatchSnapshot();
  });

  it('4m に満たない壁・歩道に面しない壁・商業ビル以外・1 階の無い建物には置かない', () => {
    const none = { awnings: [], entrances: [], signs: [], flags: [], kickboards: [] };
    const all = street(EVERYWHERE);
    expect(planStreetDressing(ROW, street(NOWHERE), slope)).toEqual(none);
    const small = Array.from({ length: 40 }, (_, i) => building(i * 40, 0, 3.99, 3.99));
    expect(planStreetDressing(small, all, slope)).toEqual(none);
    const exact = Array.from({ length: 40 }, (_, i) => building(i * 40, 0, 4, 4));
    expect(planStreetDressing(exact, all, slope).awnings.length).toBeGreaterThan(0);
    const others = ROW.map((b) => ({ ...b, kind: 'office_building' as ProceduralBuildingDescriptor['kind'] }));
    expect(planStreetDressing(others, all, slope)).toEqual(none);
    expect(
      planStreetDressing(
        ROW.map((b) => ({ ...b, layers: [] })),
        all,
        slope,
      ),
    ).toEqual(none);
  });

  it('車道に出る看板と旗だけを除き、日除けと入口は残す', () => {
    const all = planStreetDressing(ROW, street(EVERYWHERE), slope);
    // 歩道でもあり車道でもある所では、壁は通りに面するが、看板と旗は置けない
    const crowded = planStreetDressing(ROW, street(EVERYWHERE, EVERYWHERE), slope);
    expect([crowded.awnings, crowded.entrances]).toEqual([all.awnings, all.entrances]);
    expect([crowded.signs, crowded.flags]).toEqual([[], []]);
    // 旗の並びの途中だけが車道なら、その旗だけを飛ばす
    const [first] = all.flags;
    const oneBlocked = street(EVERYWHERE, (x, y) => x === first.x && y === first.y);
    expect(planStreetDressing(ROW, oneBlocked, slope).flags).toEqual(all.flags.slice(1));
  });

  it('日除けの影は、壁から張り出した矩形で、地面からの高さを持つ', () => {
    const awning: AwningPlacement = {
      x: 10,
      y: 20,
      angle: Math.atan2(0.8, 0.6),
      width: 5,
      depth: 2,
      zTop: 7,
      zBottom: 6,
      groundZ: 1.5,
      color: 0,
      striped: false,
    };
    const caster = awningShadowCaster(awning);
    expect([caster.height, caster.baseHeight]).toEqual([5.5, 4.5]);
    expect(caster.polygon.map(([x, y]) => line(x, y))).toEqual(['12 18.5', '8 21.5', '9.2 23.1', '13.2 20.1']);
  });
});

describe('カラスの止まり場', () => {
  /** 縁石から歩道の側（南）へ測る、東向きの道路の点 */
  const CURB = {
    cx: 30,
    cy: 40,
    tx: 1,
    ty: 0,
    nx: 0,
    ny: 1,
    curbOffset: 6,
    sidewalkWidth: 4,
  } as SidewalkFrontageSample;

  it('屋上は東の縁の 2.8m 内側、歩道は縁石から幅の 1/4 の所に止まる', () => {
    const roosts = collectCrowRoostCandidates([building(5, 9, 10, 8)], [CURB], slope);
    expect(roosts.map((r) => line(r.x, r.y, r.z, r.groundZ))).toEqual([
      line(7.2, 9, 6, 1),
      line(30, 47, slope(30, 47) + 0.17, slope(30, 47)),
    ]);
  });

  it('陸屋根でない建物と、幅か奥行きが 8m に満たない屋根には止まらない', () => {
    /**
     * 寸法ごとの止まり場の数
     * @param w 幅
     * @param d 奥行き
     * @param extra 上書きする項目
     * @returns 止まり場の数
     */
    const count = (w: number, d: number, extra: Partial<ProceduralBuildingDescriptor> = {}) =>
      collectCrowRoostCandidates([building(5, 9, w, d, extra)], [], slope).length;
    expect([count(8, 8), count(7.9, 8), count(8, 7.9), count(8, 8, { roofShape: 'gable' })]).toEqual([1, 0, 0, 0]);
    const parts = [
      { x: 50, y: 60, w: 12, d: 9 },
      { x: 5, y: 9, w: 3, d: 3 },
    ];
    /**
     * 当たり矩形ごとの止まり場
     * @param collisionParts 当たり矩形
     * @returns 'X Y' の並び
     */
    const roosts = (collisionParts: typeof parts) =>
      collectCrowRoostCandidates([building(5, 9, 10, 10, { collisionParts })], [], slope).map((r) => line(r.x, r.y));
    expect([roosts(parts), roosts([])]).toEqual([['53.2 60'], ['7.2 9']]);
  });

  it('範囲を渡すと、縁ちょうどまでの候補だけを残す', () => {
    const at = { minX: 30, maxX: 30, minY: 47, maxY: 47 };
    /**
     * 範囲に残る候補の数
     * @param area 範囲
     * @returns 候補の数
     */
    const count = (area: typeof at) => collectCrowRoostCandidates([], [CURB], slope, area).length;
    expect(count(at)).toBe(1);
    const cuts = [{ minX: 30.1 }, { maxX: 29.9 }, { minY: 47.1 }, { maxY: 46.9 }];
    expect(cuts.map((cut) => count({ ...at, ...cut }))).toEqual([0, 0, 0, 0]);
  });

  it('1 羽ずつの足元は、歩道なら 17cm、それ以外は 2cm 上にする', () => {
    const perch = createCrowPerchFn(
      slope,
      street((x) => x > 0),
    );
    expect(line(perch(10, 0), perch(-10, 0))).toBe('1.17 -0.98');
  });
});

describe('ビルの間の止まり場', () => {
  /** x = 0〜10 と x = 17〜27 に並ぶ 2 棟（奥行きはどちらも y = 0〜10） */
  const PAIR = [building(5, 5, 10, 10), building(22, 5, 10, 10)];
  /**
   * ビルの間の止まり場
   * @param buildings 建物
   * @param surfaces 街路
   * @param area 範囲
   * @returns 'X Y' の並び（重複なし・位置順）
   */
  const gaps = (
    buildings: ProceduralBuildingDescriptor[],
    surfaces = street(NOWHERE),
    area?: Parameters<typeof collectGapRoosts>[3],
  ) =>
    collectGapRoosts(buildings, surfaces, slope, area)
      .map((r) => line(r.x, r.y))
      .sort();

  it('6m おきの点のうち、2 棟から 9m 以内の空き地に止まる', () => {
    expect(gaps(PAIR)).toEqual(['15 -5', '15 15', '15 3', '15 9']);
    const [roost] = collectGapRoosts(PAIR, street(NOWHERE), slope, { minX: 15, maxX: 15, minY: 3, maxY: 3 });
    expect(line(roost.z, roost.groundZ)).toBe(line(slope(15, 3) + 0.02, slope(15, 3)));
  });

  it('負の座標の側や、マスをまたいだ所でも見つける', () => {
    const shifted = PAIR.map((b) => building(b.x - 40, b.y - 40, b.w, b.d));
    expect(gaps(shifted)).toEqual(['-25 -25', '-25 -31', '-25 -37', '-25 -45']);
  });

  it('建物から 1.5m ちょうど・9m ちょうどの点は候補に含める', () => {
    /**
     * 点 (15, 3) を挟む 2 棟の隙間の幅を変えたときに、その点が候補になるか
     * @param west 西の建物までの距離
     * @param east 東の建物までの距離
     * @returns 候補なら true
     */
    const accepts = (west: number, east: number) =>
      gaps([building(15 - west - 4, 3, 8, 8), building(15 + east + 4, 3, 8, 8)]).includes('15 3');
    expect([accepts(9, 1.5), accepts(9.1, 1.5), accepts(9, 1.4), accepts(1.4, 9)]).toEqual([true, false, false, false]);
  });

  it('同じ建物の 2 つの棟の間には止まらない', () => {
    const parts = PAIR.flatMap((b) => b.collisionParts);
    expect(gaps([building(5, 5, 10, 10, { collisionParts: parts })])).toEqual([]);
  });

  it('車道・歩道と、範囲の外には止まらない', () => {
    expect(
      gaps(
        PAIR,
        street(NOWHERE, (_, y) => y > 5),
      ),
    ).toEqual(['15 -5', '15 3']);
    expect(
      gaps(
        PAIR,
        street((_, y) => y < 5),
      ),
    ).toEqual(['15 15', '15 9']);
    const at = { minX: 15, maxX: 15, minY: 3, maxY: 9 };
    expect(gaps(PAIR, undefined, at)).toEqual(['15 3', '15 9']);
    const cuts = [{ minX: 15.1, maxX: 16 }, { minX: 14, maxX: 14.9 }, { minY: 3.1 }, { maxY: 8.9 }];
    expect(cuts.map((cut) => gaps(PAIR, undefined, { ...at, ...cut }))).toEqual([[], [], ['15 9'], ['15 3']]);
  });
});
