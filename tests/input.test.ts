import { describe, it, expect, beforeEach } from 'vitest';
import { InputManager, InputAction, isTextInputElement } from '../src/input/InputManager';

describe('InputManager (player_controls_spec.md 準拠)', () => {
  let input: InputManager;

  beforeEach(() => {
    input = new InputManager();
  });

  it('Type1プリセット: 矢印キー・LeftCtrl・Enter・Space・Z/X・Tab・AltLeft を正しくマッピングする', () => {
    expect(input.getPreset()).toBe('type1');

    input.handleKeyDown('ArrowUp');
    input.handleKeyDown('ArrowRight');
    input.handleKeyDown('ControlLeft');
    input.handleKeyDown('Enter');
    input.handleKeyDown('Space');
    input.handleKeyDown('KeyZ');
    input.handleKeyDown('Tab');
    input.handleKeyDown('AltLeft');

    const s = input.sampleState();
    expect(s.moveY).toBeCloseTo(-1, 2);
    expect(s.moveX).toBeCloseTo(1, 2);
    expect(s.actions & InputAction.FIRE).toBeTruthy();
    expect(s.actions & InputAction.ENTER_EXIT).toBeTruthy();
    expect(s.actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
    expect(s.actions & InputAction.PREV_WEAPON).toBeTruthy();
    expect(s.actions & InputAction.SPECIAL).toBeTruthy();
    expect(s.actions & InputAction.CAMERA_PAN).toBeTruthy();

    input.handleKeyUp('KeyZ');
    input.handleKeyDown('KeyX');
    const s2 = input.sampleState();
    expect(s2.actions & InputAction.PREV_WEAPON).toBe(0);
    expect(s2.actions & InputAction.NEXT_WEAPON).toBeTruthy();
  });

  it('Type2プリセット: U/I/Z/X・Space(Attack)・W(乗降)・P(ジャンプ) に切り替わる', () => {
    input.setPreset('type2');
    input.handleKeyDown('KeyU');
    input.handleKeyDown('Space');
    input.handleKeyDown('KeyW');
    input.handleKeyDown('KeyP');

    const s = input.sampleState();
    expect(s.moveY).toBeCloseTo(-1, 2);
    expect(s.actions & InputAction.FIRE).toBeTruthy();
    expect(s.actions & InputAction.ENTER_EXIT).toBeTruthy();
    expect(s.actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
  });

  it('wasd_directプリセット: キーボード WASD 入力を -1〜+1 の移動ベクトルへ正規化する', () => {
    input.setPreset('wasd_direct');
    input.handleKeyDown('KeyW');
    input.handleKeyDown('KeyD');
    const state = input.sampleState();

    expect(state.moveX).toBeCloseTo(Math.SQRT1_2, 3);
    expect(state.moveY).toBeCloseTo(-Math.SQRT1_2, 3);
    expect(state.seq).toBe(1);
  });

  it('モバイル仮想スティックのデッドゾーン (15%) 未満は 0 として扱う', () => {
    input.setTouchStick(0.1, 0.05);
    let state = input.sampleState();
    expect(state.moveX).toBe(0);
    expect(state.moveY).toBe(0);

    input.setTouchStick(0.8, 0.0);
    state = input.sampleState();
    expect(state.moveX).toBeGreaterThan(0.7);
    expect(state.moveY).toBe(0);
  });

  it('エッジトリガーアクション（武器切替）はワンショットでも確実に送信できる', () => {
    input.triggerOneShotAction(InputAction.NEXT_WEAPON);
    const s1 = input.sampleState();
    expect(s1.actions & InputAction.NEXT_WEAPON).toBeTruthy();

    const s2 = input.sampleState();
    expect(s2.actions & InputAction.NEXT_WEAPON).toBe(0);
  });

  it('ラジオはF1/F2を廃止しRキーのみ反応し、1/2/3キーがWEAPON_1/2/3にマッピングされる', () => {
    input.handleKeyDown('F1');
    input.handleKeyDown('F2');
    const sF = input.sampleState();
    expect(sF.actions & InputAction.RADIO).toBe(0);
    input.handleKeyUp('F1');
    input.handleKeyUp('F2');

    input.handleKeyDown('KeyR');
    expect(input.sampleState().actions & InputAction.RADIO).toBeTruthy();
    input.handleKeyUp('KeyR');

    input.handleKeyDown('Digit1');
    expect(input.sampleState().actions & InputAction.WEAPON_1).toBeTruthy();
    input.handleKeyUp('Digit1');

    input.handleKeyDown('Digit2');
    expect(input.sampleState().actions & InputAction.WEAPON_2).toBeTruthy();
    input.handleKeyUp('Digit2');

    input.handleKeyDown('Digit3');
    expect(input.sampleState().actions & InputAction.WEAPON_3).toBeTruthy();
    input.handleKeyUp('Digit3');
  });

  it('デフォルトダッシュ: Shift未押下時は InputAction.SPRINT が有効で、Shift押下時のみ通常歩行(SPRINT無効)になる', () => {
    // 何も押していない状態（デフォルト）はダッシュ有効
    const defaultState = input.sampleState();
    expect(defaultState.actions & InputAction.SPRINT).toBeTruthy();

    // ShiftLeft 押下中は通常歩行（SPRINT 無効）
    input.handleKeyDown('ShiftLeft');
    const walkLeftState = input.sampleState();
    expect(walkLeftState.actions & InputAction.SPRINT).toBe(0);
    input.handleKeyUp('ShiftLeft');

    // 離すと再びダッシュ有効
    expect(input.sampleState().actions & InputAction.SPRINT).toBeTruthy();

    // ShiftRight 押下中も通常歩行（SPRINT 無効）
    input.handleKeyDown('ShiftRight');
    expect(input.sampleState().actions & InputAction.SPRINT).toBe(0);
    input.handleKeyUp('ShiftRight');

    // wasd_direct プリセットでも同様
    input.setPreset('wasd_direct');
    expect(input.sampleState().actions & InputAction.SPRINT).toBeTruthy();
    input.handleKeyDown('ShiftLeft');
    expect(input.sampleState().actions & InputAction.SPRINT).toBe(0);
  });

  it('isTextInputElement: INPUT/TEXTAREA/SELECT/contentEditable を判定し、通常要素は false を返す', () => {
    expect(isTextInputElement(null)).toBe(false);
    expect(isTextInputElement({ tagName: 'DIV', isContentEditable: false } as unknown as EventTarget)).toBe(false);
    expect(isTextInputElement({ tagName: 'INPUT', isContentEditable: false } as unknown as EventTarget)).toBe(true);
    expect(isTextInputElement({ tagName: 'TEXTAREA', isContentEditable: false } as unknown as EventTarget)).toBe(true);
    expect(isTextInputElement({ tagName: 'SELECT', isContentEditable: false } as unknown as EventTarget)).toBe(true);
    expect(isTextInputElement({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
  });

  it('キー操作ガイドに記載の全キー(WASD, J, F, E等)がデフォルトプリセット(type1)で動作する', () => {
    expect(input.getPreset()).toBe('type1');

    // WASD 移動
    input.handleKeyDown('KeyW');
    input.handleKeyDown('KeyD');
    const moveState = input.sampleState();
    expect(moveState.moveY).toBeCloseTo(-1, 2);
    expect(moveState.moveX).toBeCloseTo(1, 2);
    input.handleKeyUp('KeyW');
    input.handleKeyUp('KeyD');

    // J (攻撃), F (乗降), E (特殊)
    input.handleKeyDown('KeyJ');
    input.handleKeyDown('KeyF');
    input.handleKeyDown('KeyE');
    const actionState = input.sampleState();
    expect(actionState.actions & InputAction.FIRE).toBeTruthy();
    expect(actionState.actions & InputAction.ENTER_EXIT).toBeTruthy();
    expect(actionState.actions & InputAction.SPECIAL).toBeTruthy();
  });

  it('モバイル左スティック入力時は TOUCH_DIRECT_STEER が有効になり、スティックを離すと無効になる', () => {
    // ニュートラル時は無効
    expect(input.sampleState().actions & InputAction.TOUCH_DIRECT_STEER).toBe(0);

    // 左スティックを倒すと有効
    input.setTouchStick(0, 1);
    const stickOnly = input.sampleState();
    expect(stickOnly.actions & InputAction.TOUCH_DIRECT_STEER).toBeTruthy();
    expect(stickOnly.moveX).toBeCloseTo(0, 2);
    expect(stickOnly.moveY).toBeCloseTo(1, 2);

    // スティックを離すと無効
    input.setTouchStick(0, 0);
    expect(input.sampleState().actions & InputAction.TOUCH_DIRECT_STEER).toBe(0);
  });

  it('後進トグル ON 時は TOUCH_REVERSE が有効になり、徒歩時の照準角が進行方向の逆向きになる', () => {
    input.setTouchStick(1, 0); // 右方向へスティックを倒す
    input.setTouchReverse(true);

    const state = input.sampleState();
    expect(state.actions & InputAction.TOUCH_DIRECT_STEER).toBeTruthy();
    expect(state.actions & InputAction.TOUCH_REVERSE).toBeTruthy();
    // 右(0 rad)へ移動しつつ、向きは左(PI rad)を向く
    expect(Math.abs(Math.abs(state.aimAngle) - Math.PI)).toBeLessThan(0.01);

    input.setTouchReverse(false);
    const forwardState = input.sampleState();
    expect(forwardState.actions & InputAction.TOUCH_REVERSE).toBe(0);
    expect(Math.abs(forwardState.aimAngle)).toBeLessThan(0.01);

    // 停止中（スティックニュートラル）に後進トグルを押した場合も目標角が180度反転する
    input.setTouchStick(0, 0);
    input.setTouchReverse(true);
    const idleReverseState = input.sampleState();
    expect(Math.abs(Math.abs(idleReverseState.aimAngle) - Math.PI)).toBeLessThan(0.01);
  });

  it('requestWeaponSlot でホットバーの任意スロット選択入力を送信できる', () => {
    input.requestWeaponSlot(1, 0, 4);
    expect(input.sampleState().actions & InputAction.WEAPON_2).toBeTruthy();

    input.requestWeaponSlot(3, 0, 4);
    // 0 -> 3 (計4スロット) は PREV_WEAPON 1回で到達
    expect(input.sampleState().actions & InputAction.PREV_WEAPON).toBeTruthy();
    expect(input.sampleState().actions & InputAction.PREV_WEAPON).toBe(0);
  });
});
