/**
 * 車両で吹き飛ばせる配置物（カラーコーン・バリケード・スタンド看板）の当たりと動き（Phase 7 フィードバック）
 *
 * ゲームの進行に影響しない見た目だけの物なので、ワールドの状態には入れず同期もしない。
 * ホスト・ゲストがそれぞれ描画フレームごとに、手元の車両（ゲストは同期された位置・速度）との当たりと物理を計算する。
 * 配置はマップから決定論的に作るので、どのクライアントでも同じ場所に立つ。車両は減速させず、人の通り抜けも止めない。
 * 当たりは元の場所の格子（立っている配置物）と、元の場所から動いた配置物の一覧で探す（毎フレームの割り当て無し）。
 */

import { createStreetGroundFn, getProjectStreetFront } from '../../domain/placement/streetFront';
import {
  createKnockableProp,
  KNOCK_MIN_SPEED,
  type KnockableProp,
  type KnockerBody,
  knockKnockableProp,
  pushConstructionKnockables,
  resetKnockableProp,
  stepKnockableProp,
  vehicleTouchesKnockable,
} from '../../domain/props/knockableProps';
import { constructionSiteProps, getConstructionSites } from '../../domain/road/constructionSites';
import { getProjectLaneNetwork } from '../../domain/road/laneNetwork';
import { type MapProject, projectPlayableBounds } from '../../domain/schema/mapSchema';

/** 格子の 1 辺 [m] */
const GRID_CELL = 8;
/** 止まってから元の場所へ戻すまでの時間 [s]（誰からも見えていないときだけ戻す） */
export const KNOCKABLE_RESET_SEC = 45;
/** 車両と配置物の高さの差がこれより大きければ当たらない（高架の上の車両など）[m] */
const KNOCK_HEIGHT_TOLERANCE = 2;
/** 1 回に進める時間の上限 [s]（描画が止まった後の大きな飛びを抑える） */
const MAX_STEP_SEC = 0.05;

/** 当たりに使う車両の形（VehicleActor の一部） */
export interface KnockingVehicle {
  x: number;
  y: number;
  z: number;
  angle: number;
  vx: number;
  vy: number;
  readonly isAlive: boolean;
  readonly spec: { lengthMeters: number; widthMeters: number };
  isRailVehicle(): boolean;
}

/**
 * マップの吹き飛ばせる配置物を作る（工事現場の小物 → スタンド看板の順）
 * @param project マップ
 * @returns 配置物
 */
export function buildMapKnockables(project: MapProject): KnockableProp[] {
  const out: KnockableProp[] = [];
  const net = getProjectLaneNetwork(project);
  for (const site of getConstructionSites(net, projectPlayableBounds(project)).sites) {
    const path = net.paths.get(site.pathId);
    if (path) pushConstructionKnockables(constructionSiteProps(path, site), out);
  }
  for (const s of getProjectStreetFront(project).signs) {
    out.push(createKnockableProp(out.length, 'standSign', s.x, s.y, s.angle, undefined, s.color));
  }
  return out;
}

/** 吹き飛ばせる配置物の一覧と当たり（クライアントごと） */
export class KnockablePropSystem {
  readonly props: KnockableProp[];
  /** 配置物の足元の地面の高さ（元の場所の高さで代用する） */
  readonly baseZ: Float32Array;
  private readonly grid = new Map<number, number[]>();
  /** 元の場所から動いた配置物の番号 */
  private readonly displaced: number[] = [];
  /** 近くの配置物の番号（使い回す） */
  private readonly near: number[] = [];
  private readonly body: KnockerBody = { x: 0, y: 0, angle: 0, length: 0, width: 0, vx: 0, vy: 0 };
  /** 飛び方の揺らぎの乱数の状態（見た目だけなので各クライアントで別でよい） */
  private seed = 0x2545f491;

  /**
   * @param props 配置物
   * @param groundAt 地面の高さ
   */
  constructor(props: KnockableProp[], groundAt: (x: number, y: number) => number) {
    this.props = props;
    this.baseZ = new Float32Array(props.length);
    for (const p of props) {
      this.baseZ[p.index] = groundAt(p.homeX, p.homeY);
      const key = this.cellKey(Math.floor(p.homeX / GRID_CELL), Math.floor(p.homeY / GRID_CELL));
      const list = this.grid.get(key);
      if (list) list.push(p.index);
      else this.grid.set(key, [p.index]);
    }
  }

  /**
   * マップから作る（地形セルの無いマップは空）
   * @param project マップ（無ければ空）
   * @returns 一覧
   */
  static fromProject(project: MapProject | null | undefined): KnockablePropSystem {
    if (!project || project.terrainCells.length === 0) return new KnockablePropSystem([], () => 0);
    return new KnockablePropSystem(buildMapKnockables(project), createStreetGroundFn(project));
  }

  /**
   * 1 ステップ（車両との当たり → 物理 → 見えない所で元へ戻す）
   * @param dt 経過時間 [s]
   * @param vehicles 車両
   * @param isHidden 誰からも見えていないか
   */
  step(dt: number, vehicles: Iterable<KnockingVehicle>, isHidden: (x: number, y: number) => boolean): void {
    if (this.props.length === 0) return;
    const h = Math.min(dt, MAX_STEP_SEC);
    for (const v of vehicles) this.knockByVehicle(v);
    for (const i of this.displaced) stepKnockableProp(this.props[i], h);
    let reset = false;
    for (const i of this.displaced) {
      const p = this.props[i];
      if (p.state !== 'resting' || p.restTimer < KNOCKABLE_RESET_SEC) continue;
      if (!isHidden(p.x, p.y) || !isHidden(p.homeX, p.homeY)) continue;
      resetKnockableProp(p);
      reset = true;
    }
    if (reset) this.refreshDisplaced();
  }

  /**
   * 格子の鍵
   * @param cx 格子 X
   * @param cy 格子 Y
   * @returns 鍵
   */
  private cellKey(cx: number, cy: number): number {
    return (cx + 32768) * 65536 + (cy + 32768);
  }

  /**
   * 0..1 の乱数（xorshift）
   * @returns 乱数
   */
  private random(): number {
    let x = this.seed;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.seed = x >>> 0;
    return this.seed / 4294967296;
  }

  /**
   * 点の周りの配置物の番号を this.near に集める（元の場所の格子にある立っている物＋動いた物）
   * @param x X
   * @param y Y
   * @param r 半径
   * @returns 集めた数
   */
  private gatherNear(x: number, y: number, r: number): number {
    const near = this.near;
    near.length = 0;
    const x0 = Math.floor((x - r) / GRID_CELL);
    const x1 = Math.floor((x + r) / GRID_CELL);
    const y0 = Math.floor((y - r) / GRID_CELL);
    const y1 = Math.floor((y + r) / GRID_CELL);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) this.gatherCell(cx, cy);
    }
    for (const i of this.displaced) near.push(i);
    return near.length;
  }

  /**
   * 1 つの格子の、元の場所に立っている配置物の番号を this.near に足す
   * @param cx 格子 X
   * @param cy 格子 Y
   */
  private gatherCell(cx: number, cy: number): void {
    const list = this.grid.get(this.cellKey(cx, cy));
    if (!list) return;
    for (const i of list) if (this.props[i].state === 'home') this.near.push(i);
  }

  /** 動いた配置物の一覧を作り直す */
  private refreshDisplaced(): void {
    this.displaced.length = 0;
    for (const p of this.props) if (p.state !== 'home') this.displaced.push(p.index);
  }

  /**
   * 1 台の車両が触れた配置物を飛ばす
   * @param v 車両
   */
  private knockByVehicle(v: KnockingVehicle): void {
    if (!v.isAlive || v.isRailVehicle()) return;
    if (Math.abs(v.vx) + Math.abs(v.vy) < KNOCK_MIN_SPEED) return;
    const b = this.body;
    b.x = v.x;
    b.y = v.y;
    b.angle = v.angle;
    b.length = v.spec.lengthMeters;
    b.width = v.spec.widthMeters;
    b.vx = v.vx;
    b.vy = v.vy;
    const n = this.gatherNear(v.x, v.y, (b.length + b.width) * 0.5 + 1.5);
    let knocked = false;
    for (let k = 0; k < n; k++) {
      if (this.knockOne(this.near[k], v.z)) knocked = true;
    }
    if (knocked) this.refreshDisplaced();
  }

  /**
   * this.body の車両が触れていれば 1 つの配置物を飛ばす
   * @param i 配置物の番号
   * @param z 車両の高さ
   * @returns 飛ばしたら true
   */
  private knockOne(i: number, z: number): boolean {
    const p = this.props[i];
    if (Math.abs(z - this.baseZ[i]) > KNOCK_HEIGHT_TOLERANCE || p.lift > 1.5) return false;
    if (!vehicleTouchesKnockable(p, this.body)) return false;
    return knockKnockableProp(p, this.body, this.random(), this.random());
  }
}
