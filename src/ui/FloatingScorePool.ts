import { ScorePopupCategory } from '../game/WorldState';

export const FLOATING_SCORE_POOL_SIZE = 32;

export interface ScorePopupStyle {
  topColor: string;
  bottomColor: string;
  scaleMultiplier: number;
}

/**
 * 仕様 2.2: アクション種別ごとのカラーコーディング体系（縦グラデーション＋黒縁取り）
 */
export function getScorePopupStyle(amount: number, category: ScorePopupCategory): ScorePopupStyle {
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
  if (category === 'carjack' || amount >= 50) {
    return { topColor: '#ffffff', bottomColor: '#bae6fd', scaleMultiplier: 0.95 }; // 白〜薄黄色・水色系
  }
  return { topColor: '#86efac', bottomColor: '#22c55e', scaleMultiplier: 0.6 }; // 緑色（小型）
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
    const defaultStyle = getScorePopupStyle(1, 'minor_hit');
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

  get activeCount(): number {
    let count = 0;
    for (const s of this.slots) {
      if (s.active) count++;
    }
    return count;
  }

  spawn(
    x: number,
    y: number,
    z: number,
    amount: number,
    category: ScorePopupCategory,
    duration = 0.95
  ): void {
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

  update(dt: number): void {
    for (const s of this.slots) {
      if (!s.active) continue;
      s.elapsed += dt;
      const u = s.elapsed / s.duration;
      if (u >= 1.0) {
        s.active = false;
        continue;
      }

      // スケール推移: u in [0, 0.25] で s0=0.6 -> smax=2.7 へ easeOutCubic 拡大
      const s0 = 0.6;
      const sMax = 2.7;
      if (u <= 0.25) {
        const k = easeOutCubic(u / 0.25);
        s.scale = s0 + (sMax - s0) * k;
      } else {
        s.scale = sMax;
      }

      // アルファ推移: 前半 u <= 0.35 は 0.95、後半 u in (0.35, 1.0] は 0.55 -> 0.0 へ線形フェードアウト
      if (u <= 0.35) {
        s.alpha = 0.95;
      } else {
        const fadeU = (u - 0.35) / 0.65;
        s.alpha = Math.max(0, 0.55 * (1 - fadeU));
      }
    }
  }

  getActiveItems(): FloatingScoreSlot[] {
    return this.slots.filter((s) => s.active);
  }
}
