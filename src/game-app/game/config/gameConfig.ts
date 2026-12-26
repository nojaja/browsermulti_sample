import { DEFAULT_DOOR_HEIGHTS, type VehicleDoor } from '../../../domain/vfx/vehicleDoors';
import gameData from '../data/game.json';
import vehiclesData from '../data/vehicles.json';
import weaponsData from '../data/weapons.json';
import type {
  ExplosionClass,
  ExplosionClassSpec,
  VehicleCategory,
  VehicleMusicSpec,
  VehicleSpec,
  WantedLevelSpec,
  WeaponId,
  WeaponSpec,
} from '../GameTypes';

/**
 * ゲームバランス・マスターデータ
 *
 * 値は assets_src のパラメータ JSON で管理する（車両: assets_src/vehicles/<id>/<id>.json の spec、
 * 武器: assets_src/weapons/<id>.json の spec、その他: assets_src/config/game.json）。
 * npm run assets:data（dev / build / type-check / test の前に自動実行）で src/game/data/*.json へ集約し、
 * ここでビルド時に import して型付きの定数へ変換する。
 */

/** 色文字列 "#rrggbb" */
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/**
 * JSON で表せない無限大 (null) の復元
 * 無制限の弾数・電車の耐久や質量比などの Infinity は JSON では null になるため、数値項目の null を Infinity へ戻す。
 * @param spec スペックの JSON オブジェクト
 * @returns null を Infinity に置き換えたコピー
 */
function restoreInfinity(spec: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(spec).map(([k, v]) => [k, v === null ? Infinity : v]));
}

/** 車両 BGM の流すタイミング */
const MUSIC_TIMINGS: ReadonlyArray<VehicleMusicSpec['when']> = ['always', 'siren', 'driven'];

/**
 * 値が min 以上の有限数値であるかを判定する
 * @param v 検査対象の値
 * @param min 最小値
 * @returns min 以上の有限数値であれば true
 */
function isFiniteMin(v: unknown, min: number): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min;
}

/**
 * 車両 BGM 設定の検証エラー一覧を収集する
 * @param m spec.music オブジェクト
 * @returns エラーメッセージ配列
 */
function collectVehicleMusicErrors(m: Partial<Record<keyof VehicleMusicSpec, unknown>>): string[] {
  const errors: string[] = [];
  if (typeof m.track !== 'string' || !m.track.startsWith('bgm/')) errors.push('track は "bgm/<曲名>"');
  if (!MUSIC_TIMINGS.includes(m.when as VehicleMusicSpec['when'])) errors.push(`when は ${MUSIC_TIMINGS.join(' / ')}`);
  if (!isFiniteMin(m.volume, 0) || m.volume > 1) errors.push('volume は 0〜1');
  if (!isFiniteMin(m.refDistance, 0) || m.refDistance <= 0) errors.push('refDistance は正の数');
  if (!isFiniteMin(m.rolloff, 0)) errors.push('rolloff は 0 以上');
  const maxOk = isFiniteMin(m.maxDistance, 0) && isFiniteMin(m.refDistance, 0) && m.maxDistance > m.refDistance;
  if (!maxOk) errors.push('maxDistance は refDistance より大きい数');
  if (m.randomStart !== undefined && typeof m.randomStart !== 'boolean') errors.push('randomStart は boolean');
  return errors;
}

/**
 * 車両 BGM 設定の検証
 * @param id 車両 ID
 * @param music spec.music
 * @returns 検証済みの設定
 * @throws {Error} 曲・タイミング・音量・距離が不正な場合
 */
function parseVehicleMusic(id: string, music: unknown): VehicleMusicSpec {
  const m = music as Partial<Record<keyof VehicleMusicSpec, unknown>>;
  const errors = collectVehicleMusicErrors(m);
  if (errors.length > 0) throw new Error(`vehicles/${id}: music の設定が不正です（${errors.join('、')}）`);
  return m as VehicleMusicSpec;
}

/**
 * 車両の扉の変換
 * 生成データの「側 前端の前後位置 長さ 下端 上端 種類」（例: "right 2.1 0.8 0.9 2 crew"）を扉の配置へ戻す。下端・上端は省略できる。
 * @param id 車両 ID
 * @param raw 扉の一覧
 * @returns 扉の配置
 */
function parseVehicleDoors(id: string, raw: unknown): VehicleDoor[] {
  if (!Array.isArray(raw)) throw new Error(`vehicles/${id}: doors は配列で指定してください`);
  return raw.map((line) => {
    const m = /^(right|left) (-?[\d.]+) ([\d.]+)(?: ([\d.]+) ([\d.]+))? (crew|passenger)$/.exec(String(line));
    if (!m) throw new Error(`vehicles/${id}: doors の形式が不正です: ${String(line)}`);
    const use = m[6] === 'crew' ? 'crew' : 'passenger';
    const heights = m[4] === undefined ? DEFAULT_DOOR_HEIGHTS : { bottom: Number(m[4]), top: Number(m[5]) };
    return { side: m[1] === 'right' ? 1 : -1, hingeX: Number(m[2]), length: Number(m[3]), ...heights, use };
  });
}

/**
 * 全車両の諸元が同じ項目を同じ順で持つようにそろえる（無い項目は undefined）。
 * 項目の組み合わせが車種ごとに違うと、毎ティック全車両の諸元を読む処理が遅い読み方になり、小数を読むたびに一時的な値も作られる。
 * @param specs 車種別の諸元
 * @returns 項目をそろえた諸元
 */
function alignSpecFields(specs: ReadonlyArray<readonly [string, object]>): Record<string, object> {
  const blank: Record<string, undefined> = {};
  for (const [, spec] of specs) for (const key of Object.keys(spec)) blank[key] = undefined;
  return Object.fromEntries(specs.map(([id, spec]) => [id, { ...blank, ...spec }]));
}

/**
 * 車両スペックの変換
 * JSON の色 "#rrggbb" を数値へ、無限大 (null) を Infinity へ戻し、ID を category として補う。
 * @param raw src/game/data/vehicles.json の内容
 * @returns 車両カテゴリ別スペック
 */
export function parseVehicleSpecs(raw: Record<string, Record<string, unknown>>): Record<VehicleCategory, VehicleSpec> {
  const specs = Object.entries(raw).map(([id, spec]) => {
    const color = spec.colorHex;
    if (typeof color !== 'string' || !HEX_COLOR.test(color)) {
      throw new Error(`vehicles/${id}: colorHex は "#rrggbb" 形式で指定してください: ${String(color)}`);
    }
    const parsed = {
      ...restoreInfinity(spec),
      category: id,
      colorHex: Number.parseInt(color.slice(1), 16),
      ...(spec.music === undefined ? {} : { music: parseVehicleMusic(id, spec.music) }),
      ...(spec.doors === undefined ? {} : { doors: parseVehicleDoors(id, spec.doors) }),
    };
    return [id, parsed] as const;
  });
  return alignSpecFields(specs) as Record<VehicleCategory, VehicleSpec>;
}

/**
 * 武器スペックの変換
 * JSON で表せない無制限の弾数 (null) を Infinity へ戻し、ID を補う。
 * @param raw src/game/data/weapons.json の内容
 * @returns 武器別スペック
 */
export function parseWeaponSpecs(raw: Record<string, Record<string, unknown>>): Record<WeaponId, WeaponSpec> {
  const out: Record<string, WeaponSpec> = {};
  for (const [id, spec] of Object.entries(raw)) {
    out[id] = { ...restoreInfinity(spec), id } as unknown as WeaponSpec;
  }
  return out as Record<WeaponId, WeaponSpec>;
}

/** プレイヤー基本パラメータ */
export interface PlayerConfig {
  /** 最大体力 */
  maxHp: number;
  /** 最大アーマー値 */
  maxArmor: number;
  /** 通常歩行速度 [m/s] */
  walkSpeed: number;
  /** ダッシュ時の走行速度 [m/s] */
  sprintSpeed: number;
  /** 死亡からリスポーンまでの待機時間 [秒] */
  respawnWaitSec: number;
  /** リスポーン直後の無敵時間 [秒] */
  respawnInvulnSec: number;
  /** マップ1タイルの世界座標上の長さ [m] */
  tileSizeMeters: number;
}

/** 犯罪行為ごとの手配スコア加算重み */
export interface CrimeScoreWeights {
  civilianKill: number;
  civilianVehicleExplode: number;
  copKill: number;
  policeCarExplode: number;
  swatKill: number;
  swatVehicleExplode: number;
  agentKill: number;
  agentVehicleExplode: number;
  militaryKill: number;
  militaryVehicleExplode: number;
}

/**
 * 爆発クラス別仕様（1ブロック = 4.0m 基準）
 * - radiusMeters: 爆風ダメージ・衝撃が及ぶ半径 [m]
 * - hasRing: 衝撃波リングエフェクトを表示するか
 * - shakeAmplitude: カメラシェイクの最大振幅
 * - shakeDurationSec: カメラシェイクの持続時間 [秒]
 */
export const EXPLOSION_SPECS = gameData.EXPLOSION_SPECS as Record<ExplosionClass, ExplosionClassSpec>;

/** マップ上に同時配置できる固定駐車車両の上限台数 */
export const MAX_PARKED_CARS: number = gameData.MAX_PARKED_CARS;

/** プレイヤーの可視範囲半径 [m]（NPCスポーン・デスポーン判定の基準距離） */
export const PLAYER_VISIBILITY_RADIUS: number = gameData.PLAYER_VISIBILITY_RADIUS;

/** プレイヤー基本パラメータ */
export const PLAYER_CONFIG: Readonly<PlayerConfig> = gameData.PLAYER_CONFIG;

/**
 * 徒歩武器マスターデータ
 * - damage: 1発（1ペレット）あたりの基本ダメージ
 * - pellets: 1回の発射で飛ぶ弾数（ショットガン等は複数）
 * - fireIntervalSec: 連射間隔 [秒]
 * - rangeMeters: 最大射程 [m]
 * - pickupAmmo: アイテム拾得時の補充弾数（JSON の null は無制限）
 * - maxAmmo: 所持上限弾数（JSON の null は無制限）
 * - explosionRadius: 着弾/起爆時の爆発半径 [m]（0なら非爆発）
 * - isThrowable: 投擲武器か（手榴弾・火炎瓶）
 * - appliesBurn: 命中・着弾時に延焼状態にするか
 * - isSilenced: 消音武器か（発砲時の周囲NPC警戒を抑える）
 * - isElectro: 電撃武器か（複数ターゲットへの分岐放電）
 */
export const WEAPONS = parseWeaponSpecs(weaponsData);

/**
 * 車両カテゴリ別スペック定義
 * - maxSpeed: プレイヤー運転時の最高速度 [m/s]
 * - aiMaxSpeed: AI運転時の最高速度補正 [m/s]（任意）
 * - accel: 加速度 [m/s^2]
 * - turnRate: 旋回角速度 [rad/s]
 * - maxHp: 車体最大耐久値
 * - massRatio: 衝突時の質量比（大きいほど押し出しに強い）
 * - rearEndStability: 後輪の横滑り抑制係数
 * - brakeFriction: 通常ブレーキの減速摩擦係数
 * - handbrakeSlide: ハンドブレーキ時のスライド係数
 * - skidThreshold: タイヤ痕（スキッドマーク）が発生する横滑り閾値
 * - antiStrength: スピン・横転に対する復元力係数
 * - colorHex: 車体代表色 (16進数RGB。JSON では "#rrggbb")
 * - widthMeters / lengthMeters / heightMeters: 車体寸法（幅・全長・全高 [m]。物理判定に使用）
 * - specialAction: 車両固有アクション種別
 * - isLawEnforcement: 警察・軍など法執行機関車両フラグ
 */
export const VEHICLES = parseVehicleSpecs(vehiclesData);

/** 犯罪行為ごとの手配スコア加算重み */
export const CRIME_SCORE_WEIGHTS: Readonly<CrimeScoreWeights> = gameData.CRIME_SCORE_WEIGHTS;

/**
 * 警戒レベル（手配度 Lv.1〜Lv.6）別の仕様定義
 * - level: 警戒レベル (1〜6)
 * - crimeScoreThreshold: 当該レベルに到達するために必要な累積犯罪スコア
 * - maxPoliceCars: 同時に追跡に出動できる警察/軍車両の上限台数
 * - cooldownSec: 視界外での自然解除タイマー [秒]（0 の場合は自然解除なし）
 * - deployVehicles: 出動する車両カテゴリ一覧
 * - hasRoadblock: 進行方向先へのロードブロック展開を行うか
 * - arrestAllowed: 徒歩プレイヤーへの逮捕試行を行うか（false なら即射殺）
 * - replacesPolice: 通常パトカーを置き換える上位部隊か（Lv.5エージェント/Lv.6軍隊）
 */
export const WANTED_LEVELS = gameData.WANTED_LEVELS as WantedLevelSpec[];

/** プレイヤー識別カラーパレット（参加順等に割り当て） */
export const PLAYER_COLORS: readonly string[] = gameData.PLAYER_COLORS;
