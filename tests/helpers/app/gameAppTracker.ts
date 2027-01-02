/** 破棄可能なアプリ（GameApp 等） */
interface Disposable {
  dispose(): void;
}

/** テスト中に生成され、まだ破棄していないアプリ */
const trackedApps = new Set<Disposable>();

/**
 * テストで生成した GameApp を後片付け対象として登録する。
 * vitest は isolate: false のため、破棄しない GameApp が window に登録したキー入力等のリスナーは
 * 同じワーカーで後に走る別ファイルのテストへ残り続ける（例: 試合中のまま残った GameApp が Escape を消費する）。
 * @param app 生成した GameApp
 * @returns 引数の app（そのまま利用できる）
 */
export function trackGameApp<T extends Disposable>(app: T): T {
  trackedApps.add(app);
  return app;
}

/**
 * 登録済みの GameApp をすべて破棄し、window / document のグローバルリスナーを解除する。
 * 各テストファイルの afterEach から呼ぶ。
 */
export function disposeTrackedGameApps(): void {
  for (const app of trackedApps) {
    app.dispose();
  }
  trackedApps.clear();
}
