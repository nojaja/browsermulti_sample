import { describe, expect, it } from 'vitest';
import { computePointerNdc } from '../../../src/game-app/input/mouseAim';

describe('カジュアル操作のポインターNDC変換 (縦向き90度回転対応)', () => {
  const rect = { left: 0, top: 0, width: 400, height: 800 };

  it('通常表示 (isPortraitRotated=false) ではクライアント座標をそのまま NDC (-1..1) へ変換する', () => {
    expect(computePointerNdc(400, 0, rect, false)).toEqual({ x: 1, y: 1 });
    expect(computePointerNdc(0, 800, rect, false)).toEqual({ x: -1, y: -1 });
    expect(computePointerNdc(200, 400, rect, false)).toEqual({ x: 0, y: 0 });
  });

  it('スマホ縦向き90度時計回り回転 (isPortraitRotated=true) では論理画面の右・上・左・下が正しい NDC に変換される', () => {
    // 物理画面右辺中央 (clientX=400, clientY=400) -> 回転後ゲーム画面の上端中央 (x=0, y=+1)
    expect(computePointerNdc(400, 400, rect, true)).toEqual({ x: 0, y: 1 });
    // 物理画面下辺中央 (clientX=200, clientY=800) -> 回転後ゲーム画面の右端中央 (x=+1, y=0)
    expect(computePointerNdc(200, 800, rect, true)).toEqual({ x: 1, y: 0 });
    // 物理画面左辺中央 (clientX=0, clientY=400) -> 回転後ゲーム画面の下端中央 (x=0, y=-1)
    expect(computePointerNdc(0, 400, rect, true)).toEqual({ x: 0, y: -1 });
    // 物理画面上辺中央 (clientX=200, clientY=0) -> 回転後ゲーム画面の左端中央 (x=-1, y=0)
    expect(computePointerNdc(200, 0, rect, true)).toEqual({ x: -1, y: 0 });
  });

  it('キャンバス矩形にオフセット (left/top != 0) がある場合でも正しく中心が (0, 0) になる', () => {
    const offsetRect = { left: 100, top: 50, width: 400, height: 800 };
    expect(computePointerNdc(300, 450, offsetRect, false)).toEqual({ x: 0, y: 0 });
    expect(computePointerNdc(100, 50, offsetRect, false)).toEqual({ x: -1, y: 1 });
  });

  it('矩形の幅または高さが 0 以下の場合は null を返す', () => {
    expect(computePointerNdc(10, 10, { left: 0, top: 0, width: 0, height: 100 }, false)).toBeNull();
    expect(computePointerNdc(10, 10, { left: 0, top: 0, width: 100, height: 0 }, false)).toBeNull();
    expect(computePointerNdc(10, 10, { left: 0, top: 0, width: -10, height: 100 }, false)).toBeNull();
    expect(computePointerNdc(10, 10, { left: 0, top: 0, width: 100, height: -10 }, false)).toBeNull();
  });
});
