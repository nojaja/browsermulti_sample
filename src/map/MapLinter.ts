import { CityMapData, TileType } from './MapData';

export interface MapLintReport {
  ok: boolean;
  totalRoadTiles: number;
  reachableRoadTiles: number;
  isolatedRoadTiles: number;
  invalidSpawns: number;
  shortMedianSegments: number;
  drivableRatio: number;
  elevationTransitionDensity: number;
  maxConsecutiveArchetype: number;
}

/**
 * yamanote_map_generation_spec_v2.md 7.3節: マップ自動検査ツール (Map Linter)
 * - BFS で全道路タイルの連結性を検証し、孤立道路や不正スポーン地点を検出
 * - 短区間中央分離帯・走行可能面積比率・立体交差/高度遷移密度・街区アーキタイプ連続性を検証
 */
export function lintCityMap(map: CityMapData): MapLintReport {
  const { width, height, tiles, tileSize } = map;
  let totalRoadTiles = 0;
  let firstRoadIdx = -1;
  let drivableTiles = 0;
  let transitionTiles = 0;

  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (t === TileType.ROAD) {
      totalRoadTiles++;
      if (firstRoadIdx === -1) firstRoadIdx = i;
      if (!map.medianTiles || map.medianTiles[i] === 0) {
        drivableTiles++;
      }
    } else if (t === TileType.SIDEWALK && (!map.sidewalkStyles || map.sidewalkStyles[i] === 0)) {
      // 街区内部の中庭・駐車場・裏路地は走行可能領域としてカウント
      drivableTiles++;
    }
    if ((map.slopeTiles && map.slopeTiles[i] > 0) || (map.elevatedTiles && map.elevatedTiles[i] > 0)) {
      transitionTiles++;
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

  // 短区間中央分離帯チェック: 距離6タイル未満の R3_4L_MED / R4_6L_MED で分離帯が残っているエッジを検出
  let shortMedianSegments = 0;
  if (map.topology && map.medianTiles) {
    const anchorMap = new Map(map.topology.anchors.map((a) => [a.id, a]));
    for (const r of map.topology.roads) {
      if (r.roadProfile !== 'R3_4L_MED' && r.roadProfile !== 'R4_6L_MED') continue;
      const a = anchorMap.get(r.from);
      const b = anchorMap.get(r.to);
      if (!a || !b) continue;
      const dist = Math.abs(a.gridPos.x - b.gridPos.x) + Math.abs(a.gridPos.y - b.gridPos.y);
      if (dist < 6) {
        const mx = Math.floor((a.gridPos.x + b.gridPos.x) / 2);
        const my = Math.floor((a.gridPos.y + b.gridPos.y) / 2);
        if (map.medianTiles[my * width + mx] > 0) {
          shortMedianSegments++;
        }
      }
    }
  }

  // 街区アーキタイプ連続数チェック
  let maxConsecutiveArchetype = 0;
  if (map.blocks && map.blocks.length > 0) {
    let curRun = 1;
    maxConsecutiveArchetype = 1;
    for (let i = 1; i < map.blocks.length; i++) {
      if (map.blocks[i].archetype === map.blocks[i - 1].archetype) {
        curRun++;
        if (curRun > maxConsecutiveArchetype) maxConsecutiveArchetype = curRun;
      } else {
        curRun = 1;
      }
    }
  }

  const areaIn100x100 = Math.max(0.01, (width * height) / 10000);
  const drivableRatio = drivableTiles / Math.max(1, tiles.length);
  const elevationTransitionDensity = transitionTiles / areaIn100x100;

  return {
    ok:
      isolatedRoadTiles === 0 &&
      invalidSpawns === 0 &&
      shortMedianSegments === 0 &&
      totalRoadTiles > 0,
    totalRoadTiles,
    reachableRoadTiles,
    isolatedRoadTiles,
    invalidSpawns,
    shortMedianSegments,
    drivableRatio,
    elevationTransitionDensity,
    maxConsecutiveArchetype,
  };
}
