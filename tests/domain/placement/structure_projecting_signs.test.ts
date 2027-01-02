import { describe, expect, it } from 'vitest';
import { buildProjectingSigns } from '../../../src/domain/placement/structures/ProjectingSigns';
import type { ProceduralBuildingLayer, RoadSegmentRef } from '../../../src/domain/placement/structures/StructureTypes';

type Point = [number, number];

/** 壁に沿って手前・中央・奥に付けるハッシュ（看板はそれぞれ 1・2・2 枚） */
const NEAR = 0;
const CENTER = 2048;
const FAR = 4096;
/** 壁面から看板の中心までの距離 [m] */
const OUT = 0.32;
const EAST_ROAD: RoadSegmentRef = { x0: 20, y0: -50, x1: 20, y1: 50 };
const NORTH_ROAD: RoadSegmentRef = { x0: -50, y0: 20, x1: 50, y1: 20 };

/**
 * 建物の層を作る
 * @param role 層の役割
 * @param zBottom 底の高さ
 * @param height 高さ
 * @param insetMeters 壁を内側へ寄せる量
 * @returns 層
 */
function layer(
  role: ProceduralBuildingLayer['role'],
  zBottom: number,
  height: number,
  insetMeters = 0,
): ProceduralBuildingLayer {
  return { role, moduleId: 'm', zBottom, height, repeatY: 1, insetMeters };
}

/** 建物の条件 */
interface SignCase {
  hash?: number;
  facing?: number;
  kind?: Parameters<typeof buildProjectingSigns>[5];
  layers?: ProceduralBuildingLayer[];
  roads?: RoadSegmentRef[];
  polygon?: Point[];
  parts?: Array<{ x: number; y: number; w: number; d: number }>;
}

/**
 * 原点にある幅 20m・奥行 10m の建物の看板を作る
 * @param c 建物の条件
 * @returns 看板
 */
function signsOf(c: SignCase) {
  const {
    hash = CENTER,
    facing = 0,
    kind = 'office_building',
    layers = [layer('lower', 4, 6)],
    roads = [EAST_ROAD],
  } = c;
  return buildProjectingSigns(0, 0, 20, 10, facing, kind, layers, hash, roads, c.polygon, c.parts);
}

/**
 * 看板の位置と向きを確かめる
 * @param c 建物の条件
 * @param x 期待する X
 * @param y 期待する Y
 * @param angle 期待する向き [rad]
 */
function expectAnchor(c: SignCase, x: number, y: number, angle: number): void {
  const signs = signsOf(c) ?? [];
  expect(signs.length).toBeGreaterThan(0);
  for (const sign of signs) {
    expect(sign.x).toBeCloseTo(x, 9);
    expect(sign.y).toBeCloseTo(y, 9);
    expect(sign.angleRad).toBeCloseTo(angle, 9);
  }
}

/**
 * 原点を中心とする長方形の敷地
 * @param w 幅
 * @param d 奥行
 * @returns 反時計回りの頂点
 */
function rect(w: number, d: number): Point[] {
  return [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ];
}

/**
 * 1 辺 10.1m（基準の矩形だけ 10m）の矩形パーツ
 * @param x 中心 X
 * @param y 中心 Y
 * @returns 矩形
 */
function rectPart(x: number, y: number): { x: number; y: number; w: number; d: number } {
  const size = x === 0 && y === 0 ? 10 : 10.1;
  return { x, y, w: size, d: size };
}

describe('袖看板の枚数・高さ・色', () => {
  it('低層階の床から 25cm 上に、25cm の間を空けて縦に並べる', () => {
    const signs = signsOf({ hash: CENTER }) ?? [];
    expect(signs).toHaveLength(2);
    expect(signs[0]).toMatchObject({ zBottom: 4.25, height: 1.35, width: 1, depth: 0.28, colorHex: 0xf59e0b });
    expect(signs[1].zBottom).toBeCloseTo(5.85, 9);
    expect(signs[1].colorHex).toBe(0xe2e8f0);
  });

  it('低層階が無ければ、1 階の天井の上に付ける', () => {
    expect(signsOf({ layers: [layer('ground', 1, 5)] })?.[0].zBottom).toBeCloseTo(6.25, 9);
  });

  it.each([
    [NEAR, 1],
    [CENTER, 2],
    [3072, 3],
  ])('ハッシュ %i では %i 枚', (hash, count) => {
    expect(signsOf({ hash })).toHaveLength(count);
  });
});

describe('袖看板の色', () => {
  it('ハッシュの別々の桁から、枚数分の色を選ぶ', () => {
    // 3072 >> 4 = 192、>> 7 = 24、>> 10 = 3 を 6 色で割った余り 0・0・3
    expect(signsOf({ hash: 3072 })?.map((s) => s.colorHex)).toEqual([0xef4444, 0xef4444, 0x10b981]);
  });
});

describe('袖看板を付けない建物', () => {
  it.each<[string, SignCase]>([
    ['戸建て', { kind: 'detached_house' }],
    ['倉庫', { kind: 'warehouse' }],
    ['1 階も低層階も無い', { layers: [layer('mid', 0, 5)] }],
    ['抽選に外れた', { hash: 1024 }],
    ['道路が無い', { roads: [] }],
    ['道路が建物の端から 18m より遠い', { roads: [{ ...EAST_ROAD, x0: 28.1, x1: 28.1 }] }],
  ])('%s', (_label, c) => {
    expect(signsOf(c)).toBeUndefined();
  });

  it('道路がちょうど 18m 先なら付ける', () => {
    expect(signsOf({ roads: [{ ...EAST_ROAD, x0: 28, x1: 28 }] })).toHaveLength(2);
  });
});

describe('箱形の建物の看板の位置', () => {
  it.each([
    ['東', 0, NEAR, 10 + OUT, -1.5],
    ['東', 0, CENTER, 10 + OUT, 0],
    ['東', 0, FAR, 10 + OUT, 1.5],
    ['北', Math.PI / 2, NEAR, -3, 5 + OUT],
    ['北', Math.PI / 2, FAR, 3, 5 + OUT],
    ['西', Math.PI, FAR, -10 - OUT, 1.5],
    ['南', -Math.PI / 2, FAR, 3, -5 - OUT],
  ])('%s向き（%f rad、ハッシュ %i）', (_label, facing, hash, x, y) => {
    expectAnchor({ facing, hash }, x, y, facing);
  });

  it('壁が内側へ寄っていれば、看板も寄せる', () => {
    expectAnchor({ layers: [layer('lower', 4, 6, 1)] }, 9 + OUT, 0, 0);
  });
});

describe('多角形の敷地の看板の位置', () => {
  it.each([
    ['反時計回り', rect(20, 10)],
    ['時計回り', rect(20, 10).reverse()],
  ])('建物の向きによらず、道路に最も近い壁に付ける（%s）', (_label, polygon) => {
    const facing = Math.PI;
    expectAnchor({ polygon, facing, hash: NEAR }, 10 + OUT, -1.5, 0);
    expectAnchor({ polygon, facing, hash: FAR }, 10 + OUT, 1.5, 0);
    expectAnchor({ polygon, facing, hash: NEAR, roads: [NORTH_ROAD] }, 1.5, 5 + OUT, Math.PI / 2);
  });

  it('短い壁では、端から 1.2m より外へずらさない', () => {
    expectAnchor({ polygon: rect(20, 3), hash: FAR }, 10 + OUT, 0.3, 0);
    expectAnchor({ polygon: rect(20, 1.5), hash: FAR }, 10 + OUT, 0, 0);
  });

  it('1.5m に満たない壁には付けず、次に近い壁に付ける', () => {
    expectAnchor({ polygon: rect(20, 1.4) }, 0, -0.7 - OUT, -Math.PI / 2);
  });

  it('付けられる壁が無ければ、箱形として扱う', () => {
    expectAnchor({ polygon: rect(1, 1), facing: Math.PI }, -10 - OUT, 0, Math.PI);
  });
});

describe('複数の矩形からなる建物の看板の位置', () => {
  it('ほかの矩形に隠れた壁を避け、道路に最も近い壁に付ける', () => {
    const parts = [
      { x: 0, y: 0, w: 10, d: 40 },
      { x: 10, y: 0, w: 10, d: 40 },
    ];
    // 道路は 2 つの矩形の継ぎ目 (5, 0) に最も近い
    const roads = [{ x0: 6, y0: 3, x1: 6, y1: 4 }];
    expectAnchor({ parts, roads, facing: Math.PI, hash: FAR }, 15 + OUT, 1.5, 0);
  });

  it.each<[string, RoadSegmentRef, number, number, number]>([
    ['東', EAST_ROAD, 5 + OUT, 0, 0],
    ['西', { ...EAST_ROAD, x0: -20, x1: -20 }, -5 - OUT, 0, Math.PI],
    ['北', NORTH_ROAD, 0, 4 + OUT, Math.PI / 2],
    ['南', { ...NORTH_ROAD, y0: -20, y1: -20 }, 0, -4 - OUT, -Math.PI / 2],
  ])('%sの道路に向ける', (_label, road, x, y, angle) => {
    expectAnchor({ parts: [{ x: 0, y: 0, w: 10, d: 8 }], roads: [road], facing: 0.1 }, x, y, angle);
  });

  it.each<[string, RoadSegmentRef, number, number, number]>([
    ['東', EAST_ROAD, 1.5 + OUT, 0.3, 0],
    ['西', { ...EAST_ROAD, x0: -20, x1: -20 }, -1.5 - OUT, -0.3, Math.PI],
    ['北', NORTH_ROAD, -0.3, 1.5 + OUT, Math.PI / 2],
    ['南', { ...NORTH_ROAD, y0: -20, y1: -20 }, 0.3, -1.5 - OUT, -Math.PI / 2],
  ])('幅 3m の%sの壁では、端から 1.2m までずらす', (_label, road, x, y, angle) => {
    expectAnchor({ parts: [{ x: 0, y: 0, w: 3, d: 3 }], roads: [road], hash: FAR }, x, y, angle);
  });

  it('奥行の方向でも、寄せた壁に付ける', () => {
    const layers = [layer('lower', 4, 6, 1)];
    expectAnchor({ layers, parts: [{ x: 0, y: 0, w: 10, d: 8 }], roads: [NORTH_ROAD] }, 0, 3 + OUT, Math.PI / 2);
  });

  it.each<[string, SignCase, number, number, number]>([
    [
      '北に 2m 空けて並ぶ矩形',
      { parts: [rectPart(0, 0), rectPart(0, 12)], roads: [{ x0: -1, y0: 5.4, x1: 1, y1: 5.4 }] },
      0,
      5 + OUT,
      Math.PI / 2,
    ],
    [
      '東に 2m 空けて並ぶ矩形',
      { parts: [rectPart(0, 0), rectPart(12, 0)], roads: [{ x0: 5.4, y0: -1, x1: 5.4, y1: 1 }] },
      5 + OUT,
      0,
      0,
    ],
    [
      '北の壁の中央に角の 5cm だけ掛かる矩形',
      { parts: [rectPart(0, 0), rectPart(5, 10)], roads: [{ x0: -1, y0: 5.4, x1: 0, y1: 5.4 }] },
      0,
      5 + OUT,
      Math.PI / 2,
    ],
    [
      '東の壁の中央に角の 5cm だけ掛かる矩形',
      { parts: [rectPart(0, 0), rectPart(10, 5)], roads: [{ x0: 5.4, y0: -1, x1: 5.4, y1: 0 }] },
      5 + OUT,
      0,
      0,
    ],
  ])('%sでは、壁は隠れない', (_label, c, x, y, angle) => {
    expectAnchor(c, x, y, angle);
  });

  it('壁を寄せても、矩形の幅は 1.2m 残す', () => {
    const layers = [layer('lower', 4, 6, 1)];
    expectAnchor({ layers, parts: [{ x: 0, y: 0, w: 2, d: 10 }], hash: FAR }, 0.6 + OUT, 1.5, 0);
  });
});
