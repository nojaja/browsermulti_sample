import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { RoofDetail } from '../../../src/domain/placement/rooftopMesh';
import { applyRoofDetails, setRoofDetails } from '../../../src/map/shaders/RoofDetailShader';
import { compileShader } from '../../helpers/rendering/shaderHarness';

type Point = [number, number, number];

/**
 * 頂点の並びから、屋根の模様の属性を作る
 * @param points 頂点（3 つで 1 三角形）
 * @param count 設備の三角形数
 * @param details 模様の範囲
 * @param surfaces 防水面の種類
 * @returns 頂点ごとの [模様 U, 模様 V, 種類]
 */
function detailsOf(points: Point[], count: number, details: RoofDetail[], surfaces: number[] = []): number[][] {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  setRoofDetails(geo, count, details, surfaces);
  const attr = geo.getAttribute('roofDetail');
  expect([attr.itemSize, attr.count]).toEqual([3, points.length]);
  return points.map((_, i) => [attr.getX(i), attr.getY(i), attr.getZ(i)]);
}

/**
 * 原点から離れた箱の隅と途中を通る三角形
 * @param w X の幅
 * @param d Z の奥行
 * @returns 頂点
 */
function triangle(w: number, d: number): Point[] {
  return [
    [10, 5, 20],
    [10 + w, 7, 20 + d * 0.2],
    [10 + w * 0.4, 9, 20 + d],
  ];
}

/**
 * 三角形 1 つの模様の範囲
 * @param kind 模様の種類
 * @param first 最初の三角形
 * @returns 範囲
 */
function detail(kind: number, first = 0): RoofDetail {
  return { kind, first, count: 1 } as RoofDetail;
}

describe('屋上の設備の模様座標', () => {
  it.each([
    // 外接する箱を上から見た位置を使う
    ['ファン', 1, 51, 255],
    ['緑化', 9, 51, 255],
    ['手すりの枠', 14, 51, 255],
    // 横の位置と高さを使う
    ['室外機', 2, 128, 255],
    ['塔屋', 7, 128, 255],
    ['筐体', 8, 128, 255],
  ])('%s（種類 %i）の模様座標', (_label, kind, second, third) => {
    expect(detailsOf(triangle(4, 2), 1, [detail(kind)])).toEqual([
      [0, 0, kind],
      [255, second, kind],
      [102, third, kind],
    ]);
  });

  it.each([
    // 配管は長い方向と直交する向きを横の位置にする
    ['X に長い配管', 3, 4, 2, [51, 128]],
    ['Z に長い配管', 3, 2, 4, [255, 128]],
    ['縦横が同じ配管', 3, 2, 2, [255, 128]],
    ['X に長い笠木', 12, 4, 2, [51, 255]],
    ['Z に長い笠木', 12, 2, 4, [255, 51]],
    // 広告は長い方向を横の位置にする
    ['X に長い広告', 15, 4, 2, [255, 128]],
    ['Z に長い広告', 15, 2, 4, [51, 128]],
    ['縦横が同じ広告', 15, 2, 2, [255, 128]],
  ])('%sの向き', (_label, kind, w, d, expected) => {
    expect(detailsOf(triangle(w, d), 1, [detail(kind)])[1]).toEqual([...expected, kind]);
  });

  it('斜めに置いた設備は、設備の向きにそろえた座標を使う', () => {
    const angle = 0.6;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const turned = triangle(4, 2).map(([x, y, z]): Point => [x * cos - z * sin, y, z * cos + x * sin]);
    expect(detailsOf(turned, 1, [{ ...detail(1), angle }])).toEqual(detailsOf(triangle(4, 2), 1, [detail(1)]));
  });

  it('平らな面は、高さを上端として扱う', () => {
    const flat = triangle(4, 2).map(([x, , z]): Point => [x, 5, z]);
    expect(detailsOf(flat, 1, [detail(2)]).map((v) => v[1])).toEqual([255, 255, 255]);
  });

  it('幅の無い面でも、座標を 0 にする', () => {
    expect(detailsOf(triangle(0, 0), 1, [detail(1)]).map((v) => v.slice(0, 2))).toEqual([
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
  });

  it('防水面の種類を設備の直前の頂点へ、模様を指定した三角形だけへ書く', () => {
    const points = [0, 1, 2, 3].flatMap(() => triangle(4, 2));
    // 屋根 2 三角形（後ろの 1 つが防水面）、設備 2 三角形（後ろの 1 つに模様）
    const kinds = detailsOf(points, 2, [detail(1, 1)], [4, 5, 6]).map((v) => v[2]);
    expect(kinds).toEqual([0, 0, 0, 4, 5, 6, 0, 0, 0, 1, 1, 1]);
  });
});

describe('屋根の材質への模様の追加', () => {
  it('頂点の模様座標を渡し、発光の計算の後で塗る', () => {
    const material = new THREE.MeshLambertMaterial();
    applyRoofDetails(material);
    applyRoofDetails(material);
    const { vertexShader, fragmentShader } = compileShader(material);
    expect(vertexShader).toMatch(/^attribute vec3 roofDetail; varying vec3 vRoofDetail;\n/);
    expect(vertexShader).toContain('#include <begin_vertex>\nvRoofDetail=roofDetail;');
    expect(vertexShader.split('attribute vec3 roofDetail').length).toBe(2);
    expect(fragmentShader).toMatch(/^\nvarying vec3 vRoofDetail;\nfloat roofHash/);
    expect(fragmentShader).toContain('#include <emissivemap_fragment>\n\nvec2 localRoof = vRoofDetail.xy/255.0;');
    for (const [shader, line] of [
      [vertexShader, 'vRoofDetail=roofDetail;'],
      [fragmentShader, 'vec2 localRoof ='],
    ]) {
      expect(shader.indexOf(line)).toBeGreaterThan(shader.indexOf('void main'));
    }
    expect(material.customProgramCacheKey()).toContain('|roof-detail');
    expect(material.userData.roofDetail).toBe(true);
  });
});
