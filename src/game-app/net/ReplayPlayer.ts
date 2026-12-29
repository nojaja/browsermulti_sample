import type { MatchPlayerInfo } from './PeerSync';
import type { ReplayData, ReplayFrame } from './ReplayRecorder';
import type { PeerMessageChannel } from './RoomSignaling';

/** Ctrl+← / Ctrl+→ でのリプレイシーク幅 [ms] */
export const REPLAY_SEEK_STEP_MS = 5000;

/**
 * シーク先時刻における整合済みリプレイ状態（replay_and_free_camera_spec §3.3）
 * 一過性の演出イベントを除き、その時刻の状態を再現するために必要な最新スナップショットと参加者集合だけを抽出する。
 */
export interface ReplaySeekState {
  /** シーク後の再生時刻 [ms] */
  timeMs: number;
  /** シーク先時刻に存在する参加者一覧（match_start 基準 + player_joined / PLAYER_LEFT 適用済み） */
  players: MatchPlayerInfo[];
  /** シーク先時刻までに最後に受信した world_sync イベント JSON（無ければ null） */
  worldSyncJson: string | null;
  /** シーク先時刻までに最後に受信したスナップショットバイナリ（無ければ null） */
  snapshotData: ArrayBuffer | null;
  /** シーク先時刻までに最後に受信したレーダー座標バイナリ（無ければ null） */
  radarData: ArrayBuffer | null;
  /** シーク先時刻までに到達した match_end イベント JSON（無ければ null） */
  matchEndJson: string | null;
}

/**
 * 何もしない（リプレイ再生では相手がいないので送信を捨て、すでに open なので open イベントも来ない）
 */
function ignore(): void {
  // 何もしない
}

/**
 * リプレイ用の擬似チャネル（常に open。送信は捨てる）
 * @returns 擬似チャネル
 */
function createReplayChannel<T>(): PeerMessageChannel<T> {
  return {
    readyState: 'open',
    binaryType: 'arraybuffer',
    onmessage: null,
    onopen: null,
    onclose: null,
    send: ignore,
    addEventListener: ignore,
  };
}

/**
 * イベントフレームの JSON をオブジェクトとして解析する
 *
 * 呼び出し側は type などのフィールドを読むだけなので、オブジェクト以外の JSON（null・数値・文字列）は
 * Object() で空オブジェクトまたはラッパーにし、解析できない JSON は空オブジェクトとして扱う。
 * @param data JSON 文字列
 * @returns パース済みオブジェクト（不正・非オブジェクト時はフィールドを持たないオブジェクト）
 */
function parseEventObject(data: string): Record<string, unknown> {
  try {
    return Object(JSON.parse(data)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * イベントフレームが match_start か
 * @param data JSON 文字列
 * @returns match_start なら true
 */
function isMatchStart(data: string): boolean {
  return parseEventObject(data).type === 'match_start';
}

/**
 * match_start の参加者配列で一覧を置き換える
 * @param players 変更対象の参加者配列
 * @param incoming match_start の players フィールド
 */
function replaceSeekPlayers(players: MatchPlayerInfo[], incoming: unknown): void {
  if (!Array.isArray(incoming)) return;
  players.length = 0;
  for (const p of incoming as MatchPlayerInfo[]) {
    players.push({ ...p });
  }
}

/**
 * 参加者配列へプレイヤーを重複なく追加または削除する
 * @param players 変更対象の参加者配列
 * @param msg パース済みイベントメッセージ
 */
function patchSeekPlayers(players: MatchPlayerInfo[], msg: Record<string, unknown>): void {
  if (msg.type === 'match_start') {
    replaceSeekPlayers(players, msg.players);
    return;
  }
  if (msg.type === 'player_joined' && msg.player && typeof msg.player === 'object') {
    const p = msg.player as MatchPlayerInfo;
    if (!players.some((existing) => existing.id === p.id)) players.push({ ...p });
    return;
  }
  if (msg.type === 'PLAYER_LEFT') {
    const idx = players.findIndex((existing) => existing.id === msg.peerId);
    if (idx !== -1) players.splice(idx, 1);
  }
}

/** 参加者一覧を変えるイベントの種類 */
const PLAYER_EVENT_TYPES: ReadonlySet<unknown> = new Set(['match_start', 'player_joined', 'PLAYER_LEFT']);

/**
 * シークで使う項目だけをイベントから取り出す（world_sync などの大きな中身はメモリに残さない）
 * @param data JSON 文字列
 * @returns 参加者を変えるイベントは全項目、それ以外は種類だけ
 */
function parseSeekEvent(data: string): Record<string, unknown> {
  const msg = parseEventObject(data);
  return PLAYER_EVENT_TYPES.has(msg.type) ? msg : { type: msg.type };
}

/**
 * 1 フレームをシーク復元状態へ反映する
 * @param state 更新対象のシーク復元状態
 * @param frame 反映するリプレイフレーム
 * @param events 読み解いたイベントの控え（足りなければ足す）
 */
function applySeekFrame(
  state: ReplaySeekState,
  frame: ReplayFrame,
  events: Map<ReplayFrame, Record<string, unknown>>,
): void {
  if (frame.kind === 's') {
    if (frame.data.byteLength % 12 === 6) {
      state.snapshotData = frame.data;
    } else {
      state.radarData = frame.data;
    }
    return;
  }
  let msg = events.get(frame);
  if (!msg) {
    msg = parseSeekEvent(frame.data);
    events.set(frame, msg);
  }
  patchSeekPlayers(state.players, msg);
  if (msg.type === 'world_sync') state.worldSyncJson = frame.data;
  if (msg.type === 'match_end') state.matchEndJson = frame.data;
}

/**
 * リプレイ再生（記録フレームを時刻順に擬似チャネルへ流す。replay_and_free_camera_spec §3.2）
 *
 * 擬似チャネルを観戦ゲストの受信処理へ渡せば、WebRTC 無しでゲストと同じ処理で試合を再現できる。
 */
export class ReplayPlayer {
  /** イベント（JSON）の擬似チャネル */
  readonly eventChannel: PeerMessageChannel<string> = createReplayChannel<string>();
  /** 状態（バイナリ）の擬似チャネル */
  readonly stateChannel: PeerMessageChannel<ArrayBuffer> = createReplayChannel<ArrayBuffer>();
  private cursor = 0;
  private clockMs = 0;
  private headerEndIndex = 0;
  /** シークで読み解いたイベント（シークのたびに先頭から JSON を読み直さないための控え） */
  private readonly seekEvents = new Map<ReplayFrame, Record<string, unknown>>();

  /**
   * @param data 再生するリプレイ
   */
  constructor(private readonly data: ReplayData) {}

  /**
   * 再生時刻 [ms]
   * @returns 試合開始からの時刻
   */
  get timeMs(): number {
    return this.clockMs;
  }

  /**
   * リプレイの総再生時間 [ms]
   * @returns durationMs と最終フレーム時刻の大きい方
   */
  getDurationMs(): number {
    const { frames, durationMs } = this.data;
    const lastFrameT = frames.length > 0 ? frames[frames.length - 1].t : 0;
    return Math.max(0, durationMs, lastFrameT);
  }

  /**
   * 冒頭（最初の match_start まで）を即座に流す。ゲストの試合開始と同じ読み込みを始めるため。
   */
  startHeader(): void {
    const { frames } = this.data;
    for (let index = this.cursor; index < frames.length; index++) {
      const frame = frames[index];
      this.dispatch(frame);
      this.cursor = index + 1;
      if (frame.kind === 'e' && isMatchStart(frame.data)) {
        this.headerEndIndex = this.cursor;
        return;
      }
    }
    this.headerEndIndex = this.cursor;
  }

  /**
   * 再生時刻を進め、時刻が来たフレームを流す
   * @param dtMs 進める時間 [ms]
   */
  advance(dtMs: number): void {
    this.clockMs += Math.max(0, dtMs);
    const { frames } = this.data;
    for (let index = this.cursor; index < frames.length; index++) {
      const frame = frames[index];
      if (frame.t <= this.clockMs) {
        this.dispatch(frame);
        this.cursor = index + 1;
      } else {
        break;
      }
    }
  }

  /**
   * 現在時刻から相対時間だけシークし、矛盾のない状態スナップショットを返す
   * @param deltaMs 移動量 [ms]（負値で巻き戻し、正値で早送り）
   * @returns シーク先時刻の状態パッチ情報
   */
  seekBy(deltaMs: number): ReplaySeekState {
    return this.seekTo(this.clockMs + deltaMs);
  }

  /**
   * 指定時刻へシークし、その時刻の最新状態（参加者集合・world_sync・スナップショット・レーダー）を抽出する
   * @param targetMs 移動先の再生時刻 [ms]
   * @returns シーク先時刻の状態パッチ情報
   */
  seekTo(targetMs: number): ReplaySeekState {
    const clampedMs = Math.max(0, Math.min(this.getDurationMs(), targetMs));
    this.clockMs = clampedMs;
    const { frames } = this.data;
    const state: ReplaySeekState = {
      timeMs: clampedMs,
      players: [],
      worldSyncJson: null,
      snapshotData: null,
      radarData: null,
      matchEndJson: null,
    };
    let nextCursor = this.headerEndIndex;

    for (let index = 0; index < frames.length; index++) {
      const frame = frames[index];
      if (frame.t > clampedMs) break;
      if (index >= this.headerEndIndex) nextCursor = index + 1;
      applySeekFrame(state, frame, this.seekEvents);
    }

    this.cursor = nextCursor;
    return state;
  }

  /**
   * すべてのフレームを流し終えたか
   * @returns 流し終えたら true
   */
  isFinished(): boolean {
    return this.cursor >= this.data.frames.length;
  }

  /**
   * 1 フレームを擬似チャネルへ流す
   * @param frame 送信するフレーム
   */
  private dispatch(frame: ReplayFrame): void {
    if (frame.kind === 'e') {
      this.eventChannel.onmessage?.({ data: frame.data });
    } else {
      this.stateChannel.onmessage?.({ data: frame.data });
    }
  }
}
