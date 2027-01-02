import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { WallGuardrail } from '../../../src/domain/road/network/WallGuardrails';
import { buildWallGuardrailMeshes } from '../../../src/map/roads/WallGuardrailMesh';

/** 列の長さ [m] */
const LENGTH = 4;

/**
 * 原点から指定の向きへ延びる、道路側が左手のガードレール
 * @param angle 列の向き [rad]
 * @param isEnd 始点・終点が列の端か
 * @returns ガードレール
 */
function rail(angle: number, isEnd: [boolean, boolean]): WallGuardrail {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const line = [0, LENGTH].map((s) => ({ x: ux * s, y: uy * s, z: 5, nx: uy, ny: -ux }));
  return { line, posts: line, isEnd } as WallGuardrail;
}

/**
 * メッシュの全頂点を、列の向きの座標（沿った距離・道路側への出・高さ）にする
 * @param mesh メッシュ（インスタンスは 1 つずつ展開する）
 * @param angle 列の向き [rad]
 * @returns 頂点
 */
function alongRail(mesh: THREE.Mesh, angle: number): number[][] {
  const pos = mesh.geometry.getAttribute('position');
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const count = mesh instanceof THREE.InstancedMesh ? mesh.count : 1;
  return Array.from({ length: count }, (_, k) => {
    const matrix = new THREE.Matrix4();
    if (mesh instanceof THREE.InstancedMesh) mesh.getMatrixAt(k, matrix);
    return Array.from({ length: pos.count }, (__, i) => {
      const { x, y, z } = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(matrix);
      return [x * ux + z * uy, x * uy - z * ux, y];
    });
  }).flat();
}

/**
 * 頂点の範囲
 * @param vertices 頂点
 * @returns 成分ごとの [最小, 最大]（1mm 単位に丸める）
 */
function ranges(vertices: number[][]): number[][] {
  return [0, 1, 2].map((k) => {
    const values = vertices.map((v) => v[k]);
    return [Math.min(...values), Math.max(...values)].map((v) => Math.round(v * 1000) / 1000 + 0);
  });
}

describe('擁壁の上のガードレールの形', () => {
  it('斜めの列でも、部品はまっすぐな列をそのまま回した形になる', () => {
    const [straight, slanted] = [0, 0.7].map((angle) =>
      buildWallGuardrailMeshes([rail(angle, [true, true])]).map((m) => alongRail(m, angle)),
    );
    expect(slanted.map((m) => m.length)).toEqual(straight.map((m) => m.length));
    const gaps = slanted.flat(2).map((v, i) => Math.abs(v - straight.flat(2)[i]));
    expect(Math.max(...gaps)).toBeLessThan(1e-5);
  });

  it('列の途中のビームは端から端まで続き、道路側だけに波を出す', () => {
    const [beam, posts, ...rest] = buildWallGuardrailMeshes([rail(0, [false, false])]);
    expect(rest).toEqual([]);
    const [along, out, up] = ranges(alongRail(beam, 0));
    expect(along).toEqual([0, 4]);
    expect(out[0]).toBe(0);
    expect(out[1]).toBeGreaterThan(0.05);
    expect(up).toEqual([5.4, 5.75]);
    const [, postOut, postUp] = ranges(alongRail(posts, 0));
    // 支柱は 7 角形: 0.13 + 半径 × sin(4π/7)
    expect(postOut).toEqual([-0.186, 0.01]);
    expect(postUp).toEqual([5, 5.7]);
  });

  it.each<[[boolean, boolean], number[]]>([
    [
      [true, false],
      [0.001, 4],
    ],
    [
      [false, true],
      [0, 3.999],
    ],
  ])('端（%j）の袖ビームは、列の長さの中で裏側へ約 26cm 巻き込む', (isEnd, extent) => {
    const [beam, , reflector] = buildWallGuardrailMeshes([rail(0, isEnd)]);
    const wave = ranges(alongRail(buildWallGuardrailMeshes([rail(0, [false, false])])[0], 0))[1][1];
    const [along, out, up] = ranges(alongRail(beam, 0));
    expect(along).toEqual(extent);
    // 最も深いのは 207° × 4/5 の点: 0.13 ×（1 − cos 165.6°）
    expect(out[0]).toBeCloseTo(wave + 0.01 - 0.256, 3);
    expect(out[1]).toBeCloseTo(wave + 0.01, 3);
    expect(up).toEqual([5.4, 5.75]);
    const at = ranges(alongRail(reflector, 0));
    const x = isEnd[0] ? 0 : LENGTH;
    expect((at[0][0] + at[0][1]) / 2).toBeCloseTo(x, 3);
    expect(at[2][1]).toBeCloseTo(5.9, 3);
  });

  it.each<[[boolean, boolean], number[]]>([
    [
      [true, false],
      [0.48, 4],
    ],
    [
      [false, true],
      [0, 3.52],
    ],
  ])('端（%j）では、波形のビームを袖ビームと 5cm 重なる所で止める', (isEnd, extent) => {
    const [beam] = buildWallGuardrailMeshes([rail(0, isEnd)]);
    const crest = alongRail(beam, 0).filter((v) => Math.abs(v[1] - 0.08) < 1e-6);
    expect(ranges(crest)[0]).toEqual(extent);
  });

  it('支柱は全頂点に色を持ち、灰色の柱と橙色の反射材に塗り分ける', () => {
    const [, posts] = buildWallGuardrailMeshes([rail(0, [false, false])]);
    const [pos, col] = [posts.geometry.getAttribute('position'), posts.geometry.getAttribute('color')];
    expect(col.count).toBe(pos.count);
    const colors = Array.from({ length: col.count }, (_, i) => new THREE.Color().fromBufferAttribute(col, i).getHex());
    expect([colors[0], colors.at(-1)]).toEqual([0xd9dee3, 0xffb347]);
    expect(new Set(colors).size).toBe(2);
  });
});
