/**
 * グラフィック機能フラグ（visual_update_daytime_tokyo_spec §2.3・§12）
 *
 * 描画機能ごとの有効・無効を品質プリセットから解決する。描画コードは品質名を直接見ず、この結果だけを見る。
 * オーナーレビューと A/B テストのため、URL クエリ `?gfx=機能名:on,機能名:off` で個別に上書きできる。
 */

/** 品質プリセット */
export type GraphicsQuality = 'low' | 'medium' | 'high';

/** 描画機能の名前（`?gfx=` で使う名前。機能を追加したら §12 の表も更新する） */
export type GraphicsFeatureName =
  | 'heightHaze'
  | 'footprintAo'
  | 'contactAo'
  | 'roadDetail'
  | 'roadMottle'
  | 'roadSparkle'
  | 'roadMarkings'
  | 'medianPlanting';

/** 描画機能ごとの有効・無効 */
export type GraphicsFeatures = Record<GraphicsFeatureName, boolean>;

/** 品質プリセットごとの既定値（§12 の表） */
export const GRAPHICS_FEATURE_DEFAULTS: Readonly<Record<GraphicsQuality, Readonly<GraphicsFeatures>>> = {
  low: {
    heightHaze: true,
    footprintAo: true,
    contactAo: false,
    roadDetail: true,
    roadMottle: false,
    roadSparkle: false,
    roadMarkings: true,
    medianPlanting: true,
  },
  medium: {
    heightHaze: true,
    footprintAo: true,
    contactAo: true,
    roadDetail: true,
    roadMottle: true,
    roadSparkle: false,
    roadMarkings: true,
    medianPlanting: true,
  },
  high: {
    heightHaze: true,
    footprintAo: true,
    contactAo: true,
    roadDetail: true,
    roadMottle: true,
    roadSparkle: true,
    roadMarkings: true,
    medianPlanting: true,
  },
};

const FEATURE_NAMES = new Set<string>(Object.keys(GRAPHICS_FEATURE_DEFAULTS.medium));

/**
 * 品質名が既知のプリセットか
 * @param q 品質名
 * @returns 既知なら true
 */
function isGraphicsQuality(q: string): q is GraphicsQuality {
  return q === 'low' || q === 'medium' || q === 'high';
}

/**
 * 品質プリセットと上書き指定から描画機能を解決する
 * @param quality 品質名（不明な名前は medium として扱う）
 * @param overrides 個別の上書き（`parseGfxOverrides` の結果）
 * @returns 描画機能ごとの有効・無効（新しいオブジェクト）
 */
export function resolveGraphicsFeatures(quality: string, overrides: Partial<GraphicsFeatures> = {}): GraphicsFeatures {
  const base = GRAPHICS_FEATURE_DEFAULTS[isGraphicsQuality(quality) ? quality : 'medium'];
  return { ...base, ...overrides };
}

/**
 * on / off の値を真偽値へ変換する
 * @param raw 値の文字列
 * @returns on なら true、off なら false、それ以外は null
 */
function parseSwitch(raw: string): boolean | null {
  const v = raw.trim().toLowerCase();
  if (v === 'on') return true;
  if (v === 'off') return false;
  return null;
}

/**
 * URL クエリの `gfx` パラメータ（`機能名:on|off` のカンマ区切り）を上書き指定へ変換する
 * 不明な機能名・不明な値・空要素は無視する。
 * @param search `location.search` 形式の文字列
 * @returns 上書き指定
 */
export function parseGfxOverrides(search: string): Partial<GraphicsFeatures> {
  const raw = new URLSearchParams(search).get('gfx');
  const out: Partial<GraphicsFeatures> = {};
  if (!raw) return out;
  for (const item of raw.split(',')) {
    const sep = item.indexOf(':');
    if (sep < 0) continue;
    const name = item.slice(0, sep).trim();
    const value = parseSwitch(item.slice(sep + 1));
    if (!FEATURE_NAMES.has(name) || value === null) continue;
    out[name as GraphicsFeatureName] = value;
  }
  return out;
}

/** 路面の描画オプション（src/map の RoadSurfaceOptions と同じ形） */
export interface RoadSurfaceFeatureOptions {
  detail: { grain: boolean; mottle: boolean; sparkle: boolean } | undefined;
  markings: boolean;
  medianPlanting: boolean;
}

/**
 * 描画機能から路面の描画オプション（visual_update_daytime_tokyo_spec §4）を作る
 * 路面ディテールの 3 要素がすべて無効ならディテールは渡さない（シェーダを差し込まない）。
 * @param f 描画機能
 * @returns 路面の描画オプション
 */
export function toRoadSurfaceOptions(f: GraphicsFeatures): RoadSurfaceFeatureOptions {
  const anyDetail = f.roadDetail || f.roadMottle || f.roadSparkle;
  return {
    detail: anyDetail ? { grain: f.roadDetail, mottle: f.roadMottle, sparkle: f.roadSparkle } : undefined,
    markings: f.roadMarkings,
    medianPlanting: f.medianPlanting,
  };
}
