import type { BotAiController } from '../../../src/game-app/game/systems/bot/BotAiController';
import type { BotVehicleDecisions } from '../../../src/game-app/game/systems/bot/BotVehicleDecisions';
import type { BotVehicleDriving } from '../../../src/game-app/game/systems/bot/BotVehicleDriving';
import { createPartsView, findPartOwner } from '../app/partsView';

const PART_NAMES = ['sense', 'path', 'driving', 'foot', 'decisions'] as const;

/** 部品の公開メソッドのうち、テストが直接呼ぶもの */
type BotPublicParts = Pick<BotVehicleDriving, 'driveBotTowards'> &
  Pick<BotVehicleDecisions, 'findNearestAvailableVehicle'>;

/**
 * Bot の各部品のメンバーをまとめて扱う窓口を返す。
 * @param ctrl 対象の Bot コントローラ
 * @returns 各部品のメンバーを持つ窓口
 */
export function botParts<T = BotPublicParts>(ctrl: BotAiController): T {
  return createPartsView<T>(ctrl, PART_NAMES);
}

/**
 * 指定したメソッドを所有する Bot の部品を返す。
 * @param ctrl 対象の Bot コントローラ
 * @param key メソッド名
 * @returns 所有する部品
 */
export function botPartOwner<T>(ctrl: BotAiController, key: keyof T & string): T {
  return findPartOwner<T>(ctrl, PART_NAMES, key);
}
