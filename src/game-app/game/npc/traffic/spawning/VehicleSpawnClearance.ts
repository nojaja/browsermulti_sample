import { VEHICLES } from '../../../constants';
import type { VehicleCategory } from '../../../GameTypes';
import { isOtherLevel } from '../../../systems/vehicle/VehicleLevels';
import type { VehicleActor } from '../../../VehicleActor';
import type { IWorldState } from '../../../WorldTypes';

/** このファイルの処理がワールドに求めるもの（直接使う項目） */
export type VehicleSpawnClearanceWorld = Pick<IWorldState, 'vehicles'>;

/**
 * 車両スポーン時のサイズ考慮空きスペース判定（npc_vehicle_ai.md §7.5）
 * スポーン対象車両（連結セミトレーラを含む）の OBB と既存車両の OBB が安全余裕を含めて重ならないか判定する。
 */

/** スポーン時に車両の前後・左右に確保する安全余裕 [m] */
const SPAWN_CLEARANCE_MARGIN_METERS = 1.2;

/** 2D 有向境界ボックス（OBB） */
interface Obb2D {
  x: number;
  y: number;
  ux: number;
  uy: number;
  halfL: number;
  halfW: number;
}

/**
 * 位置・角度・半長・半幅から OBB を構築する
 * @param x 中心 X
 * @param y 中心 Y
 * @param angle 向き [rad]
 * @param halfL 半長 [m]
 * @param halfW 半幅 [m]
 * @returns 2D OBB
 */
function makeObb(x: number, y: number, angle: number, halfL: number, halfW: number): Obb2D {
  return { x, y, ux: Math.cos(angle), uy: Math.sin(angle), halfL, halfW };
}

/**
 * 指定軸 (ax, ay) 上で 2 つの OBB が分離しているか判定する
 * @param a OBB A
 * @param b OBB B
 * @param dx B.x - A.x
 * @param dy B.y - A.y
 * @param ax 軸の X 成分（単位ベクトル）
 * @param ay 軸の Y 成分（単位ベクトル）
 * @returns 分離していれば true
 */
function isSeparatedOnAxis(a: Obb2D, b: Obb2D, dx: number, dy: number, ax: number, ay: number): boolean {
  const dist = Math.abs(dx * ax + dy * ay);
  const ra = a.halfL * Math.abs(a.ux * ax + a.uy * ay) + a.halfW * Math.abs(-a.uy * ax + a.ux * ay);
  const rb = b.halfL * Math.abs(b.ux * ax + b.uy * ay) + b.halfW * Math.abs(-b.uy * ax + b.ux * ay);
  return dist > ra + rb;
}

/**
 * 2 つの 2D OBB が交差しているか SAT（分離軸定理）で判定する
 * @param a OBB A
 * @param b OBB B
 * @returns 交差していれば true
 */
function obbsOverlap(a: Obb2D, b: Obb2D): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (isSeparatedOnAxis(a, b, dx, dy, a.ux, a.uy)) return false;
  if (isSeparatedOnAxis(a, b, dx, dy, -a.uy, a.ux)) return false;
  if (isSeparatedOnAxis(a, b, dx, dy, b.ux, b.uy)) return false;
  if (isSeparatedOnAxis(a, b, dx, dy, -b.uy, b.ux)) return false;
  return true;
}

/**
 * 向きによらず重ならない距離にあるか（車両の向きの三角関数を計算する前に、大半の車両を除く）
 * @param fp スポーン位置の OBB
 * @param x 相手の中心 X
 * @param y 相手の中心 Y
 * @param reach 相手の半長と半幅の和 [m]
 * @returns 必ず離れているなら true
 */
function isOutOfReach(fp: Obb2D, x: number, y: number, reach: number): boolean {
  const dx = x - fp.x;
  const dy = y - fp.y;
  const maxR = fp.halfL + fp.halfW + reach;
  return dx * dx + dy * dy > maxR * maxR;
}

/**
 * スポーン対象車両（連結セミトレーラを含む）の占有 OBB 一覧を構築する
 * @param category 車両カテゴリ
 * @param x スポーン X
 * @param y スポーン Y
 * @param angle スポーン角度 [rad]
 * @returns 占有 OBB 配列
 */
function buildSpawnFootprints(category: VehicleCategory, x: number, y: number, angle: number): Obb2D[] {
  const spec = VEHICLES[category];
  const margin = SPAWN_CLEARANCE_MARGIN_METERS;
  const out: Obb2D[] = [makeObb(x, y, angle, spec.lengthMeters * 0.5 + margin, spec.widthMeters * 0.5 + margin * 0.5)];
  if (!spec.trailer) return out;
  const trailerSpec = VEHICLES[spec.trailer.category];
  if (trailerSpec?.kingpinOffsetMeters === undefined) return out;
  const shift = spec.trailer.couplerOffsetMeters - trailerSpec.kingpinOffsetMeters;
  const tx = x + Math.cos(angle) * shift;
  const ty = y + Math.sin(angle) * shift;
  out.push(
    makeObb(tx, ty, angle, trailerSpec.lengthMeters * 0.5 + margin, trailerSpec.widthMeters * 0.5 + margin * 0.5),
  );
  return out;
}

/**
 * 既存の車両がスポーン位置の OBB に重なっているか
 * @param fp スポーン位置の OBB
 * @param v 既存の車両
 * @returns 重なっていれば true（諸元の無い車両は false）
 */
function isVehicleInFootprint(fp: Obb2D, v: VehicleActor): boolean {
  const spec = VEHICLES[v.category];
  if (!spec) return false;
  const halfL = spec.lengthMeters * 0.5;
  const halfW = spec.widthMeters * 0.5;
  if (isOutOfReach(fp, v.x, v.y, halfL + halfW)) return false;
  return obbsOverlap(fp, makeObb(v.x, v.y, v.angle, halfL, halfW));
}

/**
 * 指定位置に車両（連結セミトレーラを含む）を既存車両と衝突せずにスポーンできる十分な空きスペースがあるか判定する
 * @param world ワールド状態
 * @param category スポーンする車両カテゴリ
 * @param x スポーン X 座標
 * @param y スポーン Y 座標
 * @param angle スポーン角度 [rad]
 * @param z スポーンする路面の標高 [m]（指定すると、立体交差の別の段の車両を数えない）
 * @returns 十分な空きスペースがあれば true
 */
export function hasClearVehicleSpawnSpace(
  world: VehicleSpawnClearanceWorld,
  category: VehicleCategory,
  x: number,
  y: number,
  angle: number,
  z?: number,
): boolean {
  const footprints = buildSpawnFootprints(category, x, y, angle);
  for (const v of world.vehicles.values()) {
    if (v.exploded || v.category === 'train' || (z !== undefined && isOtherLevel(z, v.z))) continue;
    for (const fp of footprints) {
      if (isVehicleInFootprint(fp, v)) return false;
    }
  }
  return true;
}
