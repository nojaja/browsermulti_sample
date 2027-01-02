import { describe, expect, it, vi } from 'vitest';
import { buildTerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { MapCollisionQuery } from '../../../src/game-app/game/systems/collision/MapCollisionQuery';
import { TileType } from '../../../src/map/MapData';
import { seededRandom } from '../../helpers/world/seededRandom';
import { createMinimalTestWorld, createTestMapProject } from '../../helpers/world/testMapProject';

describe('接地高度を考慮した進入判定', () => {
  it.each([
    { side: '西', dx: -1, dy: 0, dir: 2, wrongDir: 4 },
    { side: '東', dx: 1, dy: 0, dir: 4, wrongDir: 2 },
    { side: '北', dx: 0, dy: -1, dir: 3, wrongDir: 1 },
    { side: '南', dx: 0, dy: 1, dir: 1, wrongDir: 3 },
  ])('$side 側は方向の合うスロープと接している場合だけ段差上に進入できる', ({ dx, dy, dir, wrongDir }) => {
    const { map } = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    map.tiles.fill(TileType.ROAD);
    const tx = 8;
    const ty = 10;
    const { tileSize } = map;
    map.baseElevations[ty * map.width + tx] = 4;
    const slopeIndex = (ty + dy) * map.width + tx + dx;
    map.slopeTiles[slopeIndex] = dir;
    const query = new MapCollisionQuery(map, () => [], { terrain: null, random: seededRandom() });
    const radius = 0.5;
    const edgeX = (tx + 0.5 + dx * 0.5) * tileSize - dx * radius;
    const edgeY = (ty + 0.5 + dy * 0.5) * tileSize - dy * radius;

    expect(query.isTileBlockedForZ(tx, ty, 1, edgeX, edgeY, radius)).toBe(false);
    expect(query.isTileBlockedForZ(tx, ty, 1, edgeX - dx * 0.01, edgeY - dy * 0.01, radius)).toBe(true);
    expect(query.isTileBlockedForZ(tx, ty, 1)).toBe(true);
    expect(query.isTileBlockedForZ(tx, ty, 1.35)).toBe(false);

    map.slopeTiles[slopeIndex] = wrongDir;
    expect(query.isTileBlockedForZ(tx, ty, 1, edgeX, edgeY, radius)).toBe(true);
  });

  it.each([
    { axis: 'X', boundary: 25 },
    { axis: 'X', boundary: 28 },
    { axis: 'Y', boundary: 25 },
    { axis: 'Y', boundary: 28 },
  ])('崖が $axis=$boundary にあれば高さの境界で進入可否を切り替える', ({ axis, boundary }) => {
    const { map } = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    map.tiles.fill(TileType.ROAD);
    const { terrainCells } = createTestMapProject({ chunksX: 1, chunksY: 1 });
    const terrain = buildTerrainSurface({ cells: terrainCells, chunksX: 1 });
    const evaluate = vi.spyOn(terrain, 'evaluate').mockReturnValue({ z: 2, slopeRadians: 0, isCliffEdge: true });
    vi.spyOn(terrain, 'meshHeightAt').mockImplementation((x, y) => {
      const position = axis === 'X' ? x : y;
      return position >= boundary ? 2 : 0;
    });
    const query = new MapCollisionQuery(map, () => [], { terrain, random: seededRandom() });
    const tile = Math.floor(25 / map.tileSize);

    expect(query.isTileBlockedForZ(tile, tile, 1.34)).toBe(true);
    expect(query.isTileBlockedForZ(tile, tile, 1.35)).toBe(false);
    expect(evaluate).toHaveBeenCalledTimes(1);
  });
});
