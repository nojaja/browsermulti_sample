/**
 * 立入禁止の柵の帯の形（縞の座標と面の張り方）と、川・地下鉄の出入口のタイル
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { closestPointOnSegment } from '../../../src/domain/math/scalar';
import { SUBWAY_ENTRANCE_HEIGHT } from '../../../src/domain/placement/subwayEntrances';
import { collectGroundDecks } from '../../../src/domain/road/network/RiverBridges';
import { getCachedRoadLayout } from '../../../src/domain/road/roadLayout';
import { type MapProject, projectPlayableBounds } from '../../../src/domain/schema/mapSchema';
import { getRiverNetwork } from '../../../src/domain/water/riverNetwork';
import { TileType } from '../../../src/map/MapTypes';
import { applyBlockCollisions } from '../../../src/map/runtime/BuildingTileRaster';
import { addWorldBorderWalls } from '../../../src/map/scene/WorldBorder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createBlankCityMap, createTestMapProject } from '../../helpers/world/testMapProject';

describe('立入禁止の柵の帯', () => {
  it('縞の座標を線に沿った距離で進め、隣り合う点の間だけに面を張る', () => {
    const project = createTestMapProject({
      nodes: [gnode('a', 40, 40), gnode('b', 100, 40), gnode('c', 100, 120)],
      edges: [gedge('ab', 'a', 'b', { kind: 'barrier' }), gedge('bc', 'b', 'c', { kind: 'barrier' })],
    });
    const world = new THREE.Group();
    addWorldBorderWalls(world, project, (x) => x / 100);
    const { geometry } = world.getObjectByName('barrierWall') as THREE.Mesh;
    const [position, uv] = [geometry.getAttribute('position'), geometry.getAttribute('uv')];
    const index = Array.from(geometry.index?.array ?? []);
    expect(uv.count).toBe(position.count);
    expect(index.length).toBeGreaterThan(0);
    const scales = new Set<string>();
    let length = 0;
    for (let i = 0; i < index.length; i += 6) {
      const [p, q, r, s, t, u] = index.slice(i, i + 6);
      // 手前の点の下と上・次の点の下と上の 4 点で、2 枚の三角形にする
      expect([q, r, s, t, u]).toEqual([p + 2, p + 1, p + 1, p + 2, p + 3]);
      expect([position.getX(p + 1), position.getZ(p + 1)]).toEqual([position.getX(p), position.getZ(p)]);
      expect(position.getY(p + 1) - position.getY(p)).toBeCloseTo(36, 4);
      const step = Math.hypot(position.getX(q) - position.getX(p), position.getZ(q) - position.getZ(p));
      expect(step).toBeGreaterThan(0);
      expect(step).toBeLessThanOrEqual(10 + 1e-3);
      length += step;
      scales.add((step / (uv.getX(q) - uv.getX(p))).toFixed(1));
    }
    expect(length).toBeCloseTo(140, 3);
    // 縞 1 つ（8m）× テクスチャの繰り返しの数（境界が無いマップでは、広い方の幅 ÷ 8m）
    expect([...scales]).toEqual([(8 * Math.max(4, Math.round(playableWidth(project) / 8))).toFixed(1)]);
    // 線の始点から測り、下端が 0・上端が 1
    expect(uv.getX(0)).toBe(0);
    for (let i = 0; i < uv.count; i++) expect(uv.getY(i)).toBe(i % 2);
  });
});

/**
 * プレイできる範囲の広い方の幅
 * @param project マップ
 * @returns 幅 [m]
 */
function playableWidth(project: MapProject): number {
  const { minX, maxX, minY, maxY } = projectPlayableBounds(project);
  return Math.max(maxX - minX, maxY - minY);
}

describe('川のタイル', () => {
  /** 斜めの川と、斜めに渡る橋・曲がって渡る橋 */
  const project = createTestMapProject({
    nodes: [
      gnode('w', 10, 30),
      gnode('e', 190, 170),
      gnode('n', 100, 10),
      gnode('s', 112, 190),
      gnode('n2', 150, 10),
      gnode('s2', 40, 190),
    ],
    edges: [
      gedge('river', 'w', 'e', { kind: 'river', riverWidthMeters: 40 }),
      gedge('bridge', 'n', 's', { roadProfile: 'R1_2L' }),
      gedge('curved', 'n2', 's2', { roadProfile: 'R1_2L', geometryType: 'spline', controlPoints: [[60, 60]] }),
    ],
  });

  it.each([2, 3])('四隅とも川に入り、橋に掛からないタイルだけを水域にし、道路の印を消す（%im）', (ts) => {
    const cityMap = createBlankCityMap(Math.floor(200 / ts));
    const marks = [cityMap.roadArrows, cityMap.stopLines, cityMap.crosswalks, cityMap.roadMask] as Uint8Array[];
    for (const mark of marks) mark.fill(1);
    applyBlockCollisions(cityMap, project, ts);
    const river = getRiverNetwork(project.nodes, project.edges);
    const layout = getCachedRoadLayout(project.nodes, project.edges);
    const decks = [...collectGroundDecks(project.edges, layout).values()];
    const expected = Array.from(cityMap.tiles, (_, idx) => {
      const [x, y] = [(idx % cityMap.width) * ts, Math.floor(idx / cityMap.width) * ts];
      const corners = [
        [x, y],
        [x + ts, y],
        [x, y + ts],
        [x + ts, y + ts],
      ];
      if (!corners.every(([cx, cy]) => river?.contains(cx, cy))) return false;
      const gaps = decks.flatMap(({ pts, halfWidth }) =>
        pts.slice(1).map((b, i) => closestPointOnSegment(x + ts / 2, y + ts / 2, ...pts[i], ...b).dist - halfWidth),
      );
      return Math.min(...gaps) >= ts * Math.SQRT1_2;
    });
    expect(expected.filter(Boolean).length).toBeGreaterThan(300);
    expect(Array.from(cityMap.tiles, (tile) => tile === TileType.WATER)).toEqual(expected);
    for (const mark of marks) expect(Array.from(mark, (v) => v === 0)).toEqual(expected);
  });
});

describe('地下鉄の出入口のタイル', () => {
  it('外形の端から端までを建物のタイルにし、高さは地形に合わせる', () => {
    const base = createTestMapProject({ chunksX: 1, chunksY: 1, tileRoles: buildParkTileRoles(1, 1) });
    const entrance = { id: 'e1', kind: 'subway_entrance', x: 101, y: 121, z: 0, rotationRad: 0, heightMode: 'terrain' };
    const terrainCells = Array.from({ length: 64 }, () => ({ z: 7, slopeEast: false, slopeSouth: false }));
    const project = { ...base, terrainCells, objects: [entrance] } as unknown as MapProject;
    const cityMap = createBlankCityMap(100);
    applyBlockCollisions(cityMap, project, 2);
    const found = Array.from(cityMap.tiles, (tile, i) => (tile === TileType.BUILDING ? i : -1)).filter((i) => i >= 0);
    // X 97.8〜104.2・Y 119.7〜122.3
    const expected = [59, 60, 61].flatMap((ty) => [48, 49, 50, 51, 52].map((tx) => ty * 100 + tx));
    expect(found).toEqual(expected);
    expect(cityMap.buildingBoxes?.map((b) => b.topZ)).toEqual([expect.closeTo(7 + SUBWAY_ENTRANCE_HEIGHT, 5)]);
  });
});
