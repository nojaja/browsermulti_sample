import { vi } from 'vitest';

/**
 * CanvasRenderingContext2D の代用。プロパティ代入とメソッド呼び出しを 1 本のログへ記録順に積む。
 * ログの形式は代入なら `name=value`、呼び出しなら `name(arg1,arg2,...)`。
 * グラデーションの addColorStop は `grad.addColorStop(offset,color)` として同じログへ積む。
 */
export interface RecordingCanvas2d {
  /** 記録した描画命令（作成した全キャンバス分） */
  log: string[];
  /** キャンバスごとの [幅, 高さ, 開始位置] */
  canvases: Array<{ width: number; height: number; from: number }>;
  /**
   * 指定キャンバスの描画命令だけを返す
   * @param index 作成順のキャンバス番号
   * @returns 描画命令
   */
  opsOf(index: number): string[];
}

/**
 * 値をログ用の文字列にする
 * @param v 値
 * @returns 文字列
 */
function fmt(v: unknown): string {
  return typeof v === 'number' ? String(Number(v.toFixed(6))) : String(v);
}

/**
 * HTMLCanvasElement.prototype.getContext を記録用の 2D コンテキストへ差し替える（vi.restoreAllMocks で戻る）。
 * @param canvasProto HTMLCanvasElement.prototype（DOM 環境のもの）
 * @param canvasProto.getContext 差し替える getContext
 * @returns 記録
 */
export function installRecordingCanvas2d(canvasProto: { getContext: unknown }): RecordingCanvas2d {
  const log: string[] = [];
  const canvases: RecordingCanvas2d['canvases'] = [];
  const gradient = {
    /**
     * @param offset 位置
     * @param color 色
     */
    addColorStop: (offset: number, color: string) => {
      log.push(`grad.addColorStop(${fmt(offset)},${color})`);
    },
  };
  vi.spyOn(canvasProto as { getContext: () => unknown }, 'getContext').mockImplementation(function (this: {
    width: number;
    height: number;
  }) {
    canvases.push({ width: this.width, height: this.height, from: log.length });
    return new Proxy(
      {},
      {
        /**
         * @param _t 対象
         * @param key メソッド名
         * @returns 呼び出しを記録する関数
         */
        get:
          (_t, key) =>
          (...args: unknown[]) => {
            log.push(`${String(key)}(${args.map(fmt).join(',')})`);
            return key === 'createRadialGradient' || key === 'createLinearGradient' ? gradient : undefined;
          },
        /**
         * @param _t 対象
         * @param key プロパティ名
         * @param value 値
         * @returns 常に true
         */
        set: (_t, key, value) => {
          log.push(`${String(key)}=${fmt(value)}`);
          return true;
        },
      },
    );
  });
  return {
    log,
    canvases,
    /**
     * 指定キャンバスの描画命令だけを返す
     * @param index 作成順のキャンバス番号
     * @returns 描画命令
     */
    opsOf(index: number): string[] {
      const next = canvases[index + 1]?.from ?? log.length;
      return log.slice(canvases[index].from, next);
    },
  };
}
