import { WorldState } from '../../src/game-app/game/WorldState';

/**
 * 渋谷マップ（テスト専用）の WorldState を生成する
 * @param copsEnabled 警察を有効にするか
 * @param maxWantedLevel 手配度の上限
 * @returns WorldState
 */
export function makeShibuyaWorld(copsEnabled: boolean, maxWantedLevel: number): WorldState {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled,
    maxWantedLevel,
  });
}
