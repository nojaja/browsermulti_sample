import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeLogicalViewportSize,
  detectTouchDevice,
  isTouchPrimaryDevice,
  mapPointerOffsetToStick,
  shouldRotatePortraitViewport,
} from '../../../src/game-app/ui/orientation';

afterEach(() => vi.unstubAllGlobals());

describe('タッチ端末と画面の向き', () => {
  it.each([
    [false, 0, false],
    [true, 0, true],
    [false, 1, true],
  ])('粗いポインターが %s で最大タッチ点数が %d の場合、タッチ端末判定は %s', (coarse, touchPoints, expected) => {
    const matchMedia = vi.fn().mockReturnValue({ matches: coarse });
    vi.stubGlobal('window', { matchMedia });
    vi.stubGlobal('navigator', { maxTouchPoints: touchPoints });
    expect(detectTouchDevice()).toBe(expected);
    expect(matchMedia).toHaveBeenCalledWith('(pointer: coarse)');
  });

  it.each([undefined, {}])('メディアクエリが使えない場合 (%j) は最大タッチ点数から判定する', (window) => {
    vi.stubGlobal('window', window);
    vi.stubGlobal('navigator', { maxTouchPoints: 1 });
    expect(detectTouchDevice()).toBe(true);
  });

  it.each([
    [true, true],
    [false, false],
  ])(
    'タッチ主体の判定は、主に使うポインターの粗さ (%s) だけで決まり、タッチ画面の有無に依らない',
    (coarse, expected) => {
      vi.stubGlobal('window', { matchMedia: vi.fn().mockReturnValue({ matches: coarse }) });
      vi.stubGlobal('navigator', { maxTouchPoints: coarse ? 0 : 10 });
      expect(isTouchPrimaryDevice()).toBe(expected);
    },
  );

  it('navigator がなければメディアクエリだけで判定する', () => {
    vi.stubGlobal('navigator', undefined);
    vi.stubGlobal('window', undefined);
    expect(detectTouchDevice()).toBe(false);
    vi.stubGlobal('window', { matchMedia: vi.fn().mockReturnValue({ matches: true }) });
    expect(detectTouchDevice()).toBe(true);
  });

  it.each([
    [true, 390, 844, true],
    [true, 844, 390, false],
    [true, 500, 500, false],
    [false, 390, 844, false],
  ])('タッチ端末が %s で画面が %d×%d の場合、回転判定は %s', (touch, width, height, expected) => {
    expect(shouldRotatePortraitViewport(touch, width, height)).toBe(expected);
  });

  it.each([
    [390, 844, true, { width: 844, height: 390 }],
    [390, 844, false, { width: 390, height: 844 }],
    [844, 390, false, { width: 844, height: 390 }],
  ])('%d×%d の画面で回転状態が %s のとき、論理ビューポートは %j', (width, height, rotated, expected) => {
    expect(computeLogicalViewportSize(width, height, rotated)).toEqual(expected);
  });

  it.each([
    [30, -20, false, { x: 30, y: -20 }],
    [0, 40, true, { x: 40, y: -0 }],
    [40, 0, true, { x: 0, y: -40 }],
  ])('画面変位 (%d, %d) で回転状態が %s のとき、スティック変位は %j', (dx, dy, rotated, expected) => {
    expect(mapPointerOffsetToStick(dx, dy, rotated)).toEqual(expected);
  });
});
