import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeDualGridMask,
  DUAL_NE,
  DUAL_NW,
  DUAL_SE,
  DUAL_SW,
  dualGridWaterSdf,
  resolveDualGridShoreSegments,
} from '../../src/domain/placement/dualGridWater';
import { buildProceduralEnvironment } from '../../src/domain/placement/proceduralStructures';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { buildDualGridWaterMeshes, DUAL_GRID_SDF_GLSL } from '../../src/map/WaterSurfaceBuilder';

/**
 * 道路なし・ブロックロール指定のプロジェクト
 * @param chunksX チャンク数 X
 * @param tileRoles グローバルブロック座標 → ロール
 * @returns マッププロジェクト
 */
function makeRoleProject(chunksX: number, tileRoles: Record<string, string>): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'dual-grid',
      description: 'test',
      chunksX,
      chunksY: 1,
      seed: 4242,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: [],
    objects: [],
    tileRoles,
  };
}

/**
 * 決定論的な擬似乱数（線形合同法）
 * @param seed シード
 * @returns 0..1 の乱数を返す関数
 */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/**
 * 隣接する 2 セルの共有辺上で距離が一致することを確かめる
 * @param a 左（または上）のセルのマスク
 * @param b 右（または下）のセルのマスク
 * @param horizontal 左右に隣接するなら true（共有辺は a の u=1 / b の u=-1）
 */
function expectSharedEdgeMatch(a: number, b: number, horizontal: boolean): void {
  for (let k = 0; k <= 20; k++) {
    const s = -1 + k / 10;
    if (horizontal) expect(dualGridWaterSdf(a, 1, s)).toBeCloseTo(dualGridWaterSdf(b, -1, s), 9);
    else expect(dualGridWaterSdf(a, s, 1)).toBeCloseTo(dualGridWaterSdf(b, s, -1), 9);
  }
}

describe('Dual-Grid 水域の形状と符号付き距離 (env_water_grass_and_emergency_vfx_spec §3)', () => {
  it('4 隅のビットは NW=1, NE=2, SW=4, SE=8', () => {
    expect([DUAL_NW, DUAL_NE, DUAL_SW, DUAL_SE]).toEqual([1, 2, 4, 8]);
    expect(computeDualGridMask(true, false, false, false)).toBe(1);
    expect(computeDualGridMask(false, true, false, true)).toBe(10);
    expect(computeDualGridMask(true, true, true, true)).toBe(15);
  });

  it('16 形状: 陸・外角・直線辺・サドル・内角・全面水', () => {
    expect(dualGridWaterSdf(0, 0, 0)).toBe(1);
    expect(dualGridWaterSdf(15, 0.3, -0.2)).toBe(-1);
    // 外角 (NW だけ水): NW 隅の近くは水、中心は陸
    expect(dualGridWaterSdf(DUAL_NW, -0.9, -0.9)).toBeLessThan(0);
    expect(dualGridWaterSdf(DUAL_NW, 0, 0)).toBeGreaterThan(0);
    // 直線辺 (北側 NW+NE が水): 岸線は中線 v=0
    expect(dualGridWaterSdf(DUAL_NW | DUAL_NE, 0.4, -0.1)).toBeCloseTo(-0.1, 9);
    expect(dualGridWaterSdf(DUAL_NW | DUAL_NE, -0.4, 0.2)).toBeCloseTo(0.2, 9);
    // 内角 (SE だけ陸): SE 隅の近くだけ陸
    expect(dualGridWaterSdf(15 & ~DUAL_SE, 0.9, 0.9)).toBeGreaterThan(0);
    expect(dualGridWaterSdf(15 & ~DUAL_SE, 0, 0)).toBeLessThan(0);
    // サドル (NW+SE): 対角の 2 隅が水、残りの隅は陸
    expect(dualGridWaterSdf(DUAL_NW | DUAL_SE, -0.9, -0.9)).toBeLessThan(0);
    expect(dualGridWaterSdf(DUAL_NW | DUAL_SE, 0.9, 0.9)).toBeLessThan(0);
    expect(dualGridWaterSdf(DUAL_NW | DUAL_SE, 0.9, -0.9)).toBeGreaterThan(0);
    // 岸線は必ず辺の中点を通る
    for (let mask = 1; mask < 15; mask++) {
      for (const [u, v] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ]) {
        const s = dualGridWaterSdf(mask, u, v);
        const corners = [
          [-1, -1, DUAL_NW],
          [1, -1, DUAL_NE],
          [-1, 1, DUAL_SW],
          [1, 1, DUAL_SE],
        ].filter(([cu, cv]) => (u === 0 ? cv === v : cu === u));
        const water = corners.map(([, , bit]) => (mask & bit) !== 0);
        // 辺の両端の隅が水と陸に分かれる辺だけ、中点が岸線 (距離 0) になる
        if (water[0] !== water[1]) expect(Math.abs(s), `mask ${mask} (${u},${v})`).toBeLessThan(1e-9);
      }
    }
  });

  it('隣接セルの共有辺上で距離が一致し、縁が途切れず繋がる（ランダム格子）', () => {
    const rnd = lcg(7);
    const W = 14;
    const H = 10;
    const water = Array.from({ length: H }, () => Array.from({ length: W }, () => rnd() < 0.45));
    /**
     * 表示格子 (x, y) のマスク
     * @param x 表示格子 X
     * @param y 表示格子 Y
     * @returns マスク
     */
    const maskAt = (x: number, y: number) =>
      computeDualGridMask(water[y][x], water[y][x + 1], water[y + 1][x], water[y + 1][x + 1]);
    for (let y = 0; y < H - 1; y++) {
      for (let x = 0; x < W - 2; x++) expectSharedEdgeMatch(maskAt(x, y), maskAt(x + 1, y), true);
    }
    for (let y = 0; y < H - 2; y++) {
      for (let x = 0; x < W - 1; x++) expectSharedEdgeMatch(maskAt(x, y), maskAt(x, y + 1), false);
    }
  });

  it('護岸擁壁の線分は岸線上にあり、端点は辺の中点、法線は水側を向く', () => {
    for (let mask = 1; mask < 15; mask++) {
      const segs = resolveDualGridShoreSegments(mask);
      expect(segs.length, `mask ${mask}`).toBeGreaterThan(0);
      for (const s of segs) {
        for (const [x, y] of [
          [s.x0, s.y0],
          [s.x1, s.y1],
          [(s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2],
        ]) {
          expect(Math.abs(dualGridWaterSdf(mask, x, y)), `mask ${mask}`).toBeLessThan(0.02);
        }
        const mx = (s.x0 + s.x1) / 2 + s.nx * 0.1;
        const my = (s.y0 + s.y1) / 2 + s.ny * 0.1;
        expect(dualGridWaterSdf(mask, mx, my)).toBeLessThan(0);
      }
      const ends = segs.flatMap((s) => [
        [s.x0, s.y0],
        [s.x1, s.y1],
      ]);
      const onEdgeMid = ends.filter(
        ([x, y]) =>
          (Math.abs(x) < 1e-9 && Math.abs(Math.abs(y) - 1) < 1e-9) ||
          (Math.abs(y) < 1e-9 && Math.abs(Math.abs(x) - 1) < 1e-9),
      );
      expect(onEdgeMid.length, `mask ${mask}`).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('Dual-Grid 水域セルはマップ全体の格子で求める', () => {
  it('単独の水域ブロックは 4 つの外角セルになり、全面水セルは無い', () => {
    const res = buildProceduralEnvironment(makeRoleProject(1, { '5,5': 'water', '4,5': 'park' }));
    expect(res.dualWaterCells.map((c) => c.mask).sort((a, b) => a - b)).toEqual([1, 2, 4, 8]);
    for (const c of res.dualWaterCells) {
      expect(c.zCorners).toHaveLength(4);
      expect(typeof c.landColorHex).toBe('number');
    }
  });

  it('全面水セル (マスク 15) も出力し、水域ブロックの全域を覆う', () => {
    const roles: Record<string, string> = {};
    for (let y = 4; y <= 6; y++) for (let x = 4; x <= 6; x++) roles[`${x},${y}`] = 'water';
    const res = buildProceduralEnvironment(makeRoleProject(1, roles));
    const full = res.dualWaterCells.filter((c) => c.mask === 15);
    expect(full).toHaveLength(4);
    // 中央ブロック (中心 55, 55) の 4 隅の区画はすべて全面水セル
    for (const c of full) {
      expect(Math.abs(c.cx - 55)).toBeCloseTo(5, 6);
      expect(Math.abs(c.cy - 55)).toBeCloseTo(5, 6);
    }
  });

  it('チャンク境界をまたぐ水路は境界で直線のまま繋がり、セルが重複しない', () => {
    // グローバルブロック x = 15..24 (チャンク 0 と 1 にまたがる), y = 5 の水路
    const roles: Record<string, string> = {};
    for (let x = 15; x <= 24; x++) roles[`${x},5`] = 'water';
    const res = buildProceduralEnvironment(makeRoleProject(2, roles));
    const keys = res.dualWaterCells.map((c) => `${c.cx},${c.cy}`);
    expect(new Set(keys).size).toBe(keys.length);
    // チャンク境界 x = 200 をまたぐ表示セル (中心 x = 200) は北辺・南辺とも直線辺
    const atBoundary = res.dualWaterCells.filter((c) => Math.abs(c.cx - 200) < 1e-6);
    expect(atBoundary.map((c) => c.mask).sort((a, b) => a - b)).toEqual([3, 12]);
  });
});

describe('水面・岸メッシュ (WaterSurfaceBuilder)', () => {
  const cells = [
    {
      cx: 10,
      cy: 10,
      size: 10,
      mask: 1,
      mode: 'park_curve' as const,
      zLand: 0.14,
      zWater: 0.02,
      zCorners: [0, 0, 0, 0] as [number, number, number, number],
      landColorHex: 0x4d7c0f,
    },
    {
      cx: 20,
      cy: 10,
      size: 10,
      mask: 3,
      mode: 'plaza_wall' as const,
      zLand: 0.14,
      zWater: 0.02,
      zCorners: [0, 0, 0, 0] as [number, number, number, number],
      landColorHex: 0xcbd5e1,
    },
    {
      cx: 20,
      cy: 0,
      size: 10,
      mask: 15,
      mode: 'plaza_wall' as const,
      zLand: 0.14,
      zWater: 0.02,
      zCorners: [0, 0, 0, 0] as [number, number, number, number],
      landColorHex: 0xcbd5e1,
    },
  ];

  it('セルごとに四角形 1 枚を作り、セル内座標とマスクを頂点属性で渡す', () => {
    const time = { value: 0 };
    const { waterMesh, bedMesh, wallMesh } = buildDualGridWaterMeshes(cells, null, null, time);
    expect(waterMesh).toBeInstanceOf(THREE.Mesh);
    expect(bedMesh).toBeInstanceOf(THREE.Mesh);
    const geo = waterMesh!.geometry;
    expect(geo.getAttribute('position').count).toBe(cells.length * 4);
    expect(geo.getAttribute('aCell').itemSize).toBe(2);
    expect(geo.getAttribute('aMask').getX(0)).toBe(1);
    expect(geo.getAttribute('aMask').getX(8)).toBe(15);
    // 水面は岸・水底より上
    const wy = geo.getAttribute('position').getY(0);
    const by = bedMesh!.geometry.getAttribute('position').getY(0);
    expect(wy).toBeGreaterThan(by);
    // 擁壁は広場側の境界セル (マスク 3) にだけ立つ
    expect(wallMesh).toBeInstanceOf(THREE.Mesh);
    const mat = waterMesh!.material as THREE.Material;
    expect(mat.transparent).toBe(true);
  });

  it('水面シェーダに Dual-Grid 距離・うねり・泡・きらめきを注入し、時間 uniform を共有する', () => {
    const time = { value: 0 };
    const { waterMesh } = buildDualGridWaterMeshes(cells, null, null, time);
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>',
    };
    (waterMesh!.material as THREE.Material).onBeforeCompile(
      shader as unknown as THREE.WebGLProgramParametersWithUniforms,
      {} as THREE.WebGLRenderer,
    );
    expect(shader.uniforms.uWaterTime).toBe(time);
    expect(shader.fragmentShader).toContain('dualGridSdf');
    expect(shader.fragmentShader).toContain('foam');
    expect(shader.fragmentShader).toContain('totalEmissiveRadiance');
    expect(DUAL_GRID_SDF_GLSL).toContain('float dualGridSdf');
  });
});
