/** 3D 描画を続けられなくなった理由（start: 開始時に準備できなかった、lost: 試合中に描画が止まった） */
export type RenderFailureReason = 'start' | 'lost';

/** エラー画面の描画先と、ボタンを押したときの処理 */
interface RenderFailureScreenOptions {
  reason: RenderFailureReason;
  /**
   * オーバーレイを生成する
   * @param html 表示 HTML
   * @returns オーバーレイ要素
   */
  createOverlay(html: string): HTMLElement;
  /** 描画をやり直す */
  onRetry(): void;
  /** タイトル画面へ戻る */
  onLeave(): void;
}

/** 理由ごとの見出し・説明・やり直しボタンの文言 */
const MESSAGES: Readonly<Record<RenderFailureReason, { title: string; body: string; retry: string }>> = {
  start: {
    title: '3D 画面を表示できませんでした',
    body: 'ブラウザの 3D 描画（WebGL2）を開始できませんでした。他のタブやアプリを閉じてから、もう一度お試しください。繰り返す場合は、ブラウザのハードウェアアクセラレーションの設定を確認してください。',
    retry: '🔄 もう一度試す',
  },
  lost: {
    title: '3D 画面の表示が止まりました',
    body: '端末のメモリ不足などで描画が中断されました。試合の状態は残っているので、続きから再開できます。',
    retry: '▶ 試合を再開する',
  },
};

/**
 * 処理名: 描画エラー画面の表示
 * 処理概要: 3D 描画の準備の失敗・描画の中断を知らせ、やり直すかタイトルへ戻るかを選ばせる。
 * 実装理由: ロード画面や止まった画面のまま、操作できなくなるのを防ぐため（multiplayer_and_ui_controls.md §4.3）。
 * @param options 理由・描画先・ボタンの処理
 */
export function renderRenderFailureScreen(options: RenderFailureScreenOptions): void {
  const { title, body, retry } = MESSAGES[options.reason];
  const ov = options.createOverlay(`
    <h2 style="margin-bottom:12px">⚠️ ${title}</h2>
    <p role="alert" style="color:#94a3b8;margin:0 0 16px 0;font-size:0.95rem;">${body}</p>
    <div class="btn-stack">
      <button id="btn-render-retry" class="btn btn-primary">${retry}</button>
      <button id="btn-render-leave" class="btn">🏠 タイトルへ戻る</button>
    </div>
  `);
  ov.style.background = '#090d16';
  ov.querySelector('#btn-render-retry')?.addEventListener('click', () => options.onRetry());
  ov.querySelector('#btn-render-leave')?.addEventListener('click', () => options.onLeave());
}
