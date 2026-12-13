/**
 * ヘッドライトの点灯状態（visual_update_daytime_tokyo_spec §10.4）
 *
 * - 状態は OFF・スモール・ロービーム・ハイビーム
 * - 運転者がいない車両は OFF。乗っている車両は夕方（16:30）〜朝 8:00 がロービーム、それ以外はスモール
 * - クラクション中、半分の車両（番号のハッシュ）は 0.12 秒ごとにハイビームと元の状態を交互にする（パッシング）
 * 毎フレーム呼ぶので割り当てをしない。
 */

/** 点灯状態 */
export type HeadlightMode = 'off' | 'small' | 'low' | 'high';

/** ロービームにする時刻 [時]（始まり・終わり。日をまたぐ） */
export const LOW_BEAM_HOURS: readonly [number, number] = [16.5, 8];
/** パッシングの切り替えの間隔 [s] */
export const HIGH_BEAM_FLASH_PERIOD = 0.12;
/** 開始時間「なし」の時刻（昼固定） */
const FIXED_NOON_HOURS = 12;

/** 状態ごとの見た目 */
export interface HeadlightLook {
  /** 前方の路面照射を置くか */
  head: boolean;
  /** 前方の路面照射の長さの倍率 */
  headLength: number;
  /** 前方の路面照射の横幅の倍率 */
  headWidth: number;
  /** 前方の路面照射の強さの倍率 */
  headGain: number;
  /** テールランプの路面の照り返しの強さ（0 = 置かない） */
  tail: number;
}

/** 状態ごとの見た目 */
export const HEADLIGHT_MODE_LOOK: Readonly<Record<HeadlightMode, Readonly<HeadlightLook>>> = {
  off: { head: false, headLength: 1, headWidth: 1, headGain: 1, tail: 0 },
  small: { head: true, headLength: 0.2, headWidth: 0.16, headGain: 0.15, tail: 0.5 },
  low: { head: true, headLength: 1, headWidth: 0.75, headGain: 1, tail: 1 },
  high: { head: true, headLength: 1.6, headWidth: 0.85, headGain: 1.5, tail: 1 },
};

/** 点灯状態を決める車両 */
export interface HeadlightVehicle {
  /** 運転者（null = 乗っていない） */
  readonly driverId: string | null;
  /** ゲストが受け取った乗車中のフラグ */
  readonly lightsOccupied?: boolean;
  /** クラクション中か */
  readonly honking?: boolean;
  /** 番号（パッシングする車両を選ぶ） */
  readonly numericId?: number;
}

/**
 * 運転者が乗っているか
 * @param v 車両
 * @returns 乗っていれば true
 */
export function isVehicleOccupied(v: HeadlightVehicle): boolean {
  return v.driverId !== null || v.lightsOccupied === true;
}

/**
 * クラクションでパッシングする車両か（番号のハッシュで半分）
 * @param numericId 番号
 * @returns パッシングするなら true
 */
export function isHighBeamFlasher(numericId: number): boolean {
  const h = Math.sin(numericId * 91.7 + 3.1) * 43758.5453;
  return h - Math.floor(h) < 0.5;
}

/**
 * 時刻の基本の状態（ロービームかスモール）
 * @param hours 時刻 [時]（null = 開始時間「なし」の昼固定）
 * @returns 状態
 */
function baseMode(hours: number | null): HeadlightMode {
  const h = hours ?? FIXED_NOON_HOURS;
  return h >= LOW_BEAM_HOURS[0] || h < LOW_BEAM_HOURS[1] ? 'low' : 'small';
}

/**
 * ヘッドライトの点灯状態
 * @param v 車両
 * @param hours 時刻 [時]（null = 開始時間「なし」の昼固定）
 * @param timeSec 経過時間 [s]（パッシングの切り替え）
 * @returns 状態
 */
export function vehicleHeadlightMode(v: HeadlightVehicle, hours: number | null, timeSec: number): HeadlightMode {
  if (!isVehicleOccupied(v)) return 'off';
  if (v.honking && isHighBeamFlasher(v.numericId ?? 0) && Math.floor(timeSec / HIGH_BEAM_FLASH_PERIOD) % 2 === 0) {
    return 'high';
  }
  return baseMode(hours);
}
