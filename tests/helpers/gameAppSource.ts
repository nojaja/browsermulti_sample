import { expect } from 'vitest';
import GameAppSource from '../../src/game-app/app/GameApp.ts?raw';
import GameMenusSource from '../../src/game-app/app/GameMenus.ts?raw';
import GameReplayControlsSource from '../../src/game-app/app/GameReplayControls.ts?raw';
import GameSceneLightingSource from '../../src/game-app/app/GameSceneLighting.ts?raw';
import GameSceneRuntimeSource from '../../src/game-app/app/GameSceneRuntime.ts?raw';
import GameViewportSource from '../../src/game-app/app/GameViewport.ts?raw';

/** ゲーム本体（GameApp）を成す継承の層。下の層から順に並べる */
export const GAME_APP_SOURCE_PATHS = [
  'src/game-app/app/GameViewport.ts',
  'src/game-app/app/GameSceneLighting.ts',
  'src/game-app/app/GameSceneRuntime.ts',
  'src/game-app/app/GameReplayControls.ts',
  'src/game-app/app/GameMenus.ts',
  'src/game-app/app/GameApp.ts',
] as const;

/**
 * ゲーム本体のソースをつなげて返す（配線のソース検査用）
 * @returns 全層のソース
 */
export function readGameAppSource(): string {
  return [
    GameViewportSource,
    GameSceneLightingSource,
    GameSceneRuntimeSource,
    GameReplayControlsSource,
    GameMenusSource,
    GameAppSource,
  ].join('\n');
}

/**
 * 配線の条件を検査し、失敗時は照合条件のみを表示する。
 * @param source 対象のソース
 * @param pattern 検査する文字列または正規表現
 * @param present 一致を期待するか
 */
export function checkWiring(source: string, pattern: string | RegExp, present = true): void {
  const found = typeof pattern === 'string' ? source.includes(pattern) : pattern.test(source);
  expect(found, String(pattern)).toBe(present);
}
