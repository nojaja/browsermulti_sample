import { describe, expect, it } from 'vitest';
import {
  planStreetLights,
  streetLightGlowQuads,
  streetLightParts,
  type StreetLightPlacement,
  streetLightShadowCasters,
} from '../../../src/domain/placement/streetLights';
import { pointAtDistance, polylineLength } from '../../../src/domain/road/centerline';
import { getCachedRoadLayout } from '../../../src/domain/road/roadLayout';
import type { MapEdge, MapObjectPlacement, MapProject } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 斜めの道路 1 本（長さ 130m）のマップ
 * @param edge 道路の指定
 * @param objects 配置物
 * @returns マップ
 */
function mapOf(edge: Partial<MapEdge> = {}, objects: MapObjectPlacement[] = []): MapProject {
  return {
    ...createTestMapProject({ chunksX: 1, chunksY: 1 }),
    nodes: [gnode('a', 20, 30), gnode('b', 98, 134)],
    edges: [gedge('road', 'a', 'b', edge)],
    objects,
  };
}

/**
 * 街灯を並べる
 * @param edge 道路の指定
 * @param objects 配置物
 * @returns 街灯
 */
const plan = (edge: Partial<MapEdge> = {}, objects: MapObjectPlacement[] = []): StreetLightPlacement[] =>
  planStreetLights(mapOf(edge, objects), (x, y) => x * 2 + y);

/** 斜めを向いた街灯 */
const LAMP: StreetLightPlacement = {
  edgeId: 'e',
  side: 'left',
  along: 20,
  x: 10,
  y: 20,
  z: 2,
  angle: Math.atan2(4, 3),
  height: 5,
  headX: 10 + 1.8 * 0.6,
  headY: 20 + 1.8 * 0.8,
};

/**
 * 街灯の向きを前とした、多角形の範囲（柱の足元から）
 * @param polygon 多角形
 * @returns 前後・左右の範囲
 */
function localRange(polygon: ReadonlyArray<readonly number[]>): number[] {
  const along = polygon.map(([x, y]) => (x - LAMP.x) * 0.6 + (y - LAMP.y) * 0.8);
  const across = polygon.map(([x, y]) => (y - LAMP.y) * 0.6 - (x - LAMP.x) * 0.8);
  return [Math.min(...along), Math.max(...along), Math.min(...across), Math.max(...across)].map(
    (v) => Number(v.toFixed(6)) + 0,
  );
}

describe('1 本の道路に並ぶ街灯', () => {
  it('左右の歩道へ 30m おきに、右は 15m ずらして互い違いに置く', () => {
    const p = mapOf();
    const base = getCachedRoadLayout(p.nodes, p.edges).edges.get('road')?.base ?? [];
    const length = polylineLength(base);
    /**
     * 片側の街灯の位置
     * @param start 最初の位置 [m]
     * @returns 位置の一覧
     */
    const positions = (start: number): number[] =>
      Array.from({ length: 10 }, (_, i) => start + i * 30).filter((s) => s <= length - 12);
    const lights = plan();
    expect(lights.filter((l) => l.side === 'left').map((l) => l.along)).toEqual(positions(12));
    expect(lights.filter((l) => l.side === 'right').map((l) => l.along)).toEqual(positions(27));
    for (const l of lights) {
      const { point, tangent } = pointAtDistance(base, l.along);
      const side = l.side === 'left' ? 1 : -1;
      const [nx, ny] = [-tangent[1] * side, tangent[0] * side];
      // 車道の半幅 6.5m + 縁石から 0.5m。灯具は 1.8m 車道側
      expect([l.x, l.y]).toEqual([expect.closeTo(point[0] + nx * 7, 9), expect.closeTo(point[1] + ny * 7, 9)]);
      expect([l.headX, l.headY]).toEqual([
        expect.closeTo(point[0] + nx * 5.2, 9),
        expect.closeTo(point[1] + ny * 5.2, 9),
      ]);
      expect([Math.cos(l.angle), Math.sin(l.angle)]).toEqual([expect.closeTo(-nx, 9), expect.closeTo(-ny, 9)]);
      expect(l).toMatchObject({ edgeId: 'road', z: l.x * 2 + l.y, height: 5.6 });
    }
  });

  it('歩道の無い側には置かない', () => {
    const none = 'none' as MapEdge['sidewalkLeft'];
    const all = plan();
    expect(plan({ sidewalkLeft: none })).toEqual(all.filter((l) => l.side === 'right'));
    expect(plan({ sidewalkRight: none })).toEqual(all.filter((l) => l.side === 'left'));
  });

  it('地上の道路だけに置く', () => {
    expect(plan({ kind: 'rail' })).toEqual([]);
    expect(plan({ elevationMode: 'viaduct' as MapEdge['elevationMode'] })).toEqual([]);
  });

  it('広場などの配置物は避けず、街灯の配置物だけを避ける', () => {
    const all = plan();
    /**
     * 最初の街灯から 10m 離れた配置物
     * @param kind 種類
     * @param distance 離れ [m]
     * @returns 配置物
     */
    const near = (kind: string, distance: number): MapObjectPlacement[] => [
      { id: 'o', kind: kind as MapObjectPlacement['kind'], x: all[0].x, y: all[0].y - distance, z: 0, rotationRad: 0 },
    ];
    expect(plan({}, near('bench', 1))).toEqual(all);
    expect(plan({}, near('lamp', 9.9))).toEqual(all.slice(1));
    expect(plan({}, near('lamp', 10.1))).toEqual(all);
  });
});

describe('街灯の部品の寸法', () => {
  it('柱から車道側へ腕を伸ばし、先に灯具を付ける', () => {
    for (const { polygon } of streetLightParts(LAMP)) {
      // 対角線の長さが等しく、中点が重なる = 長方形
      const [a, b, c, d] = polygon;
      expect(Math.hypot(a[0] - c[0], a[1] - c[1])).toBeCloseTo(Math.hypot(b[0] - d[0], b[1] - d[1]), 9);
      expect([a[0] + c[0], a[1] + c[1]]).toEqual([expect.closeTo(b[0] + d[0], 9), expect.closeTo(b[1] + d[1], 9)]);
    }
    expect(streetLightParts(LAMP).map((p) => [p.kind, ...localRange(p.polygon), p.z0, p.z1])).toEqual([
      ['pole', -0.09, 0.09, -0.09, 0.09, 0, 5],
      ['arm', 0, 2.15, -0.05, 0.05, 4.9, 5],
      ['luminaire', 1.45, 2.15, -0.15, 0.15, 4.85, 5.02],
    ]);
  });

  it('影は、柱と、腕と灯具をまとめた宙に浮く板が落とす', () => {
    const [pole, head] = streetLightShadowCasters(LAMP);
    expect([localRange(pole.polygon), pole.baseHeight, pole.height]).toEqual([
      [-0.09, 0.09, -0.09, 0.09],
      undefined,
      5,
    ]);
    expect([localRange(head.polygon), head.baseHeight, head.height]).toEqual([[0, 2.15, -0.15, 0.15], 4.85, 5]);
  });
});

describe('街灯の夜の光', () => {
  it('灯具の真下の路面と、灯具より一回り小さい上面を光らせる', () => {
    const [pool, face] = streetLightGlowQuads(LAMP, (x, y) => x + y);
    expect([pool.pool, face.pool]).toEqual([true, false]);
    const groundZ = LAMP.headX + LAMP.headY + 0.07;
    expect(pool.corners.map((c) => c[2])).toEqual([0, 1, 2, 3].map(() => expect.closeTo(groundZ, 9)));
    expect(pool.corners[2][0] - pool.corners[0][0]).toBeCloseTo(5 * 1.75 * 2, 9);
    expect(localRange(face.corners)).toEqual([1.485, 2.115, -0.12, 0.12]);
    expect(face.corners.map((c) => c[2])).toEqual([0, 1, 2, 3].map(() => expect.closeTo(7.03, 9)));
    expect(new Set(face.corners.map(String)).size).toBe(4);
  });

  it('道路ごとに、電球色か白色のどちらかにそろえる', () => {
    /**
     * 道路の街灯の色
     * @param edgeId 道路の ID
     * @returns 路面と灯具の色
     */
    const colors = (edgeId: string): string =>
      JSON.stringify(streetLightGlowQuads({ ...LAMP, edgeId }, () => 0).map((q) => q.rgb));
    const amber = JSON.stringify([
      [0.3, 0.22, 0.14],
      [0.78, 0.72, 0.6],
    ]);
    const white = JSON.stringify([
      [0.25, 0.3, 0.36],
      [0.74, 0.8, 0.88],
    ]);
    const all = Array.from({ length: 400 }, (_, i) => colors(`edge_${i}`));
    expect(new Set(all)).toEqual(new Set([amber, white]));
    const ratio = all.filter((c) => c === white).length / all.length;
    expect(ratio).toBeGreaterThan(0.45);
    expect(ratio).toBeLessThan(0.65);
    expect(colors('edge_7')).toBe(colors('edge_7'));
  });
});
