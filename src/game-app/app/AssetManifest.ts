export interface AssetManifestEntry {
  assetPath: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  author: string;
  licenseType: string;
  attributionRequired: boolean;
  modificationAllowed: boolean;
  notes: string;
}

/** クレジット画面用 JSON（assets/credits.json）の 1 件 */
export type CreditEntry = Omit<AssetManifestEntry, 'modificationAllowed'>;

/** クレジット画面の見出しと、同じ出典をまとめた項目 */
export interface CreditSection {
  title: string;
  items: Array<{ entry: CreditEntry; count: number }>;
}

/** クレジット画面の見出しと台帳カテゴリの対応（表示順） */
const CREDIT_SECTIONS: ReadonlyArray<{ title: string; category: string }> = [
  { title: '🎵 BGM', category: 'bgm' },
  { title: '🔊 効果音（SE）', category: 'se' },
  { title: '🗺️ マップデータ', category: 'map' },
  { title: '📦 ライブラリ', category: 'library' },
];
const OTHER_SECTION_TITLE = '🎨 グラフィックほか';

/**
 * 処理名: クレジット見出し分け
 * 処理概要: クレジットを BGM・SE・ライブラリ・その他の順に分け、出典・URL・作者・ライセンスが同じものを 1 件にまとめる。
 * 実装理由: 大量の自作画像に埋もれず、BGM と SE の権利表記をすぐ確認できるようにするため。
 * @param entries クレジット一覧
 * @returns 項目がある見出しの一覧
 */
export function groupCredits(entries: readonly CreditEntry[]): CreditSection[] {
  const sections = new Map<string, Map<string, CreditSection['items'][number]>>();
  for (const { title } of CREDIT_SECTIONS) sections.set(title, new Map());
  sections.set(OTHER_SECTION_TITLE, new Map());

  for (const entry of entries) {
    const title = CREDIT_SECTIONS.find((s) => s.category === entry.category)?.title ?? OTHER_SECTION_TITLE;
    const items = sections.get(title);
    const key = JSON.stringify([entry.sourceName, entry.sourceUrl, entry.author, entry.licenseType]);
    const item = items?.get(key);
    if (item) item.count++;
    else items?.set(key, { entry, count: 1 });
  }
  return [...sections]
    .filter(([, items]) => items.size > 0)
    .map(([title, items]) => ({ title, items: [...items.values()] }));
}

export interface ManifestValidationReport {
  ok: boolean;
  errors: string[];
  attributions: AssetManifestEntry[];
}

/**
 * 処理名: CSVマニフェスト解析
 * 処理概要: アセットマニフェストのCSVテキストを行ごとに解析しエントリ配列を返す。
 * 実装理由: 外部アセットのライセンス種別や帰属表記要件をプログラムから参照可能にするため。
 * @param csvText マニフェストCSVの生テキスト
 * @returns パースされたアセットエントリの配列
 */
export function parseAssetsManifest(csvText: string): AssetManifestEntry[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length <= 1) return [];

  const entries: AssetManifestEntry[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    if (cols.length < 9) continue;
    entries.push({
      assetPath: cols[0],
      category: cols[1],
      sourceName: cols[2],
      sourceUrl: cols[3],
      author: cols[4],
      licenseType: cols[5],
      attributionRequired: cols[6].toLowerCase() === 'true',
      modificationAllowed: cols[7].toLowerCase() === 'true',
      notes: cols.slice(8).join(','),
    });
  }
  return entries;
}

/**
 * 処理名: マニフェスト整合性検証
 * 処理概要: アセットエントリの必須項目欠落やパスの重複を検証し、帰属表記対象を抽出する。
 * 実装理由: ビルド前や起動時にアセットライセンス情報の不備を早期検出するため。
 * @param entries 検証対象のアセットエントリ配列
 * @returns 検証結果（成否・エラー一覧・帰属表記対象一覧）
 */
export function validateManifest(entries: AssetManifestEntry[]): ManifestValidationReport {
  const seen = new Set<string>();
  const errors: string[] = [];
  const attributions: AssetManifestEntry[] = [];

  for (const e of entries) {
    if (!e.assetPath || !e.licenseType) {
      errors.push(`Missing required fields in entry: ${e.sourceName}`);
    }
    if (seen.has(e.assetPath)) {
      errors.push(`Duplicate asset_path: ${e.assetPath}`);
    }
    seen.add(e.assetPath);
    if (e.attributionRequired) {
      attributions.push(e);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    attributions,
  };
}
