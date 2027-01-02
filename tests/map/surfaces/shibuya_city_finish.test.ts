import type { WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import { shapeFacadeRing } from '../../../src/map/buildings/Facade';
import { createTreeTextureData, TREE_TEXTURE_CELL, TREE_TEXTURE_CELLS } from '../../../src/map/environment/ParkTreeMesh';
import { buildRailTrim, sleeperColors } from '../../../src/map/roads/RailFinish';
import { getRoadLineMaterial, getRoadDecalMaterial } from '../../../src/map/surfaces/RoadMarkingMaterial';
import { createRoadLayerMaterials } from '../../../src/map/surfaces/RoadSurfaceLayers';
import { gradeColor } from '../../../src/shared/PostFxGrade';
import { readTestMapProject } from '../../helpers/map/testMaps';

describe('渋谷の角地と鉄道の仕上げ', () => {
  it('道路沿いの五角形では直線上の点を避け、八角形の大きな角は細分化する', () => {
    const clipped: [number, number][] = [
      [0, 0],
      [10, 0],
      [18, 0],
      [18, 8],
      [0, 8],
    ];
    const rounded: [number, number][] = [
      [0, 6],
      [6, 0],
      [22, 0],
      [28, 6],
      [28, 22],
      [22, 28],
      [6, 28],
      [0, 22],
    ];
    expect(shapeFacadeRing(clipped, 1, 6)).toHaveLength(8);
    expect(shapeFacadeRing(clipped, 1, 6)).toContainEqual([10, 0]);
    expect(shapeFacadeRing(rounded, 3, 20)).toHaveLength(16);
    const compact = rounded.map(([x, y]): [number, number] => [x * 0.65, y * 0.65]);
    expect(shapeFacadeRing(compact, 3, 20)).toEqual(compact);
    expect(shapeFacadeRing(rounded, 4, 20)).toEqual(rounded);
  });
  it('直角、面取り、二隅、曲面を棟ごとに選び、外周の向きと凸性を保つ', () => {
    const ring: [number, number][] = [
      [0, 0],
      [20, 2],
      [19, 18],
      [0, 17],
    ];
    const sizes = new Set<number>();
    for (let tint = 0; tint < 256; tint++) {
      const points = shapeFacadeRing(ring, 3, tint);
      sizes.add(points.length);
      for (let i = 0; i < points.length; i++) {
        const [x, y] = points[i],
          [a, b] = points[(i + 1) % points.length],
          [c, d] = points[(i + 2) % points.length];
        expect((a - x) * (d - y) - (b - y) * (c - x)).toBeGreaterThan(0);
      }
    }
    expect(sizes).toEqual(new Set([4, 5, 6, 7]));
  });
  it('補強材の側面は腹板と正面をつなぎ、分割位置に余分な蓋を作らない', () => {
    const { verts } = buildRailTrim([
      {
        rail: true,
        left: [
          [0, 3, 4],
          [2.5, 3, 4],
          [5, 3, 4],
        ],
        right: [
          [0, -3, 4],
          [2.5, -3, 4],
          [5, -3, 4],
        ],
      },
    ]);
    const sides: number[] = [];
    for (let i = 0; i < verts.length; i += 9) {
      if (verts[i] !== verts[i + 3] || verts[i] !== verts[i + 6]) continue;
      const depths = [verts[i + 2], verts[i + 5], verts[i + 8]];
      if (Math.min(...depths) > 3 && Math.max(...depths) > Math.min(...depths)) sides.push(verts[i]);
    }
    expect(sides).toHaveLength(12);
    expect(sides).not.toContain(2.5);
    expect(sides.filter((x) => Math.abs(x - 2.4) < 1e-6)).toHaveLength(2);
  });
  it('中層壁を外周の内側で面取りし、元の頂点と狭い壁を保つ', () => {
    const box: [number, number][] = [
      [0, 0],
      [16, 0],
      [16, 18],
      [0, 18],
    ];
    const result = shapeFacadeRing(box, 3, 40);
    expect(result.length).toBeGreaterThan(4);
    expect(result.every(([x, y]) => x >= 0 && x <= 16 && y >= 0 && y <= 18)).toBe(true);
    expect(box[0]).toEqual([0, 0]);
    expect(shapeFacadeRing(box, 4, 40)).toEqual(box);
    const small = box.map(([x, y]): [number, number] => [x / 5, y / 5]);
    expect(shapeFacadeRing(small, 3, 40)).toEqual(small);
  });
  it('鉄道だけに桁を足し、高架の通過空間と線路を変えない', () => {
    const m = readTestMapProject('shibuya');
    const g = buildRoadNetworkGeometry(m.nodes, m.edges, m.terrainCells, m.spec.chunksX);
    const snapshot = structuredClone(g.viaductDecks);
    const trim = buildRailTrim(g.viaductDecks);
    expect(trim.verts.length).toBeGreaterThan(0);
    expect(trim.verts.length).toBe(trim.colors.length);
    expect(trim.verts.every(Number.isFinite)).toBe(true);
    expect(g.viaductDecks).toEqual(snapshot);
    expect(buildRailTrim(snapshot.map((d) => ({ ...d, rail: false }))).verts.length).toBe(0);
    const shades = sleeperColors(g.railSleeperVertices!);
    expect(new Set(shades).size).toBeGreaterThan(5);
    for (let i = 0; i < shades.length; i += 18) {
      expect(shades[i]).toBe(shades[i + 9]);
    }
  });
  it('傾斜する曲線区間でも左右の桁が同じ継ぎ目を共有する', () => {
    const deck = {
      rail: true,
      left: [
        [0, 3, 4],
        [4, 3, 5],
        [7, 5, 6],
      ],
      right: [
        [0, -3, 4],
        [5, -3, 5],
        [9, 0, 6],
      ],
    } as const;
    const { verts } = buildRailTrim([
      { rail: true, left: deck.left.map((p) => [...p]), right: deck.right.map((p) => [...p]) },
    ]);
    const y = verts.filter((_, i) => i % 3 === 1);
    expect(Math.min(...y)).toBeGreaterThanOrEqual(3.19);
    expect(Math.max(...y)).toBeLessThanOrEqual(7.01);
    expect(verts.length % 9).toBe(0);
    // 腹板の各継ぎ目で、前後の三角形が同一座標を計 3 回参照する。
    const offset = 0.035 / Math.sqrt(37);
    for (const [x, z] of [
      [4 - offset, 3 + 6 * offset],
      [5 + offset, -3 - 6 * offset],
    ]) {
      for (const h of [4.2, 6]) {
        let matches = 0;
        for (let i = 0; i < verts.length; i += 3) {
          if (Math.hypot(verts[i] - x, verts[i + 1] - h, verts[i + 2] - z) < 1e-6) matches++;
        }
        expect(matches).toBe(3);
      }
    }
  });
});
describe('昼の街並み', () => {
  it('矩形の舗装補修は車道のみに適用し、歩道と標示の材質を分ける', () => {
    const materials = createRoadLayerMaterials({ grain: true, mottle: true, sparkle: false });
    for (const [name, mat] of Object.entries(materials)) {
      const shader = {
        uniforms: {},
        vertexShader: '',
        fragmentShader: '#include <color_fragment>',
      } as WebGLProgramParametersWithUniforms;
      mat.onBeforeCompile(shader, {} as WebGLRenderer);
      expect(shader.fragmentShader.includes('repairCell')).toBe(name.startsWith('road'));
    }
    expect(materials.road.customProgramCacheKey()).not.toBe(materials.tint.customProgramCacheKey());
  });
  it('樹冠の上層は下層より明るい黄緑にする', () => {
    const tex = createTreeTextureData();
    /** 不透明な葉の赤成分の平均を求める。
     * @param s 樹冠の層
     * @returns 平均値
     */
    const mean = (s: number) => {
      let n = 0,
        sum = 0;
      for (let y = 0; y < TREE_TEXTURE_CELL; y++)
        for (let x = 0; x < TREE_TEXTURE_CELL; x++) {
          const i = 4 * ((y * TREE_TEXTURE_CELLS + s) * TREE_TEXTURE_CELL + x);
          if (tex[i + 3]) {
            sum += tex[i];
            n++;
          }
        }
      return sum / n;
    };
    expect(mean(7)).toBeGreaterThan(mean(0) + 12);
  });
  it('昼の明部を暖色寄りにし、影の青かぶりを抑える', () => {
    const [r, , b] = gradeColor('noon', 0.8, 0.8, 0.8);
    expect(r - b).toBeGreaterThan(0.04);
    const [a, , c] = gradeColor('noon', 0.2, 0.2, 0.2);
    expect(c - a).toBeLessThan(0.018);
  });
  it('白線と横断歩道は傾斜依存の深度補正を使わず路面の手前に描く', () => {
    for (const m of [getRoadLineMaterial(), getRoadDecalMaterial()]) {
      expect(m.polygonOffset).toBe(true);
      expect(m.polygonOffsetFactor).toBe(0);
      expect(m.polygonOffsetUnits).toBeLessThan(0);
    }
  });
});
