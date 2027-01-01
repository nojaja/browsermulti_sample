import type { WorldState } from '../game/WorldState';

/** 試合中の定期配信と試合終了時に共通の戦績。 */
export interface MatchEndCombatant {
  id: string;
  score: number;
  kills: number;
  deaths: number;
  tagTimeSec: number;
  isTagTarget: boolean;
}

/** 最終戦績とプレイヤー間の撃破数。 */
export interface MatchEndPayload {
  combatants: MatchEndCombatant[];
  killsMatrix?: Record<string, Record<string, number>>;
}

/**
 * 処理名: 同期用戦闘員データ構築
 * 処理概要: ルール管理下の全戦闘員のスコア・キル・デス・タッグ状態を配列へ抽出する。
 * 実装理由: ワールド同期および試合終了ペイロードで共通の戦績フォーマットを使用するため。
 * @param world ワールド状態
 * @returns 同期用戦闘員データ配列
 */
export function buildSyncedCombatants(world: WorldState): MatchEndCombatant[] {
  return world.rules.combatants.map((c) => ({
    id: c.id,
    score: c.score,
    kills: c.kills,
    deaths: c.deaths,
    tagTimeSec: c.tagTimeSec,
    isTagTarget: c.isTagTarget,
  }));
}

/**
 * 処理名: 同期用戦闘員データ適用
 * 処理概要: 受信した戦闘員戦績データをゲスト側のルール戦闘員リストへ反映する。
 * 実装理由: ゲスト側HUDのランキングやリザルト表示をホストと一致させるため。
 * @param world ゲスト側のワールド状態
 * @param combatants 受信した戦闘員データ配列
 */
export function applySyncedCombatants(world: WorldState, combatants: MatchEndCombatant[]): void {
  const activeIds = new Set(combatants.map((item) => item.id));
  for (const existingId of Array.from(world.players.keys())) {
    if (!activeIds.has(existingId)) {
      world.removePlayer(existingId);
    }
  }
  for (const item of combatants) {
    const c = world.rules.combatants.find((x) => x.id === item.id);
    if (c) {
      c.score = item.score;
      c.kills = item.kills;
      c.deaths = item.deaths;
      c.tagTimeSec = item.tagTimeSec;
      c.isTagTarget = item.isTagTarget;
    }
  }
}

/**
 * 処理名: 試合終了ペイロード構築
 * 処理概要: 最終戦績と撃破マトリクスを含む試合終了通知ペイロードを生成する。
 * 実装理由: ゲスト側へ正確な最終リザルトを伝達して試合を終了させるため。
 * @param world ホスト側のワールド状態
 * @returns 試合終了ペイロード
 */
export function buildMatchEndPayload(world: WorldState): MatchEndPayload {
  return {
    combatants: buildSyncedCombatants(world),
    killsMatrix: world.rules.killsMatrix,
  };
}

/**
 * 処理名: 試合終了ペイロード適用
 * 処理概要: 受信した最終戦績と撃破マトリクスを反映し、ゲスト側の試合を強制終了状態にする。
 * 実装理由: ホストと同時にゲスト側もリザルト画面へ遷移させるため。
 * @param world ゲスト側のワールド状態
 * @param payload ホストから受信した試合終了ペイロード
 */
export function applyMatchEndPayload(world: WorldState, payload: MatchEndPayload): void {
  applySyncedCombatants(world, payload.combatants);
  if (payload.killsMatrix) {
    for (const [k, row] of Object.entries(payload.killsMatrix)) {
      world.rules.killsMatrix[k] = { ...row };
    }
  }
  world.rules.forceFinish();
}
