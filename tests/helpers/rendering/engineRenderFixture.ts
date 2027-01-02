

/**
 * 破棄された回数を数える
 * @param target 破棄を知らせるもの
 * @param target.addEventListener 登録
 * @returns 回数を返す関数
 */
export function countDispose(target: { addEventListener(type: 'dispose', fn: () => void): void }): () => number {
  let n = 0;
  target.addEventListener('dispose', () => n++);
  return () => n;
}
