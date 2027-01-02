import { describe, expect, it } from 'vitest';
import { buildProjectTerrainSurface } from '../../src/domain/index';
import {
  buildProceduralEnvironment,
  collectRetainingWalls,
  type ProceduralEnvironmentResult,
} from '../../src/domain/placement/proceduralStructures';
import { buildRoadNetworkGeometry } from '../../src/domain/road/roadNetwork';
import type { MapProject } from '../../src/domain/schema/mapSchema';

/**
 * テスト用のベースプロジェクトを生成する
 * @param overrides 上書きプロパティ
 * @returns マッププロジェクト
 */
function makeBaseProject(overrides: Partial<MapProject> = {}): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'test-proc',
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 12345,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [
      { id: 'n1', x: 0, y: 100, z: 0 },
      { id: 'n2', x: 200, y: 100, z: 0 },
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
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [],
    terrainCells: [],
    objects: [],
    ...overrides,
  };
}

describe('プロシージャル構造物・環境生成 (proceduralStructures)', () => {
  it('箱ビルが基礎・1F・低層・中層・屋上の層構造と屋根形状を持って生成される', () => {
    const project = makeBaseProject({
      zoningAreas: [
        {
          id: 'z_office',
          priority: 1,
          biome: 'downtown',
          archetype: 'office',
          heightMultiplier: 1.5,
          density: 1.0,
          seed: 77,
          polygon: [
            [0, 0],
            [200, 0],
            [200, 200],
            [0, 200],
          ],
        },
      ],
    });

    const res: ProceduralEnvironmentResult = buildProceduralEnvironment(project);
    const offices = res.buildings.filter((b) => b.kind === 'office_building');
    expect(offices.length).toBeGreaterThan(0);

    const sample = offices[0];
    const roles = sample.layers.map((l) => l.role);
    expect(roles).toContain('base');
    expect(roles).toContain('ground');
    expect(roles).toContain('mid');
    expect(['flat_parapet', 'stepped_crown']).toContain(sample.roofShape);
    const midLayer = sample.layers.find((l) => l.role === 'mid');
    expect(midLayer?.repeatY).toBeGreaterThanOrEqual(2);
  });

  it('ゾーニング・街区役割によって戸建て住宅や公園（草パッチ）の出現割合が変化する', () => {
    const residentialProject = makeBaseProject({
      zoningAreas: [
        {
          id: 'z_res',
          priority: 1,
          biome: 'suburb',
          archetype: 'residential',
          heightMultiplier: 1.0,
          density: 1.0,
          seed: 99,
          polygon: [
            [0, 0],
            [200, 0],
            [200, 200],
            [0, 200],
          ],
        },
      ],
    });

    const res = buildProceduralEnvironment(residentialProject);
    const houses = res.buildings.filter((b) => b.kind === 'detached_house');
    expect(houses.length).toBeGreaterThan(0);
    // 戸建ては 10m ブロックより小さいフットプリント（庭余白あり）
    expect(houses[0].w).toBeLessThan(8.5);
    expect(houses[0].d).toBeLessThan(8.5);
    expect(['gable', 'hip', 'shed']).toContain(houses[0].roofShape);
    // 緑地や庭に草パッチが生成される
    expect(res.grassClumps.length).toBeGreaterThan(0);
  });

  it('公園 (park) 役割のタイルには建物が建たず、緑地パッドと草パッチが生成される', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = 'park';
      }
    }
    const parkProject = makeBaseProject({ tileRoles });
    const res = buildProceduralEnvironment(parkProject);
    expect(res.buildings).toHaveLength(0);
    expect(res.parkPads.length).toBeGreaterThan(0);
    expect(res.grassClumps.length).toBeGreaterThan(0);
    // 緑地タイルに隙間がないこと (10m x 10m)
    expect(res.parkPads[0].w).toBe(10);
    expect(res.parkPads[0].d).toBe(10);

    // 隣接する緑地タイルの色差が急激に変わらないこと
    const p0 = res.parkPads.find((p) => p.x === 5 && p.y === 5)!;
    const p1 = res.parkPads.find((p) => p.x === 15 && p.y === 5)!;
    expect(p0).toBeDefined();
    expect(p1).toBeDefined();
    const dr = Math.abs(((p0.colorHex >> 16) & 0xff) - ((p1.colorHex >> 16) & 0xff));
    const dg = Math.abs(((p0.colorHex >> 8) & 0xff) - ((p1.colorHex >> 8) & 0xff));
    const db = Math.abs((p0.colorHex & 0xff) - (p1.colorHex & 0xff));
    expect(Math.max(dr, dg, db)).toBeLessThanOrEqual(24);
  });

  it('同種別の別ゾーニング領域 (X=100 境界) をまたいで箱ビルが結合・はみ出さない', () => {
    const project = makeBaseProject({
      nodes: [],
      edges: [],
      zoningAreas: [
        {
          id: 'zone_left',
          priority: 1,
          biome: 'downtown',
          archetype: 'office',
          heightMultiplier: 1.0,
          density: 1.0,
          seed: 1,
          polygon: [
            [0, 0],
            [100, 0],
            [100, 200],
            [0, 200],
          ],
        },
        {
          id: 'zone_right',
          priority: 1,
          biome: 'downtown',
          archetype: 'office',
          heightMultiplier: 1.0,
          density: 1.0,
          seed: 2,
          polygon: [
            [100, 0],
            [200, 0],
            [200, 200],
            [100, 200],
          ],
        },
      ],
    });
    const res = buildProceduralEnvironment(project);
    expect(res.buildings.length).toBeGreaterThan(0);
    for (const b of res.buildings) {
      const crossesBoundary = b.x - b.w * 0.5 < 100 && b.x + b.w * 0.5 > 100;
      expect(crossesBoundary).toBe(false);
    }
  });

  it('広場 (plaza) タイルと水域 (water) タイルが生成され、建物の隙間にも広場パッドが敷かれる', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        if (bx < 5) tileRoles[`${bx},${by}`] = 'plaza';
        else if (bx < 10) tileRoles[`${bx},${by}`] = 'water';
        else tileRoles[`${bx},${by}`] = 'residential';
      }
    }
    const project = makeBaseProject({ nodes: [], edges: [], tileRoles });
    const res = buildProceduralEnvironment(project);
    expect(res.plazaPads.length).toBeGreaterThan(0);
    expect(res.waterPads.length).toBeGreaterThan(0);
    expect(res.waterPads[0].w).toBe(10);
    expect(res.waterPads[0].d).toBe(10);
    // 建物が建っているブロックの下にも隙間埋め用の広場パッドが生成されていること
    expect(res.buildings.length).toBeGreaterThan(0);
    const b0 = res.buildings[0];
    const hasUnderlayPlaza = res.plazaPads.some((p) => Math.abs(p.x - b0.x) <= 5 && Math.abs(p.y - b0.y) <= 5);
    expect(hasUnderlayPlaza).toBe(true);
  });

  it('非スロープの急段差境界に擁壁 (retainingWalls) が生成される', () => {
    const cells = Array.from({ length: 64 }, (_, idx) => {
      const gx = idx % 8;
      return {
        z: gx >= 4 ? 6 : 0,
        slopeEast: false,
        slopeSouth: false,
      };
    });
    const cliffProject = makeBaseProject({
      nodes: [],
      edges: [],
      terrainCells: cells,
    });
    const surface = buildProjectTerrainSurface(cliffProject);
    const walls = collectRetainingWalls(cliffProject, surface);
    expect(walls.length).toBeGreaterThan(0);
    expect(walls[0].zTop).toBeGreaterThan(walls[0].zBottom);
    // 崖・擁壁に垂直ではない斜度 (batterX / batterY) が付いていること
    expect(Math.hypot(walls[0].batterX, walls[0].batterY)).toBeGreaterThan(0);
  });

  it('緑地の草が長さバリエーション付きで歩道に発生せず、急斜面は緑地になる', () => {
    // 周りも公園のブロック 1 つで草密度 (18〜30個。collision_dent_shadow_and_vehicle_tuning_spec §4) と scale バリエーションを確認
    const singleParkRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        singleParkRoles[`${bx},${by}`] = bx <= 1 && by <= 1 ? 'park' : 'plaza';
      }
    }
    const parkOnly = makeBaseProject({ nodes: [], edges: [], tileRoles: singleParkRoles });
    const parkRes = buildProceduralEnvironment(parkOnly);
    const inBlock = parkRes.grassClumps.filter((g) => g.x < 10 && g.y < 10);
    expect(inBlock.length).toBeGreaterThanOrEqual(18);
    expect(inBlock.length).toBeLessThanOrEqual(30);
    const scales = parkRes.grassClumps.map((g) => g.scale);
    expect(Math.min(...scales)).toBeGreaterThanOrEqual(0.8);
    expect(Math.max(...scales)).toBeLessThanOrEqual(1.6);
    const scaleYs = parkRes.grassClumps.map((g) => g.scaleY);
    expect(Math.min(...scaleYs)).toBeLessThan(0.9);
    expect(Math.max(...scaleYs)).toBeGreaterThan(1.6);

    // 道路・歩道上 (y=100 付近) に草が発生しないこと
    const roadProj = makeBaseProject();
    const roadRes = buildProceduralEnvironment(roadProj);
    const grassOnSidewalk = roadRes.grassClumps.filter((g) => Math.abs(g.y - 100) < 9.5);
    expect(grassOnSidewalk).toHaveLength(0);
    const hasRoadUnderlayPlaza = roadRes.plazaPads.some((p) => Math.abs(p.y - 105) <= 6);
    expect(hasRoadUnderlayPlaza).toBe(true);

    // スロープが有効で急勾配な箇所は建物ではなく緑地になること
    const steepCells = Array.from({ length: 64 }, (_, idx) => ({
      z: (idx % 8) * 12,
      slopeEast: true,
      slopeSouth: true,
    }));
    const steepProj = makeBaseProject({
      nodes: [],
      edges: [],
      terrainCells: steepCells,
    });
    const steepRes = buildProceduralEnvironment(steepProj);
    expect(steepRes.buildings.every((b) => b.x >= 175)).toBe(true);
    expect(steepRes.parkPads.length).toBeGreaterThan(200);
  });

  it('Dual-Grid により水域は緑地とも広場とも角まで連続接続する', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        if (bx === 5 && by === 5) tileRoles[`${bx},${by}`] = 'water';
        else if (bx === 4 && by === 5) tileRoles[`${bx},${by}`] = 'park';
        else tileRoles[`${bx},${by}`] = 'plaza';
      }
    }
    const proj = makeBaseProject({ nodes: [], edges: [], tileRoles });
    const res = buildProceduralEnvironment(proj);
    // Dual-Grid の 4隅セル (4箇所の角) に水域境界セルが生成されること
    expect(res.dualWaterCells).toHaveLength(4);
    expect(res.dualWaterCells.some((c) => c.mode === 'park_curve')).toBe(true);
    expect(res.dualWaterCells.some((c) => c.mode === 'plaza_wall')).toBe(true);
  });

  it('箱ビルに R面/三角/テトリスミノ形状が、住宅にアパート/マンションが出現する', () => {
    const officeProj = makeBaseProject({
      nodes: [],
      edges: [],
      zoningAreas: [
        {
          id: 'z_cbd',
          priority: 1,
          biome: 'downtown',
          archetype: 'office',
          heightMultiplier: 1.2,
          density: 1.0,
          seed: 777,
          polygon: [
            [0, 0],
            [200, 0],
            [200, 200],
            [0, 200],
          ],
        },
      ],
    });
    const officeRes = buildProceduralEnvironment(officeProj);
    const shapes = new Set(officeRes.buildings.map((b) => b.footprintShape));
    expect(shapes.size).toBeGreaterThan(1);

    const resProj = makeBaseProject({
      nodes: [],
      edges: [],
      zoningAreas: [
        {
          id: 'z_res',
          priority: 1,
          biome: 'suburb',
          archetype: 'residential',
          heightMultiplier: 1.0,
          density: 1.0,
          seed: 888,
          polygon: [
            [0, 0],
            [200, 0],
            [200, 200],
            [0, 200],
          ],
        },
      ],
    });
    const resEnv = buildProceduralEnvironment(resProj);
    const kinds = new Set(resEnv.buildings.map((b) => b.kind));
    expect(kinds.has('detached_house')).toBe(true);
    expect(kinds.has('apartment_building') || kinds.has('mansion_building')).toBe(true);
  });

  it('水域パッドと Dual-Grid 水面は地形上面より上に配置され、地形に隠れない', () => {
    const tileRoles: Record<string, string> = { '5,5': 'water', '4,5': 'park', '6,5': 'plaza' };
    const proj = makeBaseProject({ nodes: [], edges: [], tileRoles });
    const res = buildProceduralEnvironment(proj);
    expect(res.waterPads.length).toBeGreaterThan(0);
    expect(res.waterPads.every((p) => p.z > 0)).toBe(true);
    expect(res.dualWaterCells.every((c) => c.zWater > 0)).toBe(true);
  });

  it('スロープ上のタイルは細分割 (2.5m) され、地形の折れ目に沿って生成される', () => {
    const slopeCells = Array.from({ length: 64 }, (_, idx) => ({
      z: (idx % 8) * 3,
      slopeEast: true,
      slopeSouth: true,
    }));
    const tileRoles: Record<string, string> = { '2,2': 'park', '3,2': 'plaza' };
    const proj = makeBaseProject({ nodes: [], edges: [], terrainCells: slopeCells, tileRoles });
    const res = buildProceduralEnvironment(proj);
    const edges = res.groundEdgePads!;
    const subPark = [...res.parkPads, ...edges].filter((p) => p.x >= 20 && p.x <= 30 && p.y >= 20 && p.y <= 30);
    const subPlaza = [...res.plazaPads, ...edges].filter((p) => p.x >= 30 && p.x <= 40 && p.y >= 20 && p.y <= 30);
    expect(subPark.length).toBeGreaterThanOrEqual(16);
    expect(subPlaza.length).toBeGreaterThanOrEqual(16);
  });

  it('三角平面ビルは廃止され、斜め道路に面したビルは道路角度に沿う台形・多角形になり、オフィスは高確率で複合ビルになる', () => {
    const noInterProj = makeBaseProject({ nodes: [], edges: [] });
    const noInterRes = buildProceduralEnvironment(noInterProj);
    expect(noInterRes.buildings.some((b) => (b.footprintShape as string) === 'triangular')).toBe(false);
    expect(noInterRes.buildings.some((b) => Boolean(b.footprintPolygon))).toBe(false);

    // オフィス区画の複合タイル比率 (70% 以上が複合タイル、1x1 のみのビルより多い)
    const officeProj = makeBaseProject({
      nodes: [],
      edges: [],
      zoningAreas: [
        {
          id: 'z_off',
          priority: 1,
          biome: 'downtown',
          archetype: 'office',
          heightMultiplier: 1.5,
          density: 1.0,
          seed: 555,
          polygon: [
            [0, 0],
            [200, 0],
            [200, 200],
            [0, 200],
          ],
        },
      ],
    });
    const officeRes = buildProceduralEnvironment(officeProj);
    const mergedCount = officeRes.buildings.filter((b) => b.w > 10 || b.d > 10).length;
    expect(mergedCount / officeRes.buildings.length).toBeGreaterThan(0.7);

    // Y字路交差点がある場合は複合タイルに三角平面ビルが生成され得る
    const yProj = makeBaseProject({
      nodes: [
        { id: 'c', x: 100, y: 100, z: 0 },
        { id: 'n1', x: 100, y: 20, z: 0 },
        { id: 'n2', x: 20, y: 160, z: 0 },
        { id: 'n3', x: 180, y: 160, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'c',
          to: 'n1',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e2',
          kind: 'road',
          from: 'c',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e3',
          kind: 'road',
          from: 'c',
          to: 'n3',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const yRes = buildProceduralEnvironment(yProj);
    expect(yRes.buildings.some((b) => (b.footprintShape as string) === 'triangular')).toBe(false);
    const alignedBuildings = yRes.buildings.filter(
      (b) => Array.isArray(b.footprintPolygon) && b.footprintPolygon.length >= 4,
    );
    expect(alignedBuildings.length).toBeGreaterThan(0);
  });

  it('歩道と広場・公園タイルは同じ高さ(+0.12m)で揃い、スロープ上でもズレず、車道上へタイルが覆いかぶさらない', () => {
    const roadProj = makeBaseProject();
    const roadRes = buildProceduralEnvironment(roadProj);
    const roadMesh = buildRoadNetworkGeometry(roadProj.nodes, roadProj.edges);
    const sidewalkZ = roadMesh.layer1SidewalkVertices[1];
    expect(sidewalkZ).toBeCloseTo(0.12, 5);
    expect(roadRes.plazaPads.every((p) => Math.abs(p.z - sidewalkZ) < 1e-5)).toBe(true);
    expect(roadRes.parkPads.every((p) => Math.abs(p.z - sidewalkZ) < 1e-5)).toBe(true);

    // R2_4L (半幅 6.5m) の車道領域内に広場タイルが覆いかぶさらないこと
    const overlappingCarriageway = roadRes.plazaPads.filter(
      (p) => p.x >= 20 && p.x <= 180 && Math.abs(p.y - 100) + p.d * 0.5 < 6.5,
    );
    expect(overlappingCarriageway).toHaveLength(0);

    // スロープ上でも公園・広場タイルのオフセットが +0.12m のままで余分に浮かないこと
    const slopeCells = Array.from({ length: 64 }, (_, idx) => ({
      z: (idx % 8) * 3,
      slopeEast: true,
      slopeSouth: true,
    }));
    const slopeProj = makeBaseProject({
      terrainCells: slopeCells,
      tileRoles: { '2,2': 'park', '3,2': 'plaza' },
    });
    const slopeSurface = buildProjectTerrainSurface(slopeProj);
    const slopeRes = buildProceduralEnvironment(slopeProj);
    for (const p of [...slopeRes.parkPads, ...slopeRes.plazaPads]) {
      expect(p.z - slopeSurface.meshHeightAt(p.x, p.y)).toBeCloseTo(0.12, 3);
    }
  });

  it('複数タイル統合ビル（凹型ポリゴン）の凹んだ壁面でも袖看板が壁面と接続し外向きに設置される', () => {
    const tileRoles: Record<string, string> = {};
    for (let bx = 0; bx < 12; bx++) {
      for (let by = 0; by < 12; by++) {
        tileRoles[`${bx},${by}`] = 'building';
      }
    }
    const proj = makeBaseProject({
      tileRoles,
      nodes: [
        { id: 'n1', x: 40, y: 100, z: 0 },
        { id: 'n2', x: 160, y: 100, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          fromNodeId: 'n1',
          toNodeId: 'n2',
          kind: 'road',
          profile: 'R2_2L',
          geometry: 'line',
          controlPoints: [],
          z: 0,
        } as never,
      ],
      zoningAreas: [
        {
          id: 'z_l',
          priority: 1,
          biome: 'downtown',
          archetype: 'office',
          heightMultiplier: 1.5,
          density: 1.0,
          seed: 42,
          polygon: [
            [0, 0],
            [200, 0],
            [200, 200],
            [0, 200],
          ],
        },
      ],
    });
    const res = buildProceduralEnvironment(proj);
    // テスト環境で道路沿いビルが袖看板を持つか確認し、存在する全袖看板が壁面と接続していることを検証
    const buildingsWithSigns = res.buildings.filter((b) => b.projectingSigns && b.projectingSigns.length > 0);
    expect(res.buildings.length).toBeGreaterThan(0);

    for (const b of buildingsWithSigns) {
      assertSignsConnectedToBuilding(b);
    }
  });

  it('日本都市準拠の低彩度カラーパレットと商業全面ガラス・オフィス庇モジュールが使われる', () => {
    const project = makeBaseProject({
      spec: {
        name: 'test-jp-colors',
        description: 'test',
        chunksX: 2,
        chunksY: 1,
        seed: 2026,
        hasCircularTrain: false,
        biomes: [{ id: 'downtown', name: 'Downtown' }],
      },
      zoningAreas: [
        {
          id: 'z_office',
          priority: 1,
          biome: 'downtown',
          archetype: 'office',
          heightMultiplier: 1.5,
          density: 1.0,
          seed: 11,
          polygon: [
            [0, 0],
            [140, 0],
            [140, 200],
            [0, 200],
          ],
        },
        {
          id: 'z_comm',
          priority: 1,
          biome: 'downtown',
          archetype: 'commercial',
          heightMultiplier: 1.2,
          density: 1.0,
          seed: 22,
          polygon: [
            [140, 0],
            [280, 0],
            [280, 200],
            [140, 200],
          ],
        },
        {
          id: 'z_res',
          priority: 1,
          biome: 'suburb',
          archetype: 'residential',
          heightMultiplier: 1.1,
          density: 1.0,
          seed: 33,
          polygon: [
            [280, 0],
            [400, 0],
            [400, 200],
            [280, 200],
          ],
        },
      ],
    });

    const res = buildProceduralEnvironment(project);
    const targetKinds = new Set(['office_building', 'commercial_building', 'mansion_building', 'apartment_building']);
    const targets = res.buildings.filter((b) => targetKinds.has(b.kind));
    expect(targets.length).toBeGreaterThan(10);

    for (const b of targets) {
      expect(hexSaturation(b.colorHex)).toBeLessThanOrEqual(0.25);
    }

    const commercialMidIds = new Set(
      res.buildings
        .filter((b) => b.kind === 'commercial_building')
        .map((b) => b.layers.find((l) => l.role === 'mid')?.moduleId),
    );
    expect(commercialMidIds.has('mid_commercial_glass')).toBe(true);
    expect(commercialMidIds.has('mid_office')).toBe(true);

    const officeMidIds = new Set(
      res.buildings
        .filter((b) => b.kind === 'office_building')
        .map((b) => b.layers.find((l) => l.role === 'mid')?.moduleId),
    );
    expect(officeMidIds.has('mid_office_ribbon')).toBe(true);
    expect(officeMidIds.has('mid_office')).toBe(true);
  });
});

/**
 * 16進カラーコードの HSL 彩度 (0..1) を計算する
 * @param hex 16進カラーコード
 * @returns 彩度 (0..1)
 */
function hexSaturation(hex: number): number {
  const r = ((hex >> 16) & 0xff) / 255;
  const g = ((hex >> 8) & 0xff) / 255;
  const b = (hex & 0xff) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return 0;
  const l = (max + min) * 0.5;
  return delta / (1 - Math.abs(2 * l - 1));
}

/**
 * 建物の全袖看板が自身の壁面と接続していることを検証する
 * @param b 建物記述子
 */
function assertSignsConnectedToBuilding(b: ReturnType<typeof buildProceduralEnvironment>['buildings'][number]): void {
  const lower = b.layers.find((l) => l.role === 'lower') ?? b.layers.find((l) => l.role === 'ground')!;
  for (const s of b.projectingSigns ?? []) {
    const angle = s.angleRad ?? 0;
    const rootX = s.x - Math.cos(angle) * (s.width * 0.5);
    const rootY = s.y - Math.sin(angle) * (s.width * 0.5);
    if (b.footprintPolygon && b.footprintPolygon.length >= 3) {
      expect(minDistToInsetPolygon(rootX, rootY, b.footprintPolygon, lower.insetMeters)).toBeLessThan(0.35);
    } else if (b.collisionParts.length > 0) {
      expect(minDistToCollisionParts(rootX, rootY, b.collisionParts, lower.insetMeters)).toBeLessThan(0.35);
    }
  }
}

/**
 * ポリゴンをインセットした辺への最短距離を求める
 * @param px 対象X座標
 * @param py 対象Y座標
 * @param poly 多角形頂点列
 * @param insetMeters インセット量
 * @returns 最短距離
 */
function minDistToInsetPolygon(
  px: number,
  py: number,
  poly: ReadonlyArray<[number, number]>,
  insetMeters: number,
): number {
  let cx = 0;
  let cy = 0;
  for (const [vx, vy] of poly) {
    cx += vx;
    cy += vy;
  }
  cx /= poly.length;
  cy /= poly.length;
  let maxDist = 0.5;
  for (const [vx, vy] of poly) maxDist = Math.max(maxDist, Math.hypot(vx - cx, vy - cy));
  const scale = Math.max(0.25, 1 - insetMeters / maxDist);
  const ring = poly.map(([vx, vy]) => [cx + (vx - cx) * scale, cy + (vy - cy) * scale]);
  let minEdgeDist = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq)) : 0;
    minEdgeDist = Math.min(minEdgeDist, Math.hypot(px - (ax + dx * t), py - (ay + dy * t)));
  }
  return minEdgeDist;
}

/**
 * 構成矩形群の外壁への最短距離を求める
 * @param px 対象X座標
 * @param py 対象Y座標
 * @param parts 構成矩形配列
 * @param insetMeters インセット量
 * @returns 最短距離
 */
function minDistToCollisionParts(
  px: number,
  py: number,
  parts: ReadonlyArray<{ x: number; y: number; w: number; d: number }>,
  insetMeters: number,
): number {
  let minPartDist = Infinity;
  for (const part of parts) {
    const hw = Math.max(1.2, part.w - insetMeters * 2) * 0.5;
    const hd = Math.max(1.2, part.d - insetMeters * 2) * 0.5;
    const cxDist = Math.max(0, Math.abs(px - part.x) - hw);
    const cyDist = Math.max(0, Math.abs(py - part.y) - hd);
    const insideDist =
      cxDist === 0 && cyDist === 0
        ? Math.min(hw - Math.abs(px - part.x), hd - Math.abs(py - part.y))
        : Math.hypot(cxDist, cyDist);
    minPartDist = Math.min(minPartDist, insideDist);
  }
  return minPartDist;
}
