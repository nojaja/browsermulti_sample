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

  // 信号機あり: 道路が続いている方向をランダム選定し、低確率 (8%) でUターンも選択する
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

function isSameDirectionRoadTile(
  map: CityMapData,
  tx: number,
  ty: number,
  arrowBit: number
): boolean {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  const idx = ty * map.width + tx;
  if (map.tiles[idx] !== TileType.ROAD) return false;
  if (map.medianTiles && map.medianTiles[idx] > 0) return false;
  if (map.tunnelBlockers && map.tunnelBlockers[idx] > 0) return false;
  return (map.roadArrows[idx] & arrowBit) !== 0;
}

/**
 * 現在位置と進行方向から、同方向車線の構成（片側車線数・左右の同方向レーン有無）を取得する。
 */
export function getSameDirectionLaneInfo(
  map: CityMapData,
  x: number,
  y: number,
  headingAngle: number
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
    for (let step = 2; step <= 6; step++) {
      if (isSameDirectionRoadTile(map, tx + leftDx * step, ty + leftDy * step, arrowBit)) {
        nearestLeftStep = step;
        break;
      }
    }
  }

  let leftCount = 0;
  let rightCount = 0;
  if (onSameDirectionLane) {
    for (let step = 1; step <= 6; step++) {
      if (!isSameDirectionRoadTile(map, tx + leftDx * step, ty + leftDy * step, arrowBit)) break;
      leftCount++;
    }
    for (let step = 1; step <= 6; step++) {
      if (!isSameDirectionRoadTile(map, tx + rightDx * step, ty + rightDy * step, arrowBit)) break;
      rightCount++;
    }
  }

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
