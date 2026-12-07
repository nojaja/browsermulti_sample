/**
 * 店の入口（日除けの下の扉）から歩行者 NPC を出す（Phase 7 フィードバック）
 *
 * 扉から人が出てくるのは自然なので、見えている所でも出してよい。プレイヤーの近すぎず遠すぎない入口から選び、
 * 同じ入口から続けて出さない。選ぶ処理は割り当て無し（2 回走査して k 番目を選ぶ）。
 */

import type { EntrancePlacement } from '../../../domain/placement/streetDressing';

/** 入口を選ぶ、プレイヤーからの距離の範囲 [m] */
export const ENTRANCE_SPAWN_MIN_DIST = 8;
export const ENTRANCE_SPAWN_MAX_DIST = 45;
/** 歩行者を 1 人出すとき、入口から出す割合 */
export const ENTRANCE_SPAWN_CHANCE = 0.4;
/** 同じ入口から続けて出さない時間 [s] */
export const ENTRANCE_SPAWN_COOLDOWN = 8;

/** 入口から歩行者を出す点を選ぶ */
export class EntranceSpawner {
  private readonly lastSpawn: Float64Array;

  /**
   * @param entrances 入口（WorldState.streetEntrances）
   */
  constructor(private readonly entrances: readonly EntrancePlacement[]) {
    this.lastSpawn = new Float64Array(entrances.length).fill(-Infinity);
  }

  /**
   * 入口があるか
   * @returns あれば true
   */
  get hasEntrances(): boolean {
    return this.entrances.length > 0;
  }

  /**
   * 入口が選べるか
   * @param i 入口の番号
   * @param x 基準 X
   * @param y 基準 Y
   * @param now 今の時刻 [s]
   * @returns 選べれば true
   */
  private eligible(i: number, x: number, y: number, now: number): boolean {
    const e = this.entrances[i];
    const d = Math.hypot(e.spawnX - x, e.spawnY - y);
    return (
      d >= ENTRANCE_SPAWN_MIN_DIST && d <= ENTRANCE_SPAWN_MAX_DIST && now - this.lastSpawn[i] >= ENTRANCE_SPAWN_COOLDOWN
    );
  }

  /**
   * 歩行者を出す入口を選び、使った時刻を記録する
   * @param x 基準（プレイヤー）X
   * @param y 基準 Y
   * @param now 今の時刻 [s]
   * @param r1 0..1 の乱数（入口から出すか）
   * @param r2 0..1 の乱数（どの入口か）
   * @param isBlocked 出す点が塞がれているか
   * @returns 入口（出さなければ null）
   */
  pick(
    x: number,
    y: number,
    now: number,
    r1: number,
    r2: number,
    isBlocked: (x: number, y: number) => boolean,
  ): EntrancePlacement | null {
    if (this.entrances.length === 0 || r1 >= ENTRANCE_SPAWN_CHANCE) return null;
    let n = 0;
    for (let i = 0; i < this.entrances.length; i++) if (this.eligible(i, x, y, now)) n++;
    if (n === 0) return null;
    let k = Math.min(n - 1, Math.floor(r2 * n));
    for (let i = 0; i < this.entrances.length; i++) {
      if (!this.eligible(i, x, y, now) || k-- > 0) continue;
      const e = this.entrances[i];
      if (isBlocked(e.spawnX, e.spawnY)) return null;
      this.lastSpawn[i] = now;
      return e;
    }
    return null;
  }
}
