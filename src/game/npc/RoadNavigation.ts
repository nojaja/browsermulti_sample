import { VehicleCategory } from '../constants';
import {
  CityMapData,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
  TrafficLightZone,
} from '../../map/MapData';

const DIR_ANGLES: Array<{ bit: number; angle: number }> = [
  { bit: ROAD_ARROW_RIGHT, angle: 0 },
  { bit: ROAD_ARROW_DOWN, angle: Math.PI / 2 },
  { bit: ROAD_ARROW_LEFT, angle: Math.PI },
  { bit: ROAD_ARROW_UP, angle: -Math.PI / 2 },
];

export function normalizeAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export function angleDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

/**
 * 道路タイルの緑矢印ビットマスクから次の進行方向角を決定する。
 * - 信号機のない交差点 (hasTrafficLight=false) では複数矢印があっても原則「直進」を選択。
 * - 信号機のある交差点 (hasTrafficLight=true) では分岐選択が可能。
 */
export function chooseNextDirectionAngle(
  arrowMask: number,
  currentAngle: number,
  hasTrafficLight: boolean,
  randomVal: number
): number {
  const candidates: number[] = [];
  for (const d of DIR_ANGLES) {
    if ((arrowMask & d.bit) !== 0) {
      candidates.push(d.angle);
    }
  }
  if (candidates.length === 0) return currentAngle;
  if (candidates.length === 1) return candidates[0];

  // 現在角に最も近い方向（直進）を特定（逆走 PI 付近は除外優先）
  let straightAngle = candidates[0];
  let bestAbsDiff = Infinity;
  for (const c of candidates) {
    const diff = Math.abs(angleDiff(c, currentAngle));
    if (diff < bestAbsDiff) {
      bestAbsDiff = diff;
      straightAngle = c;
    }
  }

  if (!hasTrafficLight) {
    return straightAngle;
  }

  // 信号機あり: 乱数が 0.6 未満なら直進、それ以上なら右左折（非Uターン）を選択
  const nonReverse = candidates.filter((c) => Math.abs(angleDiff(c, currentAngle)) < Math.PI * 0.75);
  const pool = nonReverse.length > 0 ? nonReverse : candidates;
  const turns = pool.filter((c) => Math.abs(angleDiff(c, straightAngle)) > 0.1);
  if (randomVal >= 0.6 && turns.length > 0) {
    const idx = Math.min(turns.length - 1, Math.floor(((randomVal - 0.6) / 0.4) * turns.length));
    return turns[idx];
  }
  return straightAngle;
}

/**
 * 信号機サイクルから指定進行方向の信号状態 ('green' | 'red') を返す。
 */
export function getTrafficLightState(
  tl: TrafficLightZone,
  elapsedSec: number,
  headingAngle: number
): 'green' | 'red' {
  const cycle = Math.max(2, tl.cycleSec);
  const phase = (((elapsedSec - tl.phaseOffsetSec) % cycle) + cycle) % cycle;
  const isEastWestGreen = phase < cycle * 0.5;
  const isHeadingEW = Math.abs(Math.cos(headingAngle)) >= Math.abs(Math.sin(headingAngle));
  return isHeadingEW === isEastWestGreen ? 'green' : 'red';
}

export function findTrafficLightAt(
  map: CityMapData,
  x: number,
  y: number
): TrafficLightZone | null {
  for (const tl of map.trafficLightZones) {
    if (Math.hypot(tl.x - x, tl.y - y) <= tl.radius) {
      return tl;
    }
  }
  return null;
}

/**
 * 赤信号または停止線による一時停止が必要か判定する。
 * aggression=true（攻撃的運転・緊急急行・パニック）時はすべて無視する。
 */
export function shouldStopAtSignalOrStopLine(
  map: CityMapData,
  x: number,
  y: number,
  headingAngle: number,
  elapsedSec: number,
  aggression: boolean,
  stopLineHandled: boolean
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
 * 通常AI車両が歩道タイルを回避すべきか判定する。
 */
export function shouldAvoidSidewalk(
  map: CityMapData,
  x: number,
  y: number,
  allowOffroad: boolean
): boolean {
  if (allowOffroad) return false;
  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
  return map.tiles[ty * map.width + tx] === TileType.SIDEWALK;
}

/**
 * トンネル入口の TUNNEL_BLOCKER により車両進入が遮断されるか判定する（列車以外を遮断）。
 */
export function isTunnelBlockedForVehicle(
  map: CityMapData,
  x: number,
  y: number,
  category: VehicleCategory
): boolean {
  if (category === 'train') return false;
  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  return map.tunnelBlockers[ty * map.width + tx] > 0;
}
