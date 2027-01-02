import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState } from '../../WorldTypes';
import { isOtherLevel } from './VehicleLevels';
import { applyVehicleQuadrantDamage, computeVehicleObbContact } from './VehicleObbGeometry';

/** {@link VehicleBuildingCollider} がワールドに求めるもの（直接使う項目） */
export type VehicleBuildingCollisionWorld = Pick<
  IWorldState,
  'isPointBlocked' | 'map' | 'mapQuery' | 'players' | 'recentSparks' | 'vehicles'
>;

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
 * [lo, hi) の範囲で ref.x が minX 以上となる先頭インデックスを二分探索する（再帰の深さは log2(件数) 程度）。
 * ループではなく再帰にしているのは、範囲の縮め方を誤ったときに無限ループで止まらず、
 * 呼び出しの深さの上限で即座に失敗させるため（domain/math/sortedSearch の findLowerBoundX と同じ方針）。
 * @param sortedActors X座標昇順のアクター配列
 * @param minX 探索下限X座標
 * @param lo 探索範囲の先頭（含む）
 * @param hi 探索範囲の末尾（含まない）
 * @returns minX 以上の先頭インデックス
 */
function actorLowerBoundXInRange(
  sortedActors: ReadonlyArray<{ ref: { x: number; y: number } }>,
  minX: number,
  lo: number,
  hi: number,
): number {
  if (lo >= hi) return lo;
  const mid = (lo + hi) >>> 1;
  return sortedActors[mid].ref.x < minX
    ? actorLowerBoundXInRange(sortedActors, minX, mid + 1, hi)
    : actorLowerBoundXInRange(sortedActors, minX, lo, mid);
}

/**
 * 車両対建物（タイル・ポリゴン）の SAT 衝突解決、アクター車外押し出し、プレイ可能境界クランプを担当する。
 */
export class VehicleBuildingCollider {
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

  /**
   * 建物衝突ソルバの初期化。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: VehicleBuildingCollisionWorld) {}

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
    if (actorZ >= carTopZ - 0.1 || isOtherLevel(actorZ, v.z)) return;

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
    return actorLowerBoundXInRange(sortedActors, minX, 0, sortedActors.length);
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
      return this.world.mapQuery.surface.isBuildingTile(tx + (nx > 0 ? 1 : -1), ty);
    }
    if (axisIndex === 1) {
      return this.world.mapQuery.surface.isBuildingTile(tx, ty + (ny > 0 ? 1 : -1));
    }
    const blockedX = Math.abs(nx) > 0.25 && this.world.mapQuery.surface.isBuildingTile(tx + Math.sign(nx), ty);
    const blockedY = Math.abs(ny) > 0.25 && this.world.mapQuery.surface.isBuildingTile(tx, ty + Math.sign(ny));
    return blockedX || blockedY;
  }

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
    const minTy = Math.floor((v.y - boundHalfY) / ts);
    // 走査はタイル数（幅）で数える。座標が ±Infinity でも幅が NaN になって回らず、終わらないループにならない
    const spanTx = Math.floor((v.x + boundHalfX) / ts) - minTx;
    const spanTy = Math.floor((v.y + boundHalfY) / ts) - minTy;
    const checkRadius = Math.max(boundHalfX, boundHalfY);

    this.bestSatBuf.deepestOverlap = 0;
    this.bestSatBuf.resolveNx = 0;
    this.bestSatBuf.resolveNy = 0;
    const halfTile = ts * 0.5;
    for (let dy = 0; dy <= spanTy; dy++) {
      const ty = minTy + dy;
      for (let dx = 0; dx <= spanTx; dx++) {
        const tx = minTx + dx;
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
    applyVehicleQuadrantDamage(v, hitX, hitY);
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
   * 柵に触れた車を外へ押し戻し、柵へ向かう速度を消す
   * @param v 対象車両
   * @param pad 柵から離す距離 [m]
   */
  private pushOutOfBarriers(v: VehicleActor, pad: number): void {
    const push = this.world.map.barriers?.pushOut(v.x, v.y, pad);
    if (!push) return;
    [v.x, v.y] = [push.x, push.y];
    const inward = Math.min(0, v.vx * push.nx + v.vy * push.ny);
    v.vx -= inward * push.nx;
    v.vy -= inward * push.ny;
  }

  /**
   * プレイヤー運転車両がプレイ可能境界外・立入禁止の範囲へ出ないよう位置と速度を制限する
   * @param v 対象車両
   */
  clampPlayerVehicleToBounds(v: VehicleActor): void {
    const pb = this.world.map.playableBounds;
    if (!v.driverId || v.isNpc || !this.world.players.has(v.driverId)) return;
    const pad = VEHICLES[v.category].widthMeters * 0.5;
    this.pushOutOfBarriers(v, pad);
    if (!pb?.hasBorder) return;
    const cx = clampAxisWithVelocity(v.x, v.vx, pb.minX + pad, pb.maxX - pad);
    const cy = clampAxisWithVelocity(v.y, v.vy, pb.minY + pad, pb.maxY - pad);
    v.x = cx.pos;
    v.vx = cx.vel;
    v.y = cy.pos;
    v.vy = cy.vel;
  }
}
