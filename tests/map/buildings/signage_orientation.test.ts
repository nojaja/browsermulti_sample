import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { BuildingSignagePlacement } from '../../../src/domain/placement/buildingSignage';
import { buildBuildingSignageMesh } from '../../../src/map/buildings/BuildingSignageMesh';
import { buildGiantVisionGlowMesh, buildGiantVisionMesh } from '../../../src/map/buildings/GiantVisionMesh';

/** 向き (0.8, 0.6) の壁に付く、幅 10m・高さ 6m の看板 */
const SIGN = {
  cx: 0,
  cy: 0,
  kind: 'facade_banner',
  x: 10,
  y: 20,
  zBottom: 3,
  zTop: 9,
  width: 10,
  angleRad: Math.atan2(0.6, 0.8),
  variant: 2,
  colorHex: 0xffffff,
} as BuildingSignagePlacement;

/**
 * 頂点の範囲を、壁に沿った向きと外向きの距離で求める
 * @param mesh メッシュ
 * @returns 壁に沿った距離・高さ・外向きの距離の [最小, 最大]（1cm 単位）
 */
function wallRanges(mesh: THREE.Mesh | null): number[][] {
  const position = (mesh as THREE.Mesh).geometry.getAttribute('position');
  const points = Array.from({ length: position.count }, (_, i) => {
    const [dx, dy] = [position.getX(i) - SIGN.x, position.getZ(i) - SIGN.y];
    return [dx * 0.6 - dy * 0.8, position.getY(i), dx * 0.8 + dy * 0.6];
  });
  return [0, 1, 2].map((k) => {
    const values = points.map((p) => p[k]);
    return [Math.min(...values), Math.max(...values)].map((v) => Math.round(v * 100) / 100 + 0);
  });
}

describe('斜めの壁の看板', () => {
  it('壁の看板は幅いっぱいに広げ、裏側へ薄い枠を付ける', () => {
    const [along, up, out] = wallRanges(buildBuildingSignageMesh([SIGN]));
    expect([along, up]).toEqual([
      [-5, 5],
      [3, 9],
    ]);
    expect(out[0]).toBeLessThan(0);
    expect(out[1]).toBe(0);
  });

  it('突き出す看板は、幅を厚みに、奥行きを突き出しにする', () => {
    const sign = { ...SIGN, projecting: true, width: 0.4, depth: 3 };
    expect(wallRanges(buildBuildingSignageMesh([sign]))).toEqual([
      [-0.2, 0.2],
      [3, 9],
      [-1.5, 1.5],
    ]);
  });

  it('巨大ビジョンは看板のメッシュに含めない', () => {
    const vision = { ...SIGN, kind: 'led_vision' } as BuildingSignagePlacement;
    expect(buildBuildingSignageMesh([])).toBeNull();
    expect(buildBuildingSignageMesh([vision])).toBeNull();
    /**
     * 看板のメッシュの頂点数
     * @param signs 看板
     * @returns 頂点数
     */
    const count = (signs: BuildingSignagePlacement[]) =>
      buildBuildingSignageMesh(signs)?.geometry.getAttribute('position').count;
    expect(count([SIGN, vision])).toBe(count([SIGN]));
  });

  it('巨大ビジョンの照り返しは、画面の正面の路面の上に置く', () => {
    const vision = { ...SIGN, kind: 'led_vision' } as BuildingSignagePlacement;
    const mesh = buildGiantVisionMesh([vision]) as THREE.Mesh;
    expect(mesh.name).toBe('giantVision');
    expect(mesh.geometry.boundingSphere?.center.y).toBeCloseTo(6, 3);
    const glow = buildGiantVisionGlowMesh([vision], () => 7);
    expect(glow?.name).toBe('giantVisionGlow');
    const [along, up, out] = wallRanges(glow);
    expect(along[0] + along[1]).toBeCloseTo(0, 1);
    expect(up[0]).toBeGreaterThan(7);
    expect(up[1]).toBeLessThan(7.5);
    expect((out[0] + out[1]) / 2).toBeCloseTo(5, 5);
  });
});
