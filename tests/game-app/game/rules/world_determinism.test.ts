import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MatchConfig } from '../../../../src/game-app/game/rules/GameRules';
import { WorldState } from '../../../../src/game-app/game/WorldState';
import { getCachedV3MapProject } from '../../../../src/map/V3RuntimeBridge';
import { createTestMapProject } from '../../../helpers/world/testMapProject';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

const SIM_PROJECT = createTestMapProject({ chunksX: 2, chunksY: 2 });

const CONFIG: MatchConfig = testMatchConfig({ copsEnabled: true, maxWantedLevel: 6 });

/**
 * プレイヤー 1 人と Bot 3 体で指定フレーム数進めたワールドの状態スナップショット
 * @param seed - ワールドのシード (未指定は既定シード)
 * @param frames - 1/60 秒ステップ数
 * @returns プレイヤー・車両・ピックアップの主要状態
 */
function simulate(seed: number | undefined, frames: number) {
  const world = new WorldState(CONFIG, seed === undefined ? { project: SIM_PROJECT } : { seed, project: SIM_PROJECT });
  world.addPlayer('p1', 'Alice', false);
  for (let i = 1; i <= 3; i++) world.addPlayer(`bot${i}`, `Bot-${i}`, true);
  for (let i = 0; i < frames; i++) world.step(1 / 60);
  return {
    players: [...world.players.values()].map((p) => [p.id, p.x, p.y, p.z, p.hp, p.alive]),
    vehicles: [...world.vehicles.values()].map((v) => [v.id, v.x, v.y, v.angle]),
    pickups: world.pickups.map((pk) => [pk.id, pk.x, pk.y, pk.respawnTimer]),
  };
}

describe('ワールドの冪等性 (同じシード・同じ入力なら同じ結果)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('同じシードで作った 2 つのワールドを同じだけ進めると状態が一致する', () => {
    expect(simulate(12345, 120)).toEqual(simulate(12345, 120));
  });

  it('シード未指定のワールドは既定シードで動き、毎回同じ結果になる', () => {
    expect(simulate(undefined, 120)).toEqual(simulate(undefined, 120));
  });

  it('ゲームロジックはグローバルな Math.random を使わない', () => {
    const spy = vi.spyOn(Math, 'random');
    simulate(7, 120);
    expect(spy).not.toHaveBeenCalled();
  });

  it('マップを明示的に渡したワールドはグローバルなマップキャッシュを書き換えない', () => {
    expect(new WorldState(CONFIG).map.id).toBe('shibuya');
    const shared = getCachedV3MapProject('shibuya');
    const custom = { ...structuredClone(shared!), seed: 999 };
    const world = new WorldState(CONFIG, { project: custom });
    expect(world.map.id).toBe('shibuya');
    expect(getCachedV3MapProject('shibuya')).toBe(shared);
  });

  it('ワールドは生成時のシードを保持する (デバッグ表示用)', () => {
    expect(new WorldState(CONFIG, { seed: 98765 }).random.seed).toBe(98765);
  });
});
