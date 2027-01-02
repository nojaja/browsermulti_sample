import { isVehicleBurningOut } from '../../../../domain/vfx/vehicleDamageVfx';
import { POLICE_DESPAWN_DISTANCE } from '../../config/npcConfig';
import { PLAYER_VISIBILITY_RADIUS, WANTED_LEVELS } from '../../constants';
import type { VehicleCategory, WeaponId } from '../../GameTypes';
import { KillCause } from '../../rules/GameRules';
import type { VehicleActor } from '../../VehicleActor';
import type { INpcVehicleManager, IWorldState, PlayerEntity } from '../../WorldTypes';
import { type NpcDriverRole, type NpcPedRole, POLICE_PED_ROLES } from '../NpcTypes';
import { snapToLane } from '../traffic/lane/LaneDriving';
import { hasLineOfSightInMap, isRestrictedRoadArea, selectPoliceVehicleCategory } from './PoliceDispatchRules';
import { PolicePursuit, type PolicePursuitWorld } from './PolicePursuit';
import { assignPolicePursuitRoles, type PoliceRelativeMetrics } from './PolicePursuitTactics';
import { isRoadblockPedTile, resolveRoadblockPlacement } from './RoadblockPlacement';

/** {@link PoliceDispatchSystem} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type PoliceDispatchSystemWorld = Pick<
  IWorldState,
  | 'damagePlayer'
  | 'elapsedSec'
  | 'isOutsideAllPlayersVisibility'
  | 'laneNetwork'
  | 'map'
  | 'players'
  | 'rules'
  | 'vehicles'
> &
  PolicePursuitWorld;

export { hasLineOfSightInMap, isRestrictedRoadArea, selectPoliceVehicleCategory } from './PoliceDispatchRules';

/**
 * 手配度 Lv.1〜Lv.6 に応じた警察・SWAT・FBI・軍の派遣、追跡、ロードブロック配置、視認判定を担当するシステム。
 */
export class PoliceDispatchSystem {
  private readonly pursuit: PolicePursuit;

  /**
   * PoliceDispatchSystem インスタンスの初期化
   * 概要: ワールド状態とNPC車両マネージャーへの参照を保持して初期化する
   * 理由: 警察・軍車両のスポーンや追跡AI、歩行者警官の視認判定を行うため
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   */
  constructor(
    private readonly world: PoliceDispatchSystemWorld,
    private readonly manager: INpcVehicleManager,
  ) {
    this.pursuit = new PolicePursuit(world, manager);
  }
  readonly policeSpottingPlayer = new Map<string, boolean>();
  private roadblockSpawnedForLevel = new Map<string, number>();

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
    // v3 マップは車線の中心線上へ寄せてから可視範囲外を確かめる（車道限定のスポーン。npc_vehicle_ai.md §7.5）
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
    const placement = resolveRoadblockPlacement(this.world, p, dirAngle);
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
      if (!isRoadblockPedTile(this.world.map, ptx, pty)) return;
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
        // 炎上中の車両は操作できない（visual_update_daytime_tokyo.md §8.4）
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
      this.pursuit.steerPoliceInvestigateCrimeScene(v, target, dt);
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
    this.pursuit.steerPoliceVehiclePursuit(v, target, squad, metrics, dist, targetSpeed, dt);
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
   * 徒歩の警官系NPCによるプレイヤー視認判定を更新する
   * @param spottedSet - 視認済みプレイヤーIDセット（更新される）
   */
  private updatePedestrianSpotting(spottedSet: Set<string>): void {
    for (const ped of this.manager.pedestrians) {
      if (!ped.alive || !ped.targetId || !POLICE_PED_ROLES.has(ped.role)) continue;
      const target = this.world.players.get(ped.targetId);
      if (!target?.alive || target.wantedLevel <= 0) continue;

      const d = Math.hypot(target.x - ped.x, target.y - ped.y);
      if (d < 28 && (d < 12 || hasLineOfSightInMap(this.world.map, ped.x, ped.y, target.x, target.y))) {
        spottedSet.add(target.id);
      }
    }
  }
}
