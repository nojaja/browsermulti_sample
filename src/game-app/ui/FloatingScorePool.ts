import type { ScorePopupCategory } from '../game/WorldState';

export const FLOATING_SCORE_POOL_SIZE = 32;

export interface ScorePopupStyle {
  topColor: string;
  bottomColor: string;
  scaleMultiplier: number;
}

const MINOR_HIT_STYLE: Readonly<ScorePopupStyle> = {
  topColor: '#86efac',
  bottomColor: '#22c55e',
  scaleMultiplier: 0.6,
};

const MISSION_COMPLETE_STYLE: Readonly<ScorePopupStyle> = {
  topColor: '#ffffff',
  bottomColor: '#bae6fd',
  scaleMultiplier: 0.95,
};

/**
 * 処理名: スコアポップアップスタイル取得
 * 処理概要: アクション種別と獲得スコア量に応じたカラーグラデーションと拡大率を返す。
 * 実装理由: 重要な撃破や高得点イベントを視覚的に強調表示するため。
 * @param amount 獲得スコア量
 * @param category スコアポップアップのカテゴリ
 * @returns 上下グラデーション色と拡大倍率を含むスタイル設定
 */
export function getScorePopupStyle(amount: number, category: ScorePopupCategory): ScorePopupStyle {
  if (category === 'mission_complete') {
    return { ...MISSION_COMPLETE_STYLE }; // 目的地ミッションクリア（旧 carjack と共通の白〜水色系）
  }
  if (category === 'kill_weapon' || category === 'kill_bomb' || amount >= 2000) {
    return { topColor: '#fef08a', bottomColor: '#ef4444', scaleMultiplier: 1.25 }; // 赤〜オレンジ系
  }
  if (category === 'kill_ram' || amount >= 1000) {
    return { topColor: '#ffffff', bottomColor: '#84cc16', scaleMultiplier: 1.15 }; // 黄緑〜白ハイライト
  }
  if (category === 'vehicle_destroy' || amount >= 250) {
    return { topColor: '#f8fafc', bottomColor: '#94a3b8', scaleMultiplier: 1.0 }; // 銀グレー系
  }
  if (category === 'vehicle_hit' || amount >= 100) {
    return { topColor: '#fef08a', bottomColor: '#38bdf8', scaleMultiplier: 0.9 }; // 黄色〜シアン系
  }
  if (amount >= 50) {
    return { ...MISSION_COMPLETE_STYLE }; // 白〜薄黄色・水色系
  }
  return { ...MINOR_HIT_STYLE };
}

export interface FloatingScoreSlot {
  active: boolean;
  seq: number;
  x: number;
  y: number;
  z: number;
  amount: number;
  category: ScorePopupCategory;
  elapsed: number;
  duration: number;
  scale: number;
  alpha: number;
  style: ScorePopupStyle;
}

/**
 * 処理名: イーズアウト3次補間
 * 処理概要: 0〜1の正規化進行度に対して減速カーブ（easeOutCubic）を適用する。
 * 実装理由: スコアポップアップの出現時拡大アニメーションを滑らかにするため。
 * @param t 正規化された進行度（0.0〜1.0）
 * @returns イージング適用後の値
 */
function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

/**
 * 仕様 4.2.2: フローティングスコアの Z 飛び出し・半透明フェード（ゼロ GC 32個プール）
 */
export class FloatingScorePool {
  readonly capacity = FLOATING_SCORE_POOL_SIZE;
  private readonly slots: FloatingScoreSlot[] = [];
  private nextSeq = 1;

  constructor() {
    const defaultStyle = { ...MINOR_HIT_STYLE };
    for (let i = 0; i < this.capacity; i++) {
      this.slots.push({
        active: false,
        seq: 0,
        x: 0,
        y: 0,
        z: 0,
        amount: 0,
        category: 'minor_hit',
        elapsed: 0,
        duration: 0.95,
        scale: 0.6,
        alpha: 0.95,
        style: defaultStyle,
      });
    }
  }

  /**
   * 処理名: アクティブスロット数取得
   * 処理概要: 現在アニメーション再生中のアクティブなポップアップスロット数を返す。
   * 実装理由: 描画処理やテストでアクティブ数を参照できるようにするため。
   * @returns アクティブなスロット数
   */
  get activeCount(): number {
    let count = 0;
    for (const s of this.slots) {
      if (s.active) count++;
    }
    return count;
  }

  /**
   * 処理名: スコアポップアップ生成
   * 処理概要: 非アクティブスロット（満杯時は最古スロット）を再利用して新規スコアポップアップを開始する。
   * 実装理由: 固定長プールによりオブジェクト生成・GC負荷をゼロに抑えるため。
   * @param x 発生ワールドX座標
   * @param y 発生ワールドY座標
   * @param z 発生ワールドZ座標
   * @param amount 表示するスコア量
   * @param category スコアポップアップのカテゴリ
   * @param duration 表示時間（秒）
   */
  spawn(x: number, y: number, z: number, amount: number, category: ScorePopupCategory, duration = 0.95): void {
    let target = this.slots.find((s) => !s.active);
    if (!target) {
      // 上限超過時は最古スロット（seq 最小）を再利用
      target = this.slots[0];
      for (let i = 1; i < this.slots.length; i++) {
        if (this.slots[i].seq < target.seq) {
          target = this.slots[i];
        }
      }
    }

    target.active = true;
    target.seq = this.nextSeq++;
    target.x = x;
    target.y = y;
    target.z = z;
    target.amount = amount;
    target.category = category;
    target.elapsed = 0;
    target.duration = Math.max(0.8, Math.min(1.1, duration));
    target.scale = 0.6;
    target.alpha = 0.95;
    target.style = getScorePopupStyle(amount, category);
  }

  /**
   * 処理名: 全ポップアップ更新
   * 処理概要: プール内のアクティブな全スコアポップアップスロットの経過時間と演出を進める。
   * 実装理由: 毎フレームのゲームループでポップアップの拡大・フェードアウトを進行させるため。
   * @param dt フレーム経過時間（秒）
   */
  update(dt: number): void {
    for (const s of this.slots) {
      if (s.active) {
        this.updateSlot(s, dt);
      }
    }
  }

  /**
   * スコアポップアップ単体スロットの更新
   * 経過時間に応じてスケールと不透明度を算出し、寿命超過時は非アクティブ化する。
   * 認知的複雑度を抑え、スロット単位のアニメーション計算を分離するために実装。
   * @param s 更新対象のスロット
   * @param dt 経過時間（秒）
   */
  private updateSlot(s: FloatingScoreSlot, dt: number): void {
    s.elapsed += dt;
    const u = s.elapsed / s.duration;
    if (u >= 1.0) {
      s.active = false;
      return;
    }

    // スケール推移: u in [0, 0.25] で s0=0.6 -> smax=2.7 へ easeOutCubic 拡大
    const s0 = 0.6;
    const sMax = 2.7;
    s.scale = u <= 0.25 ? s0 + (sMax - s0) * easeOutCubic(u / 0.25) : sMax;

    // アルファ推移: 前半 u <= 0.35 は 0.95、後半 u in (0.35, 1.0] は 0.55 -> 0.0 へ線形フェードアウト
    if (u <= 0.35) {
      s.alpha = 0.95;
    } else {
      const fadeU = (u - 0.35) / 0.65;
      s.alpha = Math.max(0, 0.55 * (1 - fadeU));
    }
  }

  /**
   * 処理名: アクティブポップアップ一覧取得
   * 処理概要: 現在表示中の全スコアポップアップスロットを配列で返す。
   * 実装理由: ワールドHUDレンダラーが描画対象スロットのみを走査できるようにするため。
   * @returns アクティブなスロットの配列
   */
  getActiveItems(): FloatingScoreSlot[] {
    return this.slots.filter((s) => s.active);
  }
}
