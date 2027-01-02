import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createFalloffTexture } from '../../../src/map/environment/FalloffTexture';
import { createTreeGeometry, getParkTreeMaterial, getTreeTexture } from '../../../src/map/environment/ParkTreeMesh';

describe('植生と光のテクスチャ', () => {
  it('樹冠のアトラスはsRGBの切り抜きで、全チャンクが同じテクスチャを使う', () => {
    const tex = getTreeTexture();
    expect(getTreeTexture()).toBe(tex);
    expect(tex).toMatchObject({
      colorSpace: THREE.SRGBColorSpace,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
      version: 1,
    });
    const { data, width, height } = tex.image;
    expect([width, height]).toEqual([576, 64]);
    expect(data).toHaveLength(147456);
    const trunk = (15 * width + 520) * 4;
    expect(Array.from(data.slice(trunk, trunk + 4))).toEqual([92, 74, 58, 255]);
    const leaf = (32 * width + 32) * 4;
    expect(data[leaf]).toBeGreaterThanOrEqual(52);
    expect(data[leaf + 1]).toBeGreaterThan(data[leaf]);
    expect(data[leaf + 2]).toBeLessThan(data[leaf]);
    expect(data[leaf + 3]).toBe(255);
    expect(data[3]).toBe(0);
  });

  it('減衰サンプルはピクセルの中心で取り、範囲を超えたアルファを上下で止める', () => {
    const tex = createFalloffTexture((u, v) => 2 * u - v / 2);
    expect(tex.image.width).toBe(64);
    expect(tex.image.height).toBe(64);
    expect(tex).toMatchObject({
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
      version: 1,
    });
    const data = tex.image.data;
    const left = 63 * 64 * 4;
    const right = 63 * 4;
    const fractional = (34 * 64 + 15) * 4;
    expect(Array.from(data.slice(left, left + 4))).toEqual([255, 255, 255, 0]);
    expect(Array.from(data.slice(right, right + 4))).toEqual([255, 255, 255, 255]);
    expect(Array.from(data.slice(fractional, fractional + 4))).toEqual([255, 255, 255, 55]);
    expect(Array.from(data.slice(0, 4))).toEqual([255, 255, 255, 3]);
  });
});

describe('樹冠の頂点属性', () => {
  it('幹の2面だけが最後のコマを使い、樹冠は下から順に別のコマと色を使う', () => {
    const geometry = createTreeGeometry();
    const position = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    const color = geometry.getAttribute('color');
    const wind = geometry.getAttribute('aShellT');
    const normal = geometry.getAttribute('normal');
    expect(Array.from(position.array.slice(0, 12))).toEqual(
      [-0.07, 0, 0, 0.07, 0, 0, 0.07, 0.48, 0, -0.07, 0.48, 0].map(Math.fround),
    );
    expect(Array.from(position.array.slice(12, 24))).toEqual(
      [0, 0, -0.07, 0, 0, 0.07, 0, 0.48, 0.07, 0, 0.48, -0.07].map(Math.fround),
    );
    expect(Array.from(uv.array.slice(0, 8))).toEqual([8 / 9, 0, 1, 0, 1, 1, 8 / 9, 1].map(Math.fround));
    expect(Array.from(uv.array.slice(16, 24))).toEqual([0, 0, 1 / 9, 0, 1 / 9, 1, 0, 1].map(Math.fround));
    expect(Array.from(uv.array.slice(-8))).toEqual([7 / 9, 0, 8 / 9, 0, 8 / 9, 1, 7 / 9, 1].map(Math.fround));
    expect([position.getY(8), position.getY(12), position.getY(36)]).toEqual([
      expect.closeTo(0.38),
      expect.closeTo(0.468571),
      1,
    ]);
    expect([color.getX(0), color.getY(8), color.getZ(36)]).toEqual([0.75, expect.closeTo(0.55), 1]);
    expect([wind.getX(4), wind.getX(12), wind.getX(36)]).toEqual([0, expect.closeTo(1 / 7), 1]);
    expect(Array.from(normal.array.slice(-3))).toEqual([0, 1, 0]);
    // 真上から見て手前の断面から描き、隠れる葉を塗らない（幹は最後）
    const order = Array.from(geometry.index?.array ?? []);
    const quads = order.filter((_, i) => i % 6 === 0);
    expect(quads.slice(0, 10)).toEqual([36, 32, 28, 24, 20, 16, 12, 8, 4, 0]);
    // 続けて、遠くで使う間引いた断面 4 枚と幹。最も太い断面（下から 3 枚目）を残し、輪郭を変えない
    expect(quads.slice(10)).toEqual([36, 32, 24, 16, 4, 0]);
    expect(geometry.drawRange).toEqual({ start: 0, count: 60 });
    expect(order.slice(0, 6)).toEqual([36, 37, 38, 36, 38, 39]);
  });

  it('同じ時刻uniformはマテリアルを共有し、別世界の風は独立して更新できる', () => {
    const wind = { value: 7 };
    const a = getParkTreeMaterial(wind);
    const b = getParkTreeMaterial({ value: 7 });
    expect(a).toBe(getParkTreeMaterial(wind));
    expect(a).not.toBe(b);
    expect(a).toMatchObject({ side: THREE.DoubleSide, vertexColors: true, alphaTest: 0.5 });
    expect(a.map).toBe(b.map);
    expect(a.userData.gpuWindUniform).toBe(wind);
    expect(a.customProgramCacheKey()).toBe('park-tree-canopy');
  });
});
