/**
 * 高速道路の合流・分岐の標示を、手計算できる形の接続点で確かめる（road_geometry_and_junction §9.7）
 */
import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import {
  findExpresswayFork,
  mergeSideAt,
  planExpresswayForkMarkings,
} from '../../../src/domain/road/network/ExpresswayMerge';
import { EXPRESSWAY_DASH } from '../../../src/domain/road/network/LaneMarkings';
import { edgeLineOffset } from '../../../src/domain/road/roadLanes';
import type { LayoutArm, LayoutNode } from '../../../src/domain/road/roadLayout';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { gedge } from '../../helpers/world/roadGraphWorld';

/** 枝の向き（東へ延びる本線と、右前へ離れていく枝） */
const THROUGH: Vec2 = [1, 0];
const BRANCH: Vec2 = [0.96, 0.28];
/** 距離 1m あたりに開く、2 本の中心線の間隔 [m] */
const SPREAD = Math.hypot(0.04, 0.28);
/** 本線側から枝側への向き */
const ACROSS: Vec2 = [-0.04 / SPREAD, 0.28 / SPREAD];

/**
 * 接続点から延びる、まっすぐな枝
 * @param edgeId 線の ID
 * @param dir 向き
 * @param patch 上書きする項目
 * @returns 枝
 */
function arm(edgeId: string, dir: Vec2, patch: Partial<LayoutArm> = {}): LayoutArm {
  const trim = patch.trim ?? 40;
  return {
    edgeId,
    end: 'from',
    angle: Math.atan2(dir[1], dir[0]),
    trim,
    mouth: [dir[0] * trim, dir[1] * trim],
    dir,
    halfWidth: 3,
    sidewalkPlus: 0,
    sidewalkMinus: 0,
    bent: false,
    outward: [
      [0, 0],
      [dir[0] * 200, dir[1] * 200],
    ],
    ...patch,
  };
}

/**
 * 本線 main と枝 side が、東側へ分かれる接続点
 * @param main 本線の枝に上書きする項目
 * @param side 分かれる枝に上書きする項目
 * @param corners 角の線
 * @returns レイアウト
 */
function forkNode(main: Partial<LayoutArm> = {}, side: Partial<LayoutArm> = {}, corners: Vec2[][] = []): LayoutNode {
  return {
    nodeId: 'J',
    kind: 'junction',
    arms: [arm('main', THROUGH, main), arm('side', BRANCH, side), arm('stem', [-1, 0], { end: 'to', trim: 2 })],
    carriageway: [],
    sidewalkCorners: corners.map((inner) => ({ inner, outer: inner })),
  };
}

/** すべて東向きに走る線（stem から入り、main と side へ出る） */
const EDGES = new Map(
  ['main', 'side', 'stem'].map((id): [string, MapEdge] => [
    id,
    gedge(id, 'a', 'b', { roadClass: 'expressway', roadProfile: 'R1_2L', onewayDirection: 'forward' }),
  ]),
);

/**
 * ゼブラの縁の点（接続点からの距離 d の横断面）
 * @param d 接続点からの距離
 * @returns 本線側の縁・枝側の縁・中央
 */
function section(d: number): { a: Vec2; b: Vec2; mid: Vec2 } {
  const [px, qx, qy] = [d, BRANCH[0] * d, BRANCH[1] * d];
  return {
    a: [px + ACROSS[0] * 1.5, ACROSS[1] * 1.5],
    b: [qx - ACROSS[0] * 1.5, qy - ACROSS[1] * 1.5],
    mid: [(px + qx) / 2, qy / 2],
  };
}

/**
 * 2 点を結ぶ帯の四隅
 * @param from 始点
 * @param to 終点
 * @param width 幅
 * @returns 四隅
 */
function strip(from: Vec2, to: Vec2, width: number): Vec2[] {
  const [[ax, ay], [bx, by]] = [from, to];
  const length = Math.hypot(bx - ax, by - ay);
  const [nx, ny] = [((ay - by) / length) * (width / 2), ((bx - ax) / length) * (width / 2)];
  return [
    [ax + nx, ay + ny],
    [bx + nx, by + ny],
    [bx - nx, by - ny],
    [ax - nx, ay - ny],
  ];
}

/**
 * 四角形を、点の順番によらない文字列にする
 * @param quads 四角形
 * @returns 並べ替えた文字列
 */
const keysOf = (quads: Vec2[][]): string[] =>
  quads
    .map((q) =>
      q
        .map((p) => p.map((v) => (Math.round(v * 1e4) / 1e4 + 0).toFixed(4)).join(','))
        .sort()
        .join(' '),
    )
    .sort();

/**
 * 縁の線（距離 from から to まで、2m ごとに両側）
 * @param starts 区切りの始まりの距離
 * @returns 四角形
 */
const outlines = (starts: number[]): Vec2[][] =>
  starts.flatMap((d) => {
    const [s, e] = [section(d), section(d + 2)];
    return [strip(s.a, e.a, 0.15), strip(s.b, e.b, 0.15)];
  });

/**
 * 山形の縞（中央の先端から、両側の縁へ下がる）
 * @param starts 先端の距離
 * @returns 四角形
 */
const chevrons = (starts: number[]): Vec2[][] =>
  starts.flatMap((d) => {
    const skew = (SPREAD * d - 3) / 2;
    const [m0, m1] = [section(d).mid, section(d + 0.9).mid];
    const [e0, e1] = [section(d + skew), section(d + skew + 0.9)];
    return [
      [m0, m1, e1.a, e0.a],
      [m0, m1, e1.b, e0.b],
    ];
  });

/**
 * 本線の破線（口元の側から周期ごと。接続点より手前は切る）
 * @param trim 本線の口元までの距離
 * @returns 四角形
 */
function dashes(trim: number): Vec2[][] {
  const [dash, period] = EXPRESSWAY_DASH;
  const quads: Vec2[][] = [];
  for (let end = trim - (period - dash); end > 0; end -= period) {
    quads.push(strip([Math.max(0, end - dash), 0], [end, 0], 0.2));
  }
  return quads;
}

describe('合流・分岐の標示の位置', () => {
  it('ゼブラは、幅が 0.4m になる所から、舗装が途切れる手前まで描く', () => {
    // 間隔 = 0.2828 × 距離。13m で幅 0.4m を超え、21.2m で 2 本の舗装（片側 3m ずつ）が離れる
    const quads = planExpresswayForkMarkings(forkNode(), EDGES);
    expect(keysOf(quads)).toEqual(keysOf([...outlines([13, 15, 17, 19]), ...chevrons([13, 17]), ...dashes(40)]));
  });

  it.each([
    ['本線', { trim: 17, halfWidth: 9 }, { trim: 60 }, 17],
    ['枝', { trim: 60, halfWidth: 9 }, { trim: 17 }, 60],
  ])('%s の口元が近ければ、そこまでで描き終える', (_, main, side, trim) => {
    const quads = planExpresswayForkMarkings(forkNode(main, side), EDGES);
    expect(keysOf(quads)).toEqual(keysOf([...outlines([13, 15]), ...chevrons([13]), ...dashes(trim)]));
  });

  it('縞は、舗装が残っていても口元を越える手前で止める', () => {
    // 17m の縞は 17 + 0.90 + 0.9 = 18.8m まで届く
    const quads = planExpresswayForkMarkings(forkNode({ trim: 18.5, halfWidth: 9 }), EDGES);
    expect(keysOf(quads)).toEqual(keysOf([...outlines([13, 15]), ...chevrons([13]), ...dashes(18.5)]));
  });

  it('口元がすぐ近くなら、ゼブラは描かない', () => {
    const quads = planExpresswayForkMarkings(forkNode({ trim: 10 }, { trim: 10 }), EDGES);
    expect(keysOf(quads)).toEqual(keysOf(dashes(10)));
  });

  it('路肩の線は、並んで延びる 2 本の間を除いた角に、枝の幅に合わせて引く', () => {
    const corners: Vec2[][] = [
      [
        [10, 1],
        [20, 1],
      ],
      [
        [10, 50],
        [20, 50],
        [30, 50],
      ],
      [
        [30, -50],
        [10, -50],
      ],
    ];
    const node = forkNode({ trim: 1 }, { trim: 1, halfWidth: 5 }, corners);
    node.arms[2].halfWidth = 4;
    const quads = planExpresswayForkMarkings(node, EDGES);
    const inset = edgeLineOffset('R1_2L');
    // 角の線の左手（進む向きの +n 側）へ、枝の幅から車線の幅を引いた分だけ寄せる
    const [near, far] = [50 + (5 - inset), -50 - (4 - inset)];
    expect(keysOf(quads)).toEqual(
      keysOf([
        ...dashes(1),
        strip([10, near], [20, near], 0.18),
        strip([20, near], [30, near], 0.18),
        strip([30, far], [10, far], 0.18),
      ]),
    );
  });
});

describe('本線と枝の見分け', () => {
  it.each([0.5, 2, -1.2, 4])('接続点が %d rad 回っていても、まっすぐ向かい合う方を本線にする', (turn) => {
    const node = forkNode({ angle: turn + 0.05 }, { angle: turn - 0.4 });
    node.arms[2].angle = turn + Math.PI;
    expect(findExpresswayFork(node, EDGES)).toMatchObject({ through: { edgeId: 'main' }, branch: { edgeId: 'side' } });
  });
});

describe('合流する側', () => {
  /**
   * 枝が接続点へ入ってくるときに、本線へ寄る側
   * @param main 本線の口元
   * @param side 合流する枝の口元
   * @param dir 枝の、接続点から離れる向き
   * @returns 右 = 1、左 = -1
   */
  const sideOf = (main: Vec2, side: Vec2, dir: Vec2) => {
    const node = forkNode({ end: 'to', mouth: main }, { end: 'to', mouth: side, dir });
    node.arms[2].end = 'from';
    return mergeSideAt(node, EDGES.get('side') as MapEdge, EDGES);
  };

  it.each<[Vec2, Vec2, Vec2, 1 | -1]>([
    // 枝は dir の逆へ走る。dir = 東なら西向きに走り、北（-y）が右になる
    [[40, 0], [40, 12], [1, 0], 1],
    [[40, 0], [40, -12], [1, 0], -1],
    [[0, 40], [12, 40], [0, 1], -1],
    [[0, 40], [-12, 40], [0, 1], 1],
    [[30, 20], [36, 26], [0.8, 0.6], 1],
    [[36, 50], [40, 30], [0.6, 0.8], -1],
    [[30, -20], [20, -30], [0.6, -0.8], -1],
    [[30, 40], [20, 44], [0.8, 0.6], 1],
  ])('本線の口元 %j・枝の口元 %j・向き %j では %d', (main, side, dir, expected) => {
    expect(sideOf(main, side, dir)).toBe(expected);
  });
});
