import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { resolveRoadLayout } from '../../../src/domain/road/roadLayout';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { ViaductPillarBox } from '../../../src/domain/road/viaductStructure';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/** 口元から、横断歩道と停止線までを交差点とみなす長さ [m] */
const CROSSING_REACH = 5.2;

/**
 * 十字の交差点（中心は (200, 200)）の上を高架が通るグラフ
 * @param deckY 高架の Y
 * @param deckFrom 高架の始点の X
 * @param arms 地上の枝の本数
 * @param profile 地上の道路の断面
 * @returns ノードとエッジ
 */
function crossing(
  deckY: number,
  deckFrom: number,
  arms = 4,
  profile: MapEdge['roadProfile'] = 'R2_4L',
): { nodes: MapNode[]; edges: MapEdge[] } {
  const tips = [gnode('W', 60, 200), gnode('E', 340, 200), gnode('N', 200, 60), gnode('S', 200, 340)].slice(0, arms);
  return {
    nodes: [gnode('C', 200, 200), ...tips, gnode('D0', deckFrom, deckY), gnode('D1', 330, deckY)],
    edges: [
      ...tips.map((t) => gedge(`g_${t.id}`, t.id, 'C', { roadProfile: profile })),
      gedge('deck', 'D0', 'D1', { elevationMode: 'viaduct', viaductHeightMeters: 10 }),
    ],
  };
}

/**
 * 交差点（車道・横断歩道・隅の歩道）に掛かっている橋脚
 * @param graph ノードとエッジ
 * @param graph.nodes ノード
 * @param graph.edges エッジ
 * @returns 全部の橋脚と、交差点に掛かっている橋脚
 */
function pillarsIn({ nodes, edges }: { nodes: MapNode[]; edges: MapEdge[] }) {
  const pillars = buildRoadNetworkGeometry(nodes, edges).viaductPillars;
  const arms = resolveRoadLayout(nodes, edges).nodes.get('C')?.arms ?? [];
  const reach = Math.max(...arms.map((a) => a.trim)) + CROSSING_REACH;
  const half = Math.max(...arms.map((a) => a.halfWidth + Math.max(a.sidewalkPlus, a.sidewalkMinus)));
  /**
   * 交差点の範囲に入っているか（十字の枝の幅で、中心から停止線まで）
   * @param p 橋脚
   * @returns 入っていれば true
   */
  const inside = (p: ViaductPillarBox): boolean => {
    const [dx, dy]: Vec2 = [Math.abs(p.x - 200), Math.abs(p.y - 200)];
    return Math.min(dx, dy) < half && Math.max(dx, dy) < reach;
  };
  return { pillars, inside: pillars.filter(inside) };
}

describe('交差点の高架橋の脚', () => {
  // 高架の始点をずらし、橋脚の間隔（28m）のどの位相でも立たないことを確かめる
  const phases = Array.from({ length: 14 }, (_, i) => 60 + i * 2);

  it.each([
    ['交差点の中心を通る高架', 200, 4, 'R2_4L'],
    ['道路の脇を通る高架', 214, 4, 'R2_4L'],
    ['中央分離帯のある道路の上', 200, 4, 'R3_4L_MED'],
    ['丁字路の上', 200, 3, 'R2_4L'],
  ] as const)('%sでは、交差点に脚を立てない', (_label, deckY, arms, profile) => {
    for (const from of phases) {
      const { pillars, inside } = pillarsIn(crossing(deckY, from, arms, profile));
      expect(inside.map((p) => [p.x, p.y])).toEqual([]);
      // 避けた橋脚は前後へずらし、交差点の両側では支え続ける
      expect(pillars.some((p) => p.x < 200)).toBe(true);
      expect(pillars.some((p) => p.x > 200)).toBe(true);
    }
  });

  it('枝が 2 本のつなぎ目は交差点とみなさず、橋脚の位置を変えない', () => {
    const xs = pillarsIn(crossing(200, 74, 2)).pillars.map((p) => Math.round(p.x));
    expect([...new Set(xs)]).toEqual([88, 116, 144, 172, 200, 228, 256, 284, 312]);
  });
});
