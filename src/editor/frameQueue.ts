/**
 * 処理名: 描画のフレーム集約
 *
 * 処理概要:
 * 何度依頼されても、次の描画フレームで 1 回だけ実行する関数を作る
 *
 * 実装理由:
 * 1 フレームの間に何度も届くマウス操作で、画面に出ない描画をくり返さないため
 * @param run フレームごとに 1 回実行する処理
 * @returns 実行を依頼する関数
 */
export function coalesceToFrame(run: () => void): () => void {
  let frame: number | null = null;
  return () => {
    frame ??= requestAnimationFrame(() => {
      frame = null;
      run();
    });
  };
}
