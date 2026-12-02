/**
 * ゲームロジック用のシード付き乱数
 *
 * ワールドごとに独立した乱数状態を持ち、グローバルな Math.random を使わない。
 * 同じシード・同じ入力列なら同じ結果になる（冪等）ようにし、テストの並列実行や
 * 他のワールドインスタンスの乱数消費に結果が左右されないようにするため。
 * 不具合の再現時は ?seed=<値> でシードを指定できる。
 */

/** シード未指定時の既定値（テスト・ツールで常に同じ結果を得るため固定） */
export const DEFAULT_WORLD_SEED = 1;

/** 32bit 符号なし整数の上限 */
const UINT32_MAX = 0xffffffff;

/**
 * シード付き乱数生成器 (mulberry32)
 */
export class GameRandom {
  /** 生成に使ったシード（32bit 符号なし整数） */
  readonly seed: number;
  private state: number;

  /**
   * 乱数生成器の初期化
   * @param seed シード（32bit 符号なし整数へ丸める）
   */
  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.state = this.seed;
  }

  /**
   * 次の乱数
   * @returns [0, 1) の一様乱数
   */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

/**
 * シード文字列の解析
 * @param value URL パラメータ等の値
 * @returns 0〜4294967295 の整数ならその値、それ以外は null
 */
export function parseSeed(value: string | null | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n <= UINT32_MAX ? n : null;
}

/**
 * セッション用シードの生成
 * シード未指定で試合を始めるときに 1 回だけ呼び、以降のロジックはこのシードの乱数だけを使う。
 * @param source [0, 1) の乱数源
 * @returns 32bit 符号なし整数のシード
 */
export function createSessionSeed(source: () => number = Math.random): number {
  return Math.min(UINT32_MAX, Math.floor(source() * 4294967296));
}
