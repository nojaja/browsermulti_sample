import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { buildProceduralEnvironment } from '../../src/domain/placement/proceduralStructures';
import * as rooftopPlan from '../../src/domain/placement/rooftopPlan';
import type { MapProject, TerrainCell } from '../../src/domain/schema/mapSchema';
import { buildTerrainSurface } from '../../src/domain/terrain/terrainSurface';
import { buildAviationLights, createBiomeLookup, planChunkRooftops } from '../../src/map/buildings/RooftopLayer';
import { collectNightGlowQuads } from '../../src/map/lighting/NightGlowMesh';
import { appendV3SceneChunks, populateV3SceneGroup } from '../../src/map/V3SceneBuilder';
import { readTestMapProject } from '../helpers/map/testMaps';

/**
 * 走行中にチャンクを追加するときの負荷（同じ計算の繰り返しと、まとめて止まる時間の区切り）
 */
describe('チャンク追加の負荷', () => {
  let project: MapProject;
  beforeAll(() => {
    project = readTestMapProject('shibuya');
  });

  it('同じサブ区画の接地高さは地形セルを読み直さず、求め直した高さと一致する', () => {
    let reads = 0;
    /**
     * 標高を読んだ回数を数えるセルを作る
     * @param cell 元のセル
     * @returns 回数を数えるセル
     */
    const counted = (cell: TerrainCell): TerrainCell =>
      Object.defineProperty({ ...cell }, 'z', {
        /**
         * 読んだ回数を数えて標高を返す
         * @returns 標高
         */
        get: () => {
          reads++;
          return cell.z;
        },
      });
    const { chunksX } = project.spec;
    const surface = buildTerrainSurface({ cells: project.terrainCells.map(counted), chunksX });
    const at = [130.2, 140.7] as const;
    surface.meshHeightAt(...at);
    reads = 0;
    for (let i = 0; i < 1000; i++) surface.meshHeightAt(at[0] + i * 1e-4, at[1]);
    expect(reads).toBe(0);

    // 置き場所が重なる区画を行き来しても、1 点ごとに新しく作った地形と同じ高さになる
    const points = Array.from({ length: 60 }, (_, i) => [(i * 97.3) % (chunksX * 200), (i * 211.9) % 400] as const);
    const fresh = points.map((p) =>
      buildTerrainSurface({ cells: project.terrainCells, chunksX }).meshHeightAt(p[0], p[1]),
    );
    for (let round = 0; round < 2; round++) {
      expect(points.map((p) => surface.meshHeightAt(p[0], p[1]))).toEqual(fresh);
    }
  });

  it('屋上の配置は、屋根・航空障害灯・広告塔の光で 1 棟につき 1 回だけ求める', () => {
    const spy = vi.spyOn(rooftopPlan, 'planRooftop');
    const { buildings } = buildProceduralEnvironment(project, { chunkKeysFilter: new Set(['0,0']) });
    const biomeAt = createBiomeLookup(project);
    const { plans } = planChunkRooftops(buildings, biomeAt, 20000);
    buildAviationLights(buildings, biomeAt);
    collectNightGlowQuads(project, buildings, () => 0, biomeAt);
    expect(buildings.length).toBeGreaterThan(10);
    expect(spy).toHaveBeenCalledTimes(buildings.length);
    // バイオームが変われば求め直す
    expect(planChunkRooftops(buildings, () => 'other', 20000).plans).toHaveLength(plans.length);
    expect(spy).toHaveBeenCalledTimes(buildings.length * 2);
    spy.mockRestore();
  });

  it('環境メッシュは作りかけを見せず、作る途中で何度も制御を返す', async () => {
    const world = new THREE.Group();
    await populateV3SceneGroup(world, project, { chunkKeysFilter: new Set(['0,0']), enableStreamCache: true });
    const seen: number[] = [];
    /** 制御が返るたびに、追加中のチャンクにある環境メッシュの数を記録する */
    const watch = (): void => {
      const entries = world.userData.v3ChunkEntries as Array<{ cx: number; cy: number; group: THREE.Group }>;
      const group = world.children.find(
        (c): c is THREE.Group =>
          c instanceof THREE.Group && !entries.some((e) => e.group === c) && c.children.length > 0,
      );
      seen.push(group?.children.length ?? 0);
    };
    const timer = setInterval(watch, 0);
    const started = performance.now();
    const [added] = await appendV3SceneChunks(world, project, new Set(['1,0']));
    clearInterval(timer);
    console.log(`チャンク追加 ${(performance.now() - started).toFixed(1)}ms 制御を返した回数 ${seen.length}`);
    expect(added.group.children.length).toBeGreaterThan(5);
    expect(seen.length).toBeGreaterThan(3);
    expect(new Set(seen).size).toBeLessThanOrEqual(3);
  });
});
