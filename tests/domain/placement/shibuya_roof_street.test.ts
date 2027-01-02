import { BufferGeometry } from 'three';
import { describe, it, expect } from 'vitest';
import { routeRoofPipe } from '../../../src/domain/placement/roofPipes';
import type { RooftopPlan, RooftopItem } from '../../../src/domain/placement/rooftopPlan';
import { planTactilePaving } from '../../../src/domain/placement/tactilePaving';
import { getProjectRoadSurfaces } from '../../../src/domain/road/walkSurface';
import { buildAwningAndPoleMesh } from '../../../src/map/environment/StreetDressingMesh';
import { buildProceduralRoofsMesh } from '../../../src/map/geometry/ProceduralMeshBuilder';
import { buildRooftopShadowMesh, buildFootprintAoMesh } from '../../../src/map/lighting/WorldShadowBuilder';
import { createRoadLayerMaterials, markSidewalkEdges } from '../../../src/map/surfaces/RoadSurfaceLayers';
import { readTestMapProject } from '../../helpers/map/testMaps';

const tower: RooftopItem = { kind: 'penthouse', x: 5, y: 5, w: 4, d: 4, z: 20, h: 3, ring: 0 };
const row: RooftopItem = { ...tower, kind: 'ac_row', x: 20, y: 15, w: 2.53, d: 0.76, units: 2, axis: 'x' };
const plan: RooftopPlan = {
  items: [tower, row, { ...tower, kind: 'cooling_tower', x: 12, y: 22 }],
  rings: [
    [
      [0, 0],
      [30, 0],
      [30, 30],
      [0, 30],
    ],
  ],
  z: 20,
  surface: 'sheet',
  surfaceColorHex: 0xbbbbbb,
  roofColorHex: 0xffffff,
  wallColorHex: 0xffffff,
};
describe('渋谷の屋上と歩道', () => {
  it('配管の上面と側面に高さを持たせ、Lowでは省く', () => {
    for (const parapets of [true, false]) {
      const geo = buildProceduralRoofsMesh([], null, null, { plans: [plan], triangleBudget: 6000, parapets })!.geometry;
      const attr = geo.getAttribute('roofDetail');
      const pos = geo.getAttribute('position');
      const heights = [];
      for (let i = 0; i < attr.count; i++) if (attr.getZ(i) === 3) heights.push(pos.getY(i) - plan.z);
      if (!parapets) {
        expect(heights).toHaveLength(0);
        continue;
      }
      expect(Math.min(...heights)).toBeGreaterThan(0.015);
      expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.2);
      expect(Math.max(...heights)).toBeLessThan(0.45);
    }
  });
  it('渋谷の全点字ブロックは描画頂点まで車道に出ない', () => {
    const m = readTestMapProject('shibuya');
    const roads = getProjectRoadSurfaces(m);
    const tiles = planTactilePaving(m, roads, () => 1.5);
    expect(tiles.length).toBeGreaterThan(7500);
    const attr = buildAwningAndPoleMesh([], [], tiles)!.geometry.getAttribute('position');
    const invalid = [];
    for (let i = 0; i < attr.count; i++) if (roads.isRoad(attr.getX(i), attr.getZ(i))) invalid.push(i);
    expect(invalid).toEqual([]);
  });
  it.each([12, 120, 2000, 6000, 12000])('予算 %i に防水面・設備・配管・投影影を含める', (triangleBudget) => {
    const plans = Array.from({ length: 80 }, () => plan);
    const roof = buildProceduralRoofsMesh([], null, null, {
      plans,
      triangleBudget,
      parapets: triangleBudget !== 2000,
    })!;
    const shadow = buildRooftopShadowMesh(roof.userData.rooftopShadows);
    expect(
      (roof.geometry.getAttribute('position').count + (shadow?.geometry.getAttribute('position').count ?? 0)) / 3,
    ).toBeLessThanOrEqual(triangleBudget);
  });
  it('室外機と冷却塔に円形グリル、塔屋から設備まで配管を描く', () => {
    const mesh = buildProceduralRoofsMesh([], null, null, { plans: [plan], triangleBudget: 6000 })!;
    const attr = mesh.geometry.getAttribute('roofDetail');
    const ids = Array.from({ length: attr.count }, (_, i) => attr.getZ(i));
    expect(ids.filter((v) => v === 1)).toHaveLength(4 * 6 + 12 * 3);
    expect(ids).toContain(3);
    expect(ids).toContain(4);
  });
  it('歩道の奥行きが傾きによって点字ブロックを覆わない', () => {
    expect(createRoadLayerMaterials(undefined).sidewalk.polygonOffsetFactor).toBe(0);
  });
  it('同じ形の複数階の接地影を二重に描かない', () => {
    const caster = { polygon: plan.rings[0], height: 5 };
    const one = buildFootprintAoMesh([caster], () => 1)!;
    const two = buildFootprintAoMesh([caster, { ...structuredClone(caster), height: 8 }], () => 1)!;
    expect(two.geometry.getAttribute('position').count).toBe(one.geometry.getAttribute('position').count);
  });
  it('車道と接する辺だけ縁石にし、縁石の高低差を許容する', () => {
    const road = new Float32Array([0, 1, 0, 5, 1, 0, 0, 1, -5]);
    const { sidewalk } = createRoadLayerMaterials({ grain: true, mottle: false, sparkle: false }, road);
    const geo = new BufferGeometry();
    markSidewalkEdges(geo, sidewalk, new Float32Array([0, 1.12, 0, 5, 1.12, 0, 0, 1.12, 2]));
    expect([...geo.getAttribute('curbEdge').array]).toEqual([1, 1, 0]);
  });
  it('ヘリポートを迂回し、逆方向の経路も通路で塞がれた場合は描かない', () => {
    const pad: RooftopItem = { ...tower, kind: 'helipad', x: 20 };
    const safe = { ...plan, items: [tower, row, pad] };
    const path = routeRoofPipe(safe, tower, row);
    expect(path).toHaveLength(2);
    expect(path.every((r) => r.x1 < 18 || r.y0 > 7)).toBe(true);
    const obstacle = { ...row, x: 12, y: 14 };
    expect(routeRoofPipe({ ...safe, items: [...safe.items, obstacle] }, tower, row)).toEqual([]);
  });
  it('斜めの外周から配管がはみ出す場合や別の屋上へは接続しない', () => {
    const narrow = {
      ...plan,
      rings: [
        [
          [1, 5],
          [5, 1],
          [24, 15],
          [20, 19],
        ] as [number, number][],
      ],
    };
    expect(routeRoofPipe(narrow, tower, row)).toEqual([]);
    expect(routeRoofPipe(plan, tower, { ...row, ring: 1 })).toEqual([]);
  });
});
