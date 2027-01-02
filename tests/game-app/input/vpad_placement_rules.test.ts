// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  resolveVpadFrame,
  resolveVpadTouchArea,
  VPAD_BASE_HEIGHT,
  VPAD_BASE_WIDTH,
  VPAD_DESIGN_SAFE_AREA,
} from '../../../src/game-app/input/vpadLayout';
import { applyVpadRect, clearVpadRect, readSafeAreaInsets } from '../../../src/game-app/input/vpadPlacement';

const NOTCH = { top: 20, right: 30, bottom: 50, left: 60 };
/** ノッチの内側にさらに必要な余白 */
const INNER = { top: 45, right: 55, bottom: 65, left: 75 };
const SAFE = {
  top: NOTCH.top + INNER.top,
  right: NOTCH.right + INNER.right,
  bottom: NOTCH.bottom + INNER.bottom,
  left: NOTCH.left + INNER.left,
};

describe('タッチ配置の枠', () => {
  it.each([
    ['横が足りない画面では幅', 1600, 1200, (1600 - 60 - 30) / VPAD_BASE_WIDTH],
    ['縦が足りない画面では高さ', 2400, 930, (930 - 20 - 50) / VPAD_BASE_HEIGHT],
  ])('%sを基準に倍率を決め、四辺を余白の不足分だけ内側へ寄せる', (_label, w, h, scale) => {
    const frame = resolveVpadFrame(w, h, NOTCH, SAFE);
    const design = VPAD_DESIGN_SAFE_AREA;
    const left = SAFE.left - design.left * scale;
    const right = w - SAFE.right + design.right * scale;
    const top = SAFE.top - design.top * scale;
    const bottom = h - SAFE.bottom + design.bottom * scale;
    expect(frame.scale).toBeCloseTo(scale, 10);
    expect(frame.usableLeft).toBeCloseTo(left, 8);
    expect(frame.usableRight).toBeCloseTo(right, 8);
    expect(frame.usableTop).toBeCloseTo(top, 8);
    expect(frame.usableBottom).toBeCloseTo(bottom, 8);
    expect(frame.centerX).toBeCloseTo((left + right) / 2, 8);
    expect(frame.centerY).toBeCloseTo((top + bottom) / 2, 8);
  });

  it('触れる範囲は起点からのずれと大きさに倍率を掛ける', () => {
    const frame = resolveVpadFrame(VPAD_BASE_WIDTH * 2, VPAD_BASE_HEIGHT * 2, { top: 0, right: 0, bottom: 0, left: 0 });
    const area = { anchor: 'top-left', x: 15, y: 25, w: 100, h: 40 } as const;
    expect(resolveVpadTouchArea(frame, area)).toEqual({ left: 30, top: 50, width: 200, height: 80 });
  });
});

describe('タッチ部品の位置をスタイルへ書く', () => {
  const RECT = { left: 100, top: 70, width: 30, height: 20 };

  it('包含ブロックの左上を引いた絶対配置にし、右と下は auto にする', () => {
    const el = document.createElement('div');
    applyVpadRect(el, RECT, { left: 12, top: 7 });
    const { position, left, top, width, height, right, bottom } = el.style;
    expect({ position, left, top, width, height, right, bottom }).toEqual({
      position: 'absolute',
      left: '88px',
      top: '63px',
      width: '30px',
      height: '20px',
      right: 'auto',
      bottom: 'auto',
    });
  });

  it('解除すると配置の指定だけがすべて消える', () => {
    const el = document.createElement('div');
    el.style.color = 'red';
    applyVpadRect(el, RECT);
    expect(el.style.left).toBe('100px');
    clearVpadRect(el);
    expect(el.style.length).toBe(1);
    expect(el.style.color).toBe('red');
  });

  it('計測用要素の余白を辺ごとに読み、指定の無い辺は 0 にする', () => {
    const el = document.createElement('div');
    el.style.paddingTop = '11px';
    el.style.paddingRight = '12.5px';
    el.style.paddingLeft = '14px';
    document.body.appendChild(el);
    expect(readSafeAreaInsets(el)).toEqual({ top: 11, right: 12.5, bottom: 0, left: 14 });
    el.remove();
  });
});
