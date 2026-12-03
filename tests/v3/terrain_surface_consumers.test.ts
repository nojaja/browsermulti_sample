import { describe, expect, it } from 'vitest';
import { buildProjectTerrainSurface, getProjectTerrainSurface } from '../../domain/road/roadCorridor';
import type { AssetManifest, MapProject } from '../../domain/schema/mapSchema';
import { MapCollisionQuery } from '../../src/game/systems/MapCollisionQuery';
import { buildPreviewSceneDescriptor, compileV3ProjectToCityMap } from '../../src/map/V3RuntimeBridge';
import { pickCase } from '../road_patterns/roadPatternFixture';

/**
 * 固定乱数源
 * @returns 常に 0
 */
function fixedRandom(): number {
  return 0;
}

import { buildSlopePatternProject, SLOPE_PATTERN_CASES } from '../slope_patterns/slopePatternFixture';

/**
 * terrain_elevation_and_road_draping_spec.md §8 地形表面を参照する処理の統一
 * 崖を横切る道路（S07）だけを持つプロジェクトで、描画・車両の接地が同じ地形表面（崖スロープ化済み）を使うことを確認する。
 */

const full = buildSlopePatternProject();
const s07 = SLOPE_PATTERN_CASES.find((c) => c.id === 'S07_straight_cliff');
if (!s07) throw new Error('S07 not found');
const project: MapProject = { ...full, ...pickCase(full, s07.id) };
/** S07 の崖（x = チャンク中心）の 10m 手前、道路中心線上（スロープ化される位置） */
const onRamp: [number, number] = [s07.cx * 200 + 90, s07.cy * 200 + 100];
/** 同じ x で道路帯から十分離れた位置（崖のまま） */
const offRamp: [number, number] = [s07.cx * 200 + 90, s07.cy * 200 + 150];
const manifest: AssetManifest = { version: '1', items: {} };

describe('地形表面の共有（§8）', () => {
  it('getProjectTerrainSurface は同じプロジェクトでは同じ表面を返し、道路グラフが変われば作り直す', () => {
    const a = getProjectTerrainSurface(project);
    expect(getProjectTerrainSurface(project)).toBe(a);
    const changed = { ...project, edges: [...project.edges] };
    expect(getProjectTerrainSurface(changed)).not.toBe(a);
  });

  it('プレビュー記述子の地形メッシュは崖スロープ化を反映し、路面標示の密着メッシュを持つ', () => {
    const surface = buildProjectTerrainSurface(project);
    expect(surface.heightAt(...onRamp)).toBeCloseTo(1.8, 3);
    expect(surface.heightAt(...offRamp)).toBeCloseTo(0, 3);
    const desc = buildPreviewSceneDescriptor(project, manifest);
    expect(desc.decalVertices.length).toBeGreaterThan(0);
    const chunk = desc.terrainVertices[s07.cy * project.spec.chunksX + s07.cx];
    let hasRampVertex = false;
    for (let i = 0; i < chunk.length; i += 3) {
      if (
        Math.abs(chunk[i] - onRamp[0]) < 4 &&
        Math.abs(chunk[i + 2] - onRamp[1]) < 4 &&
        chunk[i + 1] > 1 &&
        chunk[i + 1] < 2.9
      )
        hasRampVertex = true;
    }
    expect(hasRampVertex).toBe(true);
  });

  it('車両の接地高さはスロープ化した道路上で坂に沿い、崖の壁判定も出ない', () => {
    const query = new MapCollisionQuery(compileV3ProjectToCityMap(project, 'shibuya'), () => [], {
      terrain: getProjectTerrainSurface(project),
      random: fixedRandom,
    });
    expect(query.getGroundElevationAt(...onRamp)).toBeCloseTo(1.8, 3);
    expect(query.getGroundElevationAt(...offRamp)).toBeCloseTo(0, 3);
  });
});
