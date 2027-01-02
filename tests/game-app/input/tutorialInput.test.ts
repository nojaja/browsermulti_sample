import { afterEach, describe, expect, it, vi } from 'vitest';
import { InputAction, InputManager } from '../../../src/game-app/input/InputManager';

describe('InputManager チュートリアル拡張', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('3方式同時移動モードで矢印キーはタンク操作、WASDはカジュアル操作として検出し移動できる', () => {
    const input = new InputManager();
    input.setPreset('type1');
    input.setTutorialMultiMoveMode(true);

    // 矢印キー → 矢印タンク（毎フレーム setTutorialMultiMoveMode(true) を呼んでも維持され、離しても TANK_MODE が残る）
    input.handleKeyDown('ArrowLeft');
    const stArrow = input.sampleState();
    expect(stArrow.moveX).toBe(-1);
    expect((stArrow.actions & InputAction.TANK_MODE) !== 0).toBe(true);
    expect(input.getLastTutorialMoveSource()).toBe('type1');
    input.handleKeyUp('ArrowLeft');
    input.setTutorialMultiMoveMode(true);
    const stAfterRelease = input.sampleState();
    expect((stAfterRelease.actions & InputAction.TANK_MODE) !== 0).toBe(true);
    expect(input.getLastTutorialMoveSource()).toBe('type1');

    // WASD + マウス照準 → カジュアル（ダイレクト移動＋マウス方向を即座に向く＋エイムプレビュー有効）
    input.setMouseAim(1.23);
    input.handleKeyDown('KeyD');
    const stWasd = input.sampleState();
    expect(stWasd.moveX).toBe(1);
    expect((stWasd.actions & InputAction.TANK_MODE) !== 0).toBe(false);
    expect((stWasd.actions & InputAction.MOUSE_AIM) !== 0).toBe(true);
    expect(stWasd.aimAngle).toBeCloseTo(1.23, 5);
    expect(input.getAimPreview()).toEqual({ active: true, angleRad: 1.23 });
    expect(input.getLastTutorialMoveSource()).toBe('casual');
    input.handleKeyUp('KeyD');
  });

  it('ゲームパッドジャンプ学習モードで押したフェイスボタンをジャンプへ割り当て、後進と衝突しないよう入れ替える', () => {
    const buttons = Array.from({ length: 12 }, () => ({ pressed: false }));
    const mockPad = { axes: [0, 0, 0, 0], buttons } as unknown as Gamepad;
    vi.stubGlobal('navigator', {
      /**
       * モックゲームパッド一覧を返す
       * @returns Gamepad 配列
       */
      getGamepads: () => [mockPad],
    });

    const input = new InputManager();
    input.setTutorialGamepadJumpCapture(true);
    input.sampleState();

    // ボタン 1（右/B 位置）を押す → ジャンプに割り当てられ、即座に JUMP_HANDBRAKE が発火する
    buttons[1].pressed = true;
    const st1 = input.sampleState();
    expect(input.getGamepadJumpButton()).toBe(1);
    expect(input.consumeCapturedGamepadJumpButton()).toBe(1);
    expect((st1.actions & InputAction.JUMP_HANDBRAKE) !== 0).toBe(true);

    // 学習終了後、ボタン 0 は後進 (BACK_PEDAL) に自動スワップされている
    input.setTutorialGamepadJumpCapture(false);
    buttons[1].pressed = false;
    buttons[0].pressed = true;
    const st2 = input.sampleState();
    expect((st2.actions & InputAction.BACK_PEDAL) !== 0).toBe(true);
    expect((st2.actions & InputAction.JUMP_HANDBRAKE) !== 0).toBe(false);
  });

  it('移動以外の操作を制限するモードではジャンプ・攻撃・乗降・武器切替が無効化される', () => {
    const input = new InputManager();
    input.setTutorialMoveOnlyMode(true);
    input.handleKeyDown('ArrowUp');
    input.handleKeyDown('Space');
    input.handleKeyDown('ControlLeft');
    input.handleKeyDown('Enter');
    input.handleKeyDown('Digit2');
    const st = input.sampleState();
    expect(st.moveY).toBe(-1);
    expect(st.actions & (InputAction.JUMP_HANDBRAKE | InputAction.FIRE | InputAction.ENTER_EXIT)).toBe(0);
    expect(st.weaponSlot).toBe(0);
  });
});
