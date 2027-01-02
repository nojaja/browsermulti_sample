import { packCellKey } from '../../../../domain/math/cellGrid';
import { vectorLength } from '../../../../domain/math/scalar';
import { boardingLocalToWorld, computeDoorLayout } from '../../../../domain/vfx/vehicleBoardingMotion';
import { resolveVehicleDoors } from '../../../../domain/vfx/vehicleDoors';
import { isBoardingVehicle } from '../../BoardingState';
import { VEHICLES } from '../../constants';
import { beginEnter, stepBoarding } from '../../systems/vehicle/VehicleBoarding';
import { guardFloorZ, isOffFloor, isOtherLevel } from '../../systems/vehicle/VehicleLevels';
import { vehicleObbSurfaceDist } from '../../systems/vehicle/VehicleObbGeometry';
import {
  computeVehicleObbContact,
  computeVehiclePedestrianImpactDamage,
  findVehicleTopInList,
  isVehicleObbWithinDist,
} from '../../systems/vehicle/VehiclePhysicsSystem';
import type { VehicleActor } from '../../VehicleActor';
import type { INpcVehicleManager, IWorldState, NpcPedestrian } from '../../WorldTypes';
import { angleDiff } from '../RoadNavigation';

/** {@link PedestrianSpatialDodge} がワールドに求めるもの（直接使う項目） */
export type PedestrianSpatialDodgeWorld = Pick<
  IWorldState,
  | 'forceExitVehicle'
  | 'getGroundElevationAt'
  | 'guards'
  | 'isGuardrailBlocked'
  | 'isPointBlocked'
  | 'moveActorOnFoot'
  | 'players'
  | 'recentVehicleRunOvers'
  | 'vehicles'
>;

const COS_ACTOR_CONE = Math.cos(Math.PI * 0.42);
const ACTOR_GRID_CELL = 4;
const INV_ACTOR_GRID_CELL = 1 / ACTOR_GRID_CELL;
const VEH_GRID_CELL = 8;
const INV_VEH_GRID_CELL = 1 / VEH_GRID_CELL;
const DODGE_OFFSETS_POS = [0.42 * Math.PI, -0.42 * Math.PI, 0.72 * Math.PI, -0.72 * Math.PI] as const;
const DODGE_OFFSETS_NEG = [-0.42 * Math.PI, 0.42 * Math.PI, -0.72 * Math.PI, 0.72 * Math.PI] as const;
/**
 * 運転席の扉の外の立ち位置
 * @param v - 車両
 * @returns ワールド座標
 */
function driverDoorPoint(v: VehicleActor): { x: number; y: number } {
  const spec = VEHICLES[v.category];
  const door = resolveVehicleDoors(spec)[0];
  return boardingLocalToWorld(v, door.side, computeDoorLayout(spec, door).stand);
}

const NO_VEHICLES: readonly VehicleActor[] = [];

interface ActorCandidate {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

/**
 * グリッド 1 セル分の候補。配列の length を 0 に戻すと内部の記憶域が捨てられて毎ティック作り直しになるため、
 * 配列は伸ばしたまま件数だけを戻して使い回す（count 以降は前のティックの残りなので読まない）
 */
interface ActorBucket {
  items: ActorCandidate[];
  count: number;
}

/**
 * 歩行者NPCの空間グリッド構築・車両衝突判定・障害物回避操舵を担当するクラス
 */
export class PedestrianSpatialDodge {
  private readonly actorGrid = new Map<number, ActorBucket>();
  private readonly actorGridActiveBuckets: ActorBucket[] = [];
  private actorGridActiveCount = 0;
  private readonly actorCandidatePool: ActorCandidate[] = [];
  private readonly vehicleGrid = new Map<number, VehicleActor[]>();
  private readonly vehicleGridActiveBuckets: VehicleActor[][] = [];
  private bestActorDist = 0;
  private bestActorDistSq = 0;
  private bestActorRelAngle = 0;
  private bestActorFound = false;
  gridsBuiltForTick = false;

  /**
   * 空間グリッドを用いた車両上面高度の高速クエリ関数
   * @param x ワールドX座標
   * @param y ワールドY座標
   * @param radius 判定半径
   * @returns 車両上面のZ高度（該当なしは null）
   */
  readonly vehicleTopFn = (x: number, y: number, radius = 0.4): number | null => {
    return findVehicleTopInList(x, y, radius, this.vehicleCandidatesAt(x, y));
  };

  /**
   * 指定座標が属する車両空間グリッドセルの登録車両（近傍候補）を返す。
   * 概要: 粗い絞り込み結果であり、実際の接触・遮蔽判定は呼び出し側が OBB で行う
   * 理由: 車両上面クエリ・轢き判定・回避探索で同じセル参照を共有し、セルの登録範囲を検証可能にするため
   * @param x ワールドX座標
   * @param y ワールドY座標
   * @returns セル内の車両一覧（登録なしは空配列）
   */
  vehicleCandidatesAt(x: number, y: number): readonly VehicleActor[] {
    const key = packCellKey(Math.floor(x * INV_VEH_GRID_CELL), Math.floor(y * INV_VEH_GRID_CELL));
    return this.vehicleGrid.get(key) ?? NO_VEHICLES;
  }

  /**
   * 空間グリッド・衝突回避制御を初期化する
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   * @param pedestrians - 歩行者配列
   * @param damagePedestrian - 歩行者ダメージ適用コールバック
   */
  constructor(
    private readonly world: PedestrianSpatialDodgeWorld,
    private readonly manager: INpcVehicleManager,
    private readonly pedestrians: NpcPedestrian[],
    private readonly damagePedestrian: (ped: NpcPedestrian, amount: number, attackerId?: string | null) => void,
  ) {}

  /**
   * 空間グリッドにアクター候補を1件追加する。
   * @param id アクターID
   * @param x ワールドX座標
   * @param y ワールドY座標
   * @param z 足元の高さ
   * @param radius 衝突半径
   * @param poolIdx プール内の書き込みインデックス
   * @returns 更新後のプールインデックス
   */
  private pushActorToGrid(id: string, x: number, y: number, z: number, radius: number, poolIdx: number): number {
    let cand = this.actorCandidatePool[poolIdx];
    if (!cand) {
      cand = { id, x, y, z, radius };
      this.actorCandidatePool.push(cand);
    } else {
      cand.id = id;
      cand.x = x;
      cand.y = y;
      cand.z = z;
      cand.radius = radius;
    }
    const key = packCellKey(Math.floor(x * INV_ACTOR_GRID_CELL), Math.floor(y * INV_ACTOR_GRID_CELL));
    let bucket = this.actorGrid.get(key);
    if (!bucket) {
      bucket = { items: [], count: 0 };
      this.actorGrid.set(key, bucket);
    }
    if (bucket.count === 0) this.actorGridActiveBuckets[this.actorGridActiveCount++] = bucket;
    bucket.items[bucket.count++] = cand;
    return poolIdx + 1;
  }

  /**
   * 歩行中プレイヤーをアクター空間グリッドへ登録する。
   * @param poolIdx プール開始インデックス
   * @returns 更新後のプールインデックス
   */
  private registerPlayersToActorGrid(poolIdx: number): number {
    let idx = poolIdx;
    for (const p of this.world.players.values()) {
      if (p.alive && p.vehicleId === null && !isOffFloor(this.world, p)) {
        idx = this.pushActorToGrid(p.id, p.x, p.y, p.z, 0.45, idx);
      }
    }
    return idx;
  }

  /**
   * アクター回避用の空間グリッドをフレーム開始時に再構築する。
   */
  rebuildActorSpatialGrid(): void {
    for (let i = 0; i < this.actorGridActiveCount; i++) this.actorGridActiveBuckets[i].count = 0;
    this.actorGridActiveCount = 0;

    let poolIdx = this.registerPlayersToActorGrid(0);
    for (const other of this.pedestrians) {
      if (other.alive) poolIdx = this.pushActorToGrid(other.id, other.x, other.y, other.z, 0.4, poolIdx);
    }
    for (const g of this.world.guards) {
      if (g.hp <= 0) continue;
      const z = guardFloorZ(this.world, g);
      poolIdx = this.pushActorToGrid(g.id, g.x, g.y, z, 0.4, poolIdx);
    }
  }

  /**
   * 単一車両が重なる空間グリッドセルすべてへ登録する。
   * @param v 対象車両
   */
  private registerVehicleToGrid(v: VehicleActor): void {
    const spec = VEHICLES[v.category];
    const pad = (spec.lengthMeters + spec.widthMeters) * 0.5 + 2.5;
    const gx0 = Math.floor((v.x - pad) * INV_VEH_GRID_CELL);
    const gx1 = Math.floor((v.x + pad) * INV_VEH_GRID_CELL);
    const gy0 = Math.floor((v.y - pad) * INV_VEH_GRID_CELL);
    const gy1 = Math.floor((v.y + pad) * INV_VEH_GRID_CELL);
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const key = packCellKey(gx, gy);
        let bucket = this.vehicleGrid.get(key);
        if (!bucket) {
          bucket = [];
          this.vehicleGrid.set(key, bucket);
        }
        if (bucket.length === 0) this.vehicleGridActiveBuckets.push(bucket);
        bucket.push(v);
      }
    }
  }

  /**
   * 車両衝突・回避用の空間グリッドを再構築する。
   */
  rebuildVehicleSpatialGrid(): void {
    for (const b of this.vehicleGridActiveBuckets) {
      b.length = 0;
    }
    this.vehicleGridActiveBuckets.length = 0;

    for (const v of this.world.vehicles.values()) {
      if (v.category !== 'train') {
        this.registerVehicleToGrid(v);
      }
    }
  }

  /**
   * 全生存歩行者と近隣車両との接触押し出しおよび轢きダメージを判定する。
   */
  checkVehiclePedestrianCollisions(): void {
    if (!this.gridsBuiltForTick) {
      this.rebuildVehicleSpatialGrid();
    }
    this.gridsBuiltForTick = false;
    for (const ped of this.pedestrians) {
      if (!ped.alive) continue;
      for (const v of this.vehicleCandidatesAt(ped.x, ped.y)) {
        this.resolveVehiclePedestrianCollision(ped, v);
      }
    }
  }

  /**
   * 生存中の歩行者がジャンプで停車・低速車両の上を飛び越えているか判定する
   * @param ped 歩行NPC
   * @param v 車両
   * @returns 飛び越え中なら true
   */
  private isJumpingOverStoppedVehicle(ped: NpcPedestrian, v: VehicleActor): boolean {
    if (ped.pendingExplosionKill || ped.downed) return false;
    if (Math.hypot(v.vx, v.vy) >= 2.0) return false;
    const clearHeight = v.z + Math.min(0.85, VEHICLES[v.category].heightMeters * 0.55);
    return ped.vz > 0 || ped.z >= clearHeight;
  }

  /**
   * 単一歩行NPCと単一車両の接触押し出しおよび轢きダメージを処理する
   * 概要: OBB接触時に外周へ押し出し、クールダウン外かつ衝撃ダメージ発生時はノックバックとダメージを与える
   * 理由: 2重ループ内の衝突処理を分離し checkVehiclePedestrianCollisions の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param v - 車両エンティティ
   */
  private resolveVehiclePedestrianCollision(ped: NpcPedestrian, v: VehicleActor): void {
    // 候補のほとんどは触れていないので、距離だけで先に除き、接触の結果を作らない
    if (vehicleObbSurfaceDist(ped.x, ped.y, v) >= 0.4 || isOtherLevel(ped.z, v.z)) return;
    if (ped.sourceVehicleId === v.id || isBoardingVehicle(ped.boarding, v)) return;
    // 乗るために飛び越えている間や、ジャンプで停車車両の上を越えている間は押し出されない
    if ((ped.boarding?.pose.rise ?? 0) > 0 || this.isJumpingOverStoppedVehicle(ped, v)) return;
    const contact = computeVehicleObbContact(ped.x, ped.y, 0.4, v);

    const pushX = ped.x + contact.nx * contact.penetration;
    const pushY = ped.y + contact.ny * contact.penetration;
    if (!this.world.isPointBlocked(pushX, pushY, 0.4)) {
      ped.x = pushX;
      ped.y = pushY;
    }

    if ((ped.vehicleRamCooldown ?? 0) > 0) return;
    const dmg = computeVehiclePedestrianImpactDamage(v, contact.damageNx, contact.damageNy, ped.downed);
    if (dmg <= 0) return;

    ped.vehicleRamCooldown = 0.45;
    const kbX = ped.x + contact.nx * 0.5;
    const kbY = ped.y + contact.ny * 0.5;
    if (!this.world.isPointBlocked(kbX, kbY, 0.4)) {
      ped.x = kbX;
      ped.y = kbY;
    }
    v.tireCoat = 2;
    this.damagePedestrian(ped, dmg, v.driverId);
    this.world.recentVehicleRunOvers.push({ x: ped.x, y: ped.y, speed: Math.hypot(v.vx, v.vy) });

    if (ped.hp <= 0) {
      this.manager.emergencyManager.tryDispatchAmbulance(ped.x, ped.y);
    }
  }

  /**
   * 障害物回避を考慮した歩行角度の算出
   * 概要: 目標座標へ向かう基本角度から、前方の車両や障害物を回避するための操舵角を返す
   * 理由: 歩行者NPCが駐車車両や建物角に引っかかってスタックするのを防ぐため
   * @param ped - 歩行者NPC
   * @param goalX - 目標X座標
   * @param goalY - 目標Y座標
   * @param excludeVehicleId - 回避対象から除外する車両ID（任意）
   * @param excludeActorId - 回避対象から除外するアクターID（任意）
   * @returns 回避操舵後の進行方向角（ラジアン）
   */
  steerPedAroundObstacles(
    ped: NpcPedestrian,
    goalX: number,
    goalY: number,
    excludeVehicleId?: string | null,
    excludeActorId?: string | null,
  ): number {
    const dx = goalX - ped.x;
    const dy = goalY - ped.y;
    const baseAngle = Math.atan2(dy, dx);
    const goalDist = vectorLength(dx, dy);
    return this.steerPedAroundObstaclesWithAngle(ped, baseAngle, goalDist, excludeVehicleId, excludeActorId);
  }

  /**
   * 既知の目標方向角と距離を用いて歩行NPCの障害物回避操舵角を計算する
   * @param ped 歩行NPC
   * @param baseAngle 目標方向角
   * @param goalDist 目標までの距離
   * @param excludeVehicleId 除外する車両ID
   * @param excludeActorId 除外するアクターID
   * @returns 回避操舵後の進行方向角
   */
  steerPedAroundObstaclesWithAngle(
    ped: NpcPedestrian,
    baseAngle: number,
    goalDist: number,
    excludeVehicleId?: string | null,
    excludeActorId?: string | null,
  ): number {
    if (goalDist < 0.5) return baseAngle;

    const cosA = Math.cos(baseAngle);
    const sinA = Math.sin(baseAngle);
    const closestVeh = this.findNearestBlockingVehicle(ped, baseAngle, goalDist, excludeVehicleId, cosA, sinA);
    // 接地高さの検索は重いので、行く手に車両がいるときだけ跳んでいるかを調べる
    if (closestVeh && !this.isJumping(ped)) {
      return this.computeVehicleDodgeAngle(ped, closestVeh, baseAngle);
    }

    const buildingAngle = this.resolveBuildingDodgeAngle(ped, baseAngle, goalDist, cosA, sinA);
    if (buildingAngle !== null) {
      return buildingAngle;
    }

    const blockingActorFound = this.findNearestBlockingActor(ped, baseAngle, goalDist, excludeActorId, cosA, sinA);
    if (!blockingActorFound) return baseAngle;

    return this.resolveActorDodgeAngle(ped, baseAngle, this.bestActorDist, this.bestActorRelAngle);
  }

  /**
   * 跳んでいる途中か（車両を避けずに飛び越える）
   * @param ped 歩行NPC
   * @returns 足元の床から離れていれば true
   */
  private isJumping(ped: NpcPedestrian): boolean {
    if (ped.vz > 0) return true;
    const groundZ =
      typeof this.world.getGroundElevationAt === 'function' ? this.world.getGroundElevationAt(ped.x, ped.y, ped.z) : 0;
    return ped.z > groundZ + 0.35;
  }

  /**
   * 進行方向前方の建物・壁を事前検知し、衝突前に左右の空き方向へ回避する
   * @param ped 歩行NPC
   * @param baseAngle 目標方向角
   * @param goalDist 目標までの距離
   * @param cosA 事前計算済みの余弦（省略可）
   * @param sinA 事前計算済みの正弦（省略可）
   * @returns 回避角度（前方開放時は null）
   */
  private resolveBuildingDodgeAngle(
    ped: NpcPedestrian,
    baseAngle: number,
    goalDist: number,
    cosA = Math.cos(baseAngle),
    sinA = Math.sin(baseAngle),
  ): number | null {
    const checkDist = Math.min(goalDist, 1.35);
    const fx = ped.x + cosA * checkDist;
    const fy = ped.y + sinA * checkDist;
    if (!this.world.isPointBlocked(fx, fy, 0.55, ped.z) || this.tryJumpLowObstacle(ped, fx, fy)) return null;

    const pref: 1 | -1 = (ped.avoidTimer ?? 0) > 0 && ped.avoidSide ? ped.avoidSide : 1;
    const offsets = pref > 0 ? DODGE_OFFSETS_POS : DODGE_OFFSETS_NEG;
    for (const off of offsets) {
      const cand = baseAngle + off;
      const blocked = this.world.isPointBlocked(
        ped.x + Math.cos(cand) * 1.4,
        ped.y + Math.sin(cand) * 1.4,
        0.45,
        ped.z,
      );
      if (!blocked) {
        ped.avoidSide = off >= 0 ? 1 : -1;
        ped.avoidTimer = 0.55;
        return cand;
      }
    }
    return null;
  }

  /**
   * 前方の障害物がガードレールならジャンプを開始する
   * @param ped 歩行 NPC
   * @param fx 前方検査 X
   * @param fy 前方検査 Y
   * @returns ガードレールだった場合は true
   */
  private tryJumpLowObstacle(ped: NpcPedestrian, fx: number, fy: number): boolean {
    if (!this.world.isGuardrailBlocked?.(fx, fy, 0.55, ped.z)) return false;
    if (ped.vz === 0) ped.jump();
    return true;
  }

  /**
   * 歩行NPCの進行方向前方を遮る最寄りの車両を探索する
   * 概要: 現在位置または1.4m前方地点で車両OBBと近接する最寄り車両を返す
   * 理由: 車両障害物探索を分離し steerPedAroundObstacles の複雑度を下げるため
   * @param ped 歩行NPC
   * @param baseAngle 目標方向角
   * @param goalDist 目標までの距離
   * @param excludeVehicleId 除外する車両ID
   * @param cosA 事前計算済みの余弦（省略可）
   * @param sinA 事前計算済みの正弦（省略可）
   * @returns 最寄りの遮蔽車両（なければ null）
   */
  private findNearestBlockingVehicle(
    ped: NpcPedestrian,
    baseAngle: number,
    goalDist: number,
    excludeVehicleId?: string | null,
    cosA = Math.cos(baseAngle),
    sinA = Math.sin(baseAngle),
  ): VehicleActor | null {
    let closestVeh: VehicleActor | null = null;
    const maxDist = Math.min(goalDist, 3.2);
    let closestDistSq = maxDist * maxDist;
    const lookX = ped.x + cosA * 1.4;
    const lookY = ped.y + sinA * 1.4;

    for (const veh of this.vehicleCandidatesAt(ped.x, ped.y)) {
      if (veh.id === excludeVehicleId) continue;
      const dx = veh.x - ped.x;
      const dy = veh.y - ped.y;
      const dSq = dx * dx + dy * dy;
      if (dSq >= closestDistSq || isOtherLevel(ped.z, veh.z)) continue;
      if (!isVehicleObbWithinDist(lookX, lookY, veh, 0.35) && !isVehicleObbWithinDist(ped.x, ped.y, veh, 0.25))
        continue;
      closestDistSq = dSq;
      closestVeh = veh;
    }
    return closestVeh;
  }

  /**
   * 車両を迂回するための左右接線方向角を算出する
   * 概要: 車両との表面距離に応じた回避角を左右で比較し目標角に近い側を返す
   * 理由: 車両回避角計算を分離し steerPedAroundObstacles を簡潔にするため
   * @param ped - 歩行NPC
   * @param closestVeh - 遮蔽車両
   * @param baseAngle - 目標方向角
   * @returns 回避方向角
   */
  private computeVehicleDodgeAngle(ped: NpcPedestrian, closestVeh: VehicleActor, baseAngle: number): number {
    const toVehAngle = Math.atan2(closestVeh.y - ped.y, closestVeh.x - ped.x);
    const curDistToVeh = computeVehicleObbContact(ped.x, ped.y, 0.55, closestVeh).surfaceDist;
    const dodgeOffset = curDistToVeh <= 0.3 ? Math.PI * 0.62 : Math.PI * 0.52;
    const leftAngle = toVehAngle - dodgeOffset;
    const rightAngle = toVehAngle + dodgeOffset;
    return Math.abs(angleDiff(baseAngle, leftAngle)) <= Math.abs(angleDiff(baseAngle, rightAngle))
      ? leftAngle
      : rightAngle;
  }

  /**
   * 歩行NPCの進行方向前方を遮る他アクター（プレイヤー/NPC/ガード）を探索する
   * 概要: 前方コーン内で横幅が干渉する最寄りアクターの距離と相対角を返す
   * 理由: 他アクター検知ループを分離し steerPedAroundObstacles の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param baseAngle - 目標方向角
   * @param goalDist - 目標までの距離
   * @param excludeActorId - 除外するアクターID
   * @returns 最寄り遮蔽アクターの距離と相対角（なければ null）
   */
  /**
   * 単一の他アクターが歩行NPCの前方を遮るか判定し、最寄り候補を更新する。
   * @param ped 歩行NPC
   * @param cosA 目標方向角の余弦
   * @param sinA 目標方向角の正弦
   * @param a 判定対象アクター候補
   */
  private tryUpdateActorBlocker(ped: NpcPedestrian, cosA: number, sinA: number, a: ActorCandidate): void {
    const dx = a.x - ped.x;
    const dy = a.y - ped.y;
    const dot = dx * cosA + dy * sinA;
    const crossSigned = cosA * dy - sinA * dx;
    if (Math.abs(crossSigned) >= 0.55 + a.radius) return;
    const dSq = dx * dx + dy * dy;
    if (dSq <= 1e-8 || dSq >= this.bestActorDistSq || isOtherLevel(ped.z, a.z)) return;
    const d = Math.sqrt(dSq);
    // 前方コーンの内側だけを見る（真横と後ろもここで外れる）
    if (dot >= d * COS_ACTOR_CONE) {
      this.bestActorDist = d;
      this.bestActorDistSq = dSq;
      this.bestActorRelAngle = Math.atan2(crossSigned, dot);
      this.bestActorFound = true;
    }
  }

  /**
   * 空間グリッドの単一セルバケットから最寄りの遮蔽アクターを探索する。
   * @param ped 歩行NPC
   * @param cosA 目標方向角の余弦
   * @param sinA 目標方向角の正弦
   * @param bucket セル内のアクター候補
   * @param excludeActorId 除外するアクターID
   */
  private scanActorBucketForBlocker(
    ped: NpcPedestrian,
    cosA: number,
    sinA: number,
    bucket: ActorBucket,
    excludeActorId: string | null | undefined,
  ): void {
    for (let i = 0; i < bucket.count; i++) {
      const a = bucket.items[i];
      if (a.id !== ped.id && a.id !== excludeActorId) {
        this.tryUpdateActorBlocker(ped, cosA, sinA, a);
      }
    }
  }

  /**
   * 歩行NPCの進行方向前方を遮る他アクター（プレイヤー/NPC/ガード）を探索する
   * @param ped 歩行NPC
   * @param baseAngle 目標方向角
   * @param goalDist 目標までの距離
   * @param excludeActorId 除外するアクターID
   * @param cosA 事前計算済みの余弦（省略可）
   * @param sinA 事前計算済みの正弦（省略可）
   * @returns 遮蔽アクターが見つかった場合は true（結果は bestActorDist/bestActorRelAngle に格納）
   */
  private findNearestBlockingActor(
    ped: NpcPedestrian,
    baseAngle: number,
    goalDist: number,
    excludeActorId?: string | null,
    cosA = Math.cos(baseAngle),
    sinA = Math.sin(baseAngle),
  ): boolean {
    const maxDist = Math.min(goalDist + 0.6, 2.8);
    this.bestActorDist = maxDist;
    this.bestActorDistSq = maxDist * maxDist;
    this.bestActorRelAngle = 0;
    this.bestActorFound = false;

    const gx0 = Math.floor((ped.x - maxDist) * INV_ACTOR_GRID_CELL);
    const gx1 = Math.floor((ped.x + maxDist) * INV_ACTOR_GRID_CELL);
    const gy0 = Math.floor((ped.y - maxDist) * INV_ACTOR_GRID_CELL);
    const gy1 = Math.floor((ped.y + maxDist) * INV_ACTOR_GRID_CELL);

    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const bucket = this.actorGrid.get(packCellKey(gx, gy));
        if (bucket) {
          this.scanActorBucketForBlocker(ped, cosA, sinA, bucket, excludeActorId);
        }
      }
    }

    return this.bestActorFound;
  }

  /**
   * 遮蔽アクターを回避する最終進行方向角を決定する
   * 概要: 既存の回避側維持または相対角から優先側を決め、壁判定で塞がれていれば反対側へ切り替える
   * 理由: 回避方向決定ロジックを分離し steerPedAroundObstacles の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param baseAngle - 目標方向角
   * @param closestActorDist - 遮蔽アクターまでの距離
   * @param closestRelAngle - 遮蔽アクターへの相対角
   * @returns 回避方向角
   */
  private resolveActorDodgeAngle(
    ped: NpcPedestrian,
    baseAngle: number,
    closestActorDist: number,
    closestRelAngle: number,
  ): number {
    let preferredSide: -1 | 1;
    if ((ped.avoidTimer ?? 0) > 0 && ped.avoidSide) {
      preferredSide = ped.avoidSide;
    } else if (Math.abs(closestRelAngle) < 0.08) {
      preferredSide = 1;
    } else {
      preferredSide = closestRelAngle < 0 ? 1 : -1;
    }

    const steerOffset = closestActorDist < 1.3 ? Math.PI * 0.48 : Math.PI * 0.36;
    const candPrimary = baseAngle + preferredSide * steerOffset;
    const candAlt = baseAngle - preferredSide * steerOffset;

    const primaryBlocked = this.world.isPointBlocked(
      ped.x + Math.cos(candPrimary) * 0.9,
      ped.y + Math.sin(candPrimary) * 0.9,
      ped.radius,
      ped.z,
    );
    let chosenSide: -1 | 1 = preferredSide;
    if (primaryBlocked) {
      const altBlocked = this.world.isPointBlocked(
        ped.x + Math.cos(candAlt) * 0.9,
        ped.y + Math.sin(candAlt) * 0.9,
        ped.radius,
        ped.z,
      );
      // 左右とも壁の路地では、避けずに直進してすれ違う（npc_vehicle_ai.md §7.6）
      if (altBlocked) return baseAngle;
      chosenSide = -preferredSide as -1 | 1;
    }
    ped.avoidSide = chosenSide;
    ped.avoidTimer = 0.45;
    return baseAngle + chosenSide * steerOffset;
  }

  /**
   * 車両への搭乗処理
   * 概要: 対象車両の外周付近まで障害物を避けながら接近し、扉を開けて（運転者がいれば引きずり出して）乗り込む
   * 理由: 車両を取り返す運転者や車泥棒の乗車を共通化するため
   * @param ped - 歩行者NPC
   * @param targetCar - 目標車両エンティティ
   * @param dt - 経過時間（秒）
   * @returns 座席に着いたら true
   */
  approachVehicleToEnter(ped: NpcPedestrian, targetCar: VehicleActor, dt: number): boolean {
    if (ped.boarding) return this.stepPedestrianEntering(ped, targetCar, dt);
    const { x: doorX, y: doorY } = driverDoorPoint(targetCar);
    const dx = doorX - ped.x;
    const dy = doorY - ped.y;
    const dist = Math.hypot(dx, dy);
    const surfaceDist = computeVehicleObbContact(ped.x, ped.y, 0.4, targetCar).surfaceDist;
    ped.angle = Math.atan2(dy, dx);
    if (dist > 1.2 && surfaceDist > 0.9) {
      const moveAngle = this.steerPedAroundObstacles(ped, doorX, doorY, targetCar.id);
      ped.angle = moveAngle;
      this.world.moveActorOnFoot(ped, Math.cos(moveAngle) * 6.0 * dt, Math.sin(moveAngle) * 6.0 * dt, false);
      return false;
    }
    return !beginEnter(this.world, ped, targetCar);
  }

  /**
   * 歩行者NPCの乗り込む動作の更新
   * 概要: 動作を 1 ステップ進め、引きずり出す時点で既存の運転者を車外へ出す
   * 理由: 運転席・乗客席のどちらへ乗るNPCでも同じ動作を使うため
   * @param ped - 乗り込み中の歩行者NPC
   * @param car - 対象車両
   * @param dt - 経過時間（秒）
   * @returns 座席に着いたら true
   */
  stepPedestrianEntering(ped: NpcPedestrian, car: VehicleActor, dt: number): boolean {
    const event = stepBoarding(this.world, ped, dt);
    if (event === 'pull' && car.driverId) {
      if (this.world.players.has(car.driverId)) this.world.forceExitVehicle(car.driverId, 2.0);
      else this.manager.pedManager.ejectDriverForCarjack(car, ped.id, null);
    }
    return event === 'seated';
  }

  /**
   * 指定座標への障害物回避移動
   * 概要: 障害物回避を考慮した方向へ指定速度で歩行者NPCを移動させる
   * 理由: 追跡や逃走などの目標座標移動を共通ヘルパーで簡潔に記述するため
   * @param ped - 歩行者NPC
   * @param tx - 目標X座標
   * @param ty - 目標Y座標
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   * @param ignoreVehicleId - 回避判定から除外する車両ID（任意）
   * @param ignorePlayerId - 回避判定から除外するプレイヤーID（任意）
   */
  movePedTowards(
    ped: NpcPedestrian,
    tx: number,
    ty: number,
    moveSpeed: number,
    dt: number,
    ignoreVehicleId: string | null = null,
    ignorePlayerId: string | null = null,
  ): void {
    ped.angle = this.steerPedAroundObstacles(ped, tx, ty, ignoreVehicleId, ignorePlayerId);
    this.world.moveActorOnFoot(ped, Math.cos(ped.angle) * moveSpeed * dt, Math.sin(ped.angle) * moveSpeed * dt, false);
  }

  /**
   * プレイヤー車両ドアへの接近および引きずり出し処理
   * 概要: 運転席ドアへ接近し、十分近ければ扉を開けて引きずり出す動作を始める（player_controls.md §5.5。乗り込みはしない）
   * 理由: 警官の逮捕と SWAT・エージェントの強制降車で同じ動作を使うため
   * @param ped - 歩行者NPC
   * @param playerVeh - プレイヤーが搭乗中の車両
   * @param targetPlayerId - 対象プレイヤーID
   * @param dist - 車両中心までの距離
   * @param carSurfaceDist - 車両外周までの最短距離
   * @param moveSpeed - 移動速度
   * @param dt - 経過時間（秒）
   * @returns 接近中・動作を始めたなら false、扉の前に立てずその場で引きずり出すべきなら true
   */
  tryApproachCarDoorAndEject(
    ped: NpcPedestrian,
    playerVeh: VehicleActor,
    targetPlayerId: string,
    dist: number,
    carSurfaceDist: number,
    moveSpeed: number,
    dt: number,
  ): boolean {
    if (dist <= 2.4 || carSurfaceDist <= 1.1) {
      return !beginEnter(this.world, ped, playerVeh, { pullOnly: true, autonomous: true });
    }
    const doorX = playerVeh.x + Math.cos(playerVeh.angle + Math.PI / 2) * 1.1;
    const doorY = playerVeh.y + Math.sin(playerVeh.angle + Math.PI / 2) * 1.1;
    this.movePedTowards(ped, doorX, doorY, moveSpeed, dt, playerVeh.id, targetPlayerId);
    return false;
  }
}
