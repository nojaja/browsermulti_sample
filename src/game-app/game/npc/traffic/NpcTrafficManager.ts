import { CoherentXSorter } from '../../../../domain/math/coherentSort';
import type { MapZone } from '../../../../map/MapData';
import type { VehicleCategory } from '../../GameTypes';
import { isAboveStreet } from '../../systems/vehicle/VehicleLevels';
import type { VehicleActor } from '../../VehicleActor';
import { createOccupant, pedRoleOfDriver, placeOutside, seatNpcDriver, takePassengers } from '../../VehicleOccupants';
import type { INpcVehicleManager, IWorldState, NpcPedestrian } from '../../WorldTypes';
import type { NpcDriverAI, NpcDriverRole, ThreatReactionMode, ThreatSearchMode } from '../NpcTypes';
import { letPassengerOut } from '../OccupantExit';
import { createCivilianDriverAi } from './civilianDriverAi';
import { TrafficAvoidance, type TrafficAvoidanceWorld } from './driving/TrafficAvoidance';
import { TrafficDriving, type TrafficDrivingWorld } from './driving/TrafficDriving';
import {
  canCarThiefUseSidewalk as canCarThiefUseSidewalkHelper,
  CATEGORY_DEFAULT_DRIVER_ROLE,
  CIVILIAN_PANIC_DRIVER_ROLES,
  getEffectiveMaxSpeed as getEffectiveMaxSpeedHelper,
  POLICE_DRIVER_ROLES,
  POLICE_VEHICLE_CATEGORIES,
  steerTowards,
  type TrafficFrameCaches,
} from './driving/TrafficSteering';
import { expresswaySpeed, isOnExpressway } from './lane/ExpresswayDriving';
import { LaneDriver, type LaneDrivingWorld, snapToLane } from './lane/LaneDriving';
import type { ExpresswaySpawnPoint } from './spawning/ExpresswaySpawner';
import { TrafficSpawner, type TrafficSpawnerWorld } from './spawning/TrafficSpawner';

/** {@link NpcTrafficManager} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type NpcTrafficManagerWorld = Pick<
  IWorldState,
  | 'expresswayLanes'
  | 'getGroundElevationAt'
  | 'isPointBlocked'
  | 'laneNetwork'
  | 'players'
  | 'spawnVehicle'
  | 'vehicles'
> &
  LaneDrivingWorld &
  TrafficAvoidanceWorld &
  TrafficDrivingWorld &
  TrafficSpawnerWorld;

/** 車両を奪われたとき、同乗していた隊員が奪った相手を追う時間 [秒] */
const CARJACK_CREW_RETALIATE_SEC = 8.0;
/** 衝突で投げ出された直後、同じ車両にすぐ轢かれないようにする時間 [秒] */
const KNOCK_OFF_RAM_GRACE_SEC = 1.0;
/** 爆発した車両の外に焼死体として残す乗客の上限 */
const MAX_CHARRED_PASSENGERS = 8;

/**
 * 通常交通車両の動的スポーン/デスポーン、道路ナビゲーション操舵・障害物回避、
 * バス・タクシー・TVバンの特殊動作および AI 制御コマンドを担当するマネージャー。
 */
export class NpcTrafficManager {
  private busSpawnTimer = 0;
  /** 車線走行（v3 マップの通常交通） */
  private readonly laneDriver: LaneDriver;
  private readonly frameCaches: TrafficFrameCaches = {
    sirenVehiclesBuf: [],
    sortedVehiclesBuf: [],
    sortedPedsBuf: [],
    frameCachesReady: false,
  };
  private readonly spawner: TrafficSpawner;
  private readonly avoidance: TrafficAvoidance;
  private readonly driving: TrafficDriving;

  /**
   * NpcTrafficManager インスタンスの初期化
   * 概要: ワールド状態とNPC車両マネージャーへの参照を保持して初期化する
   * 理由: 交通車両の動的スポーン・AI運転・障害物回避・特殊車両ギミックを管理するため
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   */
  constructor(
    private readonly world: NpcTrafficManagerWorld,
    private readonly manager: INpcVehicleManager,
  ) {
    // 車線走行はオーバーシュートしない減衰追従で操舵する（§2.2 の高精度レーン追従）
    this.laneDriver = new LaneDriver(world, (v, angle, speed, dt) => steerTowards(v, angle, speed, dt, 1.4, false));
    this.spawner = new TrafficSpawner(
      world,
      manager,
      (category, x, y, angle, roleOverride, placeOnLane) =>
        this.spawnNpcVehicle(category, x, y, angle, roleOverride, placeOnLane),
      (category, at) => this.spawnExpresswayVehicle(category, at),
    );
    this.avoidance = new TrafficAvoidance(world, this.frameCaches);
    this.driving = new TrafficDriving(world, manager, this.laneDriver, this.frameCaches, this.avoidance);
  }

  /**
   * 交通シミュレーションの1フレーム更新
   * 概要: 車両・歩行者の動的スポーン、バス停でのバス生成、各NPC車両のAI操縦、特殊車両ギミックを更新する
   * 理由: 毎フレームの交通流と環境NPC人口をバランス良く維持するため
   * @param dt - 経過時間（秒）
   */
  stepTraffic(dt: number): void {
    this.spawner.tickSpawnTimer(dt);
    this.busSpawnTimer -= dt;

    // 1. 動的スポーン・デスポーン
    this.spawner.manageTrafficPopulation();

    // 2. バス停近接時の動的バススポーン
    if (this.busSpawnTimer <= 0) {
      this.busSpawnTimer = 3.0;
      this.spawner.trySpawnBusNearBusStop();
    }

    // 3. 各NPC車両のAI操縦前にフレームキャッシュを構築
    this.buildSortedFrameCaches();
    this.frameCaches.frameCachesReady = true;

    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || !v.aiDriver) continue;
      this.driving.updateNpcVehicle(v, dt);
    }
    this.frameCaches.frameCachesReady = false;
    this.laneDriver.setSortedVehicles(null);

    // 4. 路線バス・TVバン等の特殊動作
    this.driving.updateSpecialVehicleFeatures();
  }

  /** 前ティックの並びを使って歩行者を X 座標順に並べる */
  private readonly pedSorter = new CoherentXSorter<INpcVehicleManager['pedestrians'][number]>((ped) => ped.x);

  /** 前ティックの並びを使って車両を X 座標順に並べる */
  private readonly vehicleSorter = new CoherentXSorter<VehicleActor>((v) => v.x);

  /**
   * 車両・サイレン車・歩行者のX座標ソート済みフレームキャッシュを構築する
   */
  private buildSortedFrameCaches(): void {
    const { sirenVehiclesBuf, sortedVehiclesBuf, sortedPedsBuf } = this.frameCaches;
    sirenVehiclesBuf.length = 0;
    sortedVehiclesBuf.length = 0;
    for (const v of this.world.vehicles.values()) {
      sortedVehiclesBuf.push(v);
      if (!v.exploded && v.sirenActive) {
        sirenVehiclesBuf.push(v);
      }
    }
    this.vehicleSorter.sort(sortedVehiclesBuf);
    this.laneDriver.setSortedVehicles(sortedVehiclesBuf);

    sortedPedsBuf.length = 0;
    for (const ped of this.manager.pedestrians) {
      if (ped.alive && !ped.downed) {
        sortedPedsBuf.push(ped);
      }
    }
    this.pedSorter.sort(sortedPedsBuf);
  }

  /**
   * 指定座標のマップゾーン取得
   * @param x - X座標
   * @param y - Y座標
   * @returns 該当するマップゾーン（マップゾーン未定義時は null）
   */
  getMapZoneAt(x: number, y: number): MapZone | null {
    return this.spawner.getMapZoneAt(x, y);
  }

  /**
   * ゾーンに応じた車両カテゴリの抽選
   * @param zone - マップゾーン（null の場合はセダンを返す）
   * @param roll - 0〜1の乱数値
   * @returns 抽選された車両カテゴリ
   */
  pickCategoryForZone(zone: MapZone | null, roll: number): VehicleCategory {
    return this.spawner.pickCategoryForZone(zone, roll);
  }

  /**
   * サイクルごとのスポーン試行回数算出
   * @param density - 出現密度（0〜1000）
   * @param maxPerCycle - 1サイクルあたりの最大試行回数
   * @param cycleIndex - 現在のサイクル番号
   * @returns このサイクルでのスポーン試行回数
   */
  getSpawnAttemptsForCycle(density: number, maxPerCycle: number, cycleIndex: number): number {
    return this.spawner.getSpawnAttemptsForCycle(density, maxPerCycle, cycleIndex);
  }

  /**
   * NPC車両のスポーン
   * 概要: 指定されたカテゴリ・座標・向き・ドライバーロールでNPC車両を生成しAIドライバーを初期化する
   * 理由: 巡回車両・警察・緊急車両などの初期AI状態を一貫して構築するため
   * @param category - 車両カテゴリ
   * @param x - スポーンX座標
   * @param y - スポーンY座標
   * @param angle - 初期向き（ラジアン）
   * @param roleOverride - ドライバーロールの明示指定（任意）
   * @param placeOnLane - 最寄りの車線の上へ寄せるか（既定 true。ロードブロックは道路を塞ぐ向きに置くため false）
   * @returns 生成された車両エンティティ
   */
  spawnNpcVehicle(
    category: VehicleCategory,
    x: number,
    y: number,
    angle: number,
    roleOverride?: NpcDriverRole,
    placeOnLane = false,
  ): VehicleActor {
    // 車両は車道の車線の上にだけ出現させる（npc_vehicle_ai.md §7.5。ロードブロックは道路を塞ぐ向きに置くため除く）
    const snapped =
      placeOnLane && this.world.laneNetwork ? snapToLane(this.world.laneNetwork, x, y, undefined, category) : null;
    if (snapped) {
      x = snapped.x;
      y = snapped.y;
      angle = snapped.angle;
    }
    const role: NpcDriverRole = roleOverride ?? CATEGORY_DEFAULT_DRIVER_ROLE[category] ?? 'civilian';
    const isPoliceRole = POLICE_DRIVER_ROLES.has(role) || POLICE_VEHICLE_CATEGORIES.has(category);
    const v = this.world.spawnVehicle(category, x, y, angle, isPoliceRole);
    v.isNpc = true;
    v.driverId = `npc_${v.id}`;

    const gz = category === 'hansya_car' ? this.manager.getHansyaZoneAt(x, y) : null;
    v.hansyaId = gz?.id;

    const seq = this.manager.allocateSeq();
    seatNpcDriver(v, createOccupant(v, seq, 'driver', pedRoleOfDriver(role)));
    v.aiDriver = {
      ...createCivilianDriverAi(),
      role,
      isAggressivePersonality: seq % 5 === 0,
      hansyaId: gz?.id,
      targetEntityId: null,
      threatSearch: category === 'hansya_car' ? 'line_of_sight' : 'none',
      threatReaction: category === 'hansya_car' ? 'attack' : 'none',
      blockedTime: 0,
      avoidanceMode: 'none',
      avoidanceTimer: 0,
      avoidanceDir: 1,
      laneId: snapped?.path.id ?? null,
    };

    if (category === 'ambulance' || category === 'firetruck') {
      v.sirenActive = true;
      v.aiDriver.aggression = true;
    }

    return v;
  }

  /**
   * 高速道路の車線の上へ一般車を出す（npc_vehicle_ai.md §7.7）
   * @param category - 車両カテゴリ
   * @param at - 車線の上の位置・標高・向き
   * @returns 生成された車両エンティティ
   */
  spawnExpresswayVehicle(category: VehicleCategory, at: ExpresswaySpawnPoint): VehicleActor {
    const v = this.spawnNpcVehicle(category, at.x, at.y, at.angle);
    v.z = at.z;
    if (v.aiDriver) v.aiDriver.laneId = at.laneId;
    // 流れに乗った速さで出す（止まった車が見えない所から現れて、後ろの車が詰まらないように）
    const speed = expresswaySpeed(this.world, v);
    v.vx = Math.cos(at.angle) * speed;
    v.vy = Math.sin(at.angle) * speed;
    return v;
  }

  /**
   * 車両の実効最高速度の算出
   * 概要: 車両スペックの基本最高速度に対し、AI上限・命令上書き・巡航制限を加味した実効値を返す
   * 理由: 通常交通が暴走せず安全な巡航速度を保ち、緊急時や命令時に適切な速度を出せるようにするため
   * @param v - 対象車両エンティティ
   * @returns 実効最高速度
   */
  getEffectiveMaxSpeed(v: VehicleActor): number {
    return getEffectiveMaxSpeedHelper(v);
  }

  /**
   * 危険イベントの周辺NPC車両への通知
   * 概要: 銃声・爆発・火災の発生地点周辺のNPC車両にパニック反応を適用し、必要に応じ消防車を出動させる
   * 理由: プレイヤーや戦闘の周囲で一般ドライバーが逃走・暴走するリアクションを再現するため
   * @param x - 発生X座標
   * @param y - 発生Y座標
   * @param kind - 危険イベント種別
   * @param sourceId - 発生源エンティティID（任意）
   * @param onDeck - 高架の上で起きたか（高架の上と街とは互いに気付かない）
   */
  notifyDangerEvent(
    x: number,
    y: number,
    kind: 'gunshot' | 'explosion' | 'fire',
    sourceId?: string | null,
    onDeck = false,
  ): void {
    const radius = kind === 'explosion' ? 32 : 22;
    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || !v.aiDriver || !v.driverId || v.aiDriver.stayInCar) continue;
      if (Math.hypot(v.x - x, v.y - y) > radius || isAboveStreet(this.world, v) !== onDeck) continue;
      this.applyDangerReactionToVehicle(v, v.aiDriver, sourceId ?? null);
    }

    if (!onDeck && (kind === 'explosion' || kind === 'fire')) {
      this.manager.emergencyManager.tryDispatchFiretruck(x, y);
    }
  }

  /**
   * 危険イベント発生範囲内のNPC車両1台にパニック反応を適用する
   * 概要: 反社勢は降車交戦、一般ドライバーは半数が暴走・半数が降車逃走を行う
   * 理由: 反応分岐を分離し notifyDangerEvent の複雑度を下げるため
   * @param v - NPC車両
   * @param ai - 車両のAIドライバー
   * @param sourceId - イベント発生源ID
   */
  private applyDangerReactionToVehicle(v: VehicleActor, ai: NpcDriverAI, sourceId: string | null): void {
    if (ai.role === 'hansya') {
      this.manager.pedManager.ejectDriverAsPedestrian(v, 'combat', sourceId);
      return;
    }
    if (!CIVILIAN_PANIC_DRIVER_ROLES.has(ai.role)) return;

    ai.aggression = true;
    // 高架の上では歩いて逃げる先が無いので、車のまま走り去る
    if (this.manager.allocateSeq() % 2 === 0 || isOnExpressway(this.world, v)) {
      ai.state = 'panic_drive';
      ai.stateTimer = 5.0;
    } else {
      this.manager.pedManager.ejectDriverAsPedestrian(v, 'flee', sourceId);
    }
  }

  /**
   * カージャック時の車両・ドライバー処理
   * 概要: NPCドライバーを車両から引きずり出し、車両のNPC AI制御を解除してプレイヤー操作可能にする
   * 理由: 奪取された車両が引き続きAI操縦されないよう状態をクリーンに切り替えるため
   * @param v - 奪取された車両エンティティ
   * @param thiefId - 奪取したプレイヤーID
   */
  handleCarjack(v: VehicleActor, thiefId: string): void {
    if (!v.aiDriver) return;
    this.manager.pedManager.ejectDriverForCarjack(v, thiefId, thiefId);
    this.releaseNpcControl(v);
    // 一般の乗客は乗ったまま運ばれるが、同乗していた隊員は降りて奪った相手に向かう
    for (const crew of takePassengers(v, undefined, (ped) => ped.role !== 'civilian')) {
      letPassengerOut(this.world, this.manager.pedestrians, v, crew);
      crew.state = 'retaliate';
      crew.timer = CARJACK_CREW_RETALIATE_SEC;
      crew.targetId = thiefId;
    }
  }

  /**
   * 車両の AI 運転を解除する（運転者が居なくなった・入れ替わったとき）
   * @param v - 対象車両
   */
  private releaseNpcControl(v: VehicleActor): void {
    v.isNpc = false;
    v.aiDriver = undefined;
    v.honking = false;
  }

  /**
   * 車両に衝突されたオープン車両（電動キックボード等）から、NPC の乗員を引きずり降ろされた状態で降ろす
   * @param v - 乗員が乗っていたオープン車両
   */
  knockOffRider(v: VehicleActor): void {
    const ped = this.manager.pedManager.ejectDriverForCarjack(v, '', null);
    if (ped) ped.vehicleRamCooldown = KNOCK_OFF_RAM_GRACE_SEC;
    this.releaseNpcControl(v);
  }

  /**
   * 車両爆発時の乗員・AI状態後処理
   * 概要: 爆発車両のNPCドライバーおよび乗客を焼死体歩行者として排出し、車両のAIとサイレンを停止する
   * 理由: 爆発後の車両残骸からAI状態や音声を完全に切り離し視覚的な焼死演出を行うため
   * @param v - 爆発した車両エンティティ
   */
  handleVehicleExploded(v: VehicleActor): void {
    if (v.driverId && !this.world.players.has(v.driverId)) {
      const driver = this.manager.pedManager.ejectDriverAsPedestrian(v, 'walk', null);
      if (driver) this.leaveCharredCorpse(v, driver);
    }
    for (const ped of takePassengers(v, MAX_CHARRED_PASSENGERS)) {
      ped.sourceVehicleId = v.id;
      this.manager.pedestrians.push(ped);
      this.leaveCharredCorpse(v, ped);
    }
    v.clearOccupants();
    v.driverId = null;
    v.isNpc = false;
    v.aiDriver = undefined;
    v.honking = false;
    v.sirenActive = false;
  }

  /**
   * 爆発した車両の乗員を、車両の位置に焼死体として残す
   * @param v - 爆発した車両
   * @param ped - 乗員
   */
  private leaveCharredCorpse(v: VehicleActor, ped: NpcPedestrian): void {
    placeOutside(ped, { x: v.x, y: v.y, z: this.world.getGroundElevationAt(v.x, v.y), angle: ped.angle });
    ped.isCharred = true;
    this.manager.killPedestrian(ped);
  }

  /**
   * 障害物回避（バックおよび迂回ステアリング）
   * @param v - 対象車両エンティティ
   * @param dt - 経過時間（秒）
   * @param maxSpd - 許容最高速度
   * @param excludeVehicleId - 回避判定から除外する車両ID
   * @param waitHonkBeforeAvoid - 回避前にクラクション待機を行うか
   * @returns 回避操舵を実行した場合は true
   */
  tryObstacleAvoidance(
    v: VehicleActor,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean,
  ): boolean {
    return this.avoidance.tryObstacleAvoidance(v, dt, maxSpd, excludeVehicleId, waitHonkBeforeAvoid);
  }

  /**
   * AIドライバーの状態の書き換え
   * 概要: 指定車両の aiDriver を書き換える。未設定であればデフォルトの民間ドライバーを付与してから書き換える
   * 理由: エンジン制御コマンドがダミー車両や無登録車両に対しても安全に動作するようにするため
   * @param vehicleId - 対象車両ID
   * @param changes - 書き換える項目
   * @returns 車両エンティティ（車両不在または爆発済みなら null）
   */
  private updateAiDriver(vehicleId: string, changes: Partial<NpcDriverAI>): VehicleActor | null {
    const v = this.world.vehicles.get(vehicleId);
    if (!v || v.exploded) return null;
    if (!v.aiDriver) {
      v.isNpc = true;
      if (!v.driverId) seatNpcDriver(v, createOccupant(v, this.manager.allocateSeq(), 'driver'));
      v.driverId = v.driverId ?? `npc_${v.id}`;
      v.aiDriver = createCivilianDriverAi();
    }
    Object.assign(v.aiDriver, changes);
    return v;
  }

  /**
   * 指定座標への車両移動命令
   * 概要: 指定車両のAIドライバーに、目標座標へ向かう goto_area ミッションを設定する
   * 理由: スクリプト等からNPC車両を指定地点へ走行させるため
   * @param vehicleId - 対象車両ID
   * @param x - 目標X座標
   * @param y - 目標Y座標
   */
  gotoAreaInCar(vehicleId: string, x: number, y: number): void {
    this.updateAiDriver(vehicleId, { state: 'goto_area', missionOrder: 'goto_area', targetX: x, targetY: y });
  }

  /**
   * 対象車両への追従命令
   * 概要: 指定車両のAIドライバーを、指定ターゲット車両を追尾する状態へ移行する
   * 理由: チェイスや護衛などの車両追従挙動を制御コマンドから指示するため
   * @param vehicleId - 追従する車両ID
   * @param targetVehicleId - 追従対象の車両ID
   */
  followCarInCar(vehicleId: string, targetVehicleId: string): void {
    this.updateAiDriver(vehicleId, {
      state: 'follow_car',
      missionOrder: 'follow_car',
      targetEntityId: targetVehicleId,
    });
  }

  /**
   * 車内待機フラグの設定
   * 概要: AIドライバーが危険や攻撃を受けても降車しないかどうかを設定する
   * 理由: ミッション車両のドライバーが途中で降りてしまうのを防ぐため
   * @param vehicleId - 対象車両ID
   * @param stay - 車内に留める場合は true
   */
  setCharToStayInCar(vehicleId: string, stay: boolean): void {
    this.updateAiDriver(vehicleId, { stayInCar: stay });
  }

  /**
   * 攻撃的運転フラグの設定
   * 概要: AIドライバーが赤信号や停止線を無視して走行するかどうかを設定する
   * 理由: 追跡や逃走時に交通法規を無視したアグレッシブな運転をさせるため
   * @param vehicleId - 対象車両ID
   * @param aggression - 攻撃的運転を有効にする場合は true
   */
  setCharDriveAggression(vehicleId: string, aggression: boolean): void {
    this.updateAiDriver(vehicleId, { aggression });
  }

  /**
   * AI運転の最高速度上限設定
   * 概要: AIドライバーの最大走行速度を上書きまたは解除する
   * 理由: シーン演出に応じた車両速度の調整を可能にするため
   * @param vehicleId - 対象車両ID
   * @param maxSpeed - 最高速度上限（解除時は null）
   */
  setCharMaxDriveSpeed(vehicleId: string, maxSpeed: number | null): void {
    this.updateAiDriver(vehicleId, { maxDriveSpeed: maxSpeed });
  }

  /**
   * 車載武器使用フラグの設定
   * 概要: AIドライバーが車載武器を使用できるかどうかを設定する
   * 理由: 武装車両のAIによる攻撃許可を制御するため
   * @param vehicleId - 対象車両ID
   * @param enable - 使用を許可する場合は true
   */
  setCharToUseCarWeapon(vehicleId: string, enable: boolean): void {
    this.updateAiDriver(vehicleId, { useCarWeapon: enable });
  }

  /**
   * 車両を通常のAI交通へ戻す
   * 概要: 指定車両を通常巡回へ戻し、ミッション命令と攻撃性をクリアする
   * 理由: 特定演出後に車両を通常の巡航状態へ戻すため
   * @param vehicleId - 対象車両ID
   */
  makeCarADummy(vehicleId: string): void {
    const v = this.updateAiDriver(vehicleId, { state: 'patrol', missionOrder: null, aggression: false });
    if (v) v.isNpc = true;
  }

  /**
   * 車両の高速逃走命令
   * 概要: 指定車両をパニック走行状態かつ攻撃的運転に設定して走り去らせる
   * 理由: イベント後にNPC車両を現場から素早く退避させるため
   * @param vehicleId - 対象車両ID
   */
  makeCarDriveAway(vehicleId: string): void {
    this.updateAiDriver(vehicleId, { state: 'panic_drive', missionOrder: 'drive_away', aggression: true });
  }

  /**
   * 車両へのブレーキ停止命令
   * 概要: 指定車両のAIドライバーをブレーキ停止状態にし、ミッション命令を解除する
   * 理由: 走行中の車両を自然に減速停止させるため
   * @param vehicleId - 対象車両ID
   */
  giveDriverAndBrake(vehicleId: string): void {
    this.updateAiDriver(vehicleId, { state: 'braking_stop', missionOrder: null });
  }

  /**
   * アクセル固着状態の設定
   * 概要: 指定車両のアクセルが踏みっぱなし（暴走）状態になるかを設定する
   * 理由: 暴走車ギミックを外部コマンドから制御するため
   * @param vehicleId - 対象車両ID
   * @param jammed - アクセル固着を有効にする場合は true
   */
  setCarJammedAccelerator(vehicleId: string, jammed: boolean): void {
    const v = this.updateAiDriver(vehicleId, {});
    if (v) v.jammedAccelerator = jammed;
  }

  /**
   * AIドライバーの脅威探索・反応モード設定
   * 概要: 指定車両のAIドライバーに脅威探索範囲と反応行動を設定する
   * 理由: 護衛車両や敵対車両のリアクションをシナリオに応じて変更するため
   * @param vehicleId - 対象車両ID
   * @param searchMode - 脅威探索モード
   * @param reactionMode - 脅威反応モード
   */
  setCharThreatSearch(vehicleId: string, searchMode: ThreatSearchMode, reactionMode: ThreatReactionMode): void {
    this.updateAiDriver(vehicleId, { threatSearch: searchMode, threatReaction: reactionMode });
  }

  /**
   * car_thief 暴走中であり車道付随の歩道・反対車線走行が許可されているか判定する
   * @param v 対象車両
   * @returns 許可されている場合は true
   */
  canCarThiefUseSidewalk(v: VehicleActor): boolean {
    return canCarThiefUseSidewalkHelper(v);
  }
}
