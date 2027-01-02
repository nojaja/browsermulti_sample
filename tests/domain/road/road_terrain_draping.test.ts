import { describe, expect, it } from 'vitest';
import { runLintMap } from '../../../scripts/cli_pipeline';
import { buildProjectTerrainSurface, collectGroundCorridors } from '../../../src/domain/road/roadCorridor';
import {
  buildRoadNetworkGeometry,
  type ProceduralRoadMeshData,
  roadWarningSeverity,
} from '../../../src/domain/road/roadNetwork';
import { TriangleGridBuilder, triangleGridHeightAt } from '../../../src/domain/road/triangleGrid';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { pickCase } from '../../road_patterns/roadPatternFixture';
import { SLOPE_PATTERN_CASES, buildSlopePatternProject } from '../../slope_patterns/slopePatternFixture';
import { runSlopeCase } from '../../slope_patterns/slopePatternRun';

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
 * 道路頂点が地形メッシュより下（埋没）になっていないか、および道路との相対高さを検証する
 * @param verts 三角形頂点
 * @param s 地形表面
 * @param minOffset 地形メッシュからの最小オフセット
 * @returns 地形からの最小クリアランス（負なら埋没）
 */
function minGroundClearance(verts: Float32Array, s: TerrainSurface, minOffset: number): number {
  let worst = Infinity;
  for (let t = 0; t + 8 < verts.length; t += 9) {
    for (let k = 0; k < 3; k++) {
      const x = verts[t + k * 3],
        z = verts[t + k * 3 + 1],
        y = verts[t + k * 3 + 2];
      worst = Math.min(worst, z - (s.meshHeightAt(x, y) + minOffset));
    }
  }
  return worst;
}

/**
 * 横断面の左右ペア（triangle 2 枚 = 6 頂点 = 18 要素）で左右端の標高が水平（等値）か検証する
 * buildEdgeRibbons の ribbon() が出力する 2 三角形 (l0, r0, l1), (r0, r1, l1) について、
 * l0 と r0 の Y 座標差、および r1 と l1 の Y 座標差の最大値を返す。
 * @param verts ribbon 出力頂点
 * @returns 横断面の最大左右標高差（m）
 */
function maxCrossSectionTilt(verts: Float32Array): number {
  let maxTilt = 0;
  for (let t = 0; t + 17 < verts.length; t += 18) {
    const yl0 = verts[t + 1];
    const yr0 = verts[t + 4];
    const yl1 = verts[t + 7];
    const yr1 = verts[t + 13];
    maxTilt = Math.max(maxTilt, Math.abs(yl0 - yr0), Math.abs(yl1 - yr1));
  }
  return maxTilt;
}

/**
 * 描画する地形（路面より上に出る所を下げたもの）から、道路の三角形の中心がどれだけ上にあるか
 * @param verts 道路の三角形
 * @param land 描画する地形の三角形
 * @returns 最も低い所の、地形からの高さ（負なら地形に埋まっている）
 */
function clearanceOverDrawnLand(verts: Float32Array, land: Float32Array): number {
  const builder = new TriangleGridBuilder();
  for (let i = 0; i < land.length; i += 9) builder.add(land, i);
  const grid = builder.build();
  let worst = Infinity;
  for (let t = 0; t < verts.length; t += 9) {
    const [x, z, y] = [0, 1, 2].map((k) => (verts[t + k] + verts[t + k + 3] + verts[t + k + 6]) / 3);
    const ground = triangleGridHeightAt(grid, x, y);
    if (ground !== null) worst = Math.min(worst, z - ground);
  }
  return worst;
}

/**
 * ケースの道路と、その道路に合わせて下げた地形
 * @param id ケース ID
 * @returns 道路メッシュと地形
 */
function drawnCase(id: string): { mesh: ProceduralRoadMeshData; land: Float32Array } {
  const c = SLOPE_PATTERN_CASES.find((p) => p.id === id);
  if (!c) throw new Error(id);
  const { mesh, terrainVerts } = runSlopeCase(project, c, surface);
  return { mesh, land: terrainVerts };
}

describe('道路横断面の水平化とギャップ擁壁（§6）', () => {
  it.each([
    'S04_straight_along_ridge',
    'J03_cross_single_peak',
    'J09_five_way_hilltop',
    'C02_spline90_hill',
    'J11_cross_steep_hill',
  ])('%s: 車道・歩道・区画線は地形に埋まらず、ギャップを擁壁で埋める', (id) => {
    const { mesh, land } = drawnCase(id);
    expect(mesh.layer1RoadVertices.length).toBeGreaterThan(0);
    expect(clearanceOverDrawnLand(mesh.layer1RoadVertices, land)).toBeGreaterThan(-0.001);
    expect(clearanceOverDrawnLand(mesh.layer1SidewalkVertices, land)).toBeGreaterThan(-0.001);
    expect(clearanceOverDrawnLand(mesh.layer2LineVertices, land)).toBeGreaterThan(0.09);
    expect(mesh.retainingWalls.length).toBeGreaterThan(0);
    for (const w of mesh.retainingWalls) {
      expect(w.noRail).toBe(true);
      expect(w.batterX).toBe(0);
      expect(w.batterY).toBe(0);
      // 斜面へ移る所では、片方の端の高さが 0 になる
      const heights = [w.zTop - w.zBottom, (w.zTop1 ?? w.zTop) - (w.zBottom1 ?? w.zBottom)];
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...heights)).toBeGreaterThan(0);
    }
  });

  it('斜め斜面・曲線道路でもエッジ横断面（左右端）の標高が水平でねじれない', () => {
    const { nodes, edges } = pickCase(project, 'S02_straight_ramp_cross');
    const mesh = buildRoadNetworkGeometry(nodes, edges, project.terrainCells, project.spec.chunksX, surface);
    expect(maxCrossSectionTilt(mesh.layer1RoadVertices)).toBeLessThan(1e-6);
    expect(maxCrossSectionTilt(mesh.layer1SidewalkVertices)).toBeLessThan(1e-6);
    expect(maxCrossSectionTilt(mesh.layer2LineVertices)).toBeLessThan(1e-6);
    expect(mesh.retainingWalls.length).toBeGreaterThan(0);
  });

  it('縦断方向のみの坂（S01）では平坦時と同じ三角形数のまま横断面水平で地形に沿って配置される', () => {
    const { nodes, edges } = pickCase(project, 'S01_straight_ramp_long');
    const draped = caseMesh('S01_straight_ramp_long');
    const plain = buildRoadNetworkGeometry(nodes, edges);
    expect(draped.layer1RoadVertices).toHaveLength(plain.layer1RoadVertices.length);
    expect(maxCrossSectionTilt(draped.layer1SidewalkVertices)).toBeLessThan(1e-6);
    expect(minGroundClearance(draped.layer1RoadVertices, surface, 0.05)).toBeGreaterThan(-0.02);
  });

  it('崖を横切る道路（S07）も、横断面が水平でスロープ化した地形に埋まらない', () => {
    const { mesh, land } = drawnCase('S07_straight_cliff');
    expect(maxCrossSectionTilt(mesh.layer1SidewalkVertices)).toBeLessThan(1e-6);
    expect(clearanceOverDrawnLand(mesh.layer1RoadVertices, land)).toBeGreaterThan(-0.001);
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

  it('地形表面を渡さなくても、地形セルから同じ道路帯で地形表面を作って水平化と擁壁を生成する', () => {
    const { nodes, edges } = pickCase(project, 'J03_cross_single_peak');
    const own = buildRoadNetworkGeometry(nodes, edges, project.terrainCells, project.spec.chunksX);
    expect(minGroundClearance(own.layer1RoadVertices, surface, 0.05)).toBeGreaterThan(-1e-3);
    expect(own.retainingWalls.length).toBeGreaterThan(0);
  });
});

describe('路面標示の水平道路整合（§7）', () => {
  it.each([
    'S02_straight_ramp_cross',
    'J01_cross_ramp',
    'J02_cross_ramp_diag',
    'J05_tee_valley',
    'J07_mixed_width_steep',
  ])('%s: 横断歩道・停止線のメッシュは地形に埋まらず水平道路の上に配置される', (id) => {
    const { mesh, land } = drawnCase(id);
    expect(mesh.layer3DecalVertices.length).toBeGreaterThan(0);
    expect(clearanceOverDrawnLand(mesh.layer3DecalVertices, land)).toBeGreaterThan(0.11);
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

  it('スクランブル表示の高さはノード z ではなく交差点の水平標高（地形以上）から求める', () => {
    const { nodes, edges } = pickCase(project, 'J01_cross_ramp');
    const scramble = nodes.map((n) => (n.id.endsWith('__c') ? { ...n, override: 'scramble' as const } : n));
    const mesh = buildRoadNetworkGeometry(scramble, edges, project.terrainCells, project.spec.chunksX, surface);
    const d = mesh.layer3DecalPlacements.find((p) => p.kind === 'scramble_crosswalk');
    expect(d).toBeDefined();
    expect(d?.z).toBeGreaterThanOrEqual(surface.heightAt(d?.x ?? 0, d?.y ?? 0) - 1e-3);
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
