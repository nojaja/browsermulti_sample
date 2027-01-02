import { expect, it, vi } from 'vitest';
import { PLAYER_CONFIG } from '../../../../../src/game-app/game/constants';
import { applyPlayerFootInput } from '../../../../../src/game-app/game/systems/player/PlayerFootInput';
import { InputAction } from '../../../../../src/game-app/input/InputManager';

const idle = { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 };

/**
 * ワールドを生成せずに徒歩入力を検証する。
 * @returns ジャンプ呼び出しを記録するプレイヤーの状態
 */
function footPlayer() {
  return { vx: 3, vy: 4, vz: 0, z: 0, angle: 0, lastJumpPressed: false, jump: vi.fn() };
}

it.each([
  [4.05, 0, true],
  [4.051, 0, false],
  [4, 0.001, false],
])('カメラ移動中の標高 %s・鉛直速度 %s では接地時だけ停止して跳べる', (z, vz, grounded) => {
  const p = { ...footPlayer(), z, vz };
  const input = { ...idle, moveX: 1, actions: InputAction.CAMERA_PAN | InputAction.JUMP_HANDBRAKE };
  applyPlayerFootInput(p, input, 4, 0.1);
  expect([p.vx, p.vy]).toEqual(grounded ? [0, 0] : [3, 4]);
  expect(p.jump).toHaveBeenCalledTimes(grounded ? 1 : 0);
  p.z = 4;
  p.vz = 0;
  applyPlayerFootInput(p, input, 4, 0.1);
  expect(p.jump).toHaveBeenCalledTimes(grounded ? 1 : 0);
  applyPlayerFootInput(p, idle, 4, 0.1);
  applyPlayerFootInput(p, input, 4, 0.1);
  expect(p.jump).toHaveBeenCalledTimes(grounded ? 2 : 1);
});

it('タンク操作の後進は前進入力より優先し、入力値を変更せずに旋回する', () => {
  const p = footPlayer();
  const input = Object.freeze({
    ...idle,
    moveX: 1,
    moveY: -1,
    actions: InputAction.BACK_PEDAL | InputAction.TANK_MODE,
  });
  applyPlayerFootInput(p, input, 0, 0.1);
  expect(p.angle).toBeCloseTo(0.42);
  expect(p.vx).toBeCloseTo(-PLAYER_CONFIG.walkSpeed * Math.cos(0.42));
  expect(p.vy).toBeCloseTo(-PLAYER_CONFIG.walkSpeed * Math.sin(0.42));
});

it('直接移動は角度の境界を最短方向に旋回し、マウス照準では即座に向きを変える', () => {
  const p = { ...footPlayer(), angle: Math.PI - 0.1 };
  const input = { ...idle, aimAngle: -Math.PI + 0.1, moveY: 1, actions: InputAction.SPRINT };
  applyPlayerFootInput(p, input, 0, 0.01);
  expect(p.angle).toBeCloseTo(Math.PI - 0.1 + Math.PI * 0.04);
  expect(p.vy).toBe(PLAYER_CONFIG.sprintSpeed);
  applyPlayerFootInput(p, { ...input, actions: InputAction.MOUSE_AIM | InputAction.BACK_PEDAL }, 0, 0.01);
  expect(p.angle).toBe(input.aimAngle);
  expect(p.vy).toBeCloseTo(PLAYER_CONFIG.walkSpeed * 0.65);
});
