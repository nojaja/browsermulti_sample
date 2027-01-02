import { expect, it, vi } from 'vitest';
import { MapSurfaceQuery } from '../../../../../src/game-app/game/systems/collision/MapSurfaceQuery';
import { TileType } from '../../../../../src/map/MapData';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

it('地表の検索はタイル境界の両側で別の地面と建物を参照する', () => {
  const { map } = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  const query = new MapSurfaceQuery(map, { terrain: null, random: vi.fn().mockReturnValue(0) });
  map.tiles[0] = TileType.ROAD;
  map.tiles[1] = TileType.BUILDING;
  map.baseElevations[0] = 0;
  expect(query.getTileAtWorld(map.tileSize - 0.01, 1)).toBe(TileType.ROAD);
  expect(query.getTileAtWorld(map.tileSize, 1)).toBe(TileType.BUILDING);
  expect(query.getGroundElevationAt(1, 1)).toBe(0);
});
