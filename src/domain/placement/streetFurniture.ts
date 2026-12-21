/**
 * 大通り沿いの日本式の白い防護柵（ガードレール）の決定論的配置ロジック
 *
 * 街路樹は既存実装を使用するためここでは生成しない。
 * 歩道（streetLights の位置および進行方向）を基準に、歩道車道際へガードレールを配置する。
 * DOM / Three.js / Node.js API に依存しない。
 */

import { hash2i } from '../math/scalar';
import type { StreetLightPlacement } from './streetLights';

/** 日本式の白い防護柵（ガードレール）配置記述子 */
export interface GuardrailPlacement {
  /** 中心 X [m] */
  x: number;
  /** 中心 Y [m] */
  y: number;
  /** 足元の標高 [m] */
  z: number;
  /** 長手方向の角度 [rad] */
  angleRad: number;
  /** 長さ [m] */
  length: number;
}

/** ガードレールの長さ [m] */
const GUARDRAIL_LENGTH = 4.8;
/** 既存ガードレールとの最小中心間隔 [m] */
const GUARDRAIL_MIN_GAP_SQ = 4.6 * 4.6;

/**
 * 決定論的な 0..1 乱数を返す
 * @param a 入力 A
 * @param b 入力 B
 * @param salt 用途ソルト
 * @returns 0 以上 1 未満
 */
function hash01(a: number, b: number, salt: number): number {
  return hash2i(a, b, salt, 0x27d4eb2f, 0x165667b1, 15);
}

/**
 * ガードレールの中心と両端が歩道内に収まるか判定する
 * @param gx 中心 X [m]
 * @param gy 中心 Y [m]
 * @param tx 道路沿い単位ベクトル X
 * @param ty 道路沿い単位ベクトル Y
 * @param halfLen 半長 [m]
 * @param isSidewalk 歩道判定関数
 * @returns 全点が歩道内（または判定関数未指定）なら true
 */
function fitsOnSidewalk(
  gx: number,
  gy: number,
  tx: number,
  ty: number,
  halfLen: number,
  isSidewalk: ((x: number, y: number) => boolean) | undefined,
): boolean {
  if (!isSidewalk) return true;
  return (
    isSidewalk(gx, gy) &&
    isSidewalk(gx - tx * halfLen, gy - ty * halfLen) &&
    isSidewalk(gx + tx * halfLen, gy + ty * halfLen)
  );
}

/**
 * 既存配置と近すぎる位置でないか確認する
 * @param gx 候補中心 X [m]
 * @param gy 候補中心 Y [m]
 * @param existing 配置済みガードレール配列
 * @returns 重複していれば true
 */
function overlapsExisting(gx: number, gy: number, existing: ReadonlyArray<GuardrailPlacement>): boolean {
  for (const g of existing) {
    const dx = g.x - gx;
    const dy = g.y - gy;
    if (dx * dx + dy * dy < GUARDRAIL_MIN_GAP_SQ) return true;
  }
  return false;
}

/**
 * 街灯 1 本に対応するガードレール候補を追加する（前後 4 区間を検査して歩道際へ連続配置）
 * @param light 街灯配置
 * @param h 決定論的ハッシュ値
 * @param groundAt 地面の高さ取得関数
 * @param isSidewalk 歩道判定関数
 * @param out 出力配列
 */
function maybeAddGuardrail(
  light: StreetLightPlacement,
  h: number,
  groundAt: (x: number, y: number) => number,
  isSidewalk: ((x: number, y: number) => boolean) | undefined,
  out: GuardrailPlacement[],
): void {
  if (h <= 0.08) return;
  const nx = Math.cos(light.angle);
  const ny = Math.sin(light.angle);
  const tx = -ny;
  const ty = nx;
  const angleRad = Math.atan2(ty, tx);
  const halfLen = GUARDRAIL_LENGTH * 0.5;
  for (const offset of [-8.4, -3.2, 3.2, 8.4]) {
    const gx = light.x + tx * offset + nx * 0.2;
    const gy = light.y + ty * offset + ny * 0.2;
    if (!fitsOnSidewalk(gx, gy, tx, ty, halfLen, isSidewalk)) continue;
    if (overlapsExisting(gx, gy, out)) continue;
    out.push({
      x: gx,
      y: gy,
      z: groundAt(gx, gy),
      angleRad,
      length: GUARDRAIL_LENGTH,
    });
  }
}

/**
 * 街灯の配置に沿って、歩道の車道際に白い防護柵を決定論的に配置する
 * @param streetLights 道路沿いの街灯配置配列
 * @param groundAt 地面の高さ取得関数
 * @param isSidewalk 歩道判定関数（省略時は判定をスキップ）
 * @returns ガードレール配置配列
 */
export function planGuardrails(
  streetLights: ReadonlyArray<StreetLightPlacement>,
  groundAt: (x: number, y: number) => number,
  isSidewalk?: (x: number, y: number) => boolean,
): GuardrailPlacement[] {
  const guardrails: GuardrailPlacement[] = [];
  for (let i = 0; i < streetLights.length; i++) {
    const light = streetLights[i];
    const h = hash01(Math.round(light.x * 10), Math.round(light.y * 10), i + 7);
    maybeAddGuardrail(light, h, groundAt, isSidewalk, guardrails);
  }
  return guardrails;
}
