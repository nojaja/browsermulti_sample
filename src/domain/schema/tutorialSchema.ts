/**
 * チュートリアル設定・ステージ・達成条件・コントローラグリフ種別のドメインスキーマ定義
 */

/** コントローラグリフで表す操作アクション識別子 */
export type GlyphActionId =
  | 'move'
  | 'jump'
  | 'enter_exit'
  | 'drive'
  | 'reverse'
  | 'handbrake'
  | 'minimap'
  | 'attack'
  | 'aim'
  | 'weapon_switch'
  | 'special'
  | 'confirm';

/** 全グリフアクション ID 一覧（エディタ選択肢・検証用） */
export const GLYPH_ACTION_IDS: readonly GlyphActionId[] = [
  'move',
  'jump',
  'enter_exit',
  'drive',
  'reverse',
  'handbrake',
  'minimap',
  'attack',
  'aim',
  'weapon_switch',
  'special',
  'confirm',
] as const;

/** チュートリアルステップの達成条件種別 */
export type TutorialObjectiveType =
  | 'reach_zone'
  | 'jump'
  | 'enter_vehicle'
  | 'drive_to_zone'
  | 'exit_vehicle_at_zone'
  | 'earn_points'
  | 'pickup_weapon'
  | 'defeat_npc'
  | 'pickup_health'
  | 'confirm';

/** 全達成条件種別一覧 */
export const TUTORIAL_OBJECTIVE_TYPES: readonly TutorialObjectiveType[] = [
  'reach_zone',
  'jump',
  'enter_vehicle',
  'drive_to_zone',
  'exit_vehicle_at_zone',
  'earn_points',
  'pickup_weapon',
  'defeat_npc',
  'pickup_health',
  'confirm',
] as const;

/** 操作成功時の演出エフェクト種別 */
export type TutorialSuccessEffect = 'ring' | 'confetti' | 'flash' | 'none';

/** 全成功エフェクト種別一覧 */
export const TUTORIAL_SUCCESS_EFFECTS: readonly TutorialSuccessEffect[] = [
  'ring',
  'confetti',
  'flash',
  'none',
] as const;

/** ワールド座標上の目標地点・判定半径 */
export interface TutorialTargetZone {
  /** ワールド X 座標 [m] */
  x: number;
  /** ワールド Y 座標 [m] */
  y: number;
  /** 到達判定半径 [m]（省略時は 6.0m） */
  radius?: number;
}

/** ステップ開始時に出現させるチュートリアル用敵 NPC 設定（殴ってくる NPC） */
export interface TutorialEnemyNpcSpawn {
  /** スポーン X 座標 [m] */
  x: number;
  /** スポーン Y 座標 [m] */
  y: number;
  /** 出現人数（省略時は 1） */
  count?: number;
  /** 体力（省略時は 40） */
  hp?: number;
  /** 近接パンチ 1 発のダメージ（省略時は 10） */
  meleeDamage?: number;
}

/** ステップ完了時にスポーンさせる車両設定 */
export interface TutorialVehicleSpawn {
  /** 車両カテゴリ（'taxi' / 'compact' / 'sports' 等） */
  category: string;
  /** スポーン X 座標 [m] */
  x: number;
  /** スポーン Y 座標 [m] */
  y: number;
  /** 初期向き [rad]（省略時は 0） */
  angleRad?: number;
}

/** チュートリアル 1 ステップの定義 */
export interface TutorialStep {
  /** ステップ固有 ID */
  id: string;
  /** ステージ見出し */
  title: string;
  /** 説明テキスト（`{glyph:move}` 形式でインライングリフ埋め込み可） */
  description: string;
  /** 強調表示するコントローラグリフ一覧 */
  glyphActions: GlyphActionId[];
  /** 達成条件種別 */
  objective: TutorialObjectiveType;
  /** 目標地点（`reach_zone` / `drive_to_zone` / `exit_vehicle_at_zone` / `earn_points` 等で使用） */
  targetZone?: TutorialTargetZone;
  /** 目的地マーカー（3D発光枠＋ミニマップ★）を目標地点へ表示するか */
  showDestinationMarker?: boolean;
  /** 左下ミニマップを強調表示するか（マップの見方説明用） */
  highlightMinimap?: boolean;
  /** ステップ開始時に出現させる殴ってくる敵 NPC（`defeat_npc` 用） */
  enemyNpc?: TutorialEnemyNpcSpawn;
  /** ステップ開始時にプレイヤーの体力をこの上限以下へ調整するか（回復体験用。0〜100） */
  capPlayerHpOnStart?: number;
  /** ステップ達成時に付与するボーナスポイント（`earn_points` 等） */
  rewardPoints?: number;
  /** ステップ達成時のエフェクト種別 */
  successEffect?: TutorialSuccessEffect;
  /** 達成時の祝福メッセージ（省略時は「CLEAR!」） */
  successMessage?: string;
  /** 3種類の移動方式（コントローラ / 矢印タンク / カジュアル）を同時提示・受付し、到達時の方式を操作設定へ保存するか */
  detectControlMode?: boolean;
  /** 移動以外の操作（ジャンプ・攻撃・乗降・特殊等）を無効化するか（ステップ 1 用） */
  lockActionsExceptMove?: boolean;
  /** コントローラ利用時に右の 4 ボタンの下ボタンを案内し、押したフェイスボタンをジャンプへ割り当てるか */
  bindGamepadJump?: boolean;
  /** ステップ達成時に直前まで乗っていた車両を消滅させるか */
  despawnExitedVehicle?: boolean;
  /** ステップ達成時に目の前へ新しくスポーンさせる車両 */
  spawnVehicleOnComplete?: TutorialVehicleSpawn;
  /** このステップを達成するまで、指定 X 座標より東へ進めないように制限する [m] */
  blockEastOfX?: number;
}

/** マップに紐づくチュートリアル全体設定 */
export interface TutorialConfig {
  /** このマップでチュートリアル進行を有効にするか */
  enabled: boolean;
  /** プレイヤー開始位置 X [m] */
  startX: number;
  /** プレイヤー開始位置 Y [m] */
  startY: number;
  /** プレイヤー初期向き [rad]（省略時は 0 = 東向き） */
  startAngleRad?: number;
  /** ラップアップ後に移動する次のステージ（マップ ID。省略時は `'shibuya'`） */
  nextMapId?: string;
  /** 順番に進行するチュートリアルステップ配列 */
  steps: TutorialStep[];
}

/** 説明文中の `{glyph:<action>}` トークン正規表現 */
const GLYPH_TOKEN_RE = /\{glyph:([a-z_]+)\}/g;

/**
 * 説明テキストに含まれる有効な `{glyph:<action>}` トークン一覧を抽出する
 * @param text 説明テキスト
 * @returns 見つかったグリフアクション ID 配列
 */
export function extractGlyphTokens(text: string): GlyphActionId[] {
  const valid = new Set<string>(GLYPH_ACTION_IDS);
  const found: GlyphActionId[] = [];
  for (const match of text.matchAll(GLYPH_TOKEN_RE)) {
    const id = match[1];
    if (valid.has(id)) found.push(id as GlyphActionId);
  }
  return found;
}

/**
 * 新規チュートリアルステップの既定値を生成する
 * @param index 1始まりのステップ番号
 * @param x 目標地点の初期 X 座標 [m]
 * @param y 目標地点の初期 Y 座標 [m]
 * @returns 新規 TutorialStep
 */
export function createDefaultTutorialStep(index: number, x = 120, y = 200): TutorialStep {
  return {
    id: `step_${index}`,
    title: `ステップ ${index}`,
    description: '{glyph:move} で目標地点へ移動しよう。',
    glyphActions: ['move'],
    objective: 'reach_zone',
    targetZone: { x: Math.round(x), y: Math.round(y), radius: 6 },
    showDestinationMarker: true,
    successEffect: 'ring',
    successMessage: 'CLEAR!',
  };
}

/**
 * 新規チュートリアル設定の既定値を生成する
 * @param startX 開始 X 座標 [m]
 * @param startY 開始 Y 座標 [m]
 * @returns 新規 TutorialConfig
 */
export function createDefaultTutorialConfig(startX = 80, startY = 200): TutorialConfig {
  return {
    enabled: true,
    startX: Math.round(startX),
    startY: Math.round(startY),
    startAngleRad: 0,
    nextMapId: 'shibuya',
    steps: [createDefaultTutorialStep(1, startX + 40, startY)],
  };
}
