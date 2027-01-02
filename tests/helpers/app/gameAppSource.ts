import { expect } from 'vitest';
import GameAppSource from '../../../src/game-app/app/GameApp.ts?raw';
import GameDestinationMarkersSource from '../../../src/game-app/app/GameDestinationMarkers.ts?raw';
import GameMenusSource from '../../../src/game-app/app/GameMenus.ts?raw';
import GameReplayControlsSource from '../../../src/game-app/app/GameReplayControls.ts?raw';
import GameSceneChunksSource from '../../../src/game-app/app/GameSceneChunks.ts?raw';
import GameSceneLightingSource from '../../../src/game-app/app/GameSceneLighting.ts?raw';
import GameSceneRuntimeSource from '../../../src/game-app/app/GameSceneRuntime.ts?raw';
import GameSessionSource from '../../../src/game-app/app/GameSession.ts?raw';
import GameViewportSource from '../../../src/game-app/app/GameViewport.ts?raw';
import GuestCombatAudioSource from '../../../src/game-app/app/GuestCombatAudio.ts?raw';

/** ゲーム本体（GameApp）を成す部品。依存される側から順に並べる */
export const GAME_APP_SOURCE_PATHS = [
  'src/game-app/app/GameSession.ts',
  'src/game-app/app/GameViewport.ts',
  'src/game-app/app/GameSceneLighting.ts',
  'src/game-app/app/GameSceneChunks.ts',
  'src/game-app/app/GameDestinationMarkers.ts',
  'src/game-app/app/GuestCombatAudio.ts',
  'src/game-app/app/GameSceneRuntime.ts',
  'src/game-app/app/GameReplayControls.ts',
  'src/game-app/app/GameMenus.ts',
  'src/game-app/app/GameApp.ts',
] as const;

/**
 * ゲーム本体のソースをつなげて返す（配線のソース検査用）。
 * どの部品が持つかは検査の対象外なので、`this.viewport.renderer` は `this.renderer` に揃える。
 * @returns 全部品のソース
 */
export function readGameAppSource(): string {
  return [
    GameSessionSource,
    GameViewportSource,
    GameSceneLightingSource,
    GameSceneChunksSource,
    GameDestinationMarkersSource,
    GuestCombatAudioSource,
    GameSceneRuntimeSource,
    GameReplayControlsSource,
    GameMenusSource,
    GameAppSource,
  ]
    .join('\n')
    .replace(/\bthis\.(?:session|viewport|lighting|runtime|chunks|markers|replay|menus)\./g, 'this.');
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
