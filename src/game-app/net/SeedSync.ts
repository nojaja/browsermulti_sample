import { parseSeed } from '../game/GameRandom';

/** シード配信メッセージの種別 */
export const MATCH_SEED_MESSAGE_TYPE = 'match_seed';

/** シード配信メッセージ（ホスト → ゲスト、match_start の直前に送る） */
export interface MatchSeedMessage {
  type: typeof MATCH_SEED_MESSAGE_TYPE;
  seed: number;
}

/**
 * シード配信メッセージの組み立て
 * ゲストのワールドをホストと同じシードで生成し、乱数で決まる要素（スポーン候補・Bot の判断など）を揃えるため。
 * @param seed ホストの試合シード
 * @returns イベントチャネルで送るメッセージ
 */
export function buildMatchSeedMessage(seed: number): MatchSeedMessage {
  return { type: MATCH_SEED_MESSAGE_TYPE, seed };
}

/**
 * シード配信メッセージの解析
 * @param msg 受信したメッセージ
 * @returns 有効なシード（32bit 符号なし整数）。種別違い・不正値は null
 */
export function parseMatchSeedMessage(msg: unknown): number | null {
  if (!msg || typeof msg !== 'object') return null;
  const { type, seed } = msg as { type?: unknown; seed?: unknown };
  if (type !== MATCH_SEED_MESSAGE_TYPE || typeof seed !== 'number' || !Number.isInteger(seed)) return null;
  return parseSeed(String(seed));
}
