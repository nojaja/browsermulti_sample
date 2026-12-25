/** GPU の完了を確かめる間隔 [ms] */
const GPU_POLL_INTERVAL_MS = 10;
/** GPU の完了を待つ上限 [ms]（コンテキストの喪失などで完了しないときに、ロード画面で止まらないようにする） */
const GPU_WAIT_LIMIT_MS = 8000;

/**
 * それまでに出した描画命令を GPU が処理し終えるまで待つ
 * 初めて描く頂点データの転送とシェーダの準備は、描画を命じた後に GPU 側でまとめて行われ、終わるまで画面も入力も止まる。
 * ロード画面の間に終わらせるために使う。待っている間も、ロード画面の表示は更新される。
 * @param gl 描画コンテキスト（WebGL2 でなければ待たない）
 */
export async function waitForGpu(gl: WebGLRenderingContext | WebGL2RenderingContext): Promise<void> {
  if (!('fenceSync' in gl)) return;
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!sync) return;
  gl.flush();
  const limit = performance.now() + GPU_WAIT_LIMIT_MS;
  while (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() < limit) {
    await new Promise<void>((resolve) => setTimeout(resolve, GPU_POLL_INTERVAL_MS));
  }
  gl.deleteSync(sync);
}
