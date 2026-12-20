import { defineConfig } from 'oxfmt';

export default defineConfig({
  printWidth: 120,
  tabWidth: 2,
  useTabs: false,
  singleQuote: true,
  semi: true,
  endOfLine: process.platform === 'win32' ? 'crlf' : 'lf',
  sortImports: {
    newlinesBetween: false,
  },
  ignorePatterns: [
    'dist/**',
    'node_modules/**',
    'docs/**',
    'coverage/**',
    '.mutator/**',
    'public/**',
    'assets/**',
    'assets_src/**',
  ],
});
