import {
  type CityMapData,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
  type TrafficLightZone,
} from '../../map/MapData';
import type { VehicleCategory } from '../constants';
import type { IWorldState } from '../WorldTypes';

const DIR_ANGLES: Array<{ bit: number; angle: number }> = [
  { bit: ROAD_ARROW_RIGHT, angle: 0 },
  { bit: ROAD_ARROW_DOWN, angle: Math.PI / 2 },
  { bit: ROAD_ARROW_LEFT, angle: Math.PI },
  { bit: ROAD_ARROW_UP, angle: -Math.PI / 2 },
];

/**
 * 角度の正規化
 * 概要: 任意の角度を -π〜+π の範囲に正規化する
 * 理由: 角度比較や差分計算での周回誤差を防ぐため
 * @param a - 入力角度（ラジアン）
 * @returns 正規化された角度（-π〜+π）
 */
export function normalizeAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/**
 * 2角度間の最短差分角算出
 * 概要: 角度 a から b への符号付き最短角度差（-π〜+π）を返す
 * 理由: NPC車両の旋回方向や直進判定を正確に行うため
 * @param a - 基準角度（ラジアン）
 * @param b - 比較対象角度（ラジアン）
 * @returns 角度差（-π〜+π）
 */
export function angleDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

/**
 * 矢印ビットマスクから候補方向角配列を抽出する
 * 概要: 道路矢印ビットマスクに対応する各方向角を配列として返す
 * 理由: 候補抽出ロジックを分離し chooseNextDirectionAngle の複雑度を下げるため
 * @param arrowMask - 道路矢印ビットマスク
 * @returns 候補方向角の配列
 */
function extractCandidateAngles(arrowMask: number): number[] {
  return DIR_ANGLES.filter((d) => (arrowMask & d.bit) !== 0).map((d) => d.angle);
}

/**
 * 候補方向の中から現在角に最も近い直進角を選ぶ
 * 概要: 各候補と現在角の差分を比較し最小差分の角度を返す
 * 理由: 直進選択処理を独立させ分岐ロジックを簡潔にするため
 * @param candidates - 候補方向角の配列
 * @param currentAngle - 現在の進行方向角
 * @returns 最も直進に近い方向角
 */
function pickStraightAngle(candidates: number[], currentAngle: number): number {
  let straightAngle = candidates[0];
  let bestAbsDiff = Infinity;
  for (const c of candidates) {
    const diff = Math.abs(angleDiff(c, currentAngle));
    if (diff < bestAbsDiff) {
      bestAbsDiff = diff;
      straightAngle = c;
    }
  }
  return straightAngle;
}

/**
 * 信号機のある交差点での分岐方向をランダム選定する
 * 概要: 非Uターン方向を優先しつつ一定確率でUターン方向も選択する
 * 理由: 信号分岐選択を分離し chooseNextDirectionAngle の認知的複雑度を下げるため
 * @param candidates - 候補方向角の配列
 * @param currentAngle - 現在の進行方向角
 * @param randomVal - 0〜1の乱数値
 * @returns 選択された進行方向角
 */
function pickTrafficLightBranchAngle(candidates: number[], currentAngle: number, randomVal: number): number {
  const nonUturn = candidates.filter((c) => Math.abs(angleDiff(c, currentAngle)) < Math.PI * 0.75);
  const uturn = candidates.filter((c) => Math.abs(angleDiff(c, currentAngle)) >= Math.PI * 0.75);
  const r = Math.min(0.999999, Math.max(0, randomVal));

  if (uturn.length > 0 && nonUturn.length > 0) {
    const uturnThreshold = 0.92;
    if (r >= uturnThreshold) {
      return uturn[0];
    }
    const idx = Math.min(nonUturn.length - 1, Math.floor((r / uturnThreshold) * nonUturn.length));
    return nonUturn[idx];
  }
  const pool = nonUturn.length > 0 ? nonUturn : candidates;
  const idx = Math.min(pool.length - 1, Math.floor(r * pool.length));
  return pool[idx];
}

/**
 * 次の進行方向角の決定
 * 概要: 道路タイルの緑矢印ビットマスクから次の進行方向角を決定する（非信号交差点は直進優先、信号交差点は分岐可）
 * 理由: 交差点における交通流の自然な直進・右左折・Uターン制御を行うため
 * @param arrowMask - 道路矢印ビットマスク
 * @param currentAngle - 現在の進行方向角（ラジアン）
 * @param hasTrafficLight - 信号機が存在する交差点かどうか
 * @param randomVal - 分岐選択用の乱数値（0〜1）
 * @returns 決定された次の進行方向角（ラジアン）
 */
export function chooseNextDirectionAngle(
  arrowMask: number,
  currentAngle: number,
  hasTrafficLight: boolean,
  randomVal: number,
): number {
  const candidates = extractCandidateAngles(arrowMask);
  if (candidates.length === 0) return currentAngle;
  if (candidates.length === 1) return candidates[0];
  if (!hasTrafficLight) {
    return pickStraightAngle(candidates, currentAngle);
  }
  return pickTrafficLightBranchAngle(candidates, currentAngle, randomVal);
}

/**
 * 信号状態の取得
 * 概要: 信号機サイクルと経過時間から指定進行方向の信号状態 ('green' | 'red') を返す
 * 理由: 東西方向と南北方向の青・赤信号切り替えを全車両で一貫して判定するため（スクランブル交差点は全車両赤の歩行者専用フェーズを含む）
 * @param tl - 信号機ゾーン情報
 * @param elapsedSec - ゲーム経過時間（秒）
 * @param headingAngle - 車両の進行方向角（ラジアン）
 * @returns 信号状態（'green' または 'red'）
 */
export function getTrafficLightState(tl: TrafficLightZone, elapsedSec: number, headingAngle: number): 'green' | 'red' {
  const cycle = Math.max(2, tl.cycleSec);
  const phase = (((elapsedSec - tl.phaseOffsetSec) % cycle) + cycle) % cycle;
  const isHeadingEW = Math.abs(Math.cos(headingAngle)) >= Math.abs(Math.sin(headingAngle));
  if (tl.isScramble) {
    if (phase >= cycle * 0.7) return 'red';
    const isEastWestGreen = phase < cycle * 0.35;
    return isHeadingEW === isEastWestGreen ? 'green' : 'red';
  }
  const isEastWestGreen = phase < cycle * 0.5;
  return isHeadingEW === isEastWestGreen ? 'green' : 'red';
}

/**
 * スクランブル交差点の歩行者専用フェーズ（全車両赤・斜め横断可）か判定する
 * @param tl - 信号機ゾーン情報
 * @param elapsedSec - ゲーム経過時間（秒）
 * @returns 歩行者専用フェーズなら true
 */
export function isScramblePedestrianPhase(tl: TrafficLightZone, elapsedSec: number): boolean {
  if (!tl.isScramble) return false;
  const cycle = Math.max(2, tl.cycleSec);
  const phase = (((elapsedSec - tl.phaseOffsetSec) % cycle) + cycle) % cycle;
  return phase >= cycle * 0.7;
}

/**
 * 指定座標の信号機検索
 * 概要: 指定座標を検知半径内に含む信号機ゾーンを検索して返す
 * 理由: 車両が信号機の停止判定範囲に入ったかを判定するため
 * @param map - マップデータ
 * @param x - X座標
 * @param y - Y座標
 * @returns 該当する信号機ゾーン（範囲外の場合は null）
 */
export function findTrafficLightAt(map: CityMapData, x: number, y: number): TrafficLightZone | null {
  for (const tl of map.trafficLightZones) {
    if (Math.hypot(tl.x - x, tl.y - y) <= tl.radius) {
      return tl;
    }
  }
  return null;
}

/**
 * 座標が進入禁止エリア（プレイ可能境界外）にあり、かつ全プレイヤーの視界外か判定する
 * @param world - ワールド状態
 * @param x - X座標
 * @param y - Y座標
 * @returns 境界外かつ不可視なら true
 */
export function isOutsidePlayableAndInvisible(world: IWorldState, x: number, y: number): boolean {
  const pb = world.map.playableBounds;
  if (!pb?.hasBorder) return false;
  const outside = x < pb.minX || x > pb.maxX || y < pb.minY || y > pb.maxY;
  return outside && world.isOutsideAllPlayersVisibility(x, y);
}

/**
 * 赤信号・停止線での一時停止判定
 * 概要: 赤信号または未処理の停止線による一時停止が必要か判定する（aggression=true 時は無視）
 * 理由: 通常運転の交通ルール遵守と緊急車両・パニック車両の信号無視を切り替えるため
 * @param map - マップデータ
 * @param x - 現在X座標
 * @param y - 現在Y座標
 * @param headingAngle - 進行方向角（ラジアン）
 * @param elapsedSec - ゲーム経過時間（秒）
 * @param aggression - 攻撃的・緊急・パニック状態フラグ
 * @param stopLineHandled - 現在の停止線を既に処理済みかどうか
 * @returns 停止すべきであれば true
 */
export function shouldStopAtSignalOrStopLine(
  map: CityMapData,
  x: number,
  y: number,
  headingAngle: number,
  elapsedSec: number,
  aggression: boolean,
  stopLineHandled: boolean,
): boolean {
  if (aggression) return false;

  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  if (tx >= 0 && ty >= 0 && tx < map.width && ty < map.height) {
    const idx = ty * map.width + tx;
    if (!stopLineHandled && map.stopLines[idx] > 0) {
      return true;
    }
  }

  const tl = findTrafficLightAt(map, x, y);
  if (tl && getTrafficLightState(tl, elapsedSec, headingAngle) === 'red') {
    return true;
  }
  return false;
}

/**
 * 歩道タイル回避判定
 * 概要: 通常AI車両が歩道タイルへの進入を回避すべきか判定する
 * 理由: オフロード許可のない一般車両が歩道へ乗り上げるのを防ぐため
 * @param map - マップデータ
 * @param x - 判定対象X座標
 * @param y - 判定対象Y座標
 * @param allowOffroad - 歩道・オフロード走行を許可するかどうか
 * @returns 回避すべきであれば true
 */
export function shouldAvoidSidewalk(map: CityMapData, x: number, y: number, allowOffroad: boolean): boolean {
  if (allowOffroad) return false;
  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
  return map.tiles[ty * map.width + tx] === TileType.SIDEWALK;
}

/**
 * トンネル入口遮断判定
 * 概要: トンネル入口の TUNNEL_BLOCKER により車両進入が遮断されるか判定する（列車以外を遮断）
 * 理由: 線路用トンネルなどに一般車両や緊急車両が誤進入するのを防ぐため
 * @param map - マップデータ
 * @param x - 判定対象X座標
 * @param y - 判定対象Y座標
 * @param category - 車両カテゴリ
 * @returns 進入が遮断される場合は true
 */
export function isTunnelBlockedForVehicle(map: CityMapData, x: number, y: number, category: VehicleCategory): boolean {
  if (category === 'train') return false;
  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  return map.tunnelBlockers[ty * map.width + tx] > 0;
}

export interface SameDirectionLaneInfo {
  onSameDirectionLane: boolean;
  hasLeftLane: boolean;
  leftLaneCenter: { x: number; y: number } | null;
  hasRightLane: boolean;
  rightLaneCenter: { x: number; y: number } | null;
  laneCount: number;
  laneIndexFromLeft: number;
  leftDx: number;
  leftDy: number;
}

/**
 * 進行方向に基づく車線基底ベクトルの取得
 * 概要: 進行方向角を4近傍（東西南北）に量子化し、前方・左方単位ステップと矢印ビットを返す
 * 理由: タイルグリッド上で同方向車線の隣接探索を簡潔に行うため
 * @param headingAngle - 進行方向角（ラジアン）
 * @returns 前方ステップ・左方ステップ・矢印ビットを含む基底情報
 */
function getCardinalLaneBasis(headingAngle: number): {
  fwdDx: number;
  fwdDy: number;
  leftDx: number;
  leftDy: number;
  arrowBit: number;
} {
  const cos = Math.cos(headingAngle);
  const sin = Math.sin(headingAngle);
  if (Math.abs(cos) >= Math.abs(sin)) {
    const fwdDx = cos >= 0 ? 1 : -1;
    return {
      fwdDx,
      fwdDy: 0,
      leftDx: 0,
      leftDy: -fwdDx,
      arrowBit: fwdDx > 0 ? ROAD_ARROW_RIGHT : ROAD_ARROW_LEFT,
    };
  }
  const fwdDy = sin >= 0 ? 1 : -1;
  return {
    fwdDx: 0,
    fwdDy,
    leftDx: fwdDy,
    leftDy: 0,
    arrowBit: fwdDy > 0 ? ROAD_ARROW_DOWN : ROAD_ARROW_UP,
  };
}

/**
 * 走行可能道路タイルの判定
 * 概要: 指定タイルがマップ範囲内の道路であり、中央分離帯やトンネル遮断物がないか判定する
 * 理由: 車線変更やスポーン候補として安全な道路タイルのみを抽出するため
 * @param map - マップデータ
 * @param tx - タイルX座標
 * @param ty - タイルY座標
 * @returns 走行可能な道路タイルであれば true
 */
export function isDrivableRoadTile(map: CityMapData, tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  const idx = ty * map.width + tx;
  if (map.tiles[idx] !== TileType.ROAD) return false;
  if (map.medianTiles && map.medianTiles[idx] > 0) return false;
  if (map.tunnelBlockers && map.tunnelBlockers[idx] > 0) return false;
  return true;
}

/**
 * 同方向道路タイルの判定
 * 概要: 指定タイルが走行可能な道路であり、かつ指定の進行方向矢印ビットを含むか判定する
 * 理由: 複数車線道路における同方向車線の連続性を検出するため
 * @param map - マップデータ
 * @param tx - タイルX座標
 * @param ty - タイルY座標
 * @param arrowBit - 進行方向矢印ビット
 * @returns 同方向の走行可能道路タイルであれば true
 */
function isSameDirectionRoadTile(map: CityMapData, tx: number, ty: number, arrowBit: number): boolean {
  if (!isDrivableRoadTile(map, tx, ty)) return false;
  const idx = ty * map.width + tx;
  return (map.roadArrows[idx] & arrowBit) !== 0;
}

/**
 * 同方向車線から外れている場合に最寄りの左側同方向車線ステップ数を探索する
 * 概要: 指定方向へ最大6タイル先まで走査し最初に見つかった同方向道路タイルの距離を返す
 * 理由: 左車線探索ループを分離し getSameDirectionLaneInfo の複雑度を下げるため
 * @param map - マップデータ
 * @param tx - 現在タイルX
 * @param ty - 現在タイルY
 * @param leftDx - 左方向Xステップ
 * @param leftDy - 左方向Yステップ
 * @param arrowBit - 進行方向矢印ビット
 * @returns 見つかったステップ数（見つからない場合は0）
 */
function findNearestLeftLaneStep(
  map: CityMapData,
  tx: number,
  ty: number,
  leftDx: number,
  leftDy: number,
  arrowBit: number,
): number {
  for (let step = 2; step <= 6; step++) {
    if (isSameDirectionRoadTile(map, tx + leftDx * step, ty + leftDy * step, arrowBit)) {
      return step;
    }
  }
  return 0;
}

/**
 * 指定方向へ連続する同方向車線数をカウントする
 * 概要: 隣接タイルから最大6タイルまで連続する同方向道路タイル数を数える
 * 理由: 左右車線カウントの重複ループを共通化し複雑度を下げるため
 * @param map - マップデータ
 * @param tx - 現在タイルX
 * @param ty - 現在タイルY
 * @param dx - 走査方向Xステップ
 * @param dy - 走査方向Yステップ
 * @param arrowBit - 進行方向矢印ビット
 * @returns 連続する同方向車線数
 */
function countConsecutiveSameDirectionLanes(
  map: CityMapData,
  tx: number,
  ty: number,
  dx: number,
  dy: number,
  arrowBit: number,
): number {
  let count = 0;
  for (let step = 1; step <= 6; step++) {
    if (!isSameDirectionRoadTile(map, tx + dx * step, ty + dy * step, arrowBit)) break;
    count++;
  }
  return count;
}

/**
 * 同方向車線情報の取得
 * 概要: 現在位置と進行方向から、同方向車線の構成（片側車線数・左右の同方向レーン有無）を取得する
 * 理由: NPC車両の追い越し・車線変更や右左折レーン位置取りの判断材料を提供するため
 * @param map - マップデータ
 * @param x - 現在X座標
 * @param y - 現在Y座標
 * @param headingAngle - 進行方向角（ラジアン）
 * @returns 同方向車線情報
 */
export function getSameDirectionLaneInfo(
  map: CityMapData,
  x: number,
  y: number,
  headingAngle: number,
): SameDirectionLaneInfo {
  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  const { leftDx, leftDy, arrowBit } = getCardinalLaneBasis(headingAngle);
  const rightDx = -leftDx;
  const rightDy = -leftDy;

  const onSameDirectionLane = isSameDirectionRoadTile(map, tx, ty, arrowBit);
  const hasLeftLane = isSameDirectionRoadTile(map, tx + leftDx, ty + leftDy, arrowBit);
  const hasRightLane = isSameDirectionRoadTile(map, tx + rightDx, ty + rightDy, arrowBit);

  let nearestLeftStep = hasLeftLane ? 1 : 0;
  if (!onSameDirectionLane && !hasLeftLane) {
    nearestLeftStep = findNearestLeftLaneStep(map, tx, ty, leftDx, leftDy, arrowBit);
  }

  const leftCount = onSameDirectionLane ? countConsecutiveSameDirectionLanes(map, tx, ty, leftDx, leftDy, arrowBit) : 0;
  const rightCount = onSameDirectionLane
    ? countConsecutiveSameDirectionLanes(map, tx, ty, rightDx, rightDy, arrowBit)
    : 0;

  const effectiveHasLeft = nearestLeftStep > 0;

  return {
    onSameDirectionLane,
    hasLeftLane: effectiveHasLeft,
    leftLaneCenter: effectiveHasLeft
      ? {
          x: (tx + leftDx * nearestLeftStep + 0.5) * map.tileSize,
          y: (ty + leftDy * nearestLeftStep + 0.5) * map.tileSize,
        }
      : null,
    hasRightLane,
    rightLaneCenter: hasRightLane
      ? { x: (tx + rightDx + 0.5) * map.tileSize, y: (ty + rightDy + 0.5) * map.tileSize }
      : null,
    laneCount: onSameDirectionLane ? 1 + leftCount + rightCount : 0,
    laneIndexFromLeft: leftCount,
    leftDx,
    leftDy,
  };
}
