import { expect, it, vi } from 'vitest';
import { appendTileElevationWalls } from '../../../../src/game-app/engine/world/ChunkElevationWalls';
import { ELEVATION_STEP_METERS } from '../../../../src/map/MapData';

it('西隣から上るスロープには壁を置かず、東の低い地面との境界だけに壁を立てる', () => {
  const map = { width: 3, height: 1, baseElevations: new Uint8Array([0, 2, 1]), slopeTiles: new Uint8Array([2, 0, 0]) };
  const push = vi.fn();
  appendTileElevationWalls(map, 10, 1, 0, push);
  expect(push).toHaveBeenCalledExactlyOnceWith(20, 10, 20, 0, ELEVATION_STEP_METERS, 2 * ELEVATION_STEP_METERS, 1, 0);
});
