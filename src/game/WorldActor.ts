export interface WorldActorInit {
  id: string;
  numericId?: number;
  x: number;
  y: number;
  z?: number;
  vz?: number;
  vx?: number;
  vy?: number;
  angle?: number;
  hp: number;
  maxHp: number;
  onFire?: boolean;
  fireTimer?: number;
}

/** ワールド内の全アクター（キャラクター・車両）に共通の重力加速度 [m/s^2] */
export const WORLD_GRAVITY_MPS2 = 18.0;

/**
 * キャラクターおよび車両が継承するワールド共通アクター基底クラス。
 * 識別子・3D座標・速度・向き・体力・最終攻撃者・燃焼状態およびZ軸重力落下を一元管理する。
 */
export abstract class WorldActor {
  id: string;
  numericId?: number;
  x: number;
  y: number;
  z: number;
  vz: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  lastDamageBy: string | null;
  onFire: boolean;
  fireTimer: number;

  /**
   * 共通アクター状態の初期化。
   * @param init 初期化パラメータ
   */
  constructor(init: WorldActorInit) {
    this.id = init.id;
    this.numericId = init.numericId;
    this.x = init.x;
    this.y = init.y;
    this.z = init.z ?? 0;
    this.vz = init.vz ?? 0;
    this.vx = init.vx ?? 0;
    this.vy = init.vy ?? 0;
    this.angle = init.angle ?? 0;
    this.maxHp = init.maxHp;
    this.hp = init.hp;
    this.lastDamageBy = null;
    this.onFire = init.onFire ?? false;
    this.fireTimer = init.fireTimer ?? 0;
  }

  /**
   * 生存・稼働中判定。
   * キャラクターは生存フラグ、車両は未爆発状態を返す。
   */
  abstract get isAlive(): boolean;

  /**
   * ダメージ適用処理。
   * 体力を減算して最終攻撃者IDを記録する。無敵・装甲などの特殊処理はサブクラスで拡張する。
   * @param amount 適用するダメージ量
   * @param attackerId 攻撃者ID（環境ダメージ等の場合は null）
   * @returns 実際に適用されたダメージ量
   */
  applyDamage(amount: number, attackerId: string | null): number {
    if (!this.isAlive || amount <= 0) return 0;
    this.lastDamageBy = attackerId;
    this.hp = Math.max(0, this.hp - amount);
    return amount;
  }

  /**
   * 共通Z軸重力落下および接地更新処理。
   * 滞空中のアクターに重力加速度を適用し、地面高さ以下へ到達した場合は着地スナップする。
   * @param dt 経過時間（秒）
   * @param groundZ 足元の基準地面高度 [m]
   * @returns 足元の基準地面高度 [m]
   */
  stepZGravity(dt: number, groundZ: number): number {
    if (this.z <= groundZ && this.vz === 0) {
      this.z = groundZ;
      return groundZ;
    }
    this.z += this.vz * dt;
    this.vz -= WORLD_GRAVITY_MPS2 * dt;
    if (this.z <= groundZ) {
      this.z = groundZ;
      this.vz = 0;
    }
    return groundZ;
  }

  /**
   * 水没状態判定。
   * 接地状態で水タイルに入っているかを判定する。
   * @param groundZ 足元の地面高度
   * @param isWaterTile 足元が水タイルかどうか
   * @returns 水没している場合は true
   */
  isWaterSubmerged(groundZ: number, isWaterTile: boolean): boolean {
    return this.z <= groundZ + 0.1 && isWaterTile;
  }

  /**
   * 消火処理。
   * 燃焼フラグと燃焼タイマーをリセットする。
   */
  extinguish(): void {
    this.onFire = false;
    this.fireTimer = 0;
  }
}
