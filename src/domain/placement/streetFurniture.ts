/**
 * 大通り沿いの日本式の白い防護柵（ガードレール）の決定論的配置ロジック
 *
 * 街路樹は既存実装を使用するためここでは生成しない。
 * 歩道（streetLights の位置および進行方向）を基準に、歩道車道際へガードレールを配置する。
 * DOM / Three.js / Node.js API に依存しない。
 */

import { hash2i } from '../math/scalar';
import { pointAtDistance, polylineLength, shiftAlongTangent, type Vec2 } from '../road/centerline';
import type { StreetLightPlacement } from './streetLights';

/** 日本式の白い防護柵（ガードレール）配置記述子 */
export interface GuardrailPlacement {
  /** 中心 X [m] */
  x: number;
  /** 中心 Y [m] */
  y: number;
  /** 中心の足元の標高 [m] */
  z: number;
  /** 長手方向の勾配（角度の向きへ水平に 1m 進むごとの標高差 [m]） */
  slope: number;
  /** 長手方向の角度 [rad] */
  angleRad: number;
  /** 水平に測った長さ [m] */
  length: number;
}

/** ガードレールの長さ [m] */
const GUARDRAIL_LENGTH = 4.8;
/** 既存ガードレールとの最小中心間隔（柵の長さに対する比。4.8m の柵で 4.6m） */
const GUARDRAIL_MIN_GAP_RATIO = 4.6 / GUARDRAIL_LENGTH;
/** 街灯から柵の中心までの、道路に沿った距離 [m] */
const GUARDRAIL_OFFSETS = [-8.4, -3.2, 3.2, 8.4] as const;
/** 街灯の柱から車道側へ寄せる距離 [m] */
const GUARDRAIL_CURB_SHIFT = 0.2;
/** まっすぐな柵と縁石の線との、許すずれ [m]。これを超えるカーブでは柵を短く分ける */
const GUARDRAIL_MAX_SAGITTA = 0.05;
/** 勾配の変わり目で 1 本分を分ける数の上限（1 枚 1.2m = 支柱 1 本分） */
const GUARDRAIL_MAX_SLOPE_PIECES = 4;

/** 道路の線（交差点を除いた中心線。無ければ街灯の前をまっすぐな道とみなす） */
export type RoadLineLookup = (edgeId: string) => Vec2[] | undefined;

/** 既存の柵との間隔を比べるときの、計算誤差の余裕 [m²] */
const GUARDRAIL_GAP_EPSILON = 1e-6;

/** 縁石に沿った線（街灯からの距離 [m] → 位置） */
type CurbLine = (distance: number) => Vec2;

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
 * @param g ガードレール
 * @param isSidewalk 歩道判定関数
 * @returns 全点が歩道内なら true
 */
function fitsOnSidewalk(g: GuardrailPlacement, isSidewalk: (x: number, y: number) => boolean): boolean {
  const [dx, dy] = [Math.cos(g.angleRad) * g.length * 0.5, Math.sin(g.angleRad) * g.length * 0.5];
  return isSidewalk(g.x, g.y) && isSidewalk(g.x - dx, g.y - dy) && isSidewalk(g.x + dx, g.y + dy);
}

/**
 * 街灯の前を通る、縁石に沿った線を作る
 * @param light 街灯
 * @param lineOf 道路の線の取得関数
 * @returns 縁石に沿った線（街灯の進行方向の左手を正とする）
 */
function curbLineOf(light: StreetLightPlacement, lineOf: RoadLineLookup | undefined): CurbLine {
  const [nx, ny] = [Math.cos(light.angle), Math.sin(light.angle)];
  const curb: Vec2 = [light.x + nx * GUARDRAIL_CURB_SHIFT, light.y + ny * GUARDRAIL_CURB_SHIFT];
  const pts = lineOf?.(light.edgeId);
  if (!pts || pts.length < 2) return (d) => [curb[0] - ny * d, curb[1] + nx * d];
  const total = polylineLength(pts);
  const { point, tangent } = pointAtDistance(pts, light.along);
  const side = (curb[1] - point[1]) * tangent[0] - (curb[0] - point[0]) * tangent[1];
  const forward = Math.sign(tangent[1] * nx - tangent[0] * ny);
  return (d) => {
    const s = light.along + d * forward;
    const inside = Math.min(total, Math.max(0, s));
    // 端より先は、端の向きのまままっすぐ延ばす
    return shiftAlongTangent(pointAtDistance(pts, inside), s - inside, side);
  };
}

/**
 * 長さを 1µm 単位に丸める（まっすぐな柵の長さを、計算誤差なしで 4.8m にする）
 * @param length 長さ [m]
 * @returns 丸めた長さ [m]
 */
function roundLength(length: number): number {
  return Math.round(length * 1e6) / 1e6;
}

/**
 * 勾配の変わり目（坂の頂上・谷）で、柵が地面から離れないために必要な枚数を求める
 * @param curb 縁石に沿った線
 * @param start 街灯から柵の端までの距離 [m]
 * @param groundAt 地面の高さ取得関数
 * @returns 枚数（一定の勾配なら 1）
 */
function slopePieceCount(curb: CurbLine, start: number, groundAt: (x: number, y: number) => number): number {
  const [z0, z1, z2, z3, z4] = [0, 0.25, 0.5, 0.75, 1].map((t) => groundAt(...curb(start + GUARDRAIL_LENGTH * t)));
  const gap = Math.max(...[z1, z2, z3].map((z, i) => Math.abs(z - z0 - ((z4 - z0) * (i + 1)) / 4)));
  return Math.min(GUARDRAIL_MAX_SLOPE_PIECES, Math.max(1, Math.ceil(gap / GUARDRAIL_MAX_SAGITTA)));
}

/**
 * 1 本分の範囲に、縁石の線と地面から離れないよう必要な数だけ分けた柵を、両端を地面に乗せて並べる
 * @param curb 縁石に沿った線
 * @param offset 街灯から中心までの距離 [m]
 * @param groundAt 地面の高さ取得関数
 * @returns 柵（まっすぐなら 1 枚）
 */
function railPieces(curb: CurbLine, offset: number, groundAt: (x: number, y: number) => number): GuardrailPlacement[] {
  const start = offset - GUARDRAIL_LENGTH * 0.5;
  const [a, m, b] = [start, offset, start + GUARDRAIL_LENGTH].map(curb);
  const sagitta = Math.hypot(m[0] - (a[0] + b[0]) / 2, m[1] - (a[1] + b[1]) / 2);
  const curveCount = Math.ceil(Math.sqrt(sagitta / GUARDRAIL_MAX_SAGITTA));
  const count = Math.max(curveCount, slopePieceCount(curb, start, groundAt));
  return Array.from({ length: count }, (_, i) => {
    const p = curb(start + (GUARDRAIL_LENGTH * i) / count);
    const q = curb(start + (GUARDRAIL_LENGTH * (i + 1)) / count);
    const [x, y] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const [zp, zq] = [groundAt(...p), groundAt(...q)];
    const length = Math.hypot(dx, dy);
    return {
      x,
      y,
      z: (zp + zq) / 2,
      slope: (zq - zp) / length,
      angleRad: Math.atan2(dy, dx),
      length: roundLength(length),
    };
  });
}

/**
 * 既存配置と近すぎる位置でないか確認する
 * @param g 候補
 * @param existing 配置済みガードレール配列
 * @returns 重複していれば true
 */
function overlapsExisting(g: GuardrailPlacement, existing: ReadonlyArray<GuardrailPlacement>): boolean {
  return existing.some((e) => {
    const gap = ((g.length + e.length) / 2) * GUARDRAIL_MIN_GAP_RATIO;
    return (e.x - g.x) ** 2 + (e.y - g.y) ** 2 < gap * gap - GUARDRAIL_GAP_EPSILON;
  });
}

/**
 * 街灯 1 本に対応するガードレールを追加する（前後 4 区間を検査して歩道際へ連続配置）
 * @param curb 縁石に沿った線
 * @param groundAt 地面の高さ取得関数
 * @param isSidewalk 歩道判定関数
 * @param out 出力配列
 */
function addGuardrails(
  curb: CurbLine,
  groundAt: (x: number, y: number) => number,
  isSidewalk: ((x: number, y: number) => boolean) | undefined,
  out: GuardrailPlacement[],
): void {
  for (const offset of GUARDRAIL_OFFSETS) {
    const pieces = railPieces(curb, offset, groundAt);
    if (isSidewalk && !pieces.every((g) => fitsOnSidewalk(g, isSidewalk))) continue;
    if (pieces.some((g) => overlapsExisting(g, out))) continue;
    out.push(...pieces);
  }
}

/**
 * 街灯の配置に沿って、歩道の車道際に白い防護柵を決定論的に配置する（カーブでは縁石の線に沿って短く分ける）
 * @param streetLights 道路沿いの街灯配置配列
 * @param groundAt 地面の高さ取得関数
 * @param isSidewalk 歩道判定関数（省略時は判定をスキップ）
 * @param lineOf 道路の線の取得関数（省略時はまっすぐな道とみなす）
 * @returns ガードレール配置配列
 */
export function planGuardrails(
  streetLights: ReadonlyArray<StreetLightPlacement>,
  groundAt: (x: number, y: number) => number,
  isSidewalk?: (x: number, y: number) => boolean,
  lineOf?: RoadLineLookup,
): GuardrailPlacement[] {
  const guardrails: GuardrailPlacement[] = [];
  for (let i = 0; i < streetLights.length; i++) {
    const light = streetLights[i];
    const h = hash01(Math.round(light.x * 10), Math.round(light.y * 10), i + 7);
    if (h > 0.08) addGuardrails(curbLineOf(light, lineOf), groundAt, isSidewalk, guardrails);
  }
  return guardrails;
}
