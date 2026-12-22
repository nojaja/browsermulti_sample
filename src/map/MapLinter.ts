import { type CityMapData, TileType } from './MapData';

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
 * 走行可能タイル判定
 *
 * 指定タイルが車両で走行可能（中央分離帯のない道路または標準歩道）かを判定する。
 * マップの走行可能面積比率を算出するために使用。
 * @param map 都市マップデータ
 * @param idx 判定対象のタイルインデックス
 * @returns 走行可能な場合は true
 */
function isDrivableTile(map: CityMapData, idx: number): boolean {
  const t = map.tiles[idx];
  if (t === TileType.ROAD) {
    return !map.medianTiles || map.medianTiles[idx] === 0;
  }
  return t === TileType.SIDEWALK && (!map.sidewalkStyles || map.sidewalkStyles[idx] === 0);
}

/**
 * 高度遷移タイル判定
 *
 * 指定タイルがスロープまたは高架タイルであるかを判定する。
 * 高度遷移密度（elevationTransitionDensity）を算出するために使用。
 * @param map 都市マップデータ
 * @param idx 判定対象のタイルインデックス
 * @returns 高度遷移タイルの場合は true
 */
function isTransitionTile(map: CityMapData, idx: number): boolean {
  const isSlope = Boolean(map.slopeTiles && map.slopeTiles[idx] > 0);
  const isElevated = Boolean(map.elevatedTiles && map.elevatedTiles[idx] > 0);
  return isSlope || isElevated;
}

/**
 * タイル統計集計
 * @param map 都市マップデータ
 * @returns 道路数・最初の道路インデックス・走行可能タイル数・高度遷移タイル数
 * @remarks マップ全タイルを走査して基本統計値を集計する。
 */
function collectTileMetrics(map: CityMapData): {
  totalRoadTiles: number;
  firstRoadIdx: number;
  drivableTiles: number;
  transitionTiles: number;
} {
  const { tiles } = map;
  let totalRoadTiles = 0;
  let firstRoadIdx = -1;
  let drivableTiles = 0;
  let transitionTiles = 0;

  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === TileType.ROAD) {
      totalRoadTiles++;
      if (firstRoadIdx === -1) firstRoadIdx = i;
    }
    if (isDrivableTile(map, i)) drivableTiles++;
    if (isTransitionTile(map, i)) transitionTiles++;
  }

  return { totalRoadTiles, firstRoadIdx, drivableTiles, transitionTiles };
}

/**
 * 道路隣接タイルキュー追加
 *
 * 現在タイルの4近傍を走査し、未訪問の道路タイルを BFS キューへ追加する。
 * 道路ネットワークの連結性検証における探索ステップを分離するために実装。
 * @param map 都市マップデータ
 * @param cur 現在のタイルインデックス
 * @param visited 訪問済みフラグ配列
 * @param queue BFS 探索キュー（タイル数ぶんの固定長）
 * @param tail キューの末尾位置（次に書き込む位置）
 * @returns 追加後の末尾位置
 */
function enqueueRoadNeighbors(
  map: CityMapData,
  cur: number,
  visited: Uint8Array,
  queue: Int32Array,
  tail: number,
): number {
  const { width, height, tiles } = map;
  const tx = cur % width;
  const ty = Math.floor(cur / width);
  const candidates = [
    tx > 0 ? cur - 1 : -1,
    tx < width - 1 ? cur + 1 : -1,
    ty > 0 ? cur - width : -1,
    ty < height - 1 ? cur + width : -1,
  ];
  let next = tail;
  for (const n of candidates) {
    if (n !== -1 && !visited[n] && tiles[n] === TileType.ROAD) {
      visited[n] = 1;
      queue[next++] = n;
    }
  }
  return next;
}

/**
 * BFS 到達可能道路タイル数計測
 * @param map 都市マップデータ
 * @param firstRoadIdx 探索開始道路タイルインデックス
 * @returns 連結している道路タイル数
 * @remarks 最初の道路タイルから4近傍 BFS を行い、到達可能な道路タイル数を数える。
 */
function countReachableRoadTiles(map: CityMapData, firstRoadIdx: number): number {
  if (firstRoadIdx === -1) return 0;
  const visited = new Uint8Array(map.tiles.length);
  // 各タイルは高々 1 回しか入らないので、キューはタイル数ぶんの固定長で足りる。
  // 固定長にしておくと、容量外の書き込みは捨てられ容量外の読み出しは近傍を生まないため、探索は必ず有限回で終わる
  const queue = new Int32Array(map.tiles.length);
  queue[0] = firstRoadIdx;
  visited[firstRoadIdx] = 1;
  let tail = 1;
  for (let head = 0; head < tail; head++) {
    tail = enqueueRoadNeighbors(map, queue[head], visited, queue, tail);
  }
  return tail;
}

/**
 * 不正スポーン地点数計測
 * @param map 都市マップデータ
 * @returns マップ外・建物上・水上のスポーン地点数
 * @remarks 全スポーン地点が通行可能タイル上に収まっているかを検査する。
 */
function countInvalidSpawns(map: CityMapData): number {
  const { width, height, tiles, tileSize } = map;
  let invalid = 0;
  for (const sp of map.spawnPoints) {
    const tx = Math.floor(sp.x / tileSize);
    const ty = Math.floor(sp.y / tileSize);
    if (tx < 0 || ty < 0 || tx >= width || ty >= height) {
      invalid++;
      continue;
    }
    const t = tiles[ty * width + tx];
    if (t === TileType.BUILDING || t === TileType.WATER) {
      invalid++;
    }
  }
  return invalid;
}

/**
 * 短区間中央分離帯検出
 *
 * R3/R4 道路エッジが距離6タイル未満の短区間にもかかわらず中央分離帯が残存しているかを判定する。
 * 短区間での不要な分離帯による通行阻害を自動検出するために実装。
 * @param map 都市マップデータ
 * @param anchorMap アンカー ID からアンカー情報へのマップ
 * @param r 検査対象の道路エッジ情報
 * @returns 短区間中央分離帯が存在する場合は true
 */
function hasShortMedianOnRoad(
  map: CityMapData,
  anchorMap: Map<string, NonNullable<CityMapData['topology']>['anchors'][number]>,
  r: NonNullable<CityMapData['topology']>['roads'][number],
): boolean {
  if (r.roadProfile !== 'R3_4L_MED' && r.roadProfile !== 'R4_6L_MED') return false;
  const a = anchorMap.get(r.from);
  const b = anchorMap.get(r.to);
  if (!a || !b) return false;
  const dist = Math.abs(a.gridPos.x - b.gridPos.x) + Math.abs(a.gridPos.y - b.gridPos.y);
  if (dist >= 6) return false;

  const mx = Math.floor((a.gridPos.x + b.gridPos.x) / 2);
  const my = Math.floor((a.gridPos.y + b.gridPos.y) / 2);
  return Boolean(map.medianTiles && map.medianTiles[my * map.width + mx] > 0);
}

/**
 * 短区間中央分離帯検出数計測
 * @param map 都市マップデータ
 * @returns 距離6タイル未満で分離帯が残存している道路エッジ数
 * @remarks R3/R4 の短区間エッジに不適切な中央分離帯が残っていないかを検査する。
 */
function countShortMedianSegments(map: CityMapData): number {
  if (!map.topology || !map.medianTiles) return 0;
  const anchorMap = new Map(map.topology.anchors.map((a) => [a.id, a]));
  let count = 0;

  for (const r of map.topology.roads) {
    if (hasShortMedianOnRoad(map, anchorMap, r)) {
      count++;
    }
  }
  return count;
}

/**
 * 街区アーキタイプ最大連続数算出
 * @param map 都市マップデータ
 * @returns 同一アーキタイプが連続する最大長
 * @remarks 街区配列内で同じアーキタイプが連続する最大回数を算出する。
 */
function computeMaxConsecutiveArchetype(map: CityMapData): number {
  if (!map.blocks || map.blocks.length === 0) return 0;
  let curRun = 1;
  let maxRun = 1;
  for (let i = 1; i < map.blocks.length; i++) {
    if (map.blocks[i].archetype === map.blocks[i - 1].archetype) {
      curRun++;
      if (curRun > maxRun) maxRun = curRun;
    } else {
      curRun = 1;
    }
  }
  return maxRun;
}

/**
 * 都市マップ自動検査
 *
 * yamanote_map_generation_spec_v2.md 7.3節に基づき、BFS による道路連結性、不正スポーン、
 * 短区間中央分離帯、走行可能面積比率、高度遷移密度、街区アーキタイプ連続性を検証する。
 * マップ生成結果の品質とプレイ可能性を自動的に保証するために実装。
 * @param map 検査対象の都市マップデータ
 * @returns 検査結果をまとめたレポートオブジェクト
 */
export function lintCityMap(map: CityMapData): MapLintReport {
  const { width, height, tiles } = map;
  const { totalRoadTiles, firstRoadIdx, drivableTiles, transitionTiles } = collectTileMetrics(map);
  const reachableRoadTiles = countReachableRoadTiles(map, firstRoadIdx);
  const isolatedRoadTiles = totalRoadTiles - reachableRoadTiles;
  const invalidSpawns = countInvalidSpawns(map);
  const shortMedianSegments = countShortMedianSegments(map);
  const maxConsecutiveArchetype = computeMaxConsecutiveArchetype(map);

  const areaIn100x100 = Math.max(0.01, (width * height) / 10000);
  const drivableRatio = drivableTiles / Math.max(1, tiles.length);
  const elevationTransitionDensity = transitionTiles / areaIn100x100;

  return {
    ok: isolatedRoadTiles === 0 && invalidSpawns === 0 && shortMedianSegments === 0 && totalRoadTiles > 0,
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
