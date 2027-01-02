import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/index';
import { planRooftop } from '../../../src/domain/placement/rooftopPlan';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import {
  awningShopLight,
  billboardGlowQuad,
  entranceShopLight,
  type GlowQuad,
  poolQuad,
  windowSpillPools,
} from '../../../src/domain/vfx/nightLights';
import { GameRandom } from '../../../src/game-app/game/GameRandom';
import {
  buildNightGlowMesh,
  buildNightGlowMeshInSlices,
  collectNightGlowQuads,
  getNightGlowMaterial,
  setNightGlowStrength,
} from '../../../src/map/lighting/NightGlowMesh';
import { compileShader } from '../../helpers/rendering/shaderHarness';

/** 配置物の無いマップ */
const EMPTY = { objects: [] } as unknown as MapProject;

/**
 * 場所によって高さの違う地面
 * @param x X 座標
 * @param y Y 座標
 * @returns 高さ [m]
 */
const hilly = (x: number, y: number): number => x * 0.3 + y * 0.7;

/**
 * 商業ビル
 * @param extra 上書きする項目
 * @returns 建物記述子
 */
function building(extra: Partial<ProceduralBuildingDescriptor> = {}): ProceduralBuildingDescriptor {
  return {
    kind: 'commercial_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x: 21,
    y: 34,
    w: 16,
    d: 14,
    baseZ: 2,
    facingRad: 0,
    colorHex: 0x336699,
    roofShape: 'flat_parapet',
    roofHeight: 0,
    roofColorHex: 0x996633,
    layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 2, height: 15, repeatY: 5, insetMeters: 0 }],
    collisionParts: [{ x: 21, y: 34, w: 16, d: 14 }],
    ...extra,
  };
}

/** 斜めに置いた光だまり（どの辺も軸に揃わない） */
const TILTED: GlowQuad = {
  corners: [
    [10, 20, 50],
    [18, 22, 50],
    [16, 30, 50],
    [8, 28, 50],
  ],
  rgb: [1, 0.5, 0.25],
  pool: true,
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('光る板を集める', () => {
  it('1 階の明かりは、日除けを描くなら日除けの下、描かないなら扉から 1m 前の地面に置く', () => {
    const awnings = [{ x: 3, y: 4, angle: 0.4, width: 3, depth: 1, groundZ: 2 }] as never[];
    const entrances = [{ x: 30, y: 40, angle: 0.7, width: 1.5 }];
    const [under, front] = [true, false].map((underAwnings) =>
      collectNightGlowQuads(EMPTY, [], hilly, null, { shopFront: { awnings, entrances, underAwnings } }),
    );
    expect(under).toEqual(awningShopLight(awnings[0]));
    expect(front).toEqual(entranceShopLight(entrances[0], hilly(30 + Math.cos(0.7), 40 + Math.sin(0.7))));
  });

  it('こぼれ光は、地面から立つ部分の足元だけに置く', () => {
    const tower = building({
      layers: [
        ...building().layers,
        { ...building().layers[0], role: 'crown', zBottom: 17, height: 5, insetMeters: 2 },
      ],
    });
    const quads = collectNightGlowQuads(EMPTY, [tower], () => 2, null, { windowSpill: true });
    const ring = [
      [13, 27],
      [29, 27],
      [29, 41],
      [13, 41],
    ] as const;
    expect(quads).toHaveLength(windowSpillPools(ring, () => 2).length);
  });

  it('広告塔の光は商業ビルの広告塔の数だけ置き、ほかの建物・ほかの屋上設備には置かない', () => {
    const buildings = Array.from({ length: 60 }, (_, i) =>
      building({ x: 21 + i * 37, collisionParts: [{ x: 21 + i * 37, y: 34, w: 16, d: 14 }] }),
    );
    const items = buildings.flatMap((b) => planRooftop(b, { biome: 'shibuya_neon' })?.items ?? []);
    const billboards = items.filter((it) => it.kind === 'billboard');
    expect(billboards.length).toBeGreaterThan(0);
    expect(items.length).toBeGreaterThan(billboards.length);
    const quads = collectNightGlowQuads(
      EMPTY,
      buildings,
      () => 0,
      () => 'shibuya_neon',
    );
    expect(quads).toEqual(billboards.map((it) => billboardGlowQuad(it as never)));
    const offices = buildings.map((b) => ({ ...b, kind: 'office_building' as const }));
    expect(
      collectNightGlowQuads(
        EMPTY,
        offices,
        () => 0,
        () => 'shibuya_neon',
      ),
    ).toEqual([]);
  });
});

describe('光だまりを地面に沿わせる', () => {
  it('分割した板はどれも地面に埋もれず、必要な分だけ持ち上げる', () => {
    const random = new GameRandom(20261223);
    const waves = Array.from({ length: 4 }, () => [random.next() * 2, random.next() * 2, random.next() * 6]);
    /**
     * 不規則に波打つ地面
     * @param x X 座標
     * @param y Y 座標
     * @returns 高さ [m]
     */
    const ground = (x: number, y: number): number =>
      waves.reduce((sum, [a, b, c]) => sum + Math.sin(x * a + y * b + c), 0);
    const center = ground(13, 25);
    const quad = { ...TILTED, corners: TILTED.corners.map(([x, y]) => [x, y, center + 0.5]) } as unknown as GlowQuad;
    const pos = buildNightGlowMesh([quad], ground)?.geometry.getAttribute('position');
    if (pos?.count !== 81) throw new Error('分割されていない');
    /**
     * 格子点の高さ
     * @param ix 横の番号
     * @param iy 縦の番号
     * @returns 高さ [m]
     */
    const heightAt = (ix: number, iy: number): number => pos.getY(iy * 9 + ix);
    const raised: number[] = [];
    for (let i = 0; i < 81; i++) {
      const [ix, iy] = [i % 9, Math.floor(i / 9)];
      const [x, y] = [10 + (ix * 8 - iy * 2) / 8, 20 + (ix * 2 + iy * 8) / 8];
      expect(pos.getX(i)).toBeCloseTo(x, 4);
      expect(pos.getZ(i)).toBeCloseTo(y, 4);
      raised.push(pos.getY(i) - ground(x, y) - 0.5);
    }
    // 辺の中点と区画の中央（対角線の上）でも、地面からの高さを保つ
    const gaps: number[] = [];
    for (let iy = 0; iy < 8; iy++) {
      for (let ix = 0; ix < 8; ix++) {
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          const [mx, my] = [ix + dx / 2, iy + dy / 2];
          const z = (heightAt(ix, iy) + heightAt(ix + dx, iy + dy)) / 2;
          gaps.push(z - ground(10 + (mx * 8 - my * 2) / 8, 20 + (mx * 2 + my * 8) / 8) - 0.5);
        }
      }
    }
    expect(Math.min(...gaps, ...raised)).toBeGreaterThan(-1e-4);
    // 持ち上げるのは、凸の尾根のある所を埋もれさせない分だけ
    expect(Math.max(...raised)).toBeGreaterThan(0.01);
    expect(Math.min(...gaps, ...raised)).toBeLessThan(1e-4);
  });

  it('4 隅がねじれた地面（双曲放物面）は、1 枚の平らな板にしない', () => {
    const mesh = buildNightGlowMesh([poolQuad(0, 0, 0, 5, [1, 1, 1])], (x, y) => x * y * 0.05);
    expect(mesh?.geometry.getAttribute('position').count).toBeGreaterThan(4);
  });

  it('地面の高さは、1 枚につき格子状に 1 回だけ調べる', () => {
    const flat = vi.fn(() => 0);
    const bumpy = vi.fn((x: number, y: number) => Math.sin(x) + Math.cos(y));
    const quad = poolQuad(0, 0, 0, 5, [1, 1, 1]);
    buildNightGlowMesh([quad], flat);
    buildNightGlowMesh([quad], bumpy);
    expect(flat).toHaveBeenCalledTimes(17 * 17);
    expect(bumpy).toHaveBeenCalledTimes(17 * 17);
  });

  it('描画の範囲（境界球）を求めておく', () => {
    const mesh = buildNightGlowMesh([poolQuad(40, 60, 1, 5, [1, 1, 1])]);
    expect(mesh?.geometry.boundingSphere?.center.toArray()).toEqual([40, 1, 60]);
    expect(mesh).toMatchObject({ name: 'nightGlow', renderOrder: 6, userData: { noOcclusion: true } });
  });
});

describe('少しずつ作る', () => {
  const quads = Array.from({ length: 5 }, (_, i) => poolQuad(i * 20, 0, 0, 5, [1, 1, 1]));

  /**
   * 呼ばれるたびに決まった時間だけ進む時計を仕掛ける
   * @param step 1 回ごとに進む時間 [ms]
   * @returns 制御を返した回数を数える setTimeout の監視
   */
  function tickingClock(step: number): ReturnType<typeof vi.spyOn> {
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => (now += step));
    return vi.spyOn(globalThis, 'setTimeout');
  }

  it.each([
    [5, 5],
    [6, 10],
  ])('時計が 1 回に %i ms 進むとき、6ms ごとに制御を返す（%i 回）', async (step, pauses) => {
    const timer = tickingClock(step);
    const mesh = await buildNightGlowMeshInSlices(quads, () => 0, new AbortController().signal);
    expect(timer).toHaveBeenCalledTimes(pauses);
    const whole = buildNightGlowMesh(quads, () => 0);
    expect(mesh?.geometry.getAttribute('position').array).toEqual(whole?.geometry.getAttribute('position').array);
  });

  it('制御を返している間に中断されたら作らず、板が無い・中断済みなら地面も調べない', async () => {
    const stop = new AbortController();
    tickingClock(10);
    const pending = buildNightGlowMeshInSlices(quads, () => 0, stop.signal);
    stop.abort();
    expect(await pending).toBeNull();
    const ground = vi.fn(() => 0);
    expect(await buildNightGlowMeshInSlices(quads, ground, stop.signal)).toBeNull();
    expect(ground).not.toHaveBeenCalled();
    expect(await buildNightGlowMeshInSlices([], ground, new AbortController().signal)).toBeNull();
  });
});

describe('共有マテリアル', () => {
  it('光だまりのテクスチャは中心から縁へ滑らかに消え、最大でも 65%', async () => {
    vi.resetModules();
    const fresh = await import('../../../src/map/lighting/NightGlowMesh');
    const material = fresh.getNightGlowMaterial();
    const image = material.map?.image as { data: Uint8Array; width: number; height: number };
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const f = 1 - THREE.MathUtils.smoothstep(Math.hypot((x + 0.5) / 32 - 1, (y + 0.5) / 32 - 1), 0, 1);
        expect(Math.abs(image.data[(y * 64 + x) * 4 + 3] - f * 0.65 * 255)).toBeLessThan(0.51);
      }
    }
    expect(material).toMatchObject({ vertexColors: true, transparent: true, opacity: 0, visible: false });
    expect(material.side).toBe(THREE.DoubleSide);
    expect(material.customProgramCacheKey()).toContain('|nightGlowGains');
    expect(material.userData.nightGlowGains).toBe(true);
    const shader = compileShader(material, '#include <common>\n#include <color_vertex>\n');
    expect(shader.vertexShader).toBe(
      [
        '#include <common>',
        'attribute float glowGroup;',
        'uniform vec2 uGlowGains;',
        '#include <color_vertex>',
        'vColor.rgb *= glowGroup < 0.5 ? 0.60 : (glowGroup < 1.5 ? 0.36 * uGlowGains.x : 0.42 * uGlowGains.y);',
        '',
      ].join('\n'),
    );
  });

  it('ごく弱い強さまでは描かない', () => {
    setNightGlowStrength(0.001);
    expect(getNightGlowMaterial().visible).toBe(false);
    setNightGlowStrength(0.002);
    expect(getNightGlowMaterial().visible).toBe(true);
    setNightGlowStrength(0);
  });
});
