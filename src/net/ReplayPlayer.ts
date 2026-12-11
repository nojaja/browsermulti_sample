import type { ReplayData, ReplayFrame } from './ReplayRecorder';
import type { PeerMessageChannel } from './RoomSignaling';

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
 * イベントフレームが match_start か
 * @param data JSON 文字列
 * @returns match_start なら true
 */
function isMatchStart(data: string): boolean {
  try {
    return (JSON.parse(data) as { type?: unknown }).type === 'match_start';
  } catch {
    return false;
  }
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
   * 冒頭（最初の match_start まで）を即座に流す。ゲストの試合開始と同じ読み込みを始めるため。
   */
  startHeader(): void {
    const { frames } = this.data;
    for (let index = this.cursor; index < frames.length; index++) {
      const frame = frames[index];
      this.dispatch(frame);
      this.cursor = index + 1;
      if (frame.kind === 'e' && isMatchStart(frame.data)) return;
    }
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
