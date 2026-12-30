/** 機能ページの分類と、変更内容・入口・影響先・代表テストの組。 */
interface Feature {
  id: string;
  group: string;
  title: string;
  keywords: string;
  specs: string;
  rows: string[][];
  note: string;
}

/** 相対パスと内容の組から、ファイル名をキーとする機能別索引を生成する。 */
export function renderIndex(
  features: Feature[],
  sources: Record<string, string>,
  tests: Record<string, string>,
): Record<string, string>;
