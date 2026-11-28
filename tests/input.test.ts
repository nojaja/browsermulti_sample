import { describe, it, expect, beforeEach } from 'vitest';
import { InputManager, InputAction } from '../src/input/InputManager';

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
});
