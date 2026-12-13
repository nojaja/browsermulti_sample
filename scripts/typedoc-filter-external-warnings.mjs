/**
 * typedoc@0.28.20 の既知バグ（postProcessComment で returns ではなく remarks の長さを誤判定し、
 * さらに suppressCommentWarningsInDeclarationFiles の対象外）により発生する
 * node_modules 配下 .d.ts の重複タグ警告のみを抑制するローカルプラグイン。
 *
 * @param {import('typedoc').Application} app TypeDoc アプリケーションインスタンス
 * @returns {void}
 */
export function load(app) {
  const originalWarn = app.logger.warn.bind(app.logger);

  app.logger.warn = function warn(text, ...args) {
    const message = String(text);
    const isExternalDuplicateTagWarning =
      /^At most one @(?:remarks|returns) tag is expected in a comment, ignoring all but the first in comment at .*[/\\]node_modules[/\\].*\.d\.ts:\d+$/.test(
        message,
      );
    if (isExternalDuplicateTagWarning) {
      return;
    }
    originalWarn(text, ...args);
  };
}
