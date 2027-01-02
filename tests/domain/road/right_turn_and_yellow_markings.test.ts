import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { emitRightTurnMarkings, planRightTurnMarkings } from '../../../src/domain/road/network/RightTurnMarkings';
import { DECAL_SURFACE_OFFSET } from '../../../src/domain/road/roadDecals';
import { laneDashOffsets } from '../../../src/domain/road/roadLanes';
import { resolveRoadLayout } from '../../../src/domain/road/roadLayout';
import {
  type EdgeEndContext,
  type EdgeMarkingInput,
  emitEdgeMarkings,
  planEdgeMarkings,
  srgbHexToLinear,
  YELLOW_LINE_COLOR_HEX,
  YELLOW_LINE_LENGTH,
  YELLOW_LINE_SURFACE_OFFSET,
} from '../../../src/domain/road/roadMarkings';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

const STOP = 5.2;
const CROSSWALK = 2.0;

/**
 * テスト用の端情報を作る
 * @param over 上書き項目
 * @returns 端情報
 */
function endCtx(over: Partial<EdgeEndContext> = {}): EdgeEndContext {
  return {
    hasStopLine: true,
    stopLineFromMouth: STOP,
    crosswalkFromMouth: CROSSWALK,
    signalized: true,
    isJunction: true,
    ...over,
  };
}

/**
 * テスト用のエッジ標示入力を作る
 * @param over 上書き項目
 * @returns エッジ標示入力
 */
function edgeInput(over: Partial<EdgeMarkingInput> = {}): EdgeMarkingInput {
  return {
    edgeId: 'e1',
    profile: 'R4_6L_MED',
    length: 200,
    onewayDirection: undefined,
    medianStyle: 'planted_trees',
    ground: true,
    sidewalkWidths: [3.0, 3.0],
    ends: [endCtx(), endCtx()],
    ...over,
  };
}

/**
 * 4叉路のテストグラフを作る
 * @param profile 道路断面
 * @param centerOver 中央ノードの上書き
 * @param edgeOver エッジの上書き
 * @returns ノード・エッジ配列
 */
function crossGraph(
  profile: MapEdge['roadProfile'] = 'R4_6L_MED',
  centerOver: Partial<MapNode> = {},
  edgeOver: Partial<MapEdge> = {},
): { nodes: MapNode[]; edges: MapEdge[] } {
  const nodes: MapNode[] = [
    gnode('c', 0, 0, centerOver),
    gnode('n', 0, -100),
    gnode('s', 0, 100),
    gnode('w', -100, 0),
    gnode('e', 100, 0),
  ];
  const edges: MapEdge[] = [
    gedge('en', 'c', 'n', { roadProfile: profile, ...edgeOver }),
    gedge('es', 'c', 's', { roadProfile: profile, ...edgeOver }),
    gedge('ew', 'c', 'w', { roadProfile: profile, ...edgeOver }),
    gedge('ee', 'c', 'e', { roadProfile: profile, ...edgeOver }),
  ];
  return { nodes, edges };
}

describe('停止線付近の黄色線（進路変更禁止）', () => {
  it.each([
    ['R2_4L', 1],
    ['R3_4L_MED', 1],
    ['R4_6L_MED', 2],
  ] as const)('%s は停止線がある両端の進入側にだけ片側 %i 本の黄色実線を 30m 計画する', (profile, perEnd) => {
    const plan = planEdgeMarkings(edgeInput({ profile, length: 200 }));
    const yellows = plan.strips.filter((s) => s.kind === 'yellow_lane_line');
    expect(yellows).toHaveLength(perEnd * 2);

    const dashOffsets = laneDashOffsets(profile);
    // 始点側へ進入（dir = -1）は正オフセット側、終点側へ進入（dir = +1）は負オフセット側
    const startSide = yellows.filter((s) => s.s0 < 50);
    const endSide = yellows.filter((s) => s.s0 > 100);
    expect(startSide).toHaveLength(perEnd);
    expect(endSide).toHaveLength(perEnd);
    for (const [i, d] of dashOffsets.entries()) {
      expect(startSide[i].s0).toBeCloseTo(STOP, 6);
      expect(startSide[i].s1).toBeCloseTo(STOP + YELLOW_LINE_LENGTH, 6);
      expect((startSide[i].o0 + startSide[i].o1) / 2).toBeCloseTo(d, 6);

      expect(endSide[i].s0).toBeCloseTo(200 - STOP - YELLOW_LINE_LENGTH, 6);
      expect(endSide[i].s1).toBeCloseTo(200 - STOP, 6);
      expect((endSide[i].o0 + endSide[i].o1) / 2).toBeCloseTo(-d, 6);
    }
  });

  it('片側のみ停止線があるときは、停止線がある側の進入車線境界だけに黄色線を置く', () => {
    const plan = planEdgeMarkings(
      edgeInput({ profile: 'R2_4L', ends: [endCtx({ hasStopLine: true }), endCtx({ hasStopLine: false })] }),
    );
    const yellows = plan.strips.filter((s) => s.kind === 'yellow_lane_line');
    expect(yellows).toHaveLength(1);
    expect(yellows[0].s0).toBeCloseTo(STOP, 6);
    expect((yellows[0].o0 + yellows[0].o1) / 2).toBeGreaterThan(0);
  });

  it('短いエッジではエッジ中央（長さの半分）で打ち切り、反対端と重ねない', () => {
    const plan = planEdgeMarkings(edgeInput({ profile: 'R2_4L', length: 40 }));
    const yellows = plan.strips.filter((s) => s.kind === 'yellow_lane_line');
    expect(yellows).toHaveLength(2);
    expect(yellows[0].s0).toBeCloseTo(STOP, 6);
    expect(yellows[0].s1).toBeCloseTo(20, 6);
    expect(yellows[1].s0).toBeCloseTo(20, 6);
    expect(yellows[1].s1).toBeCloseTo(40 - STOP, 6);
  });

  it.each([
    ['片側1車線 R1_2L', edgeInput({ profile: 'R1_2L' })],
    ['1車線一方通行 R1_1L', edgeInput({ profile: 'R1_1L', onewayDirection: 'forward' })],
    ['高架道路', edgeInput({ ground: false })],
    ['停止線なし', edgeInput({ ends: [endCtx({ hasStopLine: false }), endCtx({ hasStopLine: false })] })],
  ])('%s には黄色線を置かない', (_label, input) => {
    const yellows = planEdgeMarkings(input).strips.filter((s) => s.kind === 'yellow_lane_line');
    expect(yellows).toHaveLength(0);
  });

  it('emitEdgeMarkings は黄色線を YELLOW_LINE_SURFACE_OFFSET (+0.16m) と黄色頂点色で出力する', () => {
    const plan = planEdgeMarkings(edgeInput({ profile: 'R2_4L', length: 120 }));
    const yellowOnly = {
      ...plan,
      shapes: [],
      strips: plan.strips.filter((s) => s.kind === 'yellow_lane_line'),
      manholes: [],
      planter: null,
    };
    const pts: Vec2[] = [
      [0, 0],
      [120, 0],
    ];
    const out = emitEdgeMarkings(yellowOnly, pts, () => 2);
    expect(out.tintVertices.length).toBeGreaterThan(0);
    expect(out.tintColors).toHaveLength(out.tintVertices.length);
    const expectedRgb = srgbHexToLinear(YELLOW_LINE_COLOR_HEX);
    for (let i = 0; i < out.tintVertices.length; i += 3) {
      expect(out.tintVertices[i + 1]).toBeCloseTo(2 + YELLOW_LINE_SURFACE_OFFSET, 6);
      expect(out.tintColors[i]).toBeCloseTo(expectedRgb[0], 5);
      expect(out.tintColors[i + 1]).toBeCloseTo(expectedRgb[1], 5);
      expect(out.tintColors[i + 2]).toBeCloseTo(expectedRgb[2], 5);
    }
  });
});

describe('交差点中央の右折サポート標示', () => {
  it('多車線信号4叉路で中央ひし形・4方向の誘導破線・先端の右折待機停止線を計画・出力する', () => {
    const { nodes, edges } = crossGraph('R4_6L_MED');
    const layout = resolveRoadLayout(nodes, edges);
    const edgeMap = new Map(edges.map((e) => [e.id, e]));
    const ln = layout.nodes.get('c')!;
    const plan = planRightTurnMarkings(ln, nodes[0], edgeMap);

    expect(plan).not.toBeNull();
    expect(plan!.diamondQuads).toHaveLength(4);
    expect(plan!.guides).toHaveLength(4);
    for (const g of plan!.guides) {
      expect(g.dashQuads.length).toBeGreaterThanOrEqual(2);
      expect(g.stopLineQuad).toHaveLength(4);
      // 先端の停止線は交差点中央のひし形に侵入しない
      const stopMid: Vec2 = [
        (g.stopLineQuad[0][0] + g.stopLineQuad[1][0] + g.stopLineQuad[2][0] + g.stopLineQuad[3][0]) / 4,
        (g.stopLineQuad[0][1] + g.stopLineQuad[1][1] + g.stopLineQuad[2][1] + g.stopLineQuad[3][1]) / 4,
      ];
      expect(Math.hypot(stopMid[0], stopMid[1])).toBeGreaterThan(plan!.diamondOuterRadius);
    }

    const white: number[] = [];
    emitRightTurnMarkings(ln, nodes[0], edgeMap, () => 3, white);
    expect(white.length).toBeGreaterThan(0);
    expect(white.length % 9).toBe(0);
    for (let i = 1; i < white.length; i += 3) {
      expect(white[i]).toBeCloseTo(3 + DECAL_SURFACE_OFFSET, 6);
    }
  });

  it('T字路では右折先が存在する枝だけに右折誘導破線と停止線を生成する', () => {
    const nodes: MapNode[] = [gnode('c', 0, 0), gnode('w', -100, 0), gnode('e', 100, 0), gnode('s', 0, 100)];
    const edges: MapEdge[] = [
      gedge('ew', 'c', 'w', { roadProfile: 'R2_4L' }),
      gedge('ee', 'c', 'e', { roadProfile: 'R2_4L' }),
      gedge('es', 'c', 's', { roadProfile: 'R2_4L' }),
    ];
    const layout = resolveRoadLayout(nodes, edges);
    const edgeMap = new Map(edges.map((e) => [e.id, e]));
    const plan = planRightTurnMarkings(layout.nodes.get('c')!, nodes[0], edgeMap);

    expect(plan).not.toBeNull();
    // 西枝→南枝（右折あり）、南枝→東枝（右折あり）、東枝→北枝なし（右折なし）の計2方向
    expect(plan!.guides).toHaveLength(2);
  });

  it.each([
    ['スクランブル交差点', crossGraph('R4_6L_MED', { override: 'scramble' })],
    ['信号なし交差点', crossGraph('R4_6L_MED', { hasTrafficLight: false })],
    ['横断歩道なし交差点', crossGraph('R4_6L_MED', { override: 'no_crosswalk' })],
    ['片側1車線のみの交差点', crossGraph('R1_2L')],
    ['高架交差点', crossGraph('R4_6L_MED', {}, { elevationMode: 'viaduct' })],
  ])('%s には右折サポート標示を生成しない', (_label, { nodes, edges }) => {
    const layout = resolveRoadLayout(nodes, edges);
    const edgeMap = new Map(edges.map((e) => [e.id, e]));
    const plan = planRightTurnMarkings(layout.nodes.get('c')!, nodes[0], edgeMap);
    expect(plan).toBeNull();
  });

  it('buildRoadNetworkGeometry で右折サポート標示と黄色線が統合出力される', () => {
    const { nodes, edges } = crossGraph('R4_6L_MED');
    const mesh = buildRoadNetworkGeometry(nodes, edges);
    // 交差点中心付近（半径 6m 以内）に白い標示（ひし形・右折ガイド）が出力されている
    let centerWhiteVerts = 0;
    for (let i = 0; i < mesh.layer3MarkingVertices.length; i += 3) {
      if (Math.hypot(mesh.layer3MarkingVertices[i], mesh.layer3MarkingVertices[i + 2]) < 6) centerWhiteVerts++;
    }
    expect(centerWhiteVerts).toBeGreaterThan(0);
    // 黄色線（+0.16m）が layer3TintVertices に出力されている
    let yellowVerts = 0;
    for (let i = 1; i < mesh.layer3TintVertices.length; i += 3) {
      if (Math.abs(mesh.layer3TintVertices[i] - YELLOW_LINE_SURFACE_OFFSET) < 1e-4) yellowVerts++;
    }
    expect(yellowVerts).toBeGreaterThan(0);
  });
});
