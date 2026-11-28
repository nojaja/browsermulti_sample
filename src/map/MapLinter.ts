import { CityMapData, TileType } from './MapData';

export interface MapLintReport {
  ok: boolean;
  totalRoadTiles: number;
  reachableRoadTiles: number;
  isolatedRoadTiles: number;
  invalidSpawns: number;
}

/**
 * yamanote_map_generation_spec.md 4.3節: マップ自動検査ツール (Map Linter)
 * BFS で全道路タイルの連結性を検証し、孤立道路や不正スポーン地点を検出する
 */
export function lintCityMap(map: CityMapData): MapLintReport {
  const { width, height, tiles, tileSize } = map;
  let totalRoadTiles = 0;
  let firstRoadIdx = -1;

  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === TileType.ROAD) {
      totalRoadTiles++;
      if (firstRoadIdx === -1) firstRoadIdx = i;
    }
  }

  let reachableRoadTiles = 0;
  if (firstRoadIdx !== -1) {
    const visited = new Uint8Array(tiles.length);
    const queue: number[] = [firstRoadIdx];
    visited[firstRoadIdx] = 1;
    let head = 0;

    while (head < queue.length) {
      const cur = queue[head++];
      reachableRoadTiles++;
      const tx = cur % width;
      const ty = Math.floor(cur / width);

      const neighbors = [
        tx > 0 ? cur - 1 : -1,
        tx < width - 1 ? cur + 1 : -1,
        ty > 0 ? cur - width : -1,
        ty < height - 1 ? cur + width : -1,
      ];
      for (const n of neighbors) {
        if (n !== -1 && !visited[n] && tiles[n] === TileType.ROAD) {
          visited[n] = 1;
          queue.push(n);
        }
      }
    }
  }

  const isolatedRoadTiles = totalRoadTiles - reachableRoadTiles;

  let invalidSpawns = 0;
  for (const sp of map.spawnPoints) {
    const tx = Math.floor(sp.x / tileSize);
    const ty = Math.floor(sp.y / tileSize);
    if (tx < 0 || ty < 0 || tx >= width || ty >= height) {
      invalidSpawns++;
      continue;
    }
    const t = tiles[ty * width + tx];
    if (t === TileType.BUILDING || t === TileType.WATER) {
      invalidSpawns++;
    }
  }

  return {
    ok: isolatedRoadTiles === 0 && invalidSpawns === 0 && totalRoadTiles > 0,
    totalRoadTiles,
    reachableRoadTiles,
    isolatedRoadTiles,
    invalidSpawns,
  };
}
