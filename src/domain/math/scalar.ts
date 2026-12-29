/**
 * ドメイン全体で共有する純粋なスカラー・色・矩形・ハッシュ関数群
 */

/**
 * 0〜1 のなめらかな段差（GLSL の smoothstep と同じ。e0 > e1 も可）
 * @param e0 0 になる値
 * @param e1 1 になる値
 * @param x 入力値
 * @returns 0〜1 の補間結果
 */
export function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * 平面ベクトルの長さ。
 * 毎ティック全車両・全歩行者から呼ばれる箇所で使う（Math.hypot は組み込み関数の呼び出しになり、呼ぶたびに値の入れ物が作られる）。
 * @param x X 成分
 * @param y Y 成分
 * @returns 長さ
 */
export function vectorLength(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}

/**
 * 2 つの 16 進 RGB カラーを成分ごとに線形補間する
 * @param a 開始色（0xRRGGBB）
 * @param b 終了色（0xRRGGBB）
 * @param t 補間率（0 = a, 1 = b）
 * @returns 補間後の 16 進カラー
 */
export function lerpHex(a: number, b: number, t: number): number {
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const ca = (a >> shift) & 0xff;
    const cb = (b >> shift) & 0xff;
    out |= Math.round(ca + (cb - ca) * t) << shift;
  }
  return out;
}

/**
 * 軸平行矩形の 4 隅の頂点配列を返す（時計回り／反時計回り統一）
 * @param x0 左端 X
 * @param y0 上端 Y
 * @param x1 右端 X
 * @param y1 下端 Y
 * @returns 4 頂点配列
 */
export function rectPolygon(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

/**
 * 中心座標と幅・奥行から軸平行矩形の 4 隅の頂点配列を返す
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @returns 4 頂点配列
 */
export function centeredRectPolygon(cx: number, cy: number, w: number, d: number): [number, number][] {
  return rectPolygon(cx - w / 2, cy - d / 2, cx + w / 2, cy + d / 2);
}

/**
 * 32 ビットハッシュ値を Murmur 風アバランシェで [0, 1) に正規化する
 * @param h 入力ハッシュ値
 * @param firstShift 最初の右論理シフト量（既定 16）
 * @returns 0 以上 1 未満の数値
 */
export function finalizeHash01(h: number, firstShift = 16): number {
  let out = Math.imul(h ^ (h >>> firstShift), 0x85ebca6b);
  out = Math.imul(out ^ (out >>> 13), 0xc2b2ae35);
  return ((out ^ (out >>> 16)) >>> 0) / 4294967296;
}

/**
 * 整数座標とシードから決定論的な [0, 1) の擬似乱数を返す
 * @param a 整数 A
 * @param b 整数 B
 * @param salt 用途別ソルト（省略時は 0）
 * @param mulA A に掛ける奇数乗数
 * @param mulB B に掛ける奇数乗数
 * @param firstShift finalizer の最初のシフト量
 * @returns 0 以上 1 未満の数値
 */
export function hash2i(a: number, b: number, salt = 0, mulA = 0x27d4eb2d, mulB = 0x165667b1, firstShift = 16): number {
  const h = Math.imul(a | 0, mulA) ^ Math.imul(b | 0, mulB) ^ Math.imul(salt | 0, 0x9e3779b1);
  return finalizeHash01(h, firstShift);
}

/**
 * レイキャスティング法により点 (x, y) が多角形 poly の内部にあるかを判定する
 * @param x 判定点の X 座標
 * @param y 判定点の Y 座標
 * @param poly 多角形の頂点座標配列
 * @returns 内部にある場合は true
 */
export function pointInPolygon(x: number, y: number, poly: ReadonlyArray<readonly [number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    // 分割代入は頂点ごとに反復子を作るため、添字で読む
    const a = poly[i];
    const b = poly[j];
    const yi = a[1];
    const yj = b[1];
    const intersect = yi > y !== yj > y && x < ((b[0] - a[0]) * (y - yi)) / (yj - yi + 1e-9) + a[0];
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * 点 (px, py) を線分 (ax, ay)-(bx, by) へ射影したクランプ済みパラメータ t ∈ [0, 1] を返す
 * @param px 点 X
 * @param py 点 Y
 * @param ax 始点 X
 * @param ay 始点 Y
 * @param bx 終点 X
 * @param by 終点 Y
 * @param minLenSq 退化線分とみなす長さ二乗の閾値
 * @returns パラメータ t（0〜1）
 */
export function segmentProjectionT(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  minLenSq = 0,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= minLenSq) return 0;
  return Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
}

/**
 * 線分 (ax, ay)-(bx, by) の上で、点 (px, py) に最も近い点と距離を返す
 * @param px 点 X
 * @param py 点 Y
 * @param ax 始点 X
 * @param ay 始点 Y
 * @param bx 終点 X
 * @param by 終点 Y
 * @returns 最も近い点と距離
 */
export function closestPointOnSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): { x: number; y: number; dist: number } {
  const t = segmentProjectionT(px, py, ax, ay, bx, by);
  const x = ax + (bx - ax) * t;
  const y = ay + (by - ay) * t;
  return { x, y, dist: Math.hypot(px - x, py - y) };
}

/**
 * 点 (px, py) が線分 (ax, ay)-(bx, by) から指定の距離以内にあるか（最も近い点を作らずに判定する）
 * @param px 点 X
 * @param py 点 Y
 * @param ax 始点 X
 * @param ay 始点 Y
 * @param bx 終点 X
 * @param by 終点 Y
 * @param limit 距離
 * @returns 距離以内なら true（ちょうども含む）
 */
export function isWithinSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  limit: number,
): boolean {
  const t = segmentProjectionT(px, py, ax, ay, bx, by);
  const dx = Math.abs(px - (ax + (bx - ax) * t));
  const dy = Math.abs(py - (ay + (by - ay) * t));
  // 片方の成分だけで遠いと分かる点では、距離を求めない
  return dx <= limit && dy <= limit && Math.hypot(dx, dy) <= limit;
}

/**
 * 点と折れ線の最短距離
 * @param p 点
 * @param pts 折れ線
 * @returns 距離（点が 2 つ未満の折れ線なら無限大）
 */
export function distanceToPolyline(
  p: readonly [number, number],
  pts: ReadonlyArray<readonly [number, number]>,
): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    best = Math.min(best, closestPointOnSegment(p[0], p[1], a[0], a[1], b[0], b[1]).dist);
  }
  return best;
}
