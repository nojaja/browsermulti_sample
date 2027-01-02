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

/** 配線検査に使うゲーム本体の各部品。 */
export const gameSources = [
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
] as const;

/**
 * ゲーム本体のソースをつなげて返す（配線のソース検査用）。
 * どの部品が持つかは検査の対象外なので、`this.viewport.renderer` は `this.renderer` に揃える。
 * @returns 全部品のソース
 */
export function readGameAppSource(): string {
  return gameSources
    .join('\n')
    .replace(/\bthis\.(?:session|viewport|lighting|runtime|chunks|markers|replay|menus)\./g, 'this.');
}
