/**
 * 画面が隠れている・操作の対象から外れている間も、ゲームの進行と音を止めない仕組み（shadow_sfx_and_casual_controls §2.4）
 *
 * ブラウザは、隠れた画面の requestAnimationFrame を止める。ゲームの進行と音の更新もそこで動いているため、
 * 止まっている間だけ Worker の合図で代わりに進める。
 */

/** 画面の更新がこの時間止まったら、代わりに進める [ms] */
const STALLED_MS = 100;
/** Worker を使えない環境で合図を送る間隔 [ms] */
const FALLBACK_INTERVAL_MS = 1000 / 60;

/**
 * 一定の間隔で合図を受け取る
 * @param onTick 合図ごとの処理
 * @returns 止める処理
 */
function startTicker(onTick: () => void): () => void {
  if (typeof Worker === 'undefined') {
    const timer = setInterval(onTick, FALLBACK_INTERVAL_MS);
    return () => clearInterval(timer);
  }
  const worker = new Worker(new URL('./frameTicker.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = onTick;
  return () => worker.terminate();
}

/**
 * 画面の更新が止まっている間、代わりにフレームを進める
 */
export class BackgroundFrames {
  private lastFrameMs = performance.now();
  private stopTicker: (() => void) | null = null;

  /**
   * @param onFrame 描画を省いた 1 フレームの処理（現在時刻 [ms] を渡す）
   */
  constructor(private readonly onFrame: (nowMs: number) => void) {
    document.addEventListener('visibilitychange', this.sync);
    window.addEventListener('blur', this.start);
    window.addEventListener('focus', this.sync);
    this.sync();
  }

  /** 画面の更新が動いたことを記録する（動いている間は代わりに進めない） */
  noteFrame(): void {
    this.lastFrameMs = performance.now();
  }

  /** 見張りをやめる */
  dispose(): void {
    document.removeEventListener('visibilitychange', this.sync);
    window.removeEventListener('blur', this.start);
    window.removeEventListener('focus', this.sync);
    this.stop();
  }

  /** 画面が隠れていれば合図を受け取り始め、見えていればやめる */
  private readonly sync = (): void => {
    if (document.hidden) this.start();
    else this.stop();
  };

  /** 合図を受け取り始める（見えていても、他のウィンドウの裏では更新が止まることがある） */
  private readonly start = (): void => {
    this.stopTicker ??= startTicker(() => {
      const now = performance.now();
      if (now - this.lastFrameMs >= STALLED_MS) this.onFrame(now);
    });
  };

  /** 合図を受け取るのをやめる */
  private stop(): void {
    this.stopTicker?.();
    this.stopTicker = null;
  }
}
