import { describe, expect, it } from 'vitest';
import {
  insetsForRotatedView,
  PLAN_F_LAYOUT,
  type PlanFPartId,
  resolveVpadFrame,
  resolveVpadPart,
  resolveVpadTouchArea,
  VPAD_ZERO_INSETS,
} from '../../../src/game-app/input/vpadLayout';

/** 設計書第15版 §3 の基準解像度（760x440）上の部品中心の絶対座標 */
const DESIGN_CENTERS: [PlanFPartId, number, number][] = [
  ['moveStick', 78, 300],
  ['enterLeft', 54, 204],
  ['enterRight', 696, 204],
  ['inventory', 660, 144],
  ['fire', 660, 300],
  ['jump', 708, 384],
  ['handbrake', 624, 384],
  ['horn', 624, 204],
];

/**
 * 解決済み矩形の中心座標を返す。
 * @param rect 左上基準の矩形
 * @param rect.left 左端
 * @param rect.top 上端
 * @param rect.width 幅
 * @param rect.height 高さ
 * @returns 中心座標 [x, y]
 */
function centerOf(rect: { left: number; top: number; width: number; height: number }): [number, number] {
  return [rect.left + rect.width / 2, rect.top + rect.height / 2];
}

describe('VPad レイアウト解決（設計書のアンカー起点・短辺基準スケール・ノッチ除外規約）', () => {
  it('基準解像度等倍（ノッチ 0）では設計書 §3 の絶対座標と完全一致する', () => {
    const frame = resolveVpadFrame(760, 440, VPAD_ZERO_INSETS);
    expect(frame.scale).toBe(1);
    for (const [id, cx, cy] of DESIGN_CENTERS) {
      const rect = resolveVpadPart(frame, PLAN_F_LAYOUT[id]);
      expect(centerOf(rect), id).toEqual([cx, cy]);
      expect([rect.width, rect.height], id).toEqual([PLAN_F_LAYOUT[id].w, PLAN_F_LAYOUT[id].h]);
    }
    // 左スティックのタッチ領域は左下アンカー起点の左上基準矩形 (0, 60, 334, 380)
    expect(resolveVpadTouchArea(frame, PLAN_F_LAYOUT.moveArea)).toEqual({ left: 0, top: 60, width: 334, height: 380 });
  });

  it('ノッチを除いた有効領域で短辺基準スケールを求め、アンカー起点からの相対座標 × scale で解決する', () => {
    // 1688x780 の横向き端末、左右にノッチ 94px（有効幅 1500 → 1500/760=1.97, 780/440=1.77 → 高さ基準）
    const notch = { top: 0, right: 94, bottom: 0, left: 94 };
    const frame = resolveVpadFrame(1688, 780, notch);
    const scale = 780 / 440;
    expect(frame.scale).toBeCloseTo(scale, 10);
    expect(frame.usableLeft).toBe(94);
    expect(frame.usableRight).toBe(1688 - 94);
    expect(frame.usableBottom).toBe(780);

    const jump = resolveVpadPart(frame, PLAN_F_LAYOUT.jump);
    const [jx, jy] = centerOf(jump);
    expect(jx).toBeCloseTo(1688 - 94 - 52 * scale, 6);
    expect(jy).toBeCloseTo(780 - 56 * scale, 6);
    expect(jump.width).toBeCloseTo(64 * scale, 6);

    const enterLeft = resolveVpadPart(frame, PLAN_F_LAYOUT.enterLeft);
    expect(centerOf(enterLeft)[0]).toBeCloseTo(94 + 54 * scale, 6);

    const area = resolveVpadTouchArea(frame, PLAN_F_LAYOUT.moveArea);
    expect(area.left).toBe(94);
    expect(area.top).toBeCloseTo(780 - 380 * scale, 6);
    expect(area.width).toBeCloseTo(334 * scale, 6);
  });

  it('ノッチ以外の残余セーフエリアは designSafeArea × scale を超えた分だけアンカーを内側へ寄せる', () => {
    // 等倍・下辺にホームバー 30px（ノッチではない）→ extraSafe.bottom = max(0, 30 - 10 * 1) = 20
    const safeArea = { top: 0, right: 0, bottom: 30, left: 0 };
    const frame = resolveVpadFrame(760, 440, VPAD_ZERO_INSETS, safeArea);
    expect(frame.scale).toBe(1);
    expect(frame.usableBottom).toBe(420);
    // 設計マージン以下の残余セーフエリアは追加オフセット 0
    const small = resolveVpadFrame(760, 440, VPAD_ZERO_INSETS, { top: 0, right: 10, bottom: 0, left: 0 });
    expect(small.usableRight).toBe(760);
  });

  it('中央系アンカーは有効領域の中心を起点とする', () => {
    const frame = resolveVpadFrame(900, 440, { top: 0, right: 0, bottom: 0, left: 100 });
    expect(frame.centerX).toBe(500);
    const rect = resolveVpadPart(frame, { anchor: 'top-center', x: 0, y: 20, w: 40, h: 40 });
    expect(centerOf(rect)).toEqual([500, 20]);
  });

  it('縦持ち 90 度回転表示では端末のセーフエリアを回転後のローカル座標系の辺へ読み替える', () => {
    // rotate(90deg): ローカル左=端末上、ローカル右=端末下、ローカル上=端末右、ローカル下=端末左
    expect(insetsForRotatedView({ top: 47, right: 1, bottom: 34, left: 2 }, true)).toEqual({
      top: 1,
      right: 34,
      bottom: 2,
      left: 47,
    });
    const insets = { top: 5, right: 6, bottom: 7, left: 8 };
    expect(insetsForRotatedView(insets, false)).toEqual(insets);
  });
});
