import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getGamepadHelpRows } from '../../../src/game-app/input/controlHelp';
import { type ControlPreset, InputAction, InputManager } from '../../../src/game-app/input/InputManager';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';
import { createDriveFixture, driveInput, makeDrivePlayer, makeDriveVehicle } from '../../helpers/game/vehicleDriveFixture';

/** テスト用のゲームパッド */
const pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };

/**
 * 操作プリセットを指定した入力を作る
 * @param preset 操作プリセット
 * @returns 入力
 */
function inputOf(preset: ControlPreset): InputManager {
  const input = new InputManager();
  input.setPreset(preset);
  return input;
}

beforeEach(() => {
  pad.axes = [0, 0, 0, 0];
  for (const b of pad.buttons) b.pressed = false;
  // 先頭の番号は切断済み（null）
  vi.stubGlobal('navigator', { getGamepads: vi.fn(() => [null, pad]) });
});
afterEach(() => vi.unstubAllGlobals());

describe('ゲームパッドで操作中かどうか', () => {
  it.each([
    ['左スティック', () => (pad.axes = [0.8, 0, 0, 0])],
    ['右スティック', () => (pad.axes = [0, 0, 0, 0.8])],
    ['割り当ての無いボタン', () => (pad.buttons[2].pressed = true)],
  ])('%s を操作したら、離した後も、画面に触れるまで操作中とみなす', (_label, press) => {
    const input = inputOf('casual');
    input.sampleState();
    expect(input.isGamepadInUse()).toBe(false);
    press();
    input.sampleState();
    pad.axes = [0, 0, 0, 0];
    pad.buttons[2].pressed = false;
    input.sampleState();
    expect(input.isGamepadInUse()).toBe(true);
    input.noteScreenTouch();
    input.sampleState();
    expect(input.isGamepadInUse()).toBe(false);
  });

  it('スティックのわずかな傾きだけでは操作中にしない', () => {
    const input = inputOf('casual');
    pad.axes = [0.03, 0, 0.1, 0.1];
    input.sampleState();
    expect(input.isGamepadInUse()).toBe(false);
  });
});

describe('START ボタン', () => {
  it('最初の確認で既に押されていても、押した瞬間として知らせる', () => {
    const input = inputOf('casual');
    pad.buttons[9].pressed = true;
    expect(input.consumeGamepadMenuPress()).toBe(true);
  });

  it('押した瞬間だけ知らせ、押し続けても繰り返さず、離して押し直すとまた知らせる', () => {
    const input = inputOf('casual');
    expect(input.consumeGamepadMenuPress()).toBe(false);
    pad.buttons[9].pressed = true;
    expect(input.consumeGamepadMenuPress()).toBe(true);
    expect(input.isGamepadInUse()).toBe(true);
    expect(input.consumeGamepadMenuPress()).toBe(false);
    pad.buttons[9].pressed = false;
    expect(input.consumeGamepadMenuPress()).toBe(false);
    pad.buttons[9].pressed = true;
    expect(input.consumeGamepadMenuPress()).toBe(true);
  });

  it('ゲームパッドが無ければ何も知らせない', () => {
    vi.stubGlobal('navigator', {});
    expect(inputOf('casual').consumeGamepadMenuPress()).toBe(false);
  });

  it('操作ガイドに載せる', () => {
    expect(getGamepadHelpRows()).toContainEqual(['メニュー', 'START']);
  });
});

describe.each<ControlPreset>(['type1', 'casual'])('コントローラ操作（%s）', (preset) => {
  it('左スティックは画面の方向へ直接動かし、進む方向を向く', () => {
    pad.axes = [0, 0.8, 0, 0];
    const s = inputOf(preset).sampleState();
    expect(s).toMatchObject({ moveX: 0, moveY: 0.8 });
    expect(s.aimAngle).toBeCloseTo(Math.PI / 2, 12);
    expect(s.actions & InputAction.TANK_MODE).toBe(0);
    expect(s.actions & InputAction.TOUCH_DIRECT_STEER).not.toBe(0);
  });

  it('右スティックは移動と別に向きを決め、離しても狙った向きを保つ', () => {
    const input = inputOf(preset);
    pad.axes = [1, 0, 0, -1];
    const aiming = input.sampleState();
    expect(aiming.aimAngle).toBeCloseTo(-Math.PI / 2, 12);
    expect(aiming).toMatchObject({ moveX: 1, moveY: 0 });
    expect(aiming.actions & InputAction.MOUSE_AIM).not.toBe(0);
    expect(input.getAimPreview()).toEqual({ active: true, angleRad: -Math.PI / 2 });
    pad.axes = [0, 0, 0, 0];
    const released = input.sampleState();
    expect(released.aimAngle).toBeCloseTo(-Math.PI / 2, 12);
    expect(released.actions & InputAction.MOUSE_AIM).toBe(0);
    expect(input.getAimPreview().active).toBe(false);
  });

  it('立ち止まったまま右スティックだけでも向きを変えられ、わずかな傾きは無視する', () => {
    const input = inputOf(preset);
    pad.axes = [0, 0, -1, 0];
    expect(input.sampleState().actions & (InputAction.TANK_MODE | InputAction.MOUSE_AIM)).toBe(InputAction.MOUSE_AIM);
    pad.axes = [0, 0, 0.2, 0.2];
    expect(input.sampleState().actions & InputAction.MOUSE_AIM).toBe(0);
  });
});

it('コントローラの右トリガーで攻撃しても、最後のマウス位置へは撃たない', () => {
  const input = inputOf('casual');
  input.setMouseAim(1);
  pad.buttons[7].pressed = true;
  const s = input.sampleState();
  expect(s.actions & InputAction.FIRE).not.toBe(0);
  expect(s.actions & InputAction.MOUSE_AIM).toBe(0);
});

/** 後進のボタンが立てる入力 */
const BACK = InputAction.BACK_PEDAL | InputAction.TOUCH_DIRECT_STEER | InputAction.TOUCH_REVERSE;

describe('後進のボタンでの運転', () => {
  /**
   * 東向きに停まった車を 0.5 秒運転する
   * @param moveX 左スティックの左右
   * @param moveY 左スティックの前後
   * @param actions 入力ビット
   * @returns 運転後の車両
   */
  function drive(moveX: number, moveY: number, actions: number) {
    const f = createDriveFixture();
    const v = makeDriveVehicle();
    f.world.vehicles.set(v.id, v);
    const p = makeDrivePlayer({ vehicleId: v.id });
    for (let i = 0; i < 30; i++) f.ctrl.driveVehicle(p, v, driveInput(moveX, moveY, actions), 1 / 60);
    return v;
  }

  it('スティックを倒さなくても、B で後ろへまっすぐ進む', () => {
    const back = drive(0, 0, BACK);
    expect(back.vx).toBeLessThan(-1);
    expect(back.angle).toBe(0);
  });

  it('B を押しながら左スティックを軽く倒すと、全開のまま倒した方へ下がる', () => {
    const pedal = drive(-0.2, 0.2, BACK);
    const stickOnly = drive(-0.2, 0.2, BACK & ~InputAction.BACK_PEDAL);
    expect(pedal.vx).toBeLessThan(0);
    expect(pedal.angle).not.toBe(0);
    expect(Math.hypot(pedal.vx, pedal.vy)).toBeGreaterThan(Math.hypot(stickOnly.vx, stickOnly.vy) * 1.5);
  });
});

describe.each<ControlPreset>(['type1', 'casual'])('徒歩の後進（%s）', (preset) => {
  /**
   * 東を向いて立つ人を、パッドの入力で 0.5 秒動かす
   * @param axes スティックの傾き
   * @param button 押し続けるボタン
   * @returns 動かした人と、進んだ距離
   */
  function walk(axes: number[], button = 1) {
    const world = createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
    const p = world.addPlayer('p1', 'P', false);
    Object.assign(p, { x: 200, y: 200, angle: 0 });
    const input = inputOf(preset);
    pad.axes = axes;
    pad.buttons[button].pressed = true;
    for (let i = 0; i < 30; i++) {
      world.applyInput('p1', input.sampleState());
      world.step(1 / 60);
    }
    return { p, dx: p.x - 200, dy: p.y - 200 };
  }

  it('B だけで、向きを変えずに後ろへ下がる', () => {
    const { p, dx, dy } = walk([0, 0, 0, 0]);
    expect(dx).toBeLessThan(-1);
    expect(dy).toBeCloseTo(0, 6);
    expect(p.angle).toBeCloseTo(0, 6);
  });

  it('B と左スティックでは、倒した方へ背中を向けたまま、前進より遅く下がる', () => {
    const back = walk([-1, 0, 0, 0]);
    expect(back.dx).toBeLessThan(-1);
    expect(back.p.angle).toBeCloseTo(0, 6);
    pad.buttons[1].pressed = false;
    // 何も割り当てていない X を押しても、ふつうに前へ進む
    const forward = walk([-1, 0, 0, 0], 2);
    expect(forward.dx).toBeLessThan(back.dx * 1.2);
    expect(Math.abs(forward.p.angle)).toBeCloseTo(Math.PI, 6);
  });

  it('B と右スティックでは、狙った向きのまま後ろへ下がる', () => {
    const { p, dx, dy } = walk([0, 0, 0, -1]);
    expect(p.angle).toBeCloseTo(-Math.PI / 2, 6);
    expect(dy).toBeGreaterThan(1);
    expect(dx).toBeCloseTo(0, 6);
  });
});

it('操作ガイドにコントローラの割り当てを載せる', () => {
  expect(Object.fromEntries(getGamepadHelpRows())).toMatchObject({
    '移動 / 運転': '左スティック',
    '向き / エイム': '右スティック',
    '攻撃 / パンチ': '右トリガー (RT)',
    'ジャンプ / ブレーキ': 'A',
    車に乗降: 'Y',
    '特殊 / クラクション': '左トリガー (LT)',
    '後進（徒歩・車）': 'B',
    武器切替: 'LB / RB',
  });
});
