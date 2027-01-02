import type { BiomeSpawnConfig, HansyaZone, MapZone } from '../../../map/MapData';
import { PEDESTRIAN_CORPSE_DURATION_SEC } from '../config/npcConfig';
import type { VehicleCategory, WeaponId } from '../GameTypes';
import type { VehicleActor } from '../VehicleActor';
import type { NpcPedestrian } from '../WorldTypes';
import { HansyaSystem, type HansyaSystemWorld } from './HansyaSystem';
import type { NpcDriverRole, NpcPedRole, ThreatReactionMode, ThreatSearchMode } from './NpcTypes';
import { NpcPedestrianManager, type NpcPedestrianManagerWorld } from './pedestrian/NpcPedestrianManager';
import { ScrambleCrowdSystem, type ScrambleCrowdWorld } from './pedestrian/ScrambleCrowd';
import { PoliceDispatchSystem, type PoliceDispatchSystemWorld } from './police/PoliceDispatchSystem';
import {
  EmergencyServiceManager,
  type EmergencyServiceManagerWorld,
} from './traffic/emergency/EmergencyServiceManager';
import { NpcTrafficManager, type NpcTrafficManagerWorld } from './traffic/NpcTrafficManager';

/** {@link NpcVehicleManager} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type NpcVehicleManagerWorld = EmergencyServiceManagerWorld &
  HansyaSystemWorld &
  NpcPedestrianManagerWorld &
  NpcTrafficManagerWorld &
  PoliceDispatchSystemWorld &
  ScrambleCrowdWorld;

export { PEDESTRIAN_CORPSE_DURATION_SEC };

/**
 * NPC 車両・歩行者・警察/軍・緊急車両・反社勢を統括するファサードクラス。
 */
export class NpcVehicleManager {
  readonly hansyaSystem: HansyaSystem;
  readonly emergencyManager: EmergencyServiceManager;
  readonly policeSystem: PoliceDispatchSystem;
  readonly pedManager: NpcPedestrianManager;
  readonly trafficManager: NpcTrafficManager;
  /** スクランブル交差点の群衆の波（visual_update_daytime_tokyo.md §9.3） */
  readonly scrambleCrowd: ScrambleCrowdSystem;

  private seq = 1;

  /**
   * NpcVehicleManager インスタンスの初期化
   * 概要: 各種サブマネージャー（反社勢・緊急車両・警察・歩行者・交通）を生成して統括する
   * 理由: 外部から単一のファサード経由でNPC関連のすべての機能へアクセスできるようにするため
   * @param world - ワールド状態
   */
  constructor(world: NpcVehicleManagerWorld) {
    this.hansyaSystem = new HansyaSystem(world);
    this.emergencyManager = new EmergencyServiceManager(world, this);
    this.policeSystem = new PoliceDispatchSystem(world, this);
    this.pedManager = new NpcPedestrianManager(world, this);
    this.trafficManager = new NpcTrafficManager(world, this);
    this.scrambleCrowd = new ScrambleCrowdSystem(world, this);
  }

  /**
   * 管理中歩行者リストの取得
   * 概要: NpcPedestrianManager が保持している歩行者エンティティ配列を返す
   * 理由: 外部モジュールやサブシステムから歩行者一覧を直接参照できるようにするため
   * @returns 歩行者エンティティの配列
   */
  get pedestrians(): NpcPedestrian[] {
    return this.pedManager.pedestrians;
  }

  /**
   * 警察によるプレイヤー視認状態マップの取得
   * 概要: PoliceDispatchSystem が管理するプレイヤーごとの警察視認フラグマップを返す
   * 理由: UI表示や手配度クールダウン判定で警察の視認状況を参照するため
   * @returns プレイヤーIDをキーとした視認状態マップ
   */
  get policeSpottingPlayer(): Map<string, boolean> {
    return this.policeSystem.policeSpottingPlayer;
  }

  /**
   * 通し番号の払い出し
   * 概要: 現在のシーケンス番号を返し、内部カウンタを1インクリメントする
   * 理由: サブマネージャー間で一意なNPC・車両IDを生成するため
   * @returns 払い出されたシーケンス番号
   */
  allocateSeq(): number {
    return this.seq++;
  }

  /**
   * 次回払い出しシーケンス番号の参照
   * 概要: 現在のシーケンス番号をインクリメントせずに返す
   * 理由: ID生成状態の確認やデバッグ用途で現在値を参照するため
   * @returns 現在のシーケンス番号
   */
  peekSeq(): number {
    return this.seq;
  }

  /**
   * 歩行者NPCのスポーン
   * 概要: 指定ロール・座標・反社勢ID・武器で歩行者NPCを生成し登録する
   * 理由: ファサード経由で統一された歩行者生成インターフェースを提供するため
   * @param role - 歩行者ロール
   * @param x - スポーンX座標
   * @param y - スポーンY座標
   * @param hansyaId - 所属反社勢ID（任意）
   * @param weaponId - 初期装備武器ID
   * @returns 生成された歩行者エンティティ
   */
  spawnPedestrian(
    role: NpcPedRole,
    x: number,
    y: number,
    hansyaId?: string,
    weaponId: WeaponId = 'fist',
  ): NpcPedestrian {
    return this.pedManager.spawnPedestrian(role, x, y, hansyaId, weaponId);
  }

  /**
   * 歩行者NPCへのダメージ適用
   * 概要: 指定した歩行者NPCにダメージを与え、攻撃者に応じた反応や死亡処理を行う
   * 理由: 歩行者への攻撃処理を NpcPedestrianManager へ委譲するため
   * @param ped - 対象歩行者エンティティ
   * @param amount - ダメージ量
   * @param attackerId - 攻撃者ID（任意）
   */
  damagePedestrian(ped: NpcPedestrian, amount: number, attackerId: string | null = null): void {
    this.pedManager.damagePedestrian(ped, amount, attackerId);
  }

  /**
   * 歩行者NPCの即死・死亡処理
   * 概要: 指定した歩行者NPCを死亡状態にし、死体残存タイマーを設定する
   * 理由: 車両衝突や致命傷時の死亡処理を一元化するため
   * @param ped - 対象歩行者エンティティ
   * @param corpseDurationSec - 死体が残存する秒数
   */
  killPedestrian(ped: NpcPedestrian, corpseDurationSec = PEDESTRIAN_CORPSE_DURATION_SEC): void {
    this.pedManager.killPedestrian(ped, corpseDurationSec);
  }

  /**
   * 反社勢友好度の取得
   * 概要: 指定プレイヤーに対する対象反社勢の友好度を返す
   * 理由: HansyaSystem への問い合わせをファサード経由で提供するため
   * @param playerId - プレイヤーID
   * @param hansyaId - 反社勢ID
   * @returns 友好度（-100〜+100）
   */
  getRespect(playerId: string, hansyaId: string): number {
    return this.hansyaSystem.getRespect(playerId, hansyaId);
  }

  /**
   * 反社勢友好度の設定
   * 概要: 指定プレイヤーに対する対象反社勢の友好度を更新する
   * 理由: HansyaSystem の友好度変更をファサード経由で提供するため
   * @param playerId - プレイヤーID
   * @param hansyaId - 反社勢ID
   * @param value - 設定する友好度
   */
  setRespect(playerId: string, hansyaId: string, value: number): void {
    this.hansyaSystem.setRespect(playerId, hansyaId, value);
  }

  /**
   * 指定座標のマップゾーン取得
   * 概要: 指定座標が含まれるマップゾーン情報を返す
   * 理由: ゾーンに応じた交通・歩行者スポーン制御を外部からも参照可能にするため
   * @param x - X座標
   * @param y - Y座標
   * @returns 該当マップゾーン（範囲外の場合は null）
   */
  getMapZoneAt(x: number, y: number): MapZone | null {
    return this.trafficManager.getMapZoneAt(x, y);
  }

  /**
   * 指定座標の反社勢ゾーン取得
   * 概要: 指定座標が含まれる反社勢ゾーン情報を返す
   * 理由: 縄張り判定をファサード経由で提供するため
   * @param x - X座標
   * @param y - Y座標
   * @returns 該当反社勢ゾーン（範囲外の場合は null）
   */
  getHansyaZoneAt(x: number, y: number): HansyaZone | null {
    return this.hansyaSystem.getHansyaZoneAt(x, y);
  }

  /**
   * ゾーンに応じた車両カテゴリの抽選
   * 概要: マップゾーンと乱数値に基づいてスポーンさせる車両カテゴリを決定する
   * 理由: 地域特性に応じた車両出現確率ロジックをファサードから利用可能にするため
   * @param zone - マップゾーン（null の場合はデフォルト）
   * @param roll - 0〜1の乱数値
   * @returns 抽選された車両カテゴリ
   */
  pickCategoryForZone(zone: MapZone | null, roll: number): VehicleCategory {
    return this.trafficManager.pickCategoryForZone(zone, roll);
  }

  /**
   * スポーンサイクルごとの試行回数算出
   * 概要: 密度・上限・サイクル番号から今回のスポーン試行回数を計算する
   * 理由: スポーン負荷分散ロジックをテストや外部から参照可能にするため
   * @param density - 目標密度係数
   * @param maxPerCycle - 1サイクルあたりの最大試行回数
   * @param cycleIndex - 現在のサイクル番号
   * @returns スポーン試行回数
   */
  getSpawnAttemptsForCycle(density: number, maxPerCycle: number, cycleIndex: number): number {
    return this.trafficManager.getSpawnAttemptsForCycle(density, maxPerCycle, cycleIndex);
  }

  /**
   * ゾーンに応じた歩行者ロールの抽選
   * 概要: マップゾーンと乱数値に基づいてスポーンさせる歩行者ロールを決定する
   * 理由: 地域特性に応じた歩行者出現確率ロジックをファサードから利用可能にするため
   * @param zone - マップゾーン（null の場合はデフォルト）
   * @param roll - 0〜1の乱数値
   * @param biomeSpawn - バイオームスポーン設定（任意）
   * @returns 抽選された歩行者ロール
   */
  pickPedRoleForZone(zone: MapZone | null, roll: number, biomeSpawn?: BiomeSpawnConfig): NpcPedRole {
    return this.pedManager.pickPedRoleForZone(zone, roll, biomeSpawn);
  }

  /**
   * NPC車両のスポーン
   * 概要: 指定カテゴリ・位置・向き・ドライバーロールでNPC車両を生成しワールドへ追加する
   * 理由: 交通・警察・緊急車両などすべてのNPC車両生成窓口を統一するため
   * @param category - 車両カテゴリ
   * @param x - スポーンX座標
   * @param y - スポーンY座標
   * @param angle - 初期向き（ラジアン）
   * @param roleOverride - ドライバーロールの明示指定（任意）
   * @param placeOnLane - 最寄りの車線の上へ寄せるか（既定 true。ロードブロックは false）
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
    return this.trafficManager.spawnNpcVehicle(category, x, y, angle, roleOverride, placeOnLane);
  }

  /**
   * 車両の実効最高速度の取得
   * 概要: 車両種別やAI状態・制限設定を加味した実効最高速度を返す
   * 理由: 物理更新や追従制御で統一された速度上限を参照するため
   * @param v - 対象車両エンティティ
   * @returns 実効最高速度
   */
  getEffectiveMaxSpeed(v: VehicleActor): number {
    return this.trafficManager.getEffectiveMaxSpeed(v);
  }

  /**
   * 危険イベントの通知
   * 概要: 銃声・爆発・火災などの危険イベントを周辺のNPC車両および歩行者へ伝播する
   * 理由: パニック逃走や緊急車両の出動トリガーを統合的に処理するため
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
    this.trafficManager.notifyDangerEvent(x, y, kind, sourceId, onDeck);
    if (onDeck) return;
    // 周りの市民も逃げ出す（npc_vehicle_ai.md §7.6）
    this.pedManager.alertPedestriansToDanger(x, y);
  }

  /**
   * カージャック発生時の処理
   * 概要: NPC車両が奪取された際のAIドライバー降車・敵対/逃走・手配反応を処理する
   * 理由: 車両乗っ取りイベントを NpcTrafficManager へ委譲するため
   * @param v - 奪取された車両エンティティ
   * @param thiefId - 奪取したプレイヤーID
   */
  handleCarjack(v: VehicleActor, thiefId: string): void {
    this.trafficManager.handleCarjack(v, thiefId);
  }

  /**
   * 衝突されたオープン車両（電動キックボード等）から NPC の乗員を降ろす
   * @param v - 乗員が乗っていた車両
   */
  knockOffRider(v: VehicleActor): void {
    this.trafficManager.knockOffRider(v);
  }

  /**
   * 車両爆発時の後処理
   * 概要: NPC車両が爆発した際のAIドライバー排除や周辺への危険通知を行う
   * 理由: 爆発によるNPC状態遷移を一元管理するため
   * @param v - 爆発した車両エンティティ
   */
  handleVehicleExploded(v: VehicleActor): void {
    this.trafficManager.handleVehicleExploded(v);
  }

  /**
   * NPCシステムの1フレーム更新
   * 概要: 緊急出動クールダウン、交通AI、歩行者AI、車両対歩行者衝突判定を順次実行する
   * 理由: ゲームループの毎ステップで全NPCのシミュレーションを同期進行させるため
   * @param dt - 経過時間（秒）
   */
  step(dt: number): void {
    this.emergencyManager.tickCooldown(dt);
    this.trafficManager.stepTraffic(dt);
    this.scrambleCrowd.update(dt);
    this.pedManager.updatePedestrians(dt);
    this.pedManager.checkVehiclePedestrianCollisions();
  }

  /**
   * 警察・軍隊システムの更新
   * 概要: 手配度に応じたパトカー・軍用車両の追跡、展開、視認判定を更新する
   * 理由: PoliceDispatchSystem のフレーム更新をファサード経由で呼び出すため
   * @param dt - 経過時間（秒）
   */
  updatePoliceAndMilitary(dt: number): void {
    this.policeSystem.updatePoliceAndMilitary(dt);
  }

  /**
   * 緊急車両のスポーンと出動
   * 概要: 指定座標へ向かう救急車または消防車を出動させる
   * 理由: 緊急車両派遣APIをファサード経由で提供するため
   * @param kind - 緊急車両種別（'ambulance' | 'firetruck'）
   * @param targetX - 現場X座標
   * @param targetY - 現場Y座標
   * @returns 出動させた車両エンティティ（条件を満たさない場合は null）
   */
  dispatchEmergencyVehicle(kind: 'ambulance' | 'firetruck', targetX: number, targetY: number): VehicleActor | null {
    return this.emergencyManager.dispatchEmergencyVehicle(kind, targetX, targetY);
  }

  // --- エンジン側のNPC運転・行動AI制御コマンド群 ---

  /**
   * 指定座標への車両移動命令
   * 概要: 指定車両のAIドライバーに目標座標へ運転移動するミッションを設定する
   * 理由: スクリプトやミッション制御からNPC車両を目的地へ誘導するため
   * @param vehicleId - 対象車両ID
   * @param x - 目標X座標
   * @param y - 目標Y座標
   */
  gotoAreaInCar(vehicleId: string, x: number, y: number): void {
    this.trafficManager.gotoAreaInCar(vehicleId, x, y);
  }

  /**
   * 対象車両への追従命令
   * 概要: 指定車両のAIドライバーに別車両を追尾するミッションを設定する
   * 理由: チェイスや護衛などの追従行動を外部から指示できるようにするため
   * @param vehicleId - 追従する車両ID
   * @param targetVehicleId - 追従対象の車両ID
   */
  followCarInCar(vehicleId: string, targetVehicleId: string): void {
    this.trafficManager.followCarInCar(vehicleId, targetVehicleId);
  }

  /**
   * 車内待機フラグの設定
   * 概要: AIドライバーが車両から降りずに車内に留まるかどうかを設定する
   * 理由: 攻撃や事故時でもドライバーを降車させないミッション制御に対応するため
   * @param vehicleId - 対象車両ID
   * @param stay - 車内に留める場合は true
   */
  setCharToStayInCar(vehicleId: string, stay: boolean): void {
    this.trafficManager.setCharToStayInCar(vehicleId, stay);
  }

  /**
   * 攻撃的運転フラグの設定
   * 概要: AIドライバーが信号や停止線を無視して攻撃的に運転するか設定する
   * 理由: 追跡や逃走シーンで交通法規を無視した走行をさせるため
   * @param vehicleId - 対象車両ID
   * @param aggression - 攻撃的運転を有効にする場合は true
   */
  setCharDriveAggression(vehicleId: string, aggression: boolean): void {
    this.trafficManager.setCharDriveAggression(vehicleId, aggression);
  }

  /**
   * AI運転の最高速度上限設定
   * 概要: 指定車両のAI運転時の最高速度を上書き設定（または解除）する
   * 理由: 護衛やパレードなど速度制限が必要な走行演出を実現するため
   * @param vehicleId - 対象車両ID
   * @param maxSpeed - 最高速度上限（解除時は null）
   */
  setCharMaxDriveSpeed(vehicleId: string, maxSpeed: number | null): void {
    this.trafficManager.setCharMaxDriveSpeed(vehicleId, maxSpeed);
  }

  /**
   * 車載武器使用フラグの設定
   * 概要: AIドライバーが車載武器を使用可能かどうかを設定する
   * 理由: 戦車や武装車両によるAI射撃をミッションや状況に応じて制御するため
   * @param vehicleId - 対象車両ID
   * @param enable - 車載武器を使用する場合は true
   */
  setCharToUseCarWeapon(vehicleId: string, enable: boolean): void {
    this.trafficManager.setCharToUseCarWeapon(vehicleId, enable);
  }

  /**
   * 車両のダミー化（自律走行停止）
   * 概要: 指定車両のAIドライバーを無効化し、その場に停止したダミー車両にする
   * 理由: 駐車車両やイベント配置車両として自律走行を止めたい場合に使用するため
   * @param vehicleId - 対象車両ID
   */
  makeCarADummy(vehicleId: string): void {
    this.trafficManager.makeCarADummy(vehicleId);
  }

  /**
   * 車両の通常走行復帰
   * 概要: 指定車両に自律巡航AIを復帰させて走り去らせる
   * 理由: 停止・イベント制御されていた車両を通常交通流へ戻すため
   * @param vehicleId - 対象車両ID
   */
  makeCarDriveAway(vehicleId: string): void {
    this.trafficManager.makeCarDriveAway(vehicleId);
  }

  /**
   * 車両へのブレーキ停止命令
   * 概要: 指定車両にドライバー状態を付与した上でブレーキをかけて減速停止させる
   * 理由: 走行中の車両を自然に停車させる演出を行うため
   * @param vehicleId - 対象車両ID
   */
  giveDriverAndBrake(vehicleId: string): void {
    this.trafficManager.giveDriverAndBrake(vehicleId);
  }

  /**
   * アクセル固着状態の設定
   * 概要: 指定車両のアクセルが踏みっぱなし（暴走）状態になるかを設定する
   * 理由: ドライバー死亡時やイベントでの暴走車表現を実現するため
   * @param vehicleId - 対象車両ID
   * @param jammed - アクセル固着を有効にする場合は true
   */
  setCarJammedAccelerator(vehicleId: string, jammed: boolean): void {
    this.trafficManager.setCarJammedAccelerator(vehicleId, jammed);
  }

  /**
   * AIドライバーの脅威探索・反応モード設定
   * 概要: 指定車両のAIドライバーに対して脅威の探索範囲と反応行動を設定する
   * 理由: 敵対NPCや警戒車両のAI挙動を柔軟にカスタマイズするため
   * @param vehicleId - 対象車両ID
   * @param searchMode - 脅威探索モード
   * @param reactionMode - 脅威反応モード
   */
  setCharThreatSearch(vehicleId: string, searchMode: ThreatSearchMode, reactionMode: ThreatReactionMode): void {
    this.trafficManager.setCharThreatSearch(vehicleId, searchMode, reactionMode);
  }
}
