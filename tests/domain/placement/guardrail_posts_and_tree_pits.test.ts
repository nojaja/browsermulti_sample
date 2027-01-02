import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { StreetTreePlacement } from '../../../src/domain/placement/streetTrees';
import { buildAwningAndPoleMesh, buildGuardrailMesh } from '../../../src/map/environment/StreetDressingMesh';

/** 箱 1 つの頂点数（側面 4 枚と上面を三角形 2 つずつ） */
const BOX_VERTICES = 30;

/**
 * 連続した頂点の範囲
 * @param mesh メッシュ
 * @param first 始めの頂点
 * @param count 頂点の数
 * @returns 外接箱
 */
function boxAt(mesh: THREE.Mesh, first: number, count: number): THREE.Box3 {
  const pos = mesh.geometry.getAttribute('position');
  const points = Array.from({ length: count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, first + i));
  return new THREE.Box3().setFromPoints(points);
}

/**
 * 東向き・水平な柵のメッシュ
 * @param length 長さ [m]
 * @returns メッシュ
 */
function guardrail(length: number): THREE.Mesh {
  return buildGuardrailMesh([{ x: 10, y: 20, z: 1, slope: 0, angleRad: 0, length }]) as THREE.Mesh;
}

describe('ガードパイプの支柱', () => {
  it.each([
    [0.5, [0]],
    [2.4, [-0.6, 0.6]],
    [3.5, [-1.167, 0, 1.167]],
    [3.6, [-1.62, -0.594, 0.594, 1.62]],
  ])('長さ %f m の柵は、中心から %j の位置に支柱を立てる', (length, offsets) => {
    const mesh = guardrail(length);
    // 接地影・上段・中段の 3 本の後に支柱が続く
    const posts = mesh.geometry.getAttribute('position').count / BOX_VERTICES - 3;
    const centers = Array.from({ length: posts }, (_, i) => {
      const box = boxAt(mesh, (i + 3) * BOX_VERTICES, BOX_VERTICES);
      return box.getCenter(new THREE.Vector3()).x - 10;
    });
    expect(centers).toHaveLength(offsets.length);
    for (const [i, c] of centers.entries()) expect(c).toBeCloseTo(offsets[i], 3);
  });

  it('頂点の色と法線を持つ両面の材質で描き、柵が無ければ作らない', () => {
    const mesh = guardrail(2);
    const { vertexColors, side } = mesh.material as THREE.MeshLambertMaterial;
    expect([mesh.name, vertexColors, side]).toEqual(['streetGuardrails', true, THREE.DoubleSide]);
    expect(mesh.geometry.getAttribute('normal').count).toBe(mesh.geometry.getAttribute('position').count);
    expect(guardrail(3).material, 'チャンクをまたいで材質を共有する').toBe(mesh.material);
    expect(buildGuardrailMesh([])).toBeNull();
  });
});

describe('植樹桝', () => {
  it('1.2m 角の縁石の枠の中に、12cm ずつ内側へ入った土を少し高く置く', () => {
    const tree = { x: 5, y: 8, pitAngle: 0 } as StreetTreePlacement;
    /** @returns 地面の高さ */
    const groundAt = () => 2;
    const mesh = buildAwningAndPoleMesh([], [], [], [], [], { trees: [tree], groundAt }) as THREE.Mesh;
    const layers = [0, 6].map((first) => boxAt(mesh, first, 6));
    const sizes = layers.map((b) => [b.max.x - b.min.x, b.max.z - b.min.z, b.min.y]);
    for (const [i, v] of sizes.flat().entries()) expect(v).toBeCloseTo([1.2, 1.2, 2.02, 0.96, 0.96, 2.035][i], 4);
  });
});
