// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  computeScreenPointer,
  PlayerPointerOverlay,
  POINTER_EDGE_MARGIN_PX,
  POINTER_NEAR_NDC,
  type ScreenPointer,
} from '../src/ui/ScreenPointer';

const W = 1280;
const H = 720;

/**
 * 結果の入れ物
 * @returns 空の結果
 */
function fresh(): ScreenPointer {
  return { mode: 'far', x: 0, y: 0, angleRad: 0 };
}

/** 矢印の要素のセレクタ */
const POINTER_SELECTOR = '.player-pointer';

describe('他プレイヤーの位置を指す矢印（Phase 7 フィードバック）', () => {
  it('同じ画面に入っていれば、その位置（画面の座標）を返し、下向きに指す', () => {
    const r = computeScreenPointer(0.5, -0.5, false, W, H, fresh());
    expect(r.mode).toBe('onscreen');
    expect(r.x).toBeCloseTo(W * 0.75);
    expect(r.y).toBeCloseTo(H * 0.75);
    expect(r.angleRad).toBeCloseTo(Math.PI / 2);
  });

  it('画面の外でも画面に入る手前の距離なら、その方向の画面の端（余白の内側）を指す', () => {
    const right = computeScreenPointer(1.6, 0, false, W, H, fresh());
    expect(right.mode).toBe('edge');
    expect(right.x).toBeCloseTo(W - POINTER_EDGE_MARGIN_PX);
    expect(right.y).toBeCloseTo(H / 2);
    expect(right.angleRad).toBeCloseTo(0);
    const up = computeScreenPointer(0, 1.5, false, W, H, fresh());
    expect(up.mode).toBe('edge');
    expect(up.y).toBeCloseTo(POINTER_EDGE_MARGIN_PX);
    expect(up.angleRad).toBeCloseTo(-Math.PI / 2);
    const corner = computeScreenPointer(-1.8, -1.8, false, W, H, fresh());
    expect(corner.mode).toBe('edge');
    expect(corner.x).toBeGreaterThanOrEqual(POINTER_EDGE_MARGIN_PX - 1e-6);
    expect(corner.y).toBeLessThanOrEqual(H - POINTER_EDGE_MARGIN_PX + 1e-6);
    // 画面の座標で見た向き（右下 = 角度は 0〜π/2）
    expect(corner.angleRad).toBeGreaterThan(Math.PI / 2);
    expect(corner.angleRad).toBeLessThan(Math.PI);
  });

  it('それより遠い・カメラの後ろなら画面には出さない（従来の自機の周りの矢印に任せる）', () => {
    expect(computeScreenPointer(POINTER_NEAR_NDC + 0.1, 0, false, W, H, fresh()).mode).toBe('far');
    expect(computeScreenPointer(0, 0, true, W, H, fresh()).mode).toBe('far');
  });

  it('重ね表示は使い回しの要素で、画面内は頭上の下向き矢印・画面外は端の矢印を色付きで出す', () => {
    const root = document.createElement('div');
    const overlay = new PlayerPointerOverlay(root, 4);
    expect(root.querySelectorAll(POINTER_SELECTOR)).toHaveLength(4);
    overlay.begin();
    overlay.push('#ff0000', computeScreenPointer(0, 0, false, W, H, fresh()));
    overlay.push('#00ff00', computeScreenPointer(1.5, 0, false, W, H, fresh()));
    overlay.end();
    const els = [...root.querySelectorAll<HTMLElement>(POINTER_SELECTOR)];
    expect(els.filter((e) => e.style.display !== 'none')).toHaveLength(2);
    expect(els[0].dataset.mode).toBe('onscreen');
    expect(els[1].dataset.mode).toBe('edge');
    expect(els[0].style.color).toBe('rgb(255, 0, 0)');
    overlay.begin();
    overlay.end();
    expect(els.filter((e) => e.style.display !== 'none')).toHaveLength(0);
    overlay.dispose();
    expect(root.querySelectorAll(POINTER_SELECTOR)).toHaveLength(0);
  });
});
