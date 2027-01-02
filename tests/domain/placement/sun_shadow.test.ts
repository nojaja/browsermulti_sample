import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import {
  fillOrientedBoxShadowPositions,
  projectElevatedTrianglesToGround,
  SHADOW_DIR,
  SHADOW_LENGTH_PER_METER,
  type ShadowCaster,
} from '../../../src/domain/placement/projectedShadow';
import { createSunShadowField } from '../../../src/domain/placement/sunShadowField';
import { crowShadowOffset } from '../../../src/domain/vfx/crows';
import { FIXED_SUN, MAX_SHADOW_LENGTH_PER_METER, type SunState, sunStateAt } from '../../../src/domain/vfx/sunPath';
import { GRASS_VISIBLE_SHAPE } from '../../../src/map/geometry/ProceduralMeshBuilder';
import { getLiveSun, getSunShadowUniforms, setShadowSun } from '../../../src/map/lighting/SunShadow';
import {
  buildGrassShadowMesh,
  buildShadowCastersMesh,
  buildShadowTrianglesMesh,
  getVegetationShadowMaterial,
  getWorldShadowMaterial,
  VEGETATION_SHADOW_ALPHA_TEST,
  WORLD_SHADOW_OPACITY,
} from '../../../src/map/lighting/WorldShadowBuilder';
import { computeDropShadowOffset } from '../../../src/shared/LightingShadowSystem';

const square: Array<[number, number]> = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

/**
 * 朝 8 時の太陽（影は西へ長く）
 * @returns 太陽
 */
function morningSun(): SunState {
  return sunStateAt(8, { dirX: 0, dirY: 0, lengthPerMeter: 0, strength: 0 });
}

/**
 * 影のメッシュの三角形を、今の太陽のずれ（uShadowDelta × shadowH）を足した XY で返す
 * @param mesh 影のメッシュ
 * @param sun 太陽
 * @returns 三角形ごとの 3 頂点
 */
function shiftedTriangles(mesh: THREE.Mesh, sun: SunState): Array<Array<[number, number]>> {
  const pos = mesh.geometry.getAttribute('position');
  const h = mesh.geometry.getAttribute('shadowH');
  const dx = sun.dirX * sun.lengthPerMeter - SHADOW_DIR.x * SHADOW_LENGTH_PER_METER;
  const dy = sun.dirY * sun.lengthPerMeter - SHADOW_DIR.y * SHADOW_LENGTH_PER_METER;
  const tris: Array<Array<[number, number]>> = [];
  for (let i = 0; i < pos.count; i += 3) {
    const tri: Array<[number, number]> = [];
    for (let k = 0; k < 3; k++) {
      const hv = h.getX(i + k);
      tri.push([pos.getX(i + k) + dx * hv, pos.getZ(i + k) + dy * hv]);
    }
    tris.push(tri);
  }
  return tris;
}

/**
 * 点が三角形のどれかに入るか
 * @param tris 三角形
 * @param x X
 * @param y Y
 * @returns 入れば true
 */
function covered(tris: Array<Array<[number, number]>>, x: number, y: number): boolean {
  return tris.some(([a, b, c]) => {
    const s1 = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    const s2 = (c[0] - b[0]) * (y - b[1]) - (c[1] - b[1]) * (x - b[0]);
    const s3 = (a[0] - c[0]) * (y - c[1]) - (a[1] - c[1]) * (x - c[0]);
    return (s1 >= -1e-9 && s2 >= -1e-9 && s3 >= -1e-9) || (s1 <= 1e-9 && s2 <= 1e-9 && s3 <= 1e-9);
  });
}

afterEach(() => {
  setShadowSun(FIXED_SUN);
});

describe('影を今の太陽へずらす共有の状態（visual_update_daytime_tokyo_spec §10.6）', () => {
  it('uShadowDelta は 今の影のずれ − 固定の影のずれ（固定の太陽では 0）', () => {
    const u = getSunShadowUniforms();
    setShadowSun(FIXED_SUN);
    expect(u.uShadowDelta.value.x).toBeCloseTo(0, 9);
    expect(u.uShadowDelta.value.y).toBeCloseTo(0, 9);
    const sun = morningSun();
    setShadowSun(sun);
    expect(u.uShadowDelta.value.x).toBeCloseTo(sun.dirX * sun.lengthPerMeter - SHADOW_DIR.x * 0.55, 9);
    expect(u.uShadowDelta.value.y).toBeCloseTo(sun.dirY * sun.lengthPerMeter - SHADOW_DIR.y * 0.55, 9);
    expect(getLiveSun()).toEqual(sun);
  });

  it('影の濃さを共有マテリアルの不透明度にし（植物の alphaTest も同じ比）、濃さ 0 では描かない', () => {
    const world = getWorldShadowMaterial();
    const veg = getVegetationShadowMaterial();
    setShadowSun({ ...FIXED_SUN, strength: 0.5 });
    expect(world.opacity).toBeCloseTo(WORLD_SHADOW_OPACITY * 0.5, 9);
    expect(veg.opacity).toBeCloseTo(WORLD_SHADOW_OPACITY * 0.5, 9);
    expect(veg.alphaTest).toBeCloseTo(VEGETATION_SHADOW_ALPHA_TEST * 0.5, 9);
    expect(world.visible).toBe(true);
    setShadowSun({ ...FIXED_SUN, strength: 0 });
    expect(world.visible).toBe(false);
    expect(veg.visible).toBe(false);
    setShadowSun(FIXED_SUN);
    expect(world.opacity).toBeCloseTo(WORLD_SHADOW_OPACITY, 9);
    expect(veg.alphaTest).toBeCloseTo(VEGETATION_SHADOW_ALPHA_TEST, 9);
    expect(world.visible).toBe(true);
  });

  it('影のマテリアルの頂点シェーダで shadowH × uShadowDelta だけずらし、project_vertex は残す（木漏れ日の差し込みのため）', () => {
    for (const mat of [getWorldShadowMaterial(), getVegetationShadowMaterial()]) {
      const shader = {
        uniforms: {} as Record<string, THREE.IUniform>,
        vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n#include <project_vertex>\n}',
        fragmentShader: '#include <common>\nvoid main() {\n#include <opaque_fragment>\n}',
      };
      mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
      expect(shader.vertexShader).toContain('attribute float shadowH;');
      expect(shader.vertexShader).toContain('uShadowDelta');
      expect(shader.vertexShader).toContain('#include <project_vertex>');
      expect(shader.uniforms.uShadowDelta).toBe(getSunShadowUniforms().uShadowDelta);
      expect(mat.customProgramCacheKey()).toContain('sunShadow');
    }
  });
});

describe('影のメッシュ（§10.6）', () => {
  it('柱の影は 下端・上端の多角形 + 側面の四角形で、固定の太陽の位置に置いて shadowH を持つ', () => {
    const mesh = buildShadowCastersMesh([{ polygon: square, height: 10 }], () => 1)!;
    const pos = mesh.geometry.getAttribute('position');
    const h = mesh.geometry.getAttribute('shadowH');
    // 4 角形: 下端 2 + 上端 2 + 側面 4 × 2 = 12 三角形
    expect(pos.count).toBe(36);
    expect(h.count).toBe(36);
    const off = 10 * SHADOW_LENGTH_PER_METER;
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i)).toBeCloseTo(1.085, 6);
      const hv = h.getX(i);
      expect([0, 10]).toContain(hv);
      // 下端は足元のまま、上端は固定の太陽の向きへ高さ × 0.55 ずらした位置
      const fx = pos.getX(i) - (hv > 0 ? SHADOW_DIR.x * off : 0);
      const fy = pos.getZ(i) - (hv > 0 ? SHADOW_DIR.y * off : 0);
      expect(square.some(([x, y]) => Math.abs(x - fx) < 1e-5 && Math.abs(y - fy) < 1e-5)).toBe(true);
    }
  });

  it('固定の太陽では従来の凸包と同じ範囲、朝の太陽ではずらすと西へ伸びた柱の掃引になる', () => {
    const mesh = buildShadowCastersMesh([{ polygon: square, height: 10 }], () => 0)!;
    const fixed = shiftedTriangles(mesh, FIXED_SUN);
    expect(covered(fixed, 5, 5)).toBe(true);
    expect(covered(fixed, -3, -3)).toBe(true);
    expect(covered(fixed, 12, 12)).toBe(false);
    expect(covered(fixed, 6, -3)).toBe(true);
    const sun = morningSun();
    const morning = shiftedTriangles(mesh, sun);
    const reach = 10 * sun.lengthPerMeter;
    expect(covered(morning, 5 + sun.dirX * reach * 0.9, 5 + sun.dirY * reach * 0.9)).toBe(true);
    // 朝の影は西北西へ伸び、固定の太陽（北西）の影の北の端（6, −3）には届かない
    expect(covered(morning, 6, -3)).toBe(false);
  });

  it('境界球を最大の影の長さだけ広げ、カリングで欠けない', () => {
    const mesh = buildShadowCastersMesh([{ polygon: square, height: 40 }], () => 0)!;
    const sphere = mesh.geometry.boundingSphere!;
    expect(sphere.radius).toBeGreaterThanOrEqual(40 * MAX_SHADOW_LENGTH_PER_METER);
  });

  it('高架の床版の影は頂点ごとの高さを shadowH に持つ', () => {
    const verts = new Float32Array([0, 8, 0, 10, 8, 0, 0, 6, 10, 20, 0.25, 0, 30, 0.25, 0, 20, 0.25, 10]);
    const heights: number[] = [];
    const out = projectElevatedTrianglesToGround(verts, () => 0, 2, heights);
    expect(out).toHaveLength(9);
    expect(heights).toEqual([8, 8, 6]);
    const mesh = buildShadowTrianglesMesh(out, new Float32Array(heights))!;
    expect(Array.from(mesh.geometry.getAttribute('shadowH').array)).toEqual([8, 8, 6]);
  });

  it('草の円い影はインスタンスごとの shadowH（ずらす高さ）を持つ', () => {
    const grass = buildGrassShadowMesh(
      [
        { x: 1, y: 1, z: 0, rotationRad: 0, scale: 1, scaleY: 1 },
        { x: 3, y: 2, z: 0, rotationRad: 0, scale: 1.2, scaleY: 1.5 },
      ],
      1.4,
      0.65,
    )!;
    const attr = grass.geometry.getAttribute('shadowH') as THREE.InstancedBufferAttribute;
    expect(attr).toBeInstanceOf(THREE.InstancedBufferAttribute);
    expect(attr.getX(0)).toBeCloseTo(0.65 * GRASS_VISIBLE_SHAPE.topRatio, 6);
    expect(attr.getX(1)).toBeCloseTo(0.65 * 1.5 * GRASS_VISIBLE_SHAPE.topRatio, 6);
  });
});

describe('影の場を今の太陽で判定する（§10.6）', () => {
  const casters: ShadowCaster[] = [{ polygon: square, height: 20 }];

  it('固定の太陽では北西、朝の太陽では西に影ができ、太陽の状態を書き換えると判定が変わる', () => {
    const sun: SunState = { ...FIXED_SUN };
    const field = createSunShadowField(casters, sun);
    expect(field.polygonCount).toBe(1);
    expect(field.isShadowedAt(-2, -2)).toBe(true);
    expect(field.isShadowedAt(12, 12)).toBe(false);
    expect(field.isShadowedAt(-5, 5)).toBe(false);
    expect(field.isShadowedAt(2, -5)).toBe(true);
    Object.assign(sun, morningSun());
    expect(field.isShadowedAt(-5, 5)).toBe(true);
    expect(field.isShadowedAt(2, -5)).toBe(false);
    // 影の長さ（20m × 長さ）より遠くは影の外
    expect(field.isShadowedAt(-20 * sun.lengthPerMeter - 1, 5)).toBe(false);
  });

  it('濃さ 0（夜）では常に影の外', () => {
    const sun: SunState = { ...FIXED_SUN, strength: 0 };
    const field = createSunShadowField(casters, sun);
    expect(field.isShadowedAt(-2, -2)).toBe(false);
  });

  it('宙に浮いた板（高架の床版）は真下ではなく、高さ分ずれた位置だけが影', () => {
    const sun: SunState = { ...FIXED_SUN };
    const plate: Array<[number, number]> = [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ];
    const deck: ShadowCaster = { polygon: plate, height: 8, baseHeight: 8 };
    const field = createSunShadowField([deck], sun);
    expect(field.isShadowedAt(1, 1)).toBe(false);
    const off = 8 * SHADOW_LENGTH_PER_METER;
    expect(field.isShadowedAt(1 + SHADOW_DIR.x * off, 1 + SHADOW_DIR.y * off)).toBe(true);
  });

  it('格子の遠いセルにある背の高い建物の影も拾う', () => {
    const sun: SunState = { ...FIXED_SUN };
    const tall: ShadowCaster = { polygon: square, height: 200 };
    const field = createSunShadowField([tall], sun);
    const d = 150 * SHADOW_LENGTH_PER_METER;
    expect(field.isShadowedAt(5 + SHADOW_DIR.x * d, 5 + SHADOW_DIR.y * d)).toBe(true);
  });
});

describe('車両・人物の影は今の太陽を使う（§10.6）', () => {
  it('車両の投影影は太陽を渡すとその向き・長さへ伸びる', () => {
    const xs = new Float64Array(8);
    const ys = new Float64Array(8);
    const sun = morningSun();
    const n = fillOrientedBoxShadowPositions(xs, ys, 0, 0, 0, 4, 2, 0, 1.5, sun);
    let minX = Number.POSITIVE_INFINITY;
    for (let i = 0; i < n; i++) minX = Math.min(minX, xs[i]);
    expect(minX).toBeCloseTo(-2 + sun.dirX * sun.lengthPerMeter * 1.5, 6);
  });

  it('カラスの影のずれは太陽を渡すとその向き・長さ', () => {
    const sun = morningSun();
    const off = crowShadowOffset(10, { x: 0, y: 0 }, sun);
    expect(off.x).toBeCloseTo(sun.dirX * sun.lengthPerMeter * 10, 9);
    expect(off.y).toBeCloseTo(sun.dirY * sun.lengthPerMeter * 10, 9);
  });

  it('ドロップシャドウは向きと長さ（高さ 1m あたり）を受け取る', () => {
    const a = computeDropShadowOffset(0, 0, 2, 0, { x: -1, y: 0 }, 1.5);
    expect(a.x).toBeCloseTo(-(0.28 + 1.5 * 2), 9);
    expect(a.y).toBeCloseTo(0, 9);
  });
});
