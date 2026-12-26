/**
 * 毎ティック少しずつ動く要素を X 座標順に並べる部品
 */

/** 要素 1 つあたりに許す平均の移動量。これを超えたら挿入ソートをやめて通常のソートに切り替える */
const MAX_SHIFTS_PER_ITEM = 8;

/**
 * ほぼ並んでいる配列を、その場で X 座標の昇順へ直す（安定ソート。一時配列を作らない）
 * @param items 並べる要素（並びが大きく崩れていると要素数の 2 乗に近い時間がかかる）
 * @param xOf 要素の X 座標を返す関数
 */
export function sortNearlySortedByX<T>(items: T[], xOf: (item: T) => number): void {
  for (let i = 1; i < items.length; i++) {
    const item = items[i];
    const x = xOf(item);
    let j = i - 1;
    while (j >= 0 && xOf(items[j]) > x) {
      items[j + 1] = items[j];
      j--;
    }
    items[j + 1] = item;
  }
}

/**
 * 前回の並び順を覚えておき、次の並べ直しをほぼ線形で済ませる X 座標ソート
 *
 * 結果は `items.sort((a, b) => xOf(a) - xOf(b))`（安定ソート）と常に同じ。X が等しい要素は渡された順に並ぶ。
 */
export class CoherentXSorter<T> {
  private keys = new Float64Array(64);
  private order = new Int32Array(64);
  private count = 0;
  private readonly source: T[] = [];

  /**
   * @param xOf 要素の X 座標を返す関数
   */
  constructor(private readonly xOf: (item: T) => number) {}

  /**
   * 配列を X 座標の昇順へ並べ替える（配列を直接書き換える）
   * @param items 並べる要素（毎回同じ規則の順で渡すと速い）
   */
  sort(items: T[]): void {
    const n = items.length;
    this.prepare(items);
    if (!this.insertionSort(n)) this.fullSort(n);
    for (let i = 0; i < n; i++) items[i] = this.source[this.order[i]];
    // 消えた要素を掴み続けない
    this.source.length = 0;
  }

  /**
   * 座標を写し、前回の並び順を今回の要素数に合わせる
   * @param items 並べる要素
   */
  private prepare(items: readonly T[]): void {
    const n = items.length;
    if (n > this.keys.length) {
      this.keys = new Float64Array(n * 2);
      const grown = new Int32Array(n * 2);
      grown.set(this.order);
      this.order = grown;
    }
    for (let i = 0; i < n; i++) {
      this.keys[i] = this.xOf(items[i]);
      this.source.push(items[i]);
    }
    let kept = 0;
    for (let i = 0; i < this.count; i++) {
      const index = this.order[i];
      if (index < n) this.order[kept++] = index;
    }
    for (let i = this.count; i < n; i++) this.order[kept++] = i;
    this.count = n;
  }

  /**
   * 要素 a が要素 b より後ろに来るか（X が等しければ渡された順）
   * @param a 要素の番号
   * @param b 要素の番号
   * @returns 後ろなら true
   */
  private isAfter(a: number, b: number): boolean {
    const ka = this.keys[a];
    const kb = this.keys[b];
    return ka > kb || (ka === kb && a > b);
  }

  /**
   * 前回の順から挿入ソートで直す
   * @param n 要素数
   * @returns 移動量が上限を超えて途中でやめたら false
   */
  private insertionSort(n: number): boolean {
    const { order } = this;
    let budget = n * MAX_SHIFTS_PER_ITEM;
    for (let i = 1; i < n; i++) {
      const index = order[i];
      let j = i - 1;
      while (j >= 0 && this.isAfter(order[j], index)) {
        order[j + 1] = order[j];
        j--;
      }
      order[j + 1] = index;
      budget -= i - 1 - j;
      if (budget < 0) return false;
    }
    return true;
  }

  /**
   * 並び順を通常のソートで作り直す
   * @param n 要素数
   */
  private fullSort(n: number): void {
    const { keys } = this;
    this.order.subarray(0, n).sort((a, b) => keys[a] - keys[b] || a - b);
  }
}
