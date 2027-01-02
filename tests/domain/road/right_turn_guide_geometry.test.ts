import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import {
  emitRightTurnMarkings,
  planRightTurnMarkings,
  type RightTurnMarkingPlan,
} from '../../../src/domain/road/network/RightTurnMarkings';
import { DECAL_SURFACE_OFFSET } from '../../../src/domain/road/roadDecals';
import { laneBoundaries } from '../../../src/domain/road/roadLanes';
import { type LayoutArm, type LayoutNode, resolveRoadLayout } from '../../../src/domain/road/roadLayout';
import type { MapEdge, MapNode, RoadProfileId } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/** 枝 1 本（中心 (40, 30) から見た方位 [度]・道路断面・上書き） */
type ArmSpec = [deg: number, profile: RoadProfileId, over?: Partial<MapEdge>];

const CENTER: Vec2 = [40, 30];

/**
 * 交差点 1 つの道路網（枝の ID は a0, a1, …）
 * @param arms 枝
 * @returns レイアウト・ノード・エッジ
 */
function junction(arms: ArmSpec[]): { ln: LayoutNode; node: MapNode; edgeMap: Map<string, MapEdge> } {
  const node = gnode('c', CENTER[0], CENTER[1]);
  const far = arms.map(([deg], i) => {
    const rad = (deg * Math.PI) / 180;
    return gnode(`n${i}`, CENTER[0] + Math.cos(rad) * 120, CENTER[1] + Math.sin(rad) * 120);
  });
  const edges = arms.map(([, roadProfile, over], i) => gedge(`a${i}`, 'c', `n${i}`, { roadProfile, ...over }));
  const layout = resolveRoadLayout([node, ...far], edges);
  return { ln: layout.nodes.get('c')!, node, edgeMap: new Map(edges.map((e) => [e.id, e])) };
}

/**
 * 交差点の右折標示の計画
 * @param arms 枝
 * @returns 計画（無ければ null）
 */
function planOf(arms: ArmSpec[]): RightTurnMarkingPlan | null {
  const { ln, node, edgeMap } = junction(arms);
  return planRightTurnMarkings(ln, node, edgeMap);
}

/**
 * 右折する組（進入枝 > 右折先の枝）
 * @param arms 枝
 * @returns 組の一覧
 */
const turnsOf = (arms: ArmSpec[]): string[] =>
  (planOf(arms)?.guides ?? []).map((g) => `${g.armEdgeId}>${g.targetEdgeId}`).sort();

/**
 * 四角形の中心
 * @param quad 四角形
 * @returns 中心
 */
const middle = (quad: readonly Vec2[]): Vec2 => [
  quad.reduce((n, p) => n + p[0], 0) / quad.length,
  quad.reduce((n, p) => n + p[1], 0) / quad.length,
];

/**
 * 2 点の距離
 * @param a 点
 * @param b 点
 * @returns 距離
 */
const gap = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * 枝の口元から、外向きに along・外向きに見て右回り 90° の側へ side ずらした点
 * @param arm 枝
 * @param along 外向きの距離
 * @param side 横の距離
 * @returns 点
 */
function besideMouth(arm: LayoutArm, along: number, side: number): Vec2 {
  const [c, s] = [Math.cos(arm.angle), Math.sin(arm.angle)];
  return [arm.mouth[0] + c * along - s * side, arm.mouth[1] + s * along + c * side];
}

/**
 * 最も中央寄りの車線の境界（中央側・路肩側）
 * @param edge 道路
 * @param arm 枝
 * @returns 中心線からの距離
 */
function laneEdges(edge: MapEdge, arm: LayoutArm): [number, number] {
  if (edge.roadProfile !== 'R1_1L') return laneBoundaries(edge.roadProfile).slice(-2).reverse() as [number, number];
  const half = Math.min(1.4, arm.halfWidth * 0.75);
  return [-half, half];
}

/**
 * 仕様どおりの誘導線の曲線を、細かい点列で返す（始点と終点から車線の向きに延ばした線の交点を制御点にする）
 * @param start 始点
 * @param inAngle 進入枝の向き
 * @param end 終点
 * @param outAngle 右折先の枝の向き
 * @param reach 制御点までの距離の上限
 * @returns t → 点
 */
function referenceCurve(start: Vec2, inAngle: number, end: Vec2, outAngle: number, reach: number): (t: number) => Vec2 {
  // 終点を通る線（向き outAngle）に対する、始点の符号付き距離から交点を求める
  const normal = [-Math.sin(outAngle), Math.cos(outAngle)];
  const away = (start[0] - end[0]) * normal[0] + (start[1] - end[1]) * normal[1];
  const ahead = away / Math.sin(inAngle - outAngle);
  const control: Vec2 =
    ahead > 0.2 && ahead <= reach
      ? [start[0] - Math.cos(inAngle) * ahead, start[1] - Math.sin(inAngle) * ahead]
      : [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
  /**
   * 曲線上の点（2 段の直線補間）
   * @param t 位置（0〜1）
   * @returns 点
   */
  const at = (t: number): Vec2 => {
    /**
     * 1 軸の値
     * @param k 軸
     * @returns 座標
     */
    const axis = (k: 0 | 1): number => {
      const p = start[k] + (control[k] - start[k]) * t;
      return p + (control[k] + (end[k] - control[k]) * t - p) * t;
    };
    return [axis(0), axis(1)];
  };
  return at;
}

const CASES: Array<[string, ArmSpec[]]> = [
  ['直角の広い十字路', [0, 90, 180, 270].map((d): ArmSpec => [d, 'R4_6L_MED'])],
  [
    '幅の違う道が斜めに交わる十字路',
    [
      [10, 'R4_6L_MED'],
      [112, 'R1_2L'],
      [185, 'R2_4L'],
      [290, 'R3_4L_MED'],
    ],
  ],
  [
    '1 車線の一方通行が混ざる交差点',
    [
      [5, 'R2_4L'],
      [80, 'R1_1L', { onewayDirection: 'forward' }],
      [190, 'R3_4L_MED'],
      [265, 'R1_1L', { onewayDirection: 'backward' }],
    ],
  ],
  [
    '鋭角に曲がる交差点',
    [
      [0, 'R4_6L_MED'],
      [130, 'R3_4L_MED'],
      [180, 'R4_6L_MED'],
      [310, 'R1_2L'],
    ],
  ],
];

describe('右折誘導線の形', () => {
  it.each(CASES)('%s: 停止線と破線が、車線の境界を結ぶ曲線に沿う', (_name, arms) => {
    const { ln, node, edgeMap } = junction(arms);
    const plan = planRightTurnMarkings(ln, node, edgeMap)!;
    const armOf = new Map(ln.arms.map((a) => [a.edgeId, a]));
    expect(plan.guides.length).toBeGreaterThan(0);
    for (const g of plan.guides) {
      const [inArm, outArm] = [armOf.get(g.armEdgeId)!, armOf.get(g.targetEdgeId)!];
      const ins = laneEdges(edgeMap.get(g.armEdgeId)!, inArm);
      const outs = laneEdges(edgeMap.get(g.targetEdgeId)!, outArm);
      const reach = Math.max(inArm.trim, outArm.trim) * 2.2;
      const curves = [0, 1].map((k) =>
        referenceCurve(
          besideMouth(inArm, -0.4, ins[k]),
          inArm.angle,
          besideMouth(outArm, 0, -outs[k]),
          outArm.angle,
          reach,
        ),
      );
      // 停止線: 中央のひし形から 1.8m 以上離れる、最も奥の位置
      const steps = Array.from({ length: 8 }, (_, i) => 0.44 - 0.03 * i);
      const stop = steps.find((t) => {
        const [p, q] = [curves[0](t), curves[1](t)];
        return Math.min(gap(p, CENTER), gap(middle([p, q]), CENTER)) >= plan.diamondOuterRadius + 1.8;
      })!;
      const [q0, q1, q2, q3] = g.stopLineQuad;
      expect(gap(middle([q0, q3]), curves[0](stop))).toBeLessThan(1e-9);
      expect(gap(middle([q1, q2]), curves[1](stop))).toBeLessThan(1e-9);
      expect(gap(q0, q3)).toBeCloseTo(0.45, 9);

      // 破線: 1.2m 塗り・1.0m 空きで、0.35m より短い終わりは描かない
      const expected = curves.flatMap((at) => {
        const pts = Array.from({ length: 4001 }, (_, i) => at((stop * i) / 4000));
        const dashes: Array<[Vec2, Vec2]> = [];
        let len = 0;
        let from: Vec2 | null = pts[0];
        for (let i = 1; i < pts.length; i++) {
          len += gap(pts[i], pts[i - 1]);
          const phase = len % 2.2;
          if (from && phase >= 1.2) {
            dashes.push([from, pts[i]]);
            from = null;
          } else if (!from && phase < 1.2) from = pts[i];
        }
        if (from && gap(from, pts[4000]) > 0.35) dashes.push([from, pts[4000]]);
        return dashes;
      });
      expect(g.dashQuads).toHaveLength(expected.length);
      g.dashQuads.forEach((quad, i) => {
        expect(gap(middle([quad[0], quad[3]]), expected[i][0])).toBeLessThan(0.02);
        expect(gap(middle([quad[1], quad[2]]), expected[i][1])).toBeLessThan(0.02);
        expect(gap(quad[0], quad[3])).toBeCloseTo(0.22, 9);
      });
    }
  });

  it('中央のひし形は、最も広い枝に頂点を向け、線幅 0.3m で描く', () => {
    const arms: ArmSpec[] = [
      [100, 'R2_4L'],
      [190, 'R2_4L'],
      [20, 'R4_6L_MED'],
      [280, 'R2_4L'],
    ];
    const { ln } = junction(arms);
    const plan = planOf(arms)!;
    const nearest = Math.min(...ln.arms.map((a) => gap(a.mouth, CENTER)));
    expect(plan.center).toEqual(CENTER);
    expect(plan.diamondOuterRadius).toBeCloseTo(Math.min(2.8, Math.max(1.8, nearest * 0.22)), 9);
    plan.diamondQuads.forEach((quad, k) => {
      [k, k + 1].forEach((turn, i) => {
        const rad = ((20 + 90 * turn) * Math.PI) / 180;
        for (const [p, r] of [
          [quad[i], plan.diamondOuterRadius],
          [quad[3 - i], plan.diamondOuterRadius - 0.3 * Math.SQRT2],
        ] as Array<[Vec2, number]>) {
          expect(gap(p, [CENTER[0] + Math.cos(rad) * r, CENTER[1] + Math.sin(rad) * r])).toBeLessThan(1e-6);
        }
      });
    });
  });
});

describe('右折先の選び方', () => {
  const wide = 'R2_4L';

  it('右へ 45〜135° の範囲で、直角に最も近い枝へ右折する', () => {
    // 右は角度が減る向き
    expect(turnsOf([0, 90, 180, 270].map((d): ArmSpec => [d, wide]))).toEqual(['a0>a3', 'a1>a0', 'a2>a1', 'a3>a2']);
    // 枝が並ぶ順によらず、直角に近いほうを選ぶ
    const { ln, node, edgeMap } = junction([0, 90, 180, 270].map((d): ArmSpec => [d, wide]));
    for (const [near, far, chosen] of [
      [-60, -125, 'a3'],
      [-50, -100, 'a2'],
      [-125, -60, 'a2'],
    ] as const) {
      const degOf: Record<string, number> = { a0: 0, a1: 30, a3: near, a2: far };
      const arms = ln.arms.map((a): LayoutArm => {
        const angle = (degOf[a.edgeId] * Math.PI) / 180;
        return { ...a, angle, mouth: [CENTER[0] + Math.cos(angle) * 16, CENTER[1] + Math.sin(angle) * 16] };
      });
      const plan = planRightTurnMarkings({ ...ln, arms }, node, edgeMap);
      expect(plan?.guides.find((g) => g.armEdgeId === 'a0')?.targetEdgeId).toBe(chosen);
    }
  });

  it('直角から 45° を超えて外れた枝へは右折しない', () => {
    const turns = turnsOf([
      [0, wide],
      [120, wide],
      [220, wide],
    ]);
    expect(turns).not.toContain('a0>a2');
    expect(turns).toContain('a1>a0');
  });

  it('一方通行は、入れる枝からだけ、出られる枝へだけ右折する', () => {
    /**
     * a1 だけを 1 車線の一方通行にした十字路の右折
     * @param onewayDirection 向き（道路は交差点から外へ向かって引いてある）
     * @returns 右折の組
     */
    const withOneway = (onewayDirection: MapEdge['onewayDirection']): string[] =>
      turnsOf([
        [0, wide],
        [90, 'R1_1L', { onewayDirection }],
        [180, wide],
        [270, wide],
      ]);
    expect(withOneway('forward')).toEqual(['a0>a3', 'a2>a1', 'a3>a2']);
    expect(withOneway(undefined)).toEqual(['a0>a3', 'a2>a1', 'a3>a2']);
    expect(withOneway('backward')).toEqual(['a0>a3', 'a1>a0', 'a3>a2']);
  });

  it('線路とは右折をつながない', () => {
    const turns = turnsOf([
      [0, wide],
      [90, wide],
      [180, wide],
      [270, wide, { kind: 'rail' }],
    ]);
    expect(turns.filter((t) => t.includes('a3'))).toEqual([]);
  });
});

describe('右折標示を描く条件', () => {
  it('片側 2 車線以上の道が 2 本以上あるときだけ描く', () => {
    const narrow: ArmSpec[] = [
      [90, 'R1_2L'],
      [270, 'R1_2L'],
    ];
    expect(planOf([[0, 'R2_4L'], [180, 'R2_4L'], ...narrow])).not.toBeNull();
    expect(planOf([[0, 'R2_4L'], [180, 'R1_2L'], ...narrow])).toBeNull();
    // 線路は、道路の断面が決めてあっても数えない
    expect(planOf([[0, 'R2_4L'], [180, 'R2_4L', { kind: 'rail' }], ...narrow])).toBeNull();
  });

  it('口元が中心から 6m より近い小さな交差点には描かず、ちょうど 6m なら描く', () => {
    const { ln, node, edgeMap } = junction([0, 90, 180, 270].map((d): ArmSpec => [d, 'R2_4L']));
    /**
     * 1 本目の枝の口元を、中心から決まった距離へ移した計画
     * @param dist 距離
     * @returns 計画
     */
    const withMouthAt = (dist: number): RightTurnMarkingPlan | null =>
      planRightTurnMarkings(
        { ...ln, arms: ln.arms.map((a, i) => (i === 0 ? { ...a, mouth: [CENTER[0] + dist, CENTER[1]] } : a)) },
        node,
        edgeMap,
      );
    expect(withMouthAt(5.99)).toBeNull();
    const plan = withMouthAt(6);
    expect(plan?.diamondOuterRadius).toBe(1.8);
    expect(withMouthAt(10)?.diamondOuterRadius).toBeCloseTo(2.2, 9);
  });

  it('ひし形・破線・停止線を、路面の高さに合わせてすべて出力する', () => {
    const { ln, node, edgeMap } = junction(CASES[1][1]);
    const plan = planRightTurnMarkings(ln, node, edgeMap)!;
    const out: number[] = [];
    emitRightTurnMarkings(ln, node, edgeMap, ([x, y]) => x * 0.1 + y * 0.01, out);
    const quads = [...plan.diamondQuads, ...plan.guides.flatMap((g) => [...g.dashQuads, g.stopLineQuad])];
    const expected = quads.flatMap(([a, b, c, d]) =>
      [a, b, c, a, c, d].flatMap(([x, y]) => [x, x * 0.1 + y * 0.01 + DECAL_SURFACE_OFFSET, y]),
    );
    expect(out).toEqual(expected);
  });
});
