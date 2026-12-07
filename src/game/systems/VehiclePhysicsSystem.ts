import { CRASH_DEBRIS_MIN_SPEED } from '../../../domain/vfx/collisionDebris';
import {
  isVehicleBurningOut,
  VEHICLE_BURN_FUSE_SEC,
  VEHICLE_SMOKE_HP_RATIO,
  vehicleHpRatio,
} from '../../../domain/vfx/vehicleDamageVfx';
import { InputAction, type PlayerInputState } from '../../input/InputManager';
import { TileType } from '../../map/MapData';
import { ACTOR_COLLISION_RADIUS } from '../config/actorConfig';
import { CRIME_SCORE_WEIGHTS, type ExplosionClass, VEHICLES, WANTED_LEVELS } from '../constants';
import { KillCause } from '../rules/GameRules';
import type { RailVehicle } from '../VehicleActor';
import type { PlayerEntity, VehicleActor, IWorldState as WorldState } from '../WorldTypes';

export const VEHICLE_WRECK_DURATION_SEC = 20.0;

const VEHICLE_COLLISION_RESTITUTION = 0.4;
const VEHICLE_COLLISION_FRICTION = 0.3;
const VEHICLE_POSITIONAL_SLOP = 0.01;
const VEHICLE_POSITIONAL_PERCENT = 0.8;
const VEHICLE_ANGULAR_DAMPING = 4.2;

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

type VehicleObbTarget = Pick<VehicleActor, 'x' | 'y' | 'angle' | 'category'>;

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

/**
 * 車両OBB円接触判定。
 * 車両の有向境界ボックス(OBB)と円(歩行者/プレイヤー)の接触・外向き法線・表面距離を算出する。
 * 車両と徒歩アクターの押し出しおよび轢殺時の衝突角度・威力計算に利用するため。
 * @param x 円中心X座標
 * @param y 円中心Y座標
 * @param radius 円の半径
 * @param v 判定対象の車両OBB情報
 * @returns 接触判定結果（法線・貫通量・表面距離）
 */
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

/** 軍用車両として扱うカテゴリ集合 */
const MILITARY_VEHICLE_CATEGORIES = new Set(['tank', 'apc', 'land_roamer', 'armed_land_roamer']);

/**
 * 車両の運転物理・OBB衝突（車両同士/建物/歩行者）・乗降・列車運行・車両爆発を担当するシステム。
 */
export class VehiclePhysicsSystem {
  private vehicleDamageCooldowns = new Map<string, number>();
  private readonly playerSteerSmooth = new Map<string, number>();
  private readonly driftTimers = new Map<string, number>();
  private readonly satAxesBuf: [[number, number], [number, number], [number, number], [number, number]] = [
    [1, 0],
    [0, 1],
    [0, 0],
    [0, 0],
  ];
  private readonly bestSatBuf = { deepestOverlap: 0, resolveNx: 0, resolveNy: 0 };
  private readonly cleanBuildingPoseCache = new WeakMap<
    VehicleActor,
    { x: number; y: number; z: number; angle: number }
  >();
  private readonly nonTrainVehiclesBuf: VehicleActor[] = [];

  /**
   * 車両物理システムの初期化。
   * ワールド状態への参照を保持して車両の移動・衝突・爆発処理を統括する。
   * 車両関連の物理計算をワールド状態本体から分離するため。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: WorldState) {}

  /**
   * 車両上面高度取得。
   * 指定座標・半径に重なる車両のうち、最も高い屋根のZ座標を返す。
   * プレイヤーやNPCの車両屋根上への跳躍・着地判定に利用するため。
   * @param x 判定X座標
   * @param y 判定Y座標
   * @param radius 判定半径
   * @returns 車両上面のZ高度（重なる車両がない場合は null）
   */
  getVehicleTopAtPoint(x: number, y: number, radius = ACTOR_COLLISION_RADIUS): number | null {
    return findVehicleTopInList(x, y, radius, this.world.vehicles.values());
  }

  /**
   * 単一車両からのアクター押し出し処理。
   * 指定車両のOBBとアクターが重なっている場合、壁衝突を考慮して車体外周へ押し出す。
   * resolveActorVehicleBlocking の認知的複雑度を10以下に抑えるため分離している。
   * @param actor 対象アクター座標
   * @param actor.x アクターのX座標
   * @param actor.y アクターのY座標
   * @param radius アクター半径
   * @param actorZ アクター高さ
   * @param v 対象車両
   */
  private pushActorOutOfVehicle(
    actor: { x: number; y: number },
    radius: number,
    actorZ: number,
    v: VehicleActor,
  ): void {
    if (v.category === 'train') return;
    const spec = VEHICLES[v.category];
    const bound = (spec.lengthMeters + spec.widthMeters) * 0.5 + radius;
    if (Math.abs(actor.x - v.x) > bound || Math.abs(actor.y - v.y) > bound) return;
    const carTopZ = v.z + spec.heightMeters;
    if (actorZ >= carTopZ - 0.1) return;

    const contact = computeVehicleObbContact(actor.x, actor.y, radius, v);
    if (!contact.hit) return;

    const candX = actor.x + contact.nx * contact.penetration;
    const candY = actor.y + contact.ny * contact.penetration;
    if (!this.world.isPointBlocked(candX, candY, radius)) {
      actor.x = candX;
      actor.y = candY;
      return;
    }
    if (!this.world.isPointBlocked(candX, actor.y, radius)) actor.x = candX;
    if (!this.world.isPointBlocked(actor.x, candY, radius)) actor.y = candY;
  }

  /**
   * アクター車両衝突押し出し。
   * 徒歩プレイヤーやNPCが車両(停止中・黒焦げ残骸含む)をすり抜けないよう車体OBB外周へ押し出す。
   * 徒歩移動時やアクター押し出し後の車両めり込みを防止するため。
   * @param actor 対象アクター座標
   * @param actor.x アクターのX座標
   * @param actor.y アクターのY座標
   * @param radius アクターの衝突半径
   * @param actorZ アクターの現在Z高度
   */
  resolveActorVehicleBlocking(actor: { x: number; y: number }, radius: number, actorZ = 0): void {
    for (const v of this.world.vehicles.values()) {
      this.pushActorOutOfVehicle(actor, radius, actorZ, v);
    }
  }

  /**
   * X座標ソート済みアクター配列から minX 以上の先頭インデックスを二分探索する。
   * @param sortedActors X座標昇順のアクター配列
   * @param minX 探索下限X座標
   * @returns minX 以上の先頭インデックス
   */
  private findActorLowerBoundX(sortedActors: ReadonlyArray<{ ref: { x: number; y: number } }>, minX: number): number {
    let lo = 0;
    let hi = sortedActors.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (sortedActors[mid].ref.x < minX) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  /**
   * 単一車両のX範囲内にあるソート済みアクターのみ押し戻し判定する。
   * @param sortedActors X座標昇順のアクター配列
   * @param v 対象車両
   * @param maxActorRadius アクター最大半径
   */
  private pushSortedActorsOutOfVehicle(
    sortedActors: ReadonlyArray<{ ref: { x: number; y: number }; radius: number; z: number }>,
    v: VehicleActor,
    maxActorRadius: number,
  ): void {
    const spec = VEHICLES[v.category];
    const bound = (spec.lengthMeters + spec.widthMeters) * 0.5 + maxActorRadius;
    const maxX = v.x + bound;
    const start = this.findActorLowerBoundX(sortedActors, v.x - bound);

    for (let i = start; i < sortedActors.length; i++) {
      const a = sortedActors[i];
      if (a.ref.x > maxX) break;
      if (Math.abs(a.ref.y - v.y) <= bound) {
        this.pushActorOutOfVehicle(a.ref, a.radius, a.z, v);
      }
    }
  }

  /**
   * X座標ソート済みアクター配列に対する車両押し戻し一括処理。
   * 車両ごとのX範囲で二分探索し、近傍アクターのみ押し戻し判定を行うことで O(V log N) に抑える。
   * @param sortedActors X座標昇順のアクター配列
   */
  resolveSortedActorsVehicleBlocking(
    sortedActors: ReadonlyArray<{ ref: { x: number; y: number }; radius: number; z: number }>,
  ): void {
    if (sortedActors.length === 0) return;
    let maxActorRadius = 0;
    for (let i = 0; i < sortedActors.length; i++) {
      if (sortedActors[i].radius > maxActorRadius) maxActorRadius = sortedActors[i].radius;
    }

    for (const v of this.world.vehicles.values()) {
      if (v.category === 'train') continue;
      this.pushSortedActorsOutOfVehicle(sortedActors, v, maxActorRadius);
    }
  }

  /**
   * 近隣警察NPC目撃判定。
   * 指定座標から半径内に生存中の警官系NPCがいるか確認する。
   * hasNearbyPoliceWitness の認知的複雑度を10以下に抑えるため分離している。
   * @param x 判定X座標
   * @param y 判定Y座標
   * @param radius 探索半径
   * @returns 警官系NPCが近隣にいる場合は true
   */
  private hasNearbyPolicePedestrian(x: number, y: number, radius: number): boolean {
    const policeRoles = new Set(['cop', 'swat_trooper', 'agent', 'soldier']);
    for (const ped of this.world.npcManager.pedestrians) {
      if (ped.alive && policeRoles.has(ped.role) && Math.hypot(ped.x - x, ped.y - y) <= radius) {
        return true;
      }
    }
    return false;
  }

  /**
   * 近隣警察目撃判定。
   * 警察車両強奪などの現場周囲に警察歩行者または警察車両の目撃者がいるかを判定する。
   * パトカー盗難時の手配度付与条件を判定するため。
   * @param x 現場X座標
   * @param y 現場Y座標
   * @param excludeVehicleId 強奪対象の車両ID（自身を除外）
   * @param radius 目撃判定半径
   * @returns 近隣に警察目撃者がいる場合は true
   */
  private hasNearbyPoliceWitness(x: number, y: number, excludeVehicleId: string, radius = 28): boolean {
    if (this.hasNearbyPolicePedestrian(x, y, radius)) {
      return true;
    }
    for (const v of this.world.vehicles.values()) {
      if (v.id === excludeVehicleId || v.exploded || v.category !== 'police') continue;
      const isNpcDriver = v.driverId !== null && !this.world.players.has(v.driverId);
      const isPoliceUnit = isNpcDriver && (v.isPoliceNpc || v.aiDriver?.role === 'police');
      if (isPoliceUnit && Math.hypot(v.x - x, v.y - y) <= radius) {
        return true;
      }
    }
    return false;
  }

  /**
   * 乗車可能な最寄り車両検索。
   * 車体OBB外周から2.2m以内で爆発していない非列車車両のうち最も近いものを返す。
   * 車体の正面・後面・側面いずれから接近しても乗車できるようにするためOBB表面距離で判定している。
   * @param p 対象プレイヤー
   * @returns 乗車対象の車両（見つからない場合は null）
   */
  private findNearestEnterableVehicle(p: PlayerEntity): VehicleActor | null {
    let best: VehicleActor | null = null;
    let bestDist = 2.2;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category === 'train') continue;
      const spec = VEHICLES[v.category];
      const dxWorld = p.x - v.x;
      const dyWorld = p.y - v.y;
      const cos = Math.cos(-v.angle);
      const sin = Math.sin(-v.angle);
      const localX = dxWorld * cos - dyWorld * sin;
      const localY = dxWorld * sin + dyWorld * cos;
      const dx = Math.max(0, Math.abs(localX) - spec.lengthMeters * 0.5);
      const dy = Math.max(0, Math.abs(localY) - spec.widthMeters * 0.5);
      const surfaceDist = Math.hypot(dx, dy);
      if (surfaceDist < bestDist) {
        bestDist = surfaceDist;
        best = v;
      }
    }
    return best;
  }

  /**
   * 車両既存ドライバー排除処理。
   * 乗車対象車両にNPCまたは他プレイヤーが乗っている場合、カージャックまたは引きずり降ろしを実行する。
   * tryEnterNearestVehicle の分岐を分離して複雑度を10以下に抑えるため切り出している。
   * @param best 乗車対象車両
   * @param thief 乗車するプレイヤー
   */
  private displaceExistingDriver(best: VehicleActor, thief: PlayerEntity): void {
    const wasNpcDriver = best.driverId !== null && !this.world.players.has(best.driverId);
    if ((best.isNpc || wasNpcDriver) && best.driverId !== null) {
      this.world.npcManager.handleCarjack(best, thief.id);
      return;
    }
    if (best.driverId !== null && best.driverId !== thief.id) {
      const prevDriver = this.world.players.get(best.driverId);
      if (prevDriver) {
        this.exitVehicle(prevDriver);
        prevDriver.stunTimer = Math.max(prevDriver.stunTimer, 2.0);
      }
    }
  }

  /**
   * 最寄り車両搭乗試行。
   * 搭乗可能な最寄り車両を検索し、既存運転者の引きずり降ろし・乗車状態設定・スコア/手配度更新を行う。
   * プレイヤーの乗車アクション入力を処理するため。
   * @param p 搭乗を試みるプレイヤーエンティティ
   */
  tryEnterNearestVehicle(p: PlayerEntity): void {
    const best = this.findNearestEnterableVehicle(p);
    if (!best) return;

    const wasNpcDriver = best.driverId !== null && !this.world.players.has(best.driverId);
    const wasCopOccupied =
      best.category === 'police' && wasNpcDriver && (best.isPoliceNpc || best.aiDriver?.role === 'police');

    this.displaceExistingDriver(best, p);

    best.isPoliceNpc = false;
    best.policeTargetId = null;
    best.driverId = p.id;
    best.doorTimer = 0.4;
    p.vehicleId = best.id;
    p.pendingExit = false;
    p.x = best.x;
    p.y = best.y;

    const committedPoliceTheft =
      best.category === 'police' &&
      p.wantedLevel < 1 &&
      (wasCopOccupied || this.hasNearbyPoliceWitness(p.x, p.y, best.id));
    if (committedPoliceTheft) {
      this.world.addCrimeScore(p.id, WANTED_LEVELS[0].crimeScoreThreshold);
    }

    this.world.rules.addActionPoints(p.id, 50);
    this.world.recentScorePopups.push({ x: best.x, y: best.y, z: best.z + 0.8, amount: 50, category: 'carjack' });
    this.world.recentHudNotices.push({
      playerId: p.id,
      kind: 'vehicle',
      text: VEHICLES[best.category].name.toUpperCase(),
    });
  }

  /**
   * 車両外降車位置配置。
   * プレイヤーを車両の運転席側または反対側ドアの外側へ建物衝突を避けて配置する。
   * 降車時に車両や壁に埋まらない安全な位置へプレイヤーを移動させるため。
   * @param p 降車するプレイヤーエンティティ
   * @param v 降車元の車両エンティティ
   */
  placePlayerOutsideVehicle(p: PlayerEntity, v: VehicleActor): void {
    const sideX = v.x + Math.cos(v.angle + Math.PI / 2) * 2.0;
    const sideY = v.y + Math.sin(v.angle + Math.PI / 2) * 2.0;
    // 運転席側が塞がれていれば反対側ドアへ回り込む（両側とも塞がれていれば車両の位置のまま）
    const altX = v.x + Math.cos(v.angle - Math.PI / 2) * 2.0;
    const altY = v.y + Math.sin(v.angle - Math.PI / 2) * 2.0;
    if (!this.world.isPointBlocked(sideX, sideY, p.radius)) {
      p.x = sideX;
      p.y = sideY;
    } else if (!this.world.isPointBlocked(altX, altY, p.radius)) {
      p.x = altX;
      p.y = altY;
    }
    // 降りた地点の接地面に立たせる（坂道では車両の高さのままだと地面に埋まる・浮く）
    p.z = this.world.getGroundElevationAt(p.x, p.y, v.z);
    p.vz = 0;
  }

  /**
   * 車両降車処理。
   * プレイヤーの乗車状態を解除して車外へ配置し、カークラッシャー範囲内であれば車両を解体して報酬を付与する。
   * 通常降車および車両解体ギミックの処理を統一するため。
   * @param p 降車するプレイヤーエンティティ
   */
  exitVehicle(p: PlayerEntity): void {
    const v = p.vehicleId ? this.world.vehicles.get(p.vehicleId) : null;
    if (v) {
      v.driverId = null;
      v.honking = false;
      v.doorTimer = 0.4;
      this.placePlayerOutsideVehicle(p, v);
      // カークラッシャー判定
      for (const cr of this.world.map.crushers) {
        if (Math.hypot(v.x - cr.x, v.y - cr.y) < 4.5 && !v.exploded) {
          v.exploded = true;
          v.wreckTimer = VEHICLE_WRECK_DURATION_SEC;
          v.hp = 0;
          const reward = Math.round(v.maxHp * 10);
          this.world.rules.addActionPoints(p.id, reward);
          break;
        }
      }
    }
    p.vehicleId = null;
    p.pendingExit = false;
  }

  /**
   * 車両強制降車処理。
   * 指定IDの生存乗車プレイヤーを強制降車させ、必要に応じてスタン秒数を付与する。
   * 爆発や逮捕・他者からの強奪時に乗車状態を安全に解除するため。
   * @param playerId 対象プレイヤーID
   * @param stunSec 付与するスタン秒数
   * @returns 強制降車を実行した場合は true
   */
  forceExitVehicle(playerId: string, stunSec = 0): boolean {
    const p = this.world.players.get(playerId);
    if (!p?.alive || !p.vehicleId) return false;
    this.exitVehicle(p);
    if (stunSec > 0) {
      p.stunTimer = Math.max(p.stunTimer, stunSec);
    }
    return true;
  }

  /**
   * 車両ギア・速度倍率解決。
   * 損傷ステージに応じた最大速度倍率と現在速度比に応じたギア段数・加速倍率を算出する。
   * ネストした三項演算子を排除し driveVehicle の複雑度を低減するため切り出している。
   * @param v 対象車両
   * @param maxSpeedBase 車両定義の基本最高速度
   * @returns 最大速度上限とギア加速倍率
   */
  private resolveVehicleGearAndMaxSpeed(v: VehicleActor, maxSpeedBase: number): { maxSpd: number; gearMult: number } {
    const stage = getVehicleDamageStage(v);
    let speedMult = 1.0;
    if (stage >= 3) speedMult = 0.78;
    else if (stage === 2) speedMult = 0.9;

    const maxSpd = maxSpeedBase * speedMult;
    const ratio = Math.hypot(v.vx, v.vy) / Math.max(1, maxSpd);
    if (ratio < 0.35) {
      v.gear = 1;
      return { maxSpd, gearMult: 1.35 };
    }
    if (ratio < 0.7) {
      v.gear = 2;
      return { maxSpd, gearMult: 1.0 };
    }
    v.gear = 3;
    return { maxSpd, gearMult: 0.82 };
  }

  /**
   * 車両の加速・操舵・速度クランプ更新。
   * スロットル・ステアリング・ハンドブレーキ入力を車両の速度ベクトルと角度へ適用する。
   * driveVehicle の物理計算部分を分離して見通しを良くするため切り出している。
   * @param v 対象車両
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   */
  /**
   * 車両スロットル・ハンドブレーキ速度加減算。
   * アクセル入力・逆噴射ブレーキ・ハンドブレーキ滑走に応じて車両速度ベクトルを更新する。
   * applyVehicleDriveSteering の認知的複雑度を10以下に抑えるため分離している。
   * @param v 対象車両
   * @param throttle スロットル入力 (-1〜1)
   * @param forwardSpeed 現在の前進速度
   * @param gearMult ギア加速倍率
   * @param handbrake ハンドブレーキ入力有無
   * @param isDrifting ドリフト状態か否か
   * @param fwdX 車両前方向X
   * @param fwdY 車両前方向Y
   * @param dt 経過時間（秒）
   */
  private applyVehicleThrottleAndHandbrake(
    v: VehicleActor,
    throttle: number,
    forwardSpeed: number,
    gearMult: number,
    handbrake: boolean,
    isDrifting: boolean,
    fwdX: number,
    fwdY: number,
    dt: number,
  ): void {
    const spec = VEHICLES[v.category];
    if (handbrake) {
      const hbDecay = isDrifting ? 0.48 : 1.1;
      v.vx *= Math.max(0, 1 - hbDecay * dt);
      v.vy *= Math.max(0, 1 - hbDecay * dt);
      return;
    }
    if (Math.abs(throttle) <= 0.05) return;

    const isFootBrake = throttle < 0 && forwardSpeed > 0.5;
    const brakeScale = isFootBrake && isDrifting ? 0.45 : 1.0;
    const accelPower = isFootBrake
      ? spec.accel * (0.45 + spec.brakeFriction * 0.25) * brakeScale
      : spec.accel * gearMult;
    v.vx += fwdX * throttle * accelPower * dt;
    v.vy += fwdY * throttle * accelPower * dt;
  }

  /**
   * 車両スロットル・ステアリング入力解決。
   * モバイル左スティックの直接進行方向指定(TOUCH_DIRECT_STEER)と通常の前後/左右操舵を統一的に変換する。
   * applyVehicleDriveSteering の認知的複雑度を抑え、モバイル操舵ロジックを分離するため切り出している。
   * @param v 運転中の車両
   * @param input プレイヤー入力状態
   * @param forwardSpeed 車両の前進方向速度成分
   * @param specialHeld 特殊アクションボタン押下中か否か
   * @param isWaterCannon 放水砲塔装備車両か否か
   * @returns スロットル(-1..1)と生ステアリング(-1..1)
   */
  private resolveVehicleThrottleAndSteer(
    v: VehicleActor,
    input: PlayerInputState,
    forwardSpeed: number,
    specialHeld: boolean,
    isWaterCannon: boolean,
  ): { throttle: number; rawSteer: number } {
    const isDirectSteer = (input.actions & InputAction.TOUCH_DIRECT_STEER) !== 0;
    if (!isDirectSteer) {
      return {
        throttle: -input.moveY,
        rawSteer: specialHeld && isWaterCannon ? 0 : input.moveX,
      };
    }

    const mag = Math.min(1, Math.hypot(input.moveX, input.moveY));
    if (mag < 0.05) {
      return { throttle: 0, rawSteer: 0 };
    }
    if (specialHeld && isWaterCannon) {
      return { throttle: mag, rawSteer: 0 };
    }

    const targetAngle = Math.atan2(input.moveY, input.moveX);
    const isReverse = (input.actions & InputAction.TOUCH_REVERSE) !== 0;
    const refAngle = isReverse ? v.angle + Math.PI : v.angle;
    const diff = Math.atan2(Math.sin(targetAngle - refAngle), Math.cos(targetAngle - refAngle));
    const dirSign = forwardSpeed >= -0.5 ? 1 : -1;
    const rawSteer = Math.max(-1, Math.min(1, diff / (Math.PI * 0.25))) * dirSign;
    const turnThrottleScale = Math.max(0.55, Math.cos(diff * 0.5));
    return {
      throttle: (isReverse ? -1 : 1) * mag * turnThrottleScale,
      rawSteer,
    };
  }

  /**
   * ドリフト状態の判定とタイマー更新、および旋回倍率の算出を行う
   * @param v 運転中の車両
   * @param steer 平滑化後ステア入力
   * @param forwardSpeed 前進速度
   * @param fwdX 前方向X
   * @param fwdY 前方向Y
   * @param handbrake ハンドブレーキ有無
   * @param handbrakeSlide 車両のハンドブレーキ滑り係数
   * @returns ドリフト中フラグと旋回倍率
   */
  private updateDriftStateAndTurnMult(
    v: VehicleActor,
    steer: number,
    forwardSpeed: number,
    fwdX: number,
    fwdY: number,
    handbrake: boolean,
    handbrakeSlide: number,
  ): { isDrifting: boolean; turnMult: number } {
    const curSpeed = Math.hypot(v.vx, v.vy);
    const latSpeed = Math.abs(v.vx * -fwdY + v.vy * fwdX);
    if (v.braking && Math.abs(steer) > 0.15 && forwardSpeed > 5.0) {
      this.driftTimers.set(v.id, 0.4);
    } else if (v.throttleActive && latSpeed > 2.2 && curSpeed > 6.0) {
      const prev = this.driftTimers.get(v.id) ?? 0;
      if (prev > 0) this.driftTimers.set(v.id, Math.max(prev, 0.25));
    }
    const isDrifting = (this.driftTimers.get(v.id) ?? 0) > 0;
    let turnMult = 1.0;
    if (isDrifting) {
      turnMult = 1.0 + Math.max(0.25, handbrakeSlide * 0.45);
    } else if (handbrake) {
      turnMult = 1.0 + handbrakeSlide * 0.55;
    }
    return { isDrifting, turnMult };
  }

  /**
   * 車両操舵・加減速適用。
   * 入力からアクセル・ブレーキ・ハンドブレーキ・ステアリング・放水砲塔旋回を算出し速度と角度を更新する。
   * driveVehicle の運転物理ロジックを分離して複雑度を抑えるため切り出している。
   * @param v 運転中の車両
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   */
  private applyVehicleDriveSteering(v: VehicleActor, input: PlayerInputState, dt: number): void {
    const spec = VEHICLES[v.category];
    const specialHeld = (input.actions & InputAction.SPECIAL) !== 0;
    const isWaterCannon = spec.specialAction === 'water_cannon';
    if (specialHeld && isWaterCannon) {
      v.turretAngle += input.moveX * 2.5 * dt;
    }

    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const forwardSpeed = v.vx * fwdX + v.vy * fwdY;
    const { throttle, rawSteer } = this.resolveVehicleThrottleAndSteer(
      v,
      input,
      forwardSpeed,
      specialHeld,
      isWaterCannon,
    );
    const steer = this.smoothPlayerSteer(v.id, rawSteer, dt);
    const handbrake = (input.actions & InputAction.JUMP_HANDBRAKE) !== 0;

    const { maxSpd, gearMult } = this.resolveVehicleGearAndMaxSpeed(v, spec.maxSpeed);

    v.throttleActive = throttle > 0.05;
    v.handbraking = handbrake;
    v.braking = (forwardSpeed > 0.5 && throttle < -0.05) || handbrake;

    const { isDrifting, turnMult } = this.updateDriftStateAndTurnMult(
      v,
      steer,
      forwardSpeed,
      fwdX,
      fwdY,
      handbrake,
      spec.handbrakeSlide,
    );

    this.applyVehicleThrottleAndHandbrake(v, throttle, forwardSpeed, gearMult, handbrake, isDrifting, fwdX, fwdY, dt);

    const speedFactor = Math.min(1, Math.hypot(v.vx, v.vy) / 6);
    const dirSign = forwardSpeed >= -0.5 ? 1 : -1;
    v.angle += steer * spec.turnRate * turnMult * speedFactor * dirSign * dt;

    const clampedSpd = Math.hypot(v.vx, v.vy);
    if (clampedSpd > maxSpd) {
      v.vx = (v.vx / clampedSpd) * maxSpd;
      v.vy = (v.vy / clampedSpd) * maxSpd;
    }
  }

  /**
   * プレイヤー車両ステアリング立ち上がり平滑化。
   * 押し始めのステア量を 0.45 倍から滑らかに立ち上げることで、チョン押し時の最小ステア角を倍精度化する。
   * @param vehicleId 車両ID
   * @param rawSteer 目標ステアリング入力（-1..1）
   * @param dt 経過時間（秒）
   * @returns 平滑化後の実効ステアリング値
   */
  private smoothPlayerSteer(vehicleId: string, rawSteer: number, dt: number): number {
    if (Math.abs(rawSteer) < 0.05) {
      this.playerSteerSmooth.delete(vehicleId);
      return 0;
    }
    const prev = this.playerSteerSmooth.get(vehicleId) ?? 0;
    let next: number;
    if (prev === 0 || prev * rawSteer < 0) {
      next = rawSteer * 0.45;
    } else {
      const diff = rawSteer - prev;
      next = prev + Math.sign(diff) * Math.min(Math.abs(diff), 4.5 * dt);
    }
    this.playerSteerSmooth.set(vehicleId, next);
    return next;
  }

  /**
   * 車両搭載マシンガン発射処理。
   * 車両前方から高速弾丸を生成してワールドへ追加する。
   * fireEquippedVehicleWeapon の認知的複雑度を10以下に抑えるため分離している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   */
  private fireVehicleMachineGun(p: PlayerEntity, v: VehicleActor): void {
    v.vehicleFireCooldown = 0.1;
    this.world.projectiles.push({
      id: this.world.allocateEntityId('prj'),
      ownerId: p.id,
      weaponId: 'smg',
      x: v.x + Math.cos(v.angle) * 2.4,
      y: v.y + Math.sin(v.angle) * 2.4,
      // 車両の速度を加えて撃ち出す（最高速が弾速に近く、自分の弾を追い越さないように。collision_dent_shadow_and_vehicle_tuning_spec §5）
      vx: Math.cos(v.angle) * 48 + v.vx,
      vy: Math.sin(v.angle) * 48 + v.vy,
      ttl: 0.6,
      damage: 18,
      explosionRadius: 0,
    });
  }

  /**
   * 車両からのハザード投下処理。
   * 車両後方へオイルスリックまたは地雷を設置し、武装クールダウンを設定する。
   * fireEquippedVehicleWeapon の認知的複雑度を10以下に抑えるため分離している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   * @param isMine 地雷であれば true、オイルスリックなら false
   */
  private deployVehicleHazard(p: PlayerEntity, v: VehicleActor, isMine: boolean): void {
    v.vehicleFireCooldown = isMine ? 0.6 : 0.5;
    this.world.hazards.push({
      id: this.world.allocateEntityId('haz'),
      kind: isMine ? 'mine' : 'oil',
      ownerId: p.id,
      x: v.x - Math.cos(v.angle) * 2.6,
      y: v.y - Math.sin(v.angle) * 2.6,
      armTimer: isMine ? 1.0 : 0.3,
      ttl: isMine ? 40 : 20,
    });
  }

  /**
   * 車両特殊武装発射処理。
   * 搭載中の車両武装（爆弾・マシンガン・オイル・地雷）を消費してワールドへ生成する。
   * driveVehicle の武装分岐を分離して認知的複雑度を10以下に抑えるため切り出している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   */
  private fireEquippedVehicleWeapon(p: PlayerEntity, v: VehicleActor): void {
    v.vehicleWeaponAmmo -= 1;
    if (v.vehicleWeapon === 'car_bomb') {
      v.bombTimer = 5.0;
      v.vehicleFireCooldown = 1.0;
    } else if (v.vehicleWeapon === 'machine_gun') {
      this.fireVehicleMachineGun(p, v);
    } else if (v.vehicleWeapon === 'oil_slick' || v.vehicleWeapon === 'mine') {
      this.deployVehicleHazard(p, v, v.vehicleWeapon === 'mine');
    }
    if (v.vehicleWeaponAmmo <= 0) {
      v.vehicleWeapon = null;
    }
  }

  /**
   * 放水車による他プレイヤー押し戻し処理。
   * 放水射撃中に近接する徒歩プレイヤーを放射方向へ押し出す。
   * driveVehicle のループネストを分離するため切り出している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の放水車
   * @param dt 経過時間（秒）
   */
  private pushPlayersByWaterCannon(p: PlayerEntity, v: VehicleActor, dt: number): void {
    for (const other of this.world.players.values()) {
      if (other.id === p.id || !other.alive || other.vehicleId) continue;
      const dx = other.x - v.x;
      const dy = other.y - v.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 10 && dist > 0.1) {
        other.x += (dx / dist) * 12 * dt;
        other.y += (dy / dist) * 12 * dt;
      }
    }
  }

  /**
   * プレイヤー車両運転処理。
   * カメラパンや滞空状態の判定後、車両の操舵・サイレン/クラクション・武装発射および放水銃を実行する。
   * 毎フレームのプレイヤー車両操作入力を車両物理へ反映するため。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   */
  driveVehicle(p: PlayerEntity, v: VehicleActor, input: PlayerInputState, dt: number): void {
    if ((input.actions & InputAction.CAMERA_PAN) !== 0) {
      v.honking = false;
      return;
    }
    // 耐久度 0 の炎上中と滞空時はアクセル・ブレーキ・ステアリング操作無効
    // (visual_update_daytime_tokyo_spec §8.4 / vehicle_physics_spec 3.4節)
    if (isVehicleBurningOut(v) || v.z > this.world.getGroundElevationAt(v.x, v.y, v.z) + 0.1) {
      v.throttleActive = false;
      v.braking = false;
      v.honking = false;
      return;
    }

    this.applyVehicleDriveSteering(v, input, dt);

    const spec = VEHICLES[v.category];
    const specialHeld = (input.actions & InputAction.SPECIAL) !== 0;
    const isSpecialEmergency =
      spec.specialAction === 'siren' || spec.specialAction === 'siren_heal' || spec.specialAction === 'water_cannon';

    if (
      specialHeld &&
      !p.lastSpecialPressed &&
      (spec.specialAction === 'siren' || spec.specialAction === 'siren_heal')
    ) {
      v.sirenActive = !v.sirenActive;
    }
    v.honking = isSpecialEmergency ? false : specialHeld;
    p.lastSpecialPressed = specialHeld;

    if (v.vehicleFireCooldown > 0) {
      v.vehicleFireCooldown = Math.max(0, v.vehicleFireCooldown - dt);
    }

    const fireHeld = (input.actions & InputAction.FIRE) !== 0;
    if (fireHeld && v.vehicleWeapon && v.vehicleWeaponAmmo > 0 && v.vehicleFireCooldown <= 0) {
      this.fireEquippedVehicleWeapon(p, v);
    }

    if (fireHeld && spec.specialAction === 'water_cannon') {
      this.world.combat.fireWaterCannon(v, dt);
      this.pushPlayersByWaterCannon(p, v, dt);
    }
  }

  /**
   * 車両タイマー減算およびZ軸重力追従更新。
   * 爆発状態リセット、各種タイマー減算、滞空落下・地形追従および爆破カウントダウンを処理する。
   * updateVehicle の前段処理を分離して認知的複雑度を下げるため切り出している。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   * @returns 爆発が発生して以降の物理更新をスキップする場合は true、それ以外は地形高度
   */
  /**
   * 車両状態・重力更新処理。
   * 爆発済み車両の状態リセット、タイマー減算、およびZ軸重力落下の更新を行う。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   * @returns 車両位置の地面高さ
   */
  private updateVehicleStateAndGravity(v: VehicleActor, dt: number): number {
    if (v.exploded) {
      v.resetExplodedState(dt);
    } else if (!v.driverId && !v.isNpc) {
      v.honking = false;
    }

    v.tickTimers(dt);

    const vehGroundZ = this.world.getGroundElevationAt(v.x, v.y, v.z);
    return v.stepZGravity(dt, vehGroundZ);
  }

  /**
   * 車両タイマー・起爆更新処理。
   * 状態・重力更新後、誘爆タイマーやカーボムタイマーを進行させ期限到達時に車両を爆発させる。
   * updateVehicle 内の爆発チェックを分離して早期リターンを明確にするため。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   * @returns 爆発しなかった場合は地面高さ、爆発した場合は null
   */
  private updateVehicleTimersAndExplosion(v: VehicleActor, dt: number): number | null {
    const vehGroundZ = this.updateVehicleStateAndGravity(v, dt);
    if (v.exploded) return vehGroundZ;

    if (v.chainExplosionTimer > 0) {
      v.chainExplosionTimer -= dt;
      if (v.chainExplosionTimer <= 0) {
        v.chainExplosionTimer = 0;
        this.explodeVehicle(v);
        return null;
      }
    }
    if (v.bombTimer > 0) {
      v.bombTimer -= dt;
      if (v.bombTimer <= 0) {
        this.explodeVehicle(v, 'EXPLODE_LARGE');
        return null;
      }
    }
    return vehGroundZ;
  }

  /**
   * 車両のサブステップ移動および建物衝突解決。
   * 高速走行時のすり抜けを防ぐため移動距離に応じた分割ステップで座標更新と建物衝突解決を行う。
   * updateVehicleMotionAndTireCoat の認知的複雑度を10以下に抑えるため分離している。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   */
  private stepVehicleSubMovement(v: VehicleActor, dt: number): void {
    const moveDist = Math.hypot(v.vx * dt, v.vy * dt);
    const subSteps = Math.min(8, Math.max(1, Math.ceil(moveDist / 0.5)));
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      v.x += v.vx * subDt;
      v.y += v.vy * subDt;
      if (v.vz === 0) {
        const subGroundZ = this.world.getGroundElevationAt(v.x, v.y, v.z);
        if (v.z <= subGroundZ + 0.05) v.z = subGroundZ;
      }
      this.clampPlayerVehicleToBounds(v);
      this.resolveVehicleBuildingCollisions(v);
    }
  }

  /**
   * 車両角速度の積分および減衰処理。
   * 衝突等で生じた角速度を車体角度へ積分し、指数減衰で収束させる。
   * updateVehicleMotionAndTireCoat の認知的複雑度を10以下に抑えるため切り出している。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   */
  private integrateVehicleAngularMotion(v: VehicleActor, dt: number): void {
    if (v.omega === 0) return;
    v.angle += v.omega * dt;
    v.omega *= Math.exp(-VEHICLE_ANGULAR_DAMPING * dt);
    if (Math.abs(v.omega) < 1e-4) v.omega = 0;
  }

  /**
   * 路面タイルに応じたタイヤ汚れ更新。
   * 公園・水面タイル通過時にタイヤ汚れコードを付与し、通常路面では血痕以外の汚れをリセットする。
   * updateVehicleMotionAndTireCoat の認知的複雑度を10以下に抑えるため切り出している。
   * @param v 対象車両
   */
  private updateVehicleTireCoat(v: VehicleActor): void {
    const tile = this.world.getTileAtWorld(v.x, v.y);
    if (tile === TileType.PARK) v.tireCoat = 1;
    else if (tile === TileType.WATER) v.tireCoat = 3;
    else if (v.tireCoat !== 2) v.tireCoat = 0;
  }

  /**
   * ドリフト残時間に基づく横方向・前後方向の減衰係数を算出する
   * @param v 対象車両
   * @param handbrakeSlide ハンドブレーキ滑り係数
   * @param rearEndStability リア安定性係数
   * @param dt 経過秒
   * @returns ドリフト状態・横減衰係数・前後減衰係数
   */
  private resolveMotionDamping(
    v: VehicleActor,
    handbrakeSlide: number,
    rearEndStability: number,
    dt: number,
  ): { isDrifting: boolean; kLat: number; kFwd: number } {
    const driftRemaining = Math.max(0, (this.driftTimers.get(v.id) ?? 0) - dt);
    if (driftRemaining > 0) this.driftTimers.set(v.id, driftRemaining);
    else this.driftTimers.delete(v.id);
    const isDrifting = driftRemaining > 0;

    let kLat = Math.max(4.5, rearEndStability * 2.2);
    if (v.handbraking) kLat = Math.max(0.45, (1.0 - handbrakeSlide) * 2.2);
    else if (isDrifting) kLat = Math.max(2.4, (1.0 - handbrakeSlide * 0.5) * 4.5);

    let kFwd = 2.5;
    if (isDrifting && !v.handbraking && v.driverId && !v.exploded) kFwd = 0.45;
    else if (v.driverId || v.exploded) kFwd = 0.55;

    return { isDrifting, kLat, kFwd };
  }

  /**
   * 車両運動・タイヤ痕更新処理。
   * 横滑り・前進抵抗・スキッド判定を適用してサブステップ移動を行い、路面に応じたタイヤ汚れを更新する。
   * ドリフト感や路面エフェクトを車両物理ステップ内で一貫して処理するため。
   * @param v 対象車両
   * @param vehGroundZ 車両位置の地面高さ
   * @param dt 経過時間（秒）
   */
  private updateVehicleMotionAndTireCoat(v: VehicleActor, vehGroundZ: number, dt: number): void {
    const spec = VEHICLES[v.category];
    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const rightX = -fwdY;
    const rightY = fwdX;
    const fwdVel = v.vx * fwdX + v.vy * fwdY;
    const latVel = v.vx * rightX + v.vy * rightY;

    const { isDrifting, kLat, kFwd } = this.resolveMotionDamping(v, spec.handbrakeSlide, spec.rearEndStability, dt);
    const rawDampedLat = latVel * Math.exp(-kLat * dt);
    const dampedLat =
      isDrifting && !v.handbraking ? Math.sign(rawDampedLat) * Math.min(Math.abs(rawDampedLat), 9.5) : rawDampedLat;
    const dampedFwd = fwdVel * Math.exp(-kFwd * dt);

    v.vx = fwdX * dampedFwd + rightX * dampedLat;
    v.vy = fwdY * dampedFwd + rightY * dampedLat;

    this.integrateVehicleAngularMotion(v, dt);

    const curSpeed = Math.hypot(v.vx, v.vy);
    const wheelSpin = !v.exploded && v.throttleActive && curSpeed < 6.0 && spec.skidThreshold < 0.7;
    const isSkidCondition =
      Math.abs(latVel) > spec.skidThreshold * 2.2 ||
      (isDrifting && curSpeed > 4.0) ||
      (v.handbraking && curSpeed > 4.0) ||
      (v.braking && curSpeed > 6.0) ||
      wheelSpin;
    v.drifting = !v.exploded && v.z <= vehGroundZ + 0.1 && (isDrifting || v.handbraking);
    v.skidding = !v.exploded && v.z <= vehGroundZ + 0.1 && isSkidCondition;

    if (!v.driverId || v.exploded) {
      v.handbraking = false;
      v.braking = false;
    }

    this.stepVehicleSubMovement(v, dt);
    this.updateVehicleTireCoat(v);
  }

  /**
   * 車両と単一プレイヤーの接触・轢殺処理。
   * OBB接触時にプレイヤーを外周へ押し出し、高速衝突時は轢殺ダメージとノックバックを適用する。
   * resolveVehiclePlayerRamming の認知的複雑度を10以下に抑えるため分離している。
   * @param v 対象車両
   * @param target 対象プレイヤー
   * @param speed 車両の現在速度
   * @returns 轢殺ダメージが発生した場合は true
   */
  private handleVehiclePlayerContact(v: VehicleActor, target: PlayerEntity, speed: number): boolean {
    const contact = computeVehicleObbContact(target.x, target.y, target.radius, v);
    if (!contact.hit) return false;

    const pushX = target.x + contact.nx * contact.penetration;
    const pushY = target.y + contact.ny * contact.penetration;
    if (!this.world.isPointBlocked(pushX, pushY, target.radius)) {
      target.x = pushX;
      actorSetPos(target, pushX, pushY);
    }

    if (speed <= 2.5 || (target.vehicleRamCooldown ?? 0) > 0) return false;

    const dmg = computeVehiclePedestrianImpactDamage(v, contact.damageNx, contact.damageNy, target.stunTimer > 0);
    if (dmg <= 0) return false;

    this.world.damagePlayer(target.id, dmg, v.driverId, KillCause.VEHICLE_RAM, 'vehicle_ram');
    this.world.recentVehicleRunOvers.push({ x: target.x, y: target.y, speed });
    target.vehicleRamCooldown = 0.45;
    const kbX = target.x + contact.nx * 0.6;
    const kbY = target.y + contact.ny * 0.6;
    if (!this.world.isPointBlocked(kbX, kbY, target.radius)) {
      target.x = kbX;
      target.y = kbY;
    }
    v.tireCoat = 2;
    return true;
  }

  /**
   * 車両対プレイヤー轢殺解決。
   * 車両と各プレイヤーの接触判定・押し出し・轢殺ダメージを実行し、血痕タイヤ汚れを更新する。
   * 車両走行中の対人衝突処理を1ステップにまとめるため。
   * @param v 対象車両
   */
  private resolveVehiclePlayerRamming(v: VehicleActor): void {
    const speedSq = v.vx * v.vx + v.vy * v.vy;
    const speed = speedSq > 0 ? Math.sqrt(speedSq) : 0;
    const spec = VEHICLES[v.category];
    const carTopZ = v.z + spec.heightMeters;
    const boundPad = (spec.lengthMeters + spec.widthMeters) * 0.5 + 1.0;
    let rammed = false;

    for (const target of this.world.players.values()) {
      if (!target.alive || target.vehicleId || target.id === v.driverId || target.z >= carTopZ - 0.1) continue;
      if (Math.abs(target.x - v.x) > boundPad || Math.abs(target.y - v.y) > boundPad) continue;
      if (this.handleVehiclePlayerContact(v, target, speed)) {
        rammed = true;
      }
    }

    if (!rammed && v.tireCoat === 2 && speed > 0.5) {
      v.tireCoat = 0;
    }
  }

  /**
   * 車両炎上ライフサイクル更新。
   * HP割合に応じた発煙・炎上状態の更新、炎上スリップダメージ、およびHP0到達後の猶予爆発を処理する。
   * 車両破壊までの段階的な視覚変化と爆発猶予を実現するため。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   */
  private updateVehicleBurnLifecycle(v: VehicleActor, dt: number): void {
    if (v.exploded) return;
    v.isSmoking = vehicleHpRatio(v.hp, v.maxHp) < VEHICLE_SMOKE_HP_RATIO;
    v.isBurning = v.onFire || v.hp <= 0;
    // 武器で火が付いた車両は以前どおり操作でき、耐久度が毎秒 5 減る
    if (v.hp > 0) {
      if (v.onFire) v.hp -= 5 * dt;
      v.burnGraceTimer = 0;
      return;
    }
    // 耐久度 0 で炎上する。炎上中は操作できず、導火線の秒数で大爆発する（§8.4）
    v.onFire = true;
    if (v.chainExplosionTimer > 0 || v.bombTimer > 0) return;

    if (v.burnGraceTimer <= 0) {
      v.burnGraceTimer = VEHICLE_BURN_FUSE_SEC;
      return;
    }
    v.burnGraceTimer -= dt;
    if (v.burnGraceTimer <= 0) {
      this.explodeVehicle(v, 'EXPLODE_LARGE', null, false);
    }
  }

  /**
   * 車両1ティック物理更新。
   * タイマー・重力・移動・対人轢殺・炎上ライフサイクルを順次更新する。
   * ワールド内の全車両に共通の物理ステップを適用するため。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   */
  updateVehicle(v: VehicleActor, dt: number): void {
    if (v.isRailVehicle()) return;
    const vehGroundZ = this.updateVehicleTimersAndExplosion(v, dt);
    if (vehGroundZ === null) return;

    this.updateVehicleMotionAndTireCoat(v, vehGroundZ, dt);
    this.resolveVehiclePlayerRamming(v);
    this.updateVehicleBurnLifecycle(v, dt);
  }

  /**
   * 車両部位別損傷マスク更新。
   * 衝突座標を車両ローカル座標へ変換し、前後左右の該当部位ビットを損傷マスクに記録してヒットフラッシュを発火する。
   * 車体の衝突箇所に応じた見た目上の凹み・損傷表現を反映するため。
   * @param v 対象車両
   * @param hitX 衝突ワールドX座標
   * @param hitY 衝突ワールドY座標
   */
  applyVehicleQuadrantDamage(v: VehicleActor, hitX: number, hitY: number): void {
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

  /**
   * 建物タイルの内部エッジ判定。
   * 指定された分離軸方向が隣接建物タイルへ向かう内部エッジであるかを判定し、壁面擦過時の引っかかりを防ぐ。
   * resolveVehicleBuildingCollisions の複雑度を削減するため切り出している。
   * @param axisIndex 分離軸インデックス (0:X, 1:Y, 2/3:車両軸)
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param nx 法線X成分
   * @param ny 法線Y成分
   * @returns 内部エッジであれば true
   */
  private isInternalBuildingEdge(axisIndex: number, tx: number, ty: number, nx: number, ny: number): boolean {
    if (axisIndex === 0) {
      return this.world.mapQuery.isBuildingTile(tx + (nx > 0 ? 1 : -1), ty);
    }
    if (axisIndex === 1) {
      return this.world.mapQuery.isBuildingTile(tx, ty + (ny > 0 ? 1 : -1));
    }
    const blockedX = Math.abs(nx) > 0.25 && this.world.mapQuery.isBuildingTile(tx + Math.sign(nx), ty);
    const blockedY = Math.abs(ny) > 0.25 && this.world.mapQuery.isBuildingTile(tx, ty + Math.sign(ny));
    return blockedX || blockedY;
  }

  /**
   * 車両OBBと単一建物タイルのSAT貫通評価。
   * 指定タイルとの最小外部貫通深度および脱出法線を算出する。
   * 多重ループのネストを解消して認知的複雑度を10以下に抑えるため切り出している。
   * @param v 対象車両
   * @param tx タイルX座標
   * @param ty タイルY座標
   * @param ts タイルサイズ
   * @param halfL 車両半長
   * @param halfW 車両半幅
   * @param fx 車両前方向X
   * @param fy 車両前方向Y
   * @param rx 車両右方向X
   * @param ry 車両右方向Y
   * @param axes SAT分離軸配列
   * @returns 貫通量と法線（分離または内部エッジのみの場合は null）
   */
  /**
   * 車両 OBB と軸平行矩形の SAT 貫通量と押し出し法線を評価する
   * @param v 対象車両
   * @param boxCx 矩形中心 X
   * @param boxCy 矩形中心 Y
   * @param boxHalfW 矩形半幅
   * @param boxHalfD 矩形半奥行
   * @param halfL 車両半長
   * @param halfW 車両半幅
   * @param fx 車両前方向 X
   * @param fy 車両前方向 Y
   * @param rx 車両右方向 X
   * @param ry 車両右方向 Y
   * @param axes SAT 分離軸配列
   * @param tileTx 4m グリッドタイルの場合の X 座標 (内部エッジ除去用, -1 で無効)
   * @param tileTy 4m グリッドタイルの場合の Y 座標 (内部エッジ除去用, -1 で無効)
   */
  private evaluateBoxSatOverlap(
    v: VehicleActor,
    boxCx: number,
    boxCy: number,
    boxHalfW: number,
    boxHalfD: number,
    halfL: number,
    halfW: number,
    fx: number,
    fy: number,
    rx: number,
    ry: number,
    axes: ReadonlyArray<readonly [number, number]>,
    tileTx = -1,
    tileTy = -1,
  ): void {
    const dx = v.x - boxCx;
    const dy = v.y - boxCy;
    let minExteriorOverlap = Infinity;
    let extNx = 0;
    let extNy = 0;

    for (let a = 0; a < axes.length; a++) {
      const [ax, ay] = axes[a];
      const distProj = dx * ax + dy * ay;
      const projCar = Math.abs(fx * ax + fy * ay) * halfL + Math.abs(rx * ax + ry * ay) * halfW;
      const projBox = Math.abs(ax) * boxHalfW + Math.abs(ay) * boxHalfD;
      const overlap = projCar + projBox - Math.abs(distProj);
      if (overlap <= 0) return;

      const sign = distProj >= 0 ? 1 : -1;
      const nx = ax * sign;
      const ny = ay * sign;
      if (tileTx >= 0 && this.isInternalBuildingEdge(a, tileTx, tileTy, nx, ny)) continue;
      if (overlap < minExteriorOverlap) {
        minExteriorOverlap = overlap;
        extNx = nx;
        extNy = ny;
      }
    }

    this.recordDeeperSatOverlap(minExteriorOverlap, extNx, extNy);
  }

  /**
   * 1 軸に対する車両 OBB と凸多角形の重なり量を算出し、最小貫通候補を更新する
   * @param v 対象車両
   * @param poly 凸多角形頂点列
   * @param centroidX 多角形重心 X
   * @param centroidY 多角形重心 Y
   * @param ax 分離軸 X（単位ベクトル）
   * @param ay 分離軸 Y（単位ベクトル）
   * @param halfL 車両半長
   * @param halfW 車両半幅
   * @param fx 車両前方向 X
   * @param fy 車両前方向 Y
   * @param rx 車両右方向 X
   * @param ry 車両右方向 Y
   * @returns 重なり量と押し出し法線（分離している場合は null）
   */
  private testObbPolygonAxis(
    v: VehicleActor,
    poly: ReadonlyArray<readonly [number, number]>,
    centroidX: number,
    centroidY: number,
    ax: number,
    ay: number,
    halfL: number,
    halfW: number,
    fx: number,
    fy: number,
    rx: number,
    ry: number,
  ): { overlap: number; nx: number; ny: number } | null {
    const carC = v.x * ax + v.y * ay;
    const carR = Math.abs(fx * ax + fy * ay) * halfL + Math.abs(rx * ax + ry * ay) * halfW;
    let pMin = Infinity;
    let pMax = -Infinity;
    for (const [px, py] of poly) {
      const p = px * ax + py * ay;
      if (p < pMin) pMin = p;
      if (p > pMax) pMax = p;
    }
    const overlap = Math.min(carC + carR, pMax) - Math.max(carC - carR, pMin);
    if (overlap <= 0) return null;
    const sign = (v.x - centroidX) * ax + (v.y - centroidY) * ay >= 0 ? 1 : -1;
    return { overlap, nx: ax * sign, ny: ay * sign };
  }

  /**
   * 車両 OBB と凸多角形建物との SAT 重なりを評価し、より深い貫通候補へ記録する
   * @param v 対象車両
   * @param poly 凸多角形頂点列
   * @param halfL 車両半長
   * @param halfW 車両半幅
   * @param fx 車両前方向 X
   * @param fy 車両前方向 Y
   * @param rx 車両右方向 X
   * @param ry 車両右方向 Y
   */
  private evaluatePolygonSatOverlap(
    v: VehicleActor,
    poly: ReadonlyArray<readonly [number, number]>,
    halfL: number,
    halfW: number,
    fx: number,
    fy: number,
    rx: number,
    ry: number,
  ): void {
    let cx = 0;
    let cy = 0;
    for (const [px, py] of poly) {
      cx += px;
      cy += py;
    }
    cx /= poly.length;
    cy /= poly.length;

    let minOverlap = Infinity;
    let bestNx = 0;
    let bestNy = 0;

    /**
     * 1 本の分離軸を評価し、重なりが無ければ false を返す
     * @param ax 分離軸 X
     * @param ay 分離軸 Y
     * @returns 重なりがあれば true
     */
    const tryAxis = (ax: number, ay: number): boolean => {
      const hit = this.testObbPolygonAxis(v, poly, cx, cy, ax, ay, halfL, halfW, fx, fy, rx, ry);
      if (!hit) return false;
      if (hit.overlap < minOverlap) {
        minOverlap = hit.overlap;
        bestNx = hit.nx;
        bestNy = hit.ny;
      }
      return true;
    };

    if (!tryAxis(fx, fy) || !tryAxis(rx, ry)) return;
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % poly.length];
      const ex = bx - ax;
      const ey = by - ay;
      const len = Math.hypot(ex, ey);
      if (len < 1e-6) continue;
      if (!tryAxis(-ey / len, ex / len)) return;
    }

    this.recordDeeperSatOverlap(minOverlap, bestNx, bestNy);
  }

  /**
   * 検出された最小外部貫通が現在の最大貫通を上回る場合に記録する
   * @param overlap 最小外部貫通量
   * @param nx 法線 X
   * @param ny 法線 Y
   */
  private recordDeeperSatOverlap(overlap: number, nx: number, ny: number): void {
    if (overlap > this.bestSatBuf.deepestOverlap && Number.isFinite(overlap)) {
      this.bestSatBuf.deepestOverlap = overlap;
      this.bestSatBuf.resolveNx = nx;
      this.bestSatBuf.resolveNy = ny;
    }
  }

  /**
   * 車両周辺建物タイルの最大貫通検出。
   * 車両のバウンディング範囲内の建物タイルを走査し、最も深い貫通方向を返す。
   * resolveVehicleBuildingCollisions の走査ループを分離するため切り出している。
   * @param v 対象車両
   * @param boundHalfX 車両AABB半幅X
   * @param boundHalfY 車両AABB半幅Y
   * @param ts タイルサイズ
   * @param halfL 車両半長
   * @param halfW 車両半幅
   * @param fx 車両前方向X
   * @param fy 車両前方向Y
   * @param rx 車両右方向X
   * @param ry 車両右方向Y
   * @param axes SAT分離軸配列
   * @returns 最大貫通量と解決法線
   */
  private findDeepestBuildingOverlap(
    v: VehicleActor,
    boundHalfX: number,
    boundHalfY: number,
    ts: number,
    halfL: number,
    halfW: number,
    fx: number,
    fy: number,
    rx: number,
    ry: number,
    axes: ReadonlyArray<readonly [number, number]>,
  ): { deepestOverlap: number; resolveNx: number; resolveNy: number } {
    const minTx = Math.floor((v.x - boundHalfX) / ts);
    const maxTx = Math.floor((v.x + boundHalfX) / ts);
    const minTy = Math.floor((v.y - boundHalfY) / ts);
    const maxTy = Math.floor((v.y + boundHalfY) / ts);
    const checkRadius = Math.max(boundHalfX, boundHalfY);

    this.bestSatBuf.deepestOverlap = 0;
    this.bestSatBuf.resolveNx = 0;
    this.bestSatBuf.resolveNy = 0;
    const halfTile = ts * 0.5;
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (!this.world.mapQuery.isTileBlockedForZ(tx, ty, v.z, v.x, v.y, checkRadius)) continue;
        this.evaluateBoxSatOverlap(
          v,
          (tx + 0.5) * ts,
          (ty + 0.5) * ts,
          halfTile,
          halfTile,
          halfL,
          halfW,
          fx,
          fy,
          rx,
          ry,
          axes,
          tx,
          ty,
        );
      }
    }
    const boxes = this.world.mapQuery.getActiveBuildingBoxesNear(
      v.x - boundHalfX,
      v.x + boundHalfX,
      v.y - boundHalfY,
      v.y + boundHalfY,
      v.z,
    );
    for (const box of boxes) {
      if (box.polygon && box.polygon.length >= 3) {
        this.evaluatePolygonSatOverlap(v, box.polygon, halfL, halfW, fx, fy, rx, ry);
        continue;
      }
      this.evaluateBoxSatOverlap(
        v,
        (box.minX + box.maxX) * 0.5,
        (box.minY + box.maxY) * 0.5,
        (box.maxX - box.minX) * 0.5,
        (box.maxY - box.minY) * 0.5,
        halfL,
        halfW,
        fx,
        fy,
        rx,
        ry,
        axes,
      );
    }
    return this.bestSatBuf;
  }

  /**
   * 車両の有向境界ボックス(OBB)と建物タイル(AABB)の衝突をSAT(分離軸定理)で解決し、
   * 建物内へのめり込み・スタックを防ぎつつ壁面擦過スライドと反発・火花・ダメージを適用する。
   */
  /**
   * 建物擦過時の火花・部位ダメージ適用。
   * 一定以上の衝撃速度で壁面へ衝突した際に火花エフェクト・部位損傷・HP減算を実行する。
   * resolveVehicleBuildingCollisions の認知的複雑度を10以下に抑えるため分離している。
   * @param v 対象車両
   * @param maxImpact ステップ内の最大法線衝撃速度
   * @param hitX 衝突点X座標
   * @param hitY 衝突点Y座標
   * @param hitNx 衝突法線X
   * @param hitNy 衝突法線Y
   */
  private emitScrapeImpactEffects(
    v: VehicleActor,
    maxImpact: number,
    hitX: number,
    hitY: number,
    hitNx: number,
    hitNy: number,
  ): void {
    if (maxImpact <= 3.0) return;
    const spec = VEHICLES[v.category];
    this.world.recentSparks.push({
      x: hitX,
      y: hitY,
      vx: hitNx * maxImpact * 0.35 + v.vx * 0.5,
      vy: hitNy * maxImpact * 0.35 + v.vy * 0.5,
      paintHex: spec.colorHex,
      kind: 'scrape_spark',
      impact: maxImpact,
      z: v.z,
    });
    this.applyVehicleQuadrantDamage(v, hitX, hitY);
    if (maxImpact > 12) {
      v.hp -= maxImpact * 0.8 * spec.antiStrength;
    }
  }

  /**
   * 車両対建物衝突解決。
   * 車両OBBと建物タイルの重なりを反復SATで解消し、衝突反発と擦過火花・損傷エフェクトを発生させる。
   * 高速走行時や斜め衝突時でも車両が建物に埋まらず壁沿いに滑るようにするため。
   * @param v 対象車両
   * @param emitEffects 火花・損傷エフェクトを発生させる場合は true
   */
  resolveVehicleBuildingCollisions(v: VehicleActor, emitEffects = true): void {
    const cached = this.cleanBuildingPoseCache.get(v);
    if (cached && cached.x === v.x && cached.y === v.y && cached.z === v.z && cached.angle === v.angle) {
      return;
    }
    const spec = VEHICLES[v.category];
    const halfL = spec.lengthMeters * 0.5;
    const halfW = spec.widthMeters * 0.5;
    const ts = this.world.map.tileSize;
    const fx = Math.cos(v.angle);
    const fy = Math.sin(v.angle);
    const rx = -fy;
    const ry = fx;
    const boundHalfX = Math.abs(fx) * halfL + Math.abs(rx) * halfW;
    const boundHalfY = Math.abs(fy) * halfL + Math.abs(ry) * halfW;
    const axes = this.satAxesBuf;
    axes[2][0] = fx;
    axes[2][1] = fy;
    axes[3][0] = rx;
    axes[3][1] = ry;

    let maxImpactThisStep = 0;
    let bestHitX = v.x;
    let bestHitY = v.y;
    let bestHitNx = 0;
    let bestHitNy = 0;

    for (let iter = 0; iter < 4; iter++) {
      const { deepestOverlap, resolveNx, resolveNy } = this.findDeepestBuildingOverlap(
        v,
        boundHalfX,
        boundHalfY,
        ts,
        halfL,
        halfW,
        fx,
        fy,
        rx,
        ry,
        axes,
      );
      if (deepestOverlap <= 1e-4) break;

      v.x += resolveNx * (deepestOverlap + 1e-3);
      v.y += resolveNy * (deepestOverlap + 1e-3);

      const vn = v.vx * resolveNx + v.vy * resolveNy;
      if (vn >= 0) continue;

      const impact = -vn;
      if (impact > maxImpactThisStep) {
        maxImpactThisStep = impact;
        bestHitNx = resolveNx;
        bestHitNy = resolveNy;
        const contactOffset =
          Math.abs(fx * resolveNx + fy * resolveNy) * halfL + Math.abs(rx * resolveNx + ry * resolveNy) * halfW;
        bestHitX = v.x - resolveNx * contactOffset;
        bestHitY = v.y - resolveNy * contactOffset;
      }
      v.vx -= 1.3 * vn * resolveNx;
      v.vy -= 1.3 * vn * resolveNy;
      this.guideVehicleAlongWall(v, fx, fy, resolveNx, resolveNy);
    }

    if (emitEffects) {
      this.emitScrapeImpactEffects(v, maxImpactThisStep, bestHitX, bestHitY, bestHitNx, bestHitNy);
    }
    this.updateCleanBuildingPoseCache(v, cached);
  }

  /**
   * 車両が壁面と接触した際に、壁に張り付いて停止しないよう車体向きを接線方向へ誘導する
   * @param v 対象車両
   * @param fx 車体前方単位ベクトル X
   * @param fy 車体前方単位ベクトル Y
   * @param nx 壁法線 X
   * @param ny 壁法線 Y
   */
  private guideVehicleAlongWall(v: VehicleActor, fx: number, fy: number, nx: number, ny: number): void {
    const tx = -ny;
    const ty = nx;
    const speedSq = v.vx * v.vx + v.vy * v.vy;
    const refX = speedSq > 0.25 ? v.vx : fx;
    const refY = speedSq > 0.25 ? v.vy : fy;
    const sign = refX * tx + refY * ty >= 0 ? 1 : -1;
    const slideX = tx * sign;
    const slideY = ty * sign;
    if (fx * slideX + fy * slideY <= 0.05) return;
    const targetAngle = Math.atan2(slideY, slideX);
    const diff = Math.atan2(Math.sin(targetAngle - v.angle), Math.cos(targetAngle - v.angle));
    v.angle += Math.max(-0.08, Math.min(0.08, diff * 0.15));
  }

  /**
   * 建物衝突解決済み車両の座標・姿勢キャッシュを更新する
   * @param v 対象車両
   * @param cached 既存キャッシュエントリ（未登録時は undefined）
   */
  private updateCleanBuildingPoseCache(
    v: VehicleActor,
    cached: { x: number; y: number; z: number; angle: number } | undefined,
  ): void {
    if (cached) {
      cached.x = v.x;
      cached.y = v.y;
      cached.z = v.z;
      cached.angle = v.angle;
    } else {
      this.cleanBuildingPoseCache.set(v, { x: v.x, y: v.y, z: v.z, angle: v.angle });
    }
  }

  /**
   * 車両間衝突クールダウン減衰処理。
   * 同一車両ペアの連続ダメージを防ぐクールダウンマップを1ティック分減算する。
   * resolveVehicleCollisions の複雑度を下げるため分離している。
   * @param dtApprox 1ティック近似時間（秒）
   */
  private decayVehicleDamageCooldowns(dtApprox: number): void {
    for (const [key, cd] of this.vehicleDamageCooldowns.entries()) {
      if (cd <= dtApprox) this.vehicleDamageCooldowns.delete(key);
      else this.vehicleDamageCooldowns.set(key, cd - dtApprox);
    }
  }

  /**
   * 車両ペア衝突時の力積・回転角速度適用。
   * 接触点での相対速度から法線力積（反発）と接線力積（クーロン摩擦）を算出し、
   * 質量・慣性モーメントに応じて両車両の速度および角速度(omega)を更新する。
   * resolveVehicleCollisions の分岐を分離して複雑度を10以下に抑えるため切り出している。
   * @param a 車両A
   * @param b 車両B
   * @param col OBB衝突結果
   * @param massA 車両Aの質量
   * @param massB 車両Bの質量
   */
  private applyVehiclePairImpulse(
    a: VehicleActor,
    b: VehicleActor,
    col: VehicleObbObbCollision,
    massA: number,
    massB: number,
  ): void {
    const { nx, ny, contactX, contactY } = col;
    const rAx = contactX - a.x;
    const rAy = contactY - a.y;
    const rBx = contactX - b.x;
    const rBy = contactY - b.y;

    const vContactAx = a.vx - a.omega * rAy;
    const vContactAy = a.vy + a.omega * rAx;
    const vContactBx = b.vx - b.omega * rBy;
    const vContactBy = b.vy + b.omega * rBx;

    const rvx = vContactBx - vContactAx;
    const rvy = vContactBy - vContactAy;
    const vn = rvx * nx + rvy * ny;
    if (vn >= -0.05) return;

    const specA = VEHICLES[a.category];
    const specB = VEHICLES[b.category];
    const invMassA = 1 / massA;
    const invMassB = 1 / massB;
    const invInertiaA = 12 / (massA * (specA.lengthMeters ** 2 + specA.widthMeters ** 2));
    const invInertiaB = 12 / (massB * (specB.lengthMeters ** 2 + specB.widthMeters ** 2));

    const rACrossN = rAx * ny - rAy * nx;
    const rBCrossN = rBx * ny - rBy * nx;
    const denomN = invMassA + invMassB + rACrossN * rACrossN * invInertiaA + rBCrossN * rBCrossN * invInertiaB;
    const jn = (-(1 + VEHICLE_COLLISION_RESTITUTION) * vn) / denomN;

    const tx = -ny;
    const ty = nx;
    const vt = rvx * tx + rvy * ty;
    const rACrossT = rAx * ty - rAy * tx;
    const rBCrossT = rBx * ty - rBy * tx;
    const denomT = invMassA + invMassB + rACrossT * rACrossT * invInertiaA + rBCrossT * rBCrossT * invInertiaB;
    const maxJt = VEHICLE_COLLISION_FRICTION * jn;
    const jt = Math.max(-maxJt, Math.min(maxJt, -vt / denomT));

    const jx = jn * nx + jt * tx;
    const jy = jn * ny + jt * ty;
    a.vx -= jx * invMassA;
    a.vy -= jy * invMassA;
    b.vx += jx * invMassB;
    b.vy += jy * invMassB;
    a.omega -= (rAx * jy - rAy * jx) * invInertiaA;
    b.omega += (rBx * jy - rBy * jx) * invInertiaB;

    if (-vn > 0.8) {
      if (!a.exploded && a.isNpc) a.collisionRecoilTimer = Math.max(a.collisionRecoilTimer ?? 0, 0.16);
      if (!b.exploded && b.isNpc) b.collisionRecoilTimer = Math.max(b.collisionRecoilTimer ?? 0, 0.16);
    }
  }

  /**
   * 非戦車車両への衝突ダメージ適用。
   * 車両の進行方向と衝突法線の整合度および車体強度に応じてHPを減算する。
   * applyVehiclePairDamage の認知的複雑度を10以下に抑えるため分離している。
   * @param v ダメージを受ける車両
   * @param dirX 衝突法線X成分（車両から外側向き）
   * @param dirY 衝突法線Y成分（車両から外側向き）
   * @param approachSpeed 接近速度
   * @param massRatio 質量配分比
   */
  private applyDirectionalCollisionDamage(
    v: VehicleActor,
    dirX: number,
    dirY: number,
    approachSpeed: number,
    massRatio: number,
  ): void {
    if (v.category === 'tank') return;
    const spd = Math.hypot(v.vx, v.vy);
    const align = spd > 0.1 ? Math.max(0.25, (v.vx * dirX + v.vy * dirY) / spd) : 1.0;
    v.hp -= approachSpeed * 0.9 * align * massRatio * VEHICLES[v.category].antiStrength;
  }

  /**
   * 車両同士の衝突の破片イベント（visual_update_daytime_tokyo_spec §8.3）
   * 両車の平均速度に、それぞれが押し戻される向きを足した向きへ、各車の車体色の破片を飛ばす。
   * @param a 車両A（法線の始点側）
   * @param b 車両B
   * @param col OBB衝突結果（法線は A → B）
   * @param approachSpeed 接近速度 [m/秒]
   */
  private pushCrashDebrisEvents(
    a: VehicleActor,
    b: VehicleActor,
    col: VehicleObbObbCollision,
    approachSpeed: number,
  ): void {
    if (approachSpeed < CRASH_DEBRIS_MIN_SPEED) return;
    const avgX = (a.vx + b.vx) * 0.5;
    const avgY = (a.vy + b.vy) * 0.5;
    const push = approachSpeed * 0.5;
    for (const [v, sign] of [
      [a, -1],
      [b, 1],
    ] as const) {
      this.world.recentSparks.push({
        x: col.contactX,
        y: col.contactY,
        vx: avgX + col.nx * push * sign,
        vy: avgY + col.ny * push * sign,
        paintHex: VEHICLES[v.category].colorHex,
        kind: 'crash_debris',
        impact: approachSpeed,
        z: v.z,
      });
    }
  }

  /**
   * 戦車衝突時の非戦車車両即破処理。
   * 衝突ペアの一方のみが戦車である場合、相手車両のHPを0にして即座に破壊対象とする。
   * applyVehiclePairDamage の認知的複雑度を10以下に抑えるため分離している。
   * @param a 車両A
   * @param b 車両B
   * @returns 戦車による即破が適用された場合は true
   */
  private tryApplyTankCollisionKill(a: VehicleActor, b: VehicleActor): boolean {
    if (a.category === 'tank' && b.category !== 'tank') {
      b.hp = 0;
      return true;
    }
    if (b.category === 'tank' && a.category !== 'tank') {
      a.hp = 0;
      return true;
    }
    return false;
  }

  /**
   * 車両ペア衝突時のダメージ・物理モード遷移適用。
   * 高速衝突時のNPC物理モード切替・ペア別クールダウン管理・戦車即死および通常ダメージを処理する。
   * resolveVehicleCollisions のダメージ計算を切り出して複雑度を下げるため実装している。
   * @param a 車両A
   * @param b 車両B
   * @param col OBB衝突結果
   * @param approachSpeed 接近速度
   * @param ratioA 車両Aの質量配分比
   * @param ratioB 車両Bの質量配分比
   */
  private applyVehiclePairDamage(
    a: VehicleActor,
    b: VehicleActor,
    col: VehicleObbObbCollision,
    approachSpeed: number,
    ratioA: number,
    ratioB: number,
  ): void {
    if (!a.exploded && a.isNpc) a.aiControlMode = 'physics';
    if (!b.exploded && b.isNpc) b.aiControlMode = 'physics';

    const { nx, ny, contactX, contactY } = col;
    this.world.recentCollisions.push({ x: contactX, y: contactY, speed: approachSpeed });
    if (a.exploded || b.exploded) return;

    const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (this.vehicleDamageCooldowns.has(pairKey)) return;
    this.vehicleDamageCooldowns.set(pairKey, 0.25);
    this.pushCrashDebrisEvents(a, b, col, approachSpeed);

    if (this.tryApplyTankCollisionKill(a, b)) return;

    this.applyDirectionalCollisionDamage(a, nx, ny, approachSpeed, ratioA);
    this.applyDirectionalCollisionDamage(b, -nx, -ny, approachSpeed, ratioB);
  }

  /**
   * 車両ペア間のOBB衝突解決。
   * 広域カリング・SAT判定・質量比押し出し・建物再補正・反発・ダメージを順次実行する。
   * resolveVehicleCollisions の二重ループ本体を分離して複雑度を抑えるため切り出している。
   * @param a 車両A
   * @param b 車両B
   */
  private resolveVehiclePair(a: VehicleActor, b: VehicleActor): void {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (dx * dx + dy * dy > 81.0) return;

    const col = computeVehicleObbObbCollision(a, b, a.vx - b.vx, a.vy - b.vy);
    if (!col.hit || col.penetration <= 0.0005) return;

    const approachSpeed = (a.vx - b.vx) * col.nx + (a.vy - b.vy) * col.ny;
    const massA = VEHICLES[a.category].massRatio * (a.isAnchorPinning ? 2.85 : 1);
    const massB = VEHICLES[b.category].massRatio * (b.isAnchorPinning ? 2.85 : 1);
    const invMassA = 1 / massA;
    const invMassB = 1 / massB;
    const totalMass = massA + massB;
    const ratioA = massB / totalMass;
    const ratioB = massA / totalMass;

    const corrMag =
      (Math.max(col.penetration - VEHICLE_POSITIONAL_SLOP, 0) / (invMassA + invMassB)) * VEHICLE_POSITIONAL_PERCENT;
    a.x -= col.nx * corrMag * invMassA;
    a.y -= col.ny * corrMag * invMassA;
    b.x += col.nx * corrMag * invMassB;
    b.y += col.ny * corrMag * invMassB;
    this.resolveVehicleBuildingCollisions(a, false);
    this.resolveVehicleBuildingCollisions(b, false);

    this.applyVehiclePairImpulse(a, b, col, massA, massB);
    if (approachSpeed > 3) {
      this.applyVehiclePairDamage(a, b, col, approachSpeed, ratioA, ratioB);
    }
  }

  /**
   * 車両配列を X 座標昇順で挿入ソートする（フレーム間でほぼ整列済みのため O(N) に近い）。
   * @param list ソート対象の車両配列
   */
  private sortVehiclesByX(list: VehicleActor[]): void {
    for (let i = 1; i < list.length; i++) {
      const key = list[i];
      const kx = key.x;
      let j = i - 1;
      while (j >= 0 && list[j].x > kx) {
        list[j + 1] = list[j];
        j--;
      }
      list[j + 1] = key;
    }
  }

  /**
   * 全車両間衝突一括解決。
   * 列車を除く全車両を X 軸ソート＋スイープ法で絞り込み、近傍ペアに対してOBB衝突判定・押し出し・反発・ダメージ解決を実行する。
   * 1ティック内の車両同士の重なりと衝突応答を O(N^2) を避けつつ解決するため。
   */
  resolveVehicleCollisions(): void {
    this.decayVehicleDamageCooldowns(1 / 60);
    const list = this.nonTrainVehiclesBuf;
    list.length = 0;
    for (const v of this.world.vehicles.values()) {
      if (v.category !== 'train') list.push(v);
    }
    if (list.length < 2) return;
    this.sortVehiclesByX(list);
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      const maxX = a.x + 9.0;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.x > maxX) break;
        this.resolveVehiclePair(a, b);
      }
    }
  }

  /**
   * 車両爆発時の犯罪スコア加算。
   * 破壊された車両カテゴリに応じた犯罪スコアを犯人プレイヤーへ加算する。
   * explodeVehicle の分岐と複雑度を削減するため切り出している。
   * @param v 爆発した車両
   * @param culpritId 攻撃者ID
   * @param driverId 運転者ID
   */
  private addVehicleExplosionCrimeScore(v: VehicleActor, culpritId: string | null, driverId: string | null): void {
    if (!culpritId || culpritId === driverId || !this.world.rules.config.copsEnabled) return;

    let score: number = CRIME_SCORE_WEIGHTS.civilianVehicleExplode;
    if (v.category === 'police') score = CRIME_SCORE_WEIGHTS.policeCarExplode;
    else if (v.category === 'swat') score = CRIME_SCORE_WEIGHTS.swatVehicleExplode;
    else if (v.category === 'agent_car') score = CRIME_SCORE_WEIGHTS.agentVehicleExplode;
    else if (MILITARY_VEHICLE_CATEGORIES.has(v.category)) score = CRIME_SCORE_WEIGHTS.militaryVehicleExplode;

    this.world.addCrimeScore(culpritId, score, v.x, v.y);
  }

  /**
   * 車両爆発時の乗車ドライバー即死処理。
   * 爆発時に運転席にいる生存プレイヤーの無敵・アーマーを解除し焦げ状態にして即死させる。
   * explodeVehicle の認知的複雑度を10以下に抑えるため分離している。
   * @param driverId 運転者ID
   * @param culpritId 攻撃者ID
   */
  private killDriverOnExplosion(driverId: string | null, culpritId: string | null): void {
    if (!driverId) return;
    const driver = this.world.players.get(driverId);
    if (!driver?.alive) return;

    driver.invulnTimer = 0;
    driver.armor = 0;
    driver.isCharred = true;
    const killAttacker = culpritId ?? driverId;
    const killCause = culpritId && culpritId !== driverId ? KillCause.WEAPON : KillCause.SUICIDE_OR_COP;
    this.world.damagePlayer(driver.id, 999, killAttacker, killCause, 'vehicle_explosion');
  }

  /**
   * 車両爆発処理。
   * 指定車両を爆発済み状態へ遷移させ、運転手の即死処理・NPC通知・犯罪スコア加算・爆発イベント発生を行う。
   * 車両HP0やカーボム起爆などあらゆる車両爆発の最終処理を統一するため。
   * @param v 爆発させる車両エンティティ
   * @param explosionClass 爆発規模クラス
   * @param attackerId 爆発を引き起こした攻撃者ID
   * @param carBomb 車爆弾として扱うか（省略時は EXPLODE_LARGE なら車爆弾）
   */
  explodeVehicle(
    v: VehicleActor,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    attackerId: string | null = null,
    carBomb: boolean = explosionClass === 'EXPLODE_LARGE',
  ): void {
    if (v.exploded) return;
    v.exploded = true;
    v.wreckTimer = VEHICLE_WRECK_DURATION_SEC;
    v.chainExplosionTimer = 0;
    v.bombTimer = 0;
    v.burnGraceTimer = 0;
    v.isSmoking = false;
    v.isBurning = false;
    v.onFire = false;
    v.honking = false;
    v.sirenActive = false;
    v.hp = 0;
    const culpritId = attackerId ?? v.lastDamageBy ?? null;
    const driverId = v.driverId;
    this.killDriverOnExplosion(driverId, culpritId);
    this.world.npcManager.handleVehicleExploded(v);
    this.addVehicleExplosionCrimeScore(v, culpritId, driverId);

    const resolvedClass: ExplosionClass =
      v.category === 'tank' || v.category === 'truck' ? 'EXPLODE_LARGE' : explosionClass;
    this.world.triggerExplosionEvent(
      v.x,
      v.y,
      resolvedClass,
      120,
      culpritId ?? driverId,
      carBomb ? KillCause.CAR_BOMB : KillCause.WEAPON,
      v.z,
      undefined,
      carBomb ? 'car_bomb' : 'vehicle_explosion',
    );
  }

  /**
   * 列車の駅進入・停止・発車フェーズ更新。
   * マップ上の各駅ゾーン判定を行い、列車のステーションフェーズと速度を遷移させる。
   * updateTrain の認知的複雑度を10以下に抑えるため分離している。
   * @param train 列車エンティティ
   */
  private updateTrainStationPhase(train: RailVehicle): void {
    /**
     * 列車位置の矩形領域内判定。
     * 列車の現在座標が指定された駅ゾーン矩形の内側に含まれるかを返す。
     * 進入・停車・発車ゾーンの判定で矩形境界チェックを共通化するため。
     * @param r 判定対象の矩形領域
     * @param r.x 矩形左上X座標
     * @param r.y 矩形左上Y座標
     * @param r.w 矩形の幅
     * @param r.h 矩形の高さ
     * @returns 矩形内に含まれる場合は true
     */
    const inRect = (r: { x: number; y: number; w: number; h: number }) =>
      train.x >= r.x && train.x <= r.x + r.w && train.y >= r.y && train.y <= r.y + r.h;

    for (const st of this.world.map.trainStations) {
      if (inRect(st.stop) && train.stationPhase === 'entry') {
        train.stationPhase = 'platform';
        train.stationTimer = 2.0;
        train.speed = 0;
        train.currentStationId = st.id;
      } else if (inRect(st.entry) && train.stationPhase === 'cruise') {
        train.stationPhase = 'entry';
        train.currentStationId = st.id;
      } else if (inRect(st.exit) && (train.stationPhase === 'exit' || train.stationPhase === 'entry')) {
        train.stationPhase = 'cruise';
        train.currentStationId = null;
      }
    }
  }

  /**
   * 巡回列車運行更新。
   * 駅での進入減速・プラットフォーム停車・発車加速とウェイポイントに沿った周回移動を更新する。
   * マップ上の巡回列車ギミックを毎フレーム進行させるため。
   * @param dt 経過時間（秒）
   */
  updateTrain(dt: number): void {
    const train = this.world.getRailVehicle();
    if (!train?.active || this.world.map.trainLoopWaypoints.length < 2) return;
    const maxSpeed = VEHICLES.train.maxSpeed;
    if (train.speed === 0 && train.stationPhase === 'cruise') {
      train.speed = maxSpeed;
    }

    this.updateTrainStationPhase(train);

    if (train.stationPhase === 'platform') {
      train.stationTimer -= dt;
      train.speed = 0;
      if (train.stationTimer <= 0) {
        train.stationPhase = 'exit';
      }
      return;
    }

    train.speed =
      train.stationPhase === 'entry' ? Math.max(4, train.speed - 14 * dt) : Math.min(maxSpeed, train.speed + 12 * dt);

    const wp = this.world.map.trainLoopWaypoints[train.waypointIndex];
    const dx = wp.x - train.x;
    const dy = wp.y - train.y;
    const dist = Math.hypot(dx, dy);
    const speed = train.speed;
    if (dist < speed * dt) {
      this.advanceTrainWaypoint(train, wp);
    } else {
      train.angle = Math.atan2(dy, dx);
      train.x += (dx / dist) * speed * dt;
      train.y += (dy / dist) * speed * dt;
    }
  }

  /**
   * 列車のウェイポイント到達時の遷移（進入禁止エリア内での再スポーンを含む）
   * @param train 列車エンティティ
   * @param wp 到達したウェイポイント
   * @param wp.x ウェイポイント X 座標
   * @param wp.y ウェイポイント Y 座標
   */
  private advanceTrainWaypoint(train: RailVehicle, wp: { x: number; y: number }): void {
    const wps = this.world.map.trainLoopWaypoints;
    if (this.isOutsidePlayableBounds(wp.x, wp.y)) {
      const nextWpIdx = this.findNextBorderSpawnIndex(train.waypointIndex);
      if (nextWpIdx !== null) {
        train.x = wps[nextWpIdx].x;
        train.y = wps[nextWpIdx].y;
        train.waypointIndex = (nextWpIdx + 1) % wps.length;
        return;
      }
    }
    train.x = wp.x;
    train.y = wp.y;
    train.waypointIndex = (train.waypointIndex + 1) % wps.length;
  }

  /**
   * プレイヤー運転車両がプレイ可能境界外へ出ないよう位置と速度を制限する
   * @param v 対象車両
   */
  private clampPlayerVehicleToBounds(v: VehicleActor): void {
    const pb = this.world.map.playableBounds;
    if (!pb?.hasBorder || !v.driverId || v.isNpc || !this.world.players.has(v.driverId)) return;
    const pad = VEHICLES[v.category].widthMeters * 0.5;
    const cx = clampAxisWithVelocity(v.x, v.vx, pb.minX + pad, pb.maxX - pad);
    const cy = clampAxisWithVelocity(v.y, v.vy, pb.minY + pad, pb.maxY - pad);
    v.x = cx.pos;
    v.vx = cx.vel;
    v.y = cy.pos;
    v.vy = cy.vel;
  }

  /**
   * 座標が進入禁止エリア（プレイ可能境界外）にあるか判定する
   * @param x X 座標
   * @param y Y 座標
   * @returns 進入禁止エリア内なら true
   */
  private isOutsidePlayableBounds(x: number, y: number): boolean {
    const pb = this.world.map.playableBounds;
    if (!pb?.hasBorder) return false;
    return x < pb.minX || x > pb.maxX || y < pb.minY || y > pb.maxY;
  }

  /**
   * 進入禁止エリア内の次のスポーン起点ウェイポイントを探す
   * @param currentIdx 現在のウェイポイントインデックス
   * @returns 見つかったインデックス（無ければ null）
   */
  private findNextBorderSpawnIndex(currentIdx: number): number | null {
    const wps = this.world.map.trainLoopWaypoints;
    for (let offset = 1; offset < wps.length; offset++) {
      const idx = (currentIdx + offset) % wps.length;
      if (this.isOutsidePlayableBounds(wps[idx].x, wps[idx].y)) return idx;
    }
    return null;
  }
}

/**
 * 1軸の座標と速度を最小〜最大の範囲内に制限する
 * @param pos 現在座標
 * @param vel 現在速度
 * @param min 最小値
 * @param max 最大値
 * @returns 制限後の座標と速度
 */
function clampAxisWithVelocity(pos: number, vel: number, min: number, max: number): { pos: number; vel: number } {
  if (pos < min) return { pos: min, vel: Math.max(vel, 0) };
  if (pos > max) return { pos: max, vel: Math.min(vel, 0) };
  return { pos, vel };
}

/**
 * プレイヤー座標更新ヘルパー。
 * 対象プレイヤーエンティティのX・Y座標を新しい値で更新する。
 * 車両との接触押し出し時の座標反映を簡潔に記述するため。
 * @param target 対象プレイヤーエンティティ
 * @param x 新しいX座標
 * @param y 新しいY座標
 */
function actorSetPos(target: PlayerEntity, x: number, y: number): void {
  target.x = x;
  target.y = y;
}
