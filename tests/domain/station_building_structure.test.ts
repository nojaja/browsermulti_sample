import { expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../src/domain/index';
import { makeProject } from '../helpers/map/specAlignmentProject';

describe('駅ビルの構造', () => {
  it('3. 駅ビル(station)は線路部分が四角いトンネル構造で、外側がビルの壁(wall_side等)になっている', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = 'station';
      }
    }
    const project = makeProject({
      nodes: [
        { id: 'r1', x: 0, y: 105, z: 0 },
        { id: 'r2', x: 200, y: 105, z: 0 },
      ],
      edges: [
        {
          id: 'rail1',
          kind: 'rail',
          from: 'r1',
          to: 'r2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      tileRoles,
    });
    const env = buildProceduralEnvironment(project);
    const station = env.buildings.find((b) => b.kind === 'station_complex');
    expect(station).toBeDefined();
    expect(station!.collisionParts.length).toBeGreaterThan(0);
    // トンネル外壁としてビル壁モジュール(mid_office / mid_commercial)の側壁パーツが含まれること
    const sideWalls = station!.layers.filter((l) => l.moduleId === 'mid_office' || l.moduleId === 'mid_commercial');
    expect(sideWalls.length).toBeGreaterThanOrEqual(2);
  });

  it('12. 駅(station_complex)のトンネル開口幅と中心位置は通過線路(roadProfile)の道床幅・中心線と一致する', () => {
    const project = makeProject({
      nodes: [
        { id: 'r1', x: 0, y: 52, z: 0 },
        { id: 'r2', x: 100, y: 52, z: 0 },
      ],
      edges: [
        {
          id: 'e_rail4',
          kind: 'rail',
          from: 'r1',
          to: 'r2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [
        {
          id: 'z_st',
          biome: 'downtown',
          density: 0.8,
          seed: 2,
          archetype: 'station',
          polygon: [
            [20, 30],
            [80, 30],
            [80, 70],
            [20, 70],
          ],
          priority: 2,
          heightMultiplier: 1.0,
        },
      ],
    });
    const env = buildProceduralEnvironment(project);
    const station = env.buildings.find((b) => b.kind === 'station_complex' && b.layers.some((l) => l.customBox));
    expect(station).toBeDefined();
    const walls = station!.layers.filter((l) => l.customBox);
    expect(walls).toHaveLength(2);
    const boxA = walls[0].customBox!;
    const boxB = walls[1].customBox!;
    const innerGap = Math.abs(boxA.y - boxB.y) - (boxA.d + boxB.d) * 0.5;
    const tunnelCenterY = (boxA.y + boxB.y) * 0.5;
    // R2_4L は 4線 (道床半幅 6.8m + 高架壁高欄・余裕 1.2m = 8.0m 半幅 -> 全幅 16.0m) かつ中心 y=52 と一致
    expect(innerGap).toBeCloseTo(16.0, 1);
    expect(tunnelCenterY).toBeCloseTo(52, 1);
  });

  it('15. 駅ビル(station)は隣接タイルがすべて1つの統合された建物(station_complex)として生成される', () => {
    const project = makeProject({
      nodes: [
        { id: 'r1', x: 0, y: 25, z: 0 },
        { id: 'r2', x: 100, y: 25, z: 0 },
      ],
      edges: [
        {
          id: 'e_rail',
          kind: 'rail',
          from: 'r1',
          to: 'r2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [
        {
          id: 'z_st_merge',
          biome: 'downtown',
          density: 0.8,
          seed: 3,
          archetype: 'station',
          polygon: [
            [10, 10],
            [50, 10],
            [50, 40],
            [10, 40],
          ],
          priority: 2,
          heightMultiplier: 1.0,
        },
      ],
    });
    const env = buildProceduralEnvironment(project);
    const stations = env.buildings.filter((b) => b.kind === 'station_complex');
    expect(stations).toHaveLength(1);
    expect(stations[0].w).toBeGreaterThanOrEqual(25);
    expect(stations[0].d).toBeGreaterThanOrEqual(15);
  });

  it('19. 駅ビルは箱ビルと同じ基礎部(base)と1階部分(ground)を共有し、その上に高架トンネルと駅ビルが生成される', () => {
    const project = makeProject({
      nodes: [
        { id: 'r1', x: 0, y: 25, z: 0 },
        { id: 'r2', x: 100, y: 25, z: 0 },
      ],
      edges: [
        {
          id: 'e_rail_g',
          kind: 'rail',
          from: 'r1',
          to: 'r2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [
        {
          id: 'z_st_ground',
          biome: 'downtown',
          density: 0.8,
          seed: 5,
          archetype: 'station',
          polygon: [
            [10, 10],
            [50, 10],
            [50, 40],
            [10, 40],
          ],
          priority: 2,
          heightMultiplier: 1.0,
        },
      ],
    });
    const env = buildProceduralEnvironment(project);
    const station = env.buildings.find((b) => b.kind === 'station_complex');
    expect(station).toBeDefined();
    const baseLayer = station!.layers.find((l) => l.role === 'base');
    const groundLayer = station!.layers.find((l) => l.role === 'ground');
    expect(baseLayer).toBeDefined();
    expect(groundLayer).toBeDefined();
    expect(groundLayer!.moduleId).toBe('ground_shop');
    expect(groundLayer!.height).toBeCloseTo(4.0, 1);

    // 2線(R1_2L)のトンネル開口幅は (3.6 + 1.2) * 2 = 9.6m で余裕を持って接続されること
    const walls = station!.layers.filter((l) => l.customBox);
    expect(walls).toHaveLength(2);
    const innerGap =
      Math.abs(walls[0].customBox!.y - walls[1].customBox!.y) - (walls[0].customBox!.d + walls[1].customBox!.d) * 0.5;
    expect(innerGap).toBeCloseTo(9.6, 1);
  });
});
