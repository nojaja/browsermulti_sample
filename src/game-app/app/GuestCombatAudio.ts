import { WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import type { GameSceneLighting } from './GameSceneLighting';
import type { GameSession } from './GameSession';
import type { GameViewport } from './GameViewport';
/**
 * ゲスト側で、ホストから届いた戦闘の効果音を鳴らす（ホスト側はティックごとに鳴らしている）
 * @param session ゲストの音響と参加情報
 * @param viewport カメラ
 * @param lighting 衝撃演出
 * @param world ワールド状態
 * @param local フォーカス対象プレイヤー
 */
export function playGuestCombatAudio(
  session: Pick<GameSession, 'audioDirector' | 'localPlayerId' | 'isGuest'>,
  viewport: Pick<GameViewport, 'cameraCtrl'>,
  lighting: Pick<GameSceneLighting, 'triggerPostFxShock'>,
  world: WorldState,
  local: PlayerEntity | undefined,
): void {
  if (!session.isGuest || !local) return;
  session.audioDirector.processHostCombatAudio(
    world,
    session.localPlayerId,
    local.x,
    local.y,
    viewport.cameraCtrl,
    (x, y, z, cls, lx, ly) => lighting.triggerPostFxShock(x, y, z, cls, lx, ly),
  );
}
