import { vi } from 'vitest';
import type { PathPoint } from '../../../src/game-app/game/systems/bot/BotPathfinder';
import type { PickupEntity, PlayerEntity, VehicleActor } from '../../../src/game-app/game/WorldTypes';
import type { PlayerInputState } from '../../../src/game-app/input/InputManager';
import { type BotHarness, type BotHarnessOptions, createBotHarness } from './botAiHarness';

/** BotAiController の非公開状態・処理へテストからアクセスするための型。 */
export interface BotAiInternals {
  pathfinder: { findPath: ReturnType<typeof vi.fn> };
  pathCache: Map<string, Record<string, unknown>>;
  botAvoidSide: Map<string, 1 | -1>;
  botVehicleExitCooldown: Map<string, number>;
  botVehicleStuck: Map<string, { x: number; y: number; timer: number }>;
  botStuckState: Map<string, { x: number; y: number; timer: number; escapeTimer: number; escapeAngle: number }>;
  repathsThisTick: number;
  collectAliveOpponents(bot: PlayerEntity): Array<{ player: PlayerEntity; dist: number }>;
  findNearestWeaponPickup(x: number, y: number): PickupEntity | null;
  updateVehicleStuckCheck(bot: PlayerEntity, dt: number): boolean;
  findBlockingVehicleAhead(bot: PlayerEntity, moveAngle: number): VehicleActor | null;
  updateStuckRecovery(bot: PlayerEntity, dt: number, wantsMove: boolean, desiredAngle: number): number | null;
  steerAroundBuilding(bot: PlayerEntity, rawAngle: number): number;
  buildFootMoveInput(
    bot: PlayerEntity,
    rawMoveAngle: number,
    aimAngle: number,
    actions: number,
    canMove?: boolean,
    skipSteer?: boolean,
  ): PlayerInputState;
  resolveBlockingVehicleAction(bot: PlayerEntity, dist: number, moveAngle: number): number;
  buildArmedMoveInput(
    bot: PlayerEntity,
    dist: number,
    moveDx: number,
    moveDy: number,
    moveDist: number,
    targetAngle: number,
    shouldFire: boolean,
    dt?: number,
  ): PlayerInputState;
  selectBotTarget(bot: PlayerEntity, others: Array<{ player: PlayerEntity; dist: number }>, dt: number): PlayerEntity;
  isPathCacheValid(
    cache: Record<string, unknown> | undefined,
    goalId: string,
    goalX: number,
    goalY: number,
    dist: number,
    inVehicle: boolean,
  ): boolean;
  resolvePathWaypoint(
    bot: PlayerEntity,
    goalId: string,
    goalX: number,
    goalY: number,
    dist: number,
    dt: number,
    excludeVehicleId?: string | null,
  ): PathPoint;
}

/** テストで共有するコントローラとフェイクの組。 */
export type Harness = BotHarness<BotAiInternals>;

/**
 * 単体仕様用の非公開メンバー型でハーネスを生成する。
 * @param options 乱数値・操作プリセット・パス探索結果
 * @returns テスト用ハーネス
 */
export function createHarness(options: BotHarnessOptions = {}): Harness {
  return createBotHarness<BotAiInternals>(options);
}
