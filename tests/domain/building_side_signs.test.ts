import { expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../src/domain/index';
import { makeProject } from '../helpers/map/specAlignmentProject';

describe('箱ビルの袖看板', () => {
  it('2. 箱ビルの袖看板は低層階(lower)に配置され、縦に並んで複数生成される', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = 'commercial';
      }
    }
    const project = makeProject({
      nodes: [
        { id: 'n1', x: 0, y: 105, z: 0 },
        { id: 'n2', x: 200, y: 105, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      tileRoles,
    });
    const env = buildProceduralEnvironment(project);
    const withSigns = env.buildings.filter((b) => (b.projectingSigns?.length ?? 0) > 0);
    expect(withSigns.length).toBeGreaterThan(0);

    // 袖看板が低層階 (lower) の高さ範囲に配置され、縦並び複数看板 (同一 x, y で異なる zBottom) が存在すること
    let hasLowerSign = false;
    let hasVerticalStack = false;
    for (const b of withSigns) {
      const lower = b.layers.find((l) => l.role === 'lower');
      const signs = b.projectingSigns!;
      if (lower && signs.some((s) => s.zBottom >= lower.zBottom - 0.1 && s.zBottom <= lower.zBottom + lower.height)) {
        hasLowerSign = true;
      }
      if (signs.length >= 2 && Math.abs(signs[0].x - signs[1].x) < 0.05 && Math.abs(signs[0].y - signs[1].y) < 0.05) {
        hasVerticalStack = true;
      }
    }
    expect(hasLowerSign).toBe(true);
    expect(hasVerticalStack).toBe(true);
  });

  it('11. 斜め道路に面した箱ビルの袖看板は斜め壁面と直角・隙間ゼロで接続される', () => {
    const project = makeProject({
      nodes: [
        { id: 'd1', x: 10, y: 10, z: 0 },
        { id: 'd2', x: 90, y: 90, z: 0 },
      ],
      edges: [
        {
          id: 'e_diag',
          kind: 'road',
          from: 'd1',
          to: 'd2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [
        {
          id: 'z_diag',
          biome: 'downtown',
          density: 0.8,
          seed: 1,
          archetype: 'commercial',
          polygon: [
            [0, 0],
            [100, 0],
            [100, 100],
            [0, 100],
          ],
          priority: 1,
          heightMultiplier: 1.4,
        },
      ],
    });
    const env = buildProceduralEnvironment(project);
    const diagWithSign = env.buildings.find(
      (b) => b.footprintPolygon && b.projectingSigns && b.projectingSigns.length > 0,
    );
    expect(diagWithSign).toBeDefined();
    const sign = diagWithSign!.projectingSigns![0] as { angleRad?: number };
    expect(sign.angleRad).toBeDefined();
    // 45度斜め道路の法線方向（45度または135度系）に向いており、0/90度丸めになっていないこと
    const mod90 = Math.abs((((sign.angleRad ?? 0) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2));
    expect(mod90).toBeGreaterThan(0.2);
    expect(mod90).toBeLessThan(Math.PI / 2 - 0.2);
  });
});
