import { Texture } from 'three';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { facadeStyle } from '../../../src/map/buildings/Facade';
import { buildProceduralBuildingsMesh } from '../../../src/map/geometry/ProceduralMeshBuilder';
import { readTestMapProject } from '../../helpers/map/testMaps';

describe('渋谷の外装と柱間', () => {
  const buildings = buildProceduralEnvironment(readTestMapProject('shibuya')).buildings;
  const shop = buildings.find((b) => b.kind === 'commercial_building')!;
  const station = buildings.find((b) => b.kind === 'station_complex' && b.layers.some((l) => l.customBox))!;
  const tex = new Texture();
  it('駅の各壁に実際の柱間数を持たせて階段を中央に寄せる', () => {
    const geo = buildProceduralBuildingsMesh([station], null, tex)!.geometry;
    const a = geo.getAttribute('facade');
    for (let i = 0; i < a.count; i += 3) {
      if (a.getZ(i) !== 4) continue;
      expect(a.getW(i) % 256).toBe(Math.max(a.getX(i), a.getX(i + 1), a.getX(i + 2)));
    }
  });
  it('駅の梁と階段は地形の標高が変わっても同じ階に残る', () => {
    const raised = {
      ...station,
      baseZ: station.baseZ + 35,
      layers: station.layers.map((l) => ({ ...l, zBottom: l.zBottom + 35 })),
    };
    const a = buildProceduralBuildingsMesh([station], null, tex)!.geometry.getAttribute('facade');
    const b = buildProceduralBuildingsMesh([raised], null, tex)!.geometry.getAttribute('facade');
    expect(b.array).toEqual(a.array);
  });
  it.each([
    ['mid_office', 1, 1.65],
    ['mid_office_ribbon', 2, 1.8],
    ['mid_commercial_glass', 3, 2],
  ] as const)('%s の柱間と外装はモジュールに従い、色は棟内で揃う', (moduleId, kind, pitch) => {
    const layer = shop.layers.find((l) => l.role === 'mid')!;
    const ground = shop.layers.find((l) => l.role === 'ground')!;
    const style = facadeStyle(shop, { ...layer, moduleId });
    expect(style).toEqual({ kind, pitch, tint: facadeStyle(shop, ground)?.tint });
  });
  it('下層の看板帯と袖看板をガラス化せず、既存の位置とUVを保つ', () => {
    const layers = shop.layers.filter((l) => l.role === 'ground' || l.role === 'lower');
    const sign = { x: 400, y: 400, zBottom: 7, height: 5, width: 1, depth: 0.4, colorHex: 0xff4400 };
    const decorated = { ...shop, layers, projectingSigns: [sign] };
    const plain = buildProceduralBuildingsMesh([{ ...decorated, kind: 'detached_house' }], null, tex)!.geometry;
    const geo = buildProceduralBuildingsMesh([decorated], null, tex)!.geometry;
    for (const name of ['position', 'uv', 'color'])
      expect(geo.getAttribute(name).array).toEqual(plain.getAttribute(name).array);
    const a = geo.getAttribute('facade');
    const ground = buildProceduralBuildingsMesh(
      [{ ...shop, layers: layers.slice(0, 1), projectingSigns: [] }],
      null,
      tex,
    )!.geometry;
    const rest = a.array.slice(ground.getAttribute('position').count * 4);
    expect(rest.length).toBeGreaterThan(0);
    expect(rest.every((v) => v === 0)).toBe(true);
  });
  it.each([10, 50])('幅 %im の商業壁で柱間を約2mに保ち、天端は装飾しない', (w) => {
    const layers = [{ ...shop.layers.find((l) => l.role === 'ground')!, insetMeters: 0 }];
    const b = {
      ...shop,
      w,
      d: w,
      footprintPolygon: undefined,
      footprintShape: 'box' as const,
      layers,
      projectingSigns: [],
    };
    const geo = buildProceduralBuildingsMesh([b], null, tex)!.geometry;
    const a = geo.getAttribute('facade');
    expect(a.count).toBe(36);
    expect(a.getX(1)).toBe(w / 2);
    expect(a.getY(2)).toBe(1);
    expect(a.getZ(0)).toBe(5);
    expect(a.getZ(24)).toBe(0);
  });
  it('線路を跨ぐ駅は店舗と異なるコンコースとガラス壁を使い、結合順に依存しない', () => {
    const snapshot = structuredClone(station);
    const single = buildProceduralBuildingsMesh([station], null, tex)!.geometry;
    const merged = buildProceduralBuildingsMesh([shop, station], null, tex)!.geometry;
    const a = single.getAttribute('facade');
    const styles = new Set(Array.from({ length: a.count }, (_, i) => a.getZ(i)));
    expect(styles).toEqual(new Set([0, 4, 6]));
    expect(merged.getAttribute('facade').array.slice(-a.array.length)).toEqual(a.array);
    expect(station).toEqual(snapshot);
  });
});
