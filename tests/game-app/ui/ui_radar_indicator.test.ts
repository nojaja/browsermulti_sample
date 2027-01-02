import { describe, expect, it } from 'vitest';
import { PLAYER_COLORS } from '../../../src/game-app/game/constants';
import { computeNameTags, computeOrbitArrowPositions, computeRadarIndicators } from '../../../src/game-app/ui/RadarIndicator';

describe('レーダーとワールド空間の表示座標', () => {
  it('自分、死亡中、透明化中の相手を除き、残った相手への角度、距離、識別色を返す', () => {
    const self = { id: 'self', x: 20, y: 10 };
    const target = { id: 'opponent', x: 17, y: 14, alive: true, invisTimer: 0, colorIndex: 1, isTagTarget: true };
    const visible = computeRadarIndicators(self, [
      target,
      { ...target, id: self.id },
      { ...target, id: 'dead', alive: false },
      { ...target, id: 'hidden', invisTimer: 1 },
    ]);
    expect(visible).toEqual([
      {
        id: 'opponent',
        angleRad: Math.atan2(4, -3),
        distanceMeters: 5,
        colorHex: PLAYER_COLORS[1],
        isTagTarget: true,
      },
    ]);
  });

  it.each([
    [0, 0.15, 0.55],
    [3, 0.5, 0.775],
    [6, 1, 1],
    [50, 1, 1],
    [225, 0.5, 0.675],
    [400, 0, 0.35],
    [450, 0, 0.35],
  ])('%dm先の相手は透明度 %d、倍率 %d で斜め方向に表示する', (distanceMeters, alpha, scale) => {
    const [arrow] = computeOrbitArrowPositions(10, 20, false, [
      {
        id: 'opponent',
        angleRad: Math.PI / 4,
        distanceMeters,
        colorHex: '#facc15',
        isTagTarget: false,
      },
    ]);
    const offset = 2.8 / Math.sqrt(2);
    expect(arrow.worldX).toBeCloseTo(10 + offset);
    expect(arrow.worldY).toBeCloseTo(20 + offset);
    expect(arrow.alpha).toBeCloseTo(alpha);
    expect(arrow.scale).toBeCloseTo(scale);
  });

  it('徒歩と乗車中の相手にそれぞれの高さと識別色でネームタグを付ける', () => {
    const player = {
      id: 'walker',
      name: 'Walker',
      x: 10,
      y: 20,
      z: 2,
      alive: true,
      invisTimer: 0,
      colorIndex: 1,
      inVehicle: false,
    };
    const tags = computeNameTags('self', [
      player,
      { ...player, id: 'driver', name: 'Driver', inVehicle: true, colorIndex: 2 },
      { ...player, id: 'dead', alive: false },
    ]);
    expect(tags).toEqual([
      {
        id: 'walker',
        name: 'Walker',
        worldX: 10,
        worldY: 20.9,
        worldZ: 2,
        colorHex: PLAYER_COLORS[1],
        inVehicle: false,
      },
      {
        id: 'driver',
        name: 'Driver',
        worldX: 10,
        worldY: 21.4,
        worldZ: 2,
        colorHex: PLAYER_COLORS[2],
        inVehicle: true,
      },
    ]);
  });
});
