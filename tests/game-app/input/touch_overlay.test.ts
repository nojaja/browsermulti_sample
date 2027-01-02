// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { normalizeTouchControlMode, type TouchControlMode, TouchOverlay } from '../../../src/game-app/input/TouchOverlay';
import { createRect, dispatchPointer, parseTranslate, RecordingTouchInput } from '../../helpers/app/touchPointerFixture';

const ZERO = 'translate(0px, 0px)';
const REVERSING_CLASS = 'is-reversing';
/** 攻撃ボタン中心（createRect(300, 200, 76, 76)） */
const FIRE_CX = 338;
const FIRE_CY = 238;
/** ブレーキボタン基準（createRect(320, 310, 72, 62) の下端 - 18） */
const JUMP_CX = 356;
const JUMP_CY = 354;
/** 左スティック中心（createRect(24, 200, 112, 112)） */
const STICK_CX = 80;
const STICK_CY = 256;

/** テスト用に生成した TouchOverlay と主要要素 */
interface OverlayKit {
  input: RecordingTouchInput;
  overlay: TouchOverlay;
  fireBtn: HTMLButtonElement;
  fireKnob: HTMLDivElement;
  fireLabel: HTMLSpanElement;
  jumpBtn: HTMLButtonElement;
  jumpKnob: HTMLDivElement;
  jumpLabel: HTMLSpanElement;
  jumpHint: HTMLSpanElement;
  reverseBtn: HTMLButtonElement;
  enterBtn: HTMLButtonElement;
  enterSubBtn: HTMLButtonElement;
  subJumpBtn: HTMLButtonElement;
  leftZone: HTMLDivElement;
  stickKnob: HTMLDivElement;
  fireCapture: ReturnType<typeof vi.fn>;
  jumpCapture: ReturnType<typeof vi.fn>;
  stickCapture: ReturnType<typeof vi.fn>;
}

/**
 * 指定方式・乗車状態の TouchOverlay を生成し、各ボタンの矩形とポインタ捕捉をモックする。
 * @param mode スマホ操作方式
 * @param inVehicle 乗車中なら true
 * @returns 生成したオーバーレイと主要要素
 */
function setup(mode: TouchControlMode, inVehicle = false): OverlayKit {
  const input = new RecordingTouchInput();
  const overlay = new TouchOverlay(input.asInputManager());
  overlay.setControlMode(mode);
  overlay.setInVehicle(inVehicle);
  /**
   * セレクタに一致する要素の取得。
   * @param sel CSS セレクタ
   * @returns 一致した要素
   */
  const q = <T extends HTMLElement>(sel: string): T => overlay.root.querySelector(sel) as T;
  const fireBtn = q<HTMLButtonElement>('[data-action="fire"]');
  const jumpBtn = q<HTMLButtonElement>('[data-action="jump"]');
  const leftZone = q<HTMLDivElement>('.touch-left-zone');
  vi.spyOn(fireBtn, 'getBoundingClientRect').mockReturnValue(createRect(300, 200, 76, 76));
  vi.spyOn(jumpBtn, 'getBoundingClientRect').mockReturnValue(createRect(320, 310, 72, 62));
  vi.spyOn(q('.touch-stick-base'), 'getBoundingClientRect').mockReturnValue(createRect(24, 200, 112, 112));
  const fireCapture = vi.fn();
  const jumpCapture = vi.fn();
  const stickCapture = vi.fn();
  fireBtn.setPointerCapture = fireCapture;
  jumpBtn.setPointerCapture = jumpCapture;
  leftZone.setPointerCapture = stickCapture;
  return {
    input,
    overlay,
    fireBtn,
    fireKnob: q('.touch-fire-knob'),
    fireLabel: q('[data-action="fire"] .touch-btn-label'),
    jumpBtn,
    jumpKnob: q('.touch-jump-knob'),
    jumpLabel: q('[data-action="jump"] .touch-btn-label'),
    jumpHint: q('.touch-jump-reverse-hint'),
    reverseBtn: q('[data-action="reverse"]'),
    enterBtn: q('[data-action="enter"]'),
    enterSubBtn: q('[data-action="enter-sub"]'),
    subJumpBtn: q('[data-action="jump-sub"]'),
    leftZone,
    stickKnob: q('.touch-stick-knob'),
    fireCapture,
    jumpCapture,
    stickCapture,
  };
}

/**
 * ノブ要素の translate オフセットが期待値に近いことを検証する。
 * @param el ノブ要素
 * @param x 期待 X オフセット
 * @param y 期待 Y オフセット
 */
function expectKnobAt(el: HTMLElement, x: number, y: number): void {
  const offset = parseTranslate(el.style.transform);
  expect(offset).not.toBeNull();
  const [ox, oy] = offset ?? [Number.NaN, Number.NaN];
  expect(ox).toBeCloseTo(x, 5);
  expect(oy).toBeCloseTo(y, 5);
}

/**
 * バブリングしないキャンセル可能イベントを要素へ送る。
 * @param el 対象要素
 * @param type イベント種別
 * @returns 既定動作が抑止されたなら true
 */
function isDefaultPrevented(el: HTMLElement, type: string): boolean {
  const ev = new Event(type, { bubbles: false, cancelable: true });
  el.dispatchEvent(ev);
  return ev.defaultPrevented;
}

/**
 * 照準角が左向き（±PI）であることを検証する。
 * @param angle 照準角
 */
function expectLeftward(angle: number | null): void {
  expect(angle).not.toBeNull();
  expect(Math.abs(Math.abs(angle ?? 0) - Math.PI)).toBeLessThan(1e-9);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('normalizeTouchControlMode', () => {
  it.each([
    ['plan_a', 'plan_a'],
    ['plan_b', 'plan_b'],
    ['plan_d', 'plan_d'],
    ['plan_e', 'plan_e'],
    [undefined, 'plan_f'],
    [null, 'plan_f'],
    ['plan_c', 'plan_f'],
    ['', 'plan_f'],
    [1, 'plan_f'],
  ] as const)('%s は %s に正規化する（有効値はそのまま、不正値は plan_f）', (value, expected) => {
    expect(normalizeTouchControlMode(value)).toBe(expected);
  });
});

describe('TouchOverlay: DOM 構築', () => {
  it('ルート・スティック・各ボタンのクラス・ラベル・data-action を構築する', () => {
    const kit = setup('plan_a');
    expect(kit.overlay.root.className).toContain('touch-overlay');
    expect(kit.overlay.root.querySelector('.touch-left-zone > .touch-stick-base > .touch-stick-knob')).not.toBeNull();
    expect(kit.subJumpBtn.className).toBe('touch-btn touch-btn-jump-sub');
    expect(kit.subJumpBtn.textContent).toBe('🦘');
    expect(kit.enterSubBtn.className).toBe('touch-btn touch-btn-enter touch-btn-enter-sub');
    expect(kit.enterBtn.className).toBe('touch-btn touch-btn-enter');
    expect(kit.reverseBtn.className).toContain('touch-btn-reverse');
    expect(kit.fireLabel.className).toBe('touch-btn-label');
    expect(kit.fireKnob.className).toBe('touch-fire-knob');
    expect(kit.jumpLabel.className).toBe('touch-btn-label');
    expect(kit.jumpKnob.className).toBe('touch-jump-knob');
    expect(kit.jumpHint.textContent).toBe('↩️ 後進');
  });

  it('ルート・攻撃・跳躍・各ボタン自身が touchend / dblclick / gesturestart の既定動作を抑止する', () => {
    const kit = setup('plan_b');
    for (const el of [kit.overlay.root, kit.fireBtn, kit.jumpBtn, kit.enterBtn, kit.subJumpBtn]) {
      expect(isDefaultPrevented(el, 'touchend')).toBe(true);
      expect(isDefaultPrevented(el, 'dblclick')).toBe(true);
      expect(isDefaultPrevented(el, 'gesturestart')).toBe(true);
    }
  });

  it('touchend リスナーは passive: false で登録する', () => {
    let owner: object = HTMLElement.prototype;
    while (!Object.hasOwn(owner, 'addEventListener')) owner = Object.getPrototypeOf(owner);
    const spy = vi.spyOn(owner as EventTarget, 'addEventListener');
    setup('plan_a');
    const touchendCalls = spy.mock.calls.filter(([type]) => type === 'touchend');
    expect(touchendCalls).toHaveLength(9);
    for (const call of touchendCalls) {
      expect(call[2]).toEqual({ passive: false });
    }
  });
});

describe('TouchOverlay: ホールド・タップボタン', () => {
  it.each(['pointerup', 'pointercancel', 'pointerleave'])(
    'サブ跳躍ボタンは押下で JUMP を有効化し %s で解除する',
    (releaseType) => {
      const kit = setup('plan_d');
      const down = dispatchPointer(kit.subJumpBtn, 'pointerdown', 1, 0, 0);
      expect(down.defaultPrevented).toBe(true);
      expect(kit.input.actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
      dispatchPointer(kit.subJumpBtn, releaseType, 1, 0, 0);
      expect(kit.input.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
    },
  );

  it('乗降ボタンは押下ごとに ENTER_EXIT ワンショットを発火する', () => {
    const kit = setup('plan_b');
    dispatchPointer(kit.enterBtn, 'pointerdown', 1, 0, 0);
    expect(kit.input.oneShots).toEqual([InputAction.ENTER_EXIT]);
  });
});

describe('TouchOverlay: 後進ボタン', () => {
  it('案B乗車時はトグル動作で、指を離しても後進が維持される', () => {
    const kit = setup('plan_b', true);
    dispatchPointer(kit.reverseBtn, 'pointerdown', 1, 0, 0);
    expect(kit.input.reverse).toBe(true);
    expect(kit.reverseBtn.textContent).toBe('⬆️ 前進');
    expect(kit.reverseBtn.classList.contains('is-active')).toBe(true);
    dispatchPointer(kit.reverseBtn, 'pointerup', 1, 0, 0);
    expect(kit.input.reverse).toBe(true);
    dispatchPointer(kit.reverseBtn, 'pointerdown', 2, 0, 0);
    expect(kit.input.reverse).toBe(false);
    expect(kit.reverseBtn.textContent).toBe('↩️ 後進');
    expect(kit.reverseBtn.classList.contains('is-active')).toBe(false);
  });

  it.each(['pointerup', 'pointercancel', 'pointerleave'])(
    '案E乗車時は押下中のみ後進で、%s で解除する',
    (releaseType) => {
      const kit = setup('plan_e', true);
      dispatchPointer(kit.reverseBtn, 'pointerdown', 1, 0, 0);
      dispatchPointer(kit.reverseBtn, 'pointerdown', 2, 0, 0);
      expect(kit.input.reverse).toBe(true);
      expect(kit.reverseBtn.textContent).toBe('⬆️ 前進');
      dispatchPointer(kit.reverseBtn, releaseType, 1, 0, 0);
      expect(kit.input.reverse).toBe(false);
      expect(kit.reverseBtn.textContent).toBe('↩️ 後進');
    },
  );

  it('案E徒歩時は後進を受け付けず即座に前進へ戻す', () => {
    const kit = setup('plan_e');
    dispatchPointer(kit.reverseBtn, 'pointerdown', 1, 0, 0);
    expect(kit.input.reverse).toBe(false);
    expect(kit.reverseBtn.textContent).toBe('↩️ 後進');
  });
});

describe('TouchOverlay: 右攻撃スティック（案B）', () => {
  it('押下で FIRE とポインタ捕捉を行い、中心では照準せずノブを原点に置く', () => {
    const kit = setup('plan_b');
    const down = dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX, FIRE_CY);
    expect(down.defaultPrevented).toBe(true);
    expect(kit.input.actions & InputAction.FIRE).toBeTruthy();
    expect(kit.fireCapture).toHaveBeenCalledWith(1);
    expect(kit.input.aim).toBeNull();
    expect(kit.fireKnob.style.transform).toBe(ZERO);
    expect(kit.input.preview.active).toBe(false);
  });

  it('デッドゾーン (10px) ちょうどから照準し、ノブは 18px でクランプされる', () => {
    const kit = setup('plan_b');
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX, FIRE_CY);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 9, FIRE_CY);
    expect(kit.input.aim).toBeNull();
    expect(kit.fireKnob.style.transform).toBe(ZERO);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 10, FIRE_CY);
    expectLeftward(kit.input.aim);
    expectKnobAt(kit.fireKnob, -10, 0);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 15, FIRE_CY);
    expectKnobAt(kit.fireKnob, -15, 0);
    expect(kit.input.actions & InputAction.FIRE).toBeTruthy();
    expect(kit.input.preview.active).toBe(false);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX, FIRE_CY + 30);
    expect(kit.input.aim).toBeCloseTo(Math.PI / 2, 9);
    expectKnobAt(kit.fireKnob, 0, 18);
  });

  it('別ポインタの押下・移動は照準に影響せず、捕捉中ポインタの cancel で照準を解除する', () => {
    const kit = setup('plan_b');
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX - 15, FIRE_CY);
    dispatchPointer(kit.fireBtn, 'pointerdown', 2, FIRE_CX, FIRE_CY - 30);
    dispatchPointer(kit.fireBtn, 'pointermove', 2, FIRE_CX, FIRE_CY + 30);
    expect(kit.fireCapture).toHaveBeenCalledTimes(1);
    expectLeftward(kit.input.aim);
    dispatchPointer(kit.fireBtn, 'pointercancel', 1, FIRE_CX, FIRE_CY);
    expect(kit.input.actions & InputAction.FIRE).toBe(0);
    expect(kit.input.aim).toBeNull();
    expect(kit.fireKnob.style.transform).toBe(ZERO);
  });

  it('setPointerCapture 非対応環境でも例外にならない', () => {
    const kit = setup('plan_b');
    kit.fireBtn.setPointerCapture = undefined as unknown as HTMLButtonElement['setPointerCapture'];
    expect(() => dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX - 15, FIRE_CY)).not.toThrow();
    expectLeftward(kit.input.aim);
  });

  it('案B乗車時も右攻撃スティックとして照準する', () => {
    const kit = setup('plan_b', true);
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX - 15, FIRE_CY);
    expectLeftward(kit.input.aim);
  });

  it.each([
    ['plan_a', false],
    ['plan_a', true],
    ['plan_e', true],
  ] as const)('%s（乗車=%s）では右スティック照準を行わず押下中の FIRE のみ', (mode, inVehicle) => {
    const kit = setup(mode, inVehicle);
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX - 15, FIRE_CY);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 30, FIRE_CY);
    expect(kit.input.actions & InputAction.FIRE).toBeTruthy();
    expect(kit.fireCapture).not.toHaveBeenCalled();
    expect(kit.input.aim).toBeNull();
    expect(kit.fireKnob.style.transform).toBe(ZERO);
  });
});

describe('TouchOverlay: 右攻撃スティック（案E徒歩）', () => {
  it('タッチのみでは発射せず、別ポインタの押下でも発射しない', () => {
    const kit = setup('plan_e');
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX, FIRE_CY);
    expect(kit.input.actions & InputAction.FIRE).toBe(0);
    expect(kit.input.preview).toEqual({ active: true, angle: null });
    dispatchPointer(kit.fireBtn, 'pointerdown', 2, FIRE_CX - 30, FIRE_CY);
    expect(kit.input.actions & InputAction.FIRE).toBe(0);
  });

  it('4px ちょうどからプレビュー照準し、4px 未満へ戻ると照準を解除する', () => {
    const kit = setup('plan_e');
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX, FIRE_CY);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 4, FIRE_CY);
    expectLeftward(kit.input.aim);
    expectLeftward(kit.input.preview.angle);
    expectKnobAt(kit.fireKnob, -4, 0);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX, FIRE_CY + 16);
    expectKnobAt(kit.fireKnob, 0, 16);
    expect(kit.input.actions & InputAction.FIRE).toBe(0);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 2, FIRE_CY);
    expect(kit.input.aim).toBeNull();
    expect(kit.input.preview).toEqual({ active: true, angle: null });
    expect(kit.fireKnob.style.transform).toBe(ZERO);
  });

  it('外周の 65% を超えると照準・プレビュー付きで発射し、ノブは外周半径でクランプされる', () => {
    const kit = setup('plan_e');
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX, FIRE_CY);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 28, FIRE_CY);
    expect(kit.input.actions & InputAction.FIRE).toBeTruthy();
    expectLeftward(kit.input.aim);
    expect(kit.input.preview.active).toBe(true);
    expectLeftward(kit.input.preview.angle);
    expectKnobAt(kit.fireKnob, -28, 0);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX, FIRE_CY + 50);
    expectKnobAt(kit.fireKnob, 0, 38);
    dispatchPointer(kit.fireBtn, 'pointerup', 1, FIRE_CX, FIRE_CY + 50);
    expect(kit.input.actions & InputAction.FIRE).toBe(0);
    expect(kit.input.preview.active).toBe(false);
  });

  it('発射閾値ちょうど（半径20px → 13px）は発射せず、超えると発射する', () => {
    const kit = setup('plan_e');
    vi.mocked(kit.fireBtn.getBoundingClientRect).mockReturnValue(createRect(FIRE_CX - 20, FIRE_CY - 20, 40, 40));
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX, FIRE_CY);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 13, FIRE_CY);
    expect(kit.input.actions & InputAction.FIRE).toBe(0);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 14, FIRE_CY);
    expect(kit.input.actions & InputAction.FIRE).toBeTruthy();
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - 30, FIRE_CY);
    expectKnobAt(kit.fireKnob, -20, 0);
  });

  it.each([
    [0, 20, false],
    [0, 26, true],
    [100, 28, false],
  ])('ボタン幅 %ipx で %ipx スワイプした場合の発射は %s', (width, distance, firing) => {
    const kit = setup('plan_e');
    vi.mocked(kit.fireBtn.getBoundingClientRect).mockReturnValue(
      createRect(FIRE_CX - width / 2, FIRE_CY - width / 2, width, width),
    );
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX, FIRE_CY);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, FIRE_CX - distance, FIRE_CY);
    expect((kit.input.actions & InputAction.FIRE) !== 0).toBe(firing);
  });
});

describe('TouchOverlay: カプセル型ブレーキスティック（案E乗車）', () => {
  it('押下でブレーキ・捕捉し、20px ちょうど上で後進へ切り替わる', () => {
    const kit = setup('plan_e', true);
    const down = dispatchPointer(kit.jumpBtn, 'pointerdown', 1, JUMP_CX, JUMP_CY);
    expect(down.defaultPrevented).toBe(true);
    expect(kit.jumpCapture).toHaveBeenCalledWith(1);
    expect(kit.input.actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
    expect(kit.input.reverse).toBe(false);
    expect(kit.jumpKnob.style.transform).toBe(ZERO);
    dispatchPointer(kit.jumpBtn, 'pointermove', 1, JUMP_CX, JUMP_CY - 19);
    expect(kit.input.reverse).toBe(false);
    expect(kit.jumpBtn.classList.contains(REVERSING_CLASS)).toBe(false);
    dispatchPointer(kit.jumpBtn, 'pointermove', 1, JUMP_CX, JUMP_CY - 20);
    expect(kit.input.reverse).toBe(true);
    expect(kit.input.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
    expect(kit.jumpBtn.classList.contains(REVERSING_CLASS)).toBe(true);
    expectKnobAt(kit.jumpKnob, 0, -20);
  });

  it.each([
    [1, 0, null],
    [2, 0, null],
    [3, 0, [3, 0]],
    [10, 0, [10, 0]],
    [50, 0, [14, 0]],
    [-50, 0, [-14, 0]],
    [0, -60, [0, -28]],
    [0, 30, [0, 4]],
  ] as const)('オフセット (%i, %i) のノブ位置', (dx, dy, expected) => {
    const kit = setup('plan_e', true);
    dispatchPointer(kit.jumpBtn, 'pointerdown', 1, JUMP_CX + dx, JUMP_CY + dy);
    if (expected === null) {
      expect(kit.jumpKnob.style.transform).toBe(ZERO);
    } else {
      expectKnobAt(kit.jumpKnob, expected[0], expected[1]);
    }
  });

  it('別ポインタの押下・移動は無視し、捕捉中ポインタの解放で前進・ブレーキ解除へ戻す', () => {
    const kit = setup('plan_e', true);
    dispatchPointer(kit.jumpBtn, 'pointerdown', 1, JUMP_CX, JUMP_CY);
    dispatchPointer(kit.jumpBtn, 'pointerdown', 2, JUMP_CX, JUMP_CY - 40);
    dispatchPointer(kit.jumpBtn, 'pointermove', 2, JUMP_CX, JUMP_CY - 40);
    expect(kit.input.reverse).toBe(false);
    expect(kit.jumpCapture).toHaveBeenCalledTimes(1);
    dispatchPointer(kit.jumpBtn, 'pointermove', 1, JUMP_CX, JUMP_CY - 40);
    dispatchPointer(kit.jumpBtn, 'pointercancel', 1, JUMP_CX, JUMP_CY - 40);
    expect(kit.input.reverse).toBe(false);
    expect(kit.input.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
    expect(kit.jumpKnob.style.transform).toBe(ZERO);
    expect(kit.jumpBtn.classList.contains(REVERSING_CLASS)).toBe(false);
  });

  it('後進で離した後に案Bへ切り替えても後進トグルは前進表示のまま', () => {
    const kit = setup('plan_e', true);
    dispatchPointer(kit.jumpBtn, 'pointerdown', 1, JUMP_CX, JUMP_CY - 40);
    dispatchPointer(kit.jumpBtn, 'pointerup', 1, JUMP_CX, JUMP_CY - 40);
    kit.overlay.setControlMode('plan_b');
    expect(kit.reverseBtn.textContent).toBe('↩️ 後進');
    expect(kit.input.reverse).toBe(false);
  });

  it('高さ 0 の矩形では上端を基準位置とする', () => {
    const kit = setup('plan_e', true);
    vi.mocked(kit.jumpBtn.getBoundingClientRect).mockReturnValue(createRect(320, 310, 72, 0));
    dispatchPointer(kit.jumpBtn, 'pointerdown', 1, JUMP_CX, 290);
    expect(kit.input.reverse).toBe(true);
  });

  it('setPointerCapture 非対応環境でも例外にならない', () => {
    const kit = setup('plan_e', true);
    kit.jumpBtn.setPointerCapture = undefined as unknown as HTMLButtonElement['setPointerCapture'];
    expect(() => dispatchPointer(kit.jumpBtn, 'pointerdown', 1, JUMP_CX, JUMP_CY - 40)).not.toThrow();
    expect(kit.input.reverse).toBe(true);
  });

  it.each([
    ['plan_a', true],
    ['plan_b', true],
    ['plan_e', false],
  ] as const)('%s（乗車=%s）ではブレーキスティックにならず押下中の JUMP のみ', (mode, inVehicle) => {
    const kit = setup(mode, inVehicle);
    dispatchPointer(kit.jumpBtn, 'pointerdown', 1, JUMP_CX, JUMP_CY - 40);
    dispatchPointer(kit.jumpBtn, 'pointermove', 1, 0, -100);
    expect(kit.input.actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
    expect(kit.input.reverse).toBe(false);
    expect(kit.jumpCapture).not.toHaveBeenCalled();
    expect(kit.jumpKnob.style.transform).toBe(ZERO);
    dispatchPointer(kit.jumpBtn, 'pointerup', 1, 0, -100);
    expect(kit.input.actions & InputAction.JUMP_HANDBRAKE).toBe(0);
  });
});

describe('TouchOverlay: 左スティック', () => {
  it('押下位置から正規化入力とノブ位置を更新し、半径 52px でクランプする', () => {
    const kit = setup('plan_a');
    const down = dispatchPointer(kit.leftZone, 'pointerdown', 1, STICK_CX + 26, STICK_CY);
    expect(down.defaultPrevented).toBe(true);
    expect(kit.stickCapture).toHaveBeenCalledWith(1);
    expect(kit.input.stick[0]).toBeCloseTo(0.5, 9);
    expect(kit.input.stick[1]).toBeCloseTo(0, 9);
    expect(kit.stickKnob.style.transform).toBe('translate(26px, 0px)');
    dispatchPointer(kit.leftZone, 'pointermove', 1, STICK_CX + 100, STICK_CY);
    expect(kit.input.stick[0]).toBeCloseTo(1, 9);
    expectKnobAt(kit.stickKnob, 52, 0);
  });

  it('縦方向の変位も半径で正規化する', () => {
    const kit = setup('plan_a');
    dispatchPointer(kit.leftZone, 'pointerdown', 1, STICK_CX, STICK_CY + 26);
    expect(kit.input.stick[0]).toBeCloseTo(0, 9);
    expect(kit.input.stick[1]).toBeCloseTo(0.5, 9);
    expectKnobAt(kit.stickKnob, 0, 26);
    dispatchPointer(kit.leftZone, 'pointermove', 1, STICK_CX, STICK_CY - 13);
    expect(kit.input.stick[1]).toBeCloseTo(-0.25, 9);
  });

  it.each(['pointerup', 'pointercancel'])('別ポインタは無視し、捕捉中ポインタの %s で原点へ戻す', (releaseType) => {
    const kit = setup('plan_a');
    dispatchPointer(kit.leftZone, 'pointerdown', 1, STICK_CX + 26, STICK_CY);
    dispatchPointer(kit.leftZone, 'pointerdown', 2, STICK_CX, STICK_CY - 52);
    dispatchPointer(kit.leftZone, 'pointermove', 2, STICK_CX, STICK_CY - 52);
    expect(kit.input.stick[0]).toBeCloseTo(0.5, 9);
    expect(kit.stickCapture).toHaveBeenCalledTimes(1);
    dispatchPointer(kit.leftZone, releaseType, 1, STICK_CX + 26, STICK_CY);
    expect(kit.input.stick).toEqual([0, 0]);
    expect(kit.stickKnob.style.transform).toBe(ZERO);
  });

  /**
   * 左ゾーンを指定時刻にタップする。
   * @param kit 対象オーバーレイ
   * @param times タップ時刻（performance.now の値）の列
   */
  function tapLeftAt(kit: OverlayKit, times: number[]): void {
    const nowSpy = vi.spyOn(performance, 'now');
    times.forEach((t, i) => {
      nowSpy.mockReturnValue(t);
      dispatchPointer(kit.leftZone, 'pointerdown', i + 1, STICK_CX, STICK_CY);
      dispatchPointer(kit.leftZone, 'pointerup', i + 1, STICK_CX, STICK_CY);
    });
  }

  it.each([
    ['plan_d', false, [1000, 1300], 1],
    ['plan_d', false, [1000, 1301], 0],
    ['plan_d', false, [1000, 1300, 1400], 1],
    ['plan_d', true, [1000, 1100], 0],
    ['plan_a', false, [1000, 1100], 0],
    ['plan_b', false, [1000, 1100], 0],
  ] as const)(
    '%s（乗車=%s）で左ゾーンを %j にタップすると跳躍ワンショットは %i 回',
    (mode, inVehicle, times, count) => {
      const kit = setup(mode, inVehicle);
      tapLeftAt(kit, [...times]);
      expect(kit.input.oneShots.filter((a) => a === InputAction.JUMP_HANDBRAKE)).toHaveLength(count);
    },
  );
});

describe('TouchOverlay: 方式・乗車状態の切り替えとリセット', () => {
  it('操作方式の切り替えで右スティック照準とブレーキ後進を解除する', () => {
    const kit = setup('plan_b');
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX - 15, FIRE_CY);
    kit.overlay.setControlMode('plan_d');
    expect(kit.input.aim).toBeNull();
    expect(kit.fireKnob.style.transform).toBe(ZERO);

    const e = setup('plan_e', true);
    dispatchPointer(e.jumpBtn, 'pointerdown', 1, JUMP_CX, JUMP_CY - 40);
    e.overlay.setControlMode('plan_e');
    expect(e.input.reverse).toBe(false);
    expect(e.jumpBtn.classList.contains(REVERSING_CLASS)).toBe(false);
    dispatchPointer(e.jumpBtn, 'pointermove', 1, JUMP_CX, JUMP_CY - 40);
    expect(e.input.reverse).toBe(false);
  });

  it('乗降の切り替えで右スティック照準・プレビューとブレーキ後進を解除する', () => {
    const kit = setup('plan_e');
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX - 28, FIRE_CY);
    kit.overlay.setInVehicle(true);
    expect(kit.input.aim).toBeNull();
    expect(kit.input.preview.active).toBe(false);

    dispatchPointer(kit.jumpBtn, 'pointerdown', 2, JUMP_CX, JUMP_CY - 40);
    expect(kit.input.reverse).toBe(true);
    kit.overlay.setInVehicle(false);
    expect(kit.input.reverse).toBe(false);
    expect(kit.jumpBtn.classList.contains(REVERSING_CLASS)).toBe(false);
  });

  it('reset は入力・照準・後進・乗車状態をすべて初期化して表示を徒歩へ戻す', () => {
    const kit = setup('plan_b', true);
    dispatchPointer(kit.reverseBtn, 'pointerdown', 1, 0, 0);
    dispatchPointer(kit.fireBtn, 'pointerdown', 2, FIRE_CX - 15, FIRE_CY);
    kit.input.setTouchAimPreview(true, 0);
    kit.overlay.reset();
    expect(kit.input.clearAllCalls).toBe(1);
    expect(kit.input.preview.active).toBe(false);
    expect(kit.fireKnob.style.transform).toBe(ZERO);
    expect(kit.stickKnob.style.transform).toBe(ZERO);
    expect(kit.reverseBtn.textContent).toBe('↩️ 後進');
    expect(kit.reverseBtn.classList.contains('is-active')).toBe(false);
    expect(kit.enterBtn.textContent).toBe('🚗 乗車');
    expect(kit.fireLabel.textContent).toBe('🔫 攻撃');
    expect(kit.overlay.root.classList.contains('is-in-vehicle')).toBe(false);

    const e = setup('plan_e', true);
    dispatchPointer(e.jumpBtn, 'pointerdown', 1, JUMP_CX, JUMP_CY - 40);
    e.overlay.reset();
    expect(e.jumpBtn.classList.contains(REVERSING_CLASS)).toBe(false);
    expect(e.jumpKnob.style.transform).toBe(ZERO);
  });

  it.each(['plan_a', 'plan_b', 'plan_d', 'plan_e'] as const)('%s の取得とキャンバス直接照準の可否', (mode) => {
    const kit = setup(mode);
    expect(kit.overlay.getControlMode()).toBe(mode);
    expect(kit.overlay.allowsCanvasDirectAim()).toBe(mode === 'plan_a');
  });

  it('不正な操作方式は初期設定の plan_f として扱う', () => {
    const kit = setup('plan_b');
    kit.overlay.setControlMode('bogus' as TouchControlMode);
    expect(kit.overlay.getControlMode()).toBe('plan_f');
  });
});

describe('TouchOverlay: 案F のスティックとボタン', () => {
  it.each([
    [112, 56],
    [0, 52],
  ])('左スティックは外周の幅 %i の半分を半径とし、幅が取れなければ 52px とする（半径 %i）', (width, radius) => {
    const kit = setup('plan_f');
    const base = kit.overlay.root.querySelector('.touch-stick-base') as HTMLElement;
    vi.spyOn(base, 'getBoundingClientRect').mockReturnValue(createRect(24, 200, width, 112));
    dispatchPointer(kit.leftZone, 'pointerdown', 1, 60, 300);
    expect(kit.input.stick).toEqual([0, 0]);
    dispatchPointer(kit.leftZone, 'pointermove', 1, 60 + radius / 2, 300);
    expect(kit.input.stick[0]).toBeCloseTo(0.5, 9);
  });

  it('照準は外周の 14% ちょうどから、連射は 62% ちょうどから始まり、中央へ戻すと直前の向きを保つ', () => {
    const kit = setup('plan_f');
    vi.spyOn(kit.fireBtn, 'getBoundingClientRect').mockReturnValue(createRect(200, 200, 200, 200));
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, 300, 300);
    expect(kit.input.aim).toBeNull();
    expect(kit.input.preview).toEqual({ active: true, angle: null });

    dispatchPointer(kit.fireBtn, 'pointermove', 1, 300 - 14, 300);
    expectLeftward(kit.input.aim);
    expect(kit.input.preview.active).toBe(true);
    expect(kit.input.actions & InputAction.FIRE).toBe(0);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, 300 - 62, 300);
    expect(kit.input.actions & InputAction.FIRE).toBeTruthy();

    kit.input.setTouchAim(0);
    kit.input.setTouchAimPreview(false, null);
    dispatchPointer(kit.fireBtn, 'pointermove', 1, 300, 300);
    expectLeftward(kit.input.aim);
    expect(kit.input.preview.active).toBe(true);
    expectLeftward(kit.input.preview.angle);
    expect(kit.input.actions & InputAction.FIRE).toBe(0);
  });

  it('後進ボタンは最初に押した指だけを追い、2 本目の指では持ち替えない', () => {
    const kit = setup('plan_f', true);
    dispatchPointer(kit.jumpBtn, 'pointerdown', 1, JUMP_CX, JUMP_CY);
    dispatchPointer(kit.jumpBtn, 'pointerdown', 2, JUMP_CX, JUMP_CY);
    expect(kit.jumpCapture.mock.calls).toEqual([[1]]);
    expect(kit.input.reverse).toBe(true);
    dispatchPointer(kit.jumpBtn, 'pointerup', 1, JUMP_CX, JUMP_CY);
    expect(kit.input.reverse).toBe(false);
  });

  it('reset は戦車に乗っていた状態と、車両への接近の強調も消す', () => {
    const kit = setup('plan_b');
    kit.overlay.setNearEnterableVehicle(true);
    expect(kit.enterBtn.classList.contains('is-context')).toBe(true);
    kit.overlay.setInVehicle(true, true);
    kit.overlay.reset();
    expect(kit.enterBtn.classList.contains('is-context')).toBe(false);

    // 乗車状態が徒歩に戻っていれば、同じ状態の通知で操作中の照準は途切れない
    dispatchPointer(kit.fireBtn, 'pointerdown', 1, FIRE_CX - 15, FIRE_CY);
    kit.overlay.setInVehicle(false);
    expectLeftward(kit.input.aim);
  });
});

/** refreshLayout の期待表示 */
interface LayoutExpectation {
  enter: string;
  enterSubHidden: boolean;
  fire: string;
  fireHidden: boolean;
  aimStick: boolean;
  jump: string;
  brakeStick: boolean;
  reverseHidden: boolean;
  subJumpHidden: boolean;
}

const FOOT = { enter: '🚗 乗車', fire: '🔫 攻撃', jump: '🦘 跳躍' };
const CAR = { enter: '🚶 降車', fire: '🚨 特殊/撃', jump: '🛑 ブレーキ' };

describe('TouchOverlay: 方式・乗車状態ごとのレイアウト', () => {
  it.each([
    [
      'plan_a',
      false,
      {
        ...FOOT,
        enterSubHidden: false,
        fireHidden: true,
        aimStick: false,
        brakeStick: false,
        reverseHidden: true,
        subJumpHidden: true,
      },
    ],
    [
      'plan_a',
      true,
      {
        ...CAR,
        enterSubHidden: false,
        fireHidden: false,
        aimStick: false,
        brakeStick: false,
        reverseHidden: false,
        subJumpHidden: true,
      },
    ],
    [
      'plan_b',
      false,
      {
        ...FOOT,
        enterSubHidden: true,
        fireHidden: false,
        aimStick: true,
        brakeStick: false,
        reverseHidden: false,
        subJumpHidden: true,
      },
    ],
    [
      'plan_b',
      true,
      {
        ...CAR,
        enterSubHidden: true,
        fireHidden: false,
        aimStick: true,
        brakeStick: false,
        reverseHidden: false,
        subJumpHidden: true,
      },
    ],
    [
      'plan_d',
      false,
      {
        ...FOOT,
        enterSubHidden: true,
        fireHidden: false,
        aimStick: true,
        brakeStick: false,
        reverseHidden: false,
        subJumpHidden: false,
      },
    ],
    [
      'plan_d',
      true,
      {
        ...CAR,
        enterSubHidden: true,
        fireHidden: false,
        aimStick: true,
        brakeStick: false,
        reverseHidden: false,
        subJumpHidden: true,
      },
    ],
    [
      'plan_e',
      false,
      {
        ...FOOT,
        enterSubHidden: false,
        fireHidden: false,
        aimStick: true,
        brakeStick: false,
        reverseHidden: true,
        subJumpHidden: true,
      },
    ],
    [
      'plan_e',
      true,
      {
        ...CAR,
        fire: '🚨 特殊',
        enterSubHidden: false,
        fireHidden: false,
        aimStick: false,
        brakeStick: true,
        reverseHidden: true,
        subJumpHidden: true,
      },
    ],
  ] as const)('%s（乗車=%s）', (mode, inVehicle, exp: LayoutExpectation) => {
    const kit = setup(mode, inVehicle);
    const root = kit.overlay.root.classList;
    expect(root.contains('is-plan-a')).toBe(mode === 'plan_a');
    expect(root.contains('is-plan-e')).toBe(mode === 'plan_e');
    expect(root.contains('is-in-vehicle')).toBe(inVehicle);
    expect(kit.enterBtn.textContent).toBe(exp.enter);
    expect(kit.enterSubBtn.textContent).toBe(exp.enter);
    expect(kit.enterSubBtn.hidden).toBe(exp.enterSubHidden);
    expect(kit.fireLabel.textContent).toBe(exp.fire);
    expect(kit.fireBtn.hidden).toBe(exp.fireHidden);
    expect(kit.fireBtn.classList.contains('is-aim-stick')).toBe(exp.aimStick);
    expect(kit.jumpLabel.textContent).toBe(exp.jump);
    expect(kit.jumpHint.hidden).toBe(!exp.brakeStick);
    expect(kit.jumpBtn.classList.contains('is-brake-stick')).toBe(exp.brakeStick);
    expect(kit.reverseBtn.hidden).toBe(exp.reverseHidden);
    expect(kit.subJumpBtn.hidden).toBe(exp.subJumpHidden);
    expect(kit.reverseBtn.textContent).toBe('↩️ 後進');
  });
});

describe('TouchOverlay: ゲームパッド操作中の非表示', () => {
  const HIDDEN = 'is-gamepad-hidden';

  it('ゲームパッドで操作中は隠し、解けたら戻す', () => {
    const { overlay } = setup('plan_f');
    overlay.setGamepadInUse(true);
    expect(overlay.root.classList.contains(HIDDEN)).toBe(true);
    overlay.setGamepadInUse(false);
    expect(overlay.root.classList.contains(HIDDEN)).toBe(false);
  });

  it('攻撃ボタンを押さえている間は隠さず、離した後に隠す', () => {
    const { overlay, fireBtn } = setup('plan_f');
    dispatchPointer(fireBtn, 'pointerdown', 1, FIRE_CX, FIRE_CY);
    overlay.setGamepadInUse(true);
    expect(overlay.root.classList.contains(HIDDEN)).toBe(false);
    dispatchPointer(fireBtn, 'pointerup', 1, FIRE_CX, FIRE_CY);
    overlay.setGamepadInUse(true);
    expect(overlay.root.classList.contains(HIDDEN)).toBe(true);
  });
});
