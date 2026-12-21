import { type CrosswalkArea, isInCrosswalk, type LaneNetwork } from '../../../domain/road/laneNetwork';
import { pedestrianLampAt } from '../../../domain/road/signalTiming';
import type { RoadSurfaceQuery } from '../../../domain/road/walkSurface';
import type { CityMapData } from '../../../map/MapData';
import type { NpcPedestrian } from '../WorldTypes';
import { findTrafficLightAt } from './RoadNavigation';

/**
 * 歩行者の道路の歩き方と市民の逃走（npc_vehicle_ai_spec.md §7.6）
 * 車道を避けて歩道を歩き、車道は横断歩道でだけ渡る（信号があれば歩行者用の青を待つ）。
 * 市民は銃声・爆発・死体・被弾で危険から遠ざかる向きに逃げ、逃走開始地点から離れたら通常の歩行に戻る。
 */

/** 銃声・爆発に反応する半径 [m]・死体に気付く半径 [m] */
export const DANGER_NOTICE_RADIUS = 20;
export const CORPSE_NOTICE_RADIUS = 12;
/** 逃走開始地点からこの距離離れたら通常の歩行に戻る [m] */
export const FLEE_RECOVER_DISTANCE = 30;
/** 逃走の速さ [m/s] */
export const FLEE_SPEED = 6.5;
/** 先読み距離 [m]・車道から戻る歩道の探索半径 [m] */
const LOOK_AHEAD = 1.1;
const SIDEWALK_SEARCH_RADIUS = 10;
/** 横断歩道の向きとして受け入れる、進行方向との向きの差（cos の下限） */
const CROSSING_ALIGN_MIN_COS = 0.5;

const OFFROAD_DIRS: ReadonlyArray<readonly [number, number, number]> = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return [a, Math.cos(a), Math.sin(a)] as const;
});

const CW_GRID_CELL = 16;
const INV_CW_GRID_CELL = 1 / CW_GRID_CELL;
const crosswalkGridCache = new WeakMap<LaneNetwork, Map<number, CrosswalkArea[]>>();

/**
 * 横断歩道空間グリッドの整数キーを計算する
 * @param gx セル X
 * @param gy セル Y
 * @returns 整数キー
 */
function cwGridKey(gx: number, gy: number): number {
  return (gx + 32768) * 65536 + (gy + 32768);
}

/**
 * 横断歩道1件を空間グリッドの重なるセルへ登録する
 * @param grid 空間グリッド
 * @param cw 横断歩道
 */
function registerCrosswalkToGrid(grid: Map<number, CrosswalkArea[]>, cw: CrosswalkArea): void {
  const pad = Math.max(cw.width, cw.depth) * 0.5 + 1.0;
  const gx0 = Math.floor((cw.x - pad) * INV_CW_GRID_CELL);
  const gx1 = Math.floor((cw.x + pad) * INV_CW_GRID_CELL);
  const gy0 = Math.floor((cw.y - pad) * INV_CW_GRID_CELL);
  const gy1 = Math.floor((cw.y + pad) * INV_CW_GRID_CELL);
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const key = cwGridKey(gx, gy);
      const list = grid.get(key);
      if (list) list.push(cw);
      else grid.set(key, [cw]);
    }
  }
}

/**
 * LaneNetwork の横断歩道空間グリッドを取得または構築する
 * @param net 車線ネットワーク
 * @returns 空間グリッド
 */
function getCrosswalkGrid(net: LaneNetwork): Map<number, CrosswalkArea[]> {
  let grid = crosswalkGridCache.get(net);
  if (grid) return grid;
  grid = new Map<number, CrosswalkArea[]>();
  for (const cw of net.crosswalks) {
    registerCrosswalkToGrid(grid, cw);
  }
  crosswalkGridCache.set(net, grid);
  return grid;
}

/**
 * 指定座標を含む横断歩道を空間グリッドで高速検索する
 * @param net 車線ネットワーク
 * @param x ワールド X
 * @param y ワールド Y
 * @param margin 許容余白
 * @returns 該当する横断歩道（なければ undefined）
 */
function findCrosswalkAt(net: LaneNetwork, x: number, y: number, margin = 0): CrosswalkArea | undefined {
  const list = getCrosswalkGrid(net).get(cwGridKey(Math.floor(x * INV_CW_GRID_CELL), Math.floor(y * INV_CW_GRID_CELL)));
  if (!list) return undefined;
  for (const c of list) {
    if (isInCrosswalk(c, x, y, margin)) return c;
  }
  return undefined;
}

/**
 * 横断歩道の歩行者用信号が青か（横切る車道の車両側が赤）
 * @param map マップ
 * @param cw 横断歩道
 * @param elapsedSec 経過秒
 * @returns 青（または信号が無い）なら true
 */
export function isPedestrianGreen(map: CityMapData, cw: CrosswalkArea, elapsedSec: number): boolean {
  const tl = findTrafficLightAt(map, cw.x, cw.y);
  if (!tl) return true;
  // 点滅中は渡り始めない（日本の歩行者信号）
  return pedestrianLampAt(tl, elapsedSec, cw.angle) === 'walk';
}

/**
 * 横断歩道を渡る向き（枝と直交する 2 方向のうち、進行方向に近い方）
 * @param cw 横断歩道
 * @param heading 進行方向
 * @returns 向き [rad]
 */
function crossingHeading(cw: CrosswalkArea, heading: number): number {
  const a = cw.angle + Math.PI / 2;
  return Math.cos(a - heading) >= 0 ? a : a + Math.PI;
}

/**
 * 指定半径の円周上で歩道または車道外の向きを探す
 * @param surfaces 車道・歩道の範囲
 * @param x ワールド X
 * @param y ワールド Y
 * @param r 探索半径
 * @returns 見つかった向き（無ければ null）
 */
function searchOffRoadAtRadius(surfaces: RoadSurfaceQuery, x: number, y: number, r: number): number | null {
  let offRoad: number | null = null;
  for (const [a, cosA, sinA] of OFFROAD_DIRS) {
    const px = x + cosA * r;
    const py = y + sinA * r;
    if (surfaces.isSidewalk(px, py)) return a;
    if (offRoad === null && !surfaces.isRoad(px, py)) offRoad = a;
  }
  return offRoad;
}

/**
 * 車道から出る向き（近い順に周囲を探して最初に見つかった歩道へ。歩道が無ければ車道でない所へ）
 * @param surfaces 車道・歩道の範囲
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 向き（見つからなければ null）
 */
function headingOffRoad(surfaces: RoadSurfaceQuery, x: number, y: number): number | null {
  for (let r = 1; r <= SIDEWALK_SEARCH_RADIUS; r++) {
    const dir = searchOffRoadAtRadius(surfaces, x, y, r);
    if (dir !== null) return dir;
  }
  return null;
}

/**
 * 車道の手前で歩道沿いに向きを変える（左右のうち車道でも壁でもない方。どちらも塞がれていれば引き返す）
 * @param ped 歩行者
 * @param surfaces 車道・歩道の範囲
 * @param isBlocked 座標が建物・壁で遮蔽されているか判定する任意コールバック
 */
export function turnAlongSidewalk(
  ped: NpcPedestrian,
  surfaces: RoadSurfaceQuery,
  isBlocked?: (x: number, y: number) => boolean,
): void {
  // 左右どちらを先に試すかは歩行者ごとに固定（乱数を使わず、同じ歩行者は同じ向きへ曲がる）
  const first = ped.id.length % 2 === 0 ? 1 : -1;
  for (const side of [first, -first]) {
    const a = ped.angle + (side * Math.PI) / 2;
    const nx = ped.x + Math.cos(a) * LOOK_AHEAD * 1.5;
    const ny = ped.y + Math.sin(a) * LOOK_AHEAD * 1.5;
    if (!surfaces.isRoad(nx, ny) && !isBlocked?.(nx, ny)) {
      ped.angle = a;
      return;
    }
  }
  ped.angle += Math.PI;
}

/** 歩行者の 1 フレームの判断 */
export type WalkDecision = 'continue' | 'wait' | 'turn_along_sidewalk';

const offRoadDirCache = new WeakMap<NpcPedestrian, { x: number; y: number; dir: number | null }>();

/**
 * 車道上にいる歩行者の向き調整（横断歩道なら渡り切り、そうでなければ車道外へ戻る）
 * @param ped 歩行者
 * @param net 車線ネットワーク
 * @param surfaces 車道・歩道の範囲
 */
function steerPedestrianOutOfRoad(ped: NpcPedestrian, net: LaneNetwork, surfaces: RoadSurfaceQuery): void {
  const here = findCrosswalkAt(net, ped.x, ped.y);
  if (here) {
    ped.crossingAngle = crossingHeading(here, ped.angle);
    ped.angle = ped.crossingAngle;
    return;
  }
  const cached = offRoadDirCache.get(ped);
  if (cached && Math.abs(ped.x - cached.x) < 0.35 && Math.abs(ped.y - cached.y) < 0.35) {
    if (cached.dir !== null) ped.angle = cached.dir;
    return;
  }
  const back = headingOffRoad(surfaces, ped.x, ped.y);
  if (cached) {
    cached.x = ped.x;
    cached.y = ped.y;
    cached.dir = back;
  } else {
    offRoadDirCache.set(ped, { x: ped.x, y: ped.y, dir: back });
  }
  if (back !== null) ped.angle = back;
}

/**
 * 歩道から車道へ踏み出す際の横断判断
 * @param ped 歩行者
 * @param net 車線ネットワーク
 * @param map マップ
 * @param elapsedSec 経過秒
 * @param nx 次の一歩の X 座標
 * @param ny 次の一歩の Y 座標
 * @returns 判断
 */
function decideRoadEntry(
  ped: NpcPedestrian,
  net: LaneNetwork,
  map: CityMapData,
  elapsedSec: number,
  nx: number,
  ny: number,
): WalkDecision {
  const cw = findCrosswalkAt(net, nx, ny, 0.3);
  if (cw) {
    const heading = crossingHeading(cw, ped.angle);
    const minCos = cw.isScramble ? 0.3 : CROSSING_ALIGN_MIN_COS;
    if (Math.cos(heading - ped.angle) >= minCos) {
      ped.crossingAngle = heading;
      ped.angle = heading;
      return isPedestrianGreen(map, cw, elapsedSec) ? 'continue' : 'wait';
    }
  }
  return 'turn_along_sidewalk';
}

/**
 * 平常歩行の歩行者の道路での判断（v3 マップ）
 * 横断中は横断歩道の向きにまっすぐ進み、向こう側の歩道に着いたら横断を終える。車道に出ていたら最寄りの歩道へ向かう。
 * 次の一歩が車道なら、横断歩道で渡る向きなら（歩行者用の青なら）渡り始め、赤なら待つ。横断歩道でなければ歩道沿いに向きを変える。
 * @param ped 歩行者
 * @param net 車線ネットワーク（横断歩道）
 * @param surfaces 車道・歩道の範囲
 * @param map マップ（信号）
 * @param elapsedSec 経過秒
 * @param precomputedNx 事前計算済みの前方X座標（省略可）
 * @param precomputedNy 事前計算済みの前方Y座標（省略可）
 * @returns 判断（wait = 歩道で待つ、turn_along_sidewalk = 歩道沿いに向きを変える）
 */
export function decidePedestrianRoadWalk(
  ped: NpcPedestrian,
  net: LaneNetwork,
  surfaces: RoadSurfaceQuery,
  map: CityMapData,
  elapsedSec: number,
  precomputedNx?: number,
  precomputedNy?: number,
): WalkDecision {
  if (ped.crossingAngle !== undefined && ped.crossingAngle !== null) {
    ped.angle = ped.crossingAngle;
    const onCrosswalk = findCrosswalkAt(net, ped.x, ped.y, 0.5) !== undefined;
    if (!onCrosswalk && !surfaces.isRoad(ped.x, ped.y)) ped.crossingAngle = null;
    return 'continue';
  }
  if (surfaces.isRoad(ped.x, ped.y)) {
    steerPedestrianOutOfRoad(ped, net, surfaces);
    return 'continue';
  }
  const nx = precomputedNx ?? ped.x + Math.cos(ped.angle) * LOOK_AHEAD;
  const ny = precomputedNy ?? ped.y + Math.sin(ped.angle) * LOOK_AHEAD;
  if (!surfaces.isRoad(nx, ny)) return 'continue';
  return decideRoadEntry(ped, net, map, elapsedSec, nx, ny);
}

/**
 * 横断待ちの歩行者が渡り始めてよいか（待っている横断歩道の歩行者用の青）
 * @param ped 歩行者（crossingAngle = 渡る向き）
 * @param net 車線ネットワーク
 * @param map マップ
 * @param elapsedSec 経過秒
 * @returns 渡ってよければ true
 */
export function canStartCrossing(ped: NpcPedestrian, net: LaneNetwork, map: CityMapData, elapsedSec: number): boolean {
  const heading = ped.crossingAngle ?? ped.angle;
  const nx = ped.x + Math.cos(heading) * LOOK_AHEAD * 2;
  const ny = ped.y + Math.sin(heading) * LOOK_AHEAD * 2;
  const cw = findCrosswalkAt(net, nx, ny, 0.6);
  return !cw || isPedestrianGreen(map, cw, elapsedSec);
}

/**
 * 市民の逃走開始（危険の発生地点から遠ざかる向き）
 * @param ped 歩行者
 * @param fromX 危険の X
 * @param fromY 危険の Y
 */
export function startCivilianFlee(ped: NpcPedestrian, fromX: number, fromY: number): void {
  ped.state = 'flee';
  ped.fleeOriginX = ped.x;
  ped.fleeOriginY = ped.y;
  ped.crossingAngle = null;
  ped.crowdSignalId = null;
  ped.crowdCrossing = null;
  ped.crowdTargetX = undefined;
  ped.crowdTargetY = undefined;
  const dx = ped.x - fromX;
  const dy = ped.y - fromY;
  if (Math.hypot(dx, dy) > 0.01) ped.angle = Math.atan2(dy, dx);
}

/**
 * 危険に反応して逃げる市民か（平常歩行・横断待ちの生きている市民だけ）
 * @param ped 歩行者
 * @returns 逃げるなら true
 */
export function canCivilianFlee(ped: NpcPedestrian): boolean {
  if (ped.missionOwnerId) return false;
  return (
    ped.role === 'civilian' && ped.alive && !ped.downed && (ped.state === 'walk' || ped.state === 'wait_crosswalk')
  );
}
