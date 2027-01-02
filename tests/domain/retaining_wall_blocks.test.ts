import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { RetainingWallDescriptor } from '../../src/domain/index';
import { buildRetainingWallsMesh, type BuildingAtlasMeta } from '../../src/map/geometry/ProceduralMeshBuilder';
import { compileShader } from '../helpers/rendering/shaderHarness';

/** ブロックの絵柄 1 枚の大きさ [m]（横 2 個 × 縦 4 段） */
const TILE = 4;
const FRONT = { u0: 0, v0: 0.25, u1: 0.25, v1: 0.5 };
const META: BuildingAtlasMeta = {
  atlasWidth: 128,
  atlasHeight: 128,
  modules: { retaining_wall: { front: FRONT, right: FRONT, back: FRONT, left: FRONT } },
};
/** 長さ 5m・高さ 3m の、柵の無い垂直な壁 */
const WALL: RetainingWallDescriptor = {
  x0: 0,
  y0: 0,
  x1: 3,
  y1: 4,
  zBottom: 1,
  zTop: 4,
  batterX: 0,
  batterY: 0,
  noRail: true,
};

/**
 * 壁のメッシュの頂点（位置と、絵柄の枚数で数えた UV）
 * @param walls 擁壁
 * @returns 頂点
 */
function vertices(walls: RetainingWallDescriptor[]): Array<{ x: number; y: number; z: number; u: number; v: number }> {
  const geo = buildRetainingWallsMesh(walls, META, null)?.geometry;
  if (!geo) throw new Error('壁が無い');
  const [pos, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
  return Array.from({ length: pos.count }, (_, i) => ({
    x: pos.getX(i),
    y: pos.getZ(i),
    z: pos.getY(i),
    u: uv.getX(i),
    v: uv.getY(i),
  }));
}

describe('擁壁のブロック', () => {
  it.each([
    ['高さ 3m', {}],
    ['高さ 12m', { zTop: 13 }],
    ['上端と下端が斜め', { zTop: 6, zTop1: 9, zBottom1: 2 }],
  ])('%sの壁でも、ブロックを引き延ばさず実寸で繰り返し、段を標高にそろえる', (_name, extra) => {
    for (const p of vertices([{ ...WALL, ...extra }])) {
      expect(p.u * TILE).toBeCloseTo(Math.hypot(p.x, p.y), 5);
      expect(p.v * TILE).toBeCloseTo(p.z, 5);
    }
  });

  it('裾を広げた壁では、斜面に沿った長さでブロックを積む', () => {
    const vs = vertices([{ ...WALL, x1: 5, y1: 0, batterY: 4 }]).map((p) => p.v * TILE);
    expect(Math.max(...vs) - Math.min(...vs)).toBeCloseTo(5, 5);
  });

  it('続く区間では横の位置をつなげ、軸に沿って並ぶ離れた壁もそろえる', () => {
    const next = { ...WALL, x0: 3, y0: 4, x1: 3, y1: 6 };
    const apart = { ...next, x0: 30, x1: 30 };
    const us = vertices([WALL, next, apart]).map((p) => p.u * TILE);
    expect([us[6], us[7]].map((u) => Math.round(u * 1e4) / 1e4)).toEqual([5, 7]);
    expect([us[12], us[13]].map((u) => Math.round(u * 1e4) / 1e4)).toEqual([34, 36]);
  });

  it('アトラスの擁壁の範囲だけを繰り返して読む', () => {
    const mat = buildRetainingWallsMesh([WALL], META, new THREE.Texture())?.material as THREE.Material;
    const shader = compileShader(mat, '', '#include <map_pars_fragment>\nvoid main() {\n#include <map_fragment>\n}');
    expect(shader.uniforms.uWallTileRect.value).toEqual(new THREE.Vector4(0, 0.25, 0.25, 0.5));
    expect(shader.fragmentShader).toContain('fract(vMapUv)');
    expect(shader.fragmentShader).toMatch(/texture2D\(\s*map,\s*wallTileUv\(\)\s*\)/);
  });
});
