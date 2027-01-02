/**
 * スクランブル交差点の群衆の波（visual_update_daytime_tokyo.md §9.3）
 *
 * ホストのワールドで、プレイヤーの近くのスクランブル交差点の角に横断待ちの人だまりを作り、
 * 歩行者用の青（全車両赤）になった瞬間に一斉に渡らせる。人数は歩行者全体の上限の残りの内側で割り当てる。
 * - 角がどのプレイヤーにも見えていなければ、角に直接待たせる
 * - 見えていれば、角から通りに沿って離れた見えない歩道に出し、角まで歩かせて待たせる（目の前で湧かせない）
 * 人数は歩行者全体の上限（MAX_AMBIENT_PEDS）の内側で割り当て、通常の歩行者の補充はその分を空けておく（ambientReserve）。
 * 有効かどうかは WorldState.crowdWaveEnabled（グラフィック機能 crowdWave。A/B 用）で決まる。
 */

import type { LaneNetwork } from '../../../../domain/road/laneNetwork';
import {
  CROWD_MAX_PER_CORNER,
  CROWD_MAX_PER_JUNCTION,
  type CrowdSlot,
  crowdSlotsAt,
  crowdSpawnQuota,
  findScrambleCorners,
  type ScrambleCorner,
  scrambleDiagonals,
  stepCrowdCrossing,
} from '../../../../domain/road/scrambleCrowd';
import { pedestrianLampAt } from '../../../../domain/road/signalTiming';
import type { RoadSurfaceQuery } from '../../../../domain/road/walkSurface';
import type { TrafficLightZone } from '../../../../map/MapData';
import { MAX_AMBIENT_PEDS, PED_DESPAWN_DISTANCE } from '../../config/npcConfig';
import { distanceToPopulationAnchor } from '../../PopulationAnchors';
import type { IWorldState, NpcPedestrian } from '../../WorldTypes';

/** {@link ScrambleCrowdSystem} がワールドに求めるもの（直接使う項目） */
export type ScrambleCrowdWorld = Pick<
  IWorldState,
  | 'crowdWaveEnabled'
  | 'elapsedSec'
  | 'isOutsideAllPlayersVisibility'
  | 'laneNetwork'
  | 'map'
  | 'observer'
  | 'players'
  | 'roadSurfaces'
>;

/** 人だまりを補充する間隔 [s] */
export const CROWD_UPDATE_INTERVAL = 0.5;
/** プレイヤーからこの距離以内のスクランブル交差点だけ人だまりを作る [m] */
export const CROWD_ACTIVE_RADIUS = 90;
/** 歩行者を出す位置は、最寄りのプレイヤーからこの距離未満に限る（歩行者の消える距離 PED_DESPAWN_DISTANCE の内側）[m] */
export const CROWD_KEEP_RADIUS = PED_DESPAWN_DISTANCE - 10;
/** 角まで歩いて集まる歩行者を出す、角からの距離の範囲 [m] */
export const CROWD_APPROACH_MIN = 34;
export const CROWD_APPROACH_MAX = 60;
/** 角の人だまりの位置に着いたとみなす距離 [m] */
export const CROWD_ARRIVE_RADIUS = 0.8;
/** 交差点ごとに通常の歩行者の上限から取っておく人数（待つ人と、前の青で渡っている人の 2 組分） */
export const CROWD_RESERVE_PER_JUNCTION = 2 * CROWD_MAX_PER_JUNCTION;
/** 人だまりの位置を使用中とみなす距離 [m] */
const SLOT_OCCUPIED_RADIUS = 0.7;

/** 人だまりを作る交差点 */
export interface CrowdJunction {
  tl: TrafficLightZone;
  corners: ScrambleCorner[];
  /** 角ごとの人だまりの位置 */
  slots: CrowdSlot[][];
}

/** 群衆の歩行者に付ける状態（NpcPedestrianActor の任意フィールド） */
type CrowdPed = NpcPedestrian;

/** 歩行者を出すためのマネージャ（NpcVehicleManager の一部） */
export interface CrowdSpawner {
  spawnPedestrian(role: 'civilian', x: number, y: number): NpcPedestrian;
  readonly pedestrians: NpcPedestrian[];
}

/**
 * 群衆の歩行者の目印を外す（通常の歩行者に戻す）
 * @param ped 歩行者
 */
export function clearCrowdState(ped: CrowdPed): void {
  ped.crowdSignalId = null;
  ped.crowdCrossing = null;
  ped.crowdTargetX = undefined;
  ped.crowdTargetY = undefined;
}

/**
 * スクランブル交差点の群衆の波
 */
export class ScrambleCrowdSystem {
  private junctions: CrowdJunction[] | null = null;
  private readonly signals = new Map<string, TrafficLightZone>();
  private timer = 0;
  private round = 0;

  /**
   * @param world ワールド
   * @param spawner 歩行者を出すマネージャ
   */
  constructor(
    private readonly world: ScrambleCrowdWorld,
    private readonly spawner: CrowdSpawner,
  ) {}

  /**
   * 人だまりを作る交差点（最初の利用時に求める）
   * @returns 交差点
   */
  getJunctions(): CrowdJunction[] {
    if (this.junctions) return this.junctions;
    this.junctions = [];
    const net = this.world.laneNetwork;
    const surfaces = this.world.roadSurfaces;
    if (!net || !surfaces) return this.junctions;
    for (const tl of this.world.map.trafficLightZones) {
      if (!tl.isScramble) continue;
      const j = buildJunction(tl, net, surfaces);
      if (!j) continue;
      this.junctions.push(j);
      this.signals.set(tl.id, tl);
    }
    return this.junctions;
  }

  /**
   * 通常の歩行者の補充で空けておく人数（歩行者全体の上限の内側で、近くの交差点の人だまりの分を取っておく）
   * 渡るのに信号 1 周期より長くかかるので、待つ人と渡っている人の 2 組分を取っておく
   * @returns 空けておく人数（無効・近くに交差点が無ければ 0）
   */
  ambientReserve(): number {
    if (!this.world.crowdWaveEnabled) return 0;
    let active = 0;
    for (const j of this.getJunctions()) if (this.isNearPlayer(j.tl.x, j.tl.y)) active++;
    let members = 0;
    for (const p of this.spawner.pedestrians) if (p.alive && p.crowdSignalId) members++;
    return Math.max(0, active * CROWD_RESERVE_PER_JUNCTION - members);
  }

  /**
   * 1 フレーム進める（一定間隔で人だまりを補充する）
   * @param dt 経過時間 [s]
   */
  update(dt: number): void {
    if (!this.world.crowdWaveEnabled) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = CROWD_UPDATE_INTERVAL;
    this.round++;
    for (const j of this.getJunctions()) this.refill(j);
  }

  /**
   * 1 つの交差点の人だまりを補充する（歩行者用の青の間・プレイヤーが遠い間はしない）
   * @param j 交差点
   */
  private refill(j: CrowdJunction): void {
    if (!this.isNearPlayer(j.tl.x, j.tl.y)) return;
    if (pedestrianLampAt(j.tl, this.world.elapsedSec, 0) !== 'stop') return;
    let quota = this.quotaFor(j.tl.id);
    const n = j.corners.length;
    // 1 回の補充では 1 つの角に 1 人ずつ（まとめて湧かせない）。始める角は回ごとにずらす
    for (const k of j.corners.keys()) {
      if (quota <= 0) break;
      const ci = (k + this.round) % n;
      const slot = j.slots[ci].find((sl) => !this.isSlotTaken(sl, j.tl.id));
      if (slot && this.trySpawnForSlot(j, ci, slot)) quota--;
    }
  }

  /**
   * 交差点に新しく待たせる人数（今待っている・向かっている人数と、生きている歩行者の数から）
   * @param signalId 信号
   * @returns 人数
   */
  private quotaFor(signalId: string): number {
    let waiting = 0;
    let alive = 0;
    for (const p of this.spawner.pedestrians) {
      if (!p.alive) continue;
      alive++;
      if (p.crowdSignalId === signalId && p.crowdCrossing === null) waiting++;
    }
    return crowdSpawnQuota(waiting, alive, MAX_AMBIENT_PEDS);
  }

  /**
   * 人だまりの位置が使われているか（その位置で待っている・向かっている歩行者がいる）
   * @param slot 位置
   * @param signalId 信号
   * @returns 使われていれば true
   */
  private isSlotTaken(slot: CrowdSlot, signalId: string): boolean {
    const r2 = SLOT_OCCUPIED_RADIUS * SLOT_OCCUPIED_RADIUS;
    for (const p of this.spawner.pedestrians) {
      if (!p.alive || p.crowdSignalId !== signalId) continue;
      const tx = p.crowdTargetX ?? p.x;
      const ty = p.crowdTargetY ?? p.y;
      if ((tx - slot.x) ** 2 + (ty - slot.y) ** 2 < r2) return true;
    }
    return false;
  }

  /**
   * 人だまりの位置のために歩行者を 1 人出す（角が見えなければその場で待たせ、見えていれば離れた歩道から歩かせる）
   * @param j 交差点
   * @param ci 角の番号
   * @param slot 位置
   * @returns 出せたら true
   */
  private trySpawnForSlot(j: CrowdJunction, ci: number, slot: CrowdSlot): boolean {
    if (!this.isWithinKeepRange(slot.x, slot.y)) return false;
    if (this.world.isOutsideAllPlayersVisibility(slot.x, slot.y)) {
      const ped = this.spawner.spawnPedestrian('civilian', slot.x, slot.y);
      startWaiting(ped, j.tl.id, slot);
      return true;
    }
    const from = this.findApproachPoint(j.corners[ci]);
    if (!from) return false;
    const ped = this.spawner.spawnPedestrian('civilian', from.x, from.y);
    ped.crowdSignalId = j.tl.id;
    ped.crowdCrossing = null;
    ped.crowdTargetX = slot.x;
    ped.crowdTargetY = slot.y;
    ped.crowdHeading = slot.heading;
    ped.crowdDelay = slot.delay;
    ped.angle = Math.atan2(slot.y - from.y, slot.x - from.x);
    return true;
  }

  /**
   * 角から通りに沿って離れた、どのプレイヤーにも見えない歩道の点
   * @param corner 角
   * @returns 点（無ければ null）
   */
  private findApproachPoint(corner: ScrambleCorner): { x: number; y: number } | null {
    const surfaces = this.world.roadSurfaces;
    if (!surfaces) return null;
    const flip = this.round % 2 === 0 ? 1 : -1;
    for (const side of [-1, 1]) {
      const p = this.approachAlong(corner, corner.angle + ((side * Math.PI) / 4) * flip, surfaces);
      if (p) return p;
    }
    return null;
  }

  /**
   * 角から 1 つの向きへ進み、歩道で・すぐ消えず・見えない最初の点
   * @param corner 角
   * @param angle 向き [rad]
   * @param surfaces 車道・歩道の範囲
   * @returns 点（無ければ null）
   */
  private approachAlong(
    corner: ScrambleCorner,
    angle: number,
    surfaces: RoadSurfaceQuery,
  ): { x: number; y: number } | null {
    for (let d = CROWD_APPROACH_MIN; d <= CROWD_APPROACH_MAX; d += 2) {
      const x = corner.x + Math.cos(angle) * d;
      const y = corner.y + Math.sin(angle) * d;
      if (!surfaces.isSidewalk(x, y) || !this.isWithinKeepRange(x, y)) continue;
      if (this.world.isOutsideAllPlayersVisibility(x, y)) return { x, y };
    }
    return null;
  }

  /**
   * 歩行者を出してもすぐ消えない位置か（最寄りのプレイヤーから CROWD_KEEP_RADIUS 未満）
   * @param x X
   * @param y Y
   * @returns 出してよければ true
   */
  private isWithinKeepRange(x: number, y: number): boolean {
    return distanceToPopulationAnchor(this.world, x, y) < CROWD_KEEP_RADIUS;
  }

  /**
   * いずれかの生きているプレイヤーが近くにいるか
   * @param x X
   * @param y Y
   * @returns いれば true
   */
  private isNearPlayer(x: number, y: number): boolean {
    return distanceToPopulationAnchor(this.world, x, y) <= CROWD_ACTIVE_RADIUS;
  }

  /**
   * 待っている群衆の歩行者を進める（歩行者用の青になったら遅れの後に歩き出す）
   * @param ped 歩行者（state = wait_crosswalk）
   * @param dt 経過時間 [s]
   * @returns 群衆の歩行者として扱ったら true
   */
  updateWaiting(ped: CrowdPed, dt: number): boolean {
    if (!ped.crowdSignalId) return false;
    const tl = this.signals.get(ped.crowdSignalId);
    if (!tl) {
      clearCrowdState(ped);
      return false;
    }
    ped.vx = 0;
    ped.vy = 0;
    // 歩行者用の青（点滅していない間）だけ渡り始める。青の途中に着いた人もそのまま渡り、点滅・赤なら次の青を待つ
    if (pedestrianLampAt(tl, this.world.elapsedSec, 0) !== 'walk') return true;
    ped.crowdDelay = (ped.crowdDelay ?? 0) - dt;
    if (ped.crowdDelay > 0) return true;
    ped.state = 'walk';
    ped.crowdCrossing = 'pending';
    ped.crowdTimer = 0;
    // 人だまりの位置を空けて、次の待ち人を入れられるようにする
    ped.crowdTargetX = undefined;
    ped.crowdTargetY = undefined;
    ped.angle = ped.crossingAngle ?? ped.angle;
    return true;
  }

  /**
   * 歩いている群衆の歩行者の向きを決める
   * 横断中は渡る向きにまっすぐ進み（道路の判断を飛ばす）、渡り終えたら通常の歩行者に戻す。
   * 角へ向かう途中は角の人だまりの位置へ向け、着いたら待たせる。
   * @param ped 歩行者（state = walk）
   * @param surfaces 車道・歩道の範囲
   * @param dt 経過時間 [s]
   * @returns 道路の判断（横断歩道・信号）を飛ばすなら true
   */
  steerWalker(ped: CrowdPed, surfaces: RoadSurfaceQuery | null, dt: number): boolean {
    if (!ped.crowdSignalId) return false;
    if (ped.crowdCrossing) {
      ped.crowdTimer = (ped.crowdTimer ?? 0) + dt;
      const onRoad = surfaces?.isRoad(ped.x, ped.y) ?? false;
      ped.crowdCrossing = stepCrowdCrossing(ped.crowdCrossing, onRoad, false, ped.crowdTimer);
      if (ped.crowdCrossing === 'done') {
        clearCrowdState(ped);
        ped.crowdRetired = true;
        ped.crossingAngle = null;
        return false;
      }
      ped.angle = ped.crossingAngle ?? ped.angle;
      return true;
    }
    return this.steerJoiner(ped);
  }

  /**
   * 角へ向かう歩行者の向きを決め、着いたら待たせる
   * @param ped 歩行者
   * @returns 待ち始めたら true
   */
  private steerJoiner(ped: CrowdPed): boolean {
    if (ped.crowdTargetX === undefined || ped.crowdTargetY === undefined) return false;
    const dx = ped.crowdTargetX - ped.x;
    const dy = ped.crowdTargetY - ped.y;
    if (Math.hypot(dx, dy) <= CROWD_ARRIVE_RADIUS) {
      startWaiting(ped, ped.crowdSignalId ?? '', {
        x: ped.x,
        y: ped.y,
        heading: ped.crowdHeading ?? ped.angle,
        delay: ped.crowdDelay ?? 0,
      });
      return true;
    }
    ped.angle = Math.atan2(dy, dx);
    return false;
  }
}

/**
 * 人だまりで待たせる
 * @param ped 歩行者
 * @param signalId 信号
 * @param slot 位置・渡る向き・遅れ
 */
function startWaiting(ped: CrowdPed, signalId: string, slot: CrowdSlot): void {
  ped.state = 'wait_crosswalk';
  ped.crowdSignalId = signalId;
  ped.crowdCrossing = null;
  ped.crowdTargetX = slot.x;
  ped.crowdTargetY = slot.y;
  ped.crowdDelay = slot.delay;
  ped.crossingAngle = slot.heading;
  ped.angle = slot.heading;
  ped.vx = 0;
  ped.vy = 0;
}

/**
 * スクランブル交差点の角と人だまりの位置を求める
 * @param tl 信号
 * @param net 車線ネットワーク（斜めの横断歩道）
 * @param surfaces 車道・歩道の範囲
 * @returns 交差点（角が 2 つ未満なら null）
 */
function buildJunction(tl: TrafficLightZone, net: LaneNetwork, surfaces: RoadSurfaceQuery): CrowdJunction | null {
  const corners = findScrambleCorners(tl.x, tl.y, scrambleDiagonals(net.crosswalks, tl.x, tl.y), surfaces);
  if (corners.length < 2) return null;
  return { tl, corners, slots: corners.map((_, i) => crowdSlotsAt(corners, i, CROWD_MAX_PER_CORNER, surfaces)) };
}
