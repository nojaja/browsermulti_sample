import { it, expect } from 'vitest';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { routeRoofPipe } from '../../../src/domain/placement/roofPipes';
import { planRooftop, AC_AISLE } from '../../../src/domain/placement/rooftopPlan';
import { FACADE_FRAGMENT } from '../../../src/map/buildings/Facade';
import {
  createTreeTextureData,
  TREE_TEXTURE_CELL,
  TREE_TEXTURE_CELLS,
  TREE_CANOPY_LAYERS,
} from '../../../src/map/environment/ParkTreeMesh';
import { readTestMapProject } from '../../helpers/map/testMaps';

const stations = buildProceduralEnvironment(readTestMapProject('shibuya')).buildings.filter(
  (b) => b.kind === 'station_complex' && b.x > 400 && b.x < 520 && b.y > 285 && b.y < 500 && b.w * b.d > 1000,
);
it('渋谷の大型駅屋上に冷却塔を追加して既存の室外機列と保守通路を残す', () => {
  expect(stations).toHaveLength(2);
  for (const b of stations) {
    const p = planRooftop(b)!;
    expect(p.items.filter((i) => i.kind === 'cooling_tower')).toHaveLength(2);
    expect(p.items.filter((i) => i.kind === 'ac_row')).toHaveLength(6);
    expect(p.items.find((i) => i.kind === 'penthouse')).toHaveProperty('ventBank', true);
    expect(planRooftop(b)).toEqual(p);
  }
});
it.each(stations)('大型駅屋上の各棟で室外機の全列へ通路を横切らずに配管する $x', (b) => {
  const p = planRooftop(b)!;
  const source = p.items.find((i) => i.kind === 'penthouse')!;
  const rows = p.items.filter((i) => i.kind === 'ac_row');
  const paths = rows.map((i) => routeRoofPipe(p, source, i));
  expect(paths.filter((a) => a.length)).toHaveLength(6);
  for (const r of paths.flat())
    for (const i of rows) {
      const x = i.x + i.w / 2,
        y = i.y + i.d / 2;
      const overlap =
        i.axis === 'x'
          ? r.x1 > x - i.w && r.x0 < x && r.y1 > y && r.y0 < y + AC_AISLE
          : r.y1 > y - i.d && r.y0 < y && r.x1 > x && r.x0 < x + AC_AISLE;
      expect(overlap).toBe(false);
    }
});
it('駅の奥の梁と店舗の棚を視線でずらしガラス枠の内側に収める', () => {
  expect(FACADE_FRAGMENT).toContain('interiorRay');
  expect(FACADE_FRAGMENT).toContain('concourse');
  expect(FACADE_FRAGMENT).toContain('shelfDepth');
});
it('樹冠上層の葉の塊に日向と陰が共存する', () => {
  const rgba = createTreeTextureData();
  const tones = [];
  for (let y = 0; y < TREE_TEXTURE_CELL; y++)
    for (let x = 0; x < TREE_TEXTURE_CELL; x++) {
      const i = 4 * ((y * TREE_TEXTURE_CELLS + TREE_CANOPY_LAYERS - 1) * TREE_TEXTURE_CELL + x);
      if (rgba[i + 3]) tones.push(rgba[i]);
    }
  tones.sort((a, b) => a - b);
  expect(tones[Math.floor(tones.length * 0.9)] - tones[Math.floor(tones.length * 0.1)]).toBeGreaterThan(61);
});
