import { planPathJump } from '../../../../domain/vfx/boardingJump';
import {
  BOARD_RANGE,
  BOARD_TIME_LIMIT_SEC,
  boardingLocalToWorld,
  boardingWorldToLocal,
  buildDoorPath,
  computeDoorLayout,
  type DoorLayout,
  type DoorPath,
  doorPathAt,
  doorPathSec,
  type LocalPoint,
} from '../../../../domain/vfx/vehicleBoardingMotion';
import { type DoorSide, resolveVehicleDoors } from '../../../../domain/vfx/vehicleDoors';
import type { CharacterActor } from '../../CharacterActor';
import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState } from '../../WorldTypes';
import { vehicleObbSurfaceDist } from './VehicleObbGeometry';

/** 乗り降りの進行に必要なワールドの機能 */
export type BoardingWorld = Pick<IWorldState, 'vehicles' | 'isPointBlocked' | 'getGroundElevationAt'>;

/** 扉の前までの行き方 */
export interface DoorRoutePlan extends DoorChoice {
  path: DoorPath;
}

/** 使う扉 */
export interface DoorChoice {
  /** 扉の番号 */
  door: number;
  side: DoorSide;
  layout: DoorLayout;
}

/** 避ける車両 */
interface Obstacle {
  v: VehicleActor;
  /** 車体の表面からこの距離より近づいたら当たる [m] */
  limit: number;
}

/** 経路を探す間、変わらない条件 */
interface RouteContext {
  world: BoardingWorld;
  actor: CharacterActor;
  v: VehicleActor;
  obstacles: Obstacle[];
  /** 扉の前に着くまでに使える時間 [s] */
  limitSec: number;
}

/** これより速く動く車は、飛び越える対象にも、止まっている障害物にも数えない [m/s] */
export const JUMP_MAX_CAR_SPEED = 1;
/** 時間切れの直前に乗り終える経路を選ばないための余裕 [s] */
const TIME_MARGIN_SEC = 0.1;
/** 歩く経路を調べる間隔 [m] */
const WALK_CHECK_STEP = 0.25;
/** 飛び越える経路を調べる間隔 [m] */
const JUMP_CHECK_STEP = 0.1;
/** 車体に触れているとみなす重なりの余裕 [m] */
const CONTACT_SLACK = 0.05;
/** 高さがこれ以上違う車両は、立体交差の別の道にいるとみなす [m] */
const OTHER_LEVEL_Z = 2;

/**
 * 車両の速さ。
 * @param v 車両
 * @returns 速さ [m/s]
 */
function speedOf(v: VehicleActor): number {
  return Math.hypot(v.vx, v.vy);
}

/**
 * 車両を障害物にする。始めから触れている車は、今より深く入り込むときだけ当たりとする。
 * @param v 避ける車両
 * @param actor アクター
 * @returns 障害物
 */
function toObstacle(v: VehicleActor, actor: CharacterActor): Obstacle {
  return { v, limit: Math.min(actor.radius - CONTACT_SLACK, vehicleObbSurfaceDist(actor.x, actor.y, v)) };
}

/**
 * 近くに止まっていて、回り込みの邪魔になりうる車両か。
 * @param other 調べる車両
 * @param v 乗る車両
 * @param actor アクター
 * @returns 邪魔になりうるなら true
 */
function isParkedNearby(other: VehicleActor, v: VehicleActor, actor: CharacterActor): boolean {
  if (speedOf(other) > JUMP_MAX_CAR_SPEED || Math.abs(other.z - v.z) >= OTHER_LEVEL_Z) return false;
  const reach = Math.hypot(actor.x - v.x, actor.y - v.y) + VEHICLES[v.category].lengthMeters;
  return vehicleObbSurfaceDist(v.x, v.y, other) <= reach;
}

/**
 * 避ける車両を集める。連結中の荷台（セミトレーラ）は必ず含める。
 * @param world ワールド
 * @param actor アクター
 * @param v 乗り降りする車両
 * @param withParked 近くに止まっている他の車も含めるか
 * @returns 障害物
 */
function collectObstacles(
  world: BoardingWorld,
  actor: CharacterActor,
  v: VehicleActor,
  withParked: boolean,
): Obstacle[] {
  const found: Obstacle[] = [];
  const trailer = v.attachedTrailerId ? world.vehicles.get(v.attachedTrailerId) : undefined;
  if (trailer) found.push(toObstacle(trailer, actor));
  if (!withParked) return found;
  for (const other of world.vehicles.values()) {
    if (other !== v && other !== trailer && isParkedNearby(other, v, actor)) found.push(toObstacle(other, actor));
  }
  return found;
}

/**
 * 点が壁などに塞がれているか。
 * @param ctx 条件
 * @param side 扉の側
 * @param p ローカル座標の点
 * @returns 塞がれていれば true
 */
function isWallAt(ctx: RouteContext, side: DoorSide, p: LocalPoint): boolean {
  const w = boardingLocalToWorld(ctx.v, side, p);
  return ctx.world.isPointBlocked(w.x, w.y, ctx.actor.radius, ctx.v.z);
}

/**
 * 点で当たる車両。
 * @param v 乗る車両
 * @param obstacles 障害物
 * @param side 扉の側
 * @param p ローカル座標の点
 * @returns 当たる障害物
 */
function obstaclesAt(v: VehicleActor, obstacles: readonly Obstacle[], side: DoorSide, p: LocalPoint): Obstacle[] {
  const w = boardingLocalToWorld(v, side, p);
  return obstacles.filter((o) => vehicleObbSurfaceDist(w.x, w.y, o.v) < o.limit);
}

/**
 * 点に立てないか（壁または車両に塞がれているか）。
 * @param ctx 条件
 * @param side 扉の側
 * @param p ローカル座標の点
 * @returns 立てなければ true
 */
function isBlockedAt(ctx: RouteContext, side: DoorSide, p: LocalPoint): boolean {
  return isWallAt(ctx, side, p) || obstaclesAt(ctx.v, ctx.obstacles, side, p).length > 0;
}

/**
 * 経路上の点を等間隔に取る。始点は今いる場所なので含めない。
 * @param path 経路
 * @param step 間隔の上限 [m]
 * @returns 点と、始点からの距離
 */
function samplePoints(path: DoorPath, step: number): { p: LocalPoint; dist: number }[] {
  const n = Math.max(1, Math.ceil(path.total / step));
  return Array.from({ length: n }, (_, i) => {
    const dist = (path.total * (i + 1)) / n;
    return { p: doorPathAt(path, dist), dist };
  });
}

/**
 * 障害物を飛び越えるジャンプを経路に付ける。壁・柵は飛び越えない。
 * @param ctx 条件
 * @param side 扉の側
 * @param path 車体を横切る経路
 * @returns ジャンプを付けた経路。飛び越えられなければ null
 */
function withJump(ctx: RouteContext, side: DoorSide, path: DoorPath): DoorPath | null {
  const obstacles = [...ctx.obstacles, toObstacle(ctx.v, ctx.actor)];
  const groundZ = ctx.world.getGroundElevationAt(ctx.actor.x, ctx.actor.y, ctx.v.z);
  const points = samplePoints(path, JUMP_CHECK_STEP);
  if (points.some(({ p }) => isWallAt(ctx, side, p))) return null;
  let first = -1;
  let last = -1;
  let height = 0;
  points.forEach(({ p }, i) => {
    const hits = obstaclesAt(ctx.v, obstacles, side, p);
    if (hits.length === 0) return;
    if (first < 0) first = i;
    last = i;
    height = Math.max(height, ...hits.map((o) => o.v.z + VEHICLES[o.v.category].heightMeters - groundZ));
  });
  // 何も横切らないか、着地する場所が車両の上になる
  if (first < 0 || last === points.length - 1) return null;
  const crossFrom = first > 0 ? points[first - 1].dist : 0;
  const jump = planPathJump(path.total, crossFrom, points[last + 1].dist, height);
  return jump && { ...path, jump };
}

/**
 * 経路を制限時間内に進み終えられるか。
 * @param ctx 条件
 * @param path 経路
 * @returns 間に合うなら true
 */
function isInTime(ctx: RouteContext, path: DoorPath): boolean {
  return doorPathSec(path) <= ctx.limitSec;
}

/**
 * 経路のどこにも当たらずに歩けるか。
 * @param ctx 条件
 * @param side 扉の側
 * @param path 経路
 * @returns 歩けるなら true
 */
function isWalkable(ctx: RouteContext, side: DoorSide, path: DoorPath): boolean {
  return !samplePoints(path, WALK_CHECK_STEP).some(({ p }) => isBlockedAt(ctx, side, p));
}

/**
 * 指定した側の扉の前まで行く経路を探す。歩いて回り込めないときだけ飛び越える。
 * @param ctx 条件
 * @param side 扉の側
 * @param layout 基準点
 * @returns 経路。行けなければ null
 */
function findDoorPath(ctx: RouteContext, side: DoorSide, layout: DoorLayout): DoorPath | null {
  if ([layout.stand, layout.stepBack].some((p) => isBlockedAt(ctx, side, p))) return null;
  const start = boardingWorldToLocal(ctx.v, side, ctx.actor.x, ctx.actor.y);
  const spec = VEHICLES[ctx.v.category];
  const walks = (['walk', 'detour'] as const).map((route) => buildDoorPath(start, spec, layout, route));
  const walk = walks.find((path) => isInTime(ctx, path) && isWalkable(ctx, side, path));
  if (walk) return walk;
  if (speedOf(ctx.v) > JUMP_MAX_CAR_SPEED) return null;
  const jumps = (['straight', 'across'] as const).map((route) =>
    withJump(ctx, side, buildDoorPath(start, spec, layout, route)),
  );
  return jumps.find((path) => path !== null && isInTime(ctx, path)) ?? null;
}

/**
 * 扉の番号から、側と乗り降りの基準点を求める。
 * @param v 車両
 * @param door 扉の番号
 * @returns 使う扉
 */
function toChoice(v: VehicleActor, door: number): DoorChoice {
  const spec = VEHICLES[v.category];
  const target = resolveVehicleDoors(spec)[door];
  return { door, side: target.side, layout: computeDoorLayout(spec, target) };
}

/**
 * 乗るときに使う扉と、その前までの経路を決める。
 * 扉ごとに、歩く → 飛び越える、の順に調べ、行けなければ次の扉を調べる。
 * 乗車の制限時間に間に合わない経路は後回しにする（それしかなければ、動作の途中で時間切れになる）。
 * 他の車が密集してどこにも立てないときは、荷台と壁だけを避ける。
 * @param world ワールド
 * @param actor アクター
 * @param v 乗る車両
 * @param doors 扉の番号（使いたい順）
 * @param afterDoorSec 扉の前に着いてから乗り終えるまでの時間 [s]
 * @returns 行き方。どの扉へも行けなければ null
 */
export function planDoorRoute(
  world: BoardingWorld,
  actor: CharacterActor,
  v: VehicleActor,
  doors: readonly number[],
  afterDoorSec: number,
): DoorRoutePlan | null {
  // 範囲の外から歩いてくる乗客は、範囲に入るまで時間を数えない
  const isTimed = vehicleObbSurfaceDist(actor.x, actor.y, v) <= BOARD_RANGE;
  const inTime = isTimed ? BOARD_TIME_LIMIT_SEC - TIME_MARGIN_SEC - afterDoorSec : Infinity;
  const parked = collectObstacles(world, actor, v, true);
  const towed = collectObstacles(world, actor, v, false);
  const choices = doors.map((door) => toChoice(v, door));
  const attempts = [
    { obstacles: parked, limitSec: inTime },
    { obstacles: towed, limitSec: inTime },
    { obstacles: towed, limitSec: Infinity },
  ];
  for (const attempt of attempts) {
    const ctx: RouteContext = { world, actor, v, ...attempt };
    for (const choice of choices) {
      const path = findDoorPath(ctx, choice.side, choice.layout);
      if (path) return { ...choice, path };
    }
  }
  return null;
}

/**
 * 降りる扉を、外の立つ場所が壁・荷台に塞がれていない扉から選ぶ。
 * @param world ワールド
 * @param actor 降りるアクター
 * @param v 車両
 * @param doors 扉の番号（使いたい順）
 * @returns 使う扉（どれも使えなければ null）
 */
export function pickExitDoor(
  world: BoardingWorld,
  actor: CharacterActor,
  v: VehicleActor,
  doors: readonly number[],
): DoorChoice | null {
  const choices = doors.map((door) => toChoice(v, door));
  return choices.find((c) => !isStandBlocked(world, actor, v, c.side, c.layout.exitStand)) ?? null;
}

/**
 * 車外の点が、壁・連結中の荷台に塞がれているか。
 * @param world ワールド
 * @param actor アクター
 * @param v 車両
 * @param side 扉の側
 * @param p ローカル座標の点
 * @returns 塞がれていれば true
 */
export function isStandBlocked(
  world: BoardingWorld,
  actor: CharacterActor,
  v: VehicleActor,
  side: DoorSide,
  p: LocalPoint,
): boolean {
  return isBlockedAt(
    { world, actor, v, obstacles: collectObstacles(world, actor, v, false), limitSec: Infinity },
    side,
    p,
  );
}
