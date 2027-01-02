import type { HansyaZone } from '../../../map/MapData';
import type { IWorldState } from '../WorldTypes';

/** {@link HansyaSystem} がワールドに求めるもの（直接使う項目） */
export type HansyaSystemWorld = Pick<IWorldState, 'map'>;

/**
 * 反社勢の縄張り判定およびプレイヤーごとの友好度（Respect: -100〜+100）を管理するシステム。
 */
export class HansyaSystem {
  private hansyaRespect = new Map<string, number>(); // key: `${playerId}:${hansyaId}` -> -100..100

  /**
   * HansyaSystem インスタンスの初期化
   * 概要: ワールド状態への参照を保持して反社勢管理システムを初期化する
   * 理由: 縄張り判定時にマップ上の反社勢ゾーン情報を参照するため
   * @param world - ワールド状態
   */
  constructor(private readonly world: HansyaSystemWorld) {}

  /**
   * 反社勢友好度の取得
   * 概要: 指定プレイヤーに対する対象反社勢の現在の友好度（Respect）を返す
   * 理由: 未登録の組合わせに対してデフォルト値 0 を安全に返すため
   * @param playerId - プレイヤーID
   * @param hansyaId - 反社勢ID
   * @returns 友好度（-100〜+100、未設定時は 0）
   */
  getRespect(playerId: string, hansyaId: string): number {
    return this.hansyaRespect.get(`${playerId}:${hansyaId}`) ?? 0;
  }

  /**
   * 反社勢友好度の設定
   * 概要: 指定プレイヤーに対する対象反社勢の友好度を -100〜+100 の範囲にクランプして保存する
   * 理由: 友好度が規定値域を逸脱しないよう境界値を保証するため
   * @param playerId - プレイヤーID
   * @param hansyaId - 反社勢ID
   * @param value - 設定する友好度
   */
  setRespect(playerId: string, hansyaId: string, value: number): void {
    this.hansyaRespect.set(`${playerId}:${hansyaId}`, Math.max(-100, Math.min(100, value)));
  }

  /**
   * 座標の反社勢縄張り判定
   * 概要: 指定座標が含まれる反社勢ゾーンを検索して返す
   * 理由: NPCのスポーン属性や敵対行動の判定に縄張り情報を用いるため
   * @param x - X座標
   * @param y - Y座標
   * @returns 該当する反社勢ゾーン（範囲外の場合は null）
   */
  getHansyaZoneAt(x: number, y: number): HansyaZone | null {
    for (const gz of this.world.map.hansyaZones) {
      if (x >= gz.rect.x && x < gz.rect.x + gz.rect.w && y >= gz.rect.y && y < gz.rect.y + gz.rect.h) {
        return gz;
      }
    }
    return null;
  }
}
