import type { PlayableWorldBounds } from '../../../src/domain/schema/mapSchema';
import {
  board,
  finishNpcBoarding,
  makeLane,
  makeLaneNetwork,
  makeMissionPort,
  type MissionContext,
} from './missionPortFixture';

/**
 * 乗車地点 (40, 0)、目的地 (400, 0) のタクシーを原点で乗車させる。
 * @param points 車線の点列
 * @param bounds セーフエリア境界
 * @returns テスト文脈
 */
export function startTaxi(
  points: Array<[number, number]> = [
    [40, 0],
    [400, 0],
  ],
  bounds: PlayableWorldBounds | null = null,
): MissionContext {
  const fx = makeMissionPort({ laneNetwork: makeLaneNetwork([makeLane('l', points)]), bounds });
  return board(fx, 'taxi', 0, 0);
}

/**
 * タクシーを乗車地点で停車させ、乗客を乗せて目的地を表示させる。
 * @param ctx テスト文脈
 */
export function pickUpPassenger(ctx: MissionContext): void {
  ctx.car.x = 40;
  ctx.car.y = 0;
  ctx.sys.step(0.05);
  ctx.sys.step(1);
  finishNpcBoarding(ctx);
}

/**
 * 指定 ID の歩行者を探す。
 * @param ctx テスト文脈
 * @param id NPC ID
 * @returns 歩行者
 */
export function ped(ctx: MissionContext, id: string | null | undefined) {
  return ctx.port.pedestrians.find((p) => p.id === id);
}
