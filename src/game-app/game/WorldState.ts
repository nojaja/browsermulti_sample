import { BIOME_NAMES, TileType } from '../../map/MapData';
import { InputAction, type PlayerInputState } from '../input/InputManager';
import { type CharacterActor, PlayerActor, type WeaponSlot } from './CharacterActor';
import { DESPAWN_DISTANCE } from './config/npcConfig';
import { PLAYER_CONFIG, WANTED_LEVELS } from './constants';
import { processWeaponSwitchInput, processWeaponFireInput } from './PlayerWeaponInput';
import { distanceToPopulationAnchor } from './PopulationAnchors';
import { KillCause } from './rules/GameRules';
import { PLAYER_CORPSE_DURATION_SEC } from './systems/combat/CombatSystem';
import { applyPlayerFootInput } from './systems/player/PlayerFootInput';
import {
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  computeVehiclePedestrianImpactDamage,
  getVehicleDamageStage,
  VEHICLE_WRECK_DURATION_SEC,
  type VehicleDamageStage,
  type VehicleObbContact,
  type VehicleObbObbCollision,
} from './systems/vehicle/VehiclePhysicsSystem';
import { RailVehicle, VehicleActor } from './VehicleActor';
import { VehiclePool } from './VehiclePool';
import type { PlayerEntity } from './WorldTypes';

export type { WorldStateOptions } from './WorldEntities';
import { WorldEntities } from './WorldEntities';

export type { WeaponSlot };

export type {
  BloodSparkEvent,
  CollisionAudioEvent,
  ExplosionEvent,
  FireZone,
  GuardEntity,
  HazardEntity,
  HudNoticeEvent,
  IWorldState,
  LightningArc,
  MeleeHitEvent,
  PickupAudioEvent,
  PickupEntity,
  PlayerCorpse,
  PlayerEntity,
  PlayerKillEvent,
  ProjectileEntity,
  ScorePopupCategory,
  ScorePopupEvent,
  ShotAudioEvent,
  SparkEvent,
  VehicleRunOverEvent,
  WaterJetEvent,
} from './WorldTypes';
export type { VehicleDamageStage, VehicleObbContact, VehicleObbObbCollision };
export {
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  computeVehiclePedestrianImpactDamage,
  getVehicleDamageStage,
  PLAYER_CORPSE_DURATION_SEC,
  RailVehicle,
  VEHICLE_WRECK_DURATION_SEC,
  VehicleActor,
  VehiclePool,
};

/** 操作していないときの入力（乗り降りの動作中に使う） */
const IDLE_INPUT: PlayerInputState = { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 };

/**
 * ゲーム全体の権威状態（各専門システムを統括するファサード）
 */
export class WorldState extends WorldEntities {
  /**
   * プレイヤー入力適用。
   * 指定プレイヤーの最新入力状態を保持し、次回のシミュレーションティックで使用する。
   * ネットワーク受信やローカル入力をワールド更新ループと疎結合にするため。
   * @param playerId 対象プレイヤーID
   * @param input 最新の入力状態
   */
  applyInput(playerId: string, input: PlayerInputState): void {
    if (this.players.get(playerId)?.loading) return;
    this.latestInputs.set(playerId, input);
  }

  /**
   * ティック単位イベント配列のクリア。
   * 1ティックごとに消費されるエフェクト・通知・ログ配列の長さを0にリセットする。
   * step() の初期化処理を切り出して可読性と認知的複雑度を改善するため実装している。
   */
  clearTickEvents(): void {
    this.recentExplosions.length = 0;
    this.recentMolotovImpacts.length = 0;
    this.recentSparks.length = 0;
    this.recentBloodSparks.length = 0;
    this.recentCollisions.length = 0;
    this.recentVehicleRunOvers.length = 0;
    this.recentShots.length = 0;
    this.recentMeleeHits.length = 0;
    this.recentPickups.length = 0;
    this.recentKills.length = 0;
    this.recentScorePopups.length = 0;
    this.recentHudNotices.length = 0;
    this.recentWantedIncreases.length = 0;
    this.activeLightningArcs.length = 0;
    this.recentWaterJets.length = 0;
    this.vehicleMissions.clearTickEvents();
  }

  /**
   * 感電フラグのティック開始時リセット。
   * 全プレイヤーおよび歩行者の isShockedThisTick を false に戻す。
   * 感電継続判定を正確に行う前処理として step() から分離している。
   */
  private resetShockedFlags(): void {
    for (const p of this.players.values()) {
      p.isShockedThisTick = false;
    }
    for (const ped of this.npcManager.pedestrians) {
      ped.isShockedThisTick = false;
    }
  }

  /**
   * 感電蓄積値のリセット処理。
   * 今ティックで感電しなかったエンティティの shockProgress を 0 に戻す。
   * step() の後処理を切り出して認知的複雑度を抑えるため実装している。
   */
  private clearExpiredShockProgress(): void {
    for (const p of this.players.values()) {
      if (!p.isShockedThisTick) p.shockProgress = 0;
    }
    for (const ped of this.npcManager.pedestrians) {
      if (!ped.isShockedThisTick) ped.shockProgress = 0;
    }
  }

  /**
   * プレイヤー・車両およびバイオーム進入更新。
   * BOT入力計算、全プレイヤー更新、車両更新、バイオーム遷移通知を実行する。
   * step() 内のループ群を整理し複雑度を低減するため切り出している。
   * @param dt 経過時間（秒）
   */
  /**
   * プレイヤーのバイオーム進入判定更新。
   * 生存中プレイヤーの現在バイオームが前回から変化した場合にHUD通知イベントを発行する。
   * updatePlayersAndVehicles の複雑度を下げるため分離している。
   */
  private updatePlayerBiomes(): void {
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      const biome = this.getBiomeAtWorld(p.x, p.y);
      if (this.lastPlayerBiome.get(p.id) !== biome) {
        this.lastPlayerBiome.set(p.id, biome);
        this.recentHudNotices.push({
          playerId: p.id,
          kind: 'biome',
          text: BIOME_NAMES[biome] ?? biome,
        });
      }
    }
  }

  /**
   * 車両の現在速度を乗車中のドライバーへ同期する。
   * スナップショットやリプレイ上で車両乗車中の速度が徒歩速度のまま残るのを防ぐため。
   * @param v 対象車両
   */
  private syncVehicleDriverVelocity(v: VehicleActor): void {
    if (!v.driverId) return;
    const driver = this.players.get(v.driverId);
    if (driver?.vehicleId !== v.id) return;
    driver.vx = v.vx;
    driver.vy = v.vy;
  }

  /**
   * プレイヤー・車両一括更新。
   * BOT入力の算出、全プレイヤーの行動更新、全車両の物理更新と残骸削除、バイオーム通知更新を実行する。
   * step() 内のプレイヤー・車両更新フェーズを切り出して可読性を保つため。
   * @param dt 経過時間（秒）
   */
  private updatePlayersAndVehicles(dt: number): void {
    this.botAi.beginTick();
    for (const p of this.players.values()) {
      if (p.isBot && p.alive) {
        this.latestInputs.set(p.id, this.botAi.computeBotInput(p, dt));
      }
    }

    for (const p of this.players.values()) {
      this.updatePlayer(p, dt);
    }

    for (const v of this.vehicles.values()) {
      this.vehiclePhysics.updateVehicle(v, dt);
      this.syncVehicleDriverVelocity(v);
      if (this.shouldDespawnExplodedVehicle(v)) {
        this.despawnVehicle(v.id);
      }
    }

    this.updatePlacedVehicleRespawns(dt);
    this.kickboardParking.step(dt);
    this.updatePlayerBiomes();
  }

  /**
   * 爆発済み黒焦げ車両のデスポーン判定。
   * 一定時間(wreckTimer <= 0)経過後、他の車両と同じデスポーン条件（全生存プレイヤーからDESPAWN_DISTANCE超、またはプレイヤー不在）を満たしたときのみ削除する。
   * @param v 判定対象の車両エンティティ
   * @returns デスポーンすべき場合は true
   */
  private shouldDespawnExplodedVehicle(v: VehicleActor): boolean {
    if (!v.exploded || v.wreckTimer > 0) return false;
    return distanceToPopulationAnchor(this, v.x, v.y) > DESPAWN_DISTANCE;
  }

  /**
   * ワールドシミュレーション1ティック更新。
   * 各種イベントのリセット後、プレイヤー・車両・NPC・戦闘・衝突解決・ルール進行を順次更新する。
   * 固定タイムステップでワールド全体の状態を整合性を保って進めるため。
   * @param dt 経過時間（秒）
   */
  step(dt: number): void {
    if (this.rules.isFinished()) return;
    this.elapsedSec += dt;
    this.clearTickEvents();
    this.resetShockedFlags();

    this.updatePlayersAndVehicles(dt);

    this.vehiclePhysics.resolveVehicleCollisions();
    this.npcManager.step(dt);
    if (!this.tutorial?.isEnabled()) {
      this.vehicleMissions.step(dt);
    }
    this.npcManager.updatePoliceAndMilitary(dt);
    this.combat.updateGuards(dt);
    this.resolveActorCollisions();
    this.combat.updateHazards(dt);
    this.combat.updateFireZones(dt);
    this.combat.updateProjectiles(dt);
    this.combat.updatePickups(dt);
    this.vehiclePhysics.updateTrain(dt);
    this.combat.updatePlayerCorpses(dt);

    this.clearExpiredShockProgress();

    this.combat.updateBurningEntities(dt);

    if (this.tutorial?.isEnabled()) {
      const localHuman = Array.from(this.players.values()).find((p) => !p.isBot);
      this.tutorial.step(dt, localHuman);
    }

    this.rules.tick(dt);
  }

  /**
   * 帯電接触ダメージ判定。
   * ElectroFingers 効果中のプレイヤーが近接する他プレイヤーへ感電ダメージ・スタンを与える。
   * updatePlayer の状態異常処理を分離するため切り出している。
   * @param p 帯電中のプレイヤー
   */
  private applyElectroFingersContact(p: PlayerEntity): void {
    if (p.electroTimer <= 0 || p.electroCooldown > 0 || p.vehicleId !== null) return;
    for (const other of this.players.values()) {
      if (other.id === p.id || !other.alive || other.vehicleId !== null) continue;
      if (Math.hypot(other.x - p.x, other.y - p.y) <= 1.2) {
        this.damagePlayer(other.id, 50, p.id, KillCause.WEAPON, 'electro_gun');
        other.stunTimer = 1.5;
        p.electroCooldown = 1.0;
        break;
      }
    }
  }

  /**
   * 手配度★1自然減衰タイマー更新。
   * 警察から視認されていない場合に冷却タイマーを進め、閾値到達で手配度を解除する。
   * updatePlayer の状態更新を分割して複雑度を抑えるため切り出している。
   * @param p 対象プレイヤー
   * @param dt 経過時間（秒）
   */
  private updateWantedCooldown(p: PlayerEntity, dt: number): void {
    if (p.wantedLevel !== 1) return;
    const spec = WANTED_LEVELS[0];
    const isSpotted = this.npcManager.policeSpottingPlayer.get(p.id) ?? false;
    if (isSpotted) {
      p.wantedCooldownTimer = 0;
      return;
    }
    p.wantedCooldownTimer += dt;
    if (p.wantedCooldownTimer >= spec.cooldownSec) {
      this.clearWantedLevel(p.id);
    }
  }

  /**
   * 塗装・修理ショップ利用判定。
   * 緊急車両以外の車両でショップ範囲内に進入し、資金が十分な場合に修理と手配度解除を行う。
   * 運転更新処理のネストを浅く保つため切り出している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   */
  private tryUsePaintShop(p: PlayerEntity, v: VehicleActor): void {
    const isEmergency = ['police', 'ambulance', 'firetruck', 'swat'].includes(v.category);
    if (isEmergency || p.score < 1000) return;

    for (const shop of this.map.paintShops) {
      if (Math.hypot(v.x - shop.x, v.y - shop.y) < 4.5 && (p.wantedLevel > 0 || v.hp < v.maxHp)) {
        p.score -= 1000;
        v.hp = v.maxHp;
        v.burnTimer = 0;
        v.isSmoking = false;
        v.isBurning = false;
        this.clearWantedLevel(p.id);
        return;
      }
    }
  }

  /**
   * 乗車中プレイヤーの運転・状態同期処理。
   * 車両が消滅・奪取された場合の降車復旧と、運転時の座標同期・救急回復・塗装ショップ判定を行う。
   * updatePlayer の乗車ブランチを分離するため切り出している。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   * @returns 乗車状態が継続し以降の徒歩処理をスキップする場合は true
   */
  private processVehicleDriving(p: PlayerEntity, input: PlayerInputState, dt: number): boolean {
    if (!p.vehicleId) return false;
    const v = this.vehicles.get(p.vehicleId);
    if (!v || v.exploded) {
      p.vehicleId = null;
      p.pendingExit = false;
      return false;
    }
    if (v.driverId !== p.id) {
      // 他のドライバーに運転権が移った場合は車内に取り残されないよう安全に降車させる
      this.vehiclePhysics.placePlayerOutsideVehicle(p, v);
      p.vehicleId = null;
      p.pendingExit = false;
      return false;
    }

    this.vehiclePhysics.driveVehicle(p, v, input, dt);
    const eastLimit = this.tutorial?.isEnabled() && !p.isBot ? this.tutorial.getEastBarrierX() : null;
    if (eastLimit !== null && v.x > eastLimit) {
      v.x = eastLimit;
      if (v.vx > 0) v.vx = 0;
    }
    // 乗車中の自機は車両と同じ位置・高さに置く（高さを合わせないと、坂を上った車内で自機が地面に埋まり、
    // X-Ray シルエットや See-Through の遮蔽判定が地面に反応する）
    p.x = v.x;
    p.y = v.y;
    p.z = v.z;
    p.vx = v.vx;
    p.vy = v.vy;
    p.angle = v.angle;

    if (v.category === 'ambulance') {
      p.hp = Math.min(PLAYER_CONFIG.maxHp, p.hp + 5 * dt);
    }
    this.tryUsePaintShop(p, v);
    return true;
  }

  /**
   * 車両乗降エッジ入力処理。
   * ENTER_EXIT キーの立ち上がりを検出し、乗車中なら降車、徒歩なら最寄り車両への乗車を試みる。
   * updatePlayer の乗降分岐を切り出して認知的複雑度を下げるため実装している。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   */
  private processVehicleEnterExitInput(p: PlayerEntity, input: PlayerInputState): void {
    const enterPressed = (input.actions & InputAction.ENTER_EXIT) !== 0;
    if (enterPressed && !p.lastEnterExitPressed) {
      this.vehiclePhysics.beginEnterOrExit(p);
    }
    p.lastEnterExitPressed = enterPressed;
  }

  /**
   * 乗り降りの動作中のプレイヤー更新（player_controls.md §5.5）。
   * 動作中は移動・射撃の操作を受け付けない。車から離れて立ち直る段階だけは、移動操作で切り上げられる。
   * @param p 対象プレイヤー
   * @param dt 経過時間（秒）
   * @returns 動作中のため以降の通常更新を行わない場合は true
   */
  private processBoarding(p: PlayerEntity, dt: number): boolean {
    if (!p.boarding) return false;
    const input = this.latestInputs.get(p.id) ?? IDLE_INPUT;
    if (p.boarding.phase === 'settle' && Math.hypot(input.moveX, input.moveY) > 0.1) {
      p.boarding = null;
      return false;
    }
    p.lastEnterExitPressed = (input.actions & InputAction.ENTER_EXIT) !== 0;
    if (!this.vehiclePhysics.stepPlayerBoarding(p, dt)) return false;
    this.updateWantedCooldown(p, dt);
    // 扉を開けきるまでは運転者のまま、操作なしで惰性走行する
    this.processVehicleDriving(p, IDLE_INPUT, dt);
    return true;
  }

  /**
   * 現在地の標高をもとに徒歩入力を反映し、衝突とマップ境界を考慮して移動する。
   * @param p 対象プレイヤー
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   */
  private processFootMovement(p: PlayerEntity, input: PlayerInputState, dt: number): void {
    applyPlayerFootInput(p, input, this.getGroundElevationAt(p.x, p.y, p.z), dt);
    this.moveActorOnFoot(p, p.vx * dt, p.vy * dt);
    this.clampActorToPlayableBounds(p);
  }

  /**
   * プレイヤー位置がプレイ可能境界外・立入禁止の範囲へ出ないようクランプする
   * @param actor 対象プレイヤー
   */
  private clampActorToPlayableBounds(actor: CharacterActor): void {
    const push = this.map.barriers?.pushOut(actor.x, actor.y, actor.radius);
    if (push) [actor.x, actor.y] = [push.x, push.y];
    const eastLimit = this.tutorial?.isEnabled() ? this.tutorial.getEastBarrierX() : null;
    if (eastLimit !== null && actor instanceof PlayerActor && !actor.isBot && actor.x > eastLimit) {
      actor.x = eastLimit;
    }
    const pb = this.map.playableBounds;
    if (!pb?.hasBorder) return;
    actor.x = Math.max(pb.minX + actor.radius, Math.min(pb.maxX - actor.radius, actor.x));
    actor.y = Math.max(pb.minY + actor.radius, Math.min(pb.maxY - actor.radius, actor.y));
  }

  /**
   * 吹っ飛び中の死亡プレイヤー位置・角度を最新の死体レコードへ反映する。
   * 空中吹っ飛び後に着地した位置へリスポーン後の死体を一致させるため。
   * @param p 対象プレイヤー
   */
  private syncLatestPlayerCorpseTransform(p: PlayerEntity): void {
    for (let i = this.playerCorpses.length - 1; i >= 0; i--) {
      const corpse = this.playerCorpses[i];
      if (corpse.playerId === p.id) {
        corpse.x = p.x;
        corpse.y = p.y;
        corpse.z = p.z;
        corpse.angle = p.angle;
        return;
      }
    }
  }

  /**
   * キャラクターアクターの空中放物線物理を1ステップ進める共通ヘルパー。
   * jscpd 重複回避のため updateDeadPlayer と updatePendingExplosionPlayer で共用する。
   * @param actor 対象キャラクターアクター
   * @param dt 経過時間（秒）
   * @returns 空中で移動または落下処理が進行した場合は true
   */
  private stepActorAirborneCorpse(actor: CharacterActor, dt: number): boolean {
    return actor.stepAirborneCorpsePhysics(
      dt,
      (x, y) => this.getGroundElevationAt(x, y, actor.z),
      (x, y, r) => this.getVehicleTopAtPoint(x, y, r),
      (dx, dy) => {
        this.moveActorOnFoot(actor, dx, dy);
      },
    );
  }

  /**
   * 死亡中プレイヤーのリスポーン待機および空中吹っ飛び物理更新。
   * updatePlayer の認知的複雑度を10以下に抑えるため分離している。
   * @param p 死亡中のプレイヤーエンティティ
   * @param dt 経過時間（秒）
   */
  private updateDeadPlayer(p: PlayerEntity, dt: number): void {
    // 逮捕で引きずり出されている間は、その動作の位置に従う
    const dragged = p.boarding !== null && this.vehiclePhysics.stepPlayerBoarding(p, dt);
    if (!dragged && this.stepActorAirborneCorpse(p, dt)) {
      this.syncLatestPlayerCorpseTransform(p);
    }
    p.respawnTimer -= dt;
    if (p.respawnTimer <= 0) {
      if (this.tutorial?.isEnabled() && !p.isBot) {
        this.tutorial.restartFromPreviousStep(p);
      } else {
        this.combat.respawnPlayer(p);
      }
    }
  }

  /**
   * 爆心吹っ飛び中プレイヤーの空中物理更新および着地時即死確定処理。
   * updatePlayer の認知的複雑度を10以下に抑えるため分離している。
   * @param p 吹っ飛び中のプレイヤーエンティティ
   * @param dt 経過時間（秒）
   */
  private updatePendingExplosionPlayer(p: PlayerEntity, dt: number): void {
    this.stepActorAirborneCorpse(p, dt);
    const groundZ = this.getGroundElevationAt(p.x, p.y, p.z);
    const roofZ = this.getVehicleTopAtPoint(p.x, p.y, Math.max(0.1, p.radius - 0.05));
    const landedOnSupport = p.vz === 0 && (p.z <= groundZ + 0.01 || (roofZ !== null && p.z <= roofZ + 0.05));
    const isSubmerged = p.isWaterSubmerged(groundZ, this.getTileAtWorld(p.x, p.y) === TileType.WATER);
    if (landedOnSupport || isSubmerged) {
      this.combat.finalizePendingExplosionKill(p);
    }
  }

  /**
   * 気絶中のプレイヤーをその場に止め、気絶の残り時間を進める。
   * @param p 対象プレイヤーエンティティ
   * @param dt 経過時間（秒）
   */
  private updateStunnedPlayer(p: PlayerEntity, dt: number): void {
    p.stunTimer = Math.max(0, p.stunTimer - dt);
    p.vx = 0;
    p.vy = 0;
    if (p.stunTimer === 0) {
      p.stunCooldown = 1.5;
    }
  }

  /**
   * 個別プレイヤー更新。
   * リスポーン待機、各種タイマー減算、スタン処理、入力に基づく移動・乗降・射撃・水没判定を実行する。
   * プレイヤーごとの1ティック分の状態遷移を完結させるため。
   * @param p 対象プレイヤーエンティティ
   * @param dt 経過時間（秒）
   */
  private updatePlayer(p: PlayerEntity, dt: number): void {
    if (!p.alive) {
      this.updateDeadPlayer(p, dt);
      return;
    }
    if (p.pendingExplosionKill) {
      this.updatePendingExplosionPlayer(p, dt);
      return;
    }

    p.tickTimers(dt);
    this.applyElectroFingersContact(p);

    if (this.processBoarding(p, dt)) return;

    if (p.stunTimer > 0) {
      this.updateStunnedPlayer(p, dt);
      return;
    }

    this.updateWantedCooldown(p, dt);

    const input = this.latestInputs.get(p.id);
    if (!input) return;

    processWeaponSwitchInput(p, input);
    this.processVehicleEnterExitInput(p, input);
    // 徒歩から乗る動作を始めた
    if (p.boarding && !p.vehicleId) return;

    if (this.processVehicleDriving(p, input, dt)) {
      return;
    }

    this.processFootMovement(p, input, dt);

    // Z軸放物線運動＆地形高度追従
    const groundZ = p.updateZPhysics(
      dt,
      (x, y) => this.getGroundElevationAt(x, y, p.z),
      (x, y, r) => this.getVehicleTopAtPoint(x, y, r),
    );

    if (p.isWaterSubmerged(groundZ, this.getTileAtWorld(p.x, p.y) === TileType.WATER)) {
      this.damagePlayer(p.id, 999, null, KillCause.SUICIDE_OR_COP, 'water');
      return;
    }

    processWeaponFireInput(p, input, dt, this.combat);
  }
}
