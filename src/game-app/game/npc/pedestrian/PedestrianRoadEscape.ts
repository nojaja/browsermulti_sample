import { vectorLength } from '../../../../domain/math/scalar';
import { TileType } from '../../../../map/MapData';
import { PED_WALK_SPEED } from '../../config/npcConfig';
import type { IWorldState, NpcPedestrian } from '../../WorldTypes';
import { headingOffRoad } from '../PedestrianRoadRules';

/** {@link PedestrianRoadEscape} がワールドに求めるもの（直接使う項目） */
export type PedestrianRoadEscapeWorld = Pick<IWorldState, 'getGroundElevationAt' | 'map' | 'roadSurfaces'>;

/**
 * 車道上の歩行者NPCの速やかな歩道退避・引き返し・ジャンプ回避（npc_vehicle_ai.md §7.6）
 */

/** 車道から速やかに歩道へ退避するときの移動速度 [m/s]（通常歩行の 1.8 倍） */
export const PED_ROAD_ESCAPE_SPEED = PED_WALK_SPEED * 1.8;
/** スタックとみなす監視時間 [s] と、この時間内に必要な正味移動距離 [m] */
const STUCK_CHECK_WINDOW_SEC = 0.5;
const STUCK_MIN_PROGRESS_METERS = 0.8;
/** スタック履歴を完全にクリアするための十分な前進距離 [m] */
const CLEAR_PROGRESS_METERS = 2.0;
/** 引き返し・ジャンプ後に方向を固定する時間 [s] */
const ESCAPE_LOCK_SEC = 0.95;
/** ジャンプ回避のクールダウン [s] */
const JUMP_ESCAPE_COOLDOWN_SEC = 1.05;
/** 空中ジャンプ中とみなす地面からの高さ [m] */
const AIRBORNE_Z_MARGIN = 0.35;

interface RoadEscapeState {
  anchorX: number;
  anchorY: number;
  elapsed: number;
  stuckCount: number;
  lockTimer: number;
  jumpCooldown: number;
}

/**
 * 歩行者NPCが現在車道上にいるか判定する
 * @param ped 歩行者NPC
 * @param world ワールド状態
 * @returns 車道上なら true
 */
export function isPedestrianOnRoad(ped: NpcPedestrian, world: PedestrianRoadEscapeWorld): boolean {
  const surfaces = world.roadSurfaces;
  if (typeof surfaces?.isRoad === 'function') return surfaces.isRoad(ped.x, ped.y);
  const map = world.map;
  if (!map?.tiles) return false;
  const tx = Math.floor(ped.x / map.tileSize);
  const ty = Math.floor(ped.y / map.tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  return map.tiles[ty * map.width + tx] === TileType.ROAD;
}

/**
 * 歩行者NPCがジャンプによる空中移動中か判定する
 * @param ped 歩行者NPC
 * @param world ワールド状態
 * @returns 空中移動中なら true
 */
export function isPedestrianAirborne(ped: NpcPedestrian, world: PedestrianRoadEscapeWorld): boolean {
  if (ped.vz > 0) return true;
  const groundZ = typeof world.getGroundElevationAt === 'function' ? world.getGroundElevationAt(ped.x, ped.y) : 0;
  return ped.z > groundZ + AIRBORNE_Z_MARGIN;
}

/**
 * 車道上の歩行者NPCのスタック検知・引き返し・ジャンプ脱出を管理するクラス
 */
export class PedestrianRoadEscape {
  private readonly states = new WeakMap<NpcPedestrian, RoadEscapeState>();

  /**
   * @param world ワールド状態
   */
  constructor(private readonly world: PedestrianRoadEscapeWorld) {}

  /**
   * 指定歩行者の車道回避状態をリセットする
   * @param ped 歩行者NPC
   */
  reset(ped: NpcPedestrian): void {
    this.states.delete(ped);
  }

  /**
   * 引き返し・ジャンプ脱出中で道路ルールによる強制向き上書きを抑止すべきか返す
   * @param ped 歩行者NPC
   * @returns 抑止すべきなら true
   */
  isEscapeLocked(ped: NpcPedestrian): boolean {
    if (isPedestrianAirborne(ped, this.world)) return true;
    return (this.states.get(ped)?.lockTimer ?? 0) > 0;
  }

  /**
   * 車道上にいるかどうか・回避中かどうかに応じた歩行速度を返す
   * @param ped 歩行者NPC
   * @returns 移動速度 [m/s]
   */
  resolveWalkSpeed(ped: NpcPedestrian): number {
    if (!isPedestrianOnRoad(ped, this.world)) return PED_WALK_SPEED;
    const isCrossingNormal = ped.crossingAngle !== undefined && ped.crossingAngle !== null && !this.isEscapeLocked(ped);
    return isCrossingNormal ? PED_WALK_SPEED : PED_ROAD_ESCAPE_SPEED;
  }

  /**
   * 移動後の位置から車道上のスタックを検知し、引き返しまたはジャンプ脱出を発動する
   * @param ped 歩行者NPC
   * @param dt 経過時間 [s]
   */
  updateAfterMove(ped: NpcPedestrian, dt: number): void {
    if (!isPedestrianOnRoad(ped, this.world)) {
      this.states.delete(ped);
      return;
    }
    const st = this.ensureState(ped);
    st.lockTimer = Math.max(0, st.lockTimer - dt);
    st.jumpCooldown = Math.max(0, st.jumpCooldown - dt);
    if (isPedestrianAirborne(ped, this.world)) {
      st.anchorX = ped.x;
      st.anchorY = ped.y;
      st.elapsed = 0;
      return;
    }

    st.elapsed += dt;
    const moved = vectorLength(ped.x - st.anchorX, ped.y - st.anchorY);
    if (moved >= CLEAR_PROGRESS_METERS) {
      st.anchorX = ped.x;
      st.anchorY = ped.y;
      st.elapsed = 0;
      st.stuckCount = 0;
      return;
    }
    if (st.elapsed < STUCK_CHECK_WINDOW_SEC) return;

    st.anchorX = ped.x;
    st.anchorY = ped.y;
    st.elapsed = 0;
    if (moved >= STUCK_MIN_PROGRESS_METERS) return;
    st.stuckCount += 1;
    this.triggerEscapeAction(ped, st);
  }

  /**
   * 歩行者の状態レコードを取得または初期化する
   * @param ped 歩行者NPC
   * @returns 状態レコード
   */
  private ensureState(ped: NpcPedestrian): RoadEscapeState {
    let st = this.states.get(ped);
    if (!st) {
      st = { anchorX: ped.x, anchorY: ped.y, elapsed: 0, stuckCount: 0, lockTimer: 0, jumpCooldown: 0 };
      this.states.set(ped, st);
    }
    return st;
  }

  /**
   * スタック回数に応じて段階的な回避行動（1回目: 引き返し、2回目以降: 歩道方向へジャンプ）を実行する
   * @param ped 歩行者NPC
   * @param st 状態レコード
   */
  private triggerEscapeAction(ped: NpcPedestrian, st: RoadEscapeState): void {
    if (st.stuckCount === 1) {
      ped.angle += Math.PI;
      if (ped.crossingAngle !== undefined && ped.crossingAngle !== null) {
        ped.crossingAngle = ped.angle;
      }
      st.lockTimer = ESCAPE_LOCK_SEC;
      return;
    }
    const surfaces = this.world.roadSurfaces;
    const offRoad = surfaces ? headingOffRoad(surfaces, ped.x, ped.y) : null;
    if (offRoad !== null) ped.angle = offRoad;
    ped.crossingAngle = null;
    st.lockTimer = ESCAPE_LOCK_SEC;
    if (st.jumpCooldown <= 0 && ped.vz === 0) {
      ped.jump();
      st.jumpCooldown = JUMP_ESCAPE_COOLDOWN_SEC;
    }
  }
}
