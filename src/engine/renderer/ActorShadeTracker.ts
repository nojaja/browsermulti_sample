import { IN_SHADOW_BRIGHTNESS, type ShadowField } from '../../../domain/placement/projectedShadow';
import { UNDER_VIADUCT_BRIGHTNESS, type UnderDeckField } from '../../../domain/road/viaductShade';

/** 影の中・外へ明るさを補間する速さ [1/秒] */
const ACTOR_SHADE_RATE = 8;

/**
 * 建物影・高架下・雲の影による車両・人物の明るさ係数をサンプリング・時間補間するトラッカー。
 */
export class ActorShadeTracker {
  /** 建物・高架の影の場（影の中の車両・人物を暗くする） */
  private shadowField: ShadowField | null = null;
  /** 高架下の判定（高架下の車両・人物を暗くする。visual_update_daytime_tokyo_spec §7.5） */
  private underDeckField: UnderDeckField | null = null;
  /** 地点の雲の影の明るさ係数（visual_update_daytime_tokyo_spec §7.1。無効なら null） */
  private cloudShadeAt: ((x: number, y: number) => number) | null = null;
  /** 車両・人物ごとの現在の明るさ係数 */
  private readonly actorShades = new Map<string, number>();

  /**
   * 建物・高架の影の場を設定する（影の中の車両・人物を暗くする。shadow_sfx_and_casual_controls_spec §1.4）
   * @param field 影の場（無ければ null）
   */
  setShadowField(field: ShadowField | null): void {
    this.shadowField = field;
  }

  /**
   * 高架下の判定を設定する（高架下の車両・人物を UNDER_VIADUCT_BRIGHTNESS 倍に暗くする。visual_update_daytime_tokyo_spec §7.5）
   * @param field 高架下の判定（無ければ null）
   */
  setUnderDeckField(field: UnderDeckField | null): void {
    this.underDeckField = field;
  }

  /**
   * 雲の影の明るさ係数を返す関数を設定する（建物影の係数と掛け合わせる。visual_update_daytime_tokyo_spec §7.1・§7.4）
   * 毎フレーム呼ぶため、関数はアロケーションしないこと。
   * @param fn 地点の明るさ係数（無効なら null）
   */
  setCloudShade(fn: ((x: number, y: number) => number) | null): void {
    this.cloudShadeAt = fn;
  }

  /**
   * 影の場以外の明るさ係数（高架下 × 雲の影）
   * @param x ワールド X
   * @param y ワールド Y
   * @param z 高さ（標高）
   * @returns 係数
   */
  private ambientShadeAt(x: number, y: number, z: number): number {
    const under = this.underDeckField?.isUnderDeckAt(x, y, z) ? UNDER_VIADUCT_BRIGHTNESS : 1;
    return this.cloudShadeAt ? under * this.cloudShadeAt(x, y) : under;
  }

  /**
   * 車両・人物の現在の明るさ係数（影の外 1、影の中 IN_SHADOW_BRIGHTNESS）
   * @param id 車両またはキャラクターの ID
   * @returns 明るさ係数
   */
  getActorShade(id: string): number {
    return this.actorShades.get(id) ?? 1;
  }

  /**
   * 指定 ID の明るさキャッシュを削除する。
   * @param id 車両またはキャラクターの ID
   */
  deleteShade(id: string): void {
    this.actorShades.delete(id);
  }

  /**
   * 影割合（0〜1）から車両・人物の明るさ係数を更新して返す。
   * @param id 車両またはキャラクターの ID
   * @param coverage 影の割合 (0〜1)
   * @param ambient 影の場以外の係数（高架下 × 雲の影）
   * @param dt 経過時間 [秒]
   * @returns 更新後の明るさ係数
   */
  private advanceActorShade(id: string, coverage: number, ambient: number, dt: number): number {
    const target = (1 - (1 - IN_SHADOW_BRIGHTNESS) * coverage) * ambient;
    const cur = this.actorShades.get(id) ?? target;
    const next = cur + (target - cur) * Math.min(1, dt * ACTOR_SHADE_RATE);
    this.actorShades.set(id, next);
    return next;
  }

  /**
   * 単一点（人物用）の影サンプリングと明るさ係数更新（ゼロアロケーション）
   * @param id キャラクターの ID
   * @param x ワールド X
   * @param y ワールド Y
   * @param z 高さ（標高）
   * @param dt 経過時間 [秒]
   * @returns 更新後の明るさ係数
   */
  stepSinglePointShade(id: string, x: number, y: number, z: number, dt: number): number {
    const field = this.shadowField;
    const coverage = field?.isShadowedAt(x, y) ? 1 : 0;
    return this.advanceActorShade(id, coverage, this.ambientShadeAt(x, y, z), dt);
  }

  /**
   * 3点（車両中心・前端・後端）の影サンプリングと明るさ係数更新（ゼロアロケーション）
   * @param id 車両の ID
   * @param x 車両中心 X
   * @param y 車両中心 Y
   * @param z 車両の高さ（標高）
   * @param fx 前後オフセット X
   * @param fy 前後オフセット Y
   * @param dt 経過時間 [秒]
   * @returns 更新後の明るさ係数
   */
  stepVehicleShade(id: string, x: number, y: number, z: number, fx: number, fy: number, dt: number): number {
    const field = this.shadowField;
    const ambient = this.ambientShadeAt(x, y, z);
    if (!field) return this.advanceActorShade(id, 0, ambient, dt);
    let hits = 0;
    if (field.isShadowedAt(x, y)) hits++;
    if (field.isShadowedAt(x + fx, y + fy)) hits++;
    if (field.isShadowedAt(x - fx, y - fy)) hits++;
    return this.advanceActorShade(id, hits / 3, ambient, dt);
  }
}
