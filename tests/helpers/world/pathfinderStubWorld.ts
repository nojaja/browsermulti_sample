import { vi } from 'vitest';
import { BotPathfinder, type PathPoint } from '../../../src/game-app/game/systems/bot/BotPathfinder';
import type { IWorldState, VehicleActor } from '../../../src/game-app/game/WorldTypes';
import { TileType } from '../../../src/map/MapData';

/** 静的障害物の判定関数（半径は無視する）。 */
export type BlockedFn = (x: number, y: number, z: number | undefined) => boolean;
/** 位置ごとの真偽判定関数。 */
export type PointFn = (x: number, y: number) => boolean;
/** 位置ごとの高度関数。 */
export type ElevationFn = (x: number, y: number) => number;
/** 位置ごとのタイル種別関数。 */
export type TileFn = (x: number, y: number) => TileType;

/** isPointBlocked への問い合わせ1件。 */
export interface BlockedCall {
  x: number;
  y: number;
  z: number | undefined;
}

/**
 * どの地点も該当しないことを表す既定の判定。
 * @returns 常に false
 */
function nowhere(): boolean {
  return false;
}

/**
 * 平らな地面を表す既定の高度。
 * @returns 常に 0
 */
function flatGround(): number {
  return 0;
}

/**
 * 全域が道路であることを表す既定のタイル種別。
 * @returns 常に ROAD
 */
function allRoad(): TileType {
  return TileType.ROAD;
}

/**
 * 経路探索器が参照する最小限の world。
 * isPointBlocked は車両を判定しないため、車両の回避は経路探索器自身の判定だけで決まる。
 * マップは 50×50 タイル（1 タイル 4m、200m 四方）。
 */
export class StubWorld {
  readonly map = { width: 50, height: 50, tileSize: 4 };
  readonly vehicles = new Map<string, VehicleActor>();
  readonly blockedCalls: BlockedCall[] = [];
  readonly elevationCalls: PathPoint[] = [];
  private blockedFn: BlockedFn = nowhere;
  private waterFn: PointFn = nowhere;
  private elevationFn: ElevationFn = flatGround;
  private tileFn: TileFn = allRoad;

  /**
   * 静的障害物の判定を設定する。
   * @param fn 判定関数
   * @returns 自身
   */
  withBlocked(fn: BlockedFn): this {
    this.blockedFn = fn;
    return this;
  }

  /**
   * 水域の判定を設定する。
   * @param fn 判定関数
   * @returns 自身
   */
  withWater(fn: PointFn): this {
    this.waterFn = fn;
    return this;
  }

  /**
   * 水域以外のタイル種別を設定する。
   * @param fn タイル種別関数
   * @returns 自身
   */
  withTiles(fn: TileFn): this {
    this.tileFn = fn;
    return this;
  }

  /**
   * 地面高度を設定する。
   * @param fn 高度関数
   * @returns 自身
   */
  withElevation(fn: ElevationFn): this {
    this.elevationFn = fn;
    return this;
  }

  /**
   * 車両を配置する。
   * @param list 車両
   * @returns 自身
   */
  withVehicles(list: VehicleActor[]): this {
    for (const v of list) this.vehicles.set(v.id, v);
    return this;
  }

  /**
   * タイル種別を返す。
   * @param x X座標
   * @param y Y座標
   * @returns 水域なら WATER、それ以外は設定したタイル種別（既定は ROAD）
   */
  getTileAtWorld(x: number, y: number): TileType {
    return this.waterFn(x, y) ? TileType.WATER : this.tileFn(x, y);
  }

  /**
   * 地面高度を返す。
   * @param x X座標
   * @param y Y座標
   * @returns 高度
   */
  getGroundElevationAt(x: number, y: number): number {
    this.elevationCalls.push({ x, y });
    return this.elevationFn(x, y);
  }

  /**
   * 問い合わせを記録して静的障害物を判定する。
   * @param x X座標
   * @param y Y座標
   * @param _radius 半径（無視する）
   * @param z 現在高度
   * @returns 塞がれていれば true
   */
  isPointBlocked(x: number, y: number, _radius: number, z?: number): boolean {
    this.blockedCalls.push({ x, y, z });
    return this.blockedFn(x, y, z);
  }

  /**
   * この world を参照する経路探索器を作る。
   * @returns 経路探索器
   */
  pathfinder(): BotPathfinder {
    return new BotPathfinder(this as unknown as IWorldState);
  }
}

/**
 * 経路探索器が参照する項目だけを持つスタブ車両（セダン）を作る。
 * @param id 車両ID
 * @param x X座標
 * @param y Y座標
 * @param angle 向き（ラジアン）
 * @returns スタブ車両
 */
export function stubSedan(id: string, x: number, y: number, angle: number): VehicleActor {
  return { id, category: 'taxi', x, y, angle } as unknown as VehicleActor;
}

/**
 * 2m セルの座標を返す。
 * @param w ワールド座標
 * @returns セル座標
 */
export function cellOf(w: number): number {
  return Math.floor(w / 2);
}

/**
 * x=12 を中心とする幅 0.8m・無限長の壁か判定する（セル中心 x=11, 13 は通行可、境界 x=12 は通行不可）。
 * @param x X座標
 * @returns 壁の上なら true
 */
export function onWallAt12(x: number): boolean {
  return Math.abs(x - 12) < 0.4;
}

/**
 * 問い合わせのうちセル中心（奇数座標）だけを取り出す。
 * @param calls 問い合わせ記録
 * @returns セル中心の問い合わせ
 */
export function cellCenterCalls(calls: BlockedCall[]): BlockedCall[] {
  return calls.filter((c) => Math.abs(c.x % 2) === 1 && Math.abs(c.y % 2) === 1);
}

/**
 * 呼び出し記録から重複を除いたセル数を数える。
 * @param points 呼び出し座標
 * @returns セル数
 */
export function distinctCells(points: PathPoint[]): number {
  return new Set(points.map((p) => `${cellOf(p.x)},${cellOf(p.y)}`)).size;
}

/**
 * A* が展開したセル（expandNeighbors の呼び出し）を記録する。
 * @param pathfinder 経路探索器
 * @returns 展開したセルインデックスの列
 */
export function recordExpansions(pathfinder: BotPathfinder): number[] {
  const expanded: number[] = [];
  const target = pathfinder as unknown as { expandNeighbors: (ctx: unknown, currIdx: number) => void };
  const original = target.expandNeighbors.bind(pathfinder);
  vi.spyOn(target, 'expandNeighbors').mockImplementation((ctx: unknown, currIdx: number, ...rest: unknown[]) => {
    expanded.push(currIdx);
    (original as (...args: unknown[]) => void)(ctx, currIdx, ...rest);
  });
  return expanded;
}
