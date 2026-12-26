/**
 * チャンクごとの計算結果を、元になったデータ（道路形状・地形表面など）に結び付けて使い回す入れ物を作る。
 * 元のデータが作り直されて使われなくなると、結果も一緒に破棄される。
 * @returns 結果を取り出す関数。初めてのチャンクだけ compute を呼ぶ。結果は共有するので書き換えない
 */
export function createChunkMemo<Source extends object, Value>(): (
  source: Source,
  cx: number,
  cy: number,
  compute: () => Value,
) => Value {
  const bySource = new WeakMap<Source, Map<string, Value>>();
  return (source, cx, cy, compute) => {
    let chunks = bySource.get(source);
    if (!chunks) {
      chunks = new Map();
      bySource.set(source, chunks);
    }
    const key = `${cx},${cy}`;
    const cached = chunks.get(key);
    if (cached !== undefined) return cached;
    const value = compute();
    chunks.set(key, value);
    return value;
  };
}
