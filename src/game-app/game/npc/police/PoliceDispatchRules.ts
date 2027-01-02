import { type CityMapData, TileType } from '../../../../map/MapData';
import { type VehicleCategory } from '../../constants';
/**
 * 2点間の視線通り判定
 * 概要: マップ上の2点間を一定間隔でサンプリングし、建物タイルによる遮蔽がないか判定する
 * 理由: 警察や軍隊がプレイヤーを視認しているか（逃走追跡の維持判定）を正確に判定するため
 * @param map - マップデータ
 * @param x1 - 始点X座標
 * @param y1 - 始点Y座標
 * @param x2 - 終点X座標
 * @param y2 - 終点Y座標
 * @returns 建物に遮蔽されず視線が通っていれば true
 */
export function hasLineOfSightInMap(map: CityMapData, x1: number, y1: number, x2: number, y2: number): boolean {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(dist / (map.tileSize * 0.5)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = x1 + (x2 - x1) * t;
    const sy = y1 + (y2 - y1) * t;
    const tx = Math.floor(sx / map.tileSize);
    const ty = Math.floor(sy / map.tileSize);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
    if (map.tiles[ty * map.width + tx] === TileType.BUILDING) return false;
  }
  return true;
}

/**
 * 通行不可・制限エリアの判定
 * 概要: 指定座標がマップ範囲外、または建物・水域・線路タイルであるか判定する
 * 理由: 警察車両やロードブロックが通行不能な地形にスポーン・誘導されるのを防ぐため
 * @param map - マップデータ
 * @param x - 判定X座標
 * @param y - 判定Y座標
 * @returns 制限エリアであれば true
 */
export function isRestrictedRoadArea(map: CityMapData, x: number, y: number): boolean {
  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
  const tile = map.tiles[ty * map.width + tx];
  return tile === TileType.BUILDING || tile === TileType.WATER || tile === TileType.RAIL;
}

/**
 * police と swat の現在の出動バランスから次に出動させる車種を選ぶ
 * 概要: パトカー2台・SWAT1台の構成を満たすまで不足側を返し、満たした後はパトカーを返す
 * 理由: 上限台数はデータ（WANTED_LEVELS）で変わるため、構成判定を台数上限から独立させて検証できるようにする
 * @param active - 現在追跡中の車両（車種のみ参照）
 * @returns 選択された車両カテゴリ
 */
function selectBalancedPoliceOrSwat(active: readonly { category: VehicleCategory }[]): VehicleCategory {
  let currentPolice = 0;
  let currentSwat = 0;
  for (const v of active) {
    if (v.category === 'police') currentPolice++;
    else if (v.category === 'swat') currentSwat++;
  }
  if (currentPolice < 2) return 'police';
  if (currentSwat < 1) return 'swat';
  return 'police';
}

/**
 * 許可プールと現在の出動状況から迎撃に出す警察車両カテゴリを選択する
 * 概要: police と swat が共存する手配度ではバランスよく配分し、それ以外はプールから循環選択する
 * 理由: 車種選択を純粋関数として切り出し、ワールドを組み立てずに検証できるようにするため
 * @param pool - 許可された車両カテゴリ配列
 * @param active - 現在追跡中の車両（車種のみ参照）
 * @returns 選択された車両カテゴリ
 */
export function selectPoliceVehicleCategory(
  pool: readonly VehicleCategory[],
  active: readonly { category: VehicleCategory }[],
): VehicleCategory {
  if (pool.includes('police') && pool.includes('swat')) return selectBalancedPoliceOrSwat(active);
  return pool[active.length % pool.length];
}
