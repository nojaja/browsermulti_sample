/**
 * Windows パスのドライブレターを大文字にそろえる。
 *
 * Vite はモジュールのパスを大文字のドライブレター（`D:/...`）で解決する一方、
 * Node.js はモジュールを URL（大文字小文字を区別）でキャッシュする。
 * 小文字のドライブレター（`d:\...`）の cwd から Vitest を起動すると、Vitest 本体が
 * `file:///d:/...` と `file:///D:/...` の 2 インスタンスで読み込まれ、テストファイル側の
 * `describe` がランナー未設定のインスタンスを参照して全スイートが
 * `Cannot read properties of undefined (reading 'config')` で失敗する。
 * 同様に `vite build` は `editor.html?html-proxy&inline-css` を見失い、TypeDoc は typedoc.js の
 * minimatch 互換シムが別インスタンスに当たって `mini.matchOne is not a function` で失敗する。
 * @param {string} p 対象パス
 * @returns {string} ドライブレターを大文字にしたパス（ドライブレターが無ければそのまま）
 */
export function upperDriveLetter(p) {
  return p.replace(/^([a-z]):/, (_, drive) => `${drive.toUpperCase()}:`);
}
