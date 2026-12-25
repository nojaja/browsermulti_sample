/**
 * 統合メッシュのレイ交差判定（三角形ブロックの枝刈り）が、Three.js の全走査と同じ結果を返すこと
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { meshHitsRay } from '../src/map/TriangleBlockRaycast';

/**
 * 10m 間隔で並ぶ、上向きの 1m 四方の板 n 枚を 1 つに統合したメッシュを作る
 * @param n 枚数
 * @param indexed インデックス付きにするか
 * @returns メッシュ
 */
function makeStripMesh(n: number, indexed: boolean): THREE.Mesh {
  const corners = [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 0],
  ];
  const order = [0, 1, 2, 0, 2, 3];
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < n; i++) {
    const used = indexed ? corners : order.map((k) => corners[k]);
    for (const [x, z] of used) vertices.push(i * 10 + x, 0, z);
    if (indexed) indices.push(...order.map((k) => i * 4 + k));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  if (indexed) geometry.setIndex(indices);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
}

/**
 * 真下を向くレイ
 * @param x X 座標
 * @param far 届く距離
 * @returns レイキャスター
 */
function downRay(x: number, far = 100): THREE.Raycaster {
  return new THREE.Raycaster(new THREE.Vector3(x, 10, 0.4), new THREE.Vector3(0, -1, 0), 0, far);
}

/**
 * 10m ごとの板の上と、板の間の地点で、当たるかどうかを調べる
 * @param mesh メッシュ
 * @param offset メッシュの X 方向のずれ
 * @returns [板の上, 板の間] の結果の組（先頭・中央・末尾の板）
 */
function probe(mesh: THREE.Mesh, offset = 0): boolean[] {
  return [0, 150, 299].flatMap((i) => [0.5, 5].map((dx) => meshHitsRay(mesh, downRay(offset + i * 10 + dx), [])));
}

const ON_PLATES_ONLY = [true, false, true, false, true, false];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('三角形ブロックによるレイ交差判定', () => {
  it.each([true, false])('板に当たるときだけ true を返し、調べる三角形は一部だけ（インデックス: %s）', (indexed) => {
    const mesh = makeStripMesh(300, indexed);
    const triangle = vi.spyOn(THREE.Ray.prototype, 'intersectTriangle');

    expect(probe(mesh)).toEqual(ON_PLATES_ONLY);
    expect(triangle.mock.calls.length).toBeLessThanOrEqual(6 * 128);
    expect(mesh.geometry.drawRange).toEqual({ start: 0, count: Infinity });
  });

  it('メッシュを動かしても、ワールド座標のレイで判定する', () => {
    const mesh = makeStripMesh(300, true);
    mesh.position.x = 500;
    mesh.updateMatrixWorld(true);

    expect(probe(mesh, 500)).toEqual(ON_PLATES_ONLY);
    expect(meshHitsRay(mesh, downRay(0.5), [])).toBe(false);
  });

  it('届く距離より遠い面・レイヤーの違うメッシュには当たらない', () => {
    const mesh = makeStripMesh(300, true);

    expect(meshHitsRay(mesh, downRay(0.5, 9), [])).toBe(false);
    mesh.layers.set(3);
    expect(meshHitsRay(mesh, downRay(0.5), [])).toBe(false);
  });

  it('頂点を更新すると外接箱を作り直す', () => {
    const mesh = makeStripMesh(300, true);
    expect(meshHitsRay(mesh, downRay(5), [])).toBe(false);

    const position = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let v = 0; v < 4; v++) position.setX(v, position.getX(v) + 4.5);
    position.needsUpdate = true;

    expect(meshHitsRay(mesh, downRay(5), [])).toBe(true);
  });

  it('描画範囲を絞ったメッシュ・複数マテリアル・小さいメッシュは Three.js の判定と同じ', () => {
    const partial = makeStripMesh(300, true);
    partial.geometry.setDrawRange(6, 6);
    expect([0.5, 10.5].map((x) => meshHitsRay(partial, downRay(x), []))).toEqual([false, true]);
    expect(partial.geometry.drawRange).toEqual({ start: 6, count: 6 });

    const multi = makeStripMesh(300, true);
    multi.geometry.addGroup(0, 6, 0);
    multi.material = [new THREE.MeshBasicMaterial()];
    expect([0.5, 10.5].map((x) => meshHitsRay(multi, downRay(x), []))).toEqual([true, false]);

    const small = makeStripMesh(2, false);
    expect([0.5, 5, 10.5].map((x) => meshHitsRay(small, downRay(x), []))).toEqual([true, false, true]);
  });

  it('インスタンス描画のメッシュは各インスタンスの位置で判定する', () => {
    const source = makeStripMesh(300, true);
    const mesh = new THREE.InstancedMesh(source.geometry, new THREE.MeshBasicMaterial(), 1);
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 0, 0));

    expect([0.5, 3.5].map((x) => meshHitsRay(mesh, downRay(x), []))).toEqual([false, true]);
  });
});
