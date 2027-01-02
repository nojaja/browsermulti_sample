import { expect, it } from 'vitest';
import {
  circleIntersectsConvexPolygon,
  wallPositionInRect,
} from '../../../../../src/game-app/game/systems/collision/MapCollisionGeometry';

it('斜めの壁に対する位置は中央を基準にし、壁から離れた矩形を除く', () => {
  const wall = { x0: 0, y0: 0, x1: 10, y1: 10 };
  expect(wallPositionInRect(wall, 4, 6, 4, 6)).toBe(0.5);
  expect(wallPositionInRect(wall, 11, 12, 4, 6)).toBe(-1);
});

it('建物の角は外接矩形でなく円と頂点の距離で判定する', () => {
  const poly: [number, number][] = [
    [0, 0],
    [10, 0],
    [0, 10],
  ];
  expect(circleIntersectsConvexPolygon(-3, -4, 4.99, poly)).toBe(false);
  expect(circleIntersectsConvexPolygon(-3, -4, 5.01, poly)).toBe(true);
});
