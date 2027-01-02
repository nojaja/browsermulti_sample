import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type GlowQuad, poolQuad } from '../../../src/domain/vfx/nightLights';
import { buildNightGlowMesh } from '../../../src/map/lighting/NightGlowMesh';

/**
 * 細かい起伏のある地面（光だまりを最も細かく分割させる）
 * @param x X 座標
 * @param y Y 座標
 * @returns 高さ [m]
 */
const bumpy = (x: number, y: number): number => Math.sin(x * 2) * Math.cos(y * 2);

/**
 * 中心 (0, 0) 付近の光だまり
 * @param extra 上書きする項目
 * @returns 光る板
 */
function pool(extra: Partial<GlowQuad> = {}): GlowQuad {
  return { ...poolQuad(0, 0, 0.05, 2, [0.5, 0.25, 0.1]), ...extra };
}

/**
 * 頂点属性を頂点ごとに読む
 * @param mesh メッシュ
 * @param name 属性名
 * @returns 頂点ごとの値
 */
function read(mesh: THREE.Mesh, name: string): number[][] {
  const attr = mesh.geometry.getAttribute(name);
  return Array.from({ length: attr.count }, (_, i) =>
    Array.from({ length: attr.itemSize }, (__, k) => attr.getComponent(i, k)),
  );
}

describe('分割した光だまりの頂点と三角形', () => {
  it('2 枚とも、板ごとの頂点だけを使って全体をすき間も重なりもなく覆う', () => {
    const mesh = buildNightGlowMesh([pool(), pool()], bumpy) as THREE.Mesh;
    const uv = read(mesh, 'uv');
    const index = [...(mesh.geometry.getIndex() as THREE.BufferAttribute).array];
    const perPool = uv.length / 2;
    const n = Math.sqrt(perPool) - 1;
    expect(n).toBeGreaterThan(1);
    expect(index).toHaveLength(2 * n * n * 6);
    for (const k of [0, 1]) {
      const own = index.slice(k * n * n * 6, (k + 1) * n * n * 6);
      expect([Math.min(...own), Math.max(...own)]).toEqual([k * perPool, (k + 1) * perPool - 1]);
      const cells = new Set<string>();
      for (let t = 0; t < own.length; t += 3) {
        const [a, b, c] = [own[t], own[t + 1], own[t + 2]].map((i) => uv[i]);
        const area = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
        expect(area).toBeCloseTo(1 / (2 * n * n), 4);
        cells.add([a, b, c].map((p) => p.map((v) => Math.round(v * n)).join()).join('/'));
      }
      expect(cells.size).toBe(n * n * 2);
    }
  });

  it('角ごとの明るさを、分割した格子点で線形に補間する', () => {
    const quad = pool({ cornerScale: [0.2, 0.6, 1, 0.4] });
    const mesh = buildNightGlowMesh([quad], bumpy) as THREE.Mesh;
    const [uv, color] = [read(mesh, 'uv'), read(mesh, 'color')];
    for (const [i, [u, v]] of uv.entries()) {
      const scale = (0.2 + 0.4 * u) * (1 - v) + (0.4 + 0.6 * u) * v;
      expect(color[i][0]).toBeCloseTo(0.5 * scale, 2);
      expect(color[i][3]).toBe(1);
    }
  });

  it('色の成分に 1 を超える板が 1 枚でもあれば小数で持ち、無ければ 1 バイトで持つ', () => {
    const large = buildNightGlowMesh([pool(), pool({ rgb: [3, 0.5, 0] })]) as THREE.Mesh;
    expect(large.geometry.getAttribute('color').array).toBeInstanceOf(Float32Array);
    expect(read(large, 'color')[4]).toEqual([3, 0.5, 0, 1]);
    const small = (buildNightGlowMesh([pool()]) as THREE.Mesh).geometry.getAttribute('color');
    expect(small.array).toBeInstanceOf(Uint8Array);
    expect(small.normalized).toBe(true);
    expect(small.array[3]).toBe(255);
  });
});
