import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { KnockableKind } from '../../../src/domain/props/knockableProps';
import { createKnockableGeometry } from '../../../src/map/roads/ConstructionSiteMesh';

type Point = [number, number, number];

/** 三角形 6 頂点に展開した四角形 1 枚 */
interface Quad {
  corners: Point[];
  color: string;
}

/**
 * 四角形の列に戻す（三角形 [a, b, c]・[a, c, d] の並び。高さは Three.js の Y から Z へ戻す）
 * @param kind 種類
 * @returns 四角形の列
 */
function quadsOf(kind: KnockableKind): Quad[] {
  const geo = createKnockableGeometry(kind);
  const pos = geo.getAttribute('position');
  const col = geo.getAttribute('color');
  return Array.from({ length: pos.count / 6 }, (_, q) => {
    /**
     * 四角形の中の頂点
     * @param k 頂点番号
     * @returns 点
     */
    const at = (k: number): Point => [pos.getX(q * 6 + k), pos.getZ(q * 6 + k), pos.getY(q * 6 + k)];
    expect(at(3)).toEqual(at(0));
    expect(at(4)).toEqual(at(2));
    const color = new THREE.Color(col.getX(q * 6), col.getY(q * 6), col.getZ(q * 6));
    return { corners: [at(0), at(1), at(2), at(5)], color: color.getHexString() };
  });
}

/**
 * 四角形の 4 隅が期待どおりか調べる
 * @param quad 四角形
 * @param color 色
 * @param corners 4 隅
 */
function expectQuad(quad: Quad, color: string, corners: Point[]): void {
  expect(quad.color).toBe(color);
  corners.forEach((c, i) => c.forEach((v, k) => expect(quad.corners[i][k]).toBeCloseTo(v, 5)));
}

describe('吹き飛ばせる配置物の形', () => {
  it('カラーコーンは 6 角の錐台 3 段で、中段だけ白い反射帯にする', () => {
    const quads = quadsOf('cone');
    expect(quads).toHaveLength(18);
    const levels = [0, 0.3, 0.46, 0.7];
    /**
     * 高さごとの半径
     * @param z 高さ
     * @returns 半径
     */
    const radius = (z: number) => 0.17 - (0.14 * z) / 0.7;
    /**
     * 側面の角の点
     * @param side 角の番号
     * @param z 高さ
     * @returns 点
     */
    const point = (side: number, z: number): Point => {
      const a = (side * Math.PI) / 3;
      return [Math.cos(a) * radius(z), Math.sin(a) * radius(z), z];
    };
    quads.forEach((quad, i) => {
      const band = Math.floor(i / 6);
      const side = i % 6;
      expectQuad(quad, band === 1 ? 'f2f2ee' : 'ff6a13', [
        point(side, levels[band]),
        point(side + 1, levels[band]),
        point(side + 1, levels[band + 1]),
        point(side, levels[band + 1]),
      ]);
    });
  });

  it('バリケードは黄・黒・黄の板 3 枚と、上へ細くなる 2 本の脚を持つ', () => {
    const quads = quadsOf('barricade');
    expect(quads).toHaveLength(5);
    ['f6c90e', '202020', 'f6c90e'].forEach((color, i) => {
      const a = -0.6 + 0.4 * i;
      expectQuad(quads[i], color, [
        [0, a, 0.55],
        [0, a + 0.4, 0.55],
        [0, a + 0.4, 0.85],
        [0, a, 0.85],
      ]);
    });
    [-0.5, 0.5].forEach((y, i) => {
      expectQuad(quads[3 + i], '707070', [
        [-0.225, y, 0],
        [0.225, y, 0],
        [0.03, y, 0.85],
        [-0.03, y, 0.85],
      ]);
    });
  });

  it('スタンド看板は前後の枠が上で合わさり、板は枠より 1cm 外へ浮く', () => {
    const quads = quadsOf('standSign');
    expect(quads).toHaveLength(4);
    [1, -1].forEach((side, i) => {
      expectQuad(quads[i * 2], 'b0b0b0', [
        [side * 0.2, -0.3, 0],
        [side * 0.2, 0.3, 0],
        [side * 0.02, 0.3, 0.9],
        [side * 0.02, -0.3, 0.9],
      ]);
      /**
       * 板の前後の位置
       * @param t 足元(0)〜上端(1)
       * @returns X
       */
      const x = (t: number) => side * (0.2 - 0.18 * t + 0.01);
      expectQuad(quads[i * 2 + 1], 'ffffff', [
        [x(0.12), -0.24, 0.108],
        [x(0.12), 0.24, 0.108],
        [x(0.92), 0.24, 0.828],
        [x(0.92), -0.24, 0.828],
      ]);
    });
  });

  it.each(['cone', 'barricade', 'standSign'] as const)('%s は光を受ける単位法線を持つ', (kind) => {
    const normal = createKnockableGeometry(kind).getAttribute('normal');
    for (let i = 0; i < normal.count; i++) {
      expect(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))).toBeCloseTo(1, 5);
    }
  });
});
