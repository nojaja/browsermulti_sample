import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type ControlPreset,
  DIRECT_WEAPON_SLOTS,
  InputAction,
  InputManager,
  isTextInputElement,
  normalizeControlPreset,
} from '../../../src/game-app/input/InputManager';

describe('入力', () => {
  afterEach(() => vi.unstubAllGlobals());

  /**
   * プリセットを選んだ入力
   * @param preset プリセット
   * @returns 入力
   */
  function inputOf(preset: ControlPreset): InputManager {
    const input = new InputManager();
    input.setPreset(preset);
    return input;
  }

  /**
   * キーを 1 つ押したときの状態
   * @param preset プリセット
   * @param codes キー
   * @returns 入力の状態
   */
  function press(preset: ControlPreset, ...codes: string[]) {
    const input = inputOf(preset);
    for (const c of codes) input.handleKeyDown(c);
    return input.sampleState();
  }

  it('保存値の正規化: 不明ならタッチ端末は casual、PC は type1', () => {
    expect(normalizeControlPreset(undefined)).toBe('type1');
    expect(normalizeControlPreset('x', true)).toBe('casual');
    expect(normalizeControlPreset('type1', true)).toBe('type1');
    expect(normalizeControlPreset('casual')).toBe('casual');
    expect(normalizeControlPreset('type2', true)).toBe('type1');
    expect(normalizeControlPreset('wasd_direct')).toBe('casual');
    expect(normalizeControlPreset(5)).toBe('type1');
  });

  it('文字の入力欄は、大文字小文字を問わず判定する', () => {
    for (const tagName of ['input', 'TEXTAREA', 'Select']) {
      expect(isTextInputElement({ tagName } as never)).toBe(true);
    }
    expect(isTextInputElement({ tagName: 'DIV', isContentEditable: true } as never)).toBe(true);
    for (const target of [null, {}, { tagName: 5 }, { tagName: 'DIV', isContentEditable: 'x' }]) {
      expect(isTextInputElement(target as never)).toBe(false);
    }
  });

  const BASE = {
    type1: InputAction.SPRINT | InputAction.TANK_MODE,
    casual: InputAction.SPRINT | InputAction.TOUCH_DIRECT_STEER,
  };

  it.each([
    ['ArrowUp', 0, -1, 0],
    ['KeyW', 0, -1, 0],
    ['ArrowDown', 0, 1, 0],
    ['KeyS', 0, 1, 0],
    ['ArrowLeft', -1, 0, 0],
    ['KeyA', -1, 0, 0],
    ['ArrowRight', 1, 0, 0],
    ['KeyD', 1, 0, 0],
    ['ControlLeft', 0, 0, InputAction.FIRE],
    ['ControlRight', 0, 0, InputAction.FIRE],
    ['KeyJ', 0, 0, InputAction.FIRE],
    ['Enter', 0, 0, InputAction.ENTER_EXIT],
    ['KeyF', 0, 0, InputAction.ENTER_EXIT],
    ['Space', 0, 0, InputAction.JUMP_HANDBRAKE],
    ['KeyZ', 0, 0, InputAction.PREV_WEAPON | InputAction.TURRET_LEFT],
    ['KeyX', 0, 0, InputAction.NEXT_WEAPON | InputAction.TURRET_RIGHT],
    ['Tab', 0, 0, InputAction.SPECIAL],
    ['KeyE', 0, 0, InputAction.SPECIAL],
    ['AltLeft', 0, 0, InputAction.CAMERA_PAN],
    ['AltRight', 0, 0, InputAction.CAMERA_PAN],
    ['KeyR', 0, 0, InputAction.RADIO],
    ['', 0, 0, 0],
    ['Stryker was here!', 0, 0, 0],
  ])('type1 の %s', (code, moveX, moveY, actions) => {
    expect(press('type1', code)).toEqual({
      seq: 1,
      moveX,
      moveY,
      aimAngle: 0,
      actions: BASE.type1 | actions,
      weaponSlot: 0,
    });
  });

  it.each([
    ['KeyW', 0, -1, 0],
    ['KeyS', 0, 1, 0],
    ['KeyA', -1, 0, 0],
    ['KeyD', 1, 0, 0],
    ['Enter', 0, 0, InputAction.ENTER_EXIT],
    ['KeyF', 0, 0, InputAction.ENTER_EXIT],
    ['Space', 0, 0, InputAction.JUMP_HANDBRAKE],
    ['KeyR', 0, 0, InputAction.RADIO],
    ['KeyZ', 0, 0, InputAction.TURRET_LEFT],
    ['KeyX', 0, 0, InputAction.TURRET_RIGHT],
    ['KeyJ', 0, 0, 0],
    ['Tab', 0, 0, 0],
    ['AltLeft', 0, 0, 0],
    ['ArrowUp', 0, 0, 0],
    ['Stryker was here!', 0, 0, 0],
  ])('casual の %s', (code, moveX, moveY, actions) => {
    expect(press('casual', code)).toMatchObject({ moveX, moveY, actions: BASE.casual | actions });
  });

  it.each(['ShiftLeft', 'ShiftRight'])('%s でダッシュをやめ、casual の車は後退する', (code) => {
    expect(press('type1', code).actions).toBe(InputAction.TANK_MODE);
    expect(press('casual', code).actions).toBe(InputAction.TOUCH_DIRECT_STEER | InputAction.TOUCH_REVERSE);
  });

  it('斜めは casual だけ長さを 1 に揃え、反対のキーは打ち消す', () => {
    const slant = press('casual', 'KeyD', 'KeyW');
    expect(slant.moveX).toBeCloseTo(Math.SQRT1_2, 12);
    expect(slant.moveY).toBeCloseTo(-Math.SQRT1_2, 12);
    expect(slant.aimAngle).toBeCloseTo(-Math.PI / 4, 12);
    expect(press('type1', 'KeyD', 'KeyS')).toMatchObject({ moveX: 1, moveY: 1, aimAngle: 0 });
    expect(press('casual', 'KeyD', 'KeyA', 'KeyS')).toMatchObject({ moveX: 0, moveY: 1 });
  });

  it('数字キーは 1〜9 と 0 で武器 1〜10 を選ぶ', () => {
    expect(DIRECT_WEAPON_SLOTS).toBe(10);
    for (let slot = 1; slot <= 10; slot++) expect(press('type1', `Digit${slot % 10}`).weaponSlot).toBe(slot);
  });

  it('マウス照準は casual で攻撃か特殊を押している間だけ使い、不正な角度は無視する', () => {
    const input = inputOf('casual');
    input.setMouseAim(Number.NaN);
    input.handleMouseButton(0, true);
    expect(input.sampleState()).toMatchObject({ aimAngle: 0, actions: BASE.casual | InputAction.FIRE });
    input.setMouseAim(1.2);
    expect(input.sampleState()).toMatchObject({
      aimAngle: 1.2,
      actions: BASE.casual | InputAction.FIRE | InputAction.MOUSE_AIM,
    });
    input.handleMouseButton(0, false);
    expect(input.sampleState()).toMatchObject({ aimAngle: 0, actions: BASE.casual });
    input.handleMouseButton(2, true);
    input.handleMouseButton(1, true);
    expect(input.sampleState().actions).toBe(BASE.casual | InputAction.SPECIAL | InputAction.MOUSE_AIM);
    // プリセットを選び直すと、押したボタンと照準を忘れる
    input.setPreset('casual');
    expect(input.sampleState().actions).toBe(BASE.casual);
    input.handleMouseButton(0, true);
    expect(input.sampleState().actions).toBe(BASE.casual | InputAction.FIRE);
    // type1 で動かしたマウスの照準は、casual にしても残らない
    const tank = inputOf('type1');
    tank.setMouseAim(1.2);
    tank.handleMouseButton(0, true);
    tank.handleWheel(1);
    expect(tank.sampleState().actions).toBe(BASE.type1);
  });

  it('ホイールは下で次・上で前の武器を 1 回だけ選び、0 では何もしない', () => {
    const input = inputOf('casual');
    for (const [delta, action] of [
      [1, InputAction.NEXT_WEAPON],
      [-1, InputAction.PREV_WEAPON],
      [0, 0],
    ]) {
      input.handleWheel(delta);
      expect(input.sampleState().actions).toBe(BASE.casual | action);
      expect(input.sampleState().actions).toBe(BASE.casual);
    }
  });

  it('タッチの照準は離すまで続き、離し撃ちは 1 回だけその角度で撃つ。不正な角度は無視する', () => {
    const input = inputOf('type1');
    input.setTouchAim(Number.POSITIVE_INFINITY);
    input.triggerOneShotAimFire(Number.NaN);
    expect(input.sampleState()).toMatchObject({ aimAngle: 0, actions: BASE.type1 });
    input.setTouchAim(0.5);
    const aimed = { aimAngle: 0.5, actions: BASE.type1 | InputAction.MOUSE_AIM };
    expect(input.sampleState()).toMatchObject(aimed);
    input.triggerOneShotAction(InputAction.RADIO);
    input.triggerOneShotAimFire(2);
    expect(input.sampleState()).toMatchObject({
      aimAngle: 2,
      actions: BASE.type1 | InputAction.MOUSE_AIM | InputAction.FIRE | InputAction.RADIO,
    });
    expect(input.sampleState()).toMatchObject(aimed);
    input.clearTouchAim();
    expect(input.sampleState()).toMatchObject({ aimAngle: 0, actions: BASE.type1 });
  });

  it('照準の下見は、表示中で有効な角度のときだけ角度を持つ', () => {
    const input = inputOf('type1');
    expect(input.getTouchAimPreview()).toEqual({ active: false, angleRad: null });
    for (const [active, angle, expected] of [
      [true, 1, 1],
      [true, Number.NaN, null],
      [true, null, null],
      [true, undefined, null],
      [false, 1, null],
    ] as const) {
      input.setTouchAimPreview(active, angle);
      expect(input.getTouchAimPreview()).toEqual({ active, angleRad: expected });
    }
  });

  it('仮想スティックは 15% の遊びを除いて 0〜1 へ引き伸ばし、向きは保つ', () => {
    const input = inputOf('type1');
    input.setTouchStick(0.3, -0.4);
    const k = (0.5 - 0.15) / 0.85;
    const s = input.sampleState();
    expect(s.moveX).toBeCloseTo(0.6 * k, 12);
    expect(s.moveY).toBeCloseTo(-0.8 * k, 12);
    expect(s.aimAngle).toBeCloseTo(Math.atan2(-0.8, 0.6), 12);
    expect(s.actions).toBe(InputAction.SPRINT | InputAction.TOUCH_DIRECT_STEER);
    input.setTouchStick(3, 4);
    expect(input.sampleState().moveX).toBeCloseTo(0.6, 12);
    input.setTouchStick(0, 0.1);
    expect(input.sampleState()).toMatchObject({ moveX: 0, moveY: 0, actions: BASE.type1 });
    // 縦だけ・横だけでもタッチ操作として扱う
    for (const [x, y] of [
      [0, 1],
      [1, 0],
    ]) {
      input.setTouchStick(x, y);
      expect(input.sampleState().actions).toBe(InputAction.SPRINT | InputAction.TOUCH_DIRECT_STEER);
    }
  });

  it('向きは 0.05 を超える移動で変え、それ以下では前の向きを保つ', () => {
    vi.stubGlobal('navigator', { getGamepads: vi.fn().mockReturnValue([]) });
    const input = inputOf('casual');
    input.setTouchStick(0, 0.15 + 0.85 * 0.04);
    expect(input.sampleState().aimAngle).toBe(0);
    input.setTouchStick(0, 0.15 + 0.85 * 0.06);
    expect(input.sampleState().aimAngle).toBeCloseTo(Math.PI / 2, 12);
    input.setTouchStick(-(0.15 + 0.85 * 0.06), 0);
    expect(Math.abs(input.sampleState().aimAngle)).toBeCloseTo(Math.PI, 12);
  });

  it('後進へ切り替えた瞬間に半回転し、同じ指定を繰り返しても回らない。移動中は進む方向の逆を向く', () => {
    const input = inputOf('casual');
    input.setTouchStick(0.6, 0.8);
    const forward = input.sampleState().aimAngle;
    input.setTouchStick(0, 0);
    input.setTouchReverse(true);
    input.setTouchReverse(true);
    const back = input.sampleState();
    expect(Math.cos(back.aimAngle - forward)).toBeCloseTo(-1, 12);
    expect(back.actions).toBe(BASE.casual);
    input.setTouchStick(0.6, 0.8);
    const moving = input.sampleState();
    expect(moving.aimAngle).toBeCloseTo(Math.atan2(-0.8, -0.6), 12);
    expect(moving.actions).toBe(BASE.casual | InputAction.TOUCH_REVERSE);
  });

  it('武器の番号: 10 番までは直接選び、それより後ろは近い回り方で 1 つずつ送る', () => {
    const input = inputOf('type1');
    for (const [target, total] of [
      [0, 1],
      [-1, 5],
      [5, 5],
      [0, 0],
    ]) {
      input.requestWeaponSlot(target, 0, total);
      expect(input.sampleState()).toMatchObject({ weaponSlot: 0, actions: BASE.type1 });
    }
    for (const target of [0, 9]) {
      input.requestWeaponSlot(target, 3, 12);
      expect(input.sampleState().weaponSlot).toBe(target + 1);
      expect(input.sampleState().weaponSlot).toBe(0);
    }
    /**
     * 送られる切替の並び
     * @param current 今の番号
     * @param target 選ぶ番号
     * @param total 総数
     * @returns 切替（次 = 1、前 = -1）の並び
     */
    const steps = (current: number, target: number, total: number) => {
      input.requestWeaponSlot(target, current, total);
      return Array.from({ length: 9 }, () => {
        const { actions } = input.sampleState();
        return Number((actions & InputAction.NEXT_WEAPON) !== 0) - Number((actions & InputAction.PREV_WEAPON) !== 0);
      }).filter((v) => v !== 0);
    };
    expect(steps(9, 11, 14)).toEqual([1, 1]);
    expect(steps(13, 11, 14)).toEqual([-1, -1]);
    expect(steps(1, 12, 14)).toEqual([-1, -1, -1]);
    // 同じ距離なら次へ送る
    expect(steps(3, 10, 14)).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  it('ゲームパッドは遊びを除いたスティックとボタンを読み、切断や非対応では何もしない', () => {
    const buttons = Array.from({ length: 8 }, () => ({ pressed: false }));
    const pad = { axes: [0, 0], buttons };
    const getGamepads = vi.fn().mockReturnValue([pad]);
    vi.stubGlobal('navigator', { getGamepads });
    const input = inputOf('type1');
    for (const [axes, x, y] of [
      [[0.15, 0], 0, 0],
      [[0.12, 0.1], 0.12, 0.1],
      [[0, -0.5], 0, -0.5],
      [[0.5], 0.5, 0],
      [[], 0, 0],
    ] as const) {
      pad.axes = [...axes];
      expect(input.sampleState()).toMatchObject({ moveX: x, moveY: y });
    }
    for (const [i, action] of [
      InputAction.JUMP_HANDBRAKE,
      InputAction.BACK_PEDAL | InputAction.TOUCH_DIRECT_STEER | InputAction.TOUCH_REVERSE,
      0,
      InputAction.ENTER_EXIT,
      InputAction.PREV_WEAPON,
      InputAction.NEXT_WEAPON,
      InputAction.SPECIAL,
      InputAction.FIRE,
    ].entries()) {
      buttons[i].pressed = true;
      expect(input.sampleState().actions).toBe(BASE.type1 | action);
      buttons[i].pressed = false;
    }
    pad.buttons = [];
    expect(input.sampleState().actions).toBe(BASE.type1);
    // キーとスティックの合計は 1 を超えない
    pad.axes = [0.9, -0.9];
    input.handleKeyDown('KeyD');
    input.handleKeyDown('KeyW');
    expect(input.sampleState()).toMatchObject({ moveX: 1, moveY: -1 });
    input.clearAll();
    getGamepads.mockReturnValue([null]);
    expect(input.sampleState()).toMatchObject({ moveX: 0, moveY: 0 });
    for (const nav of [undefined, {}]) {
      vi.stubGlobal('navigator', nav);
      expect(input.sampleState()).toMatchObject({ moveX: 0, moveY: 0 });
    }
  });

  it('全消去で、押していたもの・予約したもの・後進をすべて捨てる', () => {
    const input = inputOf('casual');
    input.handleKeyDown('KeyR');
    input.setTouchStick(1, 0);
    input.setTouchReverse(true);
    input.setTouchAction(InputAction.JUMP_HANDBRAKE, true);
    input.triggerOneShotAction(InputAction.SPECIAL);
    input.requestWeaponSlot(11, 9, 14);
    input.requestWeaponSlot(1, 9, 14);
    input.handleMouseButton(0, true);
    input.setTouchAim(1);
    input.setTouchAimPreview(true, 1);
    input.triggerOneShotAimFire(2);
    input.clearAll();
    for (let i = 0; i < 2; i++) {
      expect(input.sampleState()).toMatchObject({ moveX: 0, moveY: 0, actions: BASE.casual, weaponSlot: 0 });
    }
    expect(input.getTouchAimPreview()).toEqual({ active: false, angleRad: null });
    input.setTouchStick(1, 0);
    expect(input.sampleState().actions).toBe(BASE.casual);
  });

  it('押し続ける操作は、離した操作だけをやめる', () => {
    const input = inputOf('type1');
    input.setTouchAction(InputAction.FIRE, true);
    input.setTouchAction(InputAction.RADIO, true);
    input.setTouchAction(InputAction.FIRE, false);
    input.setTouchAction(InputAction.SPECIAL, false);
    expect(input.sampleState().actions).toBe(BASE.type1 | InputAction.RADIO);
    input.handleKeyDown('KeyJ');
    input.handleKeyUp('KeyJ');
    expect(input.sampleState()).toMatchObject({ seq: 2, actions: BASE.type1 | InputAction.RADIO });
  });
});
