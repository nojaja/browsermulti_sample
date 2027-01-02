import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { planCurveZebra, planExpresswayMarkings } from '../../../src/domain/road/expressway';
import {
  findExpresswayFork,
  mergeSideAt,
  planExpresswayForkMarkings,
} from '../../../src/domain/road/network/ExpresswayMerge';
import { resolveRoadLayout } from '../../../src/domain/road/roadLayout';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

const LINE = { roadClass: 'expressway', roadProfile: 'R1_2L', onewayDirection: 'forward' } as const;
const UPPER = { ...LINE, elevationMode: 'viaduct', viaductHeightMeters: 20 } as const;
const LOWER = { ...LINE, elevationMode: 'viaduct', viaductHeightMeters: 10 } as const;
const LINK = { ...LINE, elevationMode: 'ramp' } as const;

/** 東へ走る上段から、右（南）へ分かれた連絡路が、西へ戻る下段へ合流する */
const NODES = [
  gnode('uw', 0, 100),
  gnode('fork', 300, 100),
  gnode('ue', 700, 100),
  gnode('le', 700, 300),
  gnode('join', 300, 300),
  gnode('lw', 0, 300),
].map((n): MapNode => ({ ...n, override: 'none' }));
const EDGES = [
  gedge('up1', 'uw', 'fork', UPPER),
  gedge('up2', 'fork', 'ue', UPPER),
  gedge('low1', 'le', 'join', LOWER),
  gedge('low2', 'join', 'lw', LOWER),
  gedge('link', 'fork', 'join', {
    ...LINK,
    controlPoints: [
      [400, 125],
      [440, 200],
      [400, 275],
    ],
  }),
];
const LAYOUT = resolveRoadLayout(NODES, EDGES);
const EDGE_MAP = new Map(EDGES.map((e) => [e.id, e]));

/**
 * 接続点のレイアウト
 * @param id 接続点
 * @returns レイアウト
 */
const nodeAt = (id: string) => LAYOUT.nodes.get(id) as NonNullable<ReturnType<typeof LAYOUT.nodes.get>>;

/**
 * 線を取り出す
 * @param id 線の ID
 * @returns 線
 */
const edgeOf = (id: string): MapEdge => EDGE_MAP.get(id) as MapEdge;

describe('高速道路の合流・分岐の形', () => {
  it('浅い角度の枝を曲げず、床版が離れるまで 1 枚の路面にする', () => {
    expect(LAYOUT.warnings).toEqual([]);
    for (const id of ['fork', 'join']) {
      const ln = nodeAt(id);
      expect(ln.arms.every((a) => !a.bent)).toBe(true);
      const [a, b] = ln.arms.filter((arm) => arm.trim > 10);
      expect(Math.hypot(a.mouth[0] - b.mouth[0], a.mouth[1] - b.mouth[1])).toBeGreaterThan(a.halfWidth + b.halfWidth);
      expect(ln.arms.filter((arm) => arm.trim > 10)).toHaveLength(2);
    }
  });

  it('一般道の交差点は、今までどおり曲げる', () => {
    const streets = EDGES.map((e) => ({ ...e, roadClass: undefined, elevationMode: 'ground' as const }));
    expect(resolveRoadLayout(NODES, streets).warnings.map((w) => w.code)).toContain('SHALLOW_ARM_BENT');
  });

  it('連絡路は、上段の高さから下段の高さへ下りる', () => {
    const { viaductDecks } = buildRoadNetworkGeometry(NODES, EDGES);
    const heights = viaductDecks.map((d) => [d.left[0][2], d.left.at(-1)?.[2]]);
    expect(heights).toEqual([
      [20, 20],
      [20, 20],
      [10, 10],
      [10, 10],
      [20, 10],
    ]);
  });
});

describe('合流・分岐の標示', () => {
  it('走る向きから、合流と分岐、本線と分かれる側を見分ける', () => {
    expect(findExpresswayFork(nodeAt('fork'), EDGE_MAP)).toMatchObject({
      kind: 'diverge',
      through: { edgeId: 'up2' },
      branch: { edgeId: 'link' },
    });
    expect(findExpresswayFork(nodeAt('join'), EDGE_MAP)).toMatchObject({
      kind: 'merge',
      through: { edgeId: 'low1' },
      branch: { edgeId: 'link' },
    });
    const backward = new Map(EDGES.map((e) => [e.id, { ...e, onewayDirection: 'backward' as const }]));
    expect(findExpresswayFork(nodeAt('join'), backward)?.kind).toBe('diverge');
  });

  it('対面通行や、向きの合わない線には標示を出さない', () => {
    const twoWay = new Map(EDGES.map((e) => [e.id, { ...e, onewayDirection: undefined }]));
    expect(planExpresswayForkMarkings(nodeAt('join'), twoWay)).toEqual([]);
    const clash = new Map(EDGE_MAP).set('low2', { ...edgeOf('low2'), onewayDirection: 'backward' });
    expect(findExpresswayFork(nodeAt('join'), clash)).toBeUndefined();
    expect(planExpresswayForkMarkings(nodeAt('uw'), EDGE_MAP)).toEqual([]);
  });

  it('2 本の道の間を、外側の車線を空けてゼブラで埋める', () => {
    const quads = planExpresswayForkMarkings(nodeAt('fork'), EDGE_MAP);
    // 縞（山形の片側）は、幅 0.9m で先端より手前から始まる
    const stripes = quads.filter((q) => Math.abs(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - 0.9) < 0.1);
    expect(stripes.length).toBeGreaterThanOrEqual(6);
    for (const [x, y] of stripes.flat()) {
      expect(x).toBeGreaterThan(305);
      expect(x).toBeLessThan(300 + nodeAt('fork').arms[0].trim + 45);
      // 本線（y = 100）の中心から 1.5m と、連絡路側の 1.5m を残す
      expect(y).toBeGreaterThan(101.4);
      expect(y).toBeLessThan(106);
    }
  });

  it('合流する側だけに、本線へ寄る向きの矢印を置く', () => {
    // 連絡路は東から西へ向かって本線の北側（走る向きの右）から入るので、左へ寄る
    expect(mergeSideAt(nodeAt('join'), edgeOf('link'), EDGE_MAP)).toBe(-1);
    expect(mergeSideAt(nodeAt('join'), edgeOf('low1'), EDGE_MAP)).toBeUndefined();
    expect(mergeSideAt(nodeAt('fork'), edgeOf('link'), EDGE_MAP)).toBeUndefined();
    expect(mergeSideAt(undefined, edgeOf('link'), EDGE_MAP)).toBeUndefined();
    const plain = { hasGroundRoad: false, exitName: undefined };
    const { shapes } = planExpresswayMarkings(edgeOf('link'), 200, [plain, { ...plain, mergeSide: -1 }]);
    expect(shapes.map((s) => [s.kind, s.s, Math.sign(s.offset)])).toEqual([
      ['merge_arrow', 185, -1],
      ['merge_arrow', 185, 1],
      ['merge_arrow', 165, -1],
      ['merge_arrow', 165, 1],
    ]);
    const [, head] = shapes[0].polys;
    expect(head[2][0]).toBeLessThan(-0.5);
    expect(head[2][1]).toBeGreaterThan(2);
    const right = planExpresswayMarkings(edgeOf('link'), 200, [plain, { ...plain, mergeSide: 1 }]).shapes[0];
    expect(right.polys[1][2][0]).toBeGreaterThan(0.5);
  });
});

describe('カーブのゼブラ', () => {
  /**
   * 直線の後に、半径 radius で 90 度曲がる線
   * @param radius 半径
   * @param side 曲がる側（右 = 1）
   * @returns 中心線
   */
  const bend = (radius: number, side: 1 | -1): Vec2[] => [
    [0, 0],
    [50, 0],
    ...Array.from({ length: 30 }, (_, i): Vec2 => {
      const a = ((i + 1) / 30) * (Math.PI / 2);
      return [50 + Math.sin(a) * radius, side * (1 - Math.cos(a)) * radius];
    }),
  ];

  it('急なカーブの外側だけに、両端を細くして置く', () => {
    for (const side of [1, -1] as const) {
      const shapes = planCurveZebra(edgeOf('up1'), bend(60, side));
      expect(shapes.length).toBeGreaterThan(20);
      expect(new Set(shapes.map((s) => Math.sign(s.offset)))).toEqual(new Set([-side]));
      expect(shapes[0].s).toBeGreaterThan(25);
      const widths = shapes.map((s) => Math.max(...s.polys[0].map(([x]) => x)) * 2);
      expect(Math.max(...widths)).toBeCloseTo(1.3, 6);
      expect(widths[0]).toBeLessThan(0.7);
      expect(widths.at(-1)).toBeLessThan(0.7);
      // 縁は路肩の線にそろえ、路面からはみ出さない
      for (const [i, s] of shapes.entries()) expect(Math.abs(s.offset) + widths[i] / 2).toBeCloseTo(2.9, 1);
    }
  });

  it('緩いカーブと、短い折れには置かない', () => {
    expect(planCurveZebra(edgeOf('up1'), bend(200, 1))).toEqual([]);
    expect(
      planCurveZebra(edgeOf('up1'), [
        [0, 0],
        [50, 0],
        [100, 12],
      ]),
    ).toEqual([]);
  });
});

describe('上段の橋脚', () => {
  /** 上段の真下を下段が通り、その下に一般道がある */
  const nodes = [
    gnode('a', 0, 0),
    gnode('b', 300, 0),
    gnode('c', 0, 4),
    gnode('d', 300, 4),
    gnode('e', 0, 8),
    gnode('f', 300, 8),
  ];
  const upper = gedge('up', 'a', 'b', UPPER);
  const lower = gedge('low', 'd', 'c', LOWER);
  const street = gedge('street', 'e', 'f', { roadProfile: 'R2_4L' });

  /**
   * 上段の橋脚
   * @param edges 線
   * @returns 橋脚
   */
  const upperPillars = (edges: MapEdge[]) =>
    buildRoadNetworkGeometry(nodes, edges).viaductPillars.filter((p) => p.zTop > 15);

  it('下段の床版と地上の道路をよけた門型にする', () => {
    const pillars = upperPillars([upper, lower, street]);
    expect(pillars.length).toBeGreaterThanOrEqual(10);
    for (const p of pillars) {
      expect(p.kind).toBe('portal');
      expect(p.y < 4 - 3.6 || p.y > 4 + 3.6).toBe(true);
      expect(p.y < 8 - 6.5 || p.y > 8 + 6.5).toBe(true);
    }
    const beams = pillars.filter((p) => p.beam);
    expect(beams).toHaveLength(pillars.length / 2);
    expect(beams.every((p) => (p.beam?.zBottom ?? 0) > 15)).toBe(true);
  });

  it('下段が近くに無ければ、今までの橋脚のままにする', () => {
    expect(new Set(upperPillars([upper]).map((p) => p.kind))).toEqual(new Set(['column']));
    // 下段から見た上段は、よける相手ではない
    const low = buildRoadNetworkGeometry(nodes, [upper, lower]).viaductPillars.filter((p) => p.zTop < 15);
    expect(new Set(low.map((p) => p.kind))).toEqual(new Set(['column']));
  });

  it('脚を立てる場所が無ければ省く', () => {
    const wide = [-3, -2, -1, 1, 2, 3].flatMap((k) => [gnode(`l${k}`, 0, k * 11), gnode(`r${k}`, 300, k * 11)]);
    const streets = [-3, -2, -1, 1, 2, 3].map((k) => gedge(`s${k}`, `l${k}`, `r${k}`, { roadProfile: 'R2_4L' }));
    const { viaductPillars } = buildRoadNetworkGeometry([...nodes, ...wide], [upper, lower, ...streets]);
    expect(viaductPillars.filter((p) => p.zTop > 15)).toEqual([]);
  });
});
