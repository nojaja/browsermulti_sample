/**
 * アセットの分類と日本語の説明
 */
import type { AssetManifestItem } from '../../domain/schema/mapSchema';

export interface AssetDescription {
  category: string;
  description: string;
  label: string;
}

/** アセット ID の判定条件（完全一致・部分一致・前方一致のいずれか）とカテゴリ・用途。先に一致したものを採用する */
interface AssetCategoryRule {
  ids?: string[];
  contains?: string;
  prefixes?: string[];
  category: string;
  description: string;
}

const ASSET_CATEGORY_RULES: AssetCategoryRule[] = [
  { ids: ['vending_machine'], category: '自販機', description: '歩道沿いに配置する自動販売機' },
  { ids: ['traffic_light_standard'], category: '信号機', description: '交差点用の交通信号機' },
  { ids: ['paint_shop_gate'], category: '塗装修理施設', description: '手配度解除・車両修理ドライブスルー' },
  { ids: ['car_crusher_unit'], category: 'クラッシャー', description: '車両破砕ボーナス施設' },
  { contains: 'skyscraper', category: '高層ビル', description: '都心・オフィス街向けの高層建築' },
  {
    prefixes: ['building', 'low-detail-building'],
    category: '商業ビル',
    description: '市街地・商業区画向けの中低層建築',
  },
  { prefixes: ['light-'], category: '街灯', description: '道路・歩道沿いの照明街灯' },
  { prefixes: ['bridge-pillar'], category: '高架橋脚', description: '高架道路・高架鉄道を支える橋脚' },
  { prefixes: ['construction-'], category: '工事プロップ', description: 'バリケード・コーン等の路上障害物' },
  { prefixes: ['sign-'], category: '道路標識', description: '交通規制・案内標識' },
  { prefixes: ['detail-'], category: '建物装飾', description: '日よけ・看板等のディテールパーツ' },
];

/**
 * アセット ID がカテゴリ判定条件に一致するか
 * @param id アセット ID
 * @param rule 判定条件
 * @returns 一致する場合は true
 */
function matchesAssetRule(id: string, rule: AssetCategoryRule): boolean {
  return Boolean(
    rule.ids?.includes(id) ||
    (rule.contains !== undefined && id.includes(rule.contains)) ||
    rule.prefixes?.some((prefix) => id.startsWith(prefix)),
  );
}

/**
 * 論理アセット ID から日本語カテゴリ・用途・表示ラベルを生成する
 * @param item アセットマニフェスト項目
 * @returns カテゴリ・用途・寸法付きラベル
 */
export function describeAssetItem(item: AssetManifestItem): AssetDescription {
  const id = item.assetId;
  const rule = ASSET_CATEGORY_RULES.find((r) => matchesAssetRule(id, r));
  const category = rule?.category ?? 'その他プロップ';
  const description = rule?.description ?? '都市配置用 3D プロップ';
  const sizeText = `${item.boundsMeters[0]}x${item.boundsMeters[1]}x${item.boundsMeters[2]}m`;
  return {
    category,
    description,
    label: `[${category}] ${id} (${sizeText})`,
  };
}
