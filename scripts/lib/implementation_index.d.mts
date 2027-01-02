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

/** 最新の索引から全検索語を含む変更項目を絞り込む。0件なら宣言名とパスから探す。 */
export function searchIndex(
  features: Feature[],
  sources: Record<string, string>,
  tests: Record<string, string>,
  terms: string[],
): string;

/** 索引のどのページからも辿れない、指定文字数以上のソースを挙げる。 */
export function findUnlistedSources(
  pages: Record<string, string>,
  sources: Record<string, string>,
  minLength: number,
): string[];

/** 指定したファイルの見出し、宣言本体または参照位置を取得する。 */
export function inspectSource(
  sources: Record<string, string>,
  mode: '--symbol' | '--outline' | '--callers',
  query: string,
  tests?: Record<string, string>,
): string;

/** テスト宣言の見出しまたは検索したケースの本文を取得する。 */
export function inspectTests(tests: Record<string, string>, query: string, terms?: string[]): string;

/** テスト用部品の直接・間接の利用元を集計する。 */
export function helperUsage(files: Record<string, string>): Map<string, { direct: string[]; indirect: string[] }>;

/** スナップショットの見出し・指定範囲・変更項目を取得する。 */
export function inspectSnapshots(text: string, query?: string, start?: number, count?: number, previous?: string): string;
