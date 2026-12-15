import { expect } from 'vitest';
import type { VehicleActor } from '../../src/game-app/game/VehicleActor';

/** 1/60 秒ずつ進められるワールド */
export interface SteppableWorld {
  /** ワールドを指定秒数進める */
  step(dt: number): void;
}

/**
 * 警察車両が FSM（PIN_HOLD の降車カウント満了／PED_BRAKE_DISMOUNT の停車完了）で乗員を降車させるまでワールドを進める。
 * 降車は手配度別の降車遅延を経て発生するため（police_wanted_ai_spec §3.2・§3.4）、§4 の降車後挙動を検証する前提づくりに使う。
 * @param world - 1/60 秒ずつ進めるワールド
 * @param vehicle - 降車を待つ警察車両
 * @param maxSeconds - 待機する最大シミュレーション秒数
 * @returns 降車までに進めたフレーム数
 */
export function stepUntilPoliceDismount(
  world: SteppableWorld,
  vehicle: VehicleActor,
  maxSeconds = 3,
): number {
  let frames = 0;
  while (frames < maxSeconds * 60 && !vehicle.aiDriver?.crewDeployed) {
    world.step(1 / 60);
    frames++;
  }
  expect(vehicle.aiDriver?.crewDeployed).toBe(true);
  return frames;
}
