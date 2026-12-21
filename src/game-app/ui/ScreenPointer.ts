/**
 * 他プレイヤーの位置を指す画面上の矢印（Phase 7 フィードバック）
 *
 * - 同じ画面に入っていれば、そのプレイヤーの頭上に下向きの矢印を出す
 * - 画面の外でも、画面に入る手前の距離（画面の大きさの POINTER_NEAR_NDC 倍以内）なら、その方向の画面の端に矢印を出す
 * - その手前（POINTER_BLEND_START_NDC 倍から POINTER_NEAR_NDC 倍）は、自機の周りを回る通常の矢印を
 *   距離に合わせて画面の端の位置まで動かす（transition。重ね表示には出さない）
 * - それより遠ければ出さない（自機の周りを回る従来の方向矢印が受け持つ）
 */

import * as THREE from 'three';
import { detectTouchDevice } from './orientation';

/** 矢印の出し方 */
export type ScreenPointerMode = 'onscreen' | 'edge' | 'transition' | 'far';

/** 矢印の位置と向き（画面の座標。px、y は下向き） */
export interface ScreenPointer {
  mode: ScreenPointerMode;
  x: number;
  y: number;
  /** 矢印の向き [rad]（画面の座標。0 = 右、π/2 = 下） */
  angleRad: number;
  /** transition の進み具合（0 = 通常の矢印の位置、1 = 画面の端の位置） */
  blend: number;
}

/** 画面の端の矢印を出す範囲（正規化デバイス座標。1 = 画面の端） */
export const POINTER_NEAR_NDC = 2.2;
/** 通常の矢印を画面の端へ動かし始める範囲（正規化デバイス座標） */
export const POINTER_BLEND_START_NDC = 2.5;
/** 画面の端の矢印を端からこれだけ内側に置く [px] */
export const POINTER_EDGE_MARGIN_PX = 28;
/** 頭上の矢印を頭の位置からこれだけ上に置く [px] */
const ONSCREEN_LIFT_PX = 34;

/**
 * 正規化デバイス座標から矢印の出し方を決める
 * @param ndcX 相手の位置の正規化デバイス座標 X（-1〜1 が画面内）
 * @param ndcY 同 Y（上が +）
 * @param behind カメラの後ろか
 * @param width 画面の幅 [px]
 * @param height 画面の高さ [px]
 * @param out 書き込み先（使い回す）
 * @returns out
 */
export function computeScreenPointer(
  ndcX: number,
  ndcY: number,
  behind: boolean,
  width: number,
  height: number,
  out: ScreenPointer,
): ScreenPointer {
  const reach = Math.max(Math.abs(ndcX), Math.abs(ndcY));
  if (behind || !Number.isFinite(reach) || reach > POINTER_BLEND_START_NDC) {
    out.mode = 'far';
    return out;
  }
  if (reach <= 1) {
    out.mode = 'onscreen';
    out.x = ((ndcX + 1) / 2) * width;
    out.y = ((1 - ndcY) / 2) * height;
    out.angleRad = Math.PI / 2;
    out.blend = 1;
    return out;
  }
  const k = 1 / reach;
  const m = POINTER_EDGE_MARGIN_PX;
  out.mode = reach > POINTER_NEAR_NDC ? 'transition' : 'edge';
  out.blend =
    out.mode === 'transition' ? (POINTER_BLEND_START_NDC - reach) / (POINTER_BLEND_START_NDC - POINTER_NEAR_NDC) : 1;
  out.x = Math.min(width - m, Math.max(m, ((ndcX * k + 1) / 2) * width));
  out.y = Math.min(height - m, Math.max(m, ((1 - ndcY * k) / 2) * height));
  out.angleRad = Math.atan2((-ndcY * height) / 2, (ndcX * width) / 2);
  return out;
}

const unprojectDir = new THREE.Vector3();

/**
 * 画面の位置（正規化デバイス座標）を、指定の高さの水平面の点へ戻す（割り当てなし）
 * @param camera カメラ（行列は更新済み）
 * @param ndcX 正規化デバイス座標 X
 * @param ndcY 同 Y（上が +）
 * @param height 水平面の高さ（Three.js Y）
 * @param out 書き込み先
 * @returns 面と交われば true
 */
export function unprojectToHeight(
  camera: THREE.Camera,
  ndcX: number,
  ndcY: number,
  height: number,
  out: THREE.Vector3,
): boolean {
  out.setFromMatrixPosition(camera.matrixWorld);
  const dir = unprojectDir.set(ndcX, ndcY, 0.5).unproject(camera).sub(out);
  const t = (height - out.y) / dir.y;
  if (!Number.isFinite(t) || t <= 0) return false;
  out.addScaledVector(dir, t);
  return true;
}

/**
 * 矢印の重ね表示（DOM。要素は作り置きして使い回す）
 */
export class PlayerPointerOverlay {
  private readonly elements: HTMLElement[] = [];
  private readonly outlineEl: HTMLDivElement;
  private outlineUsed = false;
  private readonly arrowSizeScale = detectTouchDevice() ? 2 : 1;
  private used = 0;

  /**
   * @param root 重ねる先（ゲーム画面のコンテナ）
   * @param capacity 同時に出す最大数
   */
  constructor(root: HTMLElement, capacity = 8) {
    for (let i = 0; i < capacity; i++) {
      const el = document.createElement('div');
      el.className = 'player-pointer';
      el.style.cssText =
        'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:40;display:none;' +
        'border-left:11px solid transparent;border-right:11px solid transparent;border-top:18px solid currentColor;' +
        'filter:drop-shadow(0 0 2px #000) drop-shadow(0 0 1px #000);will-change:transform;';
      root.appendChild(el);
      this.elements.push(el);
    }

    // 目的地用の縁のみ（塗りつぶし無し）矢印要素
    this.outlineEl = document.createElement('div');
    this.outlineEl.className = 'destination-pointer-outline';
    this.outlineEl.style.cssText =
      'position:absolute;left:0;top:0;width:24px;height:22px;pointer-events:none;z-index:40;display:none;' +
      'transform-origin:center center;filter:drop-shadow(0 0 2px #000) drop-shadow(0 0 1px #000);will-change:transform;';
    this.outlineEl.innerHTML =
      '<svg viewBox="0 0 24 22" width="24" height="22" style="overflow:visible;display:block">' +
      '<polygon points="2,2 22,2 12,20" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="miter" />' +
      '</svg>';
    root.appendChild(this.outlineEl);
  }

  /** 1 フレームの書き込みを始める */
  begin(): void {
    this.used = 0;
    this.outlineUsed = false;
  }

  /**
   * 画面内と画面端の矢印を表示し、タッチ端末では矢印の中心を基準に拡大する。
   * @param colorHex 色
   * @param p 位置と向き
   */
  push(colorHex: string, p: ScreenPointer): void {
    if (p.mode === 'far' || p.mode === 'transition' || this.used >= this.elements.length) return;
    const el = this.elements[this.used++];
    // 三角形は下向き（π/2）が基準
    const rot = p.angleRad - Math.PI / 2;
    const y = p.mode === 'onscreen' ? p.y - ONSCREEN_LIFT_PX : p.y;
    el.style.transform = `translate(${p.x - 11}px, ${y - 9}px) rotate(${rot}rad) scale(${this.arrowSizeScale})`;
    if (el.dataset.mode !== p.mode) el.dataset.mode = p.mode;
    if (el.dataset.color !== colorHex) {
      el.dataset.color = colorHex;
      el.style.color = colorHex;
    }
    if (el.style.display !== 'block') el.style.display = 'block';
  }

  /**
   * 目的地用の縁のみ（塗りつぶし無し）矢印を表示する。
   * @param colorHex 線の色
   * @param p 位置と向き
   */
  pushOutline(colorHex: string, p: ScreenPointer): void {
    if (p.mode === 'far' || p.mode === 'transition') return;
    this.outlineUsed = true;
    const rot = p.angleRad - Math.PI / 2;
    const y = p.mode === 'onscreen' ? p.y - ONSCREEN_LIFT_PX : p.y;
    this.outlineEl.style.transform = `translate(${p.x - 12}px, ${y - 11}px) rotate(${rot}rad) scale(${this.arrowSizeScale})`;
    if (this.outlineEl.dataset.mode !== p.mode) this.outlineEl.dataset.mode = p.mode;
    if (this.outlineEl.dataset.color !== colorHex) {
      this.outlineEl.dataset.color = colorHex;
      this.outlineEl.style.color = colorHex;
    }
    if (this.outlineEl.style.display !== 'block') this.outlineEl.style.display = 'block';
  }

  /** 1 フレームの書き込みを終える（使わなかった要素を隠す） */
  end(): void {
    for (let i = this.used; i < this.elements.length; i++) {
      const el = this.elements[i];
      if (el.style.display !== 'none') el.style.display = 'none';
    }
    if (!this.outlineUsed && this.outlineEl.style.display !== 'none') {
      this.outlineEl.style.display = 'none';
    }
  }

  /** 要素を取り除く */
  dispose(): void {
    for (const el of this.elements) el.remove();
    this.outlineEl.remove();
    this.elements.length = 0;
    this.used = 0;
    this.outlineUsed = false;
  }
}
