import type { MatchConfig } from '../../../src/game-app/game/rules/GameRules';

/**
 * テスト用の試合設定を作る。
 * 既定は渋谷・ポイント戦（50,000 点・300 秒）・警察なし・手配度上限 4 で、テストに関係する項目だけを上書きする。
 * @param overrides 上書きする項目
 * @returns 試合設定
 */
export function testMatchConfig(overrides: Partial<MatchConfig> = {}): MatchConfig {
  return {
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
    ...overrides,
  };
}
