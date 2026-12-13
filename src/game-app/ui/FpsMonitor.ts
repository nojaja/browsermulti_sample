/** FPS 統計情報 */
export interface FpsStats {
  /** 直近フレームの瞬時 FPS */
  currentFps: number;
  /** 履歴内の平均 FPS */
  avgFps: number;
  /** 履歴内の最小 FPS */
  minFps: number;
  /** 履歴内の最大 FPS */
  maxFps: number;
  /** 履歴内の下位 1% 平均 FPS */
  onePercentLowFps: number;
  /** 直近フレームの経過時間 (ms) */
  frameTimeMs: number;
  /** 履歴サンプル（古い順） */
  samples: readonly number[];
}

/**
 * フレーム時間から FPS 履歴と統計値を算出するトラッカー
 */
export class FpsTracker {
  private readonly maxSamples: number;
  private readonly samples: number[] = [];
  private lastFrameTimeMs = 0;

  /**
   * @param maxSamples 保持する最大サンプル数（既定 120）
   */
  constructor(maxSamples = 120) {
    this.maxSamples = Math.max(1, Math.floor(maxSamples));
  }

  /**
   * 1 フレーム分の経過時間 (ms) を記録する
   * @param dtMs 経過時間 (ms)
   */
  recordFrame(dtMs: number): void {
    const safeDt = Math.max(0.5, Number.isFinite(dtMs) ? dtMs : 16.67);
    this.lastFrameTimeMs = safeDt;
    const fps = Math.min(240, 1000 / safeDt);
    this.samples.push(fps);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }
  }

  /**
   * 現在の統計情報を返す
   * @returns FPS 統計情報
   */
  getStats(): FpsStats {
    if (this.samples.length === 0) {
      return {
        currentFps: 0,
        avgFps: 0,
        minFps: 0,
        maxFps: 0,
        onePercentLowFps: 0,
        frameTimeMs: 0,
        samples: [],
      };
    }

    let sum = 0;
    let minFps = Infinity;
    let maxFps = -Infinity;
    for (const s of this.samples) {
      sum += s;
      if (s < minFps) minFps = s;
      if (s > maxFps) maxFps = s;
    }

    const sorted = [...this.samples].sort((a, b) => a - b);
    const lowCount = Math.max(1, Math.ceil(sorted.length * 0.01));
    let lowSum = 0;
    for (let i = 0; i < lowCount; i++) {
      lowSum += sorted[i];
    }

    return {
      currentFps: this.samples[this.samples.length - 1],
      avgFps: sum / this.samples.length,
      minFps,
      maxFps,
      onePercentLowFps: lowSum / lowCount,
      frameTimeMs: this.lastFrameTimeMs,
      samples: [...this.samples],
    };
  }
}

/** FPS グラフオーバーレイの設定オプション */
export interface FpsOverlayOptions {
  /** 初期表示状態（既定 false） */
  initiallyVisible?: boolean;
  /** 保持する最大サンプル数（既定 120） */
  maxSamples?: number;
  /** 配置位置の top オフセット (px) */
  topPx?: number;
  /** 配置位置の right オフセット (px) */
  rightPx?: number;
}

const GRAPH_WIDTH = 220;
const GRAPH_HEIGHT = 60;
const GRAPH_MAX_FPS = 75;

/**
 * 画面上に FPS 数値と遷移グラフを描画するデバッグオーバーレイ
 */
export class FpsGraphOverlay {
  private readonly tracker: FpsTracker;
  private readonly container: HTMLDivElement;
  private readonly labelEl: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private visible: boolean;

  /**
   * @param parent マウント先の親要素
   * @param options 表示オプション
   */
  constructor(parent: HTMLElement, options: FpsOverlayOptions = {}) {
    this.tracker = new FpsTracker(options.maxSamples ?? 120);
    this.visible = options.initiallyVisible ?? false;

    this.container = document.createElement('div');
    this.container.setAttribute('data-fps-overlay', 'true');
    const topPx = options.topPx ?? 52;
    const rightPx = options.rightPx ?? 12;
    this.container.style.cssText =
      `position:fixed;top:${topPx}px;right:${rightPx}px;z-index:90;` +
      'background:rgba(15,23,42,0.88);color:#f8fafc;padding:8px 10px;' +
      'border-radius:6px;border:1px solid #334155;font:11px/1.4 monospace;' +
      'pointer-events:none;user-select:none;';
    this.container.style.display = this.visible ? 'block' : 'none';

    this.labelEl = document.createElement('div');
    this.labelEl.setAttribute('data-fps-label', 'true');
    this.labelEl.style.marginBottom = '4px';
    this.labelEl.textContent = 'FPS: -- | Avg: -- | Min: -- | 1%Low: -- | -- ms';

    this.canvas = document.createElement('canvas');
    this.canvas.width = GRAPH_WIDTH;
    this.canvas.height = GRAPH_HEIGHT;
    this.canvas.style.cssText = 'display:block;background:#020617;border-radius:4px;';
    this.ctx = this.canvas.getContext('2d');

    this.container.appendChild(this.labelEl);
    this.container.appendChild(this.canvas);
    parent.appendChild(this.container);
  }

  /**
   * 表示状態を切り替える
   * @returns 切り替え後の表示状態
   */
  toggle(): boolean {
    this.setVisible(!this.visible);
    return this.visible;
  }

  /**
   * 表示状態を設定する
   * @param visible 表示するか
   */
  setVisible(visible: boolean): void {
    this.visible = visible;
    this.container.style.display = visible ? 'block' : 'none';
  }

  /**
   * @returns 現在表示中か
   */
  isVisible(): boolean {
    return this.visible;
  }

  /**
   * フレーム時間 (ms) を記録し、表示中であればラベルと遷移グラフを更新する
   * @param dtMs 経過時間 (ms)
   */
  update(dtMs: number): void {
    this.tracker.recordFrame(dtMs);
    if (!this.visible) return;

    const stats = this.tracker.getStats();
    this.labelEl.textContent =
      `FPS: ${Math.round(stats.currentFps)} | Avg: ${Math.round(stats.avgFps)} | ` +
      `Min: ${Math.round(stats.minFps)} | 1%Low: ${Math.round(stats.onePercentLowFps)} | ` +
      `${stats.frameTimeMs.toFixed(1)} ms`;
    this.drawGraph(stats.samples);
  }

  /**
   * DOM からオーバーレイを削除する
   */
  dispose(): void {
    this.container.remove();
  }

  /**
   * 遷移グラフを Canvas へ描画する
   * @param samples FPS サンプル配列
   */
  private drawGraph(samples: readonly number[]): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, GRAPH_WIDTH, GRAPH_HEIGHT);
    this.drawReferenceLine(ctx, 60, 'rgba(74, 222, 128, 0.35)');
    this.drawReferenceLine(ctx, 30, 'rgba(250, 204, 21, 0.35)');

    if (samples.length < 2) return;
    const stepX = GRAPH_WIDTH / Math.max(1, samples.length - 1);
    ctx.beginPath();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < samples.length; i++) {
      const x = i * stepX;
      const clamped = Math.max(0, Math.min(GRAPH_MAX_FPS, samples[i]));
      const y = GRAPH_HEIGHT - (clamped / GRAPH_MAX_FPS) * GRAPH_HEIGHT;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  /**
   * 基準 FPS ラインを描画する
   * @param ctx 2D コンテキスト
   * @param fps 基準 FPS
   * @param color 線の色
   */
  private drawReferenceLine(ctx: CanvasRenderingContext2D, fps: number, color: string): void {
    const y = GRAPH_HEIGHT - (fps / GRAPH_MAX_FPS) * GRAPH_HEIGHT;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.moveTo(0, y);
    ctx.lineTo(GRAPH_WIDTH, y);
    ctx.stroke();
  }
}
