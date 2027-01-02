import { vectorLength } from '../../../../../domain/math/scalar';
import { type LanePath, lanePointAt } from '../../../../../domain/road/laneNetwork';
import { DESPAWN_DISTANCE, MAX_EXPRESSWAY_NPCS, SPAWN_MIN_DIST } from '../../../config/npcConfig';
import { VEHICLES } from '../../../constants';
import type { VehicleCategory } from '../../../GameTypes';
import type { VehicleActor } from '../../../VehicleActor';
import type { IWorldState } from '../../../WorldTypes';
import { isOutsidePlayableAndInvisible, type RoadNavigationWorld } from '../../RoadNavigation';
import { canUseExpressway, isDrivingExpressway } from '../lane/ExpresswayDriving';
import { hasClearVehicleSpawnSpace, type VehicleSpawnClearanceWorld } from './VehicleSpawnClearance';

/** {@link ExpresswaySpawner} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type ExpresswaySpawnerWorld = Pick<
  IWorldState,
  | 'expresswayLanes'
  | 'getGroundElevationAt'
  | 'isOutsideAllPlayersVisibility'
  | 'laneNetwork'
  | 'trafficRandom'
  | 'vehicles'
> &
  RoadNavigationWorld &
  VehicleSpawnClearanceWorld;

/**
 * 高速道路の一般車の補充（npc_vehicle_ai.md §7.7）
 * 一般道の台数とは別に数え、見えない所の高架の車線の上へ出す。
 */

/** 出現位置の候補の間隔・車線の端から空ける長さ [m] */
const POINT_STEP = 12;
const END_CLEARANCE = 6;
/** 候補にする車線の、地面からの最低の高さ [m]（取付道路の低い所には出さない） */
const MIN_LIFT = 6;
/** 高さの目安と実際の床版の差の見込み [m]（この幅のどちらで探しても同じ床版なら、段を取り違えない） */
const LIFT_SLACK: readonly [number, number] = [3, 5.5];
/** 1 台あたりの車線の長さ [m]（周りの高速道路が短いほど台数を減らす） */
const METERS_PER_CAR = 60;
/** 1 回の補充で試す位置の数 */
const ATTEMPTS = 6;
/** 消える距離のすぐ内側には出さない余裕 [m] */
const DESPAWN_MARGIN = 10;
/** 行き止まり（マップの端）で消す、経路の終わりからの距離 [m] */
const END_DESPAWN = 8;

/** 高架の車線の上の出現位置 */
export interface ExpresswaySpawnPoint {
  x: number;
  y: number;
  z: number;
  angle: number;
  laneId: string;
}

/** 位置 */
interface Point {
  x: number;
  y: number;
}

/**
 * 高架の一般車の補充と片付け
 */
export class ExpresswaySpawner {
  private points: ExpresswaySpawnPoint[] | null = null;
  private categories: VehicleCategory[] | null = null;
  /** 補充のたびに使い回す、基準の位置の周りの候補 */
  private readonly nearBuf: ExpresswaySpawnPoint[] = [];

  /**
   * @param world ワールド
   * @param spawn 高架の車線の上へ車を出す処理
   */
  constructor(
    private readonly world: ExpresswaySpawnerWorld,
    private readonly spawn: (category: VehicleCategory, at: ExpresswaySpawnPoint) => VehicleActor,
  ) {}

  /**
   * 基準の位置の周りの高速道路へ、足りない車を 1 台足す
   * @param anchor 基準の位置（プレイヤーなど）
   */
  replenish(anchor: Point): void {
    if (!this.world.expresswayLanes) return;
    const near = this.collectNear(anchor);
    const target = Math.min(MAX_EXPRESSWAY_NPCS, Math.floor((near.length * POINT_STEP) / METERS_PER_CAR));
    if (this.countCars() >= target) return;
    for (let i = 0; i < ATTEMPTS; i++) {
      const at = this.pick(near);
      const category = this.pick(this.carCategories());
      if (!this.canSpawnAt(category, at)) continue;
      this.spawn(category, at);
      return;
    }
  }

  /**
   * 近すぎず、すぐに消えない距離の候補を集める
   * @param anchor 基準の位置
   * @returns 候補（次の呼び出しで書き換わる）
   */
  private collectNear(anchor: Point): readonly ExpresswaySpawnPoint[] {
    const near = this.nearBuf;
    near.length = 0;
    for (const p of this.spawnPoints()) {
      const d = vectorLength(p.x - anchor.x, p.y - anchor.y);
      if (d >= SPAWN_MIN_DIST && d <= DESPAWN_DISTANCE - DESPAWN_MARGIN) near.push(p);
    }
    return near;
  }

  /**
   * マップの端まで走り切った車か
   * @param v 車両
   * @returns 走り切っていれば true
   */
  hasReachedEnd(v: VehicleActor): boolean {
    const id = v.aiDriver?.laneId;
    const path = id ? this.world.expresswayLanes?.deck.paths.get(id) : undefined;
    if (!path || path.next.length > 0) return false;
    const end = path.points[path.points.length - 1];
    return Math.hypot(end[0] - v.x, end[1] - v.y) < END_DESPAWN;
  }

  /**
   * 一覧から 1 つ選ぶ（交通専用のシード付き乱数）
   * @param list 一覧（空でないこと）
   * @returns 選んだ要素
   */
  private pick<T>(list: readonly T[]): T {
    return list[Math.min(list.length - 1, Math.floor(this.world.trafficRandom.next() * list.length))];
  }

  /**
   * 高速道路を走っている車を数える
   * @returns 台数
   */
  private countCars(): number {
    let count = 0;
    for (const v of this.world.vehicles.values()) {
      if (v.isNpc && !v.exploded && isDrivingExpressway(this.world, v)) count++;
    }
    return count;
  }

  /**
   * 車を出せる位置か（見えていない・走れる範囲の中・同じ段の車と重ならない）
   * @param category 車種
   * @param at 位置
   * @returns 出せるなら true
   */
  private canSpawnAt(category: VehicleCategory, at: ExpresswaySpawnPoint): boolean {
    return (
      this.world.isOutsideAllPlayersVisibility(at.x, at.y) &&
      !isOutsidePlayableAndInvisible(this.world, at.x, at.y) &&
      hasClearVehicleSpawnSpace(this.world, category, at.x, at.y, at.angle, at.z)
    );
  }

  /**
   * 高速道路を走る車種
   * @returns 車種
   */
  private carCategories(): VehicleCategory[] {
    this.categories ??= (Object.keys(VEHICLES) as VehicleCategory[]).filter(
      (c) => canUseExpressway(c) && c !== 'adtruck',
    );
    return this.categories;
  }

  /**
   * 出現位置の候補（初めて使うときに 1 度だけ作る）
   * @returns 候補
   */
  private spawnPoints(): ExpresswaySpawnPoint[] {
    this.points ??= [...(this.world.expresswayLanes?.deck.paths.values() ?? [])]
      .filter((p) => p.kind === 'lane' && p.lifts?.every((lift) => lift >= MIN_LIFT))
      .flatMap((p) => this.pointsOnLane(p));
    return this.points;
  }

  /**
   * 1 本の車線の上の候補（上下の床版を取り違えるおそれのある所は除く）
   * @param path 車線
   * @returns 候補
   */
  private pointsOnLane(path: LanePath): ExpresswaySpawnPoint[] {
    const out: ExpresswaySpawnPoint[] = [];
    for (let s = END_CLEARANCE; s <= path.length - END_CLEARANCE; s += POINT_STEP) {
      const { x, y, heading } = lanePointAt(path, s);
      const lift =
        path.lifts?.[
          Math.max(
            0,
            path.cum.findIndex((c) => c >= s),
          )
        ] ?? 0;
      const ground = this.world.getGroundElevationAt(x, y);
      const [z, upper] = LIFT_SLACK.map((slack) => this.world.getGroundElevationAt(x, y, ground + lift + slack));
      if (z === upper && z > ground) out.push({ x, y, z, angle: heading, laneId: path.id });
    }
    return out;
  }
}
