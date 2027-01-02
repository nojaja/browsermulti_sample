/** シェーダの準備を確かめる間隔 [ms] */
const PROGRAM_POLL_INTERVAL_MS = 10;
/** シェーダの準備を待つ上限 [ms]（コンテキストの喪失などで終わらないときに、ロード画面で止まらないようにする） */
const PROGRAM_WAIT_LIMIT_MS = 8000;

/** コンパイル中かを確かめられるプログラム（Three.js の WebGLProgram が持つが、型定義には無い） */
interface PollableProgram {
  /** @returns リンクまで終わっていれば true */
  isReady?: () => boolean;
}

/** シェーダのエラー確認を切り替えられる描画器（WebGLRenderer の一部） */
export interface ShaderDebugHost {
  debug: { checkShaderErrors: boolean };
}

/** シェーダの準備を待つのに使う描画器の機能（WebGLRenderer の一部） */
export interface ShaderProgramHost {
  /** 作成済みのプログラムを持つ統計情報 */
  info: { programs: object[] | null };
}

/**
 * シェーダのエラー確認を、開発時だけ有効にする
 * 確認はプログラムごとに GPU 側のコンパイルの完了を待って画面を止めるため、本番では行わない。
 * 本番ビルドのシェーダのエラーは、起動確認の監査が検出する。
 * @param renderer 作成直後の描画器
 * @param isDev 開発時か
 */
export function configureShaderErrorCheck(renderer: ShaderDebugHost, isDev: boolean): void {
  renderer.debug.checkShaderErrors = isDev;
}

/**
 * コンパイルを命じた全てのシェーダの準備が終わるまで、画面を止めずに待つ
 * 終わる前に描くと、その場で完了を待つことになり、ロード画面の表示も止まる。
 * Three.js の compileAsync は途中で材質が破棄されると例外になり終わらないため使わない。
 * @param renderer コンパイルを命じた描画器（並列コンパイルに対応しない環境では待たない）
 * @param isCurrent まだ待つ必要があるか（画面が破棄されたら false を返す）
 */
export async function waitForShaderPrograms(renderer: ShaderProgramHost, isCurrent: () => boolean): Promise<void> {
  const limit = performance.now() + PROGRAM_WAIT_LIMIT_MS;
  /** @returns 準備が終わっていないプログラムがあれば true */
  const isPending = () =>
    (renderer.info.programs ?? []).some((program: PollableProgram) => program.isReady?.() === false);
  while (isCurrent() && isPending() && performance.now() < limit) {
    await new Promise<void>((resolve) => setTimeout(resolve, PROGRAM_POLL_INTERVAL_MS));
  }
}
