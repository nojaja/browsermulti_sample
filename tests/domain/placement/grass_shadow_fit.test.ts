import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateGrassShellTexture } from '../../../scripts/building_atlas.mjs';
import { SHADOW_DIR, SHADOW_LENGTH_PER_METER } from '../../../src/domain/placement/projectedShadow';
import { GRASS_SHELL_LAYERS, GRASS_VISIBLE_SHAPE } from '../../../src/map/geometry/ProceduralMeshBuilder';
import { buildGrassShadowMesh, getVegetationShadowMaterial } from '../../../src/map/lighting/WorldShadowBuilder';
import { compileShader, FRAGMENT_SOURCE, VERTEX_SOURCE } from '../../helpers/rendering/shaderHarness';

/** 草の断面の 1 辺 [px] */
const SLICE_PX = 32;
/** 草の断面の枚数 */
const SLICES = 16;
/** 見えているとみなす画素数（葉先の 1 画素だけの断面は数えない） */
const MIN_VISIBLE_PIXELS = 20;

/** 1 枚の断面で、葉が描かれている範囲（板の中心を原点、板の幅を 1 とする） */
interface SliceBounds {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/**
 * 断面で葉が描かれている範囲を測る
 * @param png 断面を横に並べた画像
 * @param slice 断面の番号
 * @returns 範囲（ほぼ空の断面は null）
 */
function measureSlice(png: PNG, slice: number): SliceBounds | null {
  const xs: number[] = [];
  const zs: number[] = [];
  for (let i = 0; i < SLICE_PX * SLICE_PX; i++) {
    const [px, py] = [i % SLICE_PX, Math.floor(i / SLICE_PX)];
    if (png.data[(py * png.width + slice * SLICE_PX + px) * 4 + 3] < 128) continue;
    xs.push(px);
    zs.push(py);
  }
  if (xs.length < MIN_VISIBLE_PIXELS) return null;
  return {
    x0: Math.min(...xs) / SLICE_PX - 0.5,
    x1: (Math.max(...xs) + 1) / SLICE_PX - 0.5,
    z0: Math.min(...zs) / SLICE_PX - 0.5,
    z1: (Math.max(...zs) + 1) / SLICE_PX - 0.5,
  };
}

describe('草の影を、見えている草に合わせる', () => {
  const dir = mkdtempSync(join(tmpdir(), 'grass-shell-'));
  let png: PNG;

  beforeAll(() => {
    generateGrassShellTexture(dir);
    png = PNG.sync.read(readFileSync(join(dir, 'terrain', 'grass_shells.png')));
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('見えている草の範囲と高さは、草の断面の画像と合う', () => {
    const layers = Array.from({ length: GRASS_SHELL_LAYERS }, (_, l) => l / (GRASS_SHELL_LAYERS - 1));
    const visible = layers.flatMap((t) => {
      const bounds = measureSlice(png, Math.round(t * (SLICES - 1)));
      return bounds ? [{ t, bounds }] : [];
    });
    const { centerX, centerZ, diameter, topRatio } = GRASS_VISIBLE_SHAPE;
    const { x0, x1, z0, z1 } = visible[0].bounds;
    expect(Math.abs(centerX - (x0 + x1) / 2)).toBeLessThan(0.03);
    expect(Math.abs(centerZ - (z0 + z1) / 2)).toBeLessThan(0.03);
    expect(Math.abs(diameter - (x1 - x0 + z1 - z0) / 2)).toBeLessThan(0.05);
    expect(topRatio).toBeCloseTo(0.05 + visible[visible.length - 1].t * 0.95, 6);
  });

  it.each([0, 0.7, Math.PI / 2, 4])(
    '影の円は、向き %f の草の見えている部分の真下から太陽と反対へずれる',
    (rotationRad) => {
      const mesh = buildGrassShadowMesh([{ x: 20, y: 30, z: 2, rotationRad, scale: 1.5, scaleY: 2 }], 1.4, 0.65);
      const m = new THREE.Matrix4();
      mesh?.getMatrixAt(0, m);
      const { centerX, centerZ, diameter, topRatio } = GRASS_VISIBLE_SHAPE;
      // 草本体（buildGrassClumpGroup）と同じ変換で、見えている部分の中心を求める
      const center = new THREE.Vector3(centerX * 1.4, 0, centerZ * 1.4).applyMatrix4(
        new THREE.Matrix4().compose(
          new THREE.Vector3(20, 2, 30),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotationRad, 0)),
          new THREE.Vector3(1.5, 2, 1.5),
        ),
      );
      const shift = 0.65 * 2 * topRatio * SHADOW_LENGTH_PER_METER;
      const p = new THREE.Vector3().setFromMatrixPosition(m);
      expect(p.x).toBeCloseTo(center.x + SHADOW_DIR.x * shift, 5);
      expect(p.z).toBeCloseTo(center.z + SHADOW_DIR.y * shift, 5);
      expect(new THREE.Vector3().setFromMatrixScale(m).x).toBeCloseTo(1.4 * 1.5 * diameter, 5);
    },
  );

  it('円の縁の半透明を残さず、切り抜いた後は一定の濃さにする（重なりに縁の線を出さない）', () => {
    const source = FRAGMENT_SOURCE.replace('#include <color_fragment>', '#include <alphatest_fragment>');
    const { fragmentShader } = compileShader(getVegetationShadowMaterial(), VERTEX_SOURCE, source);
    const cut = fragmentShader.indexOf('#include <alphatest_fragment>');
    const flat = fragmentShader.indexOf('diffuseColor.a = opacity;');
    expect(cut).toBeGreaterThan(-1);
    expect(flat).toBeGreaterThan(cut);
    expect(fragmentShader.indexOf('#include <opaque_fragment>')).toBeGreaterThan(flat);
  });
});
