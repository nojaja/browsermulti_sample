import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { ParkPadDescriptor, ProceduralBuildingDescriptor } from '../../../src/domain/index';
import { buildRooftopTriangles } from '../../../src/domain/placement/rooftopMesh';
import type { RooftopPlan, RoofSurfaceKind } from '../../../src/domain/placement/rooftopPlan';
import { drapeTriangle } from '../../../src/domain/terrain/terrainDrape';
import { buildTerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import {
  buildParkPadsMesh,
  buildPlazaPadsMesh,
  buildProceduralBuildingsMesh,
  buildProceduralBuildingsXrayCapsMesh,
  buildProceduralRoofsMesh,
} from '../../../src/map/geometry/ProceduralMeshBuilder';
import * as RoadDetail from '../../../src/map/shaders/RoadDetailShader';

/** 建物の層 */
type Layer = ProceduralBuildingDescriptor['layers'][number];

/**
 * 1 層だけの大きな建物
 * @param layer 層に付ける値
 * @param extra 建物に付ける値
 * @returns 建物
 */
function tower(
  layer: Partial<Layer> = {},
  extra: Partial<ProceduralBuildingDescriptor> = {},
): ProceduralBuildingDescriptor {
  return {
    kind: 'office_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x: 21,
    y: 34,
    w: 40,
    d: 36,
    baseZ: 2,
    facingRad: 0,
    colorHex: 0x336699,
    roofShape: 'flat_parapet',
    roofHeight: 1,
    roofColorHex: 0x996633,
    layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 9, height: 5, repeatY: 1, insetMeters: 0, ...layer }],
    collisionParts: [{ x: 21, y: 34, w: 40, d: 36 }],
    ...extra,
  };
}

/**
 * 属性の値を配列で取り出す
 * @param object メッシュ
 * @param name 属性名
 * @returns 値
 */
function values(object: THREE.Object3D | null, name: string): number[] {
  if (!(object instanceof THREE.Mesh)) throw new Error('メッシュが作られていない');
  return Array.from((object.geometry as THREE.BufferGeometry).getAttribute(name).array);
}

describe('建物の輪郭の角の加工', () => {
  /**
   * 壁の頂点の位置
   * @param b 建物
   * @returns 位置
   */
  const outline = (b: ProceduralBuildingDescriptor): number[] =>
    values(buildProceduralBuildingsMesh([b], null, null), 'position');
  /** 加工しない四角い 1 層（側面 4 枚と上面 4 枚）の値の数 */
  const plain = (4 * 6 + 4 * 3) * 3;

  it('土台より上の中層だけ角を加工し、最上層も同じ輪郭に揃える', () => {
    const mid = outline(tower());
    expect(mid.length).toBeGreaterThan(plain);
    expect(outline(tower({ role: 'crown', moduleId: 'crown_parapet' }))).toEqual(mid);
    expect(outline(tower({ zBottom: 2 }))).toHaveLength(plain);
  });

  it('駅の最上層・外装の無い層・小売りの足元は四角いままにする', () => {
    for (const b of [
      tower({ role: 'crown' }, { kind: 'station_complex' }),
      tower({ moduleId: 'mid_other' }),
      tower({ role: 'ground' }),
    ]) {
      expect(outline(b)).toHaveLength(plain);
    }
  });

  it('角を丸めた建物も加工し、折れ曲がった建物は加工しない', () => {
    /**
     * 土台より上と、土台と同じ高さでの頂点数の差
     * @param footprintShape 輪郭の種類
     * @returns 差
     */
    const added = (footprintShape: ProceduralBuildingDescriptor['footprintShape']): number =>
      outline(tower({}, { footprintShape })).length - outline(tower({ zBottom: 2 }, { footprintShape })).length;
    expect(added('box')).toBeGreaterThan(0);
    expect(added('rounded_barrel')).toBeGreaterThan(0);
    expect(added('tetromino_l')).toBe(0);
  });

  it('駅の壁は基準面からの高さを 0.5m 単位で 0〜255 に収めて持つ', () => {
    /**
     * 壁の階層番号
     * @param zBottom 層の下端
     * @returns 階層番号
     */
    const level = (zBottom: number): number => {
      const mesh = buildProceduralBuildingsMesh([tower({ zBottom }, { kind: 'station_complex' })], null, null);
      return values(mesh, 'facade')[3] >> 8;
    };
    expect([0, 2, 9, 129.5, 400].map(level)).toEqual([0, 0, 14, 255, 255]);
  });
});

describe('建物と屋根のマテリアル', () => {
  it('断面キャップと屋根は頂点の色で両面を描き、法線を持つ', () => {
    const caps = buildProceduralBuildingsXrayCapsMesh([tower({ zBottom: 2 })]);
    const roof = buildProceduralRoofsMesh([tower()], null, null);
    for (const mesh of [caps, roof]) {
      expect(mesh?.material).toMatchObject({ vertexColors: true, side: THREE.DoubleSide });
      expect(values(mesh, 'normal').some((v) => v !== 0)).toBe(true);
    }
  });

  it('屋根には粒とむらを付け、きらめきは付けない', () => {
    const spy = vi.spyOn(RoadDetail, 'applyRoadDetail');
    for (const tex of [new THREE.Texture(), null]) {
      const mesh = buildProceduralRoofsMesh([tower()], null, tex);
      expect(mesh?.material).toMatchObject({ userData: { roadDetail: true } });
    }
    for (const [, options] of spy.mock.calls) {
      expect(options).toEqual({ grain: true, mottle: true, sparkle: false });
    }
    spy.mockRestore();
  });
});

describe('屋上の設備と防水面', () => {
  /**
   * 四角い屋上の計画
   * @param surface 防水面の種類
   * @param items 設備
   * @returns 屋上計画
   */
  const plan = (surface: RoofSurfaceKind, items: RooftopPlan['items'] = []): RooftopPlan => ({
    rings: [
      [
        [0, 0],
        [30, 0],
        [30, 20],
        [0, 20],
      ],
    ],
    z: 12,
    surface,
    surfaceColorHex: 0xccddee,
    roofColorHex: 0x804020,
    wallColorHex: 0x209040,
    items,
  });

  it('設備の三角形の位置と色をそのまま結合する', () => {
    const plans = [
      plan('sheet', [{ kind: 'penthouse', x: 9, y: 7, w: 5, d: 3, z: 12, h: 4, ring: 0, colorHex: 0x123456 }]),
    ];
    const tris = buildRooftopTriangles(plans, 996, { parapets: true, renderDetails: true });
    const count = tris.positions.length / 9;
    expect(count).toBeGreaterThan(10);
    const mesh = buildProceduralRoofsMesh([], null, null, { plans, triangleBudget: 1000, parapets: true });
    // 先頭の 4 枚は防水面
    const position = values(mesh, 'position').slice(4 * 9);
    expect(position).toEqual(Array.from(new Float32Array(tris.positions)));
    const color = values(mesh, 'color').slice(4 * 9);
    const expected = Array.from({ length: count * 9 }, (_, i) => tris.colors[Math.floor(i / 9) * 3 + (i % 3)]);
    expect(color).toEqual(Array.from(new Float32Array(expected)));
  });

  it('防水面の種類を頂点に持たせ、パラペットを描かなければ付けない', () => {
    /**
     * 防水面の頂点が持つ種類
     * @param surface 防水面の種類
     * @param parapets パラペットを描くか
     * @returns 種類の一覧
     */
    const code = (surface: RoofSurfaceKind, parapets?: boolean): number[] => {
      const mesh = buildProceduralRoofsMesh([], null, null, { plans: [plan(surface)], triangleBudget: 100, parapets });
      const detail = values(mesh, 'roofDetail').slice(0, 12 * 3);
      return [...new Set(detail.filter((_, i) => i % 3 === 2))];
    };
    expect((['sheet', 'concrete', 'urethane_gray', 'urethane_green'] as const).map((s) => code(s))).toEqual([
      [4],
      [5],
      [6],
      [6],
    ]);
    expect([code('sheet', true), code('sheet', false)]).toEqual([[4], [0]]);
  });
});

describe('地形に沿わせたパッド', () => {
  // 場所ごとに高さの違う 100m 四方の坂
  const surface = buildTerrainSurface({
    cells: Array.from({ length: 16 }, (_, i) => ({
      z: (i % 4) * 2 + Math.floor(i / 4) * 3,
      slopeEast: true,
      slopeSouth: true,
    })),
    chunksX: 1,
  });
  const pad: ParkPadDescriptor = { x: 20, y: 30, z: 5, w: 8, d: 6, colorHex: 0x4488cc };

  it('北西と南東を結ぶ対角線で分けて地形へ沿わせ、広場だけ 4m ごとの UV を持つ', () => {
    const expected: number[] = [];
    drapeTriangle(surface, [16, 27], [16, 33], [24, 33], 0.12, expected);
    drapeTriangle(surface, [16, 27], [24, 33], [24, 27], 0.12, expected);
    const plaza = buildPlazaPadsMesh([pad], null, surface);
    const park = buildParkPadsMesh([pad], surface);
    const position = Array.from(new Float32Array(expected));
    expect([values(plaza, 'position'), values(park, 'position')]).toEqual([position, position]);
    const uv = Array.from({ length: expected.length / 3 }, (_, i) => [
      expected[i * 3] / 4,
      expected[i * 3 + 2] / 4,
    ]).flat();
    expect(values(plaza, 'uv')).toEqual(Array.from(new Float32Array(uv)));
    expect(values(park, 'uv').every((v) => v === 0)).toBe(true);
  });
});
