import { expect, it } from 'vitest';
import { GeometryBufferBuilder } from '../../../src/map/geometry/GeometryBufferBuilder';

it('空の間は形状を作らず、四角形を対角線で分割して対応するUVと色を保つ', () => {
  const builder = new GeometryBufferBuilder();
  expect(builder.build()).toBeNull();
  builder.pushQuad([0, 0, 0], [2, 0, 0], [2, 1, 0], [0, 1, 0], { u0: 0, v0: 0, u1: 0.5, v1: 1 }, [1, 0, 0]);
  const geometry = builder.build();
  expect(geometry?.getAttribute('position').count).toBe(6);
  expect(Array.from(geometry?.getAttribute('uv').array ?? [])).toEqual([0, 0, 0.5, 0, 0.5, 1, 0, 0, 0.5, 1, 0, 1]);
  expect(geometry?.getAttribute('color').getX(5)).toBe(1);
  expect(geometry?.getAttribute('normal').getZ(0)).toBe(1);
  geometry?.dispose();
});
