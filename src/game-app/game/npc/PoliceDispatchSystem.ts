import { isVehicleBurningOut } from '../../../domain/vfx/vehicleDamageVfx';
import {
  type CityMapData,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../../../map/MapData';
import { POLICE_DESPAWN_DISTANCE } from '../config/npcConfig';
import { PLAYER_VISIBILITY_RADIUS, type VehicleCategory, WANTED_LEVELS, type WeaponId } from '../constants';
import { KillCause } from '../rules/GameRules';
import { steerNpcByFrontWheel } from '../systems/vehicle/FrontWheelSteering';
import { beginExit } from '../systems/vehicle/VehicleBoarding';
import type { VehicleActor } from '../VehicleActor';
import type { INpcVehicleManager, IWorldState, PlayerEntity } from '../WorldTypes';
import { snapToLane } from './LaneDriving';
import type { NpcDriverRole, NpcPedRole } from './NpcTypes';
import { deployCrewMember } from './OccupantExit';
import {
  assignPolicePursuitRoles,
  evaluatePoliceTacticalStep,
  type PoliceRelativeMetrics,
  type TacticalPursuitStep,
} from './PolicePursuitTactics';
import { getPoliceWantedProfile } from './PoliceWantedProfile';
import { angleDiff, isDrivableRoadTile } from './RoadNavigation';

/** 同じ扉から隊員が順に降りる間隔 [s] */
const CREW_EXIT_INTERVAL_SEC = 0.2;

/**
 * 2点間の視線通り判定
 * 概要: マップ上の2点間を一定間隔でサンプリングし、建物タイルによる遮蔽がないか判定する
 * 理由: 警察や軍隊がプレイヤーを視認しているか（逃走追跡の維持判定）を正確に判定するため
 * @param map - マップデータ
 * @param x1 - 始点X座標
 * @param y1 - 始点Y座標
 * @param x2 - 終点X座標
 * @param y2 - 終点Y座標
 * @returns 建物に遮蔽されず視線が通っていれば true
 */
export function hasLineOfSightInMap(map: CityMapData, x1: number, y1: number, x2: number, y2: number): boolean {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(dist / (map.tileSize * 0.5)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = x1 + (x2 - x1) * t;
    const sy = y1 + (y2 - y1) * t;
    const tx = Math.floor(sx / map.tileSize);
    const ty = Math.floor(sy / map.tileSize);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
    if (map.tiles[ty * map.width + tx] === TileType.BUILDING) return false;
  }
  return true;
}

/**
 * 通行不可・制限エリアの判定
 * 概要: 指定座標がマップ範囲外、または建物・水域・線路タイルであるか判定する
 * 理由: 警察車両やロードブロックが通行不能な地形にスポーン・誘導されるのを防ぐため
 * @param map - マップデータ
 * @param x - 判定X座標
 * @param y - 判定Y座標
 * @returns 制限エリアであれば true
 */
export function isRestrictedRoadArea(map: CityMapData, x: number, y: number): boolean {
  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
  const tile = map.tiles[ty * map.width + tx];
  return tile === TileType.BUILDING || tile === TileType.WATER || tile === TileType.RAIL;
}

/**
 * police と swat の現在の出動バランスから次に出動させる車種を選ぶ
 * 概要: パトカー2台・SWAT1台の構成を満たすまで不足側を返し、満たした後はパトカーを返す
 * 理由: 上限台数はデータ（WANTED_LEVELS）で変わるため、構成判定を台数上限から独立させて検証できるようにする
 * @param active - 現在追跡中の車両（車種のみ参照）
 * @returns 選択された車両カテゴリ
 */
function selectBalancedPoliceOrSwat(active: readonly { category: VehicleCategory }[]): VehicleCategory {
  let currentPolice = 0;
  let currentSwat = 0;
  for (const v of active) {
    if (v.category === 'police') currentPolice++;
    else if (v.category === 'swat') currentSwat++;
  }
  if (currentPolice < 2) return 'police';
  if (currentSwat < 1) return 'swat';
  return 'police';
}

/**
 * 許可プールと現在の出動状況から迎撃に出す警察車両カテゴリを選択する
 * 概要: police と swat が共存する手配度ではバランスよく配分し、それ以外はプールから循環選択する
 * 理由: 車種選択を純粋関数として切り出し、ワールドを組み立てずに検証できるようにするため
 * @param pool - 許可された車両カテゴリ配列
 * @param active - 現在追跡中の車両（車種のみ参照）
 * @returns 選択された車両カテゴリ
 */
export function selectPoliceVehicleCategory(
  pool: readonly VehicleCategory[],
  active: readonly { category: VehicleCategory }[],
): VehicleCategory {
  if (pool.includes('police') && pool.includes('swat')) return selectBalancedPoliceOrSwat(active);
  return pool[active.length % pool.length];
}

/**
 * 手配度 Lv.1〜Lv.6 に応じた警察・SWAT・FBI・軍の派遣、追跡、ロードブロック配置、視認判定を担当するシステム。
 */
export class PoliceDispatchSystem {
  readonly policeSpottingPlayer = new Map<string, boolean>();
  private roadblockSpawnedForLevel = new Map<string, number>();

  /**
   * PoliceDispatchSystem インスタンスの初期化
   * 概要: ワールド状態とNPC車両マネージャーへの参照を保持して初期化する
   * 理由: 警察・軍車両のスポーンや追跡AI、歩行者警官の視認判定を行うため
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   */
  constructor(
    private readonly world: IWorldState,
    private readonly manager: INpcVehicleManager,
  ) {}

  /**
   * 警察・軍隊システムのフレーム更新
   * 概要: 手配度に応じた警察車両・ロードブロック・軍隊の展開と、プレイヤー視認状態を更新する
   * 理由: 毎フレームの手配度追跡とパトカー／警官の視認判定を一貫して進めるため
   * @param dt - 経過時間（秒）
   */
  updatePoliceAndMilitary(dt: number): void {
    if (!this.world.rules.config.copsEnabled) return;

    for (const p of this.world.players.values()) {
      this.updatePoliceForPlayer(p);
    }

    const pursuersByTarget = this.buildPursuersByTarget();
    const spottedSet = new Set<string>();

    this.collectVehicleSpotting(spottedSet);
    this.updatePedestrianSpotting(spottedSet);

    for (const p of this.world.players.values()) {
      const isSpotted = spottedSet.has(p.id);
      this.policeSpottingPlayer.set(p.id, isSpotted);
      if (isSpotted) {
        p.lastCrimeX = p.x;
        p.lastCrimeY = p.y;
      }
    }

    this.updatePoliceVehicles(dt, pursuersByTarget, spottedSet);
  }

  /**
   * プレイヤー単位の警察・軍派遣およびロードブロック展開を更新する
   * 概要: 手配度に応じた車両置換・転用・新規スポーン・ロードブロック・軍隊展開を実行する
   * 理由: プレイヤーごとの派遣処理を分離し updatePoliceAndMilitary の複雑度を下げるため
   * @param p - 対象プレイヤーエンティティ
   */
  private updatePoliceForPlayer(p: PlayerEntity): void {
    if (!p.alive || p.wantedLevel <= 0) {
      // 視認状態は updatePoliceAndMilitary の末尾で全プレイヤー分を書き直すため、ここでは解除しない
      this.roadblockSpawnedForLevel.delete(p.id);
      return;
    }
    const wlSpec = WANTED_LEVELS[Math.min(WANTED_LEVELS.length - 1, p.wantedLevel - 1)];

    if (wlSpec.replacesPolice) {
      this.removeDisallowedPoliceVehicles(p.id, wlSpec.deployVehicles);
    }

    const activeForPlayer = this.collectActivePoliceForPlayer(p.id);
    this.reassignPatrolPoliceToPlayer(p, wlSpec, activeForPlayer);

    this.trySpawnInterceptPoliceForPlayer(p, wlSpec, activeForPlayer);

    if (wlSpec.hasRoadblock && this.roadblockSpawnedForLevel.get(p.id) !== p.wantedLevel) {
      this.tryDeployRoadblockForPlayer(p);
    }

    if (p.wantedLevel >= 6) {
      this.trySpawnMilitarySoldiers(p);
    }
  }

  /**
   * 高手配度時に許可されない旧警察車両を撤去する
   * 概要: 対象プレイヤー向けまたは未割り当ての旧警察車両のうち deployVehicles に含まれないものを削除する
   * 理由: 車両置換処理を分離し複雑度を下げるため
   * @param playerId - プレイヤーID
   * @param deployVehicles - 現在の手配度で許可された車両カテゴリ配列
   */
  private removeDisallowedPoliceVehicles(playerId: string, deployVehicles: readonly VehicleCategory[]): void {
    for (const [vid, v] of this.world.vehicles.entries()) {
      const isTargetMatch = !v.policeTargetId || v.policeTargetId === playerId;
      if (v.isPoliceNpc && isTargetMatch && !deployVehicles.includes(v.category)) {
        this.world.vehicles.delete(vid);
      }
    }
  }

  /**
   * 対象プレイヤーを追跡中の有効な警察車両一覧を収集する
   * 概要: ロードブロックおよび爆破済みを除いた追跡中車両を返す
   * 理由: 追跡車両フィルタを共通化し可読性を高めるため
   * @param playerId - プレイヤーID
   * @returns 追跡中の警察車両配列
   */
  private collectActivePoliceForPlayer(playerId: string): VehicleActor[] {
    const out: VehicleActor[] = [];
    for (const v of this.world.vehicles.values()) {
      if (v.isPoliceNpc && !v.isRoadblock && !v.exploded && v.policeTargetId === playerId) {
        out.push(v);
      }
    }
    return out;
  }

  /**
   * 付近の未割り当て巡回パトカーをプレイヤー追跡へ転用する
   * 概要: デスポーン距離内の適合パトカーを上限まで追跡状態に切り替える
   * 理由: 転用ロジックを独立させて認知的複雑度を下げるため
   * @param p - 対象プレイヤー
   * @param wlSpec - 手配度スペック
   * @param activeForPlayer - 現在追跡中の車両配列（更新される）
   */
  private reassignPatrolPoliceToPlayer(
    p: PlayerEntity,
    wlSpec: (typeof WANTED_LEVELS)[number],
    activeForPlayer: VehicleActor[],
  ): void {
    for (const v of this.world.vehicles.values()) {
      if (activeForPlayer.length >= wlSpec.maxPoliceCars) break;
      const isEligiblePatrol =
        v.isPoliceNpc &&
        !v.isRoadblock &&
        !v.exploded &&
        !v.policeTargetId &&
        !v.aiDriver?.crewDeployed &&
        wlSpec.deployVehicles.includes(v.category) &&
        Math.hypot(v.x - p.x, v.y - p.y) < POLICE_DESPAWN_DISTANCE;
      if (!isEligiblePatrol) continue;

      v.policeTargetId = p.id;
      v.sirenActive = v.category !== 'tank';
      if (v.aiDriver) {
        v.aiDriver.targetEntityId = p.id;
        v.aiDriver.state = 'pursuing';
      }
      activeForPlayer.push(v);
    }
  }

  /**
   * プレイヤーの可視範囲外から迎撃用警察車両を新規スポーンする
   * 概要: 周囲車両数が上限未満の場合に進行方向前方を優先して車両を配置する
   * 理由: スポーン探索ループを分離し複雑度とネスト三項演算子を解消するため
   * @param p - 対象プレイヤー
   * @param wlSpec - 手配度スペック
   * @param activeForPlayer - 現在追跡中の車両配列
   */
  /**
   * プレイヤー周辺の有効な警察車両台数を集計する。
   * @param playerId プレイヤーID
   * @param px プレイヤーX座標
   * @param py プレイヤーY座標
   * @returns 周辺の警察車両数
   */
  private countNearbyPoliceForPlayer(playerId: string, px: number, py: number): number {
    const despawnDistSq = POLICE_DESPAWN_DISTANCE * POLICE_DESPAWN_DISTANCE;
    let count = 0;
    for (const v of this.world.vehicles.values()) {
      if (!v.isPoliceNpc || v.isRoadblock || v.exploded) continue;
      if (v.policeTargetId && v.policeTargetId !== playerId) continue;
      const dx = v.x - px;
      const dy = v.y - py;
      if (dx * dx + dy * dy < despawnDistSq) count++;
    }
    return count;
  }

  /**
   * プレイヤーの可視範囲外から迎撃用警察車両を新規スポーンする
   * @param p 対象プレイヤー
   * @param wlSpec 手配度スペック
   * @param activeForPlayer 現在追跡中の車両配列
   */
  private trySpawnInterceptPoliceForPlayer(
    p: PlayerEntity,
    wlSpec: (typeof WANTED_LEVELS)[number],
    activeForPlayer: VehicleActor[],
  ): void {
    const nearbyPoliceCount = this.countNearbyPoliceForPlayer(p.id, p.x, p.y);

    if (activeForPlayer.length >= wlSpec.maxPoliceCars || nearbyPoliceCount >= wlSpec.maxPoliceCars) {
      return;
    }

    const nearStation = this.world.map.facilityZones.some(
      (f) => f.kind === 'police_station' && Math.hypot(f.x - p.x, f.y - p.y) <= f.radius,
    );
    const spawnRadius = nearStation ? PLAYER_VISIBILITY_RADIUS + 2 : PLAYER_VISIBILITY_RADIUS + 6;
    const pSpd = Math.hypot(p.vx, p.vy);
    const baseAngle =
      activeForPlayer.length >= 1 && pSpd > 2.0
        ? Math.atan2(p.vy, p.vx)
        : (this.world.elapsedSec + activeForPlayer.length) % (Math.PI * 2);

    for (let aStep = 0; aStep < 8; aStep++) {
      if (
        this.trySpawnPoliceAtAngle(
          p,
          wlSpec,
          activeForPlayer,
          baseAngle + this.computeSearchAngleOffset(aStep),
          spawnRadius,
        )
      ) {
        break;
      }
    }
  }

  /**
   * 指定角度・半径の位置に迎撃用警察車両を 1 台スポーン試行する
   * @param p - 対象プレイヤー
   * @param wlSpec - 手配度スペック
   * @param activeForPlayer - 現在追跡中の車両配列
   * @param angle - 探索角度
   * @param spawnRadius - スポーン半径
   * @returns スポーン成功時は true
   */
  private trySpawnPoliceAtAngle(
    p: PlayerEntity,
    wlSpec: (typeof WANTED_LEVELS)[number],
    activeForPlayer: VehicleActor[],
    angle: number,
    spawnRadius: number,
  ): boolean {
    const rx = Math.max(
      8,
      Math.min(this.world.map.width * this.world.map.tileSize - 8, p.x + Math.cos(angle) * spawnRadius),
    );
    const ry = Math.max(
      8,
      Math.min(this.world.map.height * this.world.map.tileSize - 8, p.y + Math.sin(angle) * spawnRadius),
    );
    // v3 マップは車線の中心線上へ寄せてから可視範囲外を確かめる（車道限定のスポーン。npc_vehicle_ai_spec.md §7.5）
    const lanePos = this.world.laneNetwork ? snapToLane(this.world.laneNetwork, rx, ry, angle + Math.PI) : null;
    if (this.world.laneNetwork && !lanePos) return false;
    const sx = lanePos?.x ?? rx;
    const sy = lanePos?.y ?? ry;
    if (!this.world.isOutsideAllPlayersVisibility(sx, sy)) return false;

    const copCat = selectPoliceVehicleCategory(wlSpec.deployVehicles, activeForPlayer);
    const role = this.resolvePoliceDriverRole(p.wantedLevel, copCat);
    const copCar = this.manager.spawnNpcVehicle(copCat, sx, sy, lanePos?.angle ?? angle + Math.PI, role, false);
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p.id;
    copCar.sirenActive = copCat !== 'tank';
    if (copCar.aiDriver) {
      copCar.aiDriver.targetEntityId = p.id;
      copCar.aiDriver.state = 'pursuing';
      copCar.aiDriver.aggression = true;
      copCar.aiDriver.laneId = lanePos?.path.id ?? null;
    }
    return true;
  }

  /**
   * 迎撃スポーン角度の探索オフセットを算出する
   * 概要: ステップ番号に応じて左右交互に45度刻みの角度オフセットを返す
   * 理由: ネストした条件演算子を排除し角度算出を明確にするため
   * @param step - 探索ステップ番号（0〜7）
   * @returns 角度オフセット（ラジアン）
   */
  private computeSearchAngleOffset(step: number): number {
    const sign = step % 2 === 1 ? 1 : -1;
    return sign * Math.ceil(step / 2) * (Math.PI / 4);
  }

  /**
   * 手配度と車両カテゴリに対応する NPC ドライバーロールを決定する
   * 概要: Lv.6 は軍、Lv.5 はエージェント、SWAT車は SWAT、その他は警官を返す
   * 理由: ロール決定のネスト三項演算子を排除するため
   * @param wantedLevel - 手配度レベル
   * @param copCat - 車両カテゴリ
   * @returns ドライバーロール
   */
  private resolvePoliceDriverRole(wantedLevel: number, copCat: VehicleCategory): NpcDriverRole {
    if (wantedLevel >= 6) return 'military';
    if (wantedLevel === 5) return 'agent';
    if (copCat === 'swat') return 'swat';
    return 'police';
  }

  /**
   * ロードブロック車両および防衛人員を展開する
   * 概要: プレイヤー前方道路の配置座標を解決し車両と防衛人員を配置する
   * 理由: ロードブロック展開処理を分離し複雑度を下げるため
   * @param p - 対象プレイヤー
   */
  private tryDeployRoadblockForPlayer(p: PlayerEntity): void {
    const rbCat = this.resolveRoadblockVehicleCategory(p.wantedLevel);
    const rbRole = this.resolvePoliceDriverRole(p.wantedLevel, rbCat);
    const pSpd = Math.hypot(p.vx, p.vy);
    const dirAngle = pSpd > 1.0 ? Math.atan2(p.vy, p.vx) : p.angle;
    const placement = this.resolveRoadblockPlacement(p, dirAngle);
    if (!placement) return;

    this.roadblockSpawnedForLevel.set(p.id, p.wantedLevel);
    for (const pos of placement.vehiclePositions) {
      const rb = this.manager.spawnNpcVehicle(rbCat, pos.x, pos.y, placement.rbAngle, rbRole, false);
      rb.isPoliceNpc = true;
      rb.isRoadblock = true;
      rb.policeTargetId = p.id;
      if (rb.aiDriver) {
        rb.aiDriver.state = 'braking_stop';
        rb.aiDriver.useCarWeapon = rbCat === 'tank';
        rb.aiDriver.stayInCar = true;
      }
    }

    if (p.wantedLevel >= 3 && p.wantedLevel <= 5) {
      this.spawnRoadblockDefenders(p, placement.vehiclePositions, dirAngle);
    }
  }

  /**
   * ロードブロック用車両カテゴリを決定する
   * 概要: Lv.6 は戦車、Lv.5 はエージェント車、それ以外はパトカーを返す
   * 理由: ネスト三項演算子を排除するため
   * @param wantedLevel - 手配度レベル
   * @returns ロードブロック車両カテゴリ
   */
  private resolveRoadblockVehicleCategory(wantedLevel: number): VehicleCategory {
    if (wantedLevel >= 6) return 'tank';
    if (wantedLevel === 5) return 'agent_car';
    return 'police';
  }

  /**
   * ロードブロック防衛人員（警官/エージェント）を配置する
   * 概要: ロードブロック車両前方の走行可能・歩行可能タイルへ最大2名の防衛人員をスポーンする
   * 理由: 防衛人員生成ループを分離しネスト深度と複雑度を下げるため
   * @param p - 対象プレイヤー
   * @param vehiclePositions - ロードブロック車両座標配列
   * @param dirAngle - プレイヤー進行方向角
   */
  private spawnRoadblockDefenders(
    p: PlayerEntity,
    vehiclePositions: Array<{ x: number; y: number }>,
    dirAngle: number,
  ): void {
    const pedRole: NpcPedRole = p.wantedLevel === 5 ? 'agent' : 'cop';
    const fwdX = Math.cos(dirAngle);
    const fwdY = Math.sin(dirAngle);

    vehiclePositions.slice(0, 2).forEach((vPos, idx) => {
      const px = vPos.x + fwdX * 2.4;
      const py = vPos.y + fwdY * 2.4;
      const ptx = Math.floor(px / this.world.map.tileSize);
      const pty = Math.floor(py / this.world.map.tileSize);
      if (!this.isRoadblockPedTile(ptx, pty)) return;
      if (!this.world.isOutsideAllPlayersVisibility(px, py)) return;

      const weapon = this.resolveRoadblockDefenderWeapon(pedRole, idx);
      const ped = this.manager.spawnPedestrian(pedRole, px, py, undefined, weapon);
      ped.state = 'combat';
      ped.targetId = p.id;
    });
  }

  /**
   * ロードブロック防衛人員の武装を決定する
   * 概要: エージェントは1人目ショットガン・2人目消音SMG、警官はピストルを返す
   * 理由: ネスト三項演算子を排除するため
   * @param pedRole - 歩行NPCロール
   * @param idx - 配置インデックス
   * @returns 武器ID
   */
  private resolveRoadblockDefenderWeapon(pedRole: NpcPedRole, idx: number): WeaponId {
    if (pedRole !== 'agent') return 'pistol';
    return idx === 0 ? 'shotgun' : 'silenced_smg';
  }

  /**
   * Lv.6 時に軍人歩兵を可視範囲外から補充する
   * 概要: 生存軍人数が6名未満ならプレイヤー周辺可視範囲外に SMG 装備の軍人をスポーンする
   * 理由: 軍人スポーン処理を分離し複雑度を下げるため
   * @param p - 対象プレイヤー
   */
  private trySpawnMilitarySoldiers(p: PlayerEntity): void {
    const nearbySoldiers = this.manager.pedestrians.filter(
      (ped) => ped.alive && ped.role === 'soldier' && ped.targetId === p.id,
    );
    if (nearbySoldiers.length >= 6) return;

    const sAngle = (this.world.elapsedSec * 2 + nearbySoldiers.length * 1.1) % (Math.PI * 2);
    const sx = Math.max(
      8,
      Math.min(
        this.world.map.width * this.world.map.tileSize - 8,
        p.x + Math.cos(sAngle) * (PLAYER_VISIBILITY_RADIUS + 2),
      ),
    );
    const sy = Math.max(
      8,
      Math.min(
        this.world.map.height * this.world.map.tileSize - 8,
        p.y + Math.sin(sAngle) * (PLAYER_VISIBILITY_RADIUS + 2),
      ),
    );
    if (!this.world.isOutsideAllPlayersVisibility(sx, sy)) return;

    const soldier = this.manager.spawnPedestrian('soldier', sx, sy, undefined, 'smg');
    soldier.state = 'combat';
    soldier.targetId = p.id;
  }

  /**
   * 追跡対象プレイヤーごとの警察車両リストを構築する
   * 概要: 戦術役割分担（前方迎撃・後方追尾）のためにターゲットID別の車両マップを作成する
   * 理由: グルーピング処理を分離し updatePoliceAndMilitary の複雑度を下げるため
   * @returns ターゲットIDをキーとした警察車両配列のマップ
   */
  private buildPursuersByTarget(): Map<string, VehicleActor[]> {
    const pursuersByTarget = new Map<string, VehicleActor[]>();
    for (const v of this.world.vehicles.values()) {
      if (!v.isPoliceNpc || v.exploded || v.isRoadblock || !v.policeTargetId || isVehicleBurningOut(v)) continue;
      const list = pursuersByTarget.get(v.policeTargetId) ?? [];
      list.push(v);
      pursuersByTarget.set(v.policeTargetId, list);
    }
    return pursuersByTarget;
  }

  /**
   * 警察車両によるプレイヤー視認判定を収集する
   * @param spottedSet - 視認済みプレイヤーIDセット（更新される）
   */
  private collectVehicleSpotting(spottedSet: Set<string>): void {
    for (const v of this.world.vehicles.values()) {
      if (!v.isPoliceNpc || v.exploded || !v.policeTargetId) continue;
      const target = this.world.players.get(v.policeTargetId);
      if (!target?.alive || target.wantedLevel <= 0) continue;
      const dist = Math.hypot(target.x - v.x, target.y - v.y);
      if (dist < 40 && (dist < 14 || hasLineOfSightInMap(this.world.map, v.x, v.y, target.x, target.y))) {
        spottedSet.add(target.id);
      }
    }
  }

  /**
   * 追跡対象ごとに車両の役割を割り当て、車両別の相対指標を集める
   * @param pursuersByTarget - ターゲット別追跡車両マップ
   * @returns 車両 ID ごとの相対指標
   */
  private collectPursuitMetrics(pursuersByTarget: Map<string, VehicleActor[]>): Map<string, PoliceRelativeMetrics> {
    const metricsByVehicle = new Map<string, PoliceRelativeMetrics>();
    for (const [targetId, squad] of pursuersByTarget.entries()) {
      const target = this.world.players.get(targetId);
      if (!target?.alive || target.wantedLevel <= 0) continue;
      const targetSpeed = Math.hypot(target.vx, target.vy);
      const assigned = assignPolicePursuitRoles(squad, target, targetSpeed);
      for (const [vid, m] of assigned.entries()) {
        metricsByVehicle.set(vid, m);
      }
    }
    return metricsByVehicle;
  }

  /**
   * 全警察・軍隊車両の追跡・降車・攻撃を更新する
   * 概要: 追跡対象の生存確認、視認判定、ロードブロック攻撃、降車展開、移動制御を順次処理する
   * 理由: 車両更新ループを分離し個別ステップを明確にするため
   * @param dt - 経過時間（秒）
   * @param pursuersByTarget - ターゲット別追跡車両マップ
   * @param spottedSet - プレイヤー視認済みセット（更新される）
   */
  private updatePoliceVehicles(
    dt: number,
    pursuersByTarget: Map<string, VehicleActor[]>,
    spottedSet: Set<string>,
  ): void {
    const metricsByVehicle = this.collectPursuitMetrics(pursuersByTarget);

    for (const v of this.world.vehicles.values()) {
      if (!v.isPoliceNpc || v.exploded || !v.policeTargetId) continue;
      // 運転席を奪われかけて止まっている間は走らせない（player_controls.md §5.5）
      if ((v.aiDriver?.boardingDoorTimer ?? 0) > 0) continue;
      if (isVehicleBurningOut(v)) {
        // 炎上中の車両は操作できない（visual_update_daytime_tokyo_spec §8.4）
        v.throttleActive = false;
        v.braking = false;
        continue;
      }
      this.updateSinglePoliceVehicle(v, dt, pursuersByTarget, metricsByVehicle, spottedSet);
    }
  }

  /**
   * 警察車両1台の追跡・降車・攻撃を更新する
   * 概要: ターゲット存在確認、視認更新、ロードブロック・進入不可・降車・追撃操舵を処理する
   * 理由: 車両ループ本体を分離し updatePoliceVehicles の複雑度を下げるため
   * @param v - 警察車両
   * @param dt - 経過時間（秒）
   * @param pursuersByTarget - ターゲット別追跡車両マップ
   * @param metricsByVehicle - 車両別のプレイヤー相対指標マップ
   * @param spottedSet - 視認済みセット
   */
  private updateSinglePoliceVehicle(
    v: VehicleActor,
    dt: number,
    pursuersByTarget: Map<string, VehicleActor[]>,
    metricsByVehicle: Map<string, PoliceRelativeMetrics>,
    spottedSet: Set<string>,
  ): void {
    const target = v.policeTargetId ? this.world.players.get(v.policeTargetId) : undefined;
    if (!target?.alive || target.wantedLevel <= 0) {
      this.releaseOrphanedPoliceVehicle(v);
      return;
    }
    v.isAnchorPinning = false;
    v.policeRamMassMult = undefined;
    if (v.aiDriver) {
      v.aiDriver.aggression = true;
    }

    const dx = target.x - v.x;
    const dy = target.y - v.y;
    const dist = Math.hypot(dx, dy);

    if (v.isRoadblock) {
      this.updateRoadblockTank(v, target, dx, dy, dist, dt);
      return;
    }

    if (target.wantedLevel === 1 && !spottedSet.has(target.id) && !v.aiDriver?.crewDeployed) {
      this.steerPoliceInvestigateCrimeScene(v, target, dt);
      return;
    }

    if (this.shouldHoldOutsideRestrictedArea(v, target, dist)) {
      return;
    }

    const targetSpeed = Math.hypot(target.vx, target.vy);
    if (this.handleDeployedPoliceVehicle(v, dist, targetSpeed)) {
      return;
    }

    const squad = pursuersByTarget.get(target.id) ?? [v];
    const metrics = metricsByVehicle.get(v.id);
    this.steerPoliceVehiclePursuit(v, target, squad, metrics, dist, targetSpeed, dt);
  }

  /**
   * 追跡対象を失った警察車両を巡回状態へ戻す
   * 概要: ターゲット解除とサイレン停止・巡回モード復帰を行う
   * 理由: 解放処理を独立させ複雑度を下げるため
   * @param v - 警察車両エンティティ
   */
  private releaseOrphanedPoliceVehicle(v: VehicleActor): void {
    v.policeTargetId = null;
    v.isAnchorPinning = false;
    if (v.aiDriver && !v.aiDriver.crewDeployed && !v.isRoadblock) {
      v.aiDriver.state = 'patrol';
      v.aiDriver.aggression = false;
      v.aiDriver.targetEntityId = null;
      v.aiDriver.policeRole = 'NONE';
      v.aiDriver.policeTacticalState = 'PURSUE';
      v.sirenActive = false;
    }
  }

  /**
   * ロードブロック配置戦車の砲撃を更新する
   * 概要: ロードブロック車両を停止させ戦車の場合は射程内の手配プレイヤーへ砲撃する
   * 理由: ロードブロック攻撃処理を分離し複雑度を下げるため
   * @param v - ロードブロック車両
   * @param target - 対象プレイヤー
   * @param dx - ターゲットX差分
   * @param dy - ターゲットY差分
   * @param dist - ターゲット距離
   * @param dt - 経過時間（秒）
   */
  private updateRoadblockTank(
    v: VehicleActor,
    target: PlayerEntity,
    dx: number,
    dy: number,
    dist: number,
    dt: number,
  ): void {
    v.vx = 0;
    v.vy = 0;
    if (v.category === 'tank' && dist < 32 && v.vehicleFireCooldown <= 0) {
      v.turretAngle = Math.atan2(dy, dx);
      v.vehicleFireCooldown = 2.5;
      this.world.damagePlayer(target.id, 35, null, KillCause.SUICIDE_OR_COP);
    }
    v.vehicleFireCooldown = Math.max(0, v.vehicleFireCooldown - dt);
  }

  /**
   * 進入不可エリアにいるプレイヤーに対する待機監視判定を行う
   * 概要: プレイヤーが建物・水・線路等にいて近づけない場合は公道上で停止待機する
   * 理由: 進入不可エリア制御を分離し複雑度を下げるため
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param dist - 距離
   * @returns 停止待機した場合は true
   */
  private shouldHoldOutsideRestrictedArea(v: VehicleActor, target: PlayerEntity, dist: number): boolean {
    const targetInRestricted = isRestrictedRoadArea(this.world.map, target.x, target.y);
    // 進入可能な相手なら待機しない（待機中の状態は続く追跡・降車処理が必ず設定し直す）
    if (!targetInRestricted) return false;
    const aheadX = v.x + Math.cos(v.angle) * this.world.map.tileSize * 0.9;
    const aheadY = v.y + Math.sin(v.angle) * this.world.map.tileSize * 0.9;
    if (dist < 14 || isRestrictedRoadArea(this.world.map, aheadX, aheadY)) {
      v.vx = 0;
      v.vy = 0;
      v.braking = true;
      v.skidding = false;
      if (v.aiDriver) v.aiDriver.state = 'braking_stop';
      return true;
    }
    return false;
  }

  /**
   * 降車済み警察車両の停止およびターゲット解放を処理する
   * 概要: 乗員降車済み車両を停止させ、プレイヤーが高速で離れた場合はターゲットを解除する
   * 理由: 降車済み車両の制御を分離し複雑度を下げるため
   * @param v - 警察車両
   * @param dist - ターゲット距離
   * @param targetSpeed - ターゲット速度
   * @returns 降車済みで処理完了した場合は true
   */
  private handleDeployedPoliceVehicle(v: VehicleActor, dist: number, targetSpeed: number): boolean {
    if (!v.aiDriver?.crewDeployed) return false;
    v.vx = 0;
    v.vy = 0;
    v.braking = true;
    v.skidding = false;
    v.isAnchorPinning = false;
    v.aiDriver.state = 'braking_stop';
    v.aiDriver.policeTacticalState = 'DISMOUNT_SURROUND';
    if (dist > 16 && targetSpeed >= 2.5) {
      v.policeTargetId = null;
    }
    return true;
  }

  /**
   * 警察車両を急制動させて搭乗部隊を降車展開する
   * 概要: 車両種別（パトカー/SWAT/エージェント車）に応じた人数と装備で追跡歩行NPCをスポーンする
   * 理由: 降車展開処理を分離し updatePoliceVehicles の複雑度を下げるため
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   */
  private haltAndDeployPoliceCrew(v: VehicleActor, target: PlayerEntity): void {
    v.vx = 0;
    v.vy = 0;
    v.braking = true;
    v.skidding = false;
    v.isAnchorPinning = false;
    if (!v.aiDriver || v.aiDriver.crewDeployed) return;

    v.aiDriver.crewDeployed = true;
    v.aiDriver.state = 'braking_stop';
    v.aiDriver.policeTacticalState = 'DISMOUNT_SURROUND';
    v.doorTimer = Math.max(v.doorTimer, 0.6);

    if (v.category === 'police') {
      this.spawnPoliceCarCrew(v, target);
    } else if (v.category === 'swat') {
      this.spawnSwatVanCrew(v, target);
    } else if (v.category === 'agent_car') {
      this.spawnAgentCarCrew(v, target);
    }
  }

  /**
   * パトカーから警官を降車させる
   * 概要: 手配度に応じた人数（Lv.1は1名、それ以外は2名）の警官を左右ドア位置に配置する
   * 理由: 車両別降車処理を分離し複雑度を下げるため
   * @param v - パトカー車両
   * @param target - 対象プレイヤー
   */
  private spawnPoliceCarCrew(v: VehicleActor, target: PlayerEntity): void {
    const count = target.wantedLevel === 1 ? 1 : 2;
    const sides = [1, -1];
    for (let k = 0; k < count; k++) {
      const side = sides[k % 2];
      const sx = v.x + Math.cos(v.angle + side * (Math.PI / 2)) * 1.8;
      const sy = v.y + Math.sin(v.angle + side * (Math.PI / 2)) * 1.8;
      const ped = deployCrewMember(this.world, this.manager, v, 'cop', { x: sx, y: sy }, 'pistol');
      beginExit(this.world, ped, v, { side: k % 2 === 0 ? 1 : -1, hurried: true });
      ped.state = target.vehicleId ? 'arrest' : 'combat';
      ped.targetId = target.id;
    }
  }

  /**
   * SWAT 車両から4名の SWAT 隊員を一列縦隊で降車させる
   * 概要: 車外側面から1名の逮捕担当と3名の射撃担当を配置する
   * 理由: 車両別降車処理を分離し複雑度を下げるため
   * @param v - SWAT車両
   * @param target - 対象プレイヤー
   */
  private spawnSwatVanCrew(v: VehicleActor, target: PlayerEntity): void {
    const sideAngle = v.angle + Math.PI / 2;
    const sideOffsetX = Math.cos(sideAngle) * 1.8;
    const sideOffsetY = Math.sin(sideAngle) * 1.8;
    for (let k = 0; k < 4; k++) {
      const sx = v.x + sideOffsetX - Math.cos(v.angle) * (k * 1.1);
      const sy = v.y + sideOffsetY - Math.sin(v.angle) * (k * 1.1);
      const ped = deployCrewMember(this.world, this.manager, v, 'swat_trooper', { x: sx, y: sy }, 'smg');
      beginExit(this.world, ped, v, {
        side: 1,
        asPassenger: true,
        hurried: true,
        delaySec: k * CREW_EXIT_INTERVAL_SEC,
      });
      ped.state = k === 0 ? 'arrest' : 'combat';
      ped.targetId = target.id;
    }
  }

  /**
   * エージェント車両からエージェント2名を降車させる
   * 概要: ショットガン装備1名と消音SMG装備1名を左右に配置する
   * 理由: 車両別降車処理を分離し複雑度を下げるため
   * @param v - エージェント車両
   * @param target - 対象プレイヤー
   */
  private spawnAgentCarCrew(v: VehicleActor, target: PlayerEntity): void {
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? 1 : -1;
      const sx = v.x + Math.cos(v.angle + side * (Math.PI / 2)) * 1.8;
      const sy = v.y + Math.sin(v.angle + side * (Math.PI / 2)) * 1.8;
      const weaponId = k === 0 ? 'shotgun' : 'silenced_smg';
      const ped = deployCrewMember(this.world, this.manager, v, 'agent', { x: sx, y: sy }, weaponId);
      beginExit(this.world, ped, v, { side: k === 0 ? 1 : -1, hurried: true });
      ped.state = 'combat';
      ped.targetId = target.id;
    }
  }

  /**
   * 警察車両の戦術追撃操舵・障害物回避・ボックスイン・体当たりを実行する
   * 概要: 前方迎撃役の判定と目標地点計算、回避判定、ドリフト・制動制御を行う
   * 理由: 追撃操舵ロジックを分離し updatePoliceVehicles の複雑度を下げるため
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param squad - 同一ターゲットを追跡中の車両群
   * @param metrics - プレイヤー基準の相対指標
   * @param dist - ターゲット距離
   * @param targetSpeed - ターゲット速度
   * @param dt - 経過時間（秒）
   */
  private steerPoliceVehiclePursuit(
    v: VehicleActor,
    target: PlayerEntity,
    squad: VehicleActor[],
    metrics: PoliceRelativeMetrics | undefined,
    dist: number,
    targetSpeed: number,
    dt: number,
  ): void {
    if (v.aiDriver) v.aiDriver.state = 'pursuing';
    if (this.steerPoliceAlongRoadTowardPoint(v, target.x, target.y, dist, dt)) {
      return;
    }

    const baseSpeedMult = getPoliceWantedProfile(target.wantedLevel).pursuitSpeedMult;
    const baseMaxSpd = this.manager.getEffectiveMaxSpeed(v) * baseSpeedMult;
    const step = this.resolvePursuitStep(v, target, squad, metrics, dist, targetSpeed, baseSpeedMult, dt);
    if (step.deployCrew) {
      // 降車は FSM の DISMOUNT_SURROUND 遷移でのみ行う（police_wanted_ai_spec §3.2 の 7）
      this.haltAndDeployPoliceCrew(v, target);
      return;
    }

    v.isAnchorPinning = step.anchorPinning;
    v.policeRamMassMult = step.ramMassMult;
    const desiredAngle = step.desiredAngle ?? Math.atan2(step.aimY - v.y, step.aimX - v.x);
    const diff = angleDiff(desiredAngle, v.angle);
    const policeMaxSpd = this.manager.getEffectiveMaxSpeed(v) * step.speedMult;

    if (
      !step.skipObstacleAvoidance &&
      this.tryPursuitObstacleAvoidance(v, target, step.braking, dist, diff, baseMaxSpd, dt)
    ) {
      return;
    }

    this.applyTacticalPursuitStep(v, target, step, diff, policeMaxSpd, dt);

    if (dist < 2.2) {
      this.world.damagePlayer(target.id, 25 * dt, null, KillCause.SUICIDE_OR_COP);
    }
  }

  /**
   * 戦術FSMから操舵ステップを解決し、未初期化時は基本追尾ステップを返す
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param squad - 追跡隊列
   * @param metrics - 相対指標
   * @param dist - 距離
   * @param targetSpeed - プレイヤー速度
   * @param baseSpeedMult - 基本速度倍率
   * @param dt - 経過時間（秒）
   * @returns 戦術操舵ステップ
   */
  private resolvePursuitStep(
    v: VehicleActor,
    target: PlayerEntity,
    squad: VehicleActor[],
    metrics: PoliceRelativeMetrics | undefined,
    dist: number,
    targetSpeed: number,
    baseSpeedMult: number,
    dt: number,
  ): TacticalPursuitStep {
    if (v.aiDriver && metrics) {
      return evaluatePoliceTacticalStep(this.world, v, v.aiDriver, target, squad, metrics, dist, targetSpeed, dt);
    }
    return {
      aimX: target.x,
      aimY: target.y,
      desiredAngle: null,
      speedMult: baseSpeedMult,
      braking: false,
      handbraking: false,
      skidding: false,
      anchorPinning: false,
      reverseTurn: false,
      skipObstacleAvoidance: false,
    };
  }

  /**
   * 統合FSMの操舵ステップを警察車両の角度・速度・ブレーキ・スキッドへ適用する
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param step - 戦術ステップ情報
   * @param diff - 現在角度との差分
   * @param policeMaxSpd - 目標最大速度
   * @param dt - 経過時間（秒）
   */
  private applyTacticalPursuitStep(
    v: VehicleActor,
    target: PlayerEntity,
    step: TacticalPursuitStep,
    diff: number,
    policeMaxSpd: number,
    dt: number,
  ): void {
    if (step.reverseTurn) {
      const steerSign = diff >= 0 ? -1 : 1;
      const reverseSpeed = Math.min(policeMaxSpd, 10);
      steerNpcByFrontWheel(v, steerSign * 3.5 * dt, reverseSpeed, dt);
      v.braking = false;
      v.handbraking = false;
      v.skidding = false;
      v.throttleActive = false;
      v.vx = -Math.cos(v.angle) * reverseSpeed;
      v.vy = -Math.sin(v.angle) * reverseSpeed;
      return;
    }

    let turnLimit = target.wantedLevel >= 3 ? 4.2 : 3.4;
    let steerGain = 3.5;
    if (step.desiredAngle !== null) {
      turnLimit = 6.5;
      steerGain = 5.0;
    }
    const steerBoost = step.steerBoost ?? 1;
    turnLimit *= steerBoost;
    steerGain *= steerBoost;
    const currentSpeed = Math.hypot(v.vx, v.vy);
    const yaw = Math.max(-turnLimit * dt, Math.min(turnLimit * dt, diff * steerGain));
    steerNpcByFrontWheel(v, yaw, step.braking ? currentSpeed : policeMaxSpd, dt);

    const sharpTurnSkid = Math.abs(diff) > 0.45 && (currentSpeed > 8.0 || (policeMaxSpd > 10.0 && currentSpeed > 3.0));
    v.skidding = step.skidding || sharpTurnSkid;
    v.braking = step.braking;
    v.handbraking = step.handbraking;
    v.throttleActive = !step.braking;

    if (step.braking) {
      v.vx *= Math.max(0, 1 - 6 * dt);
      v.vy *= Math.max(0, 1 - 6 * dt);
      return;
    }

    if (v.skidding) {
      const targetVx = Math.cos(v.angle) * policeMaxSpd;
      const targetVy = Math.sin(v.angle) * policeMaxSpd;
      const blend = Math.min(1, 5.5 * dt);
      v.vx = v.vx * (1 - blend) + targetVx * blend;
      v.vy = v.vy * (1 - blend) + targetVy * blend;
      return;
    }

    v.vx = Math.cos(v.angle) * policeMaxSpd;
    v.vy = Math.sin(v.angle) * policeMaxSpd;
  }

  /**
   * 手配度 Lv.1 で未視認の警察車両を最後の犯行地点へ急行させ、到達後は周辺を減速捜索させる
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param dt - 経過時間（秒）
   */
  private steerPoliceInvestigateCrimeScene(v: VehicleActor, target: PlayerEntity, dt: number): void {
    const crimeX = target.lastCrimeX ?? target.x;
    const crimeY = target.lastCrimeY ?? target.y;
    const crimeDist = Math.hypot(crimeX - v.x, crimeY - v.y);
    if (v.aiDriver) v.aiDriver.state = 'pursuing';

    if (crimeDist > 12) {
      this.steerPoliceRushToCrimeScene(v, target.vehicleId, crimeX, crimeY, crimeDist, dt);
      return;
    }
    this.steerPoliceSearchAroundCrimeScene(v, target.vehicleId, crimeX, crimeY, dt);
  }

  /**
   * 最後の犯行地点へ急行する操舵を適用する
   * @param v - 警察車両
   * @param targetVehicleId - プレイヤー乗車車両ID（回避除外用）
   * @param crimeX - 犯行地点X座標
   * @param crimeY - 犯行地点Y座標
   * @param crimeDist - 犯行地点までの距離
   * @param dt - 経過時間（秒）
   */
  private steerPoliceRushToCrimeScene(
    v: VehicleActor,
    targetVehicleId: string | null,
    crimeX: number,
    crimeY: number,
    crimeDist: number,
    dt: number,
  ): void {
    if (this.steerPoliceAlongRoadTowardPoint(v, crimeX, crimeY, crimeDist, dt)) {
      return;
    }
    const rushSpeed = this.manager.getEffectiveMaxSpeed(v) * 0.85;
    const desired = Math.atan2(crimeY - v.y, crimeX - v.x);
    const diff = angleDiff(desired, v.angle);
    const hasAvoidMode = (v.aiDriver?.avoidanceMode ?? 'none') !== 'none';
    if (
      (hasAvoidMode || Math.abs(diff) <= 0.45) &&
      this.manager.trafficManager.tryObstacleAvoidance(v, dt, rushSpeed, targetVehicleId, false)
    ) {
      return;
    }
    steerNpcByFrontWheel(v, Math.max(-3.4 * dt, Math.min(3.4 * dt, diff * 3.5)), rushSpeed, dt);
    v.vx = Math.cos(v.angle) * rushSpeed;
    v.vy = Math.sin(v.angle) * rushSpeed;
    v.skidding = Math.abs(diff) > 0.45 && rushSpeed > 8.0;
    v.braking = false;
    v.handbraking = false;
    v.throttleActive = true;
  }

  /**
   * 犯行地点周辺を減速して旋回捜索する操舵を適用する
   * @param v - 警察車両
   * @param targetVehicleId - プレイヤー乗車車両ID（回避除外用）
   * @param crimeX - 犯行地点X座標
   * @param crimeY - 犯行地点Y座標
   * @param dt - 経過時間（秒）
   */
  private steerPoliceSearchAroundCrimeScene(
    v: VehicleActor,
    targetVehicleId: string | null,
    crimeX: number,
    crimeY: number,
    dt: number,
  ): void {
    const searchSeed = v.id.charCodeAt(v.id.length - 1) || 0;
    const searchAngle = this.world.elapsedSec * 0.45 + searchSeed;
    let aimX = crimeX + Math.cos(searchAngle) * 8.0;
    let aimY = crimeY + Math.sin(searchAngle) * 8.0;
    const aheadX = v.x + Math.cos(v.angle) * this.world.map.tileSize * 0.8;
    const aheadY = v.y + Math.sin(v.angle) * this.world.map.tileSize * 0.8;
    if (isRestrictedRoadArea(this.world.map, aheadX, aheadY)) {
      aimX = crimeX;
      aimY = crimeY;
    }

    const patrolSpeed = this.manager.getEffectiveMaxSpeed(v) * 0.35;
    const desired = Math.atan2(aimY - v.y, aimX - v.x);
    const diff = angleDiff(desired, v.angle);
    if (this.manager.trafficManager.tryObstacleAvoidance(v, dt, patrolSpeed, targetVehicleId, false)) {
      return;
    }
    steerNpcByFrontWheel(v, Math.max(-2.6 * dt, Math.min(2.6 * dt, diff * 3.0)), patrolSpeed, dt);
    v.vx = Math.cos(v.angle) * patrolSpeed;
    v.vy = Math.sin(v.angle) * patrolSpeed;
    v.skidding = false;
    v.braking = false;
    v.handbraking = false;
    v.throttleActive = true;
  }

  /**
   * 目標地点から一定距離以上離れている緊急走行中の警察車両を車道内に保ちつつ接近させる
   * @param v 警察車両
   * @param aimX 目標X座標
   * @param aimY 目標Y座標
   * @param dist 目標との距離
   * @param dt 経過時間（秒）
   * @returns 車道維持走行を適用した場合 true
   */
  private steerPoliceAlongRoadTowardPoint(
    v: VehicleActor,
    aimX: number,
    aimY: number,
    dist: number,
    dt: number,
  ): boolean {
    if (dist <= 28) return false;
    const net = this.world.laneNetwork;
    if (!net) return false;
    const aheadX = v.x + Math.cos(v.angle) * 10.0;
    const aheadY = v.y + Math.sin(v.angle) * 10.0;
    const tx = Math.floor(aheadX / this.world.map.tileSize);
    const ty = Math.floor(aheadY / this.world.map.tileSize);
    const idx = ty * this.world.map.width + tx;
    const isAheadRoad =
      tx >= 0 &&
      ty >= 0 &&
      tx < this.world.map.width &&
      ty < this.world.map.height &&
      this.world.map.tiles[idx] === TileType.ROAD;
    if (isAheadRoad) return false;

    const aimHeading = Math.atan2(aimY - v.y, aimX - v.x);
    const lane = snapToLane(net, v.x, v.y, aimHeading) ?? snapToLane(net, v.x, v.y);
    if (!lane) return false;
    const toLaneAngle = Math.atan2(lane.y - v.y, lane.x - v.x);
    const targetHeading = Math.hypot(lane.x - v.x, lane.y - v.y) > 2.5 ? toLaneAngle : lane.angle;
    const diff = angleDiff(targetHeading, v.angle);
    const spd = this.manager.getEffectiveMaxSpeed(v) * 0.8;
    steerNpcByFrontWheel(v, Math.max(-3.6 * dt, Math.min(3.6 * dt, diff * 3.5)), spd, dt);
    v.vx = Math.cos(v.angle) * spd;
    v.vy = Math.sin(v.angle) * spd;
    v.skidding = Math.abs(diff) > 0.45 && spd > 8.0;
    v.braking = false;
    v.throttleActive = true;
    return true;
  }

  /**
   * 追撃中の障害物回避が必要なら実行する
   * 概要: ボックスイン中や至近距離を除き、回避モードまたは正面障害物時に障害物回避を試行する
   * 理由: 回避判定の複合条件を分離し複雑度を下げるため
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param shouldBoxInFront - ボックスイン状態か
   * @param dist - ターゲット距離
   * @param diff - 目標角度差
   * @param policeMaxSpd - 最大追跡速度
   * @param dt - 経過時間（秒）
   * @returns 回避行動を実行した場合は true
   */
  private tryPursuitObstacleAvoidance(
    v: VehicleActor,
    target: PlayerEntity,
    shouldBoxInFront: boolean,
    dist: number,
    diff: number,
    policeMaxSpd: number,
    dt: number,
  ): boolean {
    if (shouldBoxInFront || dist <= 10) return false;
    const hasAvoidMode = (v.aiDriver?.avoidanceMode ?? 'none') !== 'none';
    if (!hasAvoidMode && Math.abs(diff) > 0.45) return false;
    const avoided = this.manager.trafficManager.tryObstacleAvoidance(v, dt, policeMaxSpd, target.vehicleId, false);
    if (v.aiDriver?.state === 'braking_stop') {
      v.aiDriver.state = 'pursuing';
    }
    return avoided;
  }

  /**
   * 徒歩の警官系NPCによるプレイヤー視認判定を更新する
   * @param spottedSet - 視認済みプレイヤーIDセット（更新される）
   */
  private updatePedestrianSpotting(spottedSet: Set<string>): void {
    const policeRoles = new Set<NpcPedRole>(['cop', 'swat_trooper', 'agent', 'soldier']);
    for (const ped of this.manager.pedestrians) {
      if (!ped.alive || !ped.targetId || !policeRoles.has(ped.role)) continue;
      const target = this.world.players.get(ped.targetId);
      if (!target?.alive || target.wantedLevel <= 0) continue;

      const d = Math.hypot(target.x - ped.x, target.y - ped.y);
      if (d < 28 && (d < 12 || hasLineOfSightInMap(this.world.map, ped.x, ped.y, target.x, target.y))) {
        spottedSet.add(target.id);
      }
    }
  }

  /**
   * 走行可能道路タイルの判定
   * 概要: ワールドマップ上で指定タイルが走行可能な道路であるか判定する
   * 理由: ロードブロック配置や警察車両のスポーン地点選定に用いるため
   * @param tx - タイルX座標
   * @param ty - タイルY座標
   * @returns 走行可能な道路タイルであれば true
   */
  private isDrivableRoadTile(tx: number, ty: number): boolean {
    return isDrivableRoadTile(this.world.map, tx, ty);
  }

  /**
   * ロードブロック警官の配置可能タイル判定
   * 概要: 指定タイルが中央分離帯・トンネル遮断を除いた道路または歩道タイルであるか判定する
   * 理由: 検問に配置する警官NPCが建物や水面上にスポーンするのを防ぐため
   * @param tx - タイルX座標
   * @param ty - タイルY座標
   * @returns 警官を配置可能なタイルであれば true
   */
  private isRoadblockPedTile(tx: number, ty: number): boolean {
    const { map } = this.world;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
    const idx = ty * map.width + tx;
    const tile = map.tiles[idx];
    if (tile !== TileType.ROAD && tile !== TileType.SIDEWALK) return false;
    if (map.medianTiles && map.medianTiles[idx] > 0) return false;
    if (map.tunnelBlockers && map.tunnelBlockers[idx] > 0) return false;
    return true;
  }

  /**
   * ロードブロック配置位置・角度の算出
   * 概要: プレイヤー進行方向前方の道路タイルを探索し、車線数に応じたロードブロック車両の配置座標と角度を算出する
   * 理由: 道路幅や進行軸に合わせて自然な検問バリケードを構築するため
   * @param p - 対象プレイヤーエンティティ
   * @param dirAngle - プレイヤーの進行方向角（ラジアン）
   * @returns ロードブロックの角度と車両配置座標リスト（配置不能時は null）
   */
  private resolveRoadblockPlacement(
    p: PlayerEntity,
    dirAngle: number,
  ): { rbAngle: number; vehiclePositions: Array<{ x: number; y: number }> } | null {
    const { map } = this.world;
    const ts = map.tileSize;
    const rbDist = PLAYER_VISIBILITY_RADIUS + 4;
    const targetX = Math.max(ts * 2, Math.min(map.width * ts - ts * 2, p.x + Math.cos(dirAngle) * rbDist));
    const targetY = Math.max(ts * 2, Math.min(map.height * ts - ts * 2, p.y + Math.sin(dirAngle) * rbDist));

    const chosenTile = this.findNearestRoadblockCenterTile(p, dirAngle, targetX, targetY);
    if (!chosenTile) return null;

    const isEastWestRoad = this.isEastWestRoadAtTile(chosenTile, dirAngle);
    const perpDx = isEastWestRoad ? 0 : 1;
    const perpDy = isEastWestRoad ? 1 : 0;
    const rbAngle = isEastWestRoad ? Math.PI / 2 : 0;

    const laneTiles = this.collectRoadblockLaneTiles(chosenTile, perpDx, perpDy, isEastWestRoad);
    const allLanesVisibleOut = laneTiles.every((t) =>
      this.world.isOutsideAllPlayersVisibility((t.tx + 0.5) * ts, (t.ty + 0.5) * ts),
    );
    if (!allLanesVisibleOut) return null;

    const vehiclePositions = this.buildRoadblockVehiclePositions(laneTiles, ts);
    return { rbAngle, vehiclePositions };
  }

  /**
   * ロードブロック配置の中心となる視界外道路タイルを探索する
   * 概要: 目標座標周辺を同心円状に走査し、最もスコアが良い走行可能道路タイルを返す
   * 理由: 多重ループ探索を分離し resolveRoadblockPlacement の複雑度を下げるため
   * @param p - 対象プレイヤー
   * @param dirAngle - 進行方向角
   * @param targetX - 目標X座標
   * @param targetY - 目標Y座標
   * @returns 中心タイル座標（見つからない場合は null）
   */
  private findNearestRoadblockCenterTile(
    p: PlayerEntity,
    dirAngle: number,
    targetX: number,
    targetY: number,
  ): { tx: number; ty: number } | null {
    const ts = this.world.map.tileSize;
    const targetTx = Math.floor(targetX / ts);
    const targetTy = Math.floor(targetY / ts);

    for (let r = 0; r <= 10; r++) {
      const bestAtRing = this.findBestRoadblockTileOnRing(p, dirAngle, targetX, targetY, targetTx, targetTy, r);
      if (bestAtRing) return { tx: bestAtRing.tx, ty: bestAtRing.ty };
    }
    return null;
  }

  /**
   * 指定半径リング上の最良ロードブロック候補タイルを探索する
   * 概要: チェビシェフ距離 r の外周タイルを走査し最良スコアのタイルを返す
   * 理由: リング走査とタイル評価を分離しネストと複雑度を下げるため
   * @param p - 対象プレイヤー
   * @param dirAngle - 進行方向角
   * @param targetX - 目標X座標
   * @param targetY - 目標Y座標
   * @param targetTx - 目標タイルX
   * @param targetTy - 目標タイルY
   * @param r - 走査半径
   * @returns リング上の最良タイル（見つからない場合は null）
   */
  private findBestRoadblockTileOnRing(
    p: PlayerEntity,
    dirAngle: number,
    targetX: number,
    targetY: number,
    targetTx: number,
    targetTy: number,
    r: number,
  ): { tx: number; ty: number; score: number } | null {
    let bestTile: { tx: number; ty: number; score: number } | null = null;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const candidate = this.evaluateRoadblockTileCandidate(
          p,
          dirAngle,
          targetX,
          targetY,
          targetTx + dx,
          targetTy + dy,
        );
        bestTile = this.pickBetterRoadblockCandidate(bestTile, candidate);
      }
    }
    return bestTile;
  }

  /**
   * 2つのロードブロック候補タイルからスコアが良い方を返す
   * 概要: 既存最良候補と新規候補のスコアを比較し、より小さいスコアを持つ候補を返す
   * 理由: 2重ループ内の比較分岐を分離し認知的複雑度を下げるため
   * @param current - 現在の最良候補
   * @param next - 新規候補
   * @returns より良い候補
   */
  private pickBetterRoadblockCandidate(
    current: { tx: number; ty: number; score: number } | null,
    next: { tx: number; ty: number; score: number } | null,
  ): { tx: number; ty: number; score: number } | null {
    if (!next) return current;
    if (!current || next.score < current.score) return next;
    return current;
  }

  /**
   * 1タイルのロードブロック配置適性を評価する
   * 概要: 走行可能かつ全プレイヤー視界外であれば目標距離と前方ペナルティからスコアを算出する
   * 理由: 多重ループ内の条件分岐を抽出し複雑度を下げるため
   * @param p - 対象プレイヤー
   * @param dirAngle - 進行方向角
   * @param targetX - 目標X座標
   * @param targetY - 目標Y座標
   * @param tx - 候補タイルX
   * @param ty - 候補タイルY
   * @returns 評価結果（不適格なら null）
   */
  private evaluateRoadblockTileCandidate(
    p: PlayerEntity,
    dirAngle: number,
    targetX: number,
    targetY: number,
    tx: number,
    ty: number,
  ): { tx: number; ty: number; score: number } | null {
    if (!this.isDrivableRoadTile(tx, ty)) return null;
    const ts = this.world.map.tileSize;
    const cx = (tx + 0.5) * ts;
    const cy = (ty + 0.5) * ts;
    if (!this.world.isOutsideAllPlayersVisibility(cx, cy)) return null;

    const distToTarget = Math.hypot(cx - targetX, cy - targetY);
    const forwardDot = (cx - p.x) * Math.cos(dirAngle) + (cy - p.y) * Math.sin(dirAngle);
    const penalty = forwardDot > 0 ? 0 : 20;
    return { tx, ty, score: distToTarget + penalty };
  }

  /**
   * 指定タイルの道路軸が東西方向か判定する
   * 概要: 道路矢印ビットマスクから東西/南北軸を判定し、判定不能時は進行方向角で決定する
   * 理由: ネスト三項演算子を排除し道路軸判定を明確にするため
   * @param chosenTile - 基準タイル座標
   * @param chosenTile.tx - 基準タイルのX座標
   * @param chosenTile.ty - 基準タイルのY座標
   * @param dirAngle - プレイヤー進行方向角
   * @returns 東西道路なら true
   */
  private isEastWestRoadAtTile(chosenTile: { tx: number; ty: number }, dirAngle: number): boolean {
    const { map } = this.world;
    const arrowMask = map.roadArrows[chosenTile.ty * map.width + chosenTile.tx] ?? 0;
    const hasEW = (arrowMask & (ROAD_ARROW_LEFT | ROAD_ARROW_RIGHT)) !== 0;
    const hasNS = (arrowMask & (ROAD_ARROW_UP | ROAD_ARROW_DOWN)) !== 0;
    if (hasEW && !hasNS) return true;
    if (!hasEW && hasNS) return false;
    return Math.abs(Math.cos(dirAngle)) >= Math.abs(Math.sin(dirAngle));
  }

  /**
   * 基準タイルから横断方向に連続する道路車線タイルを収集する
   * 概要: 道路を横断する両方向へ最大3タイルずつ走査し連続する車線タイルをソートして返す
   * 理由: 車線収集ループを分離し resolveRoadblockPlacement の複雑度を下げるため
   * @param chosenTile - 基準タイル座標
   * @param chosenTile.tx - 基準タイルのX座標
   * @param chosenTile.ty - 基準タイルのY座標
   * @param perpDx - 横断方向Xステップ
   * @param perpDy - 横断方向Yステップ
   * @param isEastWestRoad - 東西道路か
   * @returns ソート済み車線タイル座標配列
   */
  private collectRoadblockLaneTiles(
    chosenTile: { tx: number; ty: number },
    perpDx: number,
    perpDy: number,
    isEastWestRoad: boolean,
  ): Array<{ tx: number; ty: number }> {
    const laneTiles: Array<{ tx: number; ty: number }> = [{ tx: chosenTile.tx, ty: chosenTile.ty }];
    for (const sign of [-1, 1]) {
      for (let step = 1; step <= 3; step++) {
        const ntx = chosenTile.tx + perpDx * step * sign;
        const nty = chosenTile.ty + perpDy * step * sign;
        if (!this.isDrivableRoadTile(ntx, nty)) break;
        laneTiles.push({ tx: ntx, ty: nty });
      }
    }
    laneTiles.sort((a, b) => (isEastWestRoad ? a.ty - b.ty : a.tx - b.tx));
    return laneTiles;
  }

  /**
   * 車線タイル群からロードブロック車両の配置座標配列を構築する
   * 概要: 3車線以下は各車線中心、4車線以上は両端と中央の3台等間隔配置を返す
   * 理由: 配置計算を分離し resolveRoadblockPlacement を簡潔に保つため
   * @param laneTiles - 車線タイル配列
   * @param ts - タイルサイズ
   * @returns 車両配置座標配列
   */
  private buildRoadblockVehiclePositions(
    laneTiles: Array<{ tx: number; ty: number }>,
    ts: number,
  ): Array<{ x: number; y: number }> {
    const centers = laneTiles.map((t) => ({ x: (t.tx + 0.5) * ts, y: (t.ty + 0.5) * ts }));
    if (centers.length <= 3) return centers;
    // 両端の中点は補間係数を使わず平均で求める（係数 0 による除算で NaN 座標が生じる経路を作らないため）
    const first = centers[0];
    const last = centers[centers.length - 1];
    return [first, { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }, last];
  }
}
