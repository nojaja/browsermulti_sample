import type { MatchConfig } from '../game/rules/GameRules';
import type { MatchPlayerInfo } from './PeerSync';
import { buildMatchSeedMessage } from './SeedSync';

/** リプレイファイルの形式名 */
export const REPLAY_FORMAT = 'tct-replay';
/** リプレイファイルの形式の版（読み込みは同じ版だけ受け付ける） */
export const REPLAY_VERSION = 1;
/** 記録する状態パケットの合計の既定上限 [バイト]（超えたら以後を記録しない） */
export const DEFAULT_REPLAY_MAX_STATE_BYTES = 256 * 1024 * 1024;

/**
 * 記録フレーム
 * - e: イベントチャネルの JSON 文字列
 * - s: 状態チャネルのバイナリ
 */
export type ReplayFrame = { t: number; kind: 'e'; data: string } | { t: number; kind: 's'; data: ArrayBuffer };

/** リプレイデータ（replay_and_free_camera_spec §2.4） */
export interface ReplayData {
  format: typeof REPLAY_FORMAT;
  version: number;
  /** 記録を終えた日時（ISO 8601） */
  recordedAt: string;
  mapId: string;
  /** 最後のフレームの時刻 [ms] */
  durationMs: number;
  /** 上限で記録を打ち切ったか */
  truncated: boolean;
  frames: ReplayFrame[];
}

/**
 * リプレイ冒頭のイベント（シード → 観戦者向け match_start）の組み立て
 * 再生側を「全体を見る観戦ゲスト」として試合へ入れるため、ゲストへ送るものと同じ形にする。
 * @param seed 試合シード
 * @param config 試合設定
 * @param players 全参加者
 * @param guestCount 参加ゲスト数（観戦を除く）
 * @returns 記録するイベント（送る順）
 */
export function buildReplayHeaderEvents(
  seed: number,
  config: MatchConfig,
  players: MatchPlayerInfo[],
  guestCount: number,
): Record<string, unknown>[] {
  return [
    { ...buildMatchSeedMessage(seed) },
    { type: 'match_start', config, peerId: '', isSpectator: true, guestCount, players },
  ];
}

/**
 * リプレイ記録（ホストのメモリに、観戦ゲストが受け取るパケットを時刻付きで蓄える。§2.2）
 */
export class ReplayRecorder {
  private readonly frames: ReplayFrame[] = [];
  private timeMs = 0;
  private stateBytes = 0;
  private stopped = false;

  /**
   * @param mapId 試合のマップ ID
   * @param maxStateBytes 記録する状態パケットの合計の上限 [バイト]
   */
  constructor(
    private readonly mapId: string,
    private readonly maxStateBytes = DEFAULT_REPLAY_MAX_STATE_BYTES,
  ) {}

  /**
   * 記録時刻の設定（ホストのシミュレーション時刻。ポーズで止まった時間を含めないため）
   * @param ms 試合開始からの時刻 [ms]
   */
  setTimeMs(ms: number): void {
    this.timeMs = ms;
  }

  /**
   * イベントの記録
   * @param payload 送るオブジェクト、または送る JSON 文字列
   */
  recordEvent(payload: Record<string, unknown> | string): void {
    if (this.stopped) return;
    const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
    this.frames.push({ t: this.timeMs, kind: 'e', data });
  }

  /**
   * 状態パケットの記録（上限を超えたら以後の記録をやめる）
   * @param data 送るバイナリ（送信後に書き換えないもの）
   */
  recordState(data: ArrayBuffer): void {
    if (this.stopped) return;
    if (this.stateBytes + data.byteLength > this.maxStateBytes) {
      this.stopped = true;
      return;
    }
    this.stateBytes += data.byteLength;
    this.frames.push({ t: this.timeMs, kind: 's', data });
  }

  /**
   * 記録の取りまとめ
   * @param recordedAt 記録を終えた日時
   * @returns リプレイデータ
   */
  finish(recordedAt: Date = new Date()): ReplayData {
    return {
      format: REPLAY_FORMAT,
      version: REPLAY_VERSION,
      recordedAt: recordedAt.toISOString(),
      mapId: this.mapId,
      durationMs: this.frames.at(-1)?.t ?? 0,
      truncated: this.stopped,
      frames: this.frames.slice(),
    };
  }
}
