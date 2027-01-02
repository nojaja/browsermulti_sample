import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../src/domain/index';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import * as ProceduralMeshBuilder from '../../src/map/geometry/ProceduralMeshBuilder';

describe('ビル X-Ray 透過時のプレイヤー高さ断面キャップ', () => {
  it('柱式橋脚と同様の noSeeThrough 断面キャップがプレイヤー高さ付近に生成される', () => {
    const builderFn = (ProceduralMeshBuilder as Record<string, unknown>).buildProceduralBuildingsXrayCapsMesh as
      | ((buildings: ReturnType<typeof buildProceduralEnvironment>['buildings']) => THREE.Mesh | null)
      | undefined;
    expect(typeof builderFn).toBe('function');

    const tileRoles: Record<string, string> = { '2,2': 'office' };
    const project: MapProject = {
      version: '3.0.0',
      spec: {
        name: 'xray-cap',
        description: 'test',
        chunksX: 1,
        chunksY: 1,
        seed: 7,
        hasCircularTrain: false,
        biomes: [{ id: 'downtown', name: 'Downtown' }],
      },
      nodes: [],
      edges: [],
      zoningAreas: [],
      terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
      objects: [],
      tileRoles,
    };
    const env = buildProceduralEnvironment(project);
    expect(env.buildings.length).toBeGreaterThan(0);

    const capMesh = builderFn!(env.buildings);
    expect(capMesh).toBeInstanceOf(THREE.Mesh);
    expect(capMesh!.userData.noSeeThrough).toBe(true);
    const pos = capMesh!.geometry.getAttribute('position');
    expect(pos.count).toBeGreaterThanOrEqual(6);
    // Three.js の Y 軸がワールド高さ (baseZ + 1.85m)
    const capY = pos.getY(0);
    expect(capY).toBeCloseTo(env.buildings[0].baseZ + 1.85, 2);
  });
});
