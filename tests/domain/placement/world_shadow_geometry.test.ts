import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GrassClumpPlacement } from '../../../src/domain/index';
import { GLARE_FAR_FADE, glassGlareCorners, planGlassGlare } from '../../../src/domain/placement/glassGlare';
import { PARK_TREE_CANOPY_BASE, type ParkTreePlacement } from '../../../src/domain/placement/parkTrees';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';
import {
  FIXED_SHADOW_SUN,
  SHADOW_DIR,
  SHADOW_GROUND_OFFSET,
  SHADOW_LENGTH_PER_METER,
  type ShadowCaster,
} from '../../../src/domain/placement/projectedShadow';
import type { RooftopShadow } from '../../../src/domain/placement/rooftopMesh';
import { FIXED_SUN, MAX_SHADOW_LENGTH_PER_METER } from '../../../src/domain/vfx/sunPath';
import { GRASS_VISIBLE_SHAPE } from '../../../src/map/geometry/ProceduralMeshBuilder';
import { buildGlassGlareMesh } from '../../../src/map/lighting/GlassGlareMesh';
import { setShadowSun } from '../../../src/map/lighting/SunShadow';
import {
  buildFootprintAoMesh,
  buildGrassShadowMesh,
  buildParkTreeShadowMesh,
  buildRooftopShadowMesh,
  buildShadowCastersMesh,
  buildShadowTrianglesMesh,
  computeModelShadowCaster,
  type GroundHeightFn,
  getRooftopShadowMaterial,
  getVegetationShadowMaterial,
  getWorldShadowMaterial,
} from '../../../src/map/lighting/WorldShadowBuilder';

const TRIANGLE: Array<[number, number]> = [
  [0, 0],
  [10, 0],
  [0, 10],
];
/** 影をずらしうる最大の量（高さ 1m あたり） */
const MAX_SHIFT = MAX_SHADOW_LENGTH_PER_METER + SHADOW_LENGTH_PER_METER;

/**
 * メッシュが無ければ失敗させる
 * @param mesh メッシュ
 * @returns null でないメッシュ
 */
function must<T extends THREE.Mesh>(mesh: T | null): T {
  if (!mesh) throw new Error('メッシュが作られていない');
  return mesh;
}

/**
 * 頂点属性の値を配列で返す
 * @param mesh メッシュ
 * @param name 属性名
 * @returns 値の配列
 */
function attr(mesh: THREE.Mesh, name: string): number[] {
  return Array.from(mesh.geometry.getAttribute(name).array);
}

/**
 * 頂点だけから求めた境界球の半径
 * @param mesh メッシュ
 * @returns 半径
 */
function tightRadius(mesh: THREE.Mesh): number {
  const geo = new THREE.BufferGeometry().setAttribute('position', mesh.geometry.getAttribute('position'));
  geo.computeBoundingSphere();
  return geo.boundingSphere?.radius ?? Number.NaN;
}

/**
 * インスタンスの行列を位置・回転・大きさに分ける
 * @param mesh InstancedMesh
 * @param index インスタンス番号
 * @returns 行列と分解した値
 */
function instance(mesh: THREE.InstancedMesh, index = 0) {
  const matrix = new THREE.Matrix4();
  mesh.getMatrixAt(index, matrix);
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  matrix.decompose(position, quaternion, scale);
  return { matrix, position, scale };
}

/**
 * 円い影の板の頂点が、地面から何 m 浮いているかを列挙する
 * @param mesh InstancedMesh
 * @param groundAt 地面の高さ
 * @returns 浮き [m]
 */
function clearances(mesh: THREE.InstancedMesh, groundAt: GroundHeightFn): number[] {
  const { matrix } = instance(mesh);
  const pos = mesh.geometry.getAttribute('position');
  return Array.from({ length: pos.count }, (_, i) => {
    const p = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(matrix);
    return p.y - groundAt(p.x, p.z);
  });
}

/**
 * 草パッチ 1 つ
 * @param extra 上書きする項目
 * @returns 草パッチ
 */
function clump(extra: Partial<GrassClumpPlacement> = {}): GrassClumpPlacement {
  return { x: 20, y: 30, z: 2, rotationRad: 0, scale: 2, ...extra } as GrassClumpPlacement;
}

afterEach(() => setShadowSun(FIXED_SUN));

describe('影のマテリアル', () => {
  it('地面より手前へ寄せ、深度を書かない半透明で描く', () => {
    for (const material of [getWorldShadowMaterial(), getVegetationShadowMaterial(), getRooftopShadowMaterial()]) {
      expect(material).toMatchObject({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
        stencilWrite: true,
      });
    }
    const vegetation = getVegetationShadowMaterial();
    expect(vegetation.customProgramCacheKey()).toContain('|flatShadowAlpha|sunShadowSlope');
    expect(vegetation.userData.flatShadowAlphaAttached).toBe(true);
  });

  it('植物の影の円は、中心で不透明・半径上で半分・外側で透明になる', () => {
    const tex = getVegetationShadowMaterial().map as THREE.DataTexture;
    expect(tex.version).toBeGreaterThan(0);
    const { data, width } = tex.image as unknown as { data: Uint8Array; width: number };
    expect(width).toBe(32);
    /**
     * テクセルのアルファ
     * @param x X
     * @param y Y
     * @returns 0〜255
     */
    const alpha = (x: number, y: number) => data[(y * width + x) * 4 + 3];
    expect(alpha(16, 16)).toBe(255);
    expect(alpha(0, 0)).toBe(0);
    // 中心 15.5・半径 16 の端から 0.5 テクセル内側: 0.5 + (1 − 15.508/16) × 4 = 0.623
    expect(alpha(0, 15)).toBeGreaterThan(140);
    expect(alpha(0, 15)).toBeLessThan(180);
  });
});

describe('柱の影', () => {
  /**
   * 三角柱の影の期待値（足元 → 上端 → 側面の順の、頂点番号と高さ）
   * @param base 下端の高さ
   * @param top 上端の高さ
   * @returns [頂点番号, 高さ] の列
   */
  function prismOrder(base: number, top: number): Array<[number, number]> {
    const caps = [base, top].flatMap((h) => [0, 1, 2].map((k): [number, number] => [k, h]));
    const sides = [0, 1, 2].flatMap((i): Array<[number, number]> => {
      const j = (i + 1) % 3;
      return [
        [i, base],
        [j, base],
        [j, top],
        [i, base],
        [j, top],
        [i, top],
      ];
    });
    return [...caps, ...sides];
  }

  it('下端・上端・側面を高さ分だけ太陽と反対へずらし、落ちた位置の地面へ貼る', () => {
    /**
     * 斜めの地面
     * @param x X
     * @param y Y
     * @returns 高さ
     */
    const ground: GroundHeightFn = (x, y) => x * 0.1 + y * 0.01;
    const mesh = must(buildShadowCastersMesh([{ polygon: TRIANGLE, baseHeight: 2, height: 8 }], ground));
    const order = prismOrder(2, 8);
    expect(attr(mesh, 'shadowH')).toEqual(order.map(([, h]) => h));
    const expected = order.flatMap(([k, h]) => {
      const x = TRIANGLE[k][0] + SHADOW_DIR.x * h * SHADOW_LENGTH_PER_METER;
      const y = TRIANGLE[k][1] + SHADOW_DIR.y * h * SHADOW_LENGTH_PER_METER;
      return [x, ground(x, y) + SHADOW_GROUND_OFFSET, y];
    });
    const actual = attr(mesh, 'position');
    expect(actual).toHaveLength(expected.length);
    for (let i = 0; i < expected.length; i++) expect(actual[i]).toBeCloseTo(expected[i], 4);
    expect(mesh.geometry.boundingSphere?.radius).toBeCloseTo(tightRadius(mesh) + 8 * MAX_SHIFT, 4);
  });

  it('地面の高さは、足元と上端の角ごとに 1 度だけ調べる', () => {
    const groundAt = vi.fn((x: number, y: number) => x * 0.1 + y * 0.2);
    const square: Array<[number, number]> = [...TRIANGLE.slice(0, 2), [10, 10], [0, 10]];
    const casters = [square, TRIANGLE].map((polygon) => ({ polygon, height: 6 }));
    const mesh = must(buildShadowCastersMesh(casters, groundAt));
    expect(groundAt).toHaveBeenCalledTimes((4 + 3) * 2);
    expect(attr(mesh, 'shadowH')).toHaveLength(36 + 24);
  });

  it('頂点が 3 つ未満の足元は飛ばし、負の高さは 0 とみなす', () => {
    const line = { polygon: TRIANGLE.slice(0, 2), height: 5 } as ShadowCaster;
    expect(buildShadowCastersMesh([line], () => 0)).toBeNull();
    const sunk = must(buildShadowCastersMesh([line, { polygon: TRIANGLE, baseHeight: -3, height: -1 }], () => 0));
    expect(attr(sunk, 'shadowH')).toEqual(Array.from({ length: 24 }).fill(0));
  });

  it('高さを省略した三角形列は頂点数ぶんの 0 を持ち、境界球を広げない', () => {
    const mesh = must(buildShadowTrianglesMesh(new Float32Array([0, 0, 0, 4, 0, 0, 0, 0, 4])));
    expect(attr(mesh, 'shadowH')).toEqual([0, 0, 0]);
    expect(mesh.geometry.boundingSphere?.radius).toBeCloseTo(tightRadius(mesh), 6);
  });
});

describe('屋上の影', () => {
  /**
   * 屋上設備 1 つの影
   * @param extra 上書きする項目
   * @returns 屋上の影
   */
  function rooftop(extra: Partial<RooftopShadow> = {}): RooftopShadow {
    return {
      poly: TRIANGLE,
      z: 30,
      h: 3,
      clip: { cx: 1, cy: 2, hx: 3, hy: 4, ux: 0.6, uy: 0.8 },
      ...extra,
    } as RooftopShadow;
  }

  it('屋上面の高さに置き、全頂点へ自分の屋上の矩形を持たせる', () => {
    const second = rooftop({ z: 50, h: 1, clip: { cx: 9, cy: 8, hx: 7, hy: 6, ux: 1, uy: 0 } });
    const mesh = must(buildRooftopShadowMesh([rooftop(), second]));
    const count = 24;
    expect(mesh.name).toBe('rooftopShadows');
    expect(mesh.geometry.getAttribute('position').count).toBe(count * 2);
    const ys = attr(mesh, 'position').filter((_, i) => i % 3 === 1);
    for (let i = 0; i < ys.length; i++) expect(ys[i]).toBeCloseTo(i < count ? 30 : 50, 4);
    expect(attr(mesh, 'roofClip')).toEqual([
      ...Array.from({ length: count }).fill([1, 2, 3, 4]).flat(),
      ...Array.from({ length: count }).fill([9, 8, 7, 6]).flat(),
    ]);
    const axis = attr(mesh, 'roofAxis');
    expect(axis).toHaveLength(count * 2 * 2);
    expect(axis[0]).toBeCloseTo(0.6, 6);
    expect(axis[1]).toBeCloseTo(0.8, 6);
    expect(axis.slice(count * 2, count * 2 + 2)).toEqual([1, 0]);
    expect(mesh.geometry.boundingSphere?.radius).toBeCloseTo(tightRadius(mesh) + 3 * MAX_SHIFT, 3);
  });

  it('頂点が 3 つ未満の設備は飛ばし、残りが無ければメッシュを作らない', () => {
    const line = rooftop({ poly: TRIANGLE.slice(0, 2) });
    expect(buildRooftopShadowMesh([line])).toBeNull();
    expect(must(buildRooftopShadowMesh([line, rooftop()])).geometry.getAttribute('position').count).toBe(24);
  });
});

describe('足元の AO 帯', () => {
  it('頂点カラーの半透明で描き、頂点は落ちる位置の地面へ貼る', () => {
    const mesh = must(buildFootprintAoMesh([{ polygon: TRIANGLE, height: 5 }], (x, y) => x * 0.1 + y * 0.01));
    expect(mesh.material).toMatchObject({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -2,
    });
    expect((mesh.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xffffff);
    const pos = attr(mesh, 'position');
    expect(pos).toHaveLength(3 * 21 * 3);
    for (let i = 0; i < pos.length; i += 3) {
      expect(pos[i + 1]).toBeCloseTo(pos[i] * 0.1 + pos[i + 2] * 0.01 + SHADOW_GROUND_OFFSET, 4);
    }
    expect(mesh.geometry.boundingSphere?.radius).toBeGreaterThan(5);
  });

  it('同じ平面形は 1 度だけ描き、数字の並びが似ただけの別の平面形は両方描く', () => {
    const casters = [
      [0, 1, 10, 1, 5, 9],
      [0, 11, 0, 1, 5, 9],
      [0, 1, 10, 1, 5, 9],
    ].map(([ax, ay, bx, by, cx, cy]) => ({
      polygon: [
        [ax, ay],
        [bx, by],
        [cx, cy],
      ] as Array<[number, number]>,
      height: 5,
    }));
    expect(attr(must(buildFootprintAoMesh(casters, () => 0)), 'position')).toHaveLength(2 * 3 * 21 * 3);
  });
});

describe('植物の円い影', () => {
  it('地面の高さが分からなければ根元の高さに水平に置く', () => {
    const mesh = must(buildGrassShadowMesh([clump({ scaleY: 3 }), clump({ x: 0, y: 0, z: 0 })], 1.5, 0.5));
    const { position, scale } = instance(mesh);
    const { centerX, centerZ, diameter, topRatio } = GRASS_VISIBLE_SHAPE;
    const len = 0.5 * 3 * topRatio * SHADOW_LENGTH_PER_METER;
    expect(position.x).toBeCloseTo(20 + centerX * 3 + SHADOW_DIR.x * len, 5);
    expect(position.y).toBeCloseTo(2 + SHADOW_GROUND_OFFSET, 5);
    expect(position.z).toBeCloseTo(30 + centerZ * 3 + SHADOW_DIR.y * len, 5);
    expect(scale.x).toBeCloseTo(3 * diameter, 5);
    expect(scale.z).toBeCloseTo(3 * diameter, 5);
    expect(attr(mesh, 'shadowH')[0]).toBeCloseTo(1.5 * topRatio, 5);
    expect(attr(mesh, 'shadowH')[1]).toBeCloseTo(topRatio, 5);
    expect(attr(mesh, 'shadowSlope')).toEqual([0, 0, 0, 0]);
    expect(mesh.instanceMatrix.version).toBeGreaterThan(0);
    const normal = mesh.geometry.getAttribute('normal');
    expect(normal.getY(0)).toBeCloseTo(1, 6);
  });

  it('境界球は、最も高い植物が動きうる量だけ広げる', () => {
    const mesh = must(buildGrassShadowMesh([clump({ scaleY: 3 }), clump()], 1.5, 0.5));
    const radius = mesh.boundingSphere?.radius ?? Number.NaN;
    mesh.computeBoundingSphere();
    expect(radius).toBeCloseTo(
      (mesh.boundingSphere?.radius ?? Number.NaN) + 1.5 * GRASS_VISIBLE_SHAPE.topRatio * MAX_SHIFT,
      4,
    );
  });

  it('平らな斜面では、傾きを属性に持ち、板全体が斜面へ重なる', () => {
    /**
     * 斜面
     * @param x X
     * @param y Y
     * @returns 高さ
     */
    const slope: GroundHeightFn = (x, y) => 5 + x * 0.3 - y * 0.2;
    const mesh = must(buildGrassShadowMesh([clump()], 2, 0.5, undefined, slope));
    const [slopeX, slopeY] = attr(mesh, 'shadowSlope');
    expect(slopeX).toBeCloseTo(0.3, 5);
    expect(slopeY).toBeCloseTo(-0.2, 5);
    for (const c of clearances(mesh, slope)) {
      expect(c).toBeGreaterThan(SHADOW_GROUND_OFFSET - 1e-4);
      expect(c).toBeLessThan(SHADOW_GROUND_OFFSET + 0.05);
    }
  });

  it.each([
    ['谷', (x: number, y: number) => 0.2 * (x - 19) ** 2 + 0.3 * (y - 29) ** 2 + 0.4 * x - 0.3 * y],
    ['ねじれ', (x: number, y: number) => 0.25 * (x - 18) * (y - 31) + 0.2 * x],
    ['段差', (x: number, y: number) => (x + y * 0.5 > 34.6 ? 0.4 : 0)],
  ] as Array<[string, GroundHeightFn]>)(
    '%s では、どの頂点も地面へ潜らない最小の高さまで持ち上げる',
    (_label, ground) => {
      const mesh = must(buildGrassShadowMesh([clump()], 2, 0.5, undefined, ground));
      expect(Math.min(...clearances(mesh, ground))).toBeCloseTo(SHADOW_GROUND_OFFSET, 3);
    },
  );

  it('海面より低い斜面でも、2 つ目以降の影まで傾きと高さを合わせる', () => {
    /**
     * 低い所の斜面
     * @param x X
     * @param y Y
     * @returns 高さ
     */
    const low: GroundHeightFn = (x, y) => -50 + x * 0.3 - y * 0.2;
    const mesh = must(buildGrassShadowMesh([clump(), clump({ x: 60 }), clump({ y: 90 })], 2, 0.5, undefined, low));
    const slopes = attr(mesh, 'shadowSlope');
    for (const [i, v] of slopes.entries()) expect(v).toBeCloseTo(i % 2 === 0 ? 0.3 : -0.2, 4);
    for (const c of clearances(mesh, low)) expect(Math.abs(c - SHADOW_GROUND_OFFSET)).toBeLessThan(0.05);
  });

  it.each([-0.5, 0.5])('円の中ほど (%f) にだけある出っ張りの上へも持ち上げる', (at) => {
    const flat = must(buildGrassShadowMesh([clump()], 2, 0.5, undefined, () => 0));
    const { position, scale } = instance(flat);
    const [x, y] = [position.x + (at * scale.x) / 2, position.z + (at * scale.z) / 2];
    /**
     * 1 か所だけ出っ張った平地
     * @param px X
     * @param py Y
     * @returns 高さ
     */
    const bump: GroundHeightFn = (px, py) => (Math.hypot(px - x, py - y) < 0.05 ? 0.7 : 0);
    const mesh = must(buildGrassShadowMesh([clump()], 2, 0.5, undefined, bump));
    expect(instance(mesh).position.y).toBeCloseTo(0.7 + SHADOW_GROUND_OFFSET, 5);
  });

  it('公園の木は樹冠の中ほどの高さで影をずらし、樹冠よりわずかに小さい円にする', () => {
    const tree = { x: 5, y: 6, z: 1, height: 10, canopyRadius: 4 } as ParkTreePlacement;
    const mesh = must(buildParkTreeShadowMesh([tree]));
    const h = 10 * (PARK_TREE_CANOPY_BASE + (1 - PARK_TREE_CANOPY_BASE) * 0.35);
    expect(attr(mesh, 'shadowH')[0]).toBeCloseTo(h, 5);
    const { position, scale } = instance(mesh);
    expect(position.x).toBeCloseTo(5 + SHADOW_DIR.x * h * SHADOW_LENGTH_PER_METER, 4);
    expect(scale.x).toBeCloseTo(7.6, 5);
    expect(mesh.name).toBe('parkTreeShadow');
    expect(mesh.userData.noOcclusion).toBe(true);
    expect(buildParkTreeShadowMesh([])).toBeNull();
  });
});

describe('配置物の影を落とす物体', () => {
  it('外接箱の底面を一周し、設置面から上の高さだけを使う', () => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 6));
    box.position.set(10, 5, 20);
    expect(computeModelShadowCaster(box, 1)).toEqual({
      polygon: [
        [9, 17],
        [11, 17],
        [11, 23],
        [9, 23],
      ],
      height: 6,
    });
    expect(computeModelShadowCaster(box, 9).height).toBe(0);
  });
});

describe('窓ガラスの照り返しのメッシュ', () => {
  const office: ProceduralBuildingDescriptor = {
    kind: 'office_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x: 100,
    y: 100,
    w: 30,
    d: 20,
    baseZ: 0,
    facingRad: 0,
    colorHex: 0x94a3b8,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x64748b,
    layers: [
      { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
      { role: 'mid', moduleId: 'mid_office', zBottom: 4, height: 6.4, repeatY: 2, insetMeters: 0 },
    ],
    collisionParts: [{ x: 100, y: 100, w: 30, d: 20 }],
  };

  it('帯ごとに、壁の上の点・落ちる位置の地面・窓の高さ・壁の向き・縁の不透明度を 2 三角形で持つ', () => {
    /**
     * 斜めの地面
     * @param x X
     * @param y Y
     * @returns 高さ
     */
    const ground: GroundHeightFn = (x, y) => x * 0.1 + y * 0.01;
    const mesh = must(buildGlassGlareMesh([office], ground));
    const quads = planGlassGlare(office);
    expect(quads.length).toBeGreaterThan(4);
    const pos = attr(mesh, 'position');
    const color = attr(mesh, 'color');
    const glare = attr(mesh, 'glare');
    expect(pos).toHaveLength(quads.length * 18);
    quads.forEach((q, qi) => {
      const landed = glassGlareCorners(q, FIXED_SHADOW_SUN);
      expect(q.farOpacity).toBeCloseTo(q.opacity * GLARE_FAR_FADE, 9);
      // 隅 0・1 は壁側（下端）、2・3 は遠い側（上端）。0 と 3 が壁の始点、1 と 2 が終点に付く
      [0, 1, 2, 0, 2, 3].forEach((corner, i) => {
        const v = qi * 6 + i;
        const wall = q.wall[[0, 1, 1, 0][corner]];
        const near = corner <= 1;
        const [lx, ly] = landed[corner];
        const expected = [wall[0], ground(lx, ly) + SHADOW_GROUND_OFFSET + 0.02, wall[1]];
        expected.forEach((e, k) => expect(pos[v * 3 + k]).toBeCloseTo(e, 4));
        expect(color.slice(v * 4, v * 4 + 3)).toEqual([1, 1, 1]);
        expect(color[v * 4 + 3]).toBeCloseTo(near ? q.opacity : q.farOpacity, 6);
        [near ? q.z0 : q.z1, ...q.normal].forEach((e, k) => expect(glare[v * 3 + k]).toBeCloseTo(e, 5));
      });
    });
    const maxZ = Math.max(...quads.map((q) => q.z1));
    expect(mesh.geometry.boundingSphere?.radius).toBeCloseTo(tightRadius(mesh) + maxZ * MAX_SHADOW_LENGTH_PER_METER, 4);
    expect(mesh.name).toBe('glassGlare');
    expect(mesh.userData.noOcclusion).toBe(true);
  });
});
