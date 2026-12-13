import * as THREE from 'three';

/** スタックの表示サイズ [m] */
export interface StackDisplaySize {
  widthMeters: number;
  lengthMeters: number;
  heightMeters: number;
}

/** 回転灯の点灯パターン（日本式の赤一色。点滅 / 回転） */
export type SirenPattern = 'flash' | 'rotate';

/** 灯火の範囲（中心と大きさ。描画枠に対する割合。アセットパイプラインが 4面図と灯火マスクから求める） */
export interface VehicleLightAnchor {
  /** 中心: 前方 +0.5 〜 後方 -0.5 */
  forward: number;
  /** 中心: 右側 +0.5 〜 左側 -0.5 */
  right: number;
  /** 中心: 接地 0 〜 上端 1 */
  up: number;
  /** 大きさ（全長・幅・高さに対する割合） */
  length: number;
  width: number;
  height: number;
  /** 回転灯の点灯パターン */
  pattern?: SirenPattern;
}

/** 車両の灯火の範囲（atlas メタの lights） */
export interface VehicleLights {
  head: VehicleLightAnchor[];
  tail: VehicleLightAnchor[];
  siren: VehicleLightAnchor[];
}

/** 車両グループのローカル座標での灯 1 つ（size は x: 全長方向・y: 高さ・z: 幅方向 [m]） */
export interface VehicleLightPlacement {
  position: THREE.Vector3;
  size: THREE.Vector3;
  pattern: SirenPattern;
}

/** 車両グループのローカル座標での灯火 */
export interface VehicleLightLayout {
  head: VehicleLightPlacement[];
  tail: VehicleLightPlacement[];
  siren: VehicleLightPlacement[];
}

/** メタに灯火の範囲が無い場合（描画枠に対する割合。回転灯は屋根の上に載せる） */
const FALLBACK_LAMP = { length: 0.03, width: 0.15, height: 0.08 };
const FALLBACK_SIREN_HEIGHT = 0.1;
const FALLBACK_LIGHTS: VehicleLights = {
  head: [
    { forward: 0.5, right: 0.3, up: 0.35, ...FALLBACK_LAMP },
    { forward: 0.5, right: -0.3, up: 0.35, ...FALLBACK_LAMP },
  ],
  tail: [
    { forward: -0.5, right: 0.3, up: 0.35, ...FALLBACK_LAMP },
    { forward: -0.5, right: -0.3, up: 0.35, ...FALLBACK_LAMP },
  ],
  siren: [
    {
      forward: 0,
      right: 0,
      up: 1 + FALLBACK_SIREN_HEIGHT / 2,
      length: 0.1,
      width: 0.35,
      height: FALLBACK_SIREN_HEIGHT,
      pattern: 'flash',
    },
  ],
};

/**
 * 灯火のローカル配置
 * 灯火の範囲（描画枠に対する割合）に車両の表示サイズを掛け、車両グループのローカル座標（+X 前方・+Y 上・+Z 右側）へ置く。
 * 物理寸法ではなく表示サイズを使い、描かれている車体の灯と一致させるため。
 * @param lights atlas メタの灯火の範囲（無ければ表示サイズの前面・後面・屋根の中央）
 * @param size 表示サイズ [m]
 * @param yBase 積層の最下層の高さ [m]
 * @returns ローカル配置
 */
export function resolveVehicleLightLayout(
  lights: VehicleLights | undefined,
  size: StackDisplaySize,
  yBase: number,
): VehicleLightLayout {
  const src = lights ?? FALLBACK_LIGHTS;
  /**
   * アンカー定義を車両ローカル座標の配置へ変換する
   * @param a ライトアンカー定義
   * @returns 配置情報
   */
  const place = (a: VehicleLightAnchor): VehicleLightPlacement => ({
    position: new THREE.Vector3(
      a.forward * size.lengthMeters,
      yBase + a.up * size.heightMeters,
      a.right * size.widthMeters,
    ),
    size: new THREE.Vector3(a.length * size.lengthMeters, a.height * size.heightMeters, a.width * size.widthMeters),
    pattern: a.pattern ?? 'flash',
  });
  return { head: src.head.map(place), tail: src.tail.map(place), siren: src.siren.map(place) };
}

/** 回転灯の点灯色（赤）・消灯色（暗い赤）・ピーク時の白熱した中心色 */
export const SIREN_ON_COLOR = 0xff1a1a;
export const SIREN_OFF_COLOR = 0x4a0b0b;
export const SIREN_HOT_COLOR = 0xff9a8a;
/**
 * 点滅タイプ（日本の LED 警光灯のダブルフラッシュ）: 周期 [秒] と、周期内の点灯区間（周期に対する割合）
 * 各半周期の頭で 2 回点灯し（0〜72ms・132〜204ms）、奇数番目の灯は半周期ずらして左右交互に点灯させる。
 */
const FLASH_PERIOD_SEC = 0.6;
const FLASH_ON_WINDOWS: ReadonlyArray<[number, number]> = [
  [0, 0.12],
  [0.22, 0.34],
];
/** 回転タイプ（反射鏡式回転灯）: 1 秒あたりの回転数（毎分 132 回） */
const ROTATE_HZ = 2.2;
/** フレアの鋭さ（光束がカメラを向いた瞬間だけ強く光らせる指数） */
const FLARE_SHARPNESS = 8;

/** 回転灯の 1 フレームの状態 */
export interface SirenState {
  /** 灯の色 */
  color: number;
  /** 光の帯の向き [rad]（回転タイプ） */
  beamAngle: number;
  /** 光の帯を表示するか */
  beamVisible: boolean;
  /** 発光の強さ 0..1（消灯・停止中は 0） */
  intensity: number;
}

/**
 * 回転灯の状態（日本式の赤一色）
 * 点滅タイプは 0.6 秒周期のダブルフラッシュ（左右交互）、回転タイプは常時点灯で光の帯が毎秒 2.2 回転する。
 * 複数灯は 1 灯ごとに位相を半周期ずらす。作動していなければ消灯。
 * @param pattern 点灯パターン
 * @param index 車両内での灯の番号
 * @param timeSec ワールド経過秒
 * @param active サイレン作動中か
 * @returns 色・光の帯・発光の強さ
 */
export function computeSirenState(pattern: SirenPattern, index: number, timeSec: number, active: boolean): SirenState {
  if (!active) return { color: SIREN_OFF_COLOR, beamAngle: 0, beamVisible: false, intensity: 0 };
  if (pattern === 'rotate') {
    return {
      color: SIREN_ON_COLOR,
      beamAngle: timeSec * ROTATE_HZ * Math.PI * 2 + index * Math.PI,
      beamVisible: true,
      intensity: 1,
    };
  }
  const phase = (((timeSec / FLASH_PERIOD_SEC + index * 0.5) % 1) + 1) % 1;
  const lit = FLASH_ON_WINDOWS.some(([a, b]) => phase >= a && phase < b);
  return { color: lit ? SIREN_ON_COLOR : SIREN_OFF_COLOR, beamAngle: 0, beamVisible: lit, intensity: lit ? 1 : 0 };
}

/**
 * 回転灯の光束がカメラ側（南 = +Z）を向いている度合い（フレアの強さ）
 * 光束は灯の局所 +X と -X の 2 本で、rotation.y = θ のとき (cos θ, 0, -sin θ) を向くため、|sin θ| が 1 で正対する。
 * @param worldBeamYaw 光束のワールドでの回転角 [rad]（車両の向き + 光束角）
 * @returns 0..1（正対で 1、横向きで 0）
 */
export function computeSirenFlare(worldBeamYaw: number): number {
  return Math.abs(Math.sin(worldBeamYaw)) ** FLARE_SHARPNESS;
}
