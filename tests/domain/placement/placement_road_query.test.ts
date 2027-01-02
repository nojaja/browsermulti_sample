import { describe, expect, it } from 'vitest';
import { distanceToPolyline } from '../../../src/domain/math/scalar';
import {
  isClearOfRoads,
  isWorldPointBlockedByGraph,
  isWorldPointBlockedByRoad,
} from '../../../src/domain/placement/placement';
import { roadSegmentsAround } from '../../../src/domain/placement/structures/RoadClearance';
import { getCachedRoadLayout } from '../../../src/domain/road/roadLayout';
import type { MapEdge, MapNode, MapProject } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 道路網だけのマップ
 * @param nodes ノード
 * @param edges エッジ
 * @returns マップ
 */
const mapOf = (nodes: MapNode[], edges: MapEdge[]): MapProject => ({
  ...createTestMapProject({ chunksX: 2, chunksY: 2 }),
  nodes,
  edges,
});

/**
 * 点の占有を調べる
 * @param p マップ
 * @param x X
 * @param y Y
 * @returns 道路と線路の両方・道路だけの判定結果
 */
function query(p: MapProject, x: number, y: number) {
  const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
  return {
    ...isWorldPointBlockedByGraph(p, nodeMap, x, y),
    road: isWorldPointBlockedByRoad(p, nodeMap, x, y),
  };
}

/**
 * 直線・曲線・折れ曲がりのある道路網（計算結果が使い回されないよう、毎回新しく作る）
 * @returns マップ
 */
function network(): MapProject {
  return mapOf(
    [
      gnode('a', 60, 60),
      gnode('b', 340, 60),
      gnode('c', 340, 330),
      gnode('d', 90, 340),
      gnode('e', 200, 200),
      gnode('f', 330, 200),
    ],
    [
      gedge('ab', 'a', 'b', { roadProfile: 'R1_1L' }),
      gedge('bf', 'b', 'f', { roadProfile: 'R4_6L_MED' }),
      gedge('fc', 'f', 'c', { roadProfile: 'R1_2L' }),
      gedge('cd', 'c', 'd', { geometryType: 'spline', controlPoints: [[210, 260]] as never }),
      gedge('ae', 'a', 'e', { roadProfile: 'R3_4L_MED' }),
      gedge('ef', 'e', 'f', { roadProfile: 'R1_1L' }),
    ],
  );
}
/** 車道の種類ごとの、建物を置かない中心線からの距離 [m] */
const CLEARANCE = { R1_1L: 7, R1_2L: 8.5, R2_4L: 12, R3_4L_MED: 14, R4_6L_MED: 17.5 };

describe('道路の占有判定', () => {
  it('どの地点でも、すべての道路を順に調べたときと同じ最寄りの道路と占有になる', () => {
    const p = network();
    const layout = getCachedRoadLayout(p.nodes, p.edges);
    const lines = p.edges.map((e) => ({
      clearance: CLEARANCE[e.roadProfile],
      line: layout.edges.get(e.id)!.centerline,
    }));
    // 近い順に続けて調べる並びと、毎回遠くへ飛ぶ並びの両方で確かめる
    for (const stride of [1, 389]) {
      for (let i = 0; i < 1600; i++) {
        const k = (i * stride) % 1600;
        const [x, y] = [(k % 40) * 10 + 3, Math.floor(k / 40) * 10 + 7];
        const dists = lines.map(({ line }) => distanceToPolyline([x, y], line));
        const nearest = Math.min(...dists);
        const isBlocked = dists.some((d, n) => d < lines[n].clearance);
        const result = query(p, x, y);
        expect(result.minRoadDist).toBeCloseTo(nearest, 6);
        expect([result.blocked, result.road]).toEqual([isBlocked, isBlocked]);
        expect(result.minClearance).toBe(lines[dists.findIndex((d) => Math.abs(d - nearest) < 1e-9)].clearance);
        // 法線は道路から離れる向き
        const ahead = Math.min(
          ...lines.map(({ line }) =>
            distanceToPolyline([x - result.bestNormal.nx * nearest, y - result.bestNormal.ny * nearest], line),
          ),
        );
        expect(ahead).toBeLessThan(1e-6);
      }
    }
  });

  it('道路の真上では、向きを +Y とする', () => {
    const p = mapOf([gnode('a', 0, 100), gnode('b', 200, 100)], [gedge('ab', 'a', 'b')]);
    expect(query(p, 100, 100)).toMatchObject({ blocked: true, minRoadDist: 0, bestNormal: { nx: 0, ny: 1 } });
    expect(query(p, 100, 95).bestNormal).toEqual({ nx: 0, ny: -1 });
  });

  it('線路は建物を置けない範囲に含めるが、道路だけの判定には含めない', () => {
    const p = mapOf(
      [gnode('a', 0, 100), gnode('b', 200, 100), gnode('c', 0, 160), gnode('d', 200, 160)],
      [gedge('rail', 'a', 'b', { kind: 'rail' }), gedge('road', 'c', 'd')],
    );
    expect(query(p, 100, 105)).toMatchObject({ blocked: true, road: false });
    expect(query(p, 100, 155)).toMatchObject({ blocked: true, road: true });
    expect(query(p, 100, 130)).toMatchObject({ blocked: false, road: false });
  });

  it('川は、帯の端から 8m まで建物を置けず、最寄りの道路には数えない', () => {
    const nodes = [gnode('a', 0, 100), gnode('b', 300, 100), gnode('c', 0, 300), gnode('d', 300, 300)];
    const river = gedge('river', 'a', 'b', { kind: 'river', riverWidthMeters: 20 });
    const p = mapOf(nodes, [river, gedge('road', 'c', 'd')]);
    expect(query(p, 150, 117.9)).toMatchObject({ blocked: true, road: true, minRoadDist: expect.closeTo(182.1, 6) });
    expect(query(p, 150, 118.1)).toMatchObject({ blocked: false, road: false });
    expect(query(p, 150, 290)).toMatchObject({ blocked: true, road: true, minRoadDist: expect.closeTo(10, 6) });
  });

  it('道路が無ければどこも空いていて、端のノードが無い道路は無視する', () => {
    const empty = { blocked: false, road: false, minRoadDist: Infinity, minClearance: 0, bestNormal: { nx: 0, ny: 1 } };
    expect(query(mapOf([], []), 100, 100)).toEqual(empty);
    expect(query(mapOf([gnode('a', 100, 100)], [gedge('ab', 'a', 'missing')]), 100, 100)).toEqual(empty);
  });

  it('最寄りを探す距離を絞っても占有は変わらず、上限以上に遠い道路だけを無いものとみなす', () => {
    const p = network();
    const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
    const seen = new Set<string>();
    for (let k = 0; k < 1600; k++) {
      const [x, y] = [(k % 40) * 10 + 3, Math.floor(k / 40) * 10 + 7];
      const full = isWorldPointBlockedByGraph(p, nodeMap, x, y);
      for (const within of [0, 5, 20]) {
        const near = full.minRoadDist < within;
        const none = { minRoadDist: Infinity, minClearance: 0, bestNormal: { nx: 0, ny: 1 } };
        expect(isWorldPointBlockedByGraph(p, nodeMap, x, y, within)).toEqual(
          near ? full : { ...none, blocked: full.blocked },
        );
        seen.add(`${within} ${near} ${full.blocked}`);
      }
    }
    expect([...seen].sort()).toEqual([
      '0 false false',
      '0 false true',
      '20 false false',
      '20 true false',
      '20 true true',
      '5 false false',
      '5 false true',
      '5 true true',
    ]);
  });

  it('草や木は、最寄りの道路の占有範囲から指定の距離だけ離れた所にだけ置ける', () => {
    const p = network();
    const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
    for (const margin of [0, 0.9, 15]) {
      const results = Array.from({ length: 1600 }, (_, k) => {
        const [x, y] = [(k % 40) * 10 + 3, Math.floor(k / 40) * 10 + 7];
        const { blocked, minRoadDist, minClearance } = isWorldPointBlockedByGraph(p, nodeMap, x, y);
        const expected = !blocked && minRoadDist >= minClearance + margin;
        expect(isClearOfRoads(p, nodeMap, x, y, margin)).toBe(expected);
        return expected;
      });
      expect(new Set(results).size).toBe(2);
    }
    // 最も幅の広い道路（半幅 17.5m）の境目
    const wide = mapOf(
      [gnode('a', 0, 100), gnode('b', 200, 100)],
      [gedge('ab', 'a', 'b', { roadProfile: 'R4_6L_MED' })],
    );
    const nodes = new Map(wide.nodes.map((n) => [n.id, n]));
    expect([118.4, 118.5, 119.5].map((y) => isClearOfRoads(wide, nodes, 100, y, 1))).toEqual([false, true, true]);
  });
});

describe('建物の近くの道路の絞り込み', () => {
  it('建物の中心がある範囲から 80m までの線分を、元の並び順で残す', () => {
    /**
     * 東西に 10m の線分
     * @param x0 西の端
     * @param y Y 座標
     * @returns 線分
     */
    const seg = (x0: number, y: number) => ({ x0, y0: y, x1: x0 + 10, y1: y });
    const near = [seg(680, 300), seg(110, 300), seg(300, 120), seg(300, 680), seg(300, 300), seg(110, 120)];
    const far = [seg(680.5, 300), seg(109.5, 300), seg(300, 119.5), seg(300, 680.5)];
    const area = { minX: 200, maxX: 600, minY: 200, maxY: 600 };
    expect(roadSegmentsAround([...far.slice(0, 2), ...near, ...far.slice(2)], area)).toEqual(near);
    expect(roadSegmentsAround(far, area)).toEqual([]);
  });
});
