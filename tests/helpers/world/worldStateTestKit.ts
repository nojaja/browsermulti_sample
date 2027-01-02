import type { WorldState } from '../../../src/game-app/game/WorldState';
import type { PlayerEntity } from '../../../src/game-app/game/WorldTypes';
import { createMinimalTestWorld } from './testMapProject';

/** テストで 1 フレームとして進める秒数 */
export const TEST_DT = 1 / 60;

/** テスト用の入力（省略した項目は 0） */
export interface TestInput {
  moveX?: number;
  moveY?: number;
  aimAngle?: number;
  actions?: number;
  weaponSlot?: number;
}

let inputSeq = 0;

/**
 * 車両・歩行者を空にした平坦な公園マップのワールドを作る（テストで置いたものだけが動く状態にする）
 * @returns ワールド
 */
export function createEmptyFlatWorld(): WorldState {
  const world = createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
  world.vehicles.clear();
  world.npcManager.pedestrians.length = 0;
  return world;
}

/**
 * 平坦マップ中央の座標
 * @param world ワールド
 * @returns マップ中央のワールド座標
 */
export function mapCenter(world: WorldState): { x: number; y: number } {
  return { x: (world.map.width * world.map.tileSize) / 2, y: (world.map.height * world.map.tileSize) / 2 };
}

/**
 * 空の平坦ワールドと、マップ中央に静止させた無敵解除済みのプレイヤー（ID: p1）を用意する
 * @returns ワールドとプレイヤー
 */
export function setupPlayerWorld(): { world: WorldState; p: PlayerEntity } {
  const world = createEmptyFlatWorld();
  const p = world.addPlayer('p1', 'Alice', false);
  const c = mapCenter(world);
  p.x = c.x;
  p.y = c.y;
  p.z = world.getGroundElevationAt(p.x, p.y);
  p.vx = 0;
  p.vy = 0;
  p.vz = 0;
  p.invulnTimer = 0;
  return { world, p };
}

/**
 * プレイヤー p1 に 1 フレーム分の入力を与えてワールドを進める
 * @param world ワールド
 * @param input 入力（省略項目は 0）
 * @param dt 進める秒数（既定 1/60 秒）
 */
export function tickPlayer(world: WorldState, input: TestInput = {}, dt = TEST_DT): void {
  world.applyInput('p1', {
    seq: ++inputSeq,
    moveX: input.moveX ?? 0,
    moveY: input.moveY ?? 0,
    aimAngle: input.aimAngle ?? 0,
    actions: input.actions ?? 0,
    weaponSlot: input.weaponSlot,
  });
  world.step(dt);
}
