import { TileType } from '../../../../map/MapData';
import { PED_DESPAWN_DISTANCE, POLICE_DESPAWN_DISTANCE } from '../../config/npcConfig';
import { distanceToPopulationAnchor } from '../../PopulationAnchors';
import type { IWorldState, NpcPedestrian } from '../../WorldTypes';
import { POLICE_PED_ROLES } from '../NpcTypes';
import { isOutsidePlayableAndInvisible, type RoadNavigationWorld } from '../RoadNavigation';
import { type PedStuckState, startStuckWatch, watchNoProgress, watchStandstill } from './PedestrianProgress';

/** {@link PedestrianRecovery} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type PedestrianRecoveryWorld = Pick<
  IWorldState,
  'getTileAtWorld' | 'isOutsideAllPlayersVisibility' | 'isPointBlocked' | 'observer' | 'players' | 'roadSurfaces'
> &
  RoadNavigationWorld;

/** 停滞脱出の最大リトライ回数（超過かつ視界外でデスポーン） */
const PED_STUCK_MAX_RETRIES = 3;

/** 壁にめり込んだとき、空いた位置を探す距離 [m]（近い順） */
const PED_PUSH_OUT_METERS: readonly number[] = [0.25, 0.5, 0.75, 1, 1.25, 1.5];

/** 壁にめり込んだとき、空いた位置を探す向きの数 */
const PED_PUSH_OUT_DIRECTIONS = 16;

/** 脱出方向候補のオフセット角（8方向・交互） */
const PED_ESCAPE_OFFSETS: readonly number[] = [
  Math.PI / 2,
  -Math.PI / 2,
  Math.PI * 0.75,
  -Math.PI * 0.75,
  Math.PI,
  Math.PI / 4,
  -Math.PI / 4,
  0,
];

/** 歩行者の停滞復帰と視界外の退場を扱う。 */
export class PedestrianRecovery {
  /**
   * @param world ワールド
   * @param pedestrians 退場時に更新する歩行者一覧
   */
  constructor(
    private readonly world: PedestrianRecoveryWorld,
    private readonly pedestrians: NpcPedestrian[],
  ) {}

  private readonly pedStuckState = new WeakMap<NpcPedestrian, PedStuckState>();

  /**
   * 平常歩行中の歩行者NPCの停滞を検知し、空き方向への脱出旋回または視界外デスポーンを行う
   * @param ped - 歩行NPC
   * @param index - 配列インデックス
   * @param dt - 経過時間（秒）
   */
  updatePedestrianStuckRecovery(ped: NpcPedestrian, index: number, dt: number): void {
    const isMovableState = ped.state === 'walk' || ped.state === 'flee' || ped.state === 'returning_to_vehicle';
    if (!ped.alive || ped.downed || ped.missionOwnerId || !isMovableState) {
      this.pedStuckState.delete(ped);
      return;
    }
    const st = this.pedStuckState.get(ped);
    if (!st) {
      this.pedStuckState.set(ped, { still: startStuckWatch(ped), progress: startStuckWatch(ped) });
      return;
    }
    const isStill = watchStandstill(st.still, ped, dt);
    const isGoingNowhere = watchNoProgress(st.progress, ped, dt);
    if (!isStill && !isGoingNowhere) return;

    const retries = Math.max(st.still.retries, st.progress.retries);
    if (retries >= PED_STUCK_MAX_RETRIES && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y)) {
      this.pedStuckState.delete(ped);
      this.pedestrians.splice(index, 1);
      return;
    }
    this.pushPedestrianOutOfWall(ped);
    ped.angle = this.findPedestrianEscapeAngle(ped);
  }

  /**
   * 体が進入不可の範囲（段差の擁壁など）と重なっている歩行者を、最も近い空いた位置へ押し出す
   * 重なったままでは、どの向きへの小さな移動も塞がれて抜け出せないため。
   * @param ped - 歩行NPC
   */
  pushPedestrianOutOfWall(ped: NpcPedestrian): void {
    if (!this.world.isPointBlocked(ped.x, ped.y, ped.radius, ped.z)) return;
    for (const dist of PED_PUSH_OUT_METERS) {
      for (let i = 0; i < PED_PUSH_OUT_DIRECTIONS; i++) {
        const angle = ped.angle + (i * 2 * Math.PI) / PED_PUSH_OUT_DIRECTIONS;
        const x = ped.x + Math.cos(angle) * dist;
        const y = ped.y + Math.sin(angle) * dist;
        if (this.world.getTileAtWorld(x, y) === TileType.WATER) continue;
        if (this.world.isPointBlocked(x, y, ped.radius, ped.z)) continue;
        ped.x = x;
        ped.y = y;
        return;
      }
    }
  }

  /**
   * 停滞した歩行者NPCが脱出できる空き方向角を探索する
   * @param ped - 歩行NPC
   * @returns 選択された脱出角（ラジアン）
   */
  private findPedestrianEscapeAngle(ped: NpcPedestrian): number {
    const surfaces = this.world.roadSurfaces;
    let fallbackAngle: number | null = null;
    for (const off of PED_ESCAPE_OFFSETS) {
      const cand = ped.angle + off;
      const nx = ped.x + Math.cos(cand) * 1.3;
      const ny = ped.y + Math.sin(cand) * 1.3;
      if (this.world.isPointBlocked(nx, ny, ped.radius, ped.z)) continue;
      if (!surfaces?.isRoad(nx, ny)) return cand;
      fallbackAngle ??= cand;
    }
    return fallbackAngle ?? ped.angle + Math.PI;
  }

  /**
   * 距離に関係なく消してよい歩行NPCか（プレイ可能範囲の外で見えない・渡り終えた群衆で見えない）
   * @param ped - 歩行NPC
   * @returns 消してよければ true
   */
  private isGoneOutOfSight(ped: NpcPedestrian): boolean {
    if (isOutsidePlayableAndInvisible(this.world, ped.x, ped.y)) return true;
    // 渡り終えた群衆は見えなくなれば消す（次の人だまりの枠を空ける。visual_update_daytime_tokyo.md §9.3）
    return Boolean(ped.crowdRetired) && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y);
  }

  /**
   * 歩行NPCをデスポーンすべきか判定する
   * 概要: 生存プレイヤーからの最小距離と可視範囲外判定からデスポーン可否を返す
   * 理由: デスポーン判定条件を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @returns デスポーンすべきなら true
   */
  shouldDespawnPedestrian(ped: NpcPedestrian): boolean {
    if (ped.missionOwnerId) return false;
    const minDist = distanceToPopulationAnchor(this.world, ped.x, ped.y);
    // 生存プレイヤーも観測点も無い間は消さない
    if (minDist === Number.POSITIVE_INFINITY) return false;
    const isPolicePed = POLICE_PED_ROLES.has(ped.role);
    if (isPolicePed) {
      return minDist >= POLICE_DESPAWN_DISTANCE && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y);
    }
    const isBusyEmergency =
      ped.state === 'reviving' || ped.state === 'firefighting' || ped.state === 'returning_to_vehicle';
    if (isBusyEmergency) return false;
    if (this.isGoneOutOfSight(ped)) return true;
    return minDist >= PED_DESPAWN_DISTANCE && this.world.isOutsideAllPlayersVisibility(ped.x, ped.y);
  }
}
