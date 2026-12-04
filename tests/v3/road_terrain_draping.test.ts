import { describe, expect, it } from 'vitest';
import { buildProjectTerrainSurface, collectGroundCorridors } from '../../domain/road/roadCorridor';
import {
  buildRoadNetworkGeometry,
  type ProceduralRoadMeshData,
  roadWarningSeverity,
} from '../../domain/road/roadNetwork';
import type { MapEdge, MapNode } from '../../domain/schema/mapSchema';
import type { TerrainSurface } from '../../domain/terrain/terrainSurface';
import { runLintMap } from '../../scripts/cli_pipeline';
import { pickCase } from '../road_patterns/roadPatternFixture';
import { buildSlopePatternProject } from '../slope_patterns/slopePatternFixture';

/**
 * terrain_elevation_and_road_draping_spec.md §6〜§7・§9 の道路・路面標示の地形密着と警告
 */

const project = buildSlopePatternProject();
const surface = buildProjectTerrainSurface(project);

/**
 * ケース単体の道路を、プロジェクト全体の地形表面に密着させて生成する
 * @param id ケース ID
 * @returns 道路メッシュ
 */
function caseMesh(id: string): ProceduralRoadMeshData {
  const { nodes, edges } = pickCase(project, id);
  return buildRoadNetworkGeometry(nodes, edges, project.terrainCells, project.spec.chunksX, surface);
}

/**
 * 全頂点と全三角形の重心が「地形メッシュ + offset」に一致するか（三角形が地形三角形の中に収まっていれば重心も一致する）
 * @param verts 三角形頂点
 * @param s 地形表面
 * @param offset 層オフセット
 * @returns 最大のずれ（m）
 */
function maxDrapeError(verts: Float32Array, s: TerrainSurface, offset: number): number {
  let worst = 0;
  for (let t = 0; t + 8 < verts.length; t += 9) {
    let gx = 0,
      gy = 0,
      gz = 0;
    for (let k = 0; k < 3; k++) {
      const x = verts[t + k * 3],
        z = verts[t + k * 3 + 1],
        y = verts[t + k * 3 + 2];
      worst = Math.max(worst, Math.abs(z - (s.meshHeightAt(x, y) + offset)));
      gx += x / 3;
      gy += y / 3;
      gz += z / 3;
    }
    worst = Math.max(worst, Math.abs(gz - (s.meshHeightAt(gx, gy) + offset)));
  }
  return worst;
}

describe('道路の地形密着（§6）', () => {
  it.each([
    'S04_straight_along_ridge',
    'J03_cross_single_peak',
    'J09_five_way_hilltop',
    'C02_spline90_hill',
    'J11_cross_steep_hill',
  ])('%s: 車道・歩道・区画線は地形メッシュから層オフセットだけ上に密着する', (id) => {
    const mesh = caseMesh(id);
    expect(mesh.layer1RoadVertices.length).toBeGreaterThan(0);
    expect(maxDrapeError(mesh.layer1RoadVertices, surface, 0.05)).toBeLessThan(1e-3);
    expect(maxDrapeError(mesh.layer1SidewalkVertices, surface, 0.12)).toBeLessThan(1e-3);
    expect(maxDrapeError(mesh.layer2LineVertices, surface, 0.15)).toBeLessThan(1e-3);
  });

  it('地形が平面の範囲（一様な坂）では三角形を切り分けず、平坦時と同じ三角形数のまま密着する', () => {
    const { nodes, edges } = pickCase(project, 'S01_straight_ramp_long');
    const draped = caseMesh('S01_straight_ramp_long');
    const plain = buildRoadNetworkGeometry(nodes, edges);
    expect(draped.layer1RoadVertices).toHaveLength(plain.layer1RoadVertices.length);
    expect(maxDrapeError(draped.layer1RoadVertices, surface, 0.05)).toBeLessThan(1e-3);
  });

  it('崖を横切る道路（S07）も、スロープ化した地形メッシュに密着する', () => {
    const mesh = caseMesh('S07_straight_cliff');
    expect(maxDrapeError(mesh.layer1RoadVertices, surface, 0.05)).toBeLessThan(1e-3);
  });

  it('高架エッジは密着させず、地形 +10m の現行規則のまま', () => {
    const { nodes, edges } = pickCase(project, 'S01_straight_ramp_long');
    const viaduct: MapEdge[] = edges.map((e) => ({ ...e, elevationMode: 'viaduct' }));
    const mesh = buildRoadNetworkGeometry(nodes, viaduct, project.terrainCells, project.spec.chunksX, surface);
    const v = mesh.layer1RoadVertices;
    for (let t = 0; t < v.length; t += 3) expect(v[t + 1]).toBeCloseTo(surface.heightAt(v[t], v[t + 2]) + 10 + 0.05, 3);
  });

  it('地形を渡さない場合（平坦・ノード標高補間）は従来どおり z = ノード標高 + 0.05', () => {
    const nodes: MapNode[] = [
      { id: 'a', x: 0, y: 0, z: 0 },
      { id: 'b', x: 60, y: 0, z: 0 },
    ];
    const edges: MapEdge[] = [
      {
        id: 'e',
        kind: 'road',
        from: 'a',
        to: 'b',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ];
    const v = buildRoadNetworkGeometry(nodes, edges).layer1RoadVertices;
    for (let t = 1; t < v.length; t += 3) expect(v[t]).toBeCloseTo(0.05, 6);
  });

  it('地形表面を渡さなくても、地形セルから同じ道路帯で地形表面を作って密着させる', () => {
    const { nodes, edges } = pickCase(project, 'J03_cross_single_peak');
    const own = buildRoadNetworkGeometry(nodes, edges, project.terrainCells, project.spec.chunksX);
    expect(maxDrapeError(own.layer1RoadVertices, surface, 0.05)).toBeLessThan(1e-3);
  });
});

describe('路面標示の地形密着（§7）', () => {
  it.each([
    'S02_straight_ramp_cross',
    'J01_cross_ramp',
    'J02_cross_ramp_diag',
    'J05_tee_valley',
    'J07_mixed_width_steep',
  ])('%s: 横断歩道・停止線のメッシュは地形メッシュ +0.17m に密着する', (id) => {
    const mesh = caseMesh(id);
    expect(mesh.layer3DecalVertices.length).toBeGreaterThan(0);
    expect(maxDrapeError(mesh.layer3DecalVertices, surface, 0.17)).toBeLessThan(1e-3);
  });

  it('横断歩道 1 本は縞の本数分、停止線は 1 枚の四角形を密着メッシュで覆う（面積が描画寸法と一致）', () => {
    const mesh = caseMesh('S01_straight_ramp_long');
    const cw = mesh.layer3DecalPlacements.filter((d) => d.kind === 'crosswalk');
    const sl = mesh.layer3DecalPlacements.filter((d) => d.kind === 'stop_line');
    const expected =
      cw.reduce((a, d) => a + Math.max(3, Math.floor((d.width ?? 6) / 1.05)) * 2.4 * 0.48, 0) +
      sl.reduce((a, d) => a + 0.45 * (d.width ?? 4), 0);
    let area = 0;
    const v = mesh.layer3DecalVertices;
    for (let t = 0; t + 8 < v.length; t += 9) {
      area += Math.abs((v[t + 3] - v[t]) * (v[t + 8] - v[t + 2]) - (v[t + 5] - v[t + 2]) * (v[t + 6] - v[t])) / 2;
    }
    expect(area).toBeCloseTo(expected, 3);
  });

  it('スクランブル表示の高さはノード z ではなく地形表面から求める', () => {
    const { nodes, edges } = pickCase(project, 'J01_cross_ramp');
    const scramble = nodes.map((n) => (n.id.endsWith('__c') ? { ...n, override: 'scramble' as const } : n));
    const mesh = buildRoadNetworkGeometry(scramble, edges, project.terrainCells, project.spec.chunksX, surface);
    const d = mesh.layer3DecalPlacements.find((p) => p.kind === 'scramble_crosswalk');
    expect(d).toBeDefined();
    expect(d?.z).toBeCloseTo(surface.heightAt(d?.x ?? 0, d?.y ?? 0), 3);
  });
});

describe('崖のスロープ化の警告（§5.4・§9）', () => {
  /**
   * @param id ケース ID
   * @returns 警告コード
   */
  const codes = (id: string) => caseMesh(id).warnings.map((w) => w.code);

  it('3m の崖を横切ると CLIFF_RAMP（勾配 12% なので STEEP は出ない）', () => {
    expect(codes('S07_straight_cliff')).toContain('CLIFF_RAMP');
    expect(codes('S07_straight_cliff')).not.toContain('STEEP_CLIFF_RAMP');
  });

  it('6m の崖（勾配 24%）は STEEP_CLIFF_RAMP も出す', () => {
    expect(codes('S10_straight_cliff_steep')).toContain('CLIFF_RAMP');
    expect(codes('S10_straight_cliff_steep')).toContain('STEEP_CLIFF_RAMP');
  });

  it('崖の無いケース・他ケースの崖は報告しない', () => {
    expect(codes('S01_straight_ramp_long')).not.toContain('CLIFF_RAMP');
    expect(codes('J01_cross_ramp')).not.toContain('CLIFF_RAMP');
  });
});

describe('lint:map の崖スロープ化の報告（§5.4）', () => {
  it('地形を考慮して道路を生成し、CLIFF_RAMP は info、STEEP_CLIFF_RAMP は warning で報告する', () => {
    const { nodes, edges } = pickCase(project, 'S10_straight_cliff_steep');
    const issues = runLintMap({ ...project, nodes, edges }, { version: '1', items: {} });
    expect(issues.find((i) => i.code === 'CLIFF_RAMP')?.severity).toBe('info');
    expect(issues.find((i) => i.code === 'STEEP_CLIFF_RAMP')?.severity).toBe('warning');
    expect(roadWarningSeverity('CLIFF_RAMP')).toBe('info');
    expect(roadWarningSeverity('SHARP_CURVE')).toBe('warning');
  });
});

describe('道路帯（§5.1）', () => {
  it('地上エッジは中心線 ± (車道半幅 + 歩道幅 + 1m)、交差点は舗装多角形 + (歩道幅 + 1m) の道路帯を持つ', () => {
    const { nodes, edges } = pickCase(project, 'J01_cross_ramp');
    const corridors = collectGroundCorridors(nodes, edges);
    const bands = corridors.filter((c) => c.kind === 'band');
    const polys = corridors.filter((c) => c.kind === 'polygon');
    expect(bands).toHaveLength(4);
    for (const b of bands) expect(b.kind === 'band' && b.halfWidth).toBeCloseTo(6.5 + 2.5 + 1, 6);
    expect(polys).toHaveLength(1);
    expect(polys[0].kind === 'polygon' && polys[0].margin).toBeCloseTo(2.5 + 1, 6);
  });

  it('高架エッジと、高架だけでつながる交差点は道路帯を持たない', () => {
    const { nodes, edges } = pickCase(project, 'J01_cross_ramp');
    const viaduct: MapEdge[] = edges.map((e) => ({ ...e, elevationMode: 'viaduct' }));
    expect(collectGroundCorridors(nodes, viaduct)).toHaveLength(0);
  });
});
