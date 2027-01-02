import type { LaneNetwork } from '../../../../domain/road/laneNetwork';
import type { RoadSurfaceQuery } from '../../../../domain/road/walkSurface';
import { TileType } from '../../../../map/MapData';
import { VEHICLES } from '../../constants';
import { isOtherLevel } from '../../systems/vehicle/VehicleLevels';
import type { VehicleActor } from '../../VehicleActor';
import { removePedestrian, seatNpcDriver } from '../../VehicleOccupants';
import type { INpcVehicleManager, IWorldState, NpcPedestrian } from '../../WorldTypes';
import { hasLineOfSightInMap } from '../police/PoliceDispatchSystem';
import { angleDiff, findTrafficLightAt, getTrafficLightState } from '../RoadNavigation';
import { PedestrianRoadEscape, type PedestrianRoadEscapeWorld } from './PedestrianRoadEscape';
import { canStartCrossing, decidePedestrianRoadWalk, turnAlongSidewalk } from './PedestrianRoadRules';
import type { PedestrianSpatialDodge } from './PedestrianSpatialDodge';

/** {@link PedestrianWalkAndCarTheft} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type PedestrianWalkAndCarTheftWorld = Pick<
  IWorldState,
  | 'elapsedSec'
  | 'forceExitVehicle'
  | 'isPointBlocked'
  | 'laneNetwork'
  | 'map'
  | 'moveActorOnFoot'
  | 'random'
  | 'roadSurfaces'
  | 'vehicles'
> &
  PedestrianRoadEscapeWorld;

const TURN_CANDIDATES = [Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, Math.PI] as const;
/** 横断歩道待機の最大許容時間（秒）。超過時は walk へ復帰する */
const WAIT_CROSSWALK_TIMEOUT_SEC = 30.0;

/**
 * 出動中または隊員を展開中の緊急車両か（自動車泥棒の対象から外す）
 * @param v - 車両
 * @returns 出動中・展開中なら true
 */
function isOnEmergencyDuty(v: VehicleActor): boolean {
  return v.aiDriver?.state === 'responding_emergency' || v.aiDriver?.crewDeployed === true;
}

/** ノード ID → 隣のノード ID（つながった順） */
type NodeNeighbors = ReadonlyMap<string, ReadonlySet<string>>;

/** 車線網ごとの、ノードのつながり（車線網は作った後に変わらないので、1 度だけ作る） */
const neighborsCache = new WeakMap<LaneNetwork, NodeNeighbors>();

/**
 * 車線の両端から、向きを問わないノードのつながりを作る（車線網ごとに 1 度だけ作る）
 * @param net - 車線網
 * @returns ノード ID から隣のノード ID への対応
 */
function laneNodeNeighborsOf(net: LaneNetwork): NodeNeighbors {
  const known = neighborsCache.get(net);
  if (known) return known;
  const neighbors = new Map<string, Set<string>>();
  for (const { fromNodeId, toNodeId } of net.paths.values()) {
    if (!fromNodeId || !toNodeId) continue;
    for (const [from, to] of [
      [fromNodeId, toNodeId],
      [toNodeId, fromNodeId],
    ]) {
      const joined = neighbors.get(from);
      if (joined) joined.add(to);
      else neighbors.set(from, new Set([to]));
    }
  }
  neighborsCache.set(net, neighbors);
  return neighbors;
}

/**
 * 歩行者NPCの通常歩行・歩道折り返し・横断歩道判定・車両盗難AIを担当するクラス
 */
export class PedestrianWalkAndCarTheft {
  private readonly waitCrosswalkTimers = new WeakMap<NpcPedestrian, number>();
  private readonly roadEscape: PedestrianRoadEscape;
  /**
   * 歩行・車両盗難AIを初期化する
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   * @param pedestrians - 歩行者配列
   * @param dodge - 空間グリッド・回避移動制御
   * @param ejectDriverForCarjack - カージャック時のドライバー強制降車コールバック
   */
  constructor(
    private readonly world: PedestrianWalkAndCarTheftWorld,
    private readonly manager: INpcVehicleManager,
    private readonly pedestrians: NpcPedestrian[],
    private readonly dodge: PedestrianSpatialDodge,
    private readonly ejectDriverForCarjack: (
      v: VehicleActor,
      thiefId: string,
      retaliateTargetId: string | null,
    ) => NpcPedestrian | null,
  ) {
    this.roadEscape = new PedestrianRoadEscape(world);
  }

  /**
   * 歩行者通行可能タイルの判定
   * 概要: 指定タイルがマップ外周を除いた歩道または公園タイルであるか判定する
   * 理由: 歩行者が車道や建物内を誤って歩かないよう経路候補を制限するため
   * @param tx - タイルX座標
   * @param ty - タイルY座標
   * @returns 歩行可能タイルであれば true
   */
  isWalkablePedTile(tx: number, ty: number): boolean {
    const map = this.world.map;
    if (tx < 1 || ty < 1 || tx >= map.width - 1 || ty >= map.height - 1) return false;
    const t = map.tiles[ty * map.width + tx];
    return t === TileType.SIDEWALK || t === TileType.PARK;
  }

  /**
   * 歩道上の初期歩行方向角の決定
   * 概要: 隣接する歩行可能タイルの方向からシード値に基づいて初期進行方向角を選択する
   * 理由: スポーン直後の歩行者が壁へ向かって詰まるのを防ぎ歩道に沿って歩かせるため
   * @param tx - 基準タイルX座標
   * @param ty - 基準タイルY座標
   * @param seed - 方向決定用シード値
   * @returns 選択された歩行方向角（ラジアン）
   */
  pickSidewalkWalkAngle(tx: number, ty: number, seed: number): number {
    const dirs: Array<{ dx: number; dy: number; angle: number }> = [
      { dx: 1, dy: 0, angle: 0 },
      { dx: 0, dy: 1, angle: Math.PI / 2 },
      { dx: -1, dy: 0, angle: Math.PI },
      { dx: 0, dy: -1, angle: -Math.PI / 2 },
    ];
    const open = dirs.filter((d) => this.isWalkablePedTile(tx + d.dx, ty + d.dy));
    if (open.length > 0) {
      return open[Math.abs(Math.floor(seed)) % open.length].angle;
    }
    return (seed * 0.7) % (Math.PI * 2);
  }

  /**
   * 消火活動中の消防士NPCのタイマーを更新する
   * 概要: 消防士ロールの場合のみタイマーを減算し、完了したら車両帰還へ遷移する
   * 理由: switch内の条件分岐を抽出し dispatchPedestrianState の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   */
  updateFirefightingPedestrian(ped: NpcPedestrian, dt: number): void {
    if (ped.role !== 'firefighter') return;
    ped.timer = Math.max(0, ped.timer - dt);
    if (ped.timer <= 0) ped.state = 'returning_to_vehicle';
  }

  /**
   * 横断歩道待機中の歩行NPCを更新する
   * 概要: 信号が赤になるか信号から離れたら歩行状態へ戻す
   * 理由: 横断待ち処理を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   */
  updateWaitCrosswalkPedestrian(ped: NpcPedestrian, dt: number): void {
    // スクランブル交差点の群衆は歩行者用の青で一斉に渡る（visual_update_daytime_tokyo.md §9.3）
    if (this.manager.scrambleCrowd.updateWaiting(ped, dt)) {
      this.waitCrosswalkTimers.delete(ped);
      return;
    }
    ped.vx = 0;
    ped.vy = 0;
    this.roadEscape.reset(ped);
    const waited = (this.waitCrosswalkTimers.get(ped) ?? 0) + dt;
    this.waitCrosswalkTimers.set(ped, waited);
    if (waited >= WAIT_CROSSWALK_TIMEOUT_SEC) {
      this.waitCrosswalkTimers.delete(ped);
      ped.crossingAngle = null;
      ped.state = 'walk';
      return;
    }
    const net = this.world.laneNetwork;
    if (net && ped.crossingAngle !== undefined && ped.crossingAngle !== null) {
      // v3 マップ: 待っている横断歩道の歩行者用の青（横切る車道の車両側が赤）になったら渡る（§7.6）
      if (canStartCrossing(ped, net, this.world.map, this.world.elapsedSec)) {
        this.waitCrosswalkTimers.delete(ped);
        ped.state = 'walk';
      }
      return;
    }
    const tl = findTrafficLightAt(this.world.map, ped.x, ped.y);
    if (!tl || getTrafficLightState(tl, this.world.elapsedSec, ped.angle) === 'red') {
      this.waitCrosswalkTimers.delete(ped);
      ped.state = 'walk';
    }
  }

  /**
   * 自動車泥棒NPCの車両強奪行動を更新する
   * 概要: 対象車両へ接近し、搭乗可能になったら元ドライバーを降ろして車両を奪う
   * 理由: 車両強奪処理を分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   */
  updateStealCarPedestrian(ped: NpcPedestrian, dt: number): void {
    if (ped.role !== 'car_thief') return;
    const targetCar = ped.targetId ? this.world.vehicles.get(ped.targetId) : null;
    if (!targetCar || targetCar.exploded || VEHICLES[targetCar.category].isLawEnforcement) return;
    if (!this.dodge.approachVehicleToEnter(ped, targetCar, dt)) return;

    this.takeOverVehicleAsThief(ped, targetCar);
    if (targetCar.hansyaId) {
      this.alertNearbyHansyaOnCarTheft(targetCar, ped.id);
    }
  }

  /**
   * 自動車泥棒NPCが対象車両のドライバーを降ろして運転席を奪う
   * 概要: 既存ドライバーを降車させ、泥棒用の暴走AI設定を車両へ付与して徒歩NPCを終了する
   * 理由: 乗っ取り処理を分離し updateStealCarPedestrian の複雑度を下げるため
   * @param ped - 自動車泥棒NPC
   * @param targetCar - 強奪対象車両
   */
  /**
   * 道路グラフから最寄りノードを起点にランダムなゴールノードまでの座標列を構築する
   * @param startX 乗車位置 X
   * @param startY 乗車位置 Y
   * @returns 経路座標列（グラフ未構築時は undefined）
   */
  private buildRandomGraphRouteFrom(startX: number, startY: number): Array<{ x: number; y: number }> | undefined {
    const net = this.world.laneNetwork;
    if (!net) return undefined;
    let startId: string | null = null;
    let bestDist = Infinity;
    for (const [id, node] of net.nodes) {
      const d = Math.hypot(node.x - startX, node.y - startY);
      if (d < bestDist) {
        bestDist = d;
        startId = id;
      }
    }
    if (!startId) return undefined;
    return this.bfsRandomGoalRoute(startId, laneNodeNeighborsOf(net));
  }

  /**
   * BFS で起点ノードから到達可能なランダムゴールまでの座標列を返す
   * @param startId 起点ノードID
   * @param neighbors ノードのつながり
   * @returns 座標列
   */
  private bfsRandomGoalRoute(startId: string, neighbors: NodeNeighbors): Array<{ x: number; y: number }> | undefined {
    const net = this.world.laneNetwork;
    if (!net) return undefined;
    const parent = new Map<string, string | null>([[startId, null]]);
    const queue = [startId];
    // 1 度入れたノードは入れ直さないので、広げながら最後まで回せば到達できるノードがすべて並ぶ
    for (const cur of queue) {
      for (const nxt of neighbors.get(cur) ?? []) {
        if (!parent.has(nxt)) {
          parent.set(nxt, cur);
          queue.push(nxt);
        }
      }
    }
    // 先頭は起点なので、その後ろから選ぶ
    const goalCount = queue.length - 1;
    if (goalCount === 0) return undefined;
    const goalId = queue[1 + Math.floor(this.world.random.next() * goalCount)];
    return this.reconstructNodeRoute(net.nodes, parent, goalId);
  }

  /**
   * 親マップから目標ノードまでの座標列を復元する
   * @param nodes レーンノードマップ
   * @param parent BFS 親マップ
   * @param goalId ゴールノードID
   * @returns 座標列（2点未満なら undefined）
   */
  private reconstructNodeRoute(
    nodes: Map<string, { x: number; y: number }>,
    parent: Map<string, string | null>,
    goalId: string,
  ): Array<{ x: number; y: number }> | undefined {
    const route: Array<{ x: number; y: number }> = [];
    let cur: string | null | undefined = goalId;
    // 経路の点数は BFS 木のノード数を超えないため、その数で打ち切る（親の巡回による無限ループ防止）
    while (cur && route.length < parent.size) {
      const node = nodes.get(cur);
      if (node) route.push({ x: node.x, y: node.y });
      cur = parent.get(cur);
    }
    route.reverse();
    return route.length >= 2 ? route : undefined;
  }

  /**
   * 自動車泥棒NPCが対象車両を奪って暴走運転を開始する
   * @param ped 自動車泥棒NPC
   * @param targetCar 対象車両
   */
  private takeOverVehicleAsThief(ped: NpcPedestrian, targetCar: VehicleActor): void {
    if (targetCar.isNpc && targetCar.driverId) {
      this.ejectDriverForCarjack(targetCar, ped.id, null);
    } else if (targetCar.driverId) {
      this.world.forceExitVehicle(targetCar.driverId, 2.0);
    }
    targetCar.doorTimer = Math.max(targetCar.doorTimer, 0.6);
    const thiefRoutePoints = this.buildRandomGraphRouteFrom(targetCar.x, targetCar.y);
    removePedestrian(this.pedestrians, ped);
    seatNpcDriver(targetCar, ped);
    targetCar.driverId = ped.id;
    targetCar.isNpc = true;
    targetCar.aiDriver = {
      role: 'car_thief',
      state: 'panic_drive',
      aggression: true,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: true,
      stateTimer: 45.0,
      boardingDoorTimer: 0.6,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: 'none',
      threatReaction: 'none',
      crewDeployed: false,
      missionOrder: null,
      thiefRoutePoints,
      thiefRouteIndex: 0,
    };
  }

  /**
   * 勢力車強奪時に周囲の同勢力メンバーを交戦状態にする
   * 概要: 半径25m以内の生存同勢力メンバーを強奪犯に対する戦闘状態へ遷移させる
   * 理由: 反社勢反応ループを分離しネスト深度を下げるため
   * @param targetCar - 強奪された車両
   * @param thiefId - 強奪したNPC ID
   */
  private alertNearbyHansyaOnCarTheft(targetCar: VehicleActor, thiefId: string): void {
    for (const other of this.pedestrians) {
      if (
        other.alive &&
        other.role === 'hansya_member' &&
        other.hansyaId === targetCar.hansyaId &&
        Math.hypot(other.x - targetCar.x, other.y - targetCar.y) < 25
      ) {
        other.state = 'combat';
        other.targetId = thiefId;
      }
    }
  }

  /**
   * 通常歩行状態(walk)の歩行者NPC更新
   * 概要: ロール別の割り込み遷移・横断歩道/方向転換判定・障害物回避移動を順次実行する
   * 理由: 歩行状態のロジックを状態別ハンドラとして分離し見通しを良くするため
   * @param ped - 歩行者NPC
   * @param dt - 経過時間（秒）
   * @param alivePlayers - 生存プレイヤーの簡易情報配列
   */
  updateWalkingPedestrian(
    ped: NpcPedestrian,
    dt: number,
    alivePlayers: Array<{
      id: string;
      x: number;
      y: number;
      wantedLevel: number;
      invisTimer: number;
      vehicleId: string | null;
    }>,
  ): void {
    if (this.tryTransitionWalkingRole(ped, dt, alivePlayers)) {
      return;
    }

    // 群衆の横断中は横断歩道・信号の判断を飛ばしてまっすぐ渡る（§9.3）
    const crowdCrossing = this.manager.scrambleCrowd.steerWalker(ped, this.world.roadSurfaces, dt);
    if (!crowdCrossing && !this.roadEscape.isEscapeLocked(ped) && this.resolveWalkingCrosswalkOrTurn(ped)) {
      return;
    }

    const prevAngle = ped.angle;
    const moveAngle = this.dodge.steerPedAroundObstaclesWithAngle(ped, prevAngle, 3.0, null, null);
    const step = this.roadEscape.resolveWalkSpeed(ped) * dt;
    const dx = Math.cos(moveAngle) * step;
    const dy = Math.sin(moveAngle) * step;
    const prevX = ped.x;
    const prevY = ped.y;
    this.world.moveActorOnFoot(ped, dx, dy, false);
    if (ped.x !== prevX || ped.y !== prevY) {
      ped.vx = (ped.x - prevX) / dt;
      ped.vy = (ped.y - prevY) / dt;
    } else {
      ped.vx = 0;
      ped.vy = 0;
      ped.angle += Math.PI / 2;
    }
    this.roadEscape.updateAfterMove(ped, dt);
  }

  /**
   * 歩行中NPCのロール別状態遷移・群衆追従を処理する
   * 概要: 自動車泥棒・警官・反社勢・強盗の目標捕捉による状態遷移と横並び歩きの並走整列を行う
   * 理由: ロール別の周囲反応分岐を分離し updateWalkingPedestrian の複雑度を下げるため
   * @param ped - 歩行NPC
   * @param dt - 経過時間（秒）
   * @param alivePlayers - 生存プレイヤー一覧
   * @returns 状態遷移して歩行を中断する場合は true
   */
  private tryTransitionWalkingRole(
    ped: NpcPedestrian,
    dt: number,
    alivePlayers: Array<{
      id: string;
      x: number;
      y: number;
      wantedLevel: number;
      invisTimer: number;
      vehicleId: string | null;
    }>,
  ): boolean {
    if (ped.role === 'car_thief') return this.tryFindCarToSteal(ped);
    if (ped.role === 'cop') return this.tryAlertWalkingCop(ped, alivePlayers);
    if (ped.role === 'hansya_member' && ped.hansyaId)
      return this.tryAlertWalkingHansya(ped, ped.hansyaId, alivePlayers);
    if (ped.role === 'mugger') return this.tryAlertWalkingMugger(ped, alivePlayers);
    if (ped.role === 'side_by_side_walker') this.alignSideBySideWalker(ped, dt);
    return false;
  }

  /**
   * 歩行中の自動車泥棒が奪える近隣車両を探索する
   * 概要: 半径16m以内の非警察・低速車両を見つけた場合 steal_car 状態へ遷移する
   * 理由: 車両探索ループを分離し複雑度を下げるため
   * @param ped - 自動車泥棒NPC
   * @returns 目標車両を見つけた場合は true
   */
  private tryFindCarToSteal(ped: NpcPedestrian): boolean {
    let bestVeh: VehicleActor | null = null;
    let bestDist = 16;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category === 'train' || VEHICLES[v.category].isLawEnforcement) continue;
      if (Math.hypot(v.vx, v.vy) > 18 || isOnEmergencyDuty(v)) continue;
      const d = Math.hypot(v.x - ped.x, v.y - ped.y);
      if (d < bestDist && !isOtherLevel(ped.z, v.z)) {
        bestDist = d;
        bestVeh = v;
      }
    }
    if (!bestVeh) return false;
    ped.state = 'steal_car';
    ped.targetId = bestVeh.id;
    return true;
  }

  /**
   * 巡回中の警官NPCが手配プレイヤーを視認したか判定する
   * 概要: 20m以内で視線が通る手配中プレイヤーがいれば arrest 状態へ遷移する
   * 理由: 警官索敵ロジックを分離し複雑度を下げるため
   * @param ped - 警官NPC
   * @param alivePlayers - 生存プレイヤー一覧
   * @returns 追跡開始した場合は true
   */
  private tryAlertWalkingCop(
    ped: NpcPedestrian,
    alivePlayers: Array<{ id: string; x: number; y: number; wantedLevel: number; invisTimer: number }>,
  ): boolean {
    const target = alivePlayers.find(
      (p) =>
        p.wantedLevel > 0 &&
        p.invisTimer <= 0 &&
        Math.hypot(p.x - ped.x, p.y - ped.y) < 20 &&
        hasLineOfSightInMap(this.world.map, ped.x, ped.y, p.x, p.y),
    );
    if (!target) return false;
    ped.state = 'arrest';
    ped.targetId = target.id;
    return true;
  }

  /**
   * 歩行中の反社勢NPCが敵対プレイヤーを視認したか判定する
   * 概要: 18m以内で友好度が負のプレイヤーを視認した場合 combat 状態へ遷移する
   * 理由: 反社勢索敵ロジックを分離し複雑度を下げるため
   * @param ped - 反社勢NPC
   * @param hansyaId - 反社勢NPCの所属勢力ID（呼び出し側で存在を確認済み）
   * @param alivePlayers - 生存プレイヤー一覧
   * @returns 交戦開始した場合は true
   */
  private tryAlertWalkingHansya(
    ped: NpcPedestrian,
    hansyaId: string,
    alivePlayers: Array<{ id: string; x: number; y: number; invisTimer: number }>,
  ): boolean {
    const hostilePlayer = alivePlayers.find(
      (p) =>
        p.invisTimer <= 0 &&
        this.manager.getRespect(p.id, hansyaId) < 0 &&
        Math.hypot(p.x - ped.x, p.y - ped.y) < 18 &&
        hasLineOfSightInMap(this.world.map, ped.x, ped.y, p.x, p.y),
    );
    if (!hostilePlayer) return false;
    ped.state = 'combat';
    ped.targetId = hostilePlayer.id;
    return true;
  }

  /**
   * 歩行中の暴漢NPCが徒歩プレイヤーを視認したか判定する
   * 概要: 9m以内の非搭乗プレイヤーを視認した場合 retaliate 状態へ遷移する
   * 理由: 暴漢索敵ロジックを分離し複雑度を下げるため
   * @param ped - 暴漢NPC
   * @param alivePlayers - 生存プレイヤー一覧
   * @returns 襲撃開始した場合は true
   */
  private tryAlertWalkingMugger(
    ped: NpcPedestrian,
    alivePlayers: Array<{ id: string; x: number; y: number; invisTimer: number; vehicleId: string | null }>,
  ): boolean {
    const victim = alivePlayers.find(
      (p) =>
        !p.vehicleId &&
        p.invisTimer <= 0 &&
        Math.hypot(p.x - ped.x, p.y - ped.y) < 9 &&
        hasLineOfSightInMap(this.world.map, ped.x, ped.y, p.x, p.y),
    );
    if (!victim) return false;
    ped.state = 'retaliate';
    ped.targetId = victim.id;
    return true;
  }

  /**
   * 歩行中の横並び歩きNPCを近くの先行NPCと横に並べて並走させる
   * 概要: 8m以内のIDが小さい横並び歩きNPCに対して左右どちらかの横位置（約1.0m）へ寄せつつ進行方向を補間する
   * 理由: 横並び歩き集団の並走行動を分離し複雑度を下げるため
   * @param ped - 横並び歩きNPC
   * @param dt - 経過時間（秒）
   */
  private alignSideBySideWalker(ped: NpcPedestrian, dt: number): void {
    const leader = this.pedestrians.find(
      (other) =>
        other.id !== ped.id &&
        other.alive &&
        other.role === 'side_by_side_walker' &&
        other.state === 'walk' &&
        Math.hypot(other.x - ped.x, other.y - ped.y) < 8,
    );
    if (!leader || leader.id >= ped.id) return;
    const fwdX = Math.cos(leader.angle);
    const fwdY = Math.sin(leader.angle);
    const rightX = -fwdY;
    const rightY = fwdX;
    const lat = (ped.x - leader.x) * rightX + (ped.y - leader.y) * rightY;
    const side = lat >= 0 ? 1 : -1;
    const slotX = leader.x + rightX * side * 1.0 + fwdX * 0.4;
    const slotY = leader.y + rightY * side * 1.0 + fwdY * 0.4;
    const slotDist = Math.hypot(slotX - ped.x, slotY - ped.y);
    let targetAngle = leader.angle;
    if (slotDist > 0.35) {
      const slotAngle = Math.atan2(slotY - ped.y, slotX - ped.x);
      const blend = Math.min(0.65, slotDist * 0.35);
      targetAngle = leader.angle + angleDiff(slotAngle, leader.angle) * blend;
    }
    const diff = angleDiff(targetAngle, ped.angle);
    ped.angle += Math.max(-3.0 * dt, Math.min(3.0 * dt, diff * 3.5));
  }

  /**
   * タイルマップ上で歩道から車道へ出る際の信号待機または歩道沿い旋回を処理する
   * @param ped - 歩行NPC
   * @param nextX - 前方確認 X 座標
   * @param nextY - 前方確認 Y 座標
   * @returns 信号待ちで停止する場合は true
   */
  private handleTileRoadCrossing(ped: NpcPedestrian, nextX: number, nextY: number): boolean {
    const tl = findTrafficLightAt(this.world.map, nextX, nextY);
    if (tl) {
      if (getTrafficLightState(tl, this.world.elapsedSec, ped.angle) !== 'red') {
        ped.state = 'wait_crosswalk';
        ped.vx = 0;
        ped.vy = 0;
        return true;
      }
      return false;
    }
    this.tryTurnAlongSidewalk(ped);
    return false;
  }

  /**
   * 歩行NPCの前方障害物回避および横断歩道待機・歩道沿い旋回を解決する
   * 概要: 前方が建物等なら旋回し、歩道から車道へ出る際は信号待機または歩道方向へ曲がる
   * 理由: タイル判定と旋回ロジックを分離し updateWalkingPedestrian の複雑度を下げるため
   * @param ped - 歩行NPC
   * @returns 信号待ちで停止する場合は true
   */
  private resolveWalkingCrosswalkOrTurn(ped: NpcPedestrian): boolean {
    const map = this.world.map;
    const tileSize = map.tileSize;
    const curTx = Math.floor(ped.x / tileSize);
    const curTy = Math.floor(ped.y / tileSize);
    const curValid = curTy >= 0 && curTx >= 0 && curTx < map.width && curTy < map.height;
    const curTile = curValid ? map.tiles[curTy * map.width + curTx] : TileType.SIDEWALK;
    const onWalkableTile = curTile === TileType.SIDEWALK || curTile === TileType.PARK;

    const lookDist = 1.1;
    const nextX = ped.x + Math.cos(ped.angle) * lookDist;
    const nextY = ped.y + Math.sin(ped.angle) * lookDist;
    const nextTx = Math.floor(nextX / tileSize);
    const nextTy = Math.floor(nextY / tileSize);
    const nextValid = nextTx >= 1 && nextTy >= 1 && nextTx < map.width - 1 && nextTy < map.height - 1;
    const nextTile = nextValid ? map.tiles[nextTy * map.width + nextTx] : TileType.BUILDING;

    if (!nextValid || this.isBlockedPedTerrain(nextX, nextY, nextTile, ped.radius, ped.z)) {
      ped.angle = this.findUnblockedWalkAngle(ped, lookDist);
      return false;
    }
    const net = this.world.laneNetwork;
    const surfaces = this.world.roadSurfaces;
    if (net && surfaces) return this.resolveV3RoadWalk(ped, net, surfaces, nextX, nextY);
    if (!onWalkableTile || nextTile !== TileType.ROAD) return false;
    return this.handleTileRoadCrossing(ped, nextX, nextY);
  }

  /**
   * v3 マップの平常歩行の道路ルール（車道を避ける・横断歩道でだけ渡る・信号を待つ。npc_vehicle_ai.md §7.6）
   * @param ped - 歩行NPC
   * @param net - 車線ネットワーク（横断歩道）
   * @param surfaces - 車道・歩道の範囲
   * @param nextX - 事前計算済みの前方先読みX座標
   * @param nextY - 事前計算済みの前方先読みY座標
   * @returns 横断待ちで歩行を止める場合は true
   */
  private resolveV3RoadWalk(
    ped: NpcPedestrian,
    net: LaneNetwork,
    surfaces: RoadSurfaceQuery,
    nextX?: number,
    nextY?: number,
  ): boolean {
    const decision = decidePedestrianRoadWalk(ped, net, surfaces, this.world.map, this.world.elapsedSec, nextX, nextY);
    if (decision === 'wait') {
      ped.state = 'wait_crosswalk';
      ped.vx = 0;
      ped.vy = 0;
      return true;
    }
    if (decision === 'turn_along_sidewalk') {
      turnAlongSidewalk(ped, surfaces, (x, y) => this.world.isPointBlocked(x, y, ped.radius, ped.z));
    }
    return false;
  }

  /**
   * 指定座標とタイル種別が歩行NPCにとって進入不可か判定する
   * 概要: 衝突点または建物・水・線路タイルであれば true を返す
   * 理由: 進入不可判定を共通化し複数箇所の条件式を簡潔にするため
   * @param x - ワールドX座標
   * @param y - ワールドY座標
   * @param tile - タイル種別
   * @param radius - 当たり判定半径
   * @param z - 高さ座標
   * @returns 進入不可なら true
   */
  private isBlockedPedTerrain(x: number, y: number, tile: TileType, radius: number, z: number): boolean {
    if (tile === TileType.BUILDING || tile === TileType.WATER || tile === TileType.RAIL) return true;
    return this.world.isPointBlocked(x, y, radius, z);
  }

  /**
   * 前方が塞がれている歩行NPCの迂回可能角度を探索する
   * 概要: 候補オフセット角を順に試し最初に進入可能な角度を返す
   * 理由: 旋回探索ループを分離し複雑度を下げるため
   * @param ped - 歩行NPC
   * @param lookDist - 先読み距離
   * @returns 選択された角度
   */
  findUnblockedWalkAngle(ped: NpcPedestrian, lookDist: number): number {
    const map = this.world.map;
    const tileSize = map.tileSize;
    for (const offset of TURN_CANDIDATES) {
      const candAngle = ped.angle + offset;
      const cx = ped.x + Math.cos(candAngle) * lookDist;
      const cy = ped.y + Math.sin(candAngle) * lookDist;
      const ctx = Math.floor(cx / tileSize);
      const cty = Math.floor(cy / tileSize);
      if (ctx < 1 || cty < 1 || ctx >= map.width - 1 || cty >= map.height - 1) continue;
      const ct = map.tiles[cty * map.width + ctx];
      if (!this.isBlockedPedTerrain(cx, cy, ct, ped.radius, ped.z)) {
        return candAngle;
      }
    }
    return ped.angle + Math.PI;
  }

  /**
   * 信号機のない車道手前で歩道が続く左右方向へ旋回を試みる
   * 概要: ±90度方向に歩道・公園タイルがあればそちらへ向きを変える
   * 理由: 歩道沿い旋回ループを分離し複雑度を下げるため
   * @param ped - 歩行NPC
   */
  private tryTurnAlongSidewalk(ped: NpcPedestrian): void {
    const tileSize = this.world.map.tileSize;
    const sideTurn =
      ((this.manager.peekSeq() + Math.floor(this.world.elapsedSec * 10)) % 2 === 0 ? 1 : -1) * (Math.PI / 2);
    for (const offset of [sideTurn, -sideTurn]) {
      const candAngle = ped.angle + offset;
      const cx = ped.x + Math.cos(candAngle) * tileSize * 0.55;
      const cy = ped.y + Math.sin(candAngle) * tileSize * 0.55;
      const ctx = Math.floor(cx / tileSize);
      const cty = Math.floor(cy / tileSize);
      if (this.isWalkablePedTile(ctx, cty) && !this.world.isPointBlocked(cx, cy, ped.radius, ped.z)) {
        ped.angle = candAngle;
        break;
      }
    }
  }
}
