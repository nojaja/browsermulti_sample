import { vectorLength } from '../../../../domain/math/scalar';
import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../VehicleActor';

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

  const ex = localX / halfL;
  const ey = localY / halfW;
  const eLen = Math.hypot(ex, ey);
  const dmgLnx = eLen > 1e-5 ? ex / eLen : lnx;
  const dmgLny = eLen > 1e-5 ? ey / eLen : lny;
  return { lnx, lny, dmgLnx, dmgLny, penetration };
}

/**
 * 点を車両のローカル座標へ変換した結果（使い回す）。
 * モジュール変数へ小数を書くと、書くたびに数値の入れ物が作られるため、1 つのオブジェクトにまとめる。
 */
const obbLocal = { halfL: 0.5, halfW: 0.5, x: 0.5, y: 0.5, rx: 0.5, ry: 0.5, cos: 0.5, sin: 0.5 };

/**
 * 点 (x, y) を車両 OBB のローカル座標系へ変換し、最近接表面からのオフセットを obbLocal へ格納する。
 * @param x 円中心 X 座標
 * @param y 円中心 Y 座標
 * @param v 判定対象の車両 OBB 情報
 */
function computeVehicleObbLocal(x: number, y: number, v: VehicleObbTarget): void {
  const spec = VEHICLES[v.category];
  obbLocal.halfL = spec.lengthMeters * 0.5;
  obbLocal.halfW = spec.widthMeters * 0.5;
  const dx = x - v.x;
  const dy = y - v.y;
  obbLocal.cos = Math.cos(v.angle);
  obbLocal.sin = Math.sin(v.angle);
  obbLocal.x = dx * obbLocal.cos + dy * obbLocal.sin;
  obbLocal.y = -dx * obbLocal.sin + dy * obbLocal.cos;
  obbLocal.rx = obbLocal.x - Math.max(-obbLocal.halfL, Math.min(obbLocal.halfL, obbLocal.x));
  obbLocal.ry = obbLocal.y - Math.max(-obbLocal.halfW, Math.min(obbLocal.halfW, obbLocal.y));
}

/**
 * 点から車両 OBB 表面までの距離をアロケーションなしで求める（車体の内側なら 0）。
 * @param x 点の X 座標
 * @param y 点の Y 座標
 * @param v 判定対象の車両 OBB 情報
 * @returns 表面までの距離 [m]
 */
export function vehicleObbSurfaceDist(x: number, y: number, v: VehicleObbTarget): number {
  computeVehicleObbLocal(x, y, v);
  return vectorLength(obbLocal.rx, obbLocal.ry);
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
  return obbLocal.rx * obbLocal.rx + obbLocal.ry * obbLocal.ry <= maxSurfaceDist * maxSurfaceDist;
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
  const surfaceDist = vehicleObbSurfaceDist(x, y, v);

  let lnx = 0;
  let lny = 0;
  let dmgLnx = 0;
  let dmgLny = 0;
  let penetration = 0;
  const hit = surfaceDist < radius;

  if (surfaceDist > 1e-5) {
    lnx = obbLocal.rx / surfaceDist;
    lny = obbLocal.ry / surfaceDist;
    dmgLnx = lnx;
    dmgLny = lny;
    if (hit) penetration = radius - surfaceDist;
  } else if (hit) {
    const interior = computeInteriorObbContact(obbLocal.x, obbLocal.y, obbLocal.halfL, obbLocal.halfW, radius);
    lnx = interior.lnx;
    lny = interior.lny;
    dmgLnx = interior.dmgLnx;
    dmgLny = interior.dmgLny;
    penetration = interior.penetration;
  }

  return {
    hit,
    nx: lnx * obbLocal.cos - lny * obbLocal.sin,
    ny: lnx * obbLocal.sin + lny * obbLocal.cos,
    damageNx: dmgLnx * obbLocal.cos - dmgLny * obbLocal.sin,
    damageNy: dmgLnx * obbLocal.sin + dmgLny * obbLocal.cos,
    penetration,
    surfaceDist,
  };
}

/** 車体の箱 1 つ分の形（中心・前方と横の単位ベクトル・半長・半幅） */
interface ObbFrame {
  x: number;
  y: number;
  ax: number;
  ay: number;
  sx: number;
  sy: number;
  halfL: number;
  halfW: number;
}

/** 分離軸を調べた途中経過（最も浅い重なりと、近づく向きに限ったときの最も浅い重なり） */
interface SatBest {
  overlap: number;
  nx: number;
  ny: number;
  approachOverlap: number;
  approachNx: number;
  approachNy: number;
}

/** 接触点の平均を求めるための合計 */
interface SupportSum {
  x: number;
  y: number;
  count: number;
}

// 毎フレーム数百組を調べるので、途中の値は使い回しの入れ物へ書き、判定のたびにオブジェクトを作らない
const frameA: ObbFrame = { x: 0, y: 0, ax: 1, ay: 0, sx: 0, sy: 1, halfL: 0, halfW: 0 };
const frameB: ObbFrame = { x: 0, y: 0, ax: 1, ay: 0, sx: 0, sy: 1, halfL: 0, halfW: 0 };
const satBest: SatBest = { overlap: 0, nx: 1, ny: 0, approachOverlap: 0, approachNx: 1, approachNy: 0 };
const supportSum: SupportSum = { x: 0, y: 0, count: 0 };

/** 重なっていないときの結果（すべての呼び出しで共有する） */
const NO_OBB_COLLISION: Readonly<VehicleObbObbCollision> = {
  hit: false,
  nx: 0,
  ny: 0,
  penetration: 0,
  contactX: 0,
  contactY: 0,
};

/**
 * 車両の箱の形を入れ物へ書き込む
 * @param v 車両
 * @param out 書き込み先
 */
function writeObbFrame(v: VehicleObbTarget, out: ObbFrame): void {
  const spec = VEHICLES[v.category];
  const cos = Math.cos(v.angle);
  const sin = Math.sin(v.angle);
  out.x = v.x;
  out.y = v.y;
  out.ax = cos;
  out.ay = sin;
  out.sx = -sin;
  out.sy = cos;
  out.halfL = spec.lengthMeters * 0.5;
  out.halfW = spec.widthMeters * 0.5;
}

/**
 * 箱を軸へ投影したときの半分の長さ
 * @param f 箱
 * @param ux 軸 X
 * @param uy 軸 Y
 * @returns 半分の長さ [m]
 */
function projectedHalf(f: ObbFrame, ux: number, uy: number): number {
  return Math.abs(ux * f.ax + uy * f.ay) * f.halfL + Math.abs(ux * f.sx + uy * f.sy) * f.halfW;
}

/**
 * 分離軸 1 本で frameA と frameB の重なりを調べ、浅ければ satBest を更新する
 * @param ux 分離軸 X
 * @param uy 分離軸 Y
 * @param relVx 相対速度 X
 * @param relVy 相対速度 Y
 * @returns この軸で離れていれば false
 */
function considerSatAxis(ux: number, uy: number, relVx: number, relVy: number): boolean {
  const along = (frameB.x - frameA.x) * ux + (frameB.y - frameA.y) * uy;
  const overlap = projectedHalf(frameA, ux, uy) + projectedHalf(frameB, ux, uy) - Math.abs(along);
  if (overlap <= 0) return false;
  const nx = along >= 0 ? ux : -ux;
  const ny = along >= 0 ? uy : -uy;
  if (overlap < satBest.overlap) {
    satBest.overlap = overlap;
    satBest.nx = nx;
    satBest.ny = ny;
  }
  if (relVx * nx + relVy * ny > 0.5 && overlap < satBest.approachOverlap) {
    satBest.approachOverlap = overlap;
    satBest.approachNx = nx;
    satBest.approachNy = ny;
  }
  return true;
}

/**
 * 4 本の分離軸を調べ、押し出す向きと深さを satBest の overlap・nx・ny へ残す。
 * 近づく向きの軸が最小の 1.8 倍までの深さなら、そちらを選ぶ。
 * @param relVx 相対速度 X
 * @param relVy 相対速度 Y
 * @returns 重なっていれば true
 */
function evaluateObbSat(relVx: number, relVy: number): boolean {
  satBest.overlap = Infinity;
  satBest.approachOverlap = Infinity;
  const overlapping =
    considerSatAxis(frameA.ax, frameA.ay, relVx, relVy) &&
    considerSatAxis(frameA.sx, frameA.sy, relVx, relVy) &&
    considerSatAxis(frameB.ax, frameB.ay, relVx, relVy) &&
    considerSatAxis(frameB.sx, frameB.sy, relVx, relVy);
  if (overlapping && satBest.approachOverlap <= satBest.overlap * 1.8) {
    satBest.overlap = satBest.approachOverlap;
    satBest.nx = satBest.approachNx;
    satBest.ny = satBest.approachNy;
  }
  return overlapping;
}

/** 箱の 4 隅の符号（前後・左右） */
const CORNER_SIGNS = [1, 1, 1, -1, -1, -1, -1, 1] as const;

/**
 * 相手へ最も食い込んだ隅（法線方向の端から 0.25m 以内）を supportSum へ足す
 * @param f 箱
 * @param nx 相手へ向かう法線 X
 * @param ny 相手へ向かう法線 Y
 */
function addSupportCorners(f: ObbFrame, nx: number, ny: number): void {
  let extreme = -Infinity;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < CORNER_SIGNS.length; i += 2) {
      const l = f.halfL * CORNER_SIGNS[i];
      const w = f.halfW * CORNER_SIGNS[i + 1];
      const x = f.x + f.ax * l + f.sx * w;
      const y = f.y + f.ay * l + f.sy * w;
      const depth = x * nx + y * ny;
      if (pass === 0) {
        extreme = Math.max(extreme, depth);
      } else if (extreme - depth < 0.25) {
        supportSum.x += x;
        supportSum.y += y;
        supportSum.count++;
      }
    }
  }
}

/**
 * 2 台が、どの向きでも車体が重ならないほど離れているか（三角関数を使う前の大まかな除外）。
 * 半長と半幅の和は中心から隅までの距離以上なので、重なる組を除くことはない。
 * @param a 車両A
 * @param b 車両B
 * @returns 重なりようがなければ true
 */
function isBeyondObbReach(a: VehicleObbTarget, b: VehicleObbTarget): boolean {
  const specA = VEHICLES[a.category];
  const specB = VEHICLES[b.category];
  const reach = (specA.lengthMeters + specA.widthMeters + specB.lengthMeters + specB.widthMeters) * 0.5;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return dx * dx + dy * dy > reach * reach;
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
 * @returns OBB同士の衝突判定結果（離れているときは共有の結果）
 */
export function computeVehicleObbObbCollision(
  a: VehicleObbTarget,
  b: VehicleObbTarget,
  relVx = 0,
  relVy = 0,
): Readonly<VehicleObbObbCollision> {
  if (isBeyondObbReach(a, b)) return NO_OBB_COLLISION;
  writeObbFrame(a, frameA);
  writeObbFrame(b, frameB);
  if (!evaluateObbSat(relVx, relVy)) return NO_OBB_COLLISION;

  const { overlap, nx, ny } = satBest;
  supportSum.x = 0;
  supportSum.y = 0;
  supportSum.count = 0;
  addSupportCorners(frameA, nx, ny);
  addSupportCorners(frameB, -nx, -ny);
  const { count } = supportSum;
  return { hit: true, nx, ny, penetration: overlap, contactX: supportSum.x / count, contactY: supportSum.y / count };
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
 * 指定座標・半径に重なる車両の上面の Z 高度を返す。
 * @param x 判定X座標
 * @param y 判定Y座標
 * @param radius 判定半径
 * @param v 判定対象車両
 * @returns 車両上面のZ高度（重ならない車両と列車は -Infinity）
 */
export function vehicleTopAt(x: number, y: number, radius: number, v: VehicleActor): number {
  if (v.category === 'train') return -Infinity;
  const spec = VEHICLES[v.category];
  const bound = (spec.lengthMeters + spec.widthMeters) * 0.5 + radius;
  if (Math.abs(x - v.x) > bound || Math.abs(y - v.y) > bound) return -Infinity;
  return vehicleObbSurfaceDist(x, y, v) < radius ? v.z + spec.heightMeters : -Infinity;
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
  let maxTop = -Infinity;
  for (const v of vehicles) maxTop = Math.max(maxTop, vehicleTopAt(x, y, radius, v));
  return maxTop === -Infinity ? null : maxTop;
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
