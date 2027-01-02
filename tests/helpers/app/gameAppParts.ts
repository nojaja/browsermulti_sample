import type { GameApp } from '../../../src/game-app/app/GameApp';
import { createPartsView } from './partsView';

const PART_NAMES = ['session', 'viewport', 'lighting', 'runtime', 'chunks', 'markers', 'replay', 'menus'] as const;

/**
 * ゲーム本体の各部品のメンバーをまとめて扱う窓口を返す。
 * @param app 対象のゲーム本体
 * @returns 各部品のメンバーを持つ窓口
 */
export function gameAppParts<T>(app: GameApp): T {
  return createPartsView<T>(app, PART_NAMES);
}
