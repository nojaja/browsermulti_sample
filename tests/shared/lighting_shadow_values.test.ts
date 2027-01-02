import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type CityMapData, generateCityMap, TileType } from '../../src/map/MapData';
import {
  applyHeightHaze,
  computeBuildingLidShading,
  computeDropShadowOffset,
  computeHeightHazeRange,
  computeVehicleContactAoTransform,
  getTimeOfDayPalette,
  isLightOccludedByBuilding,
  lerpTimeOfDayPalette,
  quantizeLightBand,
  RENDER_LAYERS,
  type TimeOfDayPalette,
} from '../../src/shared/LightingShadowSystem';

const TILE = 4;
const base = generateCityMap('shibuya');

/** 試験用マップへ置く建物（タイル座標と高さ） */
interface TestBuilding {
  x: number;
  y: number;
  h: number;
  baseZ?: number;
}

/**
 * 道路だけの小さなマップへ、指定の建物を置く
 * @param width 横のタイル数
 * @param height 縦のタイル数
 * @param buildings 建物
 * @returns 都市マップ
 */
function mapWith(width: number, height: number, buildings: TestBuilding[]): CityMapData {
  const size = width * height;
  const map: CityMapData = {
    ...base,
    width,
    height,
    tileSize: TILE,
    tiles: new Uint8Array(size).fill(TileType.ROAD),
    heights: new Uint8Array(size),
    baseElevations: new Uint8Array(size),
  };
  for (const b of buildings) {
    const i = b.y * width + b.x;
    map.tiles[i] = TileType.BUILDING;
    map.heights[i] = b.h;
    map.baseElevations[i] = b.baseZ ?? 0;
  }
  return map;
}

/**
 * 1 行分の陰影レベルを取り出す
 * @param map 都市マップ
 * @param row 行
 * @param sun 太陽の向き
 * @param sun.x X 成分
 * @param sun.y Y 成分
 * @returns 陰影レベル
 */
function shadeRow(map: CityMapData, row: number, sun: { x: number; y: number }): number[] {
  return Array.from(computeBuildingLidShading(map, sun).subarray(row * map.width, (row + 1) * map.width));
}

const EAST = { x: 1, y: 0 };
const NO_SHADE = [0, 0, 0, 0, 0, 0, 0, 0, 0];

describe('建物の陰影レベル', () => {
  it('建物から離れるほど 3・2・1・1 と弱まり、高さが距離の 1.5 倍に足りない所と建物自身は 0', () => {
    expect(shadeRow(mapWith(9, 3, [{ x: 2, y: 1, h: 6 }]), 1, EAST)).toEqual([0, 0, 0, 3, 2, 1, 1, 0, 0]);
    expect(shadeRow(mapWith(9, 3, [{ x: 2, y: 1, h: 5, baseZ: 1 }]), 1, EAST)).toEqual([0, 0, 0, 3, 2, 1, 0, 0, 0]);
    expect(shadeRow(mapWith(9, 3, [{ x: 2, y: 1, h: 100 }]), 1, EAST)).toEqual([0, 0, 0, 3, 2, 1, 1, 0, 0]);
  });

  it('隣の行には影を落とさず、太陽の向きの長さには依らない', () => {
    const map = mapWith(9, 3, [{ x: 2, y: 1, h: 6 }]);
    expect(shadeRow(map, 0, EAST)).toEqual(NO_SHADE);
    expect(shadeRow(map, 2, EAST)).toEqual(NO_SHADE);
    expect(shadeRow(map, 1, { x: 0.2, y: 0 })).toEqual(shadeRow(map, 1, EAST));
    expect(shadeRow(map, 1, { x: 5, y: 0 })).toEqual(shadeRow(map, 1, EAST));
  });

  it('縦向きと斜め向きの太陽でも、太陽と反対側にある建物で陰る', () => {
    const column = computeBuildingLidShading(mapWith(3, 7, [{ x: 1, y: 1, h: 6 }]), { x: 0, y: 1 });
    expect([0, 1, 2, 3, 4, 5, 6].map((y) => column[y * 3 + 1])).toEqual([0, 0, 3, 2, 1, 1, 0]);
    // 斜めは 1 歩が 0.71 タイルなので、2 歩目までが隣、3 歩目が 2 つ先、4 歩目が 3 つ先になる
    const diagonalMap = mapWith(6, 6, [{ x: 1, y: 1, h: 6 }]);
    const diagonal = computeBuildingLidShading(diagonalMap);
    expect([2, 3, 4, 5].map((i) => diagonal[i * 6 + i])).toEqual([3, 1, 1, 0]);
    expect(computeBuildingLidShading(diagonalMap, { x: 3, y: 3 })).toEqual(diagonal);
  });

  it('土台の高さは半分だけ建物の高さに加わる', () => {
    expect(shadeRow(mapWith(9, 1, [{ x: 2, y: 0, h: 5, baseZ: 2 }]), 0, EAST)[6]).toBe(1);
    expect(shadeRow(mapWith(9, 1, [{ x: 2, y: 0, h: 5, baseZ: 1 }]), 0, EAST)[6]).toBe(0);
  });

  it('高い所にある道路は、陰を落とさない', () => {
    const map = mapWith(6, 1, []);
    map.baseElevations[1] = 8;
    expect(shadeRow(map, 0, EAST)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('複数の建物が並ぶ所では、いちばん強い陰を使う', () => {
    const both = [
      { x: 1, y: 0, h: 6 },
      { x: 3, y: 0, h: 6 },
    ];
    expect(shadeRow(mapWith(6, 1, both), 0, EAST)).toEqual([0, 0, 3, 0, 3, 2]);
    // 手前の低い建物は陰にならないが、その奥の高い建物は調べる
    const lowFront = [
      { x: 1, y: 0, h: 6 },
      { x: 2, y: 0, h: 1 },
    ];
    expect(shadeRow(mapWith(6, 1, lowFront), 0, EAST)).toEqual([0, 0, 0, 2, 1, 1]);
  });

  it('マップの端では、反対の端の建物を見ない', () => {
    expect(shadeRow(mapWith(4, 3, [{ x: 3, y: 0, h: 6 }]), 1, EAST)).toEqual([0, 0, 0, 0]);
    expect(shadeRow(mapWith(4, 3, [{ x: 0, y: 2, h: 6 }]), 1, { x: -1, y: 0 })).toEqual([0, 0, 0, 0]);
    // 端のタイルの建物は調べる
    expect(shadeRow(mapWith(4, 1, [{ x: 0, y: 0, h: 6 }]), 0, EAST)).toEqual([0, 3, 2, 1]);
    expect(shadeRow(mapWith(4, 1, [{ x: 3, y: 0, h: 6 }]), 0, { x: -1, y: 0 })).toEqual([1, 2, 3, 0]);
  });

  it('太陽の向きが無いときは、どこも陰らない', () => {
    const levels = computeBuildingLidShading(mapWith(5, 5, [{ x: 2, y: 2, h: 9 }]), { x: 0, y: 0 });
    expect(levels).toEqual(new Uint8Array(25));
  });
});

describe('建物による光の遮り', () => {
  const map = mapWith(10, 10, [{ x: 4, y: 4, h: 9 }]);

  it('線分の途中に建物があるときだけ遮る', () => {
    expect(isLightOccludedByBuilding(map, 10, 18, 30, 18)).toBe(true);
    expect(isLightOccludedByBuilding(map, 18, 30, 18, 10)).toBe(true);
    expect(isLightOccludedByBuilding(map, 10, 10, 26, 26)).toBe(true);
    expect(isLightOccludedByBuilding(map, 10, 14, 30, 14)).toBe(false);
    expect(isLightOccludedByBuilding(map, 10, 22, 30, 22)).toBe(false);
    expect(isLightOccludedByBuilding(map, 14, 10, 14, 30)).toBe(false);
  });

  it('光源と目標点そのものは調べず、0.1m 未満は遮らない', () => {
    expect(isLightOccludedByBuilding(map, 10, 18, 16.5, 18)).toBe(false);
    expect(isLightOccludedByBuilding(map, 19.5, 18, 21, 18)).toBe(false);
    expect(isLightOccludedByBuilding(map, 18, 18, 18.05, 18)).toBe(false);
    expect(isLightOccludedByBuilding(map, 17, 18, 19, 18)).toBe(true);
  });

  it('マップの外へ出る光は遮り、端のタイルの中までは通す', () => {
    expect(isLightOccludedByBuilding(map, 6, 2, -8, 2)).toBe(true);
    expect(isLightOccludedByBuilding(map, 2, 6, 2, -8)).toBe(true);
    expect(isLightOccludedByBuilding(map, 34, 2, 48, 2)).toBe(true);
    expect(isLightOccludedByBuilding(map, 2, 34, 2, 48)).toBe(true);
    // 途中の点が、すぐ外の 1 タイルにだけ入る
    expect(isLightOccludedByBuilding(map, 36, 2, 42, 2)).toBe(true);
    expect(isLightOccludedByBuilding(map, 2, 36, 2, 42)).toBe(true);
    expect(isLightOccludedByBuilding(map, 6, 1, 0.1, 1)).toBe(false);
    expect(isLightOccludedByBuilding(map, 1, 6, 1, 0.1)).toBe(false);
    expect(isLightOccludedByBuilding(map, 30, 38, 39.9, 39)).toBe(false);
    expect(isLightOccludedByBuilding(map, 38, 30, 39, 39.9)).toBe(false);
  });
});

describe('影の位置と光の段階', () => {
  it('影は太陽の向きへ 0.28m ＋ 高さ × 長さだけずれ、地面のすぐ上に置く', () => {
    const sun = { x: 0.6, y: -0.8 };
    const lifted = computeDropShadowOffset(10, 20, 5, 1, sun, 0.5);
    expect(lifted.x).toBeCloseTo(10 + 0.6 * 2.28, 9);
    expect(lifted.y).toBeCloseTo(20 - 0.8 * 2.28, 9);
    expect(lifted.groundY).toBeCloseTo(1.08, 9);
    // 地面より下にあっても、影は近づかない
    const sunk = computeDropShadowOffset(10, 20, -3, 1, sun, 0.5);
    expect(sunk.x).toBeCloseTo(10 + 0.6 * 0.28, 9);
    expect(computeDropShadowOffset(10, 20, 2)).toEqual(computeDropShadowOffset(10, 20, 2, 0));
  });

  it('光の強さは 0.8 乗してから 6 段階へ切り上げ、範囲外は 0 と 1 に収める', () => {
    expect([0.1, 0.2, 0.5, 0.9].map((v) => Math.round(quantizeLightBand(v) * 6))).toEqual([1, 2, 4, 6]);
    expect(quantizeLightBand(0.5)).toBeCloseTo(4 / 6, 9);
    expect([-1, 0, 1, 5].map(quantizeLightBand)).toEqual([0, 0, 1, 1]);
  });

  it('車の接地の暗がりは車体の真下で、車体より 1 割大きい', () => {
    const ao = computeVehicleContactAoTransform(3, 7, 0.5, 4, 2, 1);
    expect(ao).toMatchObject({ x: 3, z: 7, rotationY: -0.5 });
    expect(ao.y).toBeCloseTo(1.08, 9);
    expect(ao.scaleX).toBeCloseTo(4.4, 9);
    expect(ao.scaleZ).toBeCloseTo(2.2, 9);
  });

  it('描画の重なり順と高さは、地面・線・影・車・人・演出の順', () => {
    const { TERRAIN, DECAL, SHADOW, VEHICLE, PED, VFX } = RENDER_LAYERS;
    const layers = [TERRAIN, DECAL, SHADOW, VEHICLE, PED, VFX];
    expect(layers.map((l) => l.yOffset)).toEqual([0, 0.04, 0.08, 0.12, 0.16, 0.25]);
    expect(layers.map((l) => l.renderOrder)).toEqual([1, 2, 3, 4, 5, 8]);
  });
});

describe('時間帯の色と霧', () => {
  const noon = getTimeOfDayPalette('noon');
  const night = getTimeOfDayPalette('night');

  /**
   * 書き込み先のパレットを作る
   * @returns 昼の写し
   */
  function target(): TimeOfDayPalette {
    return { ...noon, shadowTintRgb: [0, 0, 0] };
  }

  it('時間帯の名前どおりのパレットを返し、夕方と夜だけ前照灯を点ける', () => {
    const modes = ['noon', 'dusk', 'night'] as const;
    expect(modes.map((m) => getTimeOfDayPalette(m).mode)).toEqual(modes);
    expect(modes.map((m) => getTimeOfDayPalette(m).enableHeadlights)).toEqual([false, true, true]);
    // 影は青へ寄せる（赤 < 緑 < 青）
    for (const m of modes) {
      const [r, g, b] = getTimeOfDayPalette(m).shadowTintRgb;
      expect(r).toBeLessThan(g);
      expect(g).toBeLessThan(b);
    }
  });

  it('混ぜる割合 0 と 1 では元のパレットと同じになる', () => {
    expect(lerpTimeOfDayPalette(noon, night, 0, target())).toEqual(noon);
    const end = lerpTimeOfDayPalette(noon, night, 1, target());
    expect(end).toMatchObject({ mode: 'night', skyHex: night.skyHex, sunHex: night.sunHex, fogFar: night.fogFar });
    expect(end.sunIntensity).toBeCloseTo(night.sunIntensity, 9);
    expect(end.environmentIntensity).toBeCloseTo(night.environmentIntensity, 9);
  });

  it('途中の割合では数値と影の色を線形に混ぜ、時間帯と前照灯は近い方を取る', () => {
    const out = target();
    const tint = out.shadowTintRgb;
    expect(lerpTimeOfDayPalette(noon, night, 0.25, out)).toBe(out);
    expect(out.shadowTintRgb).toBe(tint);
    expect(out.fogNear).toBeCloseTo(115, 9);
    expect(out.hazeFarRatio).toBeCloseTo(5, 9);
    expect(tint[0]).toBeCloseTo(0.76 + (0.42 - 0.76) * 0.25, 9);
    expect(tint[2]).toBeCloseTo(0.94 + (0.62 - 0.94) * 0.25, 9);
    expect(out).toMatchObject({ mode: 'noon', enableHeadlights: false });
    expect(lerpTimeOfDayPalette(noon, night, 0.5, out)).toMatchObject({ mode: 'night', enableHeadlights: true });
  });

  it('霧はカメラ距離に比例し、1m より近い距離は 1m とみなす', () => {
    expect(computeHeightHazeRange(noon, 100, true)).toEqual({ near: 30, far: 400 });
    expect(computeHeightHazeRange(noon, 0.2, true)).toEqual({ near: 0.3, far: 4 });
    const fog = new THREE.Fog(0, 5, 6);
    applyHeightHaze(fog, noon, 100, true);
    expect([fog.near, fog.far]).toEqual([30, 400]);
    applyHeightHaze(fog, noon, 0.2, true);
    expect([fog.near, fog.far]).toEqual([0.3, 4]);
    applyHeightHaze(fog, noon, 100, false);
    expect([fog.near, fog.far]).toEqual([noon.fogNear, noon.fogFar]);
  });
});
