import type { CityMapData } from '../../../map/MapData';
import { isLightOccludedByBuilding } from '../../../shared/LightingShadowSystem';

export type DynamicLightKind = 'explosion' | 'fire' | 'electro' | 'muzzle';

export interface DynamicLightSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  kind: DynamicLightKind;
  priority: number;
  baseIntensity: number;
  intensity: number;
  colorHex: number;
  age: number;
  ttl: number;
}

const LIGHT_PRIORITY: Record<DynamicLightKind, number> = {
  explosion: 3,
  fire: 2,
  electro: 2,
  muzzle: 1,
};

const LIGHT_DEFAULT_COLOR: Record<DynamicLightKind, number> = {
  explosion: 0xff9933,
  fire: 0xf97316,
  electro: 0x00ccff,
  muzzle: 0xff8822,
};

const LIGHT_BASE_INTENSITY: Record<DynamicLightKind, number> = {
  explosion: 2.5,
  fire: 1.2,
  electro: 1.4,
  muzzle: 1.4,
};

/**
 * 仕様 4.3節: 爆発・マズルフラッシュ・火炎用の固定長動的ポイントライトプール (最大 16〜32 灯)
 */
export class DynamicLightPool {
  private readonly slots: DynamicLightSlot[] = [];

  /**
   * 動的ライトプール初期化
   *
   * 同時にアクティブ化できる最大ライト数を指定してプールを初期化する。
   * シェーダーや描画負荷の上限を一定に保ちフレームレートを安定させるため。
   * @param maxLights 最大同時ライト数
   */
  constructor(private readonly maxLights = 16) {}

  /**
   * 動的ライト生成
   *
   * 爆発・マズルフラッシュ・火炎などの一時的なポイントライトをプールへ登録する。
   * 種別ごとの優先度・既定色・基本強度を自動適用してエフェクト発光を統一するため。
   * @param opts ライト生成オプション
   * @param opts.x ワールド X 座標
   * @param opts.y ワールド Y 座標
   * @param opts.z ワールド Z 座標（高さ）
   * @param opts.kind ライト種別
   * @param opts.ttl 生存時間（秒）
   * @param opts.intensity 初期強度（省略時は種別既定値）
   * @param opts.colorHex 発光色16進コード（省略時は種別既定値）
   */
  spawnLight(opts: {
    x: number;
    y: number;
    z: number;
    kind: DynamicLightKind;
    ttl: number;
    intensity?: number;
    colorHex?: number;
  }): void {
    const baseIntensity = opts.intensity ?? LIGHT_BASE_INTENSITY[opts.kind];
    this.slots.push({
      active: true,
      x: opts.x,
      y: opts.y,
      z: opts.z,
      kind: opts.kind,
      priority: LIGHT_PRIORITY[opts.kind],
      baseIntensity,
      intensity: baseIntensity,
      colorHex: opts.colorHex ?? LIGHT_DEFAULT_COLOR[opts.kind],
      age: 0,
      ttl: opts.ttl,
    });
  }

  /**
   * 動的ライト更新
   *
   * 経過時間に応じて各ライトの寿命と減衰強度を更新し、上限超過時は優先度順に間引く。
   * カメラに近い重要な光源（爆発など）を優先して残すため。
   * @param dt 経過時間（秒）
   * @param cameraX カメラ基準 X 座標
   * @param cameraY カメラ基準 Y 座標
   */
  update(dt: number, cameraX: number, cameraY: number): void {
    for (let i = this.slots.length - 1; i >= 0; i--) {
      const s = this.slots[i];
      s.age += dt;
      if (s.age >= s.ttl) {
        this.slots.splice(i, 1);
        continue;
      }
      if (s.kind === 'explosion') {
        // 仕様 1.2節: 指数減衰 I(t) = I0 * e^(-t / 0.14)
        s.intensity = s.baseIntensity * Math.exp(-s.age / 0.14);
      } else if (s.kind === 'muzzle') {
        // 発射瞬間にスパイクし数フレームで急減衰させてフリッカー感を演出する
        s.intensity = s.baseIntensity * Math.exp(-s.age / Math.max(0.012, s.ttl * 0.45));
      } else {
        s.intensity = s.baseIntensity * Math.max(0, 1 - s.age / Math.max(0.001, s.ttl));
      }
    }

    // 重要度およびカメラ距離で優先ソートして maxLights に制限
    if (this.slots.length > this.maxLights) {
      this.slots.sort((a, b) => this.compareLightPriority(a, b, cameraX, cameraY));
      this.slots.length = this.maxLights;
    }
  }

  /**
   * ライト優先度比較
   *
   * 2つのライトスロットを種別優先度（降順）およびカメラ距離（昇順）で比較する。
   * アクティブライト数の上限カットと描画順ソートの基準を統一するため。
   * @param a 比較対象ライト A
   * @param b 比較対象ライト B
   * @param cameraX カメラ X 座標
   * @param cameraY カメラ Y 座標
   * @returns ソート順序の比較値
   */
  private compareLightPriority(a: DynamicLightSlot, b: DynamicLightSlot, cameraX: number, cameraY: number): number {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const da = Math.hypot(a.x - cameraX, a.y - cameraY);
    const db = Math.hypot(b.x - cameraX, b.y - cameraY);
    return da - db;
  }

  /**
   * 優先度順アクティブライト取得
   *
   * 現在のアクティブライトを優先度・カメラ距離順にソートし、最大数以内で返す。
   * シェーダーやメッシュ更新側へ安全にライト配列を渡すため。
   * @param cameraX カメラ X 座標
   * @param cameraY カメラ Y 座標
   * @returns ソート済みアクティブライト配列
   */
  getSortedActiveLights(cameraX: number, cameraY: number): DynamicLightSlot[] {
    return [...this.slots].sort((a, b) => this.compareLightPriority(a, b, cameraX, cameraY)).slice(0, this.maxLights);
  }

  /**
   * 建物遮蔽考慮ライト強度算出
   *
   * 仕様 1.2節に基づき、2D Shadowcasting によって壁裏への光漏れを遮蔽した可視強度を算出する。
   * 建物の反対側まで爆発やマズルフラッシュの光が貫通する不自然さを防ぐため。
   * @param lightIndex スロット配列インデックス
   * @param map 都市マップデータ
   * @param targetX 評価対象 X 座標
   * @param targetY 評価対象 Y 座標
   * @returns 遮蔽判定後のライト強度
   */
  computeVisibleIntensityAt(lightIndex: number, map: CityMapData, targetX: number, targetY: number): number {
    const light = this.slots[lightIndex];
    if (!light?.active) return 0;
    if (isLightOccludedByBuilding(map, light.x, light.y, targetX, targetY)) {
      return 0;
    }
    return light.intensity;
  }
}
