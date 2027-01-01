import type { WorldState } from '../game/WorldState';
import type {
  BloodSparkEvent,
  ExplosionEvent,
  MeleeHitEvent,
  ShotAudioEvent,
  SparkEvent,
  WaterJetEvent,
} from '../game/WorldTypes';

/** フレーム内で発生した演出と効果音。空のイベント配列は送信しない。 */
export interface VfxEventsPayload {
  explosions?: ExplosionEvent[];
  molotovImpacts?: Array<{ x: number; y: number }>;
  shots?: ShotAudioEvent[];
  bloodSparks?: BloodSparkEvent[];
  sparks?: SparkEvent[];
  meleeHits?: MeleeHitEvent[];
  waterJets?: WaterJetEvent[];
}

/**
 * 配列が非空の場合のみ複製して返す
 * VFXイベントペイロードで空配列の送信を省略し通信量を削減するために実装。
 * @param items 対象イベント配列
 * @returns 非空であればシャローコピー配列、空なら undefined
 */
function cloneNonEmpty<T extends object>(items: readonly T[]): T[] | undefined {
  return items.length > 0 ? items.map((item) => ({ ...item })) : undefined;
}

/**
 * 処理名: 単発VFX/SFXイベントペイロード構築
 * 処理概要: ホストのフレーム内で発生した爆発・火炎瓶着弾・銃撃・出血・火花・近接ヒット・放水イベントを抽出する。
 * 実装理由: バイナリスナップショットに載らない一過性のエフェクトと効果音をゲストへ確実に同期するため。
 * @param world ホスト側のワールド状態
 * @returns 送信すべきイベントが存在すればペイロード、すべて空なら null
 */
export function buildVfxEventsPayload(world: WorldState): VfxEventsPayload | null {
  const payload: VfxEventsPayload = {};
  const explosions = cloneNonEmpty(world.recentExplosions);
  const molotovImpacts = cloneNonEmpty(world.recentMolotovImpacts);
  const shots = cloneNonEmpty(world.recentShots);
  const bloodSparks = cloneNonEmpty(world.recentBloodSparks);
  const sparks = cloneNonEmpty(world.recentSparks);
  const meleeHits = cloneNonEmpty(world.recentMeleeHits);
  const waterJets = cloneNonEmpty(world.recentWaterJets);

  if (explosions) payload.explosions = explosions;
  if (molotovImpacts) payload.molotovImpacts = molotovImpacts;
  if (shots) payload.shots = shots;
  if (bloodSparks) payload.bloodSparks = bloodSparks;
  if (sparks) payload.sparks = sparks;
  if (meleeHits) payload.meleeHits = meleeHits;
  if (waterJets) payload.waterJets = waterJets;

  return Object.keys(payload).length > 0 ? payload : null;
}

/**
 * 配列が存在する場合のみ対象配列へ追記する
 * applyVfxEventsPayloadの認知的複雑度を低く保つために実装。
 * @param target 追記先配列
 * @param incoming 受信イベント配列
 */
function appendEvents<T extends object>(target: T[], incoming: readonly T[] | undefined): void {
  if (!Array.isArray(incoming)) return;
  for (const item of incoming) {
    target.push({ ...item });
  }
}

/**
 * 処理名: 単発VFX/SFXイベントペイロード適用
 * 処理概要: ホストから受信した爆発・火炎瓶着弾・銃撃・出血・火花・近接ヒット・放水イベントをゲスト側ワールドへ積む。
 * 実装理由: ゲストのレンダラーとオーディオ再生処理がホストと同じエフェクトを描画・再生できるようにするため。
 * @param world ゲスト側のワールド状態
 * @param payload 受信したVFXイベントペイロード
 */
export function applyVfxEventsPayload(world: WorldState, payload: VfxEventsPayload): void {
  appendEvents(world.recentExplosions, payload.explosions);
  appendEvents(world.recentMolotovImpacts, payload.molotovImpacts);
  appendEvents(world.recentShots, payload.shots);
  appendEvents(world.recentBloodSparks, payload.bloodSparks);
  appendEvents(world.recentSparks, payload.sparks);
  appendEvents(world.recentMeleeHits, payload.meleeHits);
  appendEvents(world.recentWaterJets, payload.waterJets);
}
