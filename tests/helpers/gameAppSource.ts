import { readFileSync } from 'node:fs';

/** ゲーム本体（GameApp）を成す継承の層。下の層から順に並べる */
export const GAME_APP_SOURCE_PATHS = [
  'src/game-app/app/GameViewport.ts',
  'src/game-app/app/GameSceneRuntime.ts',
  'src/game-app/app/GameReplayControls.ts',
  'src/game-app/app/GameApp.ts',
] as const;

/**
 * ゲーム本体のソースをつなげて返す（配線のソース検査用）
 * @returns 全層のソース
 */
export function readGameAppSource(): string {
  return GAME_APP_SOURCE_PATHS.map((path) => readFileSync(path, 'utf8')).join('\n');
}
