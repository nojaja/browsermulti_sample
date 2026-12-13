import { Minimatch } from 'minimatch';

// typedoc@0.28.20 は minimatch v10 の Minimatch.prototype.matchOne を直接参照するが、
// overrides (minimatch@^11.0.10) では #matchOne へ非公開化されているため互換シムを補う。
if (typeof Minimatch.prototype.matchOne !== 'function') {
  /**
   * minimatch v10 互換の matchOne シム
   * @param {string[]} file パス要素配列
   * @param {unknown[]} _pattern パターン行（未使用）
   * @param {boolean} partial 部分一致フラグ
   * @returns {boolean} 一致すれば true
   */
  Minimatch.prototype.matchOne = function matchOne(file, _pattern, partial = false) {
    return this.match(Array.isArray(file) ? file.join('/') : String(file), partial);
  };
}

export default {
  entryPoints: ['src', 'domain'],
  entryPointStrategy: 'expand',
  out: 'docs/typedoc-md',
  plugin: ['typedoc-plugin-markdown', './scripts/typedoc-filter-external-warnings.mjs'],
  excludeInternal: true,
  excludePrivate: true,
  excludeProtected: true,
  excludeExternals: true,
  intentionallyNotExported: ['vehiclesData'],
  readme: 'none',
  skipErrorChecking: false,
  exclude: ['**/*.test.ts', '**/*.d.ts'],
};
