import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { GrassClumpPlacement, ProceduralBuildingDescriptor } from '../../../src/domain/index';
import { buildParkPadsMesh, buildPlazaPadsMesh, buildWaterPadsMesh } from '../../../src/map/geometry/GroundPadMesh';
import {
  type BuildingAtlasMeta,
  buildGrassClumpGroup,
  buildProceduralBuildingsMesh,
  buildProceduralBuildingsXrayCapsMesh,
  buildProceduralRoofsMesh,
  buildRetainingWallsMesh,
  buildWaterShoreCurvesMesh,
} from '../../../src/map/geometry/ProceduralMeshBuilder';

/**
 * @param overrides 検証する建物情報
 * @returns 寸法と基準標高の異なる建物
 */
function makeBuilding(overrides: Partial<ProceduralBuildingDescriptor> = {}): ProceduralBuildingDescriptor {
  return {
    kind: 'office_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 1,
    by: 2,
    x: 12,
    y: 23,
    w: 8,
    d: 6,
    baseZ: 4,
    facingRad: 0,
    colorHex: 0xffffff,
    roofShape: 'gable',
    roofHeight: 3,
    roofColorHex: 0xffffff,
    layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 4, height: 6, repeatY: 2, insetMeters: 0 }],
    collisionParts: [],
    ...overrides,
  };
}

/**
 * @param mesh メッシュ生成結果
 * @param attribute 検証する頂点属性
 * @returns 属性の配列
 */
function attributeValues(mesh: THREE.Mesh | null, attribute: string): number[] {
  expect(mesh).toBeInstanceOf(THREE.Mesh);
  const buffer = mesh?.geometry.getAttribute(attribute);
  expect(buffer).toBeDefined();
  return Array.from(buffer?.array ?? []);
}

/**
 * @param mesh メッシュ生成結果
 * @returns XYZ を要素に持つ頂点配列
 */
function vertices(mesh: THREE.Mesh | null): number[][] {
  const position = attributeValues(mesh, 'position');
  return Array.from({ length: position.length / 3 }, (_, i) => position.slice(i * 3, i * 3 + 3));
}

const atlas: BuildingAtlasMeta = {
  atlasWidth: 128,
  atlasHeight: 32,
  modules: {
    mid_office: {
      front: { u0: 0, v0: 0.125, u1: 0.125, v1: 0.375 },
      right: { u0: 0.25, v0: 0.25, u1: 0.375, v1: 0.5 },
      back: { u0: 0.5, v0: 0.375, u1: 0.625, v1: 0.625 },
      left: { u0: 0.75, v0: 0.5, u1: 0.875, v1: 0.75 },
    },
  },
};

describe('建物の描画用ジオメトリ', () => {
  it('東西南北で異なる壁のUVを負の90度回転に合わせて割り当て、最上段だけを塞ぐ', () => {
    const mesh = buildProceduralBuildingsMesh([makeBuilding({ facingRad: -Math.PI / 2 })], atlas, null);
    const coords = vertices(mesh);
    expect(coords).toHaveLength(60);
    expect(coords[0][1]).toBe(4);
    expect(coords[24][1]).toBe(7);
    expect(coords.slice(48).every((v) => v[1] === 10)).toBe(true);
    expect(coords[48]).toEqual([12, 10, 23]);
    const uv = attributeValues(mesh, 'uv');
    expect([uv[0], uv[12], uv[24], uv[36]]).toEqual([0.25, 0.5, 0.75, 0]);
    expect(uv.slice(0, 6)).toEqual([0.25, 0.25, 0.375, 0.25, 0.375, 0.5]);
    expect(uv.slice(-6)).toEqual([0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(attributeValues(mesh, 'color').slice(-3)).toEqual(Array<number>(3).fill(Math.fround(0.9)));
  });

  it('斜め向きの袖看板は建物と独立した標高と向きで描画する', () => {
    const mesh = buildProceduralBuildingsMesh(
      [
        makeBuilding({
          layers: [],
          projectingSigns: [
            { x: 30, y: 40, zBottom: 9, height: 4, width: 6, depth: 2, angleRad: Math.PI / 2, colorHex: 0x0000ff },
          ],
        }),
      ],
      null,
      null,
    );
    const points = vertices(mesh);
    expect(points).toHaveLength(36);
    expect(points.slice(0, 6)).toEqual([
      [29, 9, 37],
      [29, 9, 43],
      [29, 13, 43],
      [29, 9, 37],
      [29, 13, 43],
      [29, 13, 37],
    ]);
    expect(points).toContainEqual([31, 13, 37]);
    expect(attributeValues(mesh, 'color').slice(-3)).toEqual([0, 0, 1]);
  });

  it.each([
    [
      'gable',
      18,
      [
        [8, 13, 23],
        [16, 13, 23],
      ],
    ],
    [
      'hip',
      30,
      [
        [10.4, 13, 24.2],
        [13.6, 13, 21.8],
      ],
    ],
    [
      'shed',
      18,
      [
        [8, 13, 20],
        [16, 13, 20],
      ],
    ],
    [
      'stepped_crown',
      60,
      [
        [11.875, 15.5, 23.125],
        [12.125, 15.5, 22.875],
      ],
    ],
    [
      'flat_parapet',
      30,
      [
        [9.8, 16, 24.35],
        [11.8, 16, 22.85],
      ],
    ],
  ] as const)('%s の屋根は形状固有の頂点と高さを持つ', (roofShape, vertexCount, highPoints) => {
    const mesh = buildProceduralRoofsMesh([makeBuilding({ roofShape })], atlas, null);
    const points = vertices(mesh);
    expect(mesh?.name).toBe('proceduralRoofs');
    expect(points).toHaveLength(vertexCount);
    expect(Math.min(...points.map((p) => p[1]))).toBe(10);
    for (const point of highPoints) expect(points).toContainEqual(point.map(Math.fround));
  });

  it('透過表示では当たり判定の部品ごとに断面を出し、低すぎる構造物は省く', () => {
    const building = makeBuilding({
      collisionParts: [
        { x: 12, y: 23, w: 8, d: 2 },
        { x: 16, y: 27, w: 2, d: 4 },
      ],
    });
    expect(buildProceduralBuildingsXrayCapsMesh([makeBuilding({ layers: [] })])).toBeNull();
    const cap = buildProceduralBuildingsXrayCapsMesh([building]);
    const coords = vertices(cap);
    expect(cap?.userData).toMatchObject({ noSeeThrough: true, noOcclusion: true });
    expect(coords).toHaveLength(24);
    expect(coords[0]).toEqual([12, Math.fround(5.85), 23]);
    expect(coords[12]).toEqual([16, Math.fround(5.85), 27]);
    expect(coords).toContainEqual([Math.fround(8.05), Math.fround(5.85), Math.fround(22.05)]);
    expect(attributeValues(cap, 'color').slice(0, 3)).toEqual(Array<number>(3).fill(Math.fround(0.85)));
  });
});

describe('地面・護岸メッシュの頂点属性', () => {
  const pad = { x: 10, y: 18, z: 3, w: 8, d: 4, zNW: 7, zSE: 0, zSW: 5, colorHex: 0x00ff00 };

  it('非平坦な広場は北西・南東の対角線を使い、タイルUVをワールド座標に合わせる', () => {
    const tex = new THREE.Texture();
    const plaza = buildPlazaPadsMesh([pad], tex);
    expect(vertices(plaza)).toEqual([
      [6, 7, 16],
      [6, 5, 20],
      [14, 0, 20],
      [6, 7, 16],
      [14, 0, 20],
      [14, 3, 16],
    ]);
    expect(attributeValues(plaza, 'uv')).toEqual([1.5, 5, 1.5, 4, 3.5, 4, 1.5, 5, 3.5, 4, 3.5, 5]);
    expect(attributeValues(plaza, 'color').slice(0, 3)).toEqual([0, 1, 0]);
    expect(plaza?.material).toMatchObject({
      map: tex,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    expect(buildPlazaPadsMesh([pad], tex)?.material).toBe(plaza?.material);
    expect(buildPlazaPadsMesh([pad], new THREE.Texture())?.material).not.toBe(plaza?.material);
    expect(buildParkPadsMesh([pad])?.material).toMatchObject({ map: null, vertexColors: true, side: THREE.DoubleSide });
    expect(buildWaterPadsMesh([pad])?.material).toMatchObject({
      transparent: true,
      opacity: 0.86,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  });

  it('擁壁の安全柵は下端の張り出しの影響を受けず、両端の高さに追従する', () => {
    const wall = buildRetainingWallsMesh(
      [{ x0: 2, x1: 10, y0: 7, y1: 5, zBottom: 1, zTop: 5, zTop1: 8, batterX: 0.5, batterY: -1 }],
      null,
      null,
    );
    const coords = vertices(wall);
    expect(coords).toHaveLength(12);
    expect(coords.slice(0, 3)).toEqual([
      [2.5, 1, 6],
      [10.5, 1, 4],
      [10, 8, 5],
    ]);
    expect(coords.slice(-3)).toEqual([
      [2, 5, 7],
      [10, Math.fround(8.65), 5],
      [2, Math.fround(5.65), 7],
    ]);
    expect(attributeValues(wall, 'color').slice(-3)).toEqual([0.75, 0.8, 0.85].map(Math.fround));
  });

  it('岸辺は4区画で陸面から水面へ高さと色を移行させる', () => {
    const shore = buildWaterShoreCurvesMesh([
      { x0: 2, x1: 11, y0: 5, y1: 8, dirX: 0.6, dirY: -0.8, zLand: 9, zWater: 1, widthMeters: 5 },
    ]);
    const coords = vertices(shore);
    expect(coords).toHaveLength(24);
    expect(coords[0]).toEqual([2, 9, 5]);
    expect(coords[1]).toEqual([11, 9, 8]);
    expect(coords[2]).toEqual([11.75, Math.fround(5 + Math.SQRT2 * 2), 7]);
    expect(coords[5]).toEqual([2.75, Math.fround(5 + Math.SQRT2 * 2), 4]);
    expect(coords[11]).toEqual([3.5, 5, 3]);
    expect(coords[17]).toEqual([4.25, Math.fround(5 - Math.SQRT2 * 2), 2]);
    expect(coords[23]).toEqual([5, 1, 1]);
    const col = attributeValues(shore, 'color');
    expect(col[0]).toBeGreaterThan(col[54]);
    expect(col[2]).toBeLessThan(col[56]);
    expect(shore?.material).toMatchObject({ vertexColors: true, side: THREE.DoubleSide });
  });
});

describe('草シェルの描画属性', () => {
  it('層の標高とUVを増やし、描画上限で残した草に位置・影・倍率を適用する', () => {
    const clumps: GrassClumpPlacement[] = Array.from({ length: 4 }, (_, i) => ({
      x: i + 4,
      y: i + 8,
      z: i * 2 + 1,
      rotationRad: Math.PI / 2,
      scale: 2,
      scaleY: 3,
    }));
    const shadow = vi.fn((x: number, y: number) => x === 6 && y === 10);
    const wind = { value: 8 };
    const group = buildGrassClumpGroup(
      clumps,
      new THREE.Texture(),
      {
        sliceCount: 3,
        widthMeters: 2,
        heightMeters: 4,
        textureSliceCount: 4,
        maxInstances: 2,
        shadowField: { polygonCount: 1, isShadowedAt: shadow },
      },
      wind,
    );
    const mesh = group?.children[0] as THREE.InstancedMesh;
    expect(group?.children).toEqual([mesh]);
    expect(group?.userData.gpuWindUniform).toBe(wind);
    expect(mesh.count).toBe(2);
    expect(attributeValues(mesh, 'aShellT')).toEqual([0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5, 1, 1, 1, 1]);
    expect(attributeValues(mesh, 'uv').slice(8, 16)).toEqual([0.5, 0, 0.75, 0, 0.75, 1, 0.5, 1]);
    expect(vertices(mesh)[0]).toEqual([-1, Math.fround(0.2), 1]);
    expect(vertices(mesh)[8]).toEqual([-1, 4, 1]);
    expect(attributeValues(mesh, 'normal').slice(-3)).toEqual([0, 1, 0]);
    expect(Array.from(mesh.geometry.index?.array ?? []).slice(-6)).toEqual([8, 9, 10, 8, 10, 11]);
    expect(shadow.mock.calls).toEqual([
      [4, 8],
      [6, 10],
    ]);
    expect(Array.from(mesh.instanceColor?.array ?? [])).toEqual([1, 1, 1, ...Array<number>(3).fill(Math.fround(0.55))]);
    const matrix = new THREE.Matrix4();
    mesh.getMatrixAt(1, matrix);
    expect(new THREE.Vector3().setFromMatrixPosition(matrix).toArray()).toEqual([6, 5, 10]);
    expect(new THREE.Vector3().setFromMatrixScale(matrix).toArray()).toEqual([
      expect.closeTo(Math.SQRT2 * 2),
      3,
      expect.closeTo(Math.SQRT2 * 2),
    ]);
    expect(clumps.map((c) => c.scale)).toEqual([2, 2, 2, 2]);
  });
});
