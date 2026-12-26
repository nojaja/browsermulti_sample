/**
 * 回した建物の屋上と、鉄塔の描画・当たり判定・影（roppongi_plateau_map §6.2）
 */
import { describe, expect, it } from 'vitest';
import { pointInPolygon } from '../src/domain/math/scalar';
import { latticeTowerLegs, latticeTowerMembers, latticeTowerShadowCasters } from '../src/domain/placement/latticeTower';
import { buildProceduralEnvironment } from '../src/domain/placement/proceduralStructures';
import { roofTopRings } from '../src/domain/placement/roofRings';
import { aviationLightPositions, buildRooftopTriangles } from '../src/domain/placement/rooftopMesh';
import { planRooftop } from '../src/domain/placement/rooftopPlan';
import type { MapProject, ZoningArea } from '../src/domain/schema/mapSchema';
import { buildLatticeTowerMesh } from '../src/map/LatticeTowerMesh';
import { TileType } from '../src/map/MapTypes';
import { applyBlockCollisions } from '../src/map/runtime/BuildingTileRaster';
import { createBlankCityMap, createTestMapProject } from './helpers/testMapProject';

/**
 * 密度 1 の区画が 1 つあるマップ
 * @param patch 区画の項目
 * @returns マップ
 */
function landmarkProject(patch: Partial<ZoningArea>): MapProject {
  const area: ZoningArea = {
    id: 'landmark',
    priority: 20,
    biome: 'test_biome',
    archetype: 'office',
    heightMultiplier: 1,
    density: 0.5,
    seed: 1,
    polygon: [
      [40, 40],
      [120, 40],
      [120, 120],
      [40, 120],
    ],
    mergeDensity: 1,
    ...patch,
  };
  const base = createTestMapProject({ chunksX: 1, chunksY: 1 });
  return { ...base, zoningAreas: [area] };
}

/**
 * 三角形の頂点を平面の点にする
 * @param positions 座標 [x, 高さ, y] の列
 * @returns 平面の点
 */
function planePoints(positions: readonly number[]): Array<[number, number]> {
  return Array.from({ length: positions.length / 3 }, (_, i) => [positions[i * 3], positions[i * 3 + 2]]);
}

describe('回した建物の屋上', () => {
  const project = landmarkProject({ rotationDeg: 30, heightMeters: 60, buildingDesign: 'mega_tower' });
  const [building] = buildProceduralEnvironment(project).buildings.filter((b) => b.rotationRad !== undefined);
  const plan = planRooftop(building);
  const [roof] = roofTopRings(building);
  // 縁の上の点を外と数えないよう、わずかに広げて比べる
  const wide = roof.map(([x, y]): [number, number] => [
    building.x + (x - building.x) * 1.001,
    building.y + (y - building.y) * 1.001,
  ]);

  it('設備・縁・影は、すべて回した屋上の中に収まる', () => {
    if (!plan) throw new Error('屋上の配置がない');
    const built = buildRooftopTriangles([plan], 12_000, { renderDetails: true });
    expect(built.keptKinds.size).toBeGreaterThan(2);
    const outside = planePoints(built.positions).filter(([x, y]) => !pointInPolygon(x, y, wide));
    expect(outside).toEqual([]);
    const centers = built.shadows.map((s) => [s.clip.cx, s.clip.cy]);
    expect(centers.every(([x, y]) => pointInPolygon(x, y, wide))).toBe(true);
  });

  it('設備の向きは建物の向きにそろい、模様の座標にも同じ向きを渡す', () => {
    if (!plan) throw new Error('屋上の配置がない');
    const built = buildRooftopTriangles([plan], 12_000, { renderDetails: true });
    expect(new Set(built.details?.map((d) => d.angle))).toEqual(new Set([(30 * Math.PI) / 180]));
  });

  it('ヘリポートの四隅の灯も屋上の中に収まる', () => {
    expect(plan?.items.some((it) => it.kind === 'helipad')).toBe(true);
    const lights = aviationLightPositions(building, plan);
    expect(lights.length).toBe(8);
    expect(lights.every(([x, , y]) => pointInPolygon(x, y, wide))).toBe(true);
  });
});

describe('鉄塔', () => {
  const project = landmarkProject({ rotationDeg: 0, buildingDesign: 'lattice_tower' });
  const env = buildProceduralEnvironment(project);
  const [tower] = env.latticeTowers ?? [];

  it('敷地いっぱいに 1 基だけ立ち、建物は建たない', () => {
    expect(env.latticeTowers).toHaveLength(1);
    expect(tower.height).toBe(120);
    expect(tower.size).toBeGreaterThan(75);
    expect(env.buildings.filter((b) => b.x > 40 && b.x < 120 && b.y > 40 && b.y < 120)).toHaveLength(0);
  });

  it('脚の間は、車の高さに鋼材がない', () => {
    const { parts, topZ } = latticeTowerLegs(tower);
    expect(parts).toHaveLength(4);
    expect(topZ - tower.baseZ).toBeGreaterThan(8);
    const low = latticeTowerMembers(tower).filter((m) => Math.min(m.from[1], m.to[1]) < tower.baseZ + 8);
    expect(low).toHaveLength(4);
  });

  it('脚だけが当たり判定を持ち、中央のタイルは通れる', () => {
    const size = 50;
    const cityMap = createBlankCityMap(size);
    applyBlockCollisions(cityMap, project, 4);
    /**
     * 点のタイル種別
     * @param x X
     * @param y Y
     * @returns 種別
     */
    const tileAt = (x: number, y: number): number => cityMap.tiles[Math.floor(y / 4) * size + Math.floor(x / 4)];
    expect(tileAt(tower.x, tower.y)).not.toBe(TileType.BUILDING);
    const [leg] = latticeTowerLegs(tower).parts;
    expect(tileAt(leg.x, leg.y)).toBe(TileType.BUILDING);
    expect(
      cityMap.buildingBoxes?.filter((b) => b.minX <= leg.x && b.maxX >= leg.x && b.minY <= leg.y && b.maxY >= leg.y),
    ).toHaveLength(1);
  });

  it('影は塔の高さまで途切れずに続く', () => {
    const casters = latticeTowerShadowCasters(tower);
    /**
     * その高さに影を落とす物体があるか
     * @param z 高さ [m]
     * @returns あれば true
     */
    const covered = (z: number): boolean => casters.some((c) => (c.baseHeight ?? 0) <= z && c.height >= z);
    expect([15, 40, 70, 100, 118].every(covered)).toBe(true);
  });

  it('メッシュは塔の数だけまとめ、無ければ作らない', () => {
    expect(buildLatticeTowerMesh([])).toBeNull();
    const mesh = buildLatticeTowerMesh([tower]);
    mesh?.geometry.computeBoundingBox();
    expect(mesh?.geometry.boundingBox?.max.y).toBeCloseTo(tower.baseZ + 120, 0);
  });
});
