import { CoherentXSorter, sortNearlySortedByX } from '../../domain/math/coherentSort';
import { moveWithSliding } from './CharacterActor';
import { ACTOR_COLLISION_RADIUS } from './config/actorConfig';
import { isOffFloor, isOtherLevel } from './systems/vehicle/VehicleLevels';
import type { VehiclePhysicsSystem } from './systems/VehiclePhysicsSystem';
import type { IWorldState } from './WorldTypes';

/** 押し出し解決に必要なワールドの読み取りと、車両からの押し戻し */
export type ActorCollisionWorld = Pick<
  IWorldState,
  'players' | 'guards' | 'npcManager' | 'getGroundElevationAt' | 'isPointBlocked' | 'resolveActorVehicleBlocking'
> & { readonly vehiclePhysics: Pick<VehiclePhysicsSystem, 'resolveSortedActorsVehicleBlocking'> };

/** 押し出し解決の対象 1 件（毎ティック使い回す） */
type CollidableActorSlot = { ref: { x: number; y: number }; radius: number; z: number; id: string };

/**
 * 衝突解決対象スロットの X 座標（並べ替えのたびにクロージャを作らないためモジュールに置く）。
 * @param slot 衝突解決対象スロット
 * @returns X 座標
 */
function actorSlotX(slot: CollidableActorSlot): number {
  return slot.ref.x;
}

/** 徒歩のプレイヤー・歩行者・護衛が、互いに重ならないように押し合う処理 */
export class ActorCollisionResolver {
  private readonly pool: CollidableActorSlot[] = [];
  private readonly active: CollidableActorSlot[] = [];
  /** 前ティックの並びを使って衝突対象を X 座標順に並べる */
  private readonly sorter = new CoherentXSorter<CollidableActorSlot>(actorSlotX);
  /**
   * 進入不可の判定（移動のたびに関数を作らないよう使い回す）
   * @param x X 座標
   * @param y Y 座標
   * @param r 衝突半径
   * @param z Z 高度
   * @returns 進入できなければ true
   */
  private readonly pointBlockedFn = (x: number, y: number, r: number, z: number): boolean =>
    this.world.isPointBlocked(x, y, r, z);

  /**
   * @param world 対象のワールド
   */
  constructor(private readonly world: ActorCollisionWorld) {}

  /**
   * 軸分離壁判定付き移動試行。
   * 目標位置が遮蔽されている場合にX軸・Y軸それぞれ単独での移動を試み、壁沿いの滑りを実現する。
   * アクター同士の押し出し時に壁へめり込むのを防ぐため。
   * @param actor 座標を持つ移動対象オブジェクト
   * @param actor.x 移動対象のX座標
   * @param actor.y 移動対象のY座標
   * @param radius 衝突半径
   * @param dx X軸方向の移動量
   * @param dy Y軸方向の移動量
   * @param actorZ アクターの現在Z高度
   * @returns 移動できた場合は true
   */
  private tryMoveActorWithBlocking(
    actor: { x: number; y: number },
    radius: number,
    dx: number,
    dy: number,
    actorZ: number,
  ): boolean {
    return moveWithSliding(actor, dx, dy, radius, actorZ, this.pointBlockedFn);
  }

  /**
   * 衝突判定用アクタープールへ1件登録してアクティブ配列へ追加する。
   * @param count 現在の使用済みプール件数
   * @param ref アクター座標参照
   * @param ref.x アクターX座標
   * @param ref.y アクターY座標
   * @param radius 衝突半径
   * @param z 現在Z高度
   * @param id アクターID
   * @returns 更新後の使用済みプール件数
   */
  private pushCollidableActor(
    count: number,
    ref: { x: number; y: number },
    radius: number,
    z: number,
    id: string,
  ): number {
    // 使用済み件数の位置にスロットが無ければ作ってプールへ置き、以後のフレームで再利用する
    this.pool[count] ??= { ref, radius, z, id };
    const slot = this.pool[count];
    slot.ref = ref;
    slot.radius = radius;
    slot.z = z;
    slot.id = id;
    this.active.push(slot);
    return count + 1;
  }

  /**
   * 衝突判定対象となる地上アクター一覧を再利用バッファへ収集する。
   * @returns 衝突解決対象アクター配列
   */
  private collectCollidableActors(): CollidableActorSlot[] {
    this.active.length = 0;
    let count = 0;

    for (const p of this.world.players.values()) {
      if (!p.alive || p.vehicleId !== null || p.boarding || isOffFloor(this.world, p)) continue;
      count = this.pushCollidableActor(count, p, p.radius, p.z, p.id);
    }
    for (const ped of this.world.npcManager.pedestrians) {
      if (!ped.alive || ped.boarding || isOffFloor(this.world, ped)) continue;
      count = this.pushCollidableActor(count, ped, ped.radius, ped.z, ped.id);
    }
    for (const g of this.world.guards) {
      if (g.hp <= 0) continue;
      const z = this.world.getGroundElevationAt(g.x, g.y, this.world.players.get(g.ownerId)?.z);
      count = this.pushCollidableActor(count, g, ACTOR_COLLISION_RADIUS, z, g.id);
    }
    return this.active;
  }

  /**
   * 2アクター間の重なり押し出し解決。
   * 2者が半径合計より近接している場合、法線方向へ均等に押し出し壁衝突時は片側へ補正する。
   * 多重ループ内の判定・押し出しを分離して複雑度を抑制するため切り出している。
   * @param a 対象アクターA
   * @param a.ref アクターAの座標参照
   * @param a.ref.x アクターAのX座標
   * @param a.ref.y アクターAのY座標
   * @param a.radius アクターAの衝突半径
   * @param a.z アクターAのZ高度
   * @param b 対象アクターB
   * @param b.ref アクターBの座標参照
   * @param b.ref.x アクターBのX座標
   * @param b.ref.y アクターBのY座標
   * @param b.radius アクターBの衝突半径
   * @param b.z アクターBのZ高度
   * @param i アクターAのインデックス
   * @param j アクターBのインデックス
   * @returns 重なりが発生して押し出しを行った場合は true
   */
  private resolveActorPairOverlap(
    a: { ref: { x: number; y: number }; radius: number; z: number },
    b: { ref: { x: number; y: number }; radius: number; z: number },
    i: number,
    j: number,
  ): boolean {
    const minDist = a.radius + b.radius;
    const dx = b.ref.x - a.ref.x;
    const dy = b.ref.y - a.ref.y;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist || isOtherLevel(a.z, b.z)) return false;
    const dist = Math.sqrt(distSq);

    const fallbackAngle = ((i * 7 + j * 13) % 8) * (Math.PI / 4);
    const nx = dist > 1e-6 ? dx / dist : Math.cos(fallbackAngle);
    const ny = dist > 1e-6 ? dy / dist : Math.sin(fallbackAngle);

    const halfPush = (minDist - dist) * 0.5;
    const pushedA = this.tryMoveActorWithBlocking(a.ref, a.radius, -nx * halfPush, -ny * halfPush, a.z);
    const pushedB = this.tryMoveActorWithBlocking(b.ref, b.radius, nx * halfPush, ny * halfPush, b.z);

    if (!pushedA && pushedB) {
      this.tryMoveActorWithBlocking(b.ref, b.radius, nx * halfPush, ny * halfPush, b.z);
    } else if (pushedA && !pushedB) {
      this.tryMoveActorWithBlocking(a.ref, a.radius, -nx * halfPush, -ny * halfPush, a.z);
    }
    return true;
  }

  /**
   * 小規模アクター配列向けの総当たり衝突解決パス。
   * @param actors 衝突解決対象アクター配列
   * @returns いずれかのペアで押し出しが発生した場合は true
   */
  private runCollisionPassBrute(actors: CollidableActorSlot[]): boolean {
    let anyOverlap = false;
    for (let i = 0; i < actors.length; i++) {
      for (let j = i + 1; j < actors.length; j++) {
        if (this.resolveActorPairOverlap(actors[i], actors[j], i, j)) {
          anyOverlap = true;
        }
      }
    }
    return anyOverlap;
  }

  /**
   * 単一アクターに対してX軸スイープ範囲内の後続アクターとの重なりを解決する。
   * @param actors X座標昇順のアクター配列
   * @param i 基準アクターのインデックス
   * @param maxRadius アクター最大半径
   * @returns いずれかのペアで押し出しが発生した場合は true
   */
  private resolveActorSweepNeighbors(actors: CollidableActorSlot[], i: number, maxRadius: number): boolean {
    const a = actors[i];
    const limitX = a.ref.x + a.radius + maxRadius;
    let anyOverlap = false;
    for (let j = i + 1; j < actors.length; j++) {
      const b = actors[j];
      if (b.ref.x >= limitX) break;
      if (this.resolveActorPairOverlap(a, b, i, j)) anyOverlap = true;
    }
    return anyOverlap;
  }

  /**
   * 1パス分の全アクター対重なり解決。
   * X軸スイープ法を用いて近接ペアのみを走査し重なりを押し出す。
   * 前パスの押し出しで並びが少し崩れた配列も、挿入ソートがほぼ線形で並べ直す。
   * @param actors 衝突解決対象アクター配列
   * @returns いずれかのペアで押し出しが発生した場合は true
   */
  private runCollisionPass(actors: CollidableActorSlot[]): boolean {
    if (actors.length <= 16) {
      return this.runCollisionPassBrute(actors);
    }

    sortNearlySortedByX(actors, actorSlotX);

    let maxRadius = 0;
    for (const actor of actors) maxRadius = Math.max(maxRadius, actor.radius);

    let anyOverlap = false;
    for (let i = 0; i < actors.length; i++) {
      if (this.resolveActorSweepNeighbors(actors, i, maxRadius)) {
        anyOverlap = true;
      }
    }
    return anyOverlap;
  }

  /**
   * すべての徒歩プレイヤー・NPC・ガードがお互いに重ならないよう押し出し解決する。
   */
  resolve(): void {
    const actors = this.collectCollidableActors();
    if (actors.length < 2) return;
    // 生成順のまま渡すと毎ティック全体の並べ替えになるため、前ティックの並びから先に整えておく
    if (actors.length > 16) this.sorter.sort(actors);

    const iterations = 8;
    for (let iter = 0; iter < iterations; iter++) {
      if (!this.runCollisionPass(actors)) break;
    }

    // 押し出しによって車両内部に入らないよう再補正
    if (actors.length <= 16) {
      for (const actor of actors) {
        this.world.resolveActorVehicleBlocking(actor.ref, actor.radius, actor.z);
      }
    } else {
      sortNearlySortedByX(actors, actorSlotX);
      this.world.vehiclePhysics.resolveSortedActorsVehicleBlocking(actors);
    }
  }
}
