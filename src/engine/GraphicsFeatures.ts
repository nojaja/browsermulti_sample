/**
 * グラフィック機能フラグ（visual_update_daytime_tokyo_spec §2.3・§12）
 *
 * 描画機能ごとの有効・無効を品質プリセットから解決する。描画コードは品質名を直接見ず、この結果だけを見る。
 * オーナーレビューと A/B テストのため、URL クエリ `?gfx=機能名:on,機能名:off` で個別に上書きできる。
 */

import { ROOFTOP_TRIANGLE_BUDGET } from '../../domain/placement/rooftopMesh';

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
  | 'medianPlanting'
  | 'rooftopEquipment'
  | 'aviationLights'
  | 'postFx'
  | 'bloom'
  | 'cloudShadows'
  | 'dappledLight'
  | 'glassGlare'
  | 'parkTrees'
  | 'smokeShading'
  | 'vehicleSoot'
  | 'collisionDebris'
  | 'crows'
  | 'streetDressing'
  | 'crowdWave'
  | 'japaneseSignals'
  | 'windowGlow'
  | 'neonLights'
  | 'vehicleLightPools'
  | 'searchlight'
  | 'pigeons'
  | 'streetLights';

/** 描画機能ごとの有効・無効 */
export type GraphicsFeatures = Record<GraphicsFeatureName, boolean>;

/** Medium の描画機能（High は骨材のきらめき・Bloom を足す） */
const MEDIUM_FEATURES: GraphicsFeatures = {
  heightHaze: true,
  footprintAo: true,
  contactAo: true,
  roadDetail: true,
  roadMottle: true,
  roadSparkle: false,
  roadMarkings: true,
  medianPlanting: true,
  rooftopEquipment: true,
  aviationLights: true,
  postFx: true, // A/B の結果、オーナー決定で Medium も ON（§6.3）
  bloom: false,
  cloudShadows: true,
  dappledLight: true,
  glassGlare: true,
  parkTrees: true,
  smokeShading: true,
  vehicleSoot: true,
  collisionDebris: true,
  crows: true,
  streetDressing: true,
  crowdWave: true,
  japaneseSignals: true,
  windowGlow: true,
  neonLights: true,
  vehicleLightPools: true,
  searchlight: true,
  pigeons: true,
  streetLights: true,
};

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
    rooftopEquipment: true,
    aviationLights: true,
    postFx: false,
    bloom: false,
    cloudShadows: true,
    dappledLight: false,
    glassGlare: true,
    parkTrees: true,
    smokeShading: false,
    vehicleSoot: true,
    collisionDebris: true,
    crows: false,
    streetDressing: false,
    crowdWave: false,
    japaneseSignals: true,
    windowGlow: true,
    neonLights: true,
    vehicleLightPools: false,
    searchlight: true,
    pigeons: false,
    streetLights: true,
  },
  medium: MEDIUM_FEATURES,
  high: { ...MEDIUM_FEATURES, roadSparkle: true, bloom: true },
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

/** 屋上の描画オプション（src/map の RooftopOptions と同じ形） */
export interface RooftopFeatureOptions {
  /** 屋上設備・縁の帯を描くか */
  equipment: boolean;
  /** チャンクあたりの三角形の上限 */
  triangleBudget: number;
  /** パラペット・目地を描くか（Low は描かない） */
  parapets: boolean;
  /** 航空障害灯を描くか */
  aviationLights: boolean;
}

/**
 * 描画機能と品質から屋上の描画オプション（visual_update_daytime_tokyo_spec §5）を作る
 * @param f 描画機能
 * @param quality 品質名（不明な名前は medium として扱う）
 * @returns 屋上の描画オプション
 */
export function toRooftopOptions(f: GraphicsFeatures, quality: string): RooftopFeatureOptions {
  return {
    equipment: f.rooftopEquipment,
    triangleBudget: ROOFTOP_TRIANGLE_BUDGET[isGraphicsQuality(quality) ? quality : 'medium'],
    parapets: quality !== 'low',
    aviationLights: f.aviationLights,
  };
}

/**
 * 描画機能からポストエフェクトの指定（§6）を作る。Bloom はポストエフェクトのパスの一部なので、ポストエフェクトが無効なら描かない
 * @param f 描画機能
 * @returns ポストエフェクトを使うか・Bloom を使うか
 */
export function toPostFxOptions(f: GraphicsFeatures): { enabled: boolean; bloom: boolean } {
  return { enabled: f.postFx, bloom: f.postFx && f.bloom };
}

/**
 * 描画機能から動く光と影（§7.1・§7.2）の差し込みの指定を作る（src/map の WorldLightOptions と同じ形）
 * @param f 描画機能
 * @returns 雲の影・木漏れ日を差し込むか
 */
export function toWorldLightOptions(f: GraphicsFeatures): { cloudShadows: boolean; dappledLight: boolean } {
  return { cloudShadows: f.cloudShadows, dappledLight: f.dappledLight };
}

/** シーン構築に渡す描画機能の指定（PopulateV3SceneOptions の該当部分） */
export interface SceneFeatureOptions {
  footprintAo: boolean;
  roadSurface: RoadSurfaceFeatureOptions;
  rooftop: RooftopFeatureOptions;
  /** 窓ガラスの照り返し（§7.3） */
  glassGlare: boolean;
  /** 公園の木（§7.2） */
  parkTrees: boolean;
  /** のぼり旗・日除け（§9.2） */
  streetDressing: boolean;
  /** カラス・ハトの止まり場の候補を求めるか（§9.1・§9.5） */
  crowRoosts: boolean;
  /** 日本の信号機（柱・灯器・灯火）をプロシージャルに描くか（Phase 7 フィードバック） */
  japaneseSignals: boolean;
  /** ネオン看板・街灯の光を置くか（§10.3） */
  nightLights: boolean;
  /** 道路沿いの街灯を置くか（§10.8） */
  streetLights: boolean;
}

/**
 * ゲーム本体・実ゲームプレビュー・マップエディタで共通の、シーン構築用の描画機能の指定を作る
 * @param f 描画機能
 * @param quality 品質名
 * @returns 足元 AO・路面・屋上・照り返し・公園の木・のぼり旗と日除け・カラスの止まり場の指定
 */
export function toSceneFeatureOptions(f: GraphicsFeatures, quality: string): SceneFeatureOptions {
  return {
    footprintAo: f.footprintAo,
    roadSurface: toRoadSurfaceOptions(f),
    rooftop: toRooftopOptions(f, quality),
    glassGlare: f.glassGlare,
    parkTrees: f.parkTrees,
    streetDressing: f.streetDressing,
    crowRoosts: f.crows || f.pigeons,
    japaneseSignals: f.japaneseSignals,
    nightLights: f.neonLights,
    streetLights: f.streetLights,
  };
}

/** 車両・VFX の描画器（SpriteStackRenderer）に渡す描画機能の指定 */
export interface SpriteRendererFeatureOptions {
  /** 車両の接地 AO（§3.4） */
  contactAo: boolean;
  /** 煙のノイズ溶解と片側からの光（§8.1） */
  smokeShading: boolean;
  /** 車両の煤・焦げ（§8.2） */
  vehicleSoot: boolean;
  /** 衝突時の破片（§8.3） */
  collisionDebris: boolean;
}

/**
 * 車両・VFX の描画器に渡す描画機能の指定を作る
 * @param f 描画機能
 * @returns 接地 AO・煙・煤・破片の指定
 */
export function toSpriteRendererOptions(f: GraphicsFeatures): SpriteRendererFeatureOptions {
  return {
    contactAo: f.contactAo,
    smokeShading: f.smokeShading,
    vehicleSoot: f.vehicleSoot,
    collisionDebris: f.collisionDebris,
  };
}
