import { DEFAULT_WORLD_SEED, GameRandom } from '../../../src/game-app/game/GameRandom';

/**
 * 何度実行しても同じ列になる乱数の関数を作る（テストへ `Math.random` を渡さない）
 * @param seed シード
 * @returns [0, 1) を返す関数
 */
export function seededRandom(seed = DEFAULT_WORLD_SEED): () => number {
  const rng = new GameRandom(seed);
  return () => rng.next();
}
