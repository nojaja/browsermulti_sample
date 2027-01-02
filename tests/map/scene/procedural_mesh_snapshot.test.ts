import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { GrassClumpPlacement, ProceduralBuildingDescriptor } from '../../../src/domain/index';
import { IN_SHADOW_BRIGHTNESS, type ShadowField } from '../../../src/domain/placement/projectedShadow';
import type { RooftopPlan } from '../../../src/domain/placement/rooftopPlan';
import {
  type BuildingAtlasMeta,
  buildGrassClumpGroup,
  buildParkPadsMesh,
  buildPlazaPadsMesh,
  buildProceduralBuildingsMesh,
  buildProceduralBuildingsXrayCapsMesh,
  buildProceduralRoofsMesh,
  buildRetainingWallsMesh,
  buildWaterPadsMesh,
  buildWaterShoreCurvesMesh,
  type GrassSliceOptions,
} from '../../../src/map/geometry/ProceduralMeshBuilder';
import { describeVertices } from '../../helpers/rendering/meshText';
import { compileShader, VERTEX_SOURCE } from '../../helpers/rendering/shaderHarness';

/** 4 面と屋根・擁壁で異なる UV を持つアトラス */
const ATLAS: BuildingAtlasMeta = {
  atlasWidth: 100,
  atlasHeight: 100,
  modules: Object.fromEntries(
    ['mid_office', 'roof_tiles', 'crown_parapet', 'retaining_wall'].map((id, m) => {
      /**
       * 面ごとに少しずつずらした UV
       * @param k 面の番号
       * @returns UV 領域
       */
      const face = (k: number) => ({
        u0: m * 0.2 + k * 0.01,
        v0: m * 0.1 + k * 0.02,
        u1: m * 0.2 + k * 0.01 + 0.13,
        v1: m * 0.1 + k * 0.02 + 0.07,
      });
      return [id, { front: face(0), right: face(1), back: face(2), left: face(3) }];
    }),
  ),
};

/**
 * 寸法・位置がすべて異なる建物
 * @param extra 上書きする項目
 * @returns 建物記述子
 */
function building(extra: Partial<ProceduralBuildingDescriptor> = {}): ProceduralBuildingDescriptor {
  return {
    kind: 'office_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x: 21,
    y: 34,
    w: 10,
    d: 6,
    baseZ: 2,
    facingRad: 0,
    colorHex: 0x336699,
    roofShape: 'gable',
    roofHeight: 1.7,
    roofColorHex: 0x996633,
    layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 2, height: 5, repeatY: 1, insetMeters: 0 }],
    collisionParts: [{ x: 21, y: 34, w: 10, d: 6 }],
    ...extra,
  };
}

describe('建物の壁と屋根の頂点', () => {
  it.each([0, 1, 2, 3, -1])('向き %i × 90 度の建物は、面ごとの UV を回して割り当てる', (quarter) => {
    const mesh = buildProceduralBuildingsMesh([building({ facingRad: (quarter * Math.PI) / 2 })], ATLAS, null);
    expect(describeVertices(mesh)).toMatchSnapshot();
  });

  it('外装の無い層・袖看板・駅の壁を混ぜても、外装属性は対応する壁だけに付く', () => {
    const crown = { role: 'crown', moduleId: 'crown_parapet', zBottom: 7, height: 1, repeatY: 1, insetMeters: 0.5 };
    const mixed = building({
      layers: [...building().layers, crown as ProceduralBuildingDescriptor['layers'][number]],
      projectingSigns: [
        { x: 30, y: 40, zBottom: 3, height: 2, width: 3, depth: 1, angleRad: 0.4, colorHex: 0x112233 },
        { x: 10, y: 20, zBottom: 5, height: 1, width: 2, depth: 4, colorHex: 0x445566 },
      ],
    });
    const station = building({ kind: 'station_complex', x: 60, footprintShape: 'rounded_barrel', w: 30, d: 24 });
    expect(describeVertices(buildProceduralBuildingsMesh([mixed, station], ATLAS, null))).toMatchSnapshot();
  });

  it.each([false, true])('屋上の防水面の指定が %s のとき、陸屋根の最上層だけ上面の色を変える', (roofFinish) => {
    const buildings = [building({ roofShape: 'flat_parapet' }), building({ x: 50, roofShape: 'gable' })];
    const rows = describeVertices(buildProceduralBuildingsMesh(buildings, ATLAS, null, { roofFinish }));
    expect(rows.filter((_, i) => i % 36 >= 24)).toMatchSnapshot();
  });

  it.each(['gable', 'hip', 'shed', 'flat_parapet', 'stepped_crown'] as const)('屋根 %s', (roofShape) => {
    expect(describeVertices(buildProceduralRoofsMesh([building({ roofShape })], ATLAS, null))).toMatchSnapshot();
  });

  it('層の無い建物の屋根は基準標高に置く', () => {
    const rows = describeVertices(buildProceduralRoofsMesh([building({ layers: [] })], ATLAS, null));
    expect(rows[0]).toContain('p(16 2 37)');
  });

  it('屋上設備を描くときは、小箱を省き、塔屋の箱と防水面を三角形の上限まで積む', () => {
    /**
     * 三角形の屋上面 1 つと、面積の無い屋上面 1 つを持つ計画
     * @param surface 防水面の種類
     * @param size 一辺 [m]
     * @returns 屋上計画
     */
    const plan = (surface: RooftopPlan['surface'], size: number): RooftopPlan => ({
      rings: [
        [
          [0, 0],
          [size, 0],
        ],
        [
          [0, 0],
          [size, 0],
          [0, size],
        ],
      ],
      z: 12,
      surface,
      surfaceColorHex: 0xccddee,
      roofColorHex: 0x808080,
      wallColorHex: 0x909090,
      items: [],
    });
    const plans = [plan('sheet', 3), plan('concrete', 5), plan('sheet', 7)];
    const flat = building({ roofShape: 'flat_parapet' });
    const crown = building({ roofShape: 'stepped_crown', x: 60 });
    /**
     * 上限を変えて屋根を作る
     * @param triangleBudget 三角形の上限
     * @param parapets パラペットを描くか
     * @returns 頂点ごとの文字列
     */
    const rowsWith = (triangleBudget: number, parapets?: boolean) =>
      describeVertices(buildProceduralRoofsMesh([flat, crown], ATLAS, null, { plans, triangleBudget, parapets }));
    expect(rowsWith(6, false)).toMatchSnapshot();
    expect(rowsWith(9, false)).toHaveLength(60 + 27);
    expect(rowsWith(8, false)).toHaveLength(60 + 18);
    expect(rowsWith(2, false)).toHaveLength(60);
    const mesh = buildProceduralRoofsMesh([], ATLAS, null, { plans, triangleBudget: 9 });
    expect(mesh?.name).toBe('proceduralRoofs');
    expect(mesh?.userData.rooftopShadows).toEqual([]);
    expect(buildProceduralRoofsMesh([], ATLAS, null)).toBeNull();
  });
});

describe('X-Ray の断面キャップ', () => {
  it('足元の多角形・当たり矩形・建物の寸法の順に輪郭を選び、頭の高さで閉じる', () => {
    const polygon: Array<[number, number]> = [
      [0, 0],
      [9, 0],
      [0, 7],
    ];
    const caps = [
      building({ footprintPolygon: polygon }),
      building({ footprintPolygon: polygon.slice(0, 2) }),
      building({ collisionParts: [], x: 80 }),
      building({
        x: 5,
        layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 2, height: 1.2, repeatY: 1, insetMeters: 0 }],
        collisionParts: [
          { x: 1, y: 2, w: 0.5, d: 4 },
          { x: 7, y: 8, w: 4, d: 0.5 },
        ],
      }),
    ];
    const mesh = buildProceduralBuildingsXrayCapsMesh(caps);
    expect(describeVertices(mesh)).toMatchSnapshot();
    expect(mesh?.userData).toMatchObject({ noSeeThrough: true, noOcclusion: true });
  });

  it('高さ 0.3m 以下の建物には作らない', () => {
    /**
     * 高さだけを変えた建物
     * @param height 高さ [m]
     * @returns 建物
     */
    const low = (height: number) =>
      building({ baseZ: 0, layers: [{ role: 'mid', moduleId: 'x', zBottom: 0, height, repeatY: 1, insetMeters: 0 }] });
    expect(buildProceduralBuildingsXrayCapsMesh([low(0.3)])).toBeNull();
    expect(buildProceduralBuildingsXrayCapsMesh([low(0.31)])).not.toBeNull();
  });
});

describe('地面のパッド・擁壁・岸辺', () => {
  const pad = { x: 20, y: 30, z: 5, w: 8, d: 6, colorHex: 0x4488cc };
  const sloped = { ...pad, x: 40, zNW: 1, zNE: 2, zSW: 3, zSE: 4 };

  it('四隅の標高と、広場だけ 4m ごとに繰り返す UV を持つ', () => {
    expect({
      park: describeVertices(buildParkPadsMesh([pad, sloped])),
      plaza: describeVertices(buildPlazaPadsMesh([pad, sloped], null)),
      water: describeVertices(buildWaterPadsMesh([pad])),
    }).toMatchSnapshot();
  });

  it('擁壁は足元を転ばせ、始点・終点の標高差と上端の柵を持つ', () => {
    const wall = { x0: 0, y0: 1, x1: 10, y1: 3, zBottom: 2, zTop: 6, batterX: 0.4, batterY: 0.7 };
    const rows = describeVertices(
      buildRetainingWallsMesh([wall, { ...wall, zBottom1: 3, zTop1: 8 }, { ...wall, noRail: true }], ATLAS, null),
    );
    expect(rows).toMatchSnapshot();
  });

  it('岸辺は S 字で水面へ下り、緑から水の色へ変わる', () => {
    const curve = { x0: 1, y0: 2, x1: 11, y1: 5, dirX: 0.6, dirY: 0.8, zLand: 3, zWater: 1, widthMeters: 4 };
    expect(describeVertices(buildWaterShoreCurvesMesh([curve]))).toMatchSnapshot();
    expect(buildWaterShoreCurvesMesh([])).toBeNull();
  });
});

describe('結合メッシュのマテリアル', () => {
  const pad = { x: 0, y: 0, z: 0, w: 1, d: 1, colorHex: 0xffffff };

  it('描画順の指定が違うパッドは別のマテリアルを使い、同じ指定なら共有する', () => {
    const park = buildParkPadsMesh([pad])?.material;
    const water = buildWaterPadsMesh([pad])?.material as THREE.MeshLambertMaterial;
    const wall = buildRetainingWallsMesh(
      [{ x0: 0, y0: 0, x1: 1, y1: 0, zBottom: 0, zTop: 1, batterX: 0, batterY: 0 }],
      null,
      null,
    )?.material as THREE.MeshLambertMaterial;
    expect(new Set([park, water, wall]).size).toBe(3);
    expect(buildParkPadsMesh([pad])?.material).toBe(park);
    expect(water).toMatchObject({ transparent: true, opacity: 0.86, polygonOffset: true, polygonOffsetFactor: -1 });
    expect(water.polygonOffsetUnits).toBe(-1);
    expect(wall).toMatchObject({ transparent: false, polygonOffset: true, polygonOffsetFactor: -1, map: null });
    expect(park).toMatchObject({ vertexColors: true, side: THREE.DoubleSide, polygonOffsetFactor: 1 });
  });

  it('テクスチャごとに共有し、屋根は壁と別のマテリアルにする', () => {
    const [a, b] = [new THREE.Texture(), new THREE.Texture()];
    /**
     * 壁のマテリアル
     * @param tex アトラス
     * @returns マテリアル
     */
    const wall = (tex: THREE.Texture | null) => buildProceduralBuildingsMesh([building()], ATLAS, tex)?.material;
    /**
     * 屋根のマテリアル
     * @param tex アトラス
     * @returns マテリアル
     */
    const roof = (tex: THREE.Texture | null) => buildProceduralRoofsMesh([building()], ATLAS, tex)?.material;
    for (const make of [wall, roof]) {
      expect(make(a)).toBe(make(a));
      expect(make(null)).toBe(make(null));
      expect(new Set([make(a), make(b), make(null)]).size).toBe(3);
      expect((make(a) as THREE.MeshLambertMaterial).map).toBe(a);
    }
    expect(roof(a)).not.toBe(wall(a));
    expect(roof(null)).not.toBe(wall(null));
    expect((wall(a) as THREE.Material).userData.windowGlow).toBe(true);
    expect((wall(null) as THREE.Material).userData.windowGlow).toBeUndefined();
  });
});

describe('草のシェル', () => {
  const opts: GrassSliceOptions = { sliceCount: 3, widthMeters: 2, heightMeters: 0.8 };
  const clumps = [
    { x: 1, y: 2, z: 3, scale: 1.5, scaleY: 0.5, rotationRad: 0.6 },
    { x: 9, y: 8, z: 7, scale: 2, rotationRad: 0 },
  ] as GrassClumpPlacement[];

  /**
   * 草の InstancedMesh を作る
   * @param tex 断面テクスチャ
   * @param extra 上書きする設定
   * @returns InstancedMesh
   */
  function grass(tex: THREE.Texture | null, extra: Partial<GrassSliceOptions> = {}): THREE.InstancedMesh {
    const group = buildGrassClumpGroup(clumps, tex, { ...opts, ...extra });
    if (!group) throw new Error('草が作られていない');
    return group.children[0] as THREE.InstancedMesh;
  }

  it('層ごとの高さ・断面・明るさ・揺れの重みを持ち、テクスチャが無ければ緑で塗る', () => {
    expect({
      textured: describeVertices(grass(new THREE.Texture())),
      plain: describeVertices(grass(null, { sliceCount: 1, textureSliceCount: 4 })),
      green: describeVertices(grass(null, { sliceCount: 2 })),
    }).toMatchSnapshot();
    const normal = grass(null).geometry.getAttribute('normal');
    expect(normal.array).toHaveLength(12 * 3);
    for (let i = 0; i < normal.count; i++) {
      expect([normal.getX(i), normal.getY(i), normal.getZ(i)]).toEqual([0, 1, 0]);
    }
  });

  it('株ごとの位置・向き・縦横の大きさと、影の中の明るさを持つ', () => {
    const shadowField = { isShadowedAt: vi.fn((x: number) => x === 9) } as unknown as ShadowField;
    const mesh = grass(null, { shadowField });
    const matrix = new THREE.Matrix4();
    mesh.getMatrixAt(0, matrix);
    const expected = new THREE.Matrix4().compose(
      new THREE.Vector3(1, 3, 2),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.6, 0)),
      new THREE.Vector3(1.5, 0.5, 1.5),
    );
    matrix.elements.forEach((v, i) => expect(v).toBeCloseTo(expected.elements[i], 5));
    mesh.getMatrixAt(1, matrix);
    expect(matrix.getMaxScaleOnAxis()).toBeCloseTo(2, 5);
    const colors = Array.from(mesh.instanceColor?.array ?? []);
    [1, 1, 1, ...Array.from({ length: 3 }, () => IN_SHADOW_BRIGHTNESS)].forEach((v, i) =>
      expect(colors[i]).toBeCloseTo(v, 5),
    );
    expect(mesh.instanceColor?.version).toBeGreaterThan(0);
    expect(mesh.instanceMatrix.version).toBeGreaterThan(0);
    expect(mesh.boundingSphere).not.toBeNull();
  });

  it('風のシェーダは経過時間と層の高さ比で揺らし、草のキーで 1 プログラムにまとめる', () => {
    const material = grass(null).material as THREE.MeshLambertMaterial;
    expect(material.customProgramCacheKey()).toBe('grass-shell');
    expect(material.alphaTest).toBe(0.35);
    const shader = compileShader(material);
    expect(shader.uniforms.uWindTime).toBe(material.userData.gpuWindUniform);
    expect(shader.vertexShader).not.toBe(VERTEX_SOURCE);
    expect(shader.vertexShader).toMatchSnapshot();
  });

  it('草が無い・層数が 0 以下なら作らない', () => {
    expect(buildGrassClumpGroup([], null, opts)).toBeNull();
    expect(buildGrassClumpGroup(clumps, null, { ...opts, sliceCount: 0 })).toBeNull();
    expect(buildGrassClumpGroup(clumps, null, { ...opts, sliceCount: 1 })).not.toBeNull();
  });
});
