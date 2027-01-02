import { expect } from 'vitest';
import { type BoardingPose, boardingLocalToWorld, computeDoorLayout } from '../../../src/domain/vfx/vehicleBoardingMotion';
import { type DoorSide, resolveVehicleDoors } from '../../../src/domain/vfx/vehicleDoors';
import type { CharacterActor } from '../../../src/game-app/game/CharacterActor';
import { VEHICLES } from '../../../src/game-app/game/constants';
import {
  type BoardingEvent,
  type BoardingWorld,
  stepBoarding,
} from '../../../src/game-app/game/systems/vehicle/VehicleBoarding';
import type { VehicleActor } from '../../../src/game-app/game/VehicleActor';
import type { SteppableWorld } from './policeDismount';

/** repeatWhile の既定の上限回数（1/60 秒刻みで 20 秒） */
const REPEAT_LIMIT = 1200;

/**
 * 条件が続く間だけ処理を繰り返す。いつまでも終わらなければ、待ち続けずに失敗させる。
 * @param keep 続ける条件
 * @param step 1 回分の処理
 * @param limit 上限の回数
 */
export function repeatWhile(keep: () => boolean, step: () => void, limit = REPEAT_LIMIT): void {
  for (let n = 0; keep(); n++) {
    if (n >= limit) throw new Error(`${limit} 回繰り返しても終わらない`);
    step();
  }
}

/**
 * 条件が成り立つまでワールドを 1/60 秒ずつ進める。
 * @param world 進めるワールド
 * @param done 終わりの条件
 * @param maxSec 待つ最大の秒数
 * @returns 進めた秒数
 */
export function stepUntil(world: SteppableWorld, done: () => boolean, maxSec = 4): number {
  let frames = 0;
  while (!done() && frames < maxSec * 60) {
    world.step(1 / 60);
    frames++;
  }
  expect(done()).toBe(true);
  return frames / 60;
}

/**
 * 乗る動作（player_controls.md §5.5）が終わって運転席に着くまで進める。
 * @param world 進めるワールド
 * @param actor 乗るアクター
 * @param v 対象の車両
 * @returns 進めた秒数
 */
export function stepUntilSeated(world: SteppableWorld, actor: CharacterActor, v: VehicleActor): number {
  return stepUntil(world, () => actor.vehicleId === v.id);
}

/**
 * 降りる動作（player_controls.md §5.5）が最後まで終わるまで進める。
 * @param world 進めるワールド
 * @param actor 降りるアクター
 * @returns 進めた秒数
 */
export function stepUntilAlighted(world: SteppableWorld, actor: CharacterActor): number {
  return stepUntil(world, () => actor.vehicleId === null && actor.boarding === null);
}

/**
 * ワールドを使わず、1 人の乗り降りの動作だけを終わりまで進める。
 * @param world 動作が参照する機能
 * @param actor 動作中のアクター
 * @param dt 1 ステップの秒数
 * @returns 起きたイベント（継続中を除く）と、各ステップの姿勢
 */
export function runBoarding(
  world: BoardingWorld,
  actor: CharacterActor,
  dt = 1 / 60,
): { events: BoardingEvent[]; poses: BoardingPose[]; sec: number } {
  const events: BoardingEvent[] = [];
  const poses: BoardingPose[] = [];
  let sec = 0;
  while (actor.boarding && sec < 10) {
    const state = actor.boarding;
    const event = stepBoarding(world, actor, dt);
    if (event !== 'active') events.push(event);
    poses.push(state.pose);
    sec += dt;
  }
  expect(actor.boarding).toBeNull();
  return { events, poses, sec };
}

/**
 * いちばん前の扉から降りた人が立つ位置。
 * @param v 車両
 * @param side 扉の側
 * @returns ワールド座標
 */
export function doorExitPoint(v: VehicleActor, side: DoorSide): { x: number; y: number } {
  return doorStandPoint(
    v,
    resolveVehicleDoors(VEHICLES[v.category]).findIndex((d) => d.side === side),
  );
}

/**
 * 指定した扉から降りた人が立つ位置。
 * @param v 車両
 * @param index 扉の番号
 * @returns ワールド座標
 */
export function doorStandPoint(v: VehicleActor, index: number): { x: number; y: number } {
  const spec = VEHICLES[v.category];
  const door = resolveVehicleDoors(spec)[index];
  return boardingLocalToWorld(v, door.side, computeDoorLayout(spec, door).exitStand);
}
