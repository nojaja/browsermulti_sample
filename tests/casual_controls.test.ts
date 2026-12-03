import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { getControlHelpRows } from '../src/input/controlHelp';
import { InputAction, InputManager, normalizeControlPreset } from '../src/input/InputManager';
import { computeMouseAimAngle } from '../src/input/mouseAim';
import { WorldState } from '../src/game/WorldState';
import { decodeInputPacket, encodeInputPacket } from '../src/net/BinaryProtocol';

/**
 * テスト用ワールド
 * @returns ワールド
 */
function makeWorld(): WorldState {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 0,
    timeLimitSec: 0,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

describe('操作プリセット (shadow_sfx_and_casual_controls_spec §3)', () => {
  let input: InputManager;
  beforeEach(() => {
    input = new InputManager();
  });

  it('プリセットは type1 と casual。保存済みの type2 は type1、wasd_direct は casual として読む', () => {
    expect(normalizeControlPreset('type1')).toBe('type1');
    expect(normalizeControlPreset('casual')).toBe('casual');
    expect(normalizeControlPreset('type2')).toBe('type1');
    expect(normalizeControlPreset('wasd_direct')).toBe('casual');
    expect(normalizeControlPreset('unknown')).toBe('type1');
    expect(normalizeControlPreset(undefined)).toBe('type1');
    input.setPreset('wasd_direct' as never);
    expect(input.getPreset()).toBe('casual');
  });

  it('Type1 / カジュアルとも数字キー 1〜9・0 で武器スロット 1〜10 を送る（押していなければ 0）', () => {
    for (const preset of ['type1', 'casual'] as const) {
      input.setPreset(preset);
      expect(input.sampleState().weaponSlot).toBe(0);
      const codes = [
        'Digit1',
        'Digit2',
        'Digit3',
        'Digit4',
        'Digit5',
        'Digit6',
        'Digit7',
        'Digit8',
        'Digit9',
        'Digit0',
      ];
      codes.forEach((code, i) => {
        input.handleKeyDown(code);
        expect(input.sampleState().weaponSlot, `${preset} ${code}`).toBe(i + 1);
        input.handleKeyUp(code);
      });
    }
  });

  it('カジュアル: WASD 移動・Space ジャンプ・Shift 歩行・Enter/F 乗車・R ラジオ。矢印・Ctrl・J・Tab は割り当てない', () => {
    input.setPreset('casual');
    input.handleKeyDown('KeyW');
    input.handleKeyDown('KeyA');
    input.handleKeyDown('Space');
    input.handleKeyDown('KeyF');
    input.handleKeyDown('KeyR');
    const s = input.sampleState();
    expect(s.moveX).toBeCloseTo(-Math.SQRT1_2, 3);
    expect(s.moveY).toBeCloseTo(-Math.SQRT1_2, 3);
    expect(s.actions & InputAction.JUMP_HANDBRAKE).toBeTruthy();
    expect(s.actions & InputAction.ENTER_EXIT).toBeTruthy();
    expect(s.actions & InputAction.RADIO).toBeTruthy();
    expect(s.actions & InputAction.SPRINT).toBeTruthy();
    expect(s.actions & InputAction.TANK_MODE).toBe(0);
    input.clearAll();
    input.handleKeyDown('ShiftLeft');
    input.handleKeyDown('Enter');
    for (const code of ['ArrowUp', 'ControlLeft', 'KeyJ', 'Tab', 'KeyE']) input.handleKeyDown(code);
    const s2 = input.sampleState();
    expect(s2.actions & InputAction.SPRINT).toBe(0);
    expect(s2.actions & InputAction.ENTER_EXIT).toBeTruthy();
    expect(s2.moveY).toBe(0);
    expect(s2.actions & InputAction.FIRE).toBe(0);
    expect(s2.actions & InputAction.SPECIAL).toBe(0);
  });

  it('カジュアル: 左クリックで攻撃・右クリックで特殊・ホイールで武器切替、マウス照準中は MOUSE_AIM', () => {
    input.setPreset('casual');
    input.handleMouseButton(0, true);
    input.handleMouseButton(2, true);
    input.setMouseAim(1.2);
    const s = input.sampleState();
    expect(s.actions & InputAction.FIRE).toBeTruthy();
    expect(s.actions & InputAction.SPECIAL).toBeTruthy();
    expect(s.actions & InputAction.MOUSE_AIM).toBeTruthy();
    expect(s.aimAngle).toBeCloseTo(1.2, 6);
    input.handleMouseButton(0, false);
    input.handleMouseButton(2, false);
    expect(input.sampleState().actions & (InputAction.FIRE | InputAction.SPECIAL)).toBe(0);

    input.handleWheel(120);
    expect(input.sampleState().actions & InputAction.NEXT_WEAPON).toBeTruthy();
    expect(input.sampleState().actions & InputAction.NEXT_WEAPON).toBe(0);
    input.handleWheel(-120);
    expect(input.sampleState().actions & InputAction.PREV_WEAPON).toBeTruthy();
  });

  it('Type1 はマウス入力を使わない（クリック・ホイール・照準を無視し、タンク操作のまま）', () => {
    input.setPreset('type1');
    input.handleMouseButton(0, true);
    input.handleWheel(120);
    input.setMouseAim(1.0);
    const s = input.sampleState();
    expect(s.actions & InputAction.FIRE).toBe(0);
    expect(s.actions & InputAction.NEXT_WEAPON).toBe(0);
    expect(s.actions & InputAction.MOUSE_AIM).toBe(0);
    expect(s.actions & InputAction.TANK_MODE).toBeTruthy();
    input.handleKeyDown('KeyX');
    expect(input.sampleState().actions & InputAction.NEXT_WEAPON).toBeTruthy();
  });

  it('タッチのホットバーで選んだスロットは weaponSlot のワンショットで送る', () => {
    input.requestWeaponSlot(5, 0, 8);
    expect(input.sampleState().weaponSlot).toBe(6);
    expect(input.sampleState().weaponSlot).toBe(0);
  });

  it('入力パケットは 13 バイトで weaponSlot を運ぶ', () => {
    const buf = encodeInputPacket({
      seq: 9,
      moveX: 0.5,
      moveY: -1,
      aimAngle: 1,
      actions: InputAction.MOUSE_AIM,
      weaponSlot: 10,
    });
    expect(buf.byteLength).toBe(13);
    const d = decodeInputPacket(buf);
    expect(d.weaponSlot).toBe(10);
    expect(d.actions & InputAction.MOUSE_AIM).toBeTruthy();
  });

  it('キー操作ガイドは選択中のプリセットのキーを表示する', () => {
    const casual = getControlHelpRows('casual')
      .map(([label, keys]) => `${label}:${keys}`)
      .join('|');
    expect(casual).toContain('左クリック');
    expect(casual).toContain('右クリック');
    expect(casual).toContain('ホイール');
    expect(casual).toContain('1〜0');
    const type1 = getControlHelpRows('type1')
      .map(([, keys]) => keys)
      .join('|');
    expect(type1).toContain('Z / X / 1〜0');
    expect(type1).not.toContain('クリック');
  });
});

describe('ワールドへの反映', () => {
  it('weaponSlot が変わった瞬間に徒歩なら武器スロットを選ぶ（押し続けても繰り返さない）', () => {
    const world = makeWorld();
    const p = world.addPlayer('p1', 'A', false);
    for (const id of ['pistol', 'smg', 'shotgun', 'rocket'] as const) p.weapons.push({ id, ammo: 10 });
    const total = p.weapons.length;
    expect(total).toBeGreaterThanOrEqual(2);
    const slot = Math.min(total, 4);
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0, weaponSlot: slot });
    world.step(1 / 60);
    expect(p.activeWeaponIndex).toBe(slot - 1);
    p.selectWeaponSlot(0);
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0, weaponSlot: slot });
    world.step(1 / 60);
    expect(p.activeWeaponIndex).toBe(0);
  });

  it('カジュアル（MOUSE_AIM）は徒歩の向きを照準方向へ即座に合わせ、移動方向とは独立させる', () => {
    const world = makeWorld();
    const p = world.addPlayer('p1', 'A', false);
    p.angle = 0;
    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: 1,
      aimAngle: Math.PI,
      actions: InputAction.MOUSE_AIM | InputAction.SPRINT,
    });
    world.step(1 / 60);
    expect(Math.abs(Math.atan2(Math.sin(p.angle - Math.PI), Math.cos(p.angle - Math.PI)))).toBeLessThan(1e-6);
    expect(p.vy).toBeGreaterThan(0);
    expect(Math.abs(p.vx)).toBeLessThan(1e-6);
  });

  it('マウス照準角はカメラからカーソルへのレイと自機の高さの水平面の交点の方向', () => {
    const cam = new THREE.PerspectiveCamera(48, 1, 1, 400);
    cam.up.set(0, 0, -1);
    cam.position.set(100, 30, 100);
    cam.lookAt(100, 0, 100);
    cam.updateMatrixWorld(true);
    // 画面右端 = ワールド +X 方向
    expect(computeMouseAimAngle(cam, 0.8, 0, 100, 100, 0)).toBeCloseTo(0, 3);
    // 画面下 = 南 (+Y)
    expect(computeMouseAimAngle(cam, 0, -0.8, 100, 100, 0)).toBeCloseTo(Math.PI / 2, 3);
  });
});
