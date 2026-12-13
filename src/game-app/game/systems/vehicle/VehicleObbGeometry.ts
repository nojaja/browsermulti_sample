import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../WorldTypes';

export const VEHICLE_WRECK_DURATION_SEC = 20.0;

export type VehicleDamageStage = 0 | 1 | 2 | 3 | 4 | 5;

export interface VehicleObbContact {
  hit: boolean;
  nx: number;
  ny: number;
  damageNx: number;
  damageNy: number;
  penetration: number;
  surfaceDist: number;
}

export interface VehicleObbObbCollision {
  hit: boolean;
  nx: number;
  ny: number;
  penetration: number;
  contactX: number;
  contactY: number;
}

/** 車両OBB判定の対象アクター情報 */
export type VehicleObbTarget = Pick<VehicleActor, 'x' | 'y' | 'angle' | 'category'>;

/**
 * 車両OBB内部めり込み時のローカル法線・貫通深度算出。
 * 円中心がOBB内部にある場合、最短脱出軸のローカル法線と貫通量およびダメージ法線を返す。
 * computeVehicleObbContact の分岐を減らし冗長な代入を排除するため切り出している。
 * @param localX 車両ローカルX座標
 * @param localY 車両ローカルY座標
 * @param halfL 車両半長
 * @param halfW 車両半幅
 * @param radius 接触円の半径
 * @returns ローカル法線・ダメージ法線・貫通深度
 */
function computeInteriorObbContact(
  localX: number,
  localY: number,
  halfL: number,
  halfW: number,
  radius: number,
): { lnx: number; lny: number; dmgLnx: number; dmgLny: number; penetration: number } {
  const penX = halfL - Math.abs(localX);
  const penY = halfW - Math.abs(localY);
  let lnx = 0;
  let lny = 0;
  let penetration: number;
  if (penX < penY) {
    lnx = localX >= 0 ? 1 : -1;
    penetration = penX + radius;
  } else {
    lny = localY >= 0 ? 1 : -1;
    penetration = penY + radius;
  }

  const ex = localX / Math.max(0.1, halfL);
  const ey = localY / Math.max(0.1, halfW);
  const eLen = Math.hypot(ex, ey);
  const dmgLnx = eLen > 1e-5 ? ex / eLen : lnx;
  const dmgLny = eLen > 1e-5 ? ey / eLen : lny;
  return { lnx, lny, dmgLnx, dmgLny, penetration };
}

let tmpObbHalfL = 0;
let tmpObbHalfW = 0;
let tmpObbLocalX = 0;
let tmpObbLocalY = 0;
let tmpObbRx = 0;
let tmpObbRy = 0;
let tmpObbCosA = 1;
let tmpObbSinA = 0;

/**
 * 点 (x, y) を車両 OBB のローカル座標系へ変換し、最近接表面からのオフセットをモジュール一時変数へ格納する。
 * @param x 円中心 X 座標
 * @param y 円中心 Y 座標
 * @param v 判定対象の車両 OBB 情報
 */
function computeVehicleObbLocal(x: number, y: number, v: VehicleObbTarget): void {
  const spec = VEHICLES[v.category];
  tmpObbHalfL = spec.lengthMeters * 0.5;
  tmpObbHalfW = spec.widthMeters * 0.5;
  const dx = x - v.x;
  const dy = y - v.y;
  tmpObbCosA = Math.cos(v.angle);
  tmpObbSinA = Math.sin(v.angle);
  tmpObbLocalX = dx * tmpObbCosA + dy * tmpObbSinA;
  tmpObbLocalY = -dx * tmpObbSinA + dy * tmpObbCosA;
  tmpObbRx = tmpObbLocalX - Math.max(-tmpObbHalfL, Math.min(tmpObbHalfL, tmpObbLocalX));
  tmpObbRy = tmpObbLocalY - Math.max(-tmpObbHalfW, Math.min(tmpObbHalfW, tmpObbLocalY));
}

/**
 * 円中心と車両 OBB 表面の距離が指定閾値以下かをアロケーションなしで判定する。
 * @param x 円中心 X 座標
 * @param y 円中心 Y 座標
 * @param v 判定対象の車両 OBB 情報
 * @param maxSurfaceDist 許容する表面距離の上限
 * @returns 表面距離が maxSurfaceDist 以下なら true
 */
export function isVehicleObbWithinDist(x: number, y: number, v: VehicleObbTarget, maxSurfaceDist: number): boolean {
  computeVehicleObbLocal(x, y, v);
  return tmpObbRx * tmpObbRx + tmpObbRy * tmpObbRy <= maxSurfaceDist * maxSurfaceDist;
}

/**
 * 車両の有向境界ボックス(OBB)と円(歩行者/プレイヤー)の接触・外向き法線・表面距離を算出する。
 * 車両と徒歩アクターの押し出しおよび轢殺時の衝突角度・威力計算に利用するため。
 * @param x 円中心X座標
 * @param y 円中心Y座標
 * @param radius 円の半径
 * @param v 判定対象の車両OBB情報
 * @returns 接触判定結果（法線・貫通量・表面距離）
 */
export function computeVehicleObbContact(x: number, y: number, radius: number, v: VehicleObbTarget): VehicleObbContact {
  computeVehicleObbLocal(x, y, v);
  const surfaceDist = Math.hypot(tmpObbRx, tmpObbRy);

  let lnx = 0;
  let lny = 0;
  let dmgLnx = 0;
  let dmgLny = 0;
  let penetration = 0;
  const hit = surfaceDist < radius;

  if (surfaceDist > 1e-5) {
    lnx = tmpObbRx / surfaceDist;
    lny = tmpObbRy / surfaceDist;
    dmgLnx = lnx;
    dmgLny = lny;
    if (hit) penetration = radius - surfaceDist;
  } else if (hit) {
    const interior = computeInteriorObbContact(tmpObbLocalX, tmpObbLocalY, tmpObbHalfL, tmpObbHalfW, radius);
    lnx = interior.lnx;
    lny = interior.lny;
    dmgLnx = interior.dmgLnx;
    dmgLny = interior.dmgLny;
    penetration = interior.penetration;
  }

  return {
    hit,
    nx: lnx * tmpObbCosA - lny * tmpObbSinA,
    ny: lnx * tmpObbSinA + lny * tmpObbCosA,
    damageNx: dmgLnx * tmpObbCosA - dmgLny * tmpObbSinA,
    damageNy: dmgLnx * tmpObbSinA + dmgLny * tmpObbCosA,
    penetration,
    surfaceDist,
  };
}

interface ObbSatAxes {
  dx: number;
  dy: number;
  a0x: number;
  a0y: number;
  a1x: number;
  a1y: number;
  b0x: number;
  b0y: number;
  b1x: number;
  b1y: number;
  halfLA: number;
  halfWA: number;
  halfLB: number;
  halfWB: number;
}

/**
 * 単一SAT軸上のOBB重なり量算出。
 * 指定軸に対する車両A・Bの投影半径と中心間距離から貫通量および法線候補を返す。
 * evaluateObbSatAxes の認知的複雑度を10以下に抑えるため切り出している。
 * @param ux 分離軸X
 * @param uy 分離軸Y
 * @param g OBB形状・軸パラメータ
 * @returns 貫通量と法線候補（分離している場合は null）
 */
function computeSingleSatAxisOverlap(
  ux: number,
  uy: number,
  g: ObbSatAxes,
): { overlap: number; nx: number; ny: number } | null {
  const rA = Math.abs(ux * g.a0x + uy * g.a0y) * g.halfLA + Math.abs(ux * g.a1x + uy * g.a1y) * g.halfWA;
  const rB = Math.abs(ux * g.b0x + uy * g.b0y) * g.halfLB + Math.abs(ux * g.b1x + uy * g.b1y) * g.halfWB;
  const overlap = rA + rB - Math.abs(g.dx * ux + g.dy * uy);
  if (overlap <= 0) return null;

  const sign = g.dx * ux + g.dy * uy >= 0 ? 1 : -1;
  return { overlap, nx: ux * sign, ny: uy * sign };
}

/**
 * 2車両OBB間のSAT分離軸評価。
 * 4本の分離軸候補を走査し、最小貫通量と法線、および相対速度に基づく接近法線を算出する。
 * computeVehicleObbObbCollision の認知的複雑度を10以下に抑えるため切り出している。
 * @param axes 分離軸候補配列
 * @param g OBB形状・軸パラメータ
 * @param relVx 相対速度X
 * @param relVy 相対速度Y
 * @returns 衝突有無と最小貫通法線（非衝突時は null）
 */
function evaluateObbSatAxes(
  axes: Array<[number, number]>,
  g: ObbSatAxes,
  relVx: number,
  relVy: number,
): { minOverlap: number; bestNx: number; bestNy: number } | null {
  let minOverlap = Infinity;
  let bestNx = 1;
  let bestNy = 0;
  let minApproachOverlap = Infinity;
  let bestApproachNx = 1;
  let bestApproachNy = 0;
  const hasRelVel = Math.hypot(relVx, relVy) > 0.5;

  for (const [ux, uy] of axes) {
    const res = computeSingleSatAxisOverlap(ux, uy, g);
    if (!res) return null;

    if (res.overlap < minOverlap) {
      minOverlap = res.overlap;
      bestNx = res.nx;
      bestNy = res.ny;
    }
    if (hasRelVel && relVx * res.nx + relVy * res.ny > 0.5 && res.overlap < minApproachOverlap) {
      minApproachOverlap = res.overlap;
      bestApproachNx = res.nx;
      bestApproachNy = res.ny;
    }
  }

  if (hasRelVel && minApproachOverlap <= minOverlap * 1.8) {
    return { minOverlap: minApproachOverlap, bestNx: bestApproachNx, bestNy: bestApproachNy };
  }
  return { minOverlap, bestNx, bestNy };
}

/**
 * OBB 4頂点座標の算出。
 * 中心座標とローカル軸・半長・半幅からワールド空間の4隅座標配列を返す。
 * computeVehicleObbObbCollision で接触候補点（support points）を抽出するために切り出している。
 * @param cx 中心X座標
 * @param cy 中心Y座標
 * @param ax 前方単位ベクトルX
 * @param ay 前方単位ベクトルY
 * @param sx 横方向単位ベクトルX
 * @param sy 横方向単位ベクトルY
 * @param halfL 半長
 * @param halfW 半幅
 * @returns 4頂点の座標配列
 */
function getObbCorners(
  cx: number,
  cy: number,
  ax: number,
  ay: number,
  sx: number,
  sy: number,
  halfL: number,
  halfW: number,
): Array<{ x: number; y: number }> {
  return [
    { x: cx + ax * halfL + sx * halfW, y: cy + ay * halfL + sy * halfW },
    { x: cx + ax * halfL - sx * halfW, y: cy + ay * halfL - sy * halfW },
    { x: cx - ax * halfL - sx * halfW, y: cy - ay * halfL - sy * halfW },
    { x: cx - ax * halfL + sx * halfW, y: cy - ay * halfL + sy * halfW },
  ];
}

/**
 * 侵入極値頂点（support points）の収集。
 * 法線方向への投影が極値付近にある頂点を抽出して配列へ追加する。
 * computeVehicleObbObbCollision の認知的複雑度を10以下に抑えるため切り出している。
 * @param corners 頂点配列
 * @param nx 法線X
 * @param ny 法線Y
 * @param sign 極値方向（+1 で最大値、-1 で最小値）
 * @param out 出力先配列
 */
function collectExtremeSupportPoints(
  corners: Array<{ x: number; y: number }>,
  nx: number,
  ny: number,
  sign: 1 | -1,
  out: Array<{ x: number; y: number }>,
): void {
  let extreme = -Infinity;
  for (const c of corners) {
    const d = (c.x * nx + c.y * ny) * sign;
    if (d > extreme) extreme = d;
  }
  for (const c of corners) {
    const d = (c.x * nx + c.y * ny) * sign;
    if (Math.abs(d - extreme) < 0.25) out.push(c);
  }
}

/**
 * 車両同士OBB衝突判定。
 * 2台の車両の有向境界ボックス(OBB)同士のSAT(分離軸定理)衝突判定を行い、
 * 最小貫通深度・衝突法線(a -> b)・侵入頂点群に基づく接触点を返す。
 * 車両間の正確な位置押し戻しと力積・トルク・衝突ダメージ位置を算出するため。
 * @param a 車両AのOBB情報
 * @param b 車両BのOBB情報
 * @param relVx 相対速度X成分
 * @param relVy 相対速度Y成分
 * @returns OBB同士の衝突判定結果
 */
export function computeVehicleObbObbCollision(
  a: VehicleObbTarget,
  b: VehicleObbTarget,
  relVx = 0,
  relVy = 0,
): VehicleObbObbCollision {
  const specA = VEHICLES[a.category];
  const specB = VEHICLES[b.category];
  const halfLA = specA.lengthMeters * 0.5;
  const halfWA = specA.widthMeters * 0.5;
  const halfLB = specB.lengthMeters * 0.5;
  const halfWB = specB.widthMeters * 0.5;

  const cosA = Math.cos(a.angle);
  const sinA = Math.sin(a.angle);
  const cosB = Math.cos(b.angle);
  const sinB = Math.sin(b.angle);

  const a0x = cosA;
  const a0y = sinA;
  const a1x = -sinA;
  const a1y = cosA;
  const b0x = cosB;
  const b0y = sinB;
  const b1x = -sinB;
  const b1y = cosB;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const axes: Array<[number, number]> = [
    [a0x, a0y],
    [a1x, a1y],
    [b0x, b0y],
    [b1x, b1y],
  ];

  const sat = evaluateObbSatAxes(
    axes,
    { dx, dy, a0x, a0y, a1x, a1y, b0x, b0y, b1x, b1y, halfLA, halfWA, halfLB, halfWB },
    relVx,
    relVy,
  );
  if (!sat) {
    return { hit: false, nx: 0, ny: 0, penetration: 0, contactX: 0, contactY: 0 };
  }

  const cornersA = getObbCorners(a.x, a.y, a0x, a0y, a1x, a1y, halfLA, halfWA);
  const cornersB = getObbCorners(b.x, b.y, b0x, b0y, b1x, b1y, halfLB, halfWB);
  const supportPoints: Array<{ x: number; y: number }> = [];
  collectExtremeSupportPoints(cornersA, sat.bestNx, sat.bestNy, 1, supportPoints);
  collectExtremeSupportPoints(cornersB, sat.bestNx, sat.bestNy, -1, supportPoints);

  let sumX = 0;
  let sumY = 0;
  for (const p of supportPoints) {
    sumX += p.x;
    sumY += p.y;
  }
  const count = Math.max(1, supportPoints.length);

  return {
    hit: true,
    nx: sat.bestNx,
    ny: sat.bestNy,
    penetration: sat.minOverlap,
    contactX: sumX / count,
    contactY: sumY / count,
  };
}

/**
 * 車両轢殺・衝突ダメージ算出。
 * 移動中の車両が歩行者/プレイヤーへ与える衝突ダメージを移動速度と衝突角度(法線内積)から算出する。
 * 静止中および進行していない方向(cosθ <= 0)への接触は 0 となる。
 * 車両の速度と質量に応じた自然な轢殺ダメージを計算するため。
 * @param v 車両の速度・カテゴリ情報
 * @param nx 車両から対象への衝突法線X
 * @param ny 車両から対象への衝突法線Y
 * @param isDownedOrStunned 対象がダウンまたはスタン中かどうか
 * @returns 算出された衝突ダメージ量
 */
export function computeVehiclePedestrianImpactDamage(
  v: Pick<VehicleActor, 'vx' | 'vy' | 'category'>,
  nx: number,
  ny: number,
  isDownedOrStunned: boolean,
): number {
  const speed = Math.hypot(v.vx, v.vy);
  if (speed <= 0.001) return 0;
  const impactSpeed = v.vx * nx + v.vy * ny;
  const minImpactSpeed = 2.5;
  if (impactSpeed <= minImpactSpeed) return 0;
  if (isDownedOrStunned) return 100;
  const spec = VEHICLES[v.category];
  const massFactor = Math.max(0.85, Math.min(1.4, Math.sqrt(spec.massRatio)));
  return (impactSpeed - minImpactSpeed) * 6.5 * massFactor;
}

/**
 * 車両ダメージ段階取得。
 * 仕様 3.1節に基づき、車両HPと状態から 5 段階の損傷ステージ (Stage 0〜5) を判定する。
 * 白煙・黒煙・炎上・爆発などの視覚演出と速度低下を段階的に制御するため。
 * @param v 判定対象の車両エンティティ
 * @returns 車両ダメージステージ（0〜5）
 */
export function getVehicleDamageStage(v: VehicleActor): VehicleDamageStage {
  if (v.exploded) return 5;
  if (v.hp <= 0 || v.burnGraceTimer > 0) return 4;
  if (!Number.isFinite(v.maxHp) || v.maxHp <= 0) return 0;
  const ratio = v.hp / v.maxHp;
  if (ratio <= 0.2) return 3;
  if (ratio <= 0.45) return 2;
  if (ratio <= 0.75) return 1;
  return 0;
}

/**
 * 車両イテラブルから指定座標・半径に重なる車両上面の最大Z高度を返す。
 * @param x 判定X座標
 * @param y 判定Y座標
 * @param radius 判定半径
 * @param vehicles 判定対象車両群
 * @returns 車両上面のZ高度（重なる車両がない場合は null）
 */
export function findVehicleTopInList(
  x: number,
  y: number,
  radius: number,
  vehicles: Iterable<VehicleActor>,
): number | null {
  let maxTop: number | null = null;
  for (const v of vehicles) {
    if (v.category === 'train') continue;
    const spec = VEHICLES[v.category];
    const bound = (spec.lengthMeters + spec.widthMeters) * 0.5 + radius;
    if (Math.abs(x - v.x) > bound || Math.abs(y - v.y) > bound) continue;
    if (computeVehicleObbContact(x, y, radius, v).hit) {
      const topZ = v.z + spec.heightMeters;
      if (maxTop === null || topZ > maxTop) {
        maxTop = topZ;
      }
    }
  }
  return maxTop;
}

/**
 * 車両部位別損傷マスク更新。
 * 衝突座標を車両ローカル座標へ変換し、前後左右の該当部位ビットを損傷マスクに記録してヒットフラッシュを発火する。
 * 車体の衝突箇所に応じた見た目上の凹み・損傷表現を反映するため。
 * @param v 対象車両
 * @param hitX 衝突ワールドX座標
 * @param hitY 衝突ワールドY座標
 */
export function applyVehicleQuadrantDamage(v: VehicleActor, hitX: number, hitY: number): void {
  const dx = hitX - v.x;
  const dy = hitY - v.y;
  const cos = Math.cos(v.angle);
  const sin = Math.sin(v.angle);
  const localFwd = dx * cos + dy * sin;
  const localRight = -dx * sin + dy * cos;
  const baseBit = localFwd >= 0 ? 1 : 4;
  const bit = localRight < 0 ? baseBit : baseBit * 2;
  v.damageMask |= bit;
  v.hitFlashTimer = 0.05;
}
