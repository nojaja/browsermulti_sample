import type { GangZone } from '../../map/MapData';
import type { IWorldState as WorldState } from '../WorldTypes';

/**
 * ギャングの縄張り判定およびプレイヤーごとの友好度（Respect: -100〜+100）を管理するシステム。
 */
export class GangSystem {
  private gangRespect = new Map<string, number>(); // key: `${playerId}:${gangId}` -> -100..100

  /**
   * GangSystem インスタンスの初期化
   * 概要: ワールド状態への参照を保持してギャング管理システムを初期化する
   * 理由: 縄張り判定時にマップ上のギャングゾーン情報を参照するため
   * @param world - ワールド状態
   */
  constructor(private readonly world: WorldState) {}

  /**
   * ギャング友好度の取得
   * 概要: 指定プレイヤーに対する対象ギャングの現在の友好度（Respect）を返す
   * 理由: 未登録の組合わせに対してデフォルト値 0 を安全に返すため
   * @param playerId - プレイヤーID
   * @param gangId - ギャングID
   * @returns 友好度（-100〜+100、未設定時は 0）
   */
  getRespect(playerId: string, gangId: string): number {
    return this.gangRespect.get(`${playerId}:${gangId}`) ?? 0;
  }

  /**
   * ギャング友好度の設定
   * 概要: 指定プレイヤーに対する対象ギャングの友好度を -100〜+100 の範囲にクランプして保存する
   * 理由: 友好度が規定値域を逸脱しないよう境界値を保証するため
   * @param playerId - プレイヤーID
   * @param gangId - ギャングID
   * @param value - 設定する友好度
   */
  setRespect(playerId: string, gangId: string, value: number): void {
    this.gangRespect.set(`${playerId}:${gangId}`, Math.max(-100, Math.min(100, value)));
  }

  /**
   * 座標のギャング縄張り判定
   * 概要: 指定座標が含まれるギャングゾーンを検索して返す
   * 理由: NPCのスポーン属性や敵対行動の判定に縄張り情報を用いるため
   * @param x - X座標
   * @param y - Y座標
   * @returns 該当するギャングゾーン（範囲外の場合は null）
   */
  getGangZoneAt(x: number, y: number): GangZone | null {
    for (const gz of this.world.map.gangZones) {
      if (x >= gz.rect.x && x < gz.rect.x + gz.rect.w && y >= gz.rect.y && y < gz.rect.y + gz.rect.h) {
        return gz;
      }
    }
    return null;
  }
}
