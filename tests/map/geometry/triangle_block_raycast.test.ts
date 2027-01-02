/**
 * 統合メッシュのレイ交差判定（三角形ブロックの枝刈り）が、Three.js の全走査と同じ結果を返すこと
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { meshHitsRay } from '../../../src/map/geometry/TriangleBlockRaycast';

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

describe('ブロックの外接箱の使い回しと、分割しないメッシュ', () => {
  /**
   * 頂点の読み取り回数を数えながら、板の間を通るレイを当てる
   * @param mesh メッシュ
   * @returns 外接箱を作り直したか（全頂点を読んだか）
   */
  function rebuilds(mesh: THREE.Mesh): boolean {
    const read = vi.spyOn(mesh.geometry.attributes.position as THREE.BufferAttribute, 'getZ');
    expect(meshHitsRay(mesh, downRay(5), [])).toBe(false);
    const calls = read.mock.calls.length;
    read.mockRestore();
    return calls >= 300 * 6;
  }

  it('頂点とインデックスが同じ間は外接箱を使い回し、どちらかが変わると作り直す', () => {
    const mesh = makeStripMesh(300, true);
    const { geometry } = mesh;
    expect([rebuilds(mesh), rebuilds(mesh)]).toEqual([true, false]);
    geometry.attributes.position.needsUpdate = true;
    expect([rebuilds(mesh), rebuilds(mesh)]).toEqual([true, false]);
    (geometry.index as THREE.BufferAttribute).needsUpdate = true;
    expect([rebuilds(mesh), rebuilds(mesh)]).toEqual([true, false]);
    // 版の番号が同じでも、別の配列に差し替えたら作り直す
    geometry.setAttribute('position', geometry.attributes.position.clone());
    (geometry.attributes.position as THREE.BufferAttribute).version = 1;
    expect([rebuilds(mesh), rebuilds(mesh)]).toEqual([true, false]);
    geometry.setIndex((geometry.index as THREE.BufferAttribute).clone());
    (geometry.index as THREE.BufferAttribute).version = 1;
    expect([rebuilds(mesh), rebuilds(mesh)]).toEqual([true, false]);
  });

  it('外接球に届かないレイ・見えないレイヤーでは、外接箱を作らない', () => {
    const away = makeStripMesh(300, true);
    away.position.z = 50000;
    away.updateMatrixWorld(true);
    away.geometry.computeBoundingSphere();
    expect(rebuilds(away)).toBe(false);
    const hidden = makeStripMesh(300, true);
    hidden.layers.set(3);
    expect(rebuilds(hidden)).toBe(false);
  });

  it('外接球は、無いときに 1 度だけ求める', () => {
    const mesh = makeStripMesh(300, true);
    expect(mesh.geometry.boundingSphere).toBeNull();
    const compute = vi.spyOn(mesh.geometry, 'computeBoundingSphere');
    probe(mesh);
    expect(compute).toHaveBeenCalledTimes(1);
  });

  it('Three.js に任せるメッシュは、描画範囲を変えずに 1 回だけ調べる', () => {
    const [skinned, batched, instanced, morphed, lateStart, shortRange, multi] = Array.from({ length: 7 }, () =>
      makeStripMesh(300, true),
    );
    Object.assign(skinned, { isSkinnedMesh: true });
    Object.assign(batched, { isBatchedMesh: true });
    Object.assign(instanced, { isInstancedMesh: true });
    morphed.geometry.morphAttributes.position = [morphed.geometry.attributes.position as THREE.BufferAttribute];
    lateStart.geometry.setDrawRange(6, Infinity);
    shortRange.geometry.setDrawRange(0, 600);
    multi.material = [new THREE.MeshBasicMaterial()];
    // 128 三角形（1 ブロック）ちょうど
    const oneBlock = makeStripMesh(64, true);
    const empty = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    for (const mesh of [skinned, batched, instanced, morphed, lateStart, shortRange, multi, oneBlock, empty]) {
      const range = { ...mesh.geometry.drawRange };
      const raycaster = downRay(5);
      const seen: unknown[] = [];
      vi.spyOn(raycaster, 'intersectObject').mockImplementation((_object, _recursive, hits = []) => {
        seen.push({ ...mesh.geometry.drawRange });
        return hits;
      });
      expect(meshHitsRay(mesh, raycaster, [])).toBe(false);
      expect(seen).toEqual([range]);
    }
  });

  it('頂点の位置がどの向きにずれていても、板の端まで正しく判定する', () => {
    // 負の座標と、Y・Z にもずれのある板
    const mesh = makeStripMesh(300, true);
    mesh.geometry.translate(-1500, -7, -3);
    /**
     * 真下を向くレイで調べる
     * @param x X 座標
     * @param z Z 座標
     * @returns 当たれば true
     */
    const hits = (x: number, z: number): boolean => {
      const ray = new THREE.Raycaster(new THREE.Vector3(x, 10, z), new THREE.Vector3(0, -1, 0), 0, 100);
      const got = meshHitsRay(mesh, ray, []);
      expect(got).toBe(ray.intersectObject(mesh, false).length > 0);
      return got;
    };
    for (const i of [0, 63, 64, 170, 299]) {
      const x = i * 10 - 1500;
      expect([hits(x + 0.999, -2.001), hits(x + 0.001, -2.999), hits(x + 1.01, -2.5), hits(x + 0.5, -1.9)]).toEqual([
        true,
        true,
        false,
        false,
      ]);
    }
  });

  it('平らな面に沿うレイでも、丸めで箱を外さない', () => {
    const mesh = makeStripMesh(300, true);
    const ray = new THREE.Raycaster(new THREE.Vector3(-5, 0.0005, 0.5), new THREE.Vector3(1, 0, 0), 0, 10000);
    const seen = vi.spyOn(ray, 'intersectObject');
    meshHitsRay(mesh, ray, []);
    // 300 枚 = 600 三角形 = 5 ブロックすべてを調べる
    expect(seen).toHaveBeenCalledTimes(5);
  });

  it('前回の交差の配列を空にしてから調べる', () => {
    const hits = [{} as THREE.Intersection];
    expect(meshHitsRay(makeStripMesh(300, true), downRay(5), hits)).toBe(false);
    expect(hits).toEqual([]);
  });
});
