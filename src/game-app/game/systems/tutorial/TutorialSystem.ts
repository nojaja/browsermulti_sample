import type {
  TutorialConfig,
  TutorialEnemyNpcSpawn,
  TutorialStep,
  TutorialSuccessEffect,
  TutorialVehicleSpawn,
} from '../../../../domain/schema/tutorialSchema';
import type { PlayerEntity, ScorePopupEvent } from '../../WorldTypes';
import type { MissionMarkerKind, MissionMarkerView } from '../mission/MissionMarkerFrame';

/** 目標地点の既定到達半径 [m] */
const DEFAULT_TARGET_RADIUS_METERS = 6.0;

/** ジャンプ達成とみなす地面からの高度差 [m] */
const JUMP_CLEAR_HEIGHT_METERS = 0.35;

/** ジャンプ達成とみなす上向き速度 [m/s] */
const JUMP_CLEAR_VZ_MPS = 1.0;

/** ステップ達成時に発行されるイベント */
export interface TutorialStepClearEvent {
  /** クリアしたステップの 0 始まりインデックス */
  stepIndex: number;
  /** ステップ ID */
  stepId: string;
  /** ステップ見出し */
  title: string;
  /** 演出エフェクト種別 */
  effect: TutorialSuccessEffect;
  /** 表示する祝福テキスト */
  message: string;
  /** 発生ワールド X 座標 */
  x: number;
  /** 発生ワールド Y 座標 */
  y: number;
  /** 発生ワールド Z 座標 */
  z: number;
}

/** チュートリアル進行システムがワールドへ依頼する最小インターフェース */
export interface TutorialWorldPort {
  /** 指定座標の地面高さを返す */
  getGroundElevationAt(x: number, y: number, refZ?: number): number;
  /** プレイヤーにポイントを加算する */
  addPoints(playerId: string, points: number): void;
  /** フローティングスコア演出を追加する */
  pushScorePopup(ev: ScorePopupEvent): void;
  /** 殴ってくるチュートリアル敵 NPC をスポーンし、生成した NPC の ID を返す */
  spawnMeleeEnemyNpc(spawn: TutorialEnemyNpcSpawn, targetPlayerId: string): string[];
  /** 指定 NPC ID が生存中かどうかを返す */
  isNpcAlive(npcId: string): boolean;
  /** プレイヤーの現在スコアを返す */
  getPlayerScore(playerId: string): number;
  /** 指定車両をワールドから消滅させる（降車後消滅用） */
  despawnVehicle?(vehicleId: string): void;
  /** 指定位置へ新しい車両をスポーンさせる */
  spawnVehicle?(spawn: TutorialVehicleSpawn): string | null;
  /** 指定 NPC ID 群をワールドから除去する（リスタート時のクリーンアップ用） */
  removeNpcs?(npcIds: readonly string[]): void;
  /** プレイヤーを指定座標へ復活させ、必要に応じて武器を初期化する */
  revivePlayerAt?(player: PlayerEntity, x: number, y: number, angleRad: number, resetWeapons: boolean): void;
}

/**
 * チュートリアルステージの進行・達成判定・敵スポーン・報酬付与を管理するシステム
 */
export class TutorialSystem {
  readonly config: TutorialConfig;
  private readonly port: TutorialWorldPort;
  private stepIndex = 0;
  private completed = false;
  private stepEntered = false;
  private stepElapsedSec = 0;
  private startScore = 0;
  private startHp = 100;
  private startWeaponCount = 1;
  private wasInVehicle = false;
  private hasJumpedInStep = false;
  private lastVehicleId: string | null = null;
  private spawnedEnemyIds: string[] = [];

  /** 直近フレームで発生したステップ達成イベント（HUD・オーディオ側で消費してクリアする） */
  readonly recentStepClears: TutorialStepClearEvent[] = [];

  /**
   * チュートリアル進行システムを初期化する
   * @param config チュートリアル設定
   * @param port ワールド操作ポート
   */
  constructor(config: TutorialConfig, port: TutorialWorldPort) {
    this.config = config;
    this.port = port;
    if (!config.enabled || config.steps.length === 0) {
      this.completed = true;
    }
  }

  /**
   * チュートリアルが有効かどうかを返す
   * @returns 有効かつステップが 1 つ以上あれば true
   */
  isEnabled(): boolean {
    return this.config.enabled && this.config.steps.length > 0;
  }

  /**
   * 全ステップが完了したかどうかを返す
   * @returns 完了済みなら true
   */
  isCompleted(): boolean {
    return this.completed;
  }

  /**
   * 現在のステップインデックス（0 始まり）を返す
   * @returns 現在のステップインデックス
   */
  getStepIndex(): number {
    return this.stepIndex;
  }

  /**
   * 総ステップ数を返す
   * @returns ステップ総数
   */
  getTotalSteps(): number {
    return this.config.steps.length;
  }

  /**
   * 現在進行中のステップ定義を返す
   * @returns 現在のステップ（完了済みなら null）
   */
  getCurrentStep(): TutorialStep | null {
    if (!this.isEnabled() || this.completed) return null;
    return this.config.steps[this.stepIndex] ?? null;
  }

  /**
   * 現在ステップの東側進入上限 X 座標を返す（未設定時は null）
   * @returns 進入上限 X 座標 [m]（制限なしは null）
   */
  getEastBarrierX(): number | null {
    const x = this.getCurrentStep()?.blockEastOfX;
    return typeof x === 'number' && Number.isFinite(x) ? x : null;
  }

  /**
   * 現在のステップの目標地点に対応する 3D 目的地マーカー表示情報を返す
   * @returns 目的地マーカー情報（表示不要時は null）
   */
  getActiveMarker(): MissionMarkerView | null {
    const step = this.getCurrentStep();
    if (!step?.targetZone || step.showDestinationMarker === false) return null;
    const kind: MissionMarkerKind =
      step.objective === 'earn_points' || step.objective === 'exit_vehicle_at_zone' ? 'sell' : 'pickup';
    const radius = step.targetZone.radius ?? DEFAULT_TARGET_RADIUS_METERS;
    const size = Math.max(5.5, radius * 1.4);
    const z = this.port.getGroundElevationAt(step.targetZone.x, step.targetZone.y);
    return {
      key: `tutorial_${this.stepIndex}_${step.id}`,
      kind,
      z,
      label: null,
      frame: {
        x: step.targetZone.x,
        y: step.targetZone.y,
        yaw: 0,
        size,
      },
    };
  }

  /**
   * 1 ティック分のチュートリアル進行を更新する
   * @param dtSec 経過時間 [s]
   * @param player ローカルプレイヤー
   */
  step(dtSec: number, player: PlayerEntity | undefined): void {
    if (!this.isEnabled() || this.completed || !player) return;
    if (!player.alive) return;
    const current = this.getCurrentStep();
    if (!current) return;

    if (!this.stepEntered) {
      this.enterStep(current, player);
    }
    this.stepElapsedSec += dtSec;

    if (player.vehicleId) {
      this.wasInVehicle = true;
      this.lastVehicleId = player.vehicleId;
    }
    if (this.isPlayerJumping(player)) {
      this.hasJumpedInStep = true;
    }

    if (this.isObjectiveSatisfied(current, player)) {
      this.advanceStep(current, player);
    }
  }

  /**
   * プレイヤー死亡時に 1 つ前のステップからやり直す（進行不能防止）
   * 現在の敵 NPC を片付け、1 つ前のステップの安全位置へ復活させる。
   * @param player 復活させるローカルプレイヤー
   */
  restartFromPreviousStep(player: PlayerEntity): void {
    if (!this.isEnabled() || this.completed) return;
    if (this.spawnedEnemyIds.length > 0) {
      this.port.removeNpcs?.(this.spawnedEnemyIds);
      this.spawnedEnemyIds = [];
    }
    const prevIdx = Math.max(0, this.stepIndex - 1);
    const prevStep = this.config.steps[prevIdx];
    const anchorStep = prevIdx > 0 ? this.config.steps[prevIdx - 1] : null;
    const rx = anchorStep?.targetZone?.x ?? (prevStep?.targetZone ? prevStep.targetZone.x - 18 : this.config.startX);
    const ry = anchorStep?.targetZone?.y ?? prevStep?.targetZone?.y ?? this.config.startY;
    const resetWeapons = prevStep?.objective === 'pickup_weapon';

    this.port.revivePlayerAt?.(player, rx, ry, this.config.startAngleRad ?? 0, resetWeapons);
    this.stepIndex = prevIdx;
    this.stepEntered = false;
    this.wasInVehicle = false;
    this.lastVehicleId = null;
  }

  /**
   * `confirm` タイプのステップ（ラップアップ等）を手動確定して次へ進める
   * @param player ローカルプレイヤー（省略可）
   * @returns 確定できた場合は true
   */
  confirmCurrentStep(player?: PlayerEntity): boolean {
    const current = this.getCurrentStep();
    if (!current || current.objective !== 'confirm') return false;
    this.advanceStep(current, player);
    return true;
  }

  /**
   * ステップ開始時の初期化（HP 調整・敵 NPC 出現・基準値記録）を実行する
   * @param step 開始するステップ
   * @param player ローカルプレイヤー
   */
  private enterStep(step: TutorialStep, player: PlayerEntity): void {
    this.stepEntered = true;
    this.stepElapsedSec = 0;
    this.wasInVehicle = Boolean(player.vehicleId);
    this.hasJumpedInStep = false;
    this.lastVehicleId = player.vehicleId;
    this.startScore = this.port.getPlayerScore(player.id);
    this.startWeaponCount = player.weapons.length;
    if (typeof step.capPlayerHpOnStart === 'number' && step.capPlayerHpOnStart > 0) {
      if (player.hp > step.capPlayerHpOnStart) {
        player.hp = step.capPlayerHpOnStart;
      }
    }
    this.startHp = player.hp;
    this.spawnedEnemyIds = step.enemyNpc ? this.port.spawnMeleeEnemyNpc(step.enemyNpc, player.id) : [];
  }

  /**
   * 現在のステップの達成条件を満たしているか判定する
   * @param step 判定対象ステップ
   * @param player ローカルプレイヤー
   * @returns 達成していれば true
   */
  private isObjectiveSatisfied(step: TutorialStep, player: PlayerEntity): boolean {
    switch (step.objective) {
      case 'reach_zone':
        return this.isPlayerInTargetZone(step, player);
      case 'jump':
        return step.targetZone ? this.hasJumpedInStep && this.isPlayerInTargetZone(step, player) : this.hasJumpedInStep;
      case 'enter_vehicle':
        return player.vehicleId !== null;
      case 'drive_to_zone':
        return player.vehicleId !== null && this.isPlayerInTargetZone(step, player);
      case 'exit_vehicle_at_zone':
        return this.wasInVehicle && player.vehicleId === null && this.isPlayerInTargetZone(step, player, 2.5);
      case 'earn_points':
        return this.checkEarnPoints(step, player);
      case 'pickup_weapon':
        return this.hasPickedUpWeapon(player);
      case 'defeat_npc':
        return this.areSpawnedEnemiesDefeated();
      case 'pickup_health':
        return player.hp > this.startHp;
      case 'confirm':
        return false;
      default:
        return false;
    }
  }

  /**
   * プレイヤーが目標地点の判定半径内に入っているか判定する
   * @param step 対象ステップ
   * @param player プレイヤー
   * @param extraMargin 追加許容マージン [m]（降車時のドア位置ずれ吸収用）
   * @returns 目標地点内なら true
   */
  private isPlayerInTargetZone(step: TutorialStep, player: PlayerEntity, extraMargin = 0): boolean {
    if (!step.targetZone) return true;
    const radius = (step.targetZone.radius ?? DEFAULT_TARGET_RADIUS_METERS) + extraMargin;
    const dx = player.x - step.targetZone.x;
    const dy = player.y - step.targetZone.y;
    return dx * dx + dy * dy <= radius * radius;
  }

  /**
   * プレイヤーがジャンプ中かどうかを判定する
   * @param player プレイヤー
   * @returns 地面から跳躍していれば true
   */
  private isPlayerJumping(player: PlayerEntity): boolean {
    if (player.vehicleId !== null) return false;
    const groundZ = this.port.getGroundElevationAt(player.x, player.y, player.z);
    return player.vz >= JUMP_CLEAR_VZ_MPS || player.z - groundZ >= JUMP_CLEAR_HEIGHT_METERS;
  }

  /**
   * ポイント獲得条件を判定する（目標地点到達またはスコア増加で達成）
   * @param step 対象ステップ
   * @param player プレイヤー
   * @returns 達成していれば true
   */
  private checkEarnPoints(step: TutorialStep, player: PlayerEntity): boolean {
    if (this.port.getPlayerScore(player.id) > this.startScore) return true;
    return Boolean(step.targetZone) && this.isPlayerInTargetZone(step, player);
  }

  /**
   * 素手以外の武器を所持しているか、または武器スロットが増加したか判定する
   * @param player プレイヤー
   * @returns 武器取得済みなら true
   */
  private hasPickedUpWeapon(player: PlayerEntity): boolean {
    if (player.weapons.length > this.startWeaponCount) return true;
    return player.weapons.some((w) => w.id !== 'fist' && w.ammo > 0);
  }

  /**
   * ステップでスポーンした敵 NPC が全員倒されたか判定する
   * @returns 全員撃破済みなら true
   */
  private areSpawnedEnemiesDefeated(): boolean {
    if (this.spawnedEnemyIds.length === 0) return this.stepElapsedSec >= 0.5;
    return this.spawnedEnemyIds.every((id) => !this.port.isNpcAlive(id));
  }

  /**
   * 現在ステップを完了し、報酬付与・達成イベント発火・次ステップ遷移を行う
   * @param step 完了したステップ
   * @param player ローカルプレイヤー
   */
  private advanceStep(step: TutorialStep, player?: PlayerEntity): void {
    const px = player?.x ?? step.targetZone?.x ?? this.config.startX;
    const py = player?.y ?? step.targetZone?.y ?? this.config.startY;
    const pz = player?.z ?? 0;

    if (player && step.rewardPoints && step.rewardPoints > 0) {
      this.port.addPoints(player.id, step.rewardPoints);
      this.port.pushScorePopup({
        x: px,
        y: py,
        z: pz + 1.5,
        amount: step.rewardPoints,
        category: 'mission_complete',
      });
    }

    if (step.despawnExitedVehicle && this.lastVehicleId) {
      this.port.despawnVehicle?.(this.lastVehicleId);
      this.lastVehicleId = null;
    }
    if (step.spawnVehicleOnComplete) {
      this.port.spawnVehicle?.(step.spawnVehicleOnComplete);
    }

    this.recentStepClears.push({
      stepIndex: this.stepIndex,
      stepId: step.id,
      title: step.title,
      effect: step.successEffect ?? 'ring',
      message: step.successMessage ?? 'CLEAR!',
      x: px,
      y: py,
      z: pz,
    });

    this.stepIndex += 1;
    this.stepEntered = false;
    if (this.stepIndex >= this.config.steps.length) {
      this.completed = true;
    }
  }
}
