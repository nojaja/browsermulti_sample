// @vitest-environment jsdom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeScreenPointer,
  PlayerPointerOverlay,
  POINTER_BLEND_START_NDC,
  POINTER_EDGE_MARGIN_PX,
  POINTER_NEAR_NDC,
  type ScreenPointer,
  unprojectToHeight,
} from '../../../src/game-app/ui/ScreenPointer';

const W = 1280;
const H = 720;

/**
 * 結果の入れ物
 * @returns 空の結果
 */
function fresh(): ScreenPointer {
  return { mode: 'far', x: 0, y: 0, angleRad: 0, blend: 0 };
}

/** 矢印の要素のセレクタ */
const POINTER_SELECTOR = '.player-pointer';

describe('他プレイヤーの位置を指す矢印（Phase 7 フィードバック）', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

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
    expect(computeScreenPointer(POINTER_BLEND_START_NDC + 0.01, 0, false, W, H, fresh()).mode).toBe('far');
    expect(computeScreenPointer(0, 0, true, W, H, fresh()).mode).toBe('far');
  });

  it.each([
    [0, 1],
    [5, 2],
  ])('タッチ点数 %i の端末では頭上と画面端の矢印を %i 倍で表示する', (touchPoints, scale) => {
    vi.stubGlobal('navigator', { ...navigator, maxTouchPoints: touchPoints });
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
    for (const el of els.slice(0, 2)) {
      expect(el.style.transform).toContain(`scale(${scale})`);
    }
    expect(els[0].style.color).toBe('rgb(255, 0, 0)');
    overlay.begin();
    overlay.end();
    expect(els.filter((e) => e.style.display !== 'none')).toHaveLength(0);
    overlay.dispose();
    expect(root.querySelectorAll(POINTER_SELECTOR)).toHaveLength(0);
  });
});

describe('通常の矢印から画面端の矢印への移動（Phase 7 フィードバック）', () => {
  it('画面の 2.5 倍から 2.2 倍の間は移動中で、距離に合わせた割合（0 = 通常の矢印、1 = 画面端）と画面端の位置を返す', () => {
    expect(POINTER_BLEND_START_NDC).toBeCloseTo(2.5, 9);
    expect(POINTER_NEAR_NDC).toBeCloseTo(2.2, 9);
    const mid = computeScreenPointer((POINTER_BLEND_START_NDC + POINTER_NEAR_NDC) / 2, 0, false, W, H, fresh());
    expect(mid.mode).toBe('transition');
    expect(mid.blend).toBeCloseTo(0.5, 9);
    expect(mid.x).toBeCloseTo(W - POINTER_EDGE_MARGIN_PX);
    expect(mid.y).toBeCloseTo(H / 2);
    const start = computeScreenPointer(0, -POINTER_BLEND_START_NDC, false, W, H, fresh());
    expect(start.mode).toBe('transition');
    expect(start.blend).toBeCloseTo(0, 9);
    const near = computeScreenPointer(0, -(POINTER_NEAR_NDC + 0.03), false, W, H, fresh());
    expect(near.blend).toBeCloseTo(0.9, 9);
    expect(near.y).toBeCloseTo(H - POINTER_EDGE_MARGIN_PX);
    expect(computeScreenPointer(POINTER_NEAR_NDC, 0, false, W, H, fresh()).mode).toBe('edge');
  });

  it('移動中は画面の重ね表示には出さない（通常の矢印が動いて受け持つ）', () => {
    const root = document.createElement('div');
    const overlay = new PlayerPointerOverlay(root, 2);
    overlay.begin();
    overlay.push('#ff0000', computeScreenPointer(2.35, 0, false, W, H, fresh()));
    overlay.end();
    const els = [...root.querySelectorAll<HTMLElement>(POINTER_SELECTOR)];
    expect(els.filter((e) => e.style.display !== 'none')).toHaveLength(0);
    overlay.dispose();
  });

  it('画面の位置を指定の高さの水平面へ戻すと、その面の点の投影と一致する', () => {
    const camera = new THREE.PerspectiveCamera(48, W / H, 1, 400);
    camera.position.set(10, 40, 30);
    camera.lookAt(10, 0, 20);
    camera.updateMatrixWorld(true);
    const world = new THREE.Vector3(25, 0.45, 8);
    const ndc = world.clone().project(camera);
    const out = new THREE.Vector3();
    expect(unprojectToHeight(camera, ndc.x, ndc.y, 0.45, out)).toBe(true);
    expect(out.x).toBeCloseTo(25, 4);
    expect(out.y).toBeCloseTo(0.45, 6);
    expect(out.z).toBeCloseTo(8, 4);
    // 水平線より上（面と交わらない）は false
    expect(unprojectToHeight(camera, 0, 50, 0.45, out)).toBe(false);
  });
});
