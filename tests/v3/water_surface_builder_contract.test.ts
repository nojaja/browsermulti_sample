import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { RetainingWallDescriptor } from '../../src/domain/index';
import { type DualShoreSegment, resolveDualGridShoreSegments } from '../../src/domain/placement/dualGridWater';
import type { DualWaterCellDescriptor } from '../../src/domain/placement/proceduralStructures';
import { buildDualGridWaterMeshes, collectShoreWalls, DUAL_GRID_SDF_GLSL } from '../../src/map/WaterSurfaceBuilder';

/**
 * 試験用の表示格子セル
 * @param over 上書きする項目
 * @returns セル記述子
 */
function cell(over: Partial<DualWaterCellDescriptor>): DualWaterCellDescriptor {
  return {
    cx: 10,
    cy: 20,
    size: 8,
    mask: 3,
    mode: 'plaza_wall',
    zLand: 0.14,
    zWater: 0.02,
    zCorners: [0.1, 0.2, 0.3, 0.6],
    landColorHex: 0xff8000,
    ...over,
  };
}

/**
 * マテリアルの onBeforeCompile を最小のシェーダへ適用する
 * @param mat マテリアル
 * @returns 差し込み後のシェーダ
 */
function inject(mat: THREE.Material): {
  vertexShader: string;
  fragmentShader: string;
  uniforms: Record<string, unknown>;
} {
  const shader = {
    uniforms: {} as Record<string, unknown>,
    vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>',
    fragmentShader: '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>',
  };
  mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader;
}

/**
 * 文字列中の部分文字列の出現回数
 * @param s 対象
 * @param sub 部分文字列
 * @returns 回数
 */
function count(s: string, sub: string): number {
  return s.split(sub).length - 1;
}

/** 差し込み先の include */
const COMMON = '#include <common>';
const EMISSIVE = '#include <emissivemap_fragment>';

const park = cell({
  cx: -4,
  cy: 6,
  size: 6,
  mask: 1,
  mode: 'park_curve',
  zCorners: [0, 0.5, 1, 1.5],
  landColorHex: 0x4d7c0f,
});
const plaza = cell({});

describe('Dual-Grid 水域のセル四角形ジオメトリ', () => {
  const { bedMesh, waterMesh } = buildDualGridWaterMeshes([park, plaza], null, null, null);

  it.each([
    ['岸・水底', () => bedMesh!, 0.04],
    ['水面', () => waterMesh!, 0.07],
  ])('%s: 4 隅の位置はセル中心 ± 半セル、高さは各隅の地形 + オフセット', (_label, mesh, offset) => {
    const pos = mesh().geometry.getAttribute('position');
    const corners = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    [park, plaza].forEach((c, i) => {
      corners.forEach(([u, v], k) => {
        const vi = i * 4 + k;
        expect(pos.getX(vi)).toBeCloseTo(c.cx + u * c.size * 0.5, 5);
        expect(pos.getY(vi)).toBeCloseTo(c.zCorners[k] + offset, 5);
        expect(pos.getZ(vi)).toBeCloseTo(c.cy + v * c.size * 0.5, 5);
      });
    });
    expect(pos.count).toBe(8);
  });

  it('法線は上向き、セル内座標は隅の符号、マスク・陸色・岸の種別は頂点ごと', () => {
    const geo = waterMesh!.geometry;
    const normal = geo.getAttribute('normal');
    const aCell = geo.getAttribute('aCell');
    const aMask = geo.getAttribute('aMask');
    const land = geo.getAttribute('aLandColor');
    const shore = geo.getAttribute('aShoreKind');
    const expectedCell = [-1, -1, 1, -1, -1, 1, 1, 1];
    for (let vi = 0; vi < 8; vi++) {
      expect([normal.getX(vi), normal.getY(vi), normal.getZ(vi)]).toEqual([0, 1, 0]);
      expect([aCell.getX(vi), aCell.getY(vi)]).toEqual([expectedCell[(vi % 4) * 2], expectedCell[(vi % 4) * 2 + 1]]);
      const c = vi < 4 ? park : plaza;
      expect(aMask.getX(vi)).toBe(c.mask);
      const color = new THREE.Color().setHex(c.landColorHex);
      expect(land.getX(vi)).toBeCloseTo(color.r, 5);
      expect(land.getY(vi)).toBeCloseTo(color.g, 5);
      expect(land.getZ(vi)).toBeCloseTo(color.b, 5);
      expect(shore.getX(vi)).toBe(vi < 4 ? 0 : 1);
    }
    expect(aMask.count).toBe(8);
    expect(shore.count).toBe(8);
  });

  it('三角形は NW→SW→SE、NW→SE→NE の順で、境界球を持つ', () => {
    const geo = bedMesh!.geometry;
    expect(Array.from(geo.getIndex()!.array)).toEqual([0, 2, 3, 0, 3, 1, 4, 6, 7, 4, 7, 5]);
    expect(geo.boundingSphere).not.toBeNull();
    expect(geo.boundingSphere!.radius).toBeGreaterThan(0);
  });
});

describe('Dual-Grid 水域のマテリアル', () => {
  it('セルが無ければ何も作らない', () => {
    expect(buildDualGridWaterMeshes([], null, null, null)).toEqual({ bedMesh: null, waterMesh: null, wallMesh: null });
  });

  it('岸・水底は不透明・両面・深度オフセット -1、水面は半透明・深度書き込みなし・オフセット -2 で後から描く', () => {
    const { bedMesh, waterMesh } = buildDualGridWaterMeshes([park], null, null, null);
    const bed = bedMesh!.material as THREE.MeshLambertMaterial;
    const water = waterMesh!.material as THREE.MeshLambertMaterial;
    expect(bed.side).toBe(THREE.DoubleSide);
    expect(bed.transparent).toBe(false);
    expect(bed.depthWrite).toBe(true);
    expect(bed.polygonOffset).toBe(true);
    expect(bed.polygonOffsetFactor).toBe(-1);
    expect(bed.polygonOffsetUnits).toBe(-1);
    expect(water.side).toBe(THREE.DoubleSide);
    expect(water.transparent).toBe(true);
    expect(water.depthWrite).toBe(false);
    expect(water.polygonOffset).toBe(true);
    expect(water.polygonOffsetFactor).toBe(-2);
    expect(water.polygonOffsetUnits).toBe(-2);
    expect(bedMesh!.renderOrder).toBe(0);
    expect(waterMesh!.renderOrder).toBe(1);
    expect(bed.customProgramCacheKey()).toBe('dual-grid-bed');
    expect(water.customProgramCacheKey()).toBe('dual-grid-water');
  });

  it('時間 uniform が無ければ 0 で固定した uniform を使う', () => {
    const { waterMesh } = buildDualGridWaterMeshes([park], null, null, null);
    expect(inject(waterMesh!.material as THREE.Material).uniforms.uWaterTime).toEqual({ value: 0 });
  });

  it('頂点シェーダ: common の直後に属性・varying を宣言し、begin_vertex を置き換えて渡す', () => {
    const { bedMesh } = buildDualGridWaterMeshes([park], null, null, null);
    const vs = inject(bedMesh!.material as THREE.Material).vertexShader;
    expect(count(vs, COMMON)).toBe(1);
    expect(count(vs, '#include <begin_vertex>')).toBe(1);
    expect(vs.startsWith('#include <common>\n\nattribute vec2 aCell;\nattribute float aMask;')).toBe(true);
    expect(vs).toContain('varying vec2 vWaterXZ;\n\n#include <begin_vertex>\nvCell = aCell;\nvMask = aMask;');
    expect(vs).toContain(
      'vShoreKind = aShoreKind;\nvWaterXZ = (modelMatrix * vec4(transformed, 1.0)).xz;\n\n#include <project_vertex>',
    );
  });

  it('岸・水底のフラグメント: 距離関数と岸の帯を差し込み、水面のきらめきは加えない', () => {
    const { bedMesh } = buildDualGridWaterMeshes([park], null, null, null);
    const fs = inject(bedMesh!.material as THREE.Material).fragmentShader;
    expect(fs.startsWith('#include <common>\n\nuniform float uWaterTime;\nvarying vec2 vCell;')).toBe(true);
    expect(fs).toContain(`varying vec2 vWaterXZ;\n${DUAL_GRID_SDF_GLSL}\n`);
    expect(count(fs, COMMON)).toBe(1);
    expect(count(fs, '#include <color_fragment>')).toBe(1);
    expect(count(fs, EMISSIVE)).toBe(1);
    expect(fs).toContain(
      '#include <color_fragment>\n{\n  float sdf = dualGridSdf(vCell, vMask);\n  float band = 0.22;',
    );
    expect(fs).toContain('if (dualGridLandQuadrant(vCell, vMask)) discard;');
    expect(fs.endsWith('  diffuseColor.rgb = col;\n}\n\n#include <emissivemap_fragment>')).toBe(true);
    expect(fs).not.toContain('waterGlint');
  });

  it('水面のフラグメント: 透明度と泡を差し込み、きらめきを自己発光へ加える', () => {
    const { waterMesh } = buildDualGridWaterMeshes([park], null, null, { value: 3 });
    const fs = inject(waterMesh!.material as THREE.Material).fragmentShader;
    expect(count(fs, COMMON)).toBe(1);
    expect(count(fs, EMISSIVE)).toBe(1);
    expect(fs).toContain('#include <color_fragment>\nvec3 waterGlint = vec3(0.0);\n{');
    expect(fs).toContain('diffuseColor.a = edge * mix(0.78, 0.92, depth);');
    expect(fs.endsWith('#include <emissivemap_fragment>\ntotalEmissiveRadiance += waterGlint;')).toBe(true);
  });
});

/**
 * 擁壁が既定セル（中心 (10, 20)・半セル 4 m・隅の高さ 0.1/0.2/0.3/0.6）の岸線の線分に沿うことを確かめる
 * @param walls 擁壁記述子
 * @param segs セル内座標の岸線の線分
 */
function expectWallsOnSegments(walls: RetainingWallDescriptor[], segs: DualShoreSegment[]): void {
  expect(walls).toHaveLength(segs.length);
  const zWater = (0.1 + 0.2 + 0.3 + 0.6) / 4 + 0.07;
  walls.forEach((w, i) => {
    const s = segs[i];
    expect(w.x0).toBeCloseTo(10 + s.x0 * 4, 9);
    expect(w.y0).toBeCloseTo(20 + s.y0 * 4, 9);
    expect(w.x1).toBeCloseTo(10 + s.x1 * 4, 9);
    expect(w.y1).toBeCloseTo(20 + s.y1 * 4, 9);
    expect(w.zBottom).toBeCloseTo(zWater - 0.04, 9);
    expect(w.zTop).toBeCloseTo(zWater + 0.35, 9);
    expect(w.batterX).toBeCloseTo(s.nx * 0.25, 9);
    expect(w.batterY).toBeCloseTo(s.ny * 0.25, 9);
  });
}

describe('護岸擁壁（collectShoreWalls）', () => {
  it('広場側の境界セルだけ、岸線の線分ごとに水面から立ち上げる', () => {
    const segs = resolveDualGridShoreSegments(plaza.mask);
    expect(segs.length).toBeGreaterThan(0);
    expectWallsOnSegments(collectShoreWalls([park, plaza, cell({ mask: 15 })]), segs);
  });

  it('曲線の岸（外角）は複数の線分に分かれ、各線分の両端・法線方向の張り出しを持つ', () => {
    const segs = resolveDualGridShoreSegments(1);
    expect(segs.length).toBeGreaterThan(1);
    // 曲線の線分は端点の Y・法線の X がともに 0 でない
    expect(segs.some((s) => s.y0 !== 0 && s.y1 !== 0 && s.nx !== 0)).toBe(true);
    expectWallsOnSegments(collectShoreWalls([cell({ mask: 1 })]), segs);
  });

  it('公園側・全面水のセルだけなら擁壁メッシュは作らない', () => {
    expect(collectShoreWalls([park, cell({ mask: 15 })])).toEqual([]);
    expect(buildDualGridWaterMeshes([park, cell({ mask: 15 })], null, null, null).wallMesh).toBeNull();
    expect(buildDualGridWaterMeshes([plaza], null, null, null).wallMesh).toBeInstanceOf(THREE.Mesh);
  });
});
