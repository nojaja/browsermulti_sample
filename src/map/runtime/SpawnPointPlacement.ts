/**
 * プレイヤーのスポーン地点を安全なタイルから選ぶ
 */
import type { MapProject } from '../../domain/schema/mapSchema';
import { type BuildingCollisionBox, type CityMapData, TileType } from '../MapTypes';

/**
 * 指定座標周辺が連続建物矩形と重なるか判定する
 * @param boxes 建物矩形配列
 * @param wx ワールド X 座標
 * @param wy ワールド Y 座標
 * @param pad 余白半径 [m]
 * @returns 重なる場合は true
 */
function hitsAnyBuildingBox(
  boxes: ReadonlyArray<BuildingCollisionBox> | undefined,
  wx: number,
  wy: number,
  pad: number,
): boolean {
  if (!boxes) return false;
  for (const box of boxes) {
    if (wx + pad > box.minX && wx - pad < box.maxX && wy + pad > box.minY && wy - pad < box.maxY) {
      return true;
    }
  }
  return false;
}

/**
 * 指定タイルおよび周囲 8 タイルが建物・水域に重ならずプレイ可能境界内か判定する
 * @param cityMap コンパイル済みマップ
 * @param tx タイル X 座標
 * @param ty タイル Y 座標
 * @returns スポーンに適していれば true
 */
export function isSafeSpawnTile(cityMap: CityMapData, tx: number, ty: number): boolean {
  if (tx < 1 || ty < 1 || tx >= cityMap.width - 1 || ty >= cityMap.height - 1) return false;
  const wx = (tx + 0.5) * cityMap.tileSize;
  const wy = (ty + 0.5) * cityMap.tileSize;
  const pb = cityMap.playableBounds;
  if (pb?.hasBorder && (wx < pb.minX + 10 || wx > pb.maxX - 10 || wy < pb.minY + 10 || wy > pb.maxY - 10)) {
    return false;
  }
  if (cityMap.barriers?.blocks(wx, wy, cityMap.tileSize)) return false;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const t = cityMap.tiles[(ty + dy) * cityMap.width + (tx + dx)];
      if (t === TileType.BUILDING || t === TileType.WATER) return false;
    }
  }
  return !hitsAnyBuildingBox(cityMap.buildingBoxes, wx, wy, 0.8);
}

/**
 * 建物・水域にかかるスポーン地点を除き、4 か所未満ならノード周辺、さらに足りなければ格子状に補う
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
export function ensureSpawnPoints(cityMap: CityMapData, project: MapProject, ts: number): void {
  cityMap.spawnPoints = cityMap.spawnPoints.filter((sp) =>
    isSafeSpawnTile(cityMap, Math.floor(sp.x / ts), Math.floor(sp.y / ts)),
  );
  // まずノード座標の周辺（道路・交差点）から安全なスポーン地点を探索（最大6人対戦向けに最低6か所確保）
  if (cityMap.spawnPoints.length < 6) addNodeSpawnPoints(cityMap, project, ts);
  // 8か所未満なら四隅寄りの遠方地点を補う（不足数の判定は addGridSpawnPoints 側で行う）
  addGridSpawnPoints(cityMap, ts);
}

/**
 * ノードのあるタイルのうち安全なものをスポーン地点に加える
 * @param cityMap コンパイル済みマップ
 * @param project マッププロジェクト
 * @param ts 1 タイルのメートル数
 */
function addNodeSpawnPoints(cityMap: CityMapData, project: MapProject, ts: number): void {
  for (const n of project.nodes) {
    const ntx = Math.floor(n.x / ts);
    const nty = Math.floor(n.y / ts);
    if (isSafeSpawnTile(cityMap, ntx, nty)) cityMap.spawnPoints.push({ x: (ntx + 0.5) * ts, y: (nty + 0.5) * ts });
  }
}

/**
 * 候補座標から既存スポーン地点までの最短距離を返す
 * @param c 候補座標
 * @param c.x 候補 X 座標
 * @param c.y 候補 Y 座標
 * @param spawnPoints 既存スポーン地点配列
 * @returns 最短距離 [m]
 */
function minDistToSpawnPoints(
  c: { x: number; y: number },
  spawnPoints: ReadonlyArray<{ x: number; y: number }>,
): number {
  let minDist = Infinity;
  for (const sp of spawnPoints) {
    minDist = Math.min(minDist, Math.hypot(c.x - sp.x, c.y - sp.y));
  }
  return minDist;
}

/**
 * 4 タイル間隔の格子上で安全なスポーン候補座標を収集する
 * @param cityMap コンパイル済みマップ
 * @param ts 1 タイルのメートル数
 * @returns 候補座標の配列
 */
function collectSafeSpawnCandidates(cityMap: CityMapData, ts: number): Array<{ x: number; y: number }> {
  const candidates: Array<{ x: number; y: number }> = [];
  for (let ty = 2; ty < cityMap.height - 2; ty += 4) {
    for (let tx = 2; tx < cityMap.width - 2; tx += 4) {
      if (isSafeSpawnTile(cityMap, tx, ty)) {
        candidates.push({ x: (tx + 0.5) * ts, y: (ty + 0.5) * ts });
      }
    }
  }
  return candidates;
}

/**
 * 既存スポーン地点から最も遠い安全なタイル（四隅寄り）を合計 8 か所になるまで追加する
 *
 * 追加数を先に確定させた回数固定ループにし、候補が尽きても必ず終了するようにしている。
 * @param cityMap コンパイル済みマップ
 * @param ts 1 タイルのメートル数
 */
function addGridSpawnPoints(cityMap: CityMapData, ts: number): void {
  const missing = 8 - cityMap.spawnPoints.length;
  // 候補集めはマップ全体を調べるので、足りているときは行わない
  if (missing <= 0) return;
  const candidates = collectSafeSpawnCandidates(cityMap, ts);
  const slots = Math.min(missing, candidates.length);
  for (let n = 0; n < slots; n++) {
    let bestIdx = 0;
    let bestMinDist = -1;
    for (let i = 0; i < candidates.length; i++) {
      const minDist = minDistToSpawnPoints(candidates[i], cityMap.spawnPoints);
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestIdx = i;
      }
    }
    const [picked] = candidates.splice(bestIdx, 1);
    cityMap.spawnPoints.push(picked);
  }
}
