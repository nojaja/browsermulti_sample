import type { StartTimeSetting } from '../../../domain/vfx/dayCycle';
import type { MapId } from '../constants';

export type GameMode = 'frag' | 'points' | 'tag';

import { formatKillMessage, KillCause } from './KillMessageFormatter';

export { KillCause };

export interface MatchConfig {
  mode: GameMode;
  mapId: MapId;
  targetValue: number; // Frag数 or Points($). 0で無制限
  timeLimitSec: number; // 0で無制限
  copsEnabled: boolean;
  maxWantedLevel: number;
  /** 開始時間（ゲーム内の時計の始まり。省略時はなし = 昼固定。visual_update_daytime_tokyo_spec §10.1） */
  startTime?: StartTimeSetting;
}

export interface CombatantState {
  id: string;
  name: string;
  isBot: boolean;
  score: number;
  kills: number;
  deaths: number;
  tagTimeSec: number;
  isTagTarget: boolean;
}

/** 手配度 Lv.1 の撃破ポイント倍率（game_rules_and_master_data §2.4） */
const WANTED_KILL_MULTIPLIER_BASE = 1.5;
/** 手配度 1 段ごとの撃破ポイント倍率の増分 */
const WANTED_KILL_MULTIPLIER_STEP = 0.3;
/** 撃破ポイント倍率の上限（手配度 Lv.6） */
const WANTED_KILL_MULTIPLIER_MAX = 3.0;

/**
 * 被害者の手配度に応じた撃破ポイント倍率を返す（Lv.0 は等倍、Lv.1〜Lv.6 は 1.5〜3.0 倍）。
 * @param wantedLevel 被害者の撃破時点の手配度
 * @returns 倍率
 */
export function wantedKillMultiplier(wantedLevel: number): number {
  if (!(wantedLevel >= 1)) return 1;
  const lv = Math.floor(wantedLevel);
  return Math.min(WANTED_KILL_MULTIPLIER_MAX, WANTED_KILL_MULTIPLIER_BASE + (lv - 1) * WANTED_KILL_MULTIPLIER_STEP);
}

/**
 * 自滅（自分の攻撃・水没・自殺）による死亡か判定する。警察・NPC による死亡は自滅に含めない。
 * @param killerId 攻撃者 ID（環境死等は null）
 * @param victimId 被害者 ID
 * @param detail キル詳細キー
 * @returns 自滅なら true
 */
export function isSelfInflictedDeath(killerId: string | null, victimId: string, detail?: string): boolean {
  return killerId === victimId || detail === 'water' || detail === 'suicide';
}

/**
 * 所持ポイントの半分（切り捨て。0 以下は 0）を返す。
 * @param score 所持ポイント
 * @returns 半分のポイント
 */
function halfOfScore(score: number): number {
  return score > 0 ? Math.floor(score / 2) : 0;
}

export interface KillFeedEntry {
  timeSec: number;
  message: string;
}

/**
 * マルチプレイ（1〜6人）の勝敗判定・スコア集計ルールエンジン
 */
export class MatchRulesEngine {
  readonly config: MatchConfig;
  readonly combatants: CombatantState[];
  readonly killFeed: KillFeedEntry[] = [];
  readonly killsMatrix: Record<string, Record<string, number>> = {};
  elapsedSec = 0;
  private finished = false;
  private winner: CombatantState | null = null;

  /**
   * 試合ルール管理の初期化。
   * 試合設定と参加戦闘員を登録し、キル集計マトリクスとタグモード初期ターゲットを設定する。
   * 試合進行に必要な勝敗・スコア状態を初期化するため。
   * @param config 試合設定
   * @param combatants 参加戦闘員リスト
   */
  constructor(config: MatchConfig, combatants: CombatantState[]) {
    this.config = config;
    this.combatants = combatants;
    for (const c of combatants) {
      this.killsMatrix[c.id] = {};
    }

    if (this.config.mode === 'tag' && this.combatants.length >= 2) {
      this.combatants.forEach((c) => {
        c.isTagTarget = false;
      });
      this.combatants[0].isTagTarget = true;
    }
  }

  /**
   * 試合経過時間更新。
   * 経過時間を加算し、タグモード時のターゲット保持時間集計および制限時間による試合終了判定を行う。
   * フレームごとの試合進行とタイムアップ終了を管理するため。
   * @param dtSec 経過時間（秒）
   */
  tick(dtSec: number): void {
    if (this.finished) return;
    this.elapsedSec += dtSec;

    if (this.config.mode === 'tag') {
      const target = this.combatants.find((c) => c.isTagTarget);
      if (target) {
        target.tagTimeSec += dtSec;
      }
    }

    if (this.config.timeLimitSec > 0 && this.elapsedSec >= this.config.timeLimitSec) {
      this.finishMatch();
    }
  }

  /**
   * アクションポイント加算。
   * 指定プレイヤーのスコアを加算し、目標スコア到達による勝利判定を実行する。
   * 犯罪行動や撃破以外のスコア獲得イベントを勝敗判定へ反映するため。
   * @param playerId 対象プレイヤーID
   * @param points 加算するポイント
   */
  addActionPoints(playerId: string, points: number): void {
    if (this.finished || points <= 0) return;
    const p = this.combatants.find((c) => c.id === playerId);
    if (!p) return;
    p.score += points;
    this.checkTargetWin(p);
  }

  /**
   * キル記録処理。
   * 被害者のデス数を加算し、自爆・警察キルか戦闘員キルかに応じてスコアとキルフィードを更新する。
   * 戦闘員間キルでは被害者は現在スコアの半分（切り捨て、0以下は0）を失い、攻撃者は半分 × 被害者の手配度倍率（切り捨て）を得る。
   * 自滅（自分の攻撃・水没・自殺）では誰にも入らず、被害者の所持ポイントが半分になる。
   * 全キルイベントの集計と勝敗判定を一元管理するため。
   * @param killerId 攻撃者ID（環境死等の場合は null）
   * @param victimId 被害者ID
   * @param cause キル要因
   * @param detail キル詳細キー
   * @param victimWantedLevel 被害者の撃破時点の手配度（省略時 0）
   * @returns 攻撃者が得た報酬スコア（なしの場合は 0）
   */
  recordKill(
    killerId: string | null,
    victimId: string,
    cause: KillCause,
    detail?: string,
    victimWantedLevel = 0,
  ): number {
    if (this.finished) return 0;
    const victim = this.combatants.find((c) => c.id === victimId);
    if (!victim) return 0;
    victim.deaths += 1;

    if (!killerId || killerId === victimId || cause === KillCause.SUICIDE_OR_COP) {
      this.handleSelfOrCopKill(killerId, victim, cause, detail);
      return 0;
    }

    const killer = this.combatants.find((c) => c.id === killerId);
    if (!killer) return 0;
    return this.handleCombatantKill(killer, victim, cause, detail, victimWantedLevel);
  }

  /**
   * 自爆・環境死・警察キル処理。
   * 被害者のキル数減算、自滅時の所持ポイント半減、キルフィード記録、必要に応じたタグターゲット移譲を行う。
   * キル記録処理の分岐を分離して認知的複雑度を抑制するため切り出している。
   * @param killerId 攻撃者のID（環境死等の場合は null）
   * @param victim 被害者の戦闘員状態
   * @param cause キル要因
   * @param detail キル詳細キー
   */
  private handleSelfOrCopKill(
    killerId: string | null,
    victim: CombatantState,
    cause: KillCause,
    detail?: string,
  ): void {
    victim.kills -= 1;
    if (isSelfInflictedDeath(killerId, victim.id, detail)) victim.score -= halfOfScore(victim.score);
    const combatantName = killerId ? (this.combatants.find((c) => c.id === killerId)?.name ?? null) : null;
    const isCopKill =
      cause === KillCause.SUICIDE_OR_COP && killerId !== victim.id && detail !== 'water' && detail !== 'suicide';
    const attackerName = combatantName ?? (isCopKill ? '警察' : null);

    this.pushFeed(
      formatKillMessage({
        attackerName,
        victimName: victim.name,
        cause,
        detail,
      }),
    );

    if (this.config.mode === 'tag' && victim.isTagTarget && this.combatants.length >= 2) {
      victim.isTagTarget = false;
      const next = this.combatants.find((c) => c.id !== victim.id) ?? this.combatants[0];
      next.isTagTarget = true;
    }
  }

  /**
   * 戦闘員間キル処理。
   * キル数・キルマトリクス更新、被害者スコアの半分を没収し手配度倍率を掛けて攻撃者へ加算、フィード通知、タグターゲット移譲、勝利判定を行う。
   * 通常キル時の集計処理を集約し、recordKill の見通しを良くするため切り出している。
   * @param killer 撃破した戦闘員状態
   * @param victim 撃破された戦闘員状態
   * @param cause キル要因
   * @param detail キル詳細キー
   * @param victimWantedLevel 被害者の撃破時点の手配度
   * @returns 攻撃者が得た報酬スコア
   */
  private handleCombatantKill(
    killer: CombatantState,
    victim: CombatantState,
    cause: KillCause,
    detail: string | undefined,
    victimWantedLevel: number,
  ): number {
    killer.kills += 1;
    if (!this.killsMatrix[killer.id]) this.killsMatrix[killer.id] = {};
    this.killsMatrix[killer.id][victim.id] = (this.killsMatrix[killer.id][victim.id] ?? 0) + 1;
    const stolenPoints = halfOfScore(victim.score);
    const rewardPoints = Math.floor(stolenPoints * wantedKillMultiplier(victimWantedLevel));
    victim.score -= stolenPoints;
    killer.score += rewardPoints;

    this.pushFeed(
      formatKillMessage({
        attackerName: killer.name,
        victimName: victim.name,
        cause,
        detail,
      }),
    );

    if (this.config.mode === 'tag' && victim.isTagTarget) {
      victim.isTagTarget = false;
      killer.isTagTarget = true;
      this.pushFeed(`${killer.name} が新たなターゲット！`);
    }

    this.checkTargetWin(killer);
    return rewardPoints;
  }

  /**
   * 目標達成勝利判定。
   * 候補者のキル数またはスコアが目標値に達した場合に試合を終了し勝者を確定する。
   * フラグ戦およびポイント戦の即時決着条件を判定するため。
   * @param candidate 判定対象の戦闘員状態
   */
  private checkTargetWin(candidate: CombatantState): void {
    if (this.config.targetValue <= 0) return;
    const reachedTarget =
      (this.config.mode === 'frag' && candidate.kills >= this.config.targetValue) ||
      (this.config.mode === 'points' && candidate.score >= this.config.targetValue);
    if (reachedTarget) {
      this.finished = true;
      this.winner = candidate;
    }
  }

  /**
   * 試合強制終了。
   * 試合が未終了の場合に終了処理を即時実行する。
   * 外部からの試合打ち切りやデバッグ終了に対応するため。
   */
  forceFinish(): void {
    if (!this.finished) {
      this.finishMatch();
    }
  }

  /**
   * 試合終了確定処理。
   * 試合終了フラグを立て、現在の順位リストの先頭を勝者として記録する。
   * タイムアップや強制終了時の勝者決定ロジックを共通化するため。
   */
  private finishMatch(): void {
    this.finished = true;
    const sorted = this.getRankedCombatants();
    this.winner = sorted[0] ?? null;
  }

  /**
   * 順位付き戦闘員一覧取得。
   * 現在の試合モードに応じたソート基準で戦闘員を降順ソートして返す。
   * スコアボード表示および試合終了時の勝者決定に利用するため。
   * @returns 順位順に並んだ戦闘員配列
   */
  getRankedCombatants(): CombatantState[] {
    return [...this.combatants].sort((a, b) => {
      if (this.config.mode === 'frag') {
        return b.kills - a.kills || b.score - a.score;
      }
      if (this.config.mode === 'tag') {
        return b.tagTimeSec - a.tagTimeSec || b.score - a.score;
      }
      return b.score - a.score || b.kills - a.kills;
    });
  }

  /**
   * 試合終了判定取得。
   * 試合が終了状態にあるかどうかを返す。
   * UIやゲームループが試合終了後の状態遷移を判定するため。
   * @returns 終了している場合は true
   */
  isFinished(): boolean {
    return this.finished;
  }

  /**
   * 勝者取得。
   * 確定した試合の勝者を返し、未確定の場合は null を返す。
   * リザルト画面での勝者表示に利用するため。
   * @returns 勝者の戦闘員状態（未確定時は null）
   */
  getWinner(): CombatantState | null {
    return this.winner;
  }

  /**
   * 残り時間取得。
   * 制限時間設定から経過時間を差し引いた残り秒数を返す。
   * HUDのタイマー表示用データを提供するため。
   * @returns 残り秒数（時間無制限の場合は null）
   */
  getRemainingSec(): number | null {
    if (this.config.timeLimitSec <= 0) return null;
    return Math.max(0, this.config.timeLimitSec - this.elapsedSec);
  }

  /**
   * キルフィード追加。
   * 最新のキルメッセージをフィード先頭に追加し、最大5件を超えた古い履歴を削除する。
   * HUDに表示する直近のキルログ件数を一定に保つため。
   * @param message 追加するキルメッセージ
   */
  private pushFeed(message: string): void {
    this.killFeed.unshift({ timeSec: this.elapsedSec, message });
    if (this.killFeed.length > 5) {
      this.killFeed.pop();
    }
  }
}
