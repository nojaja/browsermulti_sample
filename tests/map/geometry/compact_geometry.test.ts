import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { compactStaticGeometry } from '../../../src/map/geometry/CompactGeometry';

/** 四角形 1 枚の 6 頂点（角 0・1・2・0・2・3） */
const QUAD = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0];

/**
 * 四角形を 2m おきに並べた位置
 * @param quads 四角形の数
 * @returns 位置の成分
 */
function placedQuads(quads: number): number[] {
  return Array.from({ length: quads }, (_, q) => QUAD.map((v, i) => (i % 3 === 0 ? v + q * 2 : v))).flat();
}

/**
 * 四角形を並べた、添字の無いメッシュを作る
 * @param quads 四角形の数
 * @param color 色の成分
 * @returns メッシュ
 */
function quadMesh(quads: number, color = [0.25, 0.5, 1]): THREE.Mesh<THREE.BufferGeometry> {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(placedQuads(quads), 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(repeat([0, 0, -1], quads * 6), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(repeat(color, quads * 6), 3));
  return new THREE.Mesh(geometry);
}

/**
 * 三角形の並び順に、頂点の値を取り出す
 * @param geometry ジオメトリ
 * @param name 頂点属性の名前
 * @returns 頂点ごとの値
 */
function drawnValues(geometry: THREE.BufferGeometry, name: string): number[][] {
  const attribute = geometry.getAttribute(name);
  const count = geometry.index?.count ?? attribute.count;
  return Array.from({ length: count }, (_, i) => {
    const v = geometry.index?.getX(i) ?? i;
    return [attribute.getX(v), attribute.getY(v), attribute.getZ(v)];
  });
}

/**
 * 同じ並びを繰り返す
 * @param values 並び
 * @param count 回数
 * @returns 並べた値
 */
function repeat(values: number[], count: number): number[] {
  return Array.from({ length: count }, () => values).flat();
}

describe('静的なメッシュの頂点データの圧縮', () => {
  it('同じ頂点をまとめ、描く形・法線・色は変えない', () => {
    const mesh = quadMesh(3);
    const before = ['position', 'normal', 'color'].map((name) => drawnValues(mesh.geometry, name));
    compactStaticGeometry(new THREE.Group().add(mesh));
    expect(mesh.geometry.getAttribute('position').count).toBe(12);
    expect(mesh.geometry.index?.array).toBeInstanceOf(Uint16Array);
    ['position', 'normal', 'color'].forEach((name, i) => {
      drawnValues(mesh.geometry, name).forEach((value, v) =>
        value.forEach((x, k) => expect(x).toBeCloseTo(before[i][v][k], 4)),
      );
    });
  });

  it('法線は 1 頂点 4 バイト、色は 8 バイトにする', () => {
    const { geometry } = quadMesh(1);
    compactStaticGeometry(new THREE.Mesh(geometry));
    const [normals, colors] = ['normal', 'color'].map(
      (name) => (geometry.getAttribute(name) as THREE.InterleavedBufferAttribute).data.array,
    );
    expect(normals).toEqual(Int8Array.from([0, 0, -127, 0, 0, 0, -127, 0, 0, 0, -127, 0, 0, 0, -127, 0]));
    expect(colors.byteLength).toBe(4 * 8);
  });

  it('1 を超える色は小数のまま残し、丸めの誤差で 1 をわずかに超える値は 1 とする', () => {
    const bright = quadMesh(1, [2, 0, 0]);
    compactStaticGeometry(bright);
    expect(bright.geometry.getAttribute('color').getX(0)).toBe(2);
    const rounded = quadMesh(1, [1.00001, 0, 0]);
    compactStaticGeometry(rounded);
    expect(rounded.geometry.getAttribute('color')).toBeInstanceOf(THREE.InterleavedBufferAttribute);
    expect(rounded.geometry.getAttribute('color').getX(0)).toBe(1);
  });

  it('離れた三角形どうしでも、同じ頂点は 1 つにまとめる', () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...QUAD, ...QUAD.slice(0, 9)], 3));
    compactStaticGeometry(new THREE.Mesh(geometry));
    expect(Array.from(geometry.index?.array ?? [])).toEqual([0, 1, 2, 0, 2, 3, 0, 1, 2]);
    expect(geometry.getAttribute('position').count).toBe(4);
  });

  it('属性がひとつでも違う頂点はまとめず、重なりが無ければ添字を付けない', () => {
    const { geometry } = quadMesh(1);
    geometry.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        Float32Array.from({ length: 12 }, (_, i) => i),
        2,
      ),
    );
    compactStaticGeometry(new THREE.Mesh(geometry));
    expect(geometry.index).toBeNull();
    expect(geometry.getAttribute('position').count).toBe(6);
  });

  it('頂点が 65536 を超えるときだけ、添字を 32bit にする', () => {
    const [small, large] = [16384, 16385].map((quads) => quadMesh(quads));
    compactStaticGeometry(new THREE.Group().add(small, large));
    expect(small.geometry.index?.array).toBeInstanceOf(Uint16Array);
    expect(large.geometry.index?.array).toBeInstanceOf(Uint32Array);
    expect(large.geometry.index?.getX(16385 * 6 - 1)).toBe(16385 * 4 - 1);
  });

  it('0 より小さい色と、4 成分の色は、小数のまま残す', () => {
    const negative = quadMesh(1, [-0.5, 0, 0]);
    compactStaticGeometry(negative);
    expect(negative.geometry.getAttribute('color').getX(0)).toBe(-0.5);
    const { geometry } = quadMesh(1);
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(repeat([0.1, 0.2, 0.3, 0.4], 6), 4));
    compactStaticGeometry(new THREE.Mesh(geometry));
    expect(geometry.getAttribute('color').itemSize).toBe(4);
    expect(geometry.getAttribute('color').getW(0)).toBeCloseTo(0.4, 6);
  });

  it('ひとつでもまとめた配列を使う属性があれば、頂点を組み替えない', () => {
    const { geometry } = quadMesh(1);
    const packed = new THREE.InterleavedBuffer(new Float32Array(12), 2);
    geometry.setAttribute('uv', new THREE.InterleavedBufferAttribute(packed, 2, 0));
    compactStaticGeometry(new THREE.Mesh(geometry));
    expect(geometry.index).toBeNull();
    expect(geometry.getAttribute('position').count).toBe(6);
  });

  it('既に添字があれば、使われていない重なった頂点が残っていても添字を変えない', () => {
    const { geometry } = quadMesh(1);
    geometry.setIndex([3, 4, 5]);
    compactStaticGeometry(new THREE.Mesh(geometry));
    expect(Array.from(geometry.index?.array ?? [])).toEqual([3, 4, 5]);
    expect(geometry.getAttribute('position').count).toBe(6);
  });

  it('既に添字のあるもの・インスタンス描画の頂点は組み替えず、2 回かけても変わらない', () => {
    const { geometry } = quadMesh(1);
    const instanced = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 1);
    compactStaticGeometry(new THREE.Group().add(instanced, new THREE.Object3D()));
    expect(geometry.index).toBeNull();
    const mesh = new THREE.Mesh(geometry);
    compactStaticGeometry(mesh);
    const { index } = geometry;
    const normal = geometry.getAttribute('normal');
    compactStaticGeometry(mesh);
    expect(geometry.index).toBe(index);
    expect(geometry.getAttribute('normal')).toBe(normal);
  });

  it('後に続く頂点や重なりの深さに関わらず、同じ頂点を 1 つにまとめる', () => {
    // 位置と向きの組: 遠い点, 同じ位置で向きだけ違う 2 つ, 1 つ目の繰り返し
    const [far, up, side] = [
      [5, 5, 5, 0, 1, 0],
      [1, 2, 3, 0, 1, 0],
      [1, 2, 3, 1, 0, 0],
    ];
    /**
     * 頂点を並べて圧縮したときの添字
     * @param vertices 頂点（位置と向き）
     * @returns 添字
     */
    const indexOf = (vertices: number[][]): number[] => {
      const geometry = new THREE.BufferGeometry();
      const [position, normal] = [0, 3].map((from) => vertices.flatMap((v) => v.slice(from, from + 3)));
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      compactStaticGeometry(new THREE.Mesh(geometry));
      return Array.from(geometry.index?.array ?? []);
    };
    expect(indexOf([far, up, side, up])).toEqual([0, 1, 2, 1]);
    expect(indexOf([up, far, up, side, up, up])).toEqual([0, 1, 0, 2, 0, 0]);
  });
});
