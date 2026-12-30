import { findLowerBoundX } from '../../../../domain/math/sortedSearch';
import { TileType } from '../../../../map/MapData';
import { VEHICLES } from '../../constants';
import { steerNpcByFrontWheel } from '../../systems/vehicle/FrontWheelSteering';
import { isOtherLevel } from '../../systems/vehicle/VehicleLevels';
import { isVehicleObbWithinDist } from '../../systems/VehiclePhysicsSystem';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState } from '../../WorldTypes';
import { angleDiff, chooseNextDirectionAngle, getSameDirectionLaneInfo } from '../RoadNavigation';
import { applyBrakingStop, isStaticRoadBlockedAt, steerTowards, type TrafficFrameCaches } from './TrafficSteering';

/** 合流先車線の安全確認でサンプリングする前方距離 [m] */
const MERGE_CHECK_DISTANCES: readonly number[] = [0, 2.5, 5.5];
/** 迂回し直すときに、迂回を始めた向きから離れてよい最大の角度 [rad] */
const MAX_DETOUR_FROM_BASE = Math.PI / 2;
/** 前後を塞がれた車両が切り返しで向きを変えるときの微速 [m/s] */
const BLOCKED_CREEP_SPEED = 2;
/** 経路障害物判定で maxDist の前に走査する固定距離 [m] */
const PATH_SCAN_FIXED_STEPS: readonly number[] = [2.4, 4.0];
/** セミトレーラ等の長尺車両をソート済み探索で取りこぼさないための最大半長余裕 [m] */
const MAX_VEHICLE_HALF_EXTENT = 7.5;

/**
 * NPC車両の障害物回避・迂回・バック制御・道路整列を担当するクラス
 */
export class TrafficAvoidance {
  /**
   * 障害物回避制御を初期化する
   * @param world - ワールド状態
   * @param caches - フレーム共有アクターキャッシュ
   */
  constructor(
    private readonly world: IWorldState,
    private readonly caches: TrafficFrameCaches,
  ) {}

  /**
   * 車両の前方コリドー長（救急車走行時は速度連動で最大 12m まで拡張）を算出する
   * @param v - 対象車両エンティティ
   * @returns 前方先読み距離 [m]
   */
  private resolveActorLookAhead(v: VehicleActor): number {
    if (v.category === 'ambulance') {
      return Math.min(12.0, Math.max(9.5, Math.hypot(v.vx, v.vy) * 0.55));
    }
    return 6.0;
  }

  /**
   * 車両前方の歩行者・プレイヤー存在判定
   * 概要: 車両前方の進路コリドー内に生存中のプレイヤーまたは非ダウン歩行者がいるか判定する
   * 理由: 通常交通車両や救急車が前方の歩行者を轢かずに一時停止できるようにするため
   * @param v - 対象車両エンティティ
   * @returns 前方にアクターが存在すれば true
   */
  hasActorAhead(v: VehicleActor): boolean {
    const cos = Math.cos(v.angle);
    const sin = Math.sin(v.angle);
    const maxForward = this.resolveActorLookAhead(v);

    for (const p of this.world.players.values()) {
      if (
        p.alive &&
        !p.vehicleId &&
        Math.abs(p.z - v.z) <= 1.5 &&
        this.isPointInVehicleCorridor(v, p.x, p.y, cos, sin, maxForward)
      ) {
        return true;
      }
    }
    return this.hasPedestrianAhead(v, cos, sin, maxForward);
  }

  /**
   * 車両前方コリドー内に生存歩行者がいるかをX座標ソート済み配列で探索する
   * X 範囲（前方距離 + 0.5m）で候補を絞り、残りはコリドー判定に任せる（コリドーは Y 方向にも同じ範囲に収まる）
   * @param v 対象車両
   * @param cos 車両角の cos
   * @param sin 車両角の sin
   * @param maxForward 前方先読み距離 [m]
   * @returns 歩行者がいれば true
   */
  private hasPedestrianAhead(v: VehicleActor, cos: number, sin: number, maxForward: number): boolean {
    const peds = this.caches.sortedPedsBuf;
    const pad = maxForward + 0.5;
    const maxX = v.x + pad;
    for (let i = findLowerBoundX(peds, v.x - pad); i < peds.length && peds[i].x <= maxX; i++) {
      const ped = peds[i];
      if (this.isPointInVehicleCorridor(v, ped.x, ped.y, cos, sin, maxForward) && !isOtherLevel(ped.z, v.z)) {
        return true;
      }
    }
    return false;
  }

  /**
   * 指定座標が車両前方コリドー内（0.5〜maxForward m、左右1.5m以内）にあるか判定する
   * 概要: 車両基準の前方射影距離と横ずれ距離から衝突リスク範囲内かを返す
   * 理由: 前方コリドー判定を共通化し hasActorAhead の複雑度を下げるため
   * @param v - 車両エンティティ
   * @param tx - 対象X座標
   * @param ty - 対象Y座標
   * @param cos - 車両角の cos
   * @param sin - 車両角の sin
   * @param maxForward - 前方先読み距離 [m]
   * @returns コリドー内なら true
   */
  private isPointInVehicleCorridor(
    v: VehicleActor,
    tx: number,
    ty: number,
    cos: number,
    sin: number,
    maxForward = 6.0,
  ): boolean {
    const dx = tx - v.x;
    const dy = ty - v.y;
    const forward = dx * cos + dy * sin;
    const lateral = -dx * sin + dy * cos;
    return forward > 0.5 && forward < maxForward && Math.abs(lateral) < 1.5;
  }

  /**
   * 2 台の車両が同一の連結トラクタ・セミトレーラペアか判定する
   * @param v 自車両
   * @param other 他車両
   * @returns 連結ペアなら true
   */
  private isOwnTrailerPair(v: VehicleActor, other: VehicleActor): boolean {
    return other.id === v.attachedTrailerId || other.id === v.towingTractorId;
  }

  /**
   * 指定座標が他車両の車体（OBB）から minDist 相当の近傍にあるか判定する
   * セミトレーラ等の長尺車両でも前後端の車体を正しく認識するため、中心距離に加えて OBB 距離も見る。
   * @param px 判定 X 座標
   * @param py 判定 Y 座標
   * @param other 他車両
   * @param minDist 判定距離閾値
   * @param minDistSq 判定距離の 2 乗
   * @returns 近接していれば true
   */
  private isPointNearVehicleBody(
    px: number,
    py: number,
    other: VehicleActor,
    minDist: number,
    minDistSq: number,
  ): boolean {
    const dx = other.x - px;
    const dy = other.y - py;
    if (dx * dx + dy * dy < minDistSq) return true;
    const spec = VEHICLES[other.category];
    if (!spec || (!spec.isTrailer && spec.lengthMeters <= 6)) return false;
    const margin = Math.max(0.5, minDist * 0.55);
    return isVehicleObbWithinDist(px, py, other, margin);
  }

  /**
   * 候補車両が指定座標を塞ぐ障害物車両か判定する（自車・除外車両・連結ペアは除外）
   * @param v 自車両
   * @param other 候補車両
   * @param px 判定 X 座標
   * @param py 判定 Y 座標
   * @param minDist 判定距離閾値
   * @param minDistSq 判定距離の 2 乗
   * @param excludeVehicleId 除外車両 ID
   * @returns 障害物車両なら true
   */
  private isBlockingCandidate(
    v: VehicleActor,
    other: VehicleActor,
    px: number,
    py: number,
    minDist: number,
    minDistSq: number,
    excludeVehicleId?: string | null,
  ): boolean {
    if (other.id === v.id || other.id === excludeVehicleId || this.isOwnTrailerPair(v, other)) return false;
    return this.isPointNearVehicleBody(px, py, other, minDist, minDistSq) && !isOtherLevel(v.z, other.z);
  }

  /**
   * X座標ソート済み車両配列から指定座標の近傍車両を二分探索で検索する。
   * @param v 自車両
   * @param px 判定X座標
   * @param py 判定Y座標
   * @param minDist 判定距離閾値
   * @param minDistSq 判定距離の2乗
   * @param excludeVehicleId 除外車両ID
   * @returns 接触する他車両（なければ null）
   */
  private findBlockingVehicleInSorted(
    v: VehicleActor,
    px: number,
    py: number,
    minDist: number,
    minDistSq: number,
    excludeVehicleId?: string | null,
  ): VehicleActor | null {
    const list = this.caches.sortedVehiclesBuf;
    const scanSpan = minDist + MAX_VEHICLE_HALF_EXTENT;
    const maxX = px + scanSpan;
    const start = findLowerBoundX(list, px - scanSpan);
    for (let i = start; i < list.length; i++) {
      const other = list[i];
      if (other.x > maxX) break;
      if (this.isBlockingCandidate(v, other, px, py, minDist, minDistSq, excludeVehicleId)) return other;
    }
    return null;
  }

  /**
   * 指定座標の近傍にいる他車両を探索する。
   * @param v 自車両
   * @param px 判定X座標
   * @param py 判定Y座標
   * @param minDist 判定距離閾値
   * @param excludeVehicleId 除外車両ID
   * @returns 接触する他車両（なければ null）
   */
  findBlockingVehicleNear(
    v: VehicleActor,
    px: number,
    py: number,
    minDist: number,
    excludeVehicleId?: string | null,
  ): VehicleActor | null {
    const minDistSq = minDist * minDist;
    if (this.caches.frameCachesReady) {
      return this.findBlockingVehicleInSorted(v, px, py, minDist, minDistSq, excludeVehicleId);
    }

    for (const other of this.world.vehicles.values()) {
      if (this.isBlockingCandidate(v, other, px, py, minDist, minDistSq, excludeVehicleId)) return other;
    }
    return null;
  }

  /**
   * 合流先車線の安全確認
   * 概要: 指定された車線中心から前方数メートルに静的障害物や他車両がないか判定する
   * 理由: 車線変更による追い越し時に他車や壁へ衝突しないようにするため
   * @param v - 自車両エンティティ
   * @param laneCenter - 合流先車線の中心座標
   * @param laneCenter.x - 車線中心のX座標
   * @param laneCenter.y - 車線中心のY座標
   * @param headingAngle - 進行方向角（ラジアン）
   * @param excludeVehicleId - 判定から除外する車両ID（任意）
   * @returns 合流可能であれば true
   */
  isLaneClearForMerge(
    v: VehicleActor,
    laneCenter: { x: number; y: number },
    headingAngle: number,
    excludeVehicleId?: string | null,
  ): boolean {
    const cos = Math.cos(headingAngle);
    const sin = Math.sin(headingAngle);
    for (const d of MERGE_CHECK_DISTANCES) {
      const px = laneCenter.x + cos * d;
      const py = laneCenter.y + sin * d;
      if (isStaticRoadBlockedAt(this.world, v, px, py)) return false;
      if (this.findBlockingVehicleNear(v, px, py, 2.2, excludeVehicleId)) return false;
    }
    return true;
  }

  /**
   * 経路上の1点に静的障害物または他車両があるかを判定する
   * @param v - 自車両エンティティ
   * @param px - 判定X座標
   * @param py - 判定Y座標
   * @param excludeVehicleId - 判定から除外する車両ID（任意）
   * @returns 塞がれていれば障害物判定結果、空いていれば null
   */
  private scanPathPoint(
    v: VehicleActor,
    px: number,
    py: number,
    excludeVehicleId: string | null | undefined,
  ): ReturnType<TrafficAvoidance['isPathBlocked']> | null {
    if (isStaticRoadBlockedAt(this.world, v, px, py)) {
      return {
        blocked: true,
        staticOnly: true,
        occupiedVehicleAhead: false,
        oppositeOccupiedVehicleAhead: false,
        oppositeVehicle: null,
      };
    }
    const other = this.findBlockingVehicleNear(v, px, py, 2.0, excludeVehicleId);
    if (!other) return null;
    const towingDriver = other.towingTractorId
      ? (this.world.vehicles.get(other.towingTractorId)?.driverId ?? null)
      : null;
    const occupied = other.driverId !== null || towingDriver !== null;
    const opposite = occupied && Math.abs(angleDiff(other.angle, v.angle)) > Math.PI * 0.6;
    return {
      blocked: true,
      staticOnly: false,
      occupiedVehicleAhead: occupied,
      oppositeOccupiedVehicleAhead: opposite,
      oppositeVehicle: opposite ? other : null,
    };
  }

  /**
   * 指定角度・距離範囲の経路障害物判定
   * 概要: 自車位置から指定角度方向へ段階的にサンプリングし、静的障害物や他車両の有無・種別を返す
   * 理由: 前方障害物検知や左右迂回候補・後退余地の判定を共通化するため
   * @param v - 自車両エンティティ
   * @param angle - 走査角度（ラジアン）
   * @param maxDist - 最大走査距離
   * @param excludeVehicleId - 判定から除外する車両ID（任意）
   * @returns 障害物判定結果オブジェクト
   */
  isPathBlocked(
    v: VehicleActor,
    angle: number,
    maxDist: number,
    excludeVehicleId?: string | null,
  ): {
    blocked: boolean;
    staticOnly: boolean;
    occupiedVehicleAhead: boolean;
    oppositeOccupiedVehicleAhead: boolean;
    oppositeVehicle?: VehicleActor | null;
  } {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let k = 0; k <= PATH_SCAN_FIXED_STEPS.length; k++) {
      // 固定の走査距離（2.4m・4.0m）のうち maxDist を超えるものは飛ばし、最後に maxDist を走査する
      const d = k < PATH_SCAN_FIXED_STEPS.length ? PATH_SCAN_FIXED_STEPS[k] : maxDist;
      if (d > maxDist + 0.01) continue;
      const hit = this.scanPathPoint(v, v.x + cos * d, v.y + sin * d, excludeVehicleId);
      if (hit) return hit;
    }
    return {
      blocked: false,
      staticOnly: false,
      occupiedVehicleAhead: false,
      oppositeOccupiedVehicleAhead: false,
      oppositeVehicle: null,
    };
  }

  /**
   * 通行可能な迂回方向の探索
   * 概要: 車線制限の有無に応じて同方向車線または斜め前方の空き方向を探索して返す
   * 理由: 通常交通の車線内追い越しと緊急・追跡車両の自由迂回を切り替えて処理するため
   * @param v - 自車両エンティティ
   * @param excludeVehicleId - 判定から除外する車両ID（任意）
   * @param restrictToSameDirectionLanes - 同方向車線のみに迂回を制限するかどうか
   * @returns 迂回方向情報（見つからない場合は null）
   */
  private findOpenDetourSide(
    v: VehicleActor,
    excludeVehicleId: string | null | undefined,
    restrictToSameDirectionLanes: boolean,
  ): { side: -1 | 1; offsetAngle: number; laneCenter?: { x: number; y: number } } | null {
    if (restrictToSameDirectionLanes) {
      const laneInfo = getSameDirectionLaneInfo(this.world.map, v.x, v.y, v.angle);
      const laneDetour = this.findSameDirectionLaneDetour(v, laneInfo, excludeVehicleId);
      if (laneDetour) return laneDetour;
      if (laneInfo.onSameDirectionLane) return null;
    }
    return this.findAngledDetourSide(v, excludeVehicleId);
  }

  /**
   * 同方向車線の中から合流可能な迂回レーンを探索する
   * 概要: 同方向車線にいる場合は左・右の順で空き車線を探し、外れている場合は左車線への復帰を探す
   * 理由: 車線限定迂回ロジックを分離し findOpenDetourSide の複雑度を下げるため
   * @param v - 自車両
   * @param laneInfo - 同方向車線情報
   * @param excludeVehicleId - 除外する車両ID
   * @returns 迂回方向情報（見つからない場合は null）
   */
  private findSameDirectionLaneDetour(
    v: VehicleActor,
    laneInfo: ReturnType<typeof getSameDirectionLaneInfo>,
    excludeVehicleId?: string | null,
  ): { side: -1 | 1; offsetAngle: number; laneCenter?: { x: number; y: number } } | null {
    if (
      laneInfo.hasLeftLane &&
      laneInfo.leftLaneCenter &&
      this.isLaneClearForMerge(v, laneInfo.leftLaneCenter, v.angle, excludeVehicleId)
    ) {
      return { side: -1, offsetAngle: 0.55, laneCenter: laneInfo.leftLaneCenter };
    }
    if (
      laneInfo.onSameDirectionLane &&
      laneInfo.hasRightLane &&
      laneInfo.rightLaneCenter &&
      this.isLaneClearForMerge(v, laneInfo.rightLaneCenter, v.angle, excludeVehicleId)
    ) {
      return { side: 1, offsetAngle: 0.55, laneCenter: laneInfo.rightLaneCenter };
    }
    return null;
  }

  /**
   * 斜め前方角度を走査して障害物のない迂回方向を探索する
   * 概要: 3段階のオフセット角で左右の空き状況を確認し迂回方向を返す
   * 理由: 角度走査ループを分離し findOpenDetourSide の複雑度を下げるため
   * @param v - 自車両
   * @param excludeVehicleId - 除外する車両ID
   * @returns 迂回方向情報（見つからない場合は null）
   */
  private findAngledDetourSide(
    v: VehicleActor,
    excludeVehicleId?: string | null,
  ): { side: -1 | 1; offsetAngle: number } | null {
    for (const off of [0.55, 0.95, 1.3]) {
      const leftClear = !this.isPathBlocked(v, v.angle - off, 4.8, excludeVehicleId).blocked;
      const rightClear = !this.isPathBlocked(v, v.angle + off, 4.8, excludeVehicleId).blocked;
      const resolved = this.resolveDetourSideChoice(v, leftClear, rightClear, off);
      if (resolved) return resolved;
    }
    return null;
  }

  /**
   * 左右の空き状況から迂回方向とオフセット角を決定する
   * 概要: 片側のみ空いていればそちらを、両方空いていれば前回回避方向を優先して返す
   * 理由: 条件分岐を分離し findAngledDetourSide の複雑度を下げるため
   * @param v - 自車両
   * @param leftClear - 左側が通行可能か
   * @param rightClear - 右側が通行可能か
   * @param offsetAngle - オフセット角
   * @returns 選択結果（両方塞がれていれば null）
   */
  private resolveDetourSideChoice(
    v: VehicleActor,
    leftClear: boolean,
    rightClear: boolean,
    offsetAngle: number,
  ): { side: -1 | 1; offsetAngle: number } | null {
    if (!leftClear && !rightClear) return null;
    if (leftClear && !rightClear) return { side: -1, offsetAngle };
    if (rightClear && !leftClear) return { side: 1, offsetAngle };
    const side: -1 | 1 = (v.aiDriver?.avoidanceDir ?? 1) === -1 ? -1 : 1;
    return { side, offsetAngle };
  }

  /**
   * 後退切り返し操舵の適用
   * 概要: 後方の安全を確認しつつ、指定方向へ旋回しながら後退速度ベクトルを適用する
   * 理由: 前方が完全に塞がれた車両がバックで切り返して脱出できるようにするため
   * @param v - 自車両エンティティ
   * @param dt - 経過時間（秒）
   * @param maxSpd - 車両の最大速度
   * @param dir - 切り返し旋回方向（-1 または 1）
   * @param excludeVehicleId - 後方判定から除外する車両ID（任意）
   */
  private applyReverseTurn(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    dir: -1 | 1,
    excludeVehicleId?: string | null,
  ): void {
    const backBlocked = this.isPathBlocked(v, v.angle + Math.PI, 2.5, excludeVehicleId).blocked;
    const revSpeed = backBlocked ? 0 : Math.min(maxSpd * 0.55, 7.5);
    const turnRate = VEHICLES[v.category].turnRate * 1.4;
    // 前後とも塞がれて動けないときも、切り返しの微速ぶんは向きを変えて抜け出せるようにする
    steerNpcByFrontWheel(v, dir * turnRate * dt, Math.max(revSpeed, BLOCKED_CREEP_SPEED), dt);
    v.braking = false;
    v.throttleActive = false;
    v.vx = -Math.cos(v.angle) * revSpeed;
    v.vy = -Math.sin(v.angle) * revSpeed;
  }

  /**
   * 車両の障害物回避ステートマシン実行
   * 概要: 進行中の回避行動の継続、または新規障害物検知時のクラクション待機・迂回・バック切り返しを行う
   * 理由: スタック防止と交通秩序の維持を両立した障害物回避を実現するため
   * @param v - 自車両エンティティ
   * @param dt - 経過時間（秒）
   * @param maxSpd - 車両の最大速度
   * @param excludeVehicleId - 判定から除外する車両ID（任意）
   * @param waitHonkBeforeAvoid - 回避前にクラクションを鳴らして待機するか
   * @returns 回避または待機処理を実行した場合は true
   */
  tryObstacleAvoidance(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;

    if (ai.avoidanceMode === 'reverse' && (ai.avoidanceTimer ?? 0) > 0) {
      return this.continueReverseAvoidance(v, ai, dt, maxSpd, excludeVehicleId);
    }
    if (ai.avoidanceMode === 'detour' && (ai.avoidanceTimer ?? 0) > 0) {
      this.continueDetourAvoidance(v, dt, maxSpd, excludeVehicleId, waitHonkBeforeAvoid);
      return true;
    }

    const check = this.isPathBlocked(v, v.angle, 5.5, excludeVehicleId);
    if (!check.blocked) {
      ai.blockedTime = 0;
      ai.avoidanceMode = 'none';
      ai.avoidanceLaneX = undefined;
      ai.avoidanceLaneY = undefined;
      return false;
    }

    this.handleNewlyBlockedVehicle(v, check, dt, maxSpd, excludeVehicleId, waitHonkBeforeAvoid);
    return true;
  }

  /**
   * 継続中のバック切り返し回避を更新する
   * 概要: タイマーを減算しながら後退旋回し、満了時に道路復帰フェーズへ戻す
   * 理由: バック回避継続処理を分離し tryObstacleAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param ai - 自車両の AI ドライバー状態
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @returns 回避継続中は常に true
   */
  private continueReverseAvoidance(
    v: VehicleActor,
    ai: NonNullable<VehicleActor['aiDriver']>,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
  ): boolean {
    ai.avoidanceTimer = Math.max(0, (ai.avoidanceTimer ?? 0) - dt);
    const dir: -1 | 1 = ai.avoidanceDir ?? 1;
    this.applyReverseTurn(v, dt, maxSpd, dir, excludeVehicleId);
    if (ai.avoidanceTimer <= 0) {
      ai.avoidanceMode = 'none';
      ai.blockedTime = 0;
      ai.roadAlignTimer = 2.0;
    }
    return true;
  }

  /**
   * 継続中の迂回走行を更新する
   * 概要: 元の進行方向が開通したか確認しつつ迂回角へ操舵し、塞がれた場合は再探索またはバックへ切り替える
   * 理由: 迂回継続処理を分離し tryObstacleAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @param waitHonkBeforeAvoid - 通常交通として車線基準追従するか
   */
  private continueDetourAvoidance(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): void {
    const ai = v.aiDriver;
    if (!ai) return;
    ai.avoidanceTimer = Math.max(0, (ai.avoidanceTimer ?? 0) - dt);
    const dir: -1 | 1 = ai.avoidanceDir ?? 1;
    const baseAngle = ai.avoidanceBaseAngle ?? v.angle;
    const detourAngle = this.computeDetourTargetAngle(v, baseAngle, dir, waitHonkBeforeAvoid);

    if (ai.avoidanceTimer < 0.35 && !this.isPathBlocked(v, baseAngle, 4.8, excludeVehicleId).blocked) {
      steerTowards(v, baseAngle, Math.min(maxSpd, 10), dt);
      this.finishDetourIfExpired(ai);
      return;
    }

    if (!this.isPathBlocked(v, detourAngle, 2.8, excludeVehicleId).blocked) {
      steerTowards(v, detourAngle, Math.min(maxSpd, 10), dt, 2.2);
      this.finishDetourIfExpired(ai);
      return;
    }

    this.fallbackDetourOrReverse(v, dir, dt, maxSpd, excludeVehicleId, waitHonkBeforeAvoid);
  }

  /**
   * 迂回中に再度経路が塞がれた場合の再迂回またはバック切り返しへのフォールバックを実行する
   * 概要: 別の空き迂回方向が見つかればそちらへ操舵し、なければバック回避へ移行する
   * 理由: フォールバック分岐を分離し continueDetourAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param dir - 現在の回避左右符号
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @param waitHonkBeforeAvoid - 車線限定するか
   */
  private fallbackDetourOrReverse(
    v: VehicleActor,
    dir: -1 | 1,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): void {
    const ai = v.aiDriver;
    if (!ai) return;
    const nextDetour = this.findOpenDetourSide(v, excludeVehicleId, waitHonkBeforeAvoid);
    const nextAngle = v.angle + (nextDetour ? nextDetour.side * nextDetour.offsetAngle : 0);
    const turned = Math.abs(angleDiff(nextAngle, ai.avoidanceBaseAngle ?? v.angle));
    if (nextDetour && turned <= MAX_DETOUR_FROM_BASE) {
      ai.avoidanceDir = nextDetour.side;
      ai.avoidanceTargetAngle = nextAngle;
      ai.avoidanceLaneX = nextDetour.laneCenter?.x;
      ai.avoidanceLaneY = nextDetour.laneCenter?.y;
      steerTowards(v, ai.avoidanceTargetAngle, Math.min(maxSpd, 9), dt, 2.2);
      return;
    }

    ai.avoidanceMode = 'reverse';
    ai.avoidanceTimer = 0.9;
    ai.avoidanceDir = dir;
    ai.avoidanceLaneX = undefined;
    ai.avoidanceLaneY = undefined;
    this.applyReverseTurn(v, dt, maxSpd, dir, excludeVehicleId);
  }

  /**
   * 継続中迂回の目標進行角を算出する
   * 概要: 車線中心基準点がある場合はその延長線角、それ以外は記録済み迂回角を返す
   * 理由: 迂回角計算を分離し continueDetourAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param baseAngle - 回避開始時の基準角
   * @param dir - 回避左右符号
   * @param waitHonkBeforeAvoid - 車線基準追従するか
   * @returns 目標迂回角
   */
  private computeDetourTargetAngle(
    v: VehicleActor,
    baseAngle: number,
    dir: -1 | 1,
    waitHonkBeforeAvoid: boolean,
  ): number {
    const ai = v.aiDriver;
    if (!ai) return v.angle;
    if (waitHonkBeforeAvoid && ai.avoidanceLaneX !== undefined && ai.avoidanceLaneY !== undefined) {
      const fx = Math.cos(baseAngle);
      const fy = Math.sin(baseAngle);
      const proj = (v.x - ai.avoidanceLaneX) * fx + (v.y - ai.avoidanceLaneY) * fy;
      const targetX = ai.avoidanceLaneX + fx * (proj + 4.5);
      const targetY = ai.avoidanceLaneY + fy * (proj + 4.5);
      return Math.atan2(targetY - v.y, targetX - v.x);
    }
    return ai.avoidanceTargetAngle ?? v.angle + dir * 0.65;
  }

  /**
   * 迂回タイマー満了時に回避状態をリセットして道路復帰へ移行する
   * 概要: avoidanceTimer <= 0 なら回避フラグを初期化し roadAlignTimer を設定する
   * 理由: 迂回終了時の共通リセット処理をまとめるため
   * @param ai - AIドライバー状態
   */
  private finishDetourIfExpired(ai: NonNullable<VehicleActor['aiDriver']>): void {
    if ((ai.avoidanceTimer ?? 0) > 0) return;
    ai.avoidanceMode = 'none';
    ai.avoidanceLaneX = undefined;
    ai.avoidanceLaneY = undefined;
    ai.blockedTime = 0;
    ai.roadAlignTimer = 2.0;
  }

  /**
   * 対向車両と正面対向で進めない場合の右側迂回または譲り合い待機を処理する
   * @param v 自車両
   * @param check 経路障害物判定結果
   * @param check.oppositeOccupiedVehicleAhead 対向車両が前方にいるか
   * @param check.oppositeVehicle 対向車両エンティティ
   * @param dt 経過時間（秒）
   * @param maxSpd 最大速度
   * @param excludeVehicleId 除外する車両ID
   * @param waitHonkBeforeAvoid 通常交通のクラクション待機を行うか
   * @returns 迂回または待機を適用した場合は true
   */
  private tryHandleOppositeVehicleBlocked(
    v: VehicleActor,
    check: { oppositeOccupiedVehicleAhead: boolean; oppositeVehicle?: VehicleActor | null },
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): boolean {
    if (!check.oppositeOccupiedVehicleAhead) return false;
    if (waitHonkBeforeAvoid && this.tryRightDetourForOppositeTraffic(v, dt, maxSpd, excludeVehicleId)) {
      return true;
    }
    const ai = v.aiDriver;
    if (ai && check.oppositeVehicle && !this.shouldYieldByBacking(v, check.oppositeVehicle, excludeVehicleId)) {
      ai.state = 'blocked_honking';
      v.honking = (ai.blockedTime ?? 0) < 1.0;
      applyBrakingStop(v, dt);
      return true;
    }
    return false;
  }

  /**
   * 正面対向時に自車がバックして道を譲るべきか判定する
   * @param v 自車両
   * @param other 対向車両
   * @param excludeVehicleId 除外する車両ID
   * @returns 自車がバックして譲るべきなら true
   */
  private shouldYieldByBacking(
    v: VehicleActor,
    other: VehicleActor,
    excludeVehicleId: string | null | undefined,
  ): boolean {
    if (other.aiDriver?.avoidanceMode === 'reverse') return false;
    if (!other.isNpc && other.driverId) return true;
    const myBackClear = !this.isPathBlocked(v, v.angle + Math.PI, 3.0, excludeVehicleId).blocked;
    const otherBackClear = !this.isPathBlocked(other, other.angle + Math.PI, 3.0, v.id).blocked;
    if (myBackClear !== otherBackClear) return myBackClear;
    return v.id < other.id;
  }

  /**
   * 新たに前方障害物を検知した際のクラクション待機・迂回開始・バック開始を処理する
   * 概要: 先行車待機・対向車右避け・一時クラクション後、迂回またはバック切り返しを開始する
   * 理由: 新規障害物対応を分離し tryObstacleAvoidance の複雑度を下げるため
   * @param v - 自車両
   * @param check - 経路障害物判定結果
   * @param check.blocked - 障害物によって経路が塞がれているか
   * @param check.staticOnly - 静的障害物のみによる遮蔽か
   * @param check.occupiedVehicleAhead - 前方にドライバー搭乗中車両がいるか
   * @param check.oppositeOccupiedVehicleAhead - 前方に対向のドライバー搭乗中車両がいるか
   * @param check.oppositeVehicle - 前方の対向車両エンティティ
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @param waitHonkBeforeAvoid - 通常交通のクラクション待機を行うか
   */
  private handleNewlyBlockedVehicle(
    v: VehicleActor,
    check: {
      blocked: boolean;
      staticOnly: boolean;
      occupiedVehicleAhead: boolean;
      oppositeOccupiedVehicleAhead: boolean;
      oppositeVehicle?: VehicleActor | null;
    },
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): void {
    const ai = v.aiDriver;
    if (!ai) return;
    ai.blockedTime = (ai.blockedTime ?? 0) + dt;

    if (waitHonkBeforeAvoid && check.occupiedVehicleAhead && !check.oppositeOccupiedVehicleAhead) {
      ai.state = 'blocked_honking';
      v.honking = ai.blockedTime < 1.2;
      applyBrakingStop(v, dt);
      return;
    }

    if (this.tryHandleOppositeVehicleBlocked(v, check, dt, maxSpd, excludeVehicleId, waitHonkBeforeAvoid)) {
      return;
    }

    if (waitHonkBeforeAvoid && !check.staticOnly && ai.blockedTime < 0.85) {
      ai.state = 'blocked_honking';
      v.honking = true;
      v.braking = true;
      v.vx *= Math.max(0, 1 - 7 * dt);
      v.vy *= Math.max(0, 1 - 7 * dt);
      return;
    }

    const detour = this.findOpenDetourSide(v, excludeVehicleId, waitHonkBeforeAvoid);
    if (detour) {
      this.startDetourAvoidance(v, detour.side, detour.offsetAngle, detour.laneCenter, maxSpd, dt);
      return;
    }

    const backLeftClear = !this.isPathBlocked(v, v.angle + Math.PI - 0.6, 3.5, excludeVehicleId).blocked;
    const backRightClear = !this.isPathBlocked(v, v.angle + Math.PI + 0.6, 3.5, excludeVehicleId).blocked;
    this.beginReverseAvoidance(v, ai, backLeftClear && !backRightClear ? -1 : 1, dt, maxSpd, excludeVehicleId);
  }

  /**
   * バック切り返し回避モードを開始し初期旋回を適用する
   * 概要: aiDriver の回避状態を reverse に設定して後退旋回を開始する
   * 理由: handleNewlyBlockedVehicle の認知的複雑度を下げるため
   * @param v - 自車両
   * @param ai - AIドライバー状態
   * @param dir - 後退旋回の左右符号
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   */
  private beginReverseAvoidance(
    v: VehicleActor,
    ai: NonNullable<VehicleActor['aiDriver']>,
    dir: -1 | 1,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
  ): void {
    ai.avoidanceMode = 'reverse';
    ai.avoidanceDir = dir;
    ai.avoidanceLaneX = undefined;
    ai.avoidanceLaneY = undefined;
    ai.avoidanceTimer = 0.9;
    if (ai.state === 'blocked_honking') ai.state = 'patrol';
    this.applyReverseTurn(v, dt, maxSpd, dir, excludeVehicleId);
  }

  /**
   * 対向車を検知した際に右側車線または右前方への迂回を試行する
   * 概要: 右側同方向車線または右斜め前方が空いていれば右側迂回を開始する
   * 理由: 対向車回避処理を分離し handleNewlyBlockedVehicle の複雑度を下げるため
   * @param v - 自車両
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @param excludeVehicleId - 除外する車両ID
   * @returns 右側迂回を開始した場合は true
   */
  private tryRightDetourForOppositeTraffic(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
  ): boolean {
    const laneInfo = getSameDirectionLaneInfo(this.world.map, v.x, v.y, v.angle);
    if (
      laneInfo.hasRightLane &&
      laneInfo.rightLaneCenter &&
      this.isLaneClearForMerge(v, laneInfo.rightLaneCenter, v.angle, excludeVehicleId)
    ) {
      this.startDetourAvoidance(v, 1, 0.55, laneInfo.rightLaneCenter, maxSpd, dt);
      return true;
    }
    for (const off of [0.55, 0.95, 1.3]) {
      if (!this.isPathBlocked(v, v.angle + off, 4.8, excludeVehicleId).blocked) {
        this.startDetourAvoidance(v, 1, off, undefined, maxSpd, dt);
        return true;
      }
    }
    return false;
  }

  /**
   * 迂回モードを開始し最初の操舵を適用する
   * 概要: aiDriver の迂回パラメータを設定して迂回角度へ操舵する
   * 理由: 迂回開始の共通設定処理をまとめるため
   * @param v - 自車両
   * @param side - 左右符号
   * @param offsetAngle - オフセット角
   * @param laneCenter - 目標車線中心座標
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   */
  private startDetourAvoidance(
    v: VehicleActor,
    side: -1 | 1,
    offsetAngle: number,
    laneCenter: { x: number; y: number } | undefined,
    maxSpd: number,
    dt: number,
  ): void {
    const ai = v.aiDriver;
    if (!ai) return;
    ai.avoidanceMode = 'detour';
    ai.avoidanceDir = side;
    ai.avoidanceBaseAngle = v.angle;
    ai.avoidanceTargetAngle = v.angle + side * offsetAngle;
    ai.avoidanceLaneX = laneCenter?.x;
    ai.avoidanceLaneY = laneCenter?.y;
    ai.avoidanceTimer = 1.15;
    if (ai.state === 'blocked_honking') ai.state = 'patrol';
    steerTowards(v, ai.avoidanceTargetAngle, Math.min(maxSpd, 10), dt, 2.2);
  }

  /**
   * 最寄り道路への車両向き・位置復帰処理
   * 概要: 回避後の車両が道路上にあれば矢印方向へ向きを戻し、道路外なら最寄り道路中心へ誘導する
   * 理由: 障害物回避で車線から外れた車両がそのまま迷走するのを防ぐため
   * @param v - 自車両エンティティ
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @returns 復帰操舵を実行中の場合は true
   */
  alignVehicleToNearestRoad(v: VehicleActor, dt: number, maxSpd: number): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    const map = this.world.map;
    const tx = Math.floor(v.x / map.tileSize);
    const ty = Math.floor(v.y / map.tileSize);

    const onRoadResult = this.tryAlignOnCurrentRoadTile(v, tx, ty, dt, maxSpd);
    if (onRoadResult !== null) {
      return onRoadResult;
    }

    const nearestRoad = this.findNearestRoadCenterForAlign(v, tx, ty);
    if (nearestRoad) {
      const toRoadAngle = Math.atan2(nearestRoad.y - v.y, nearestRoad.x - v.x);
      steerTowards(v, toRoadAngle, Math.min(maxSpd, 11), dt, 2.2);
      return true;
    }

    ai.roadAlignTimer = 0;
    return false;
  }

  /**
   * 現在位置が走行可能道路タイルの場合に道路矢印方向への向き補正を試行する
   * 概要: 道路上で向きがずれていれば補正操舵し true、向きが合っていればタイマーを0にして false を返す
   * 理由: 現在タイル判定を分離し alignVehicleToNearestRoad の複雑度を下げるため
   * @param v - 自車両
   * @param tx - 現在タイルX
   * @param ty - 現在タイルY
   * @param dt - 経過時間（秒）
   * @param maxSpd - 最大速度
   * @returns 道路外なら null、道路上なら操舵継続可否
   */
  private tryAlignOnCurrentRoadTile(
    v: VehicleActor,
    tx: number,
    ty: number,
    dt: number,
    maxSpd: number,
  ): boolean | null {
    const map = this.world.map;
    // 列の範囲外は隣の行へ回り込むため除外する。行の範囲外は配列外（undefined）となり道路と一致しない
    if (tx < 0 || tx >= map.width) return null;
    const idx = ty * map.width + tx;
    if (map.tiles[idx] !== TileType.ROAD || map.tunnelBlockers[idx] > 0) return null;

    // 矢印なし（0）は現在角が返るため角度差 0 となり、整列済みとして扱われる
    const roadAngle = chooseNextDirectionAngle(map.roadArrows[idx], v.angle, false, 0);
    if (Math.abs(angleDiff(roadAngle, v.angle)) > 0.12) {
      steerTowards(v, roadAngle, Math.min(maxSpd, 11), dt, 2.0);
      return true;
    }
    if (v.aiDriver) {
      v.aiDriver.roadAlignTimer = 0;
    }
    return false;
  }

  /**
   * 道路復帰用の最寄り道路中心座標探索
   * 概要: 車両の現在タイル周辺を同心円状に半径8タイルまで走査し、最も近い走行可能道路中心を返す
   * 理由: 道路から外れた車両が最も近い車線へスムーズに戻れるようにするため
   * @param v - 自車両エンティティ
   * @param tx - 現在タイルX座標
   * @param ty - 現在タイルY座標
   * @returns 最寄り道路タイルの中心座標（見つからない場合は null）
   */
  private findNearestRoadCenterForAlign(v: VehicleActor, tx: number, ty: number): { x: number; y: number } | null {
    for (let r = 1; r <= 8; r++) {
      const bestOnRing = this.findBestRoadTileOnAlignRing(v, tx, ty, r);
      if (bestOnRing) return bestOnRing;
    }
    return null;
  }

  /**
   * 指定半径リング上の最寄り道路タイル探索
   * 概要: チェビシェフ距離 r の外周タイルから自車に最も近い走行可能道路タイルを返す
   * 理由: 同心円探索の各リング評価を分離して見通しを良くするため
   * @param v - 自車両エンティティ
   * @param tx - 中心タイルX座標
   * @param ty - 中心タイルY座標
   * @param r - 走査リング半径
   * @returns リング内の最寄り道路タイル中心座標（見つからない場合は null）
   */
  private findBestRoadTileOnAlignRing(
    v: VehicleActor,
    tx: number,
    ty: number,
    r: number,
  ): { x: number; y: number } | null {
    let best: { x: number; y: number; dist: number } | null = null;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const cand = this.evaluateRoadAlignTile(v, tx + dx, ty + dy);
        best = this.pickCloserRoadAlignCandidate(best, cand);
      }
    }
    return best ? { x: best.x, y: best.y } : null;
  }

  /**
   * 2つの道路復帰候補タイルからより近い方を返す
   * 概要: 既存最良候補と新規候補の距離を比較して小さい方を返す
   * 理由: 2重ループ内の比較分岐を分離し findBestRoadTileOnAlignRing の複雑度を下げるため
   * @param current - 現在の最良候補
   * @param next - 新規候補
   * @returns より近い候補
   */
  private pickCloserRoadAlignCandidate(
    current: { x: number; y: number; dist: number } | null,
    next: { x: number; y: number; dist: number } | null,
  ): { x: number; y: number; dist: number } | null {
    if (!next) return current;
    if (!current || next.dist < current.dist) return next;
    return current;
  }

  /**
   * 道路復帰候補タイルが走行可能道路か評価して中心座標と距離を返す
   * 概要: マップ境界内・道路・非トンネル遮断であれば中心座標と自車距離を返す
   * 理由: 2重ループ内のタイル検証を抽出し findBestRoadTileOnAlignRing の複雑度を下げるため
   * @param v - 自車両
   * @param rx - 候補タイルX
   * @param ry - 候補タイルY
   * @returns 候補座標と距離（不適格なら null）
   */
  private evaluateRoadAlignTile(
    v: VehicleActor,
    rx: number,
    ry: number,
  ): { x: number; y: number; dist: number } | null {
    const map = this.world.map;
    if (rx < 1 || ry < 1 || rx >= map.width - 1 || ry >= map.height - 1) return null;
    const i = ry * map.width + rx;
    if (map.tiles[i] !== TileType.ROAD || map.tunnelBlockers[i] !== 0) return null;
    const x = (rx + 0.5) * map.tileSize;
    const y = (ry + 0.5) * map.tileSize;
    return { x, y, dist: Math.hypot(x - v.x, y - v.y) };
  }
}
