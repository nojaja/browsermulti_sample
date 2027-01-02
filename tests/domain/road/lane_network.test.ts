import { describe, expect, it } from 'vitest';
import { evaluateEdgeCenterline } from '../../../src/domain/road/centerline';
import {
  buildLaneNetwork,
  isNearLaneBounds,
  type LanePath,
  laneBounds,
  lanePointAt,
  projectOnLane,
  projectOnLaneWithin,
} from '../../../src/domain/road/laneNetwork';
import { laneBoundaries, laneCenters, laneDashOffsets } from '../../../src/domain/road/roadLanes';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';

/**
 * テスト用ノード
 * @param id - ID
 * @param x - X
 * @param y - Y
 * @param extra - 追加項目
 * @returns ノード
 */
const node = (id: string, x: number, y: number, extra: Partial<MapNode> = {}): MapNode => ({
  id,
  x,
  y,
  z: 0,
  ...extra,
});

/**
 * テスト用エッジ（地上・直線・R2_4L）
 * @param id - ID
 * @param from - 始点ノード
 * @param to - 終点ノード
 * @param extra - 追加項目
 * @returns エッジ
 */
const edge = (id: string, from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge => ({
  id,
  kind: 'road',
  from,
  to,
  geometryType: 'line',
  controlPoints: [],
  elevationMode: 'ground',
  roadProfile: 'R2_4L',
  medianStyle: 'none',
  sidewalkLeft: 'S1_STANDARD',
  sidewalkRight: 'S1_STANDARD',
  ...extra,
});

/** 信号付きの十字路 J (100, 100) と東西南北の行き止まり（各 60m） */
const CROSS_NODES = [
  node('J', 100, 100, { hasTrafficLight: true }),
  node('E', 160, 100),
  node('W', 40, 100),
  node('S', 100, 160),
  node('N', 100, 40),
];
const CROSS_EDGES = [edge('eE', 'J', 'E'), edge('eW', 'J', 'W'), edge('eS', 'J', 'S'), edge('eN', 'J', 'N')];

/**
 * 車線を 1 本探す
 * @param paths - 経路の一覧
 * @param pred - 条件
 * @returns 車線
 */
function find(paths: Iterable<LanePath>, pred: (p: LanePath) => boolean): LanePath {
  const hit = [...paths].find(pred);
  if (!hit) throw new Error('車線が見つかりません');
  return hit;
}

/**
 * 経路の最初・最後の区間の向き
 * @param p - 経路
 * @returns [始点の向き, 終点の向き]
 */
function endHeadings(p: LanePath): [number, number] {
  const [a, b] = [p.points[0], p.points[1]];
  const [c, d] = [p.points[p.points.length - 2], p.points[p.points.length - 1]];
  return [Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(d[1] - c[1], d[0] - c[0])];
}

describe('車線の定義（道路断面ごと・区画線を踏まない）', () => {
  it('片側の車線の境界と中心（左 = 路肩側から）', () => {
    expect(laneBoundaries('R1_2L')).toEqual([2.9, 0]);
    expect(laneCenters('R1_2L')).toEqual([1.45]);
    expect(laneBoundaries('R2_4L')).toEqual([6.15, 3.25, 0]);
    expect(laneCenters('R2_4L')).toEqual([4.7, 1.625]);
    expect(laneBoundaries('R3_4L_MED')).toEqual([7.65, 4, 0.65]);
    const r4 = laneCenters('R4_6L_MED');
    expect(r4).toHaveLength(3);
    expect(r4[0]).toBeCloseTo(9.1917, 3);
    expect(r4[2]).toBeCloseTo(2.3583, 3);
  });

  it('どの断面でも、車幅 2.0m の車両が車線の中心を走れば区画線にかからない', () => {
    for (const p of ['R1_2L', 'R2_4L', 'R3_4L_MED', 'R4_6L_MED'] as const) {
      const b = laneBoundaries(p);
      laneCenters(p).forEach((c, i) => {
        expect(c + 1.0, `${p} lane ${i}`).toBeLessThan(b[i]);
        expect(c - 1.0, `${p} lane ${i}`).toBeGreaterThan(b[i + 1]);
      });
    }
  });

  it('描画の車線破線は車線の境界に引く（6 車線は片側 2 本）', () => {
    expect(laneDashOffsets('R1_2L')).toEqual([]);
    expect(laneDashOffsets('R2_4L')).toEqual([3.25]);
    const r4 = laneDashOffsets('R4_6L_MED');
    expect(r4).toHaveLength(2);
    expect(r4[0]).toBeCloseTo(7.4833, 3);
    expect(r4[1]).toBeCloseTo(4.0667, 3);
  });

  it('6 車線の道路は車線の境界に破線が描かれる', () => {
    const nodes = [node('a', 0, 0), node('b', 100, 0)];
    const geo = buildRoadNetworkGeometry(nodes, [
      edge('e', 'a', 'b', { roadProfile: 'R4_6L_MED', medianStyle: 'planted_trees' }),
    ]);
    const ys = new Set<number>();
    const v = geo.layer2LineVertices;
    for (let i = 0; i < v.length; i += 3) ys.add(Math.round(Math.abs(v[i + 2]) * 10) / 10);
    for (const d of laneDashOffsets('R4_6L_MED')) {
      expect(
        [...ys].some((y) => Math.abs(y - d) < 0.15),
        `dash at ${d}`,
      ).toBe(true);
    }
    expect([...ys].some((y) => Math.abs(y - 5.625) < 0.1)).toBe(false);
  });
});

describe('車線ネットワーク（左側通行）', () => {
  const net = buildLaneNetwork(CROSS_NODES, CROSS_EDGES);
  const lanes = [...net.paths.values()].filter((p) => p.kind === 'lane');

  it('東向きの車線は道路の北側 (左)、西向きは南側を走る。0 番が路肩側', () => {
    const east0 = find(lanes, (p) => p.edgeId === 'eE' && p.toNodeId === 'E' && p.laneIndex === 0);
    const east1 = find(lanes, (p) => p.edgeId === 'eE' && p.toNodeId === 'E' && p.laneIndex === 1);
    const west0 = find(lanes, (p) => p.edgeId === 'eE' && p.toNodeId === 'J' && p.laneIndex === 0);
    for (const [p, y] of [
      [east0, 100 - 4.7],
      [east1, 100 - 1.625],
      [west0, 100 + 4.7],
    ] as const) {
      for (const q of p.points) expect(q[1]).toBeCloseTo(y, 6);
    }
    expect(east0.rightId).toBe(east1.id);
    expect(east1.leftId).toBe(east0.id);
    expect(east0.leftId).toBeNull();
  });

  it('交差点へ向かう車線は口元の 5.2m 手前に停止位置を持ち、行き止まりへ向かう車線は持たない', () => {
    const west0 = find(lanes, (p) => p.edgeId === 'eE' && p.toNodeId === 'J' && p.laneIndex === 0);
    expect(west0.stopS).toBeCloseTo(west0.length - 5.2, 6);
    const east0 = find(lanes, (p) => p.edgeId === 'eE' && p.toNodeId === 'E' && p.laneIndex === 0);
    expect(east0.stopS).toBeNull();
  });

  it('左折は 0 番から 0 番、右折は右端から右端へ、両端の向きが車線とつながる接続路で曲がる', () => {
    const westIn0 = find(lanes, (p) => p.edgeId === 'eE' && p.toNodeId === 'J' && p.laneIndex === 0);
    const southOut0 = find(lanes, (p) => p.edgeId === 'eS' && p.toNodeId === 'S' && p.laneIndex === 0);
    const left = find(
      net.paths.values(),
      (p) => p.kind === 'connector' && westIn0.next.includes(p.id) && p.next[0] === southOut0.id,
    );
    expect(left.turn).toBe('left');
    expect(left.points[0]).toEqual(westIn0.points[westIn0.points.length - 1]);
    expect(left.points[left.points.length - 1]).toEqual(southOut0.points[0]);
    const [h0, h1] = endHeadings(left);
    expect(Math.cos(h0 - Math.PI)).toBeGreaterThan(0.99); // 西向きで入る
    expect(Math.cos(h1 - Math.PI / 2)).toBeGreaterThan(0.99); // 南向きで出る

    const westIn1 = find(lanes, (p) => p.edgeId === 'eE' && p.toNodeId === 'J' && p.laneIndex === 1);
    const northOut1 = find(lanes, (p) => p.edgeId === 'eN' && p.toNodeId === 'N' && p.laneIndex === 1);
    const right = find(
      net.paths.values(),
      (p) => p.kind === 'connector' && westIn1.next.includes(p.id) && p.next[0] === northOut1.id,
    );
    expect(right.turn).toBe('right');
    // 左折の接続路は 0 番から出ない (右折専用)
    expect(westIn0.next.some((id) => net.paths.get(id)?.turn === 'right')).toBe(false);
  });

  it('行き止まりでは反対方向の 0 番車線へ U ターンする', () => {
    const east0 = find(lanes, (p) => p.edgeId === 'eE' && p.toNodeId === 'E' && p.laneIndex === 0);
    const uturn = net.paths.get(east0.next[0]);
    expect(uturn?.turn).toBe('uturn');
    const back = net.paths.get(uturn?.next[0] ?? '');
    expect(back?.edgeId).toBe('eE');
    expect(back?.toNodeId).toBe('J');
    expect(back?.laneIndex).toBe(0);
  });

  it('曲線エッジの車線は中心線から一定の距離（車線の中心）を保つ', () => {
    const nodes = [node('a', 0, 0), node('b', 120, 0)];
    const curved = edge('c', 'a', 'b', { geometryType: 'spline', controlPoints: [[60, 50]] });
    const n = buildLaneNetwork(nodes, [curved]);
    const center = evaluateEdgeCenterline(curved, nodes[0], nodes[1]);
    const lane = find(n.paths.values(), (p) => p.kind === 'lane' && p.toNodeId === 'b' && p.laneIndex === 0);
    for (let s = 5; s < lane.length - 5; s += 5) {
      const { x, y } = lanePointAt(lane, s);
      let best = Infinity;
      for (let i = 0; i + 1 < center.length; i++) {
        const [a, b] = [center[i], center[i + 1]];
        const t = Math.max(
          0,
          Math.min(
            1,
            ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2),
          ),
        );
        best = Math.min(best, Math.hypot(x - (a[0] + t * (b[0] - a[0])), y - (a[1] + t * (b[1] - a[1]))));
      }
      expect(best, `s=${s}`).toBeCloseTo(4.7, 0);
    }
  });

  it('高架・指定高さのエッジには車線を作らない', () => {
    const n = buildLaneNetwork(
      [node('a', 0, 0), node('b', 100, 0)],
      [edge('v', 'a', 'b', { elevationMode: 'viaduct' })],
    );
    expect(n.paths.size).toBe(0);
  });

  it('最寄りの車線は進行方向に合う向きの車線から選ぶ（対向車線を選ばない）', () => {
    const hitEast = net.nearestLane(130, 100, 0);
    expect(hitEast?.path.toNodeId).toBe('E');
    const hitWest = net.nearestLane(130, 100, Math.PI);
    expect(hitWest?.path.toNodeId).toBe('J');
  });
});

describe('停止線は左側通行の進入側に描く', () => {
  it('交差点の東の枝の停止線は、交差点へ向かう西向き車線の側 (南側) にある', () => {
    const geo = buildRoadNetworkGeometry(CROSS_NODES, CROSS_EDGES);
    const stop = geo.layer3DecalPlacements.find((d) => d.kind === 'stop_line' && d.x > 100 && Math.abs(d.y - 100) < 8);
    expect(stop).toBeDefined();
    expect(stop?.y ?? 0).toBeGreaterThan(100);
  });
});

/**
 * 最適化前と同じ素朴な方法で経路上の最寄り点を求める（等価性検証の基準）
 * @param path - 経路
 * @param x - X
 * @param y - Y
 * @returns 弧長と距離
 */
function naiveProject(path: LanePath, x: number, y: number): { s: number; dist: number } {
  let best = { s: 0, dist: Infinity };
  for (let i = 0; i + 1 < path.points.length; i++) {
    const [a, b] = [path.points[i], path.points[i + 1]];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / len2)) : 0;
    const ex = x - (a[0] + dx * t);
    const ey = y - (a[1] + dy * t);
    const hit = { s: path.cum[i] + t * Math.sqrt(len2), dist: Math.sqrt(ex * ex + ey * ey) };
    if (hit.dist < best.dist) best = hit;
  }
  return best;
}

describe('経路への射影と外接矩形による粗い除外（前方車両探索の高速化）', () => {
  const net = buildLaneNetwork(CROSS_NODES, CROSS_EDGES);
  const paths = [...net.paths.values()];
  const samples: Array<[number, number]> = [];
  for (let x = 30; x <= 170; x += 3.7) for (let y = 30; y <= 170; y += 4.1) samples.push([x, y]);

  it('projectOnLane は全経路・全標本点で素朴な実装と同じ弧長・距離を返す', () => {
    for (const p of paths) {
      for (const [x, y] of samples) expect(projectOnLane(p, x, y)).toEqual(naiveProject(p, x, y));
    }
  });

  it('上限付きの射影は、最寄り点が上限より近いときだけ、素朴な実装と同じ弧長・距離を返す', () => {
    const out = { s: -1, dist: -1 };
    const counts = { near: 0, far: 0 };
    for (const p of paths) {
      for (const [x, y] of samples) {
        const want = naiveProject(p, x, y);
        const near = want.dist < 5;
        expect(projectOnLaneWithin(p, x, y, 5, out)).toBe(near);
        expect(out).toEqual(near ? want : { s: 0, dist: 5 });
        counts[near ? 'near' : 'far']++;
      }
    }
    expect(Math.min(counts.near, counts.far)).toBeGreaterThan(0);
  });

  it('上限ちょうどの距離は範囲外とし、同じ近さの区間が並ぶときは手前の区間を選ぶ', () => {
    const base = paths[0];
    // コの字: (5, 5) はどの辺からも 5m
    const points: Array<[number, number]> = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    const u: LanePath = { ...base, points, cum: [0, 10, 20, 30], length: 30 };
    const out = { s: -1, dist: -1 };
    expect(projectOnLaneWithin(u, 5, 5, 5, out)).toBe(false);
    expect(out).toEqual({ s: 0, dist: 5 });
    expect(projectOnLaneWithin(u, 5, 5, 5.01, out)).toBe(true);
    expect(out).toEqual({ s: 5, dist: 5 });
    expect(projectOnLane({ ...u, points: [[0, 0]], cum: [0], length: 0 }, 3, 4)).toEqual({ s: 0, dist: Infinity });
  });

  it('外接矩形は経路の全点を含む最小の範囲で、2 回目以降は同じ値を返す', () => {
    for (const p of paths) {
      const b = laneBounds(p);
      expect(b[0]).toBe(Math.min(...p.points.map((q) => q[0])));
      expect(b[1]).toBe(Math.min(...p.points.map((q) => q[1])));
      expect(b[2]).toBe(Math.max(...p.points.map((q) => q[0])));
      expect(b[3]).toBe(Math.max(...p.points.map((q) => q[1])));
      expect(laneBounds(p)).toBe(b);
    }
  });

  it('外接矩形 + margin の外の点は経路から margin より遠い（射影を省いても判定が変わらない）', () => {
    let outside = 0;
    for (const p of paths) {
      for (const [x, y] of samples) {
        for (const margin of [1.8, 2]) {
          if (isNearLaneBounds(p, x, y, margin)) continue;
          outside++;
          expect(projectOnLane(p, x, y).dist).toBeGreaterThan(margin);
        }
      }
    }
    expect(outside).toBeGreaterThan(0);
  });

  it('外接矩形から margin ちょうどの点は範囲内、それを超えると範囲外になる', () => {
    for (const p of paths) {
      const b = laneBounds(p);
      expect(isNearLaneBounds(p, b[0] - 1.8, b[1] - 1.8, 1.8)).toBe(true);
      expect(isNearLaneBounds(p, b[2] + 1.8, b[3] + 1.8, 1.8)).toBe(true);
      expect(isNearLaneBounds(p, b[0] - 1.81, b[1], 1.8)).toBe(false);
      expect(isNearLaneBounds(p, b[0], b[1] - 1.81, 1.8)).toBe(false);
      expect(isNearLaneBounds(p, b[2] + 1.81, b[3], 1.8)).toBe(false);
      expect(isNearLaneBounds(p, b[2], b[3] + 1.81, 1.8)).toBe(false);
    }
  });
});
