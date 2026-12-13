import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import type { WorldState } from '../src/game-app/game/WorldState';
import { getControlHelpRows } from '../src/game-app/input/controlHelp';
import { InputAction, InputManager, normalizeControlPreset } from '../src/game-app/input/InputManager';
import { computeMouseAimAngle } from '../src/game-app/input/mouseAim';
import { decodeInputPacket, encodeInputPacket } from '../src/game-app/net/BinaryProtocol';
import { createMinimalTestWorld } from './helpers/testMapProject';

/**
 * テスト用ワールド
 * @returns ワールド
 */
function makeWorld(): WorldState {
  return createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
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

  it('カジュアル: 非攻撃時は MOUSE_AIM が付かず移動方向を向く', () => {
    input.setPreset('casual');
    input.setMouseAim(Math.PI);
    input.handleKeyDown('KeyD');
    const moving = input.sampleState();
    expect(moving.actions & InputAction.MOUSE_AIM).toBe(0);
    expect(moving.aimAngle).toBeCloseTo(0, 5);
  });

  it('カジュアル: 移動後に静止してマウスを動かしても向きは変わらず、クリック攻撃中のみクリック方向を向く', () => {
    input.setPreset('casual');
    input.handleKeyDown('KeyD');
    expect(input.sampleState().aimAngle).toBeCloseTo(0, 5);
    input.handleKeyUp('KeyD');

    // 静止状態でマウスだけ左方向へ動かしても非攻撃時は直前の移動方向(0)を維持
    input.setMouseAim(Math.PI);
    const idle = input.sampleState();
    expect(idle.actions & InputAction.MOUSE_AIM).toBe(0);
    expect(idle.aimAngle).toBeCloseTo(0, 5);

    // クリック攻撃中はクリック方向(Math.PI)を向く
    input.handleMouseButton(0, true);
    const firing = input.sampleState();
    expect(firing.actions & InputAction.MOUSE_AIM).toBeTruthy();
    expect(firing.aimAngle).toBeCloseTo(Math.PI, 5);

    // クリックを離すと再び直前の移動方向(0)へ戻る
    input.handleMouseButton(0, false);
    const afterFire = input.sampleState();
    expect(afterFire.actions & InputAction.MOUSE_AIM).toBe(0);
    expect(afterFire.aimAngle).toBeCloseTo(0, 5);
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

  it('スマホ表示時はスマホ用の操作ガイドを返し、マップ配置アイテムの画像説明一覧を提供する', async () => {
    const mod = await import('../src/game-app/input/controlHelp');
    const mobileCasual = mod
      .getControlHelpRows('casual', true)
      .map(([label, keys]) => `${label}:${keys}`)
      .join('|');
    expect(mobileCasual).toContain('左スティック');
    expect(mobileCasual).toContain('タッチ');
    expect(mobileCasual).not.toContain('WASD');

    const mobileType1 = mod
      .getControlHelpRows('type1', true)
      .map(([label, keys]) => `${label}:${keys}`)
      .join('|');
    expect(mobileType1).toContain('左スティック');
    expect(mobileType1).toContain('攻撃');

    const items = mod.getPickupHelpItems();
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items.some((i) => i.iconUrl.includes('icon_pickup_weapon'))).toBe(true);
    expect(items.some((i) => i.iconUrl.includes('icon_pickup_health'))).toBe(true);
  });

  it('スマホカジュアル操作: 左スティック移動中もタッチ照準と攻撃入力が同時に有効になる', () => {
    input.setPreset('casual');
    input.setTouchStick(0.8, 0);
    input.setMouseAim(-Math.PI / 2);
    input.setTouchAction(InputAction.FIRE, true);
    const s = input.sampleState();
    expect(s.actions & InputAction.FIRE).toBeTruthy();
    expect(s.actions & InputAction.MOUSE_AIM).toBeTruthy();
    expect(s.aimAngle).toBeCloseTo(-Math.PI / 2, 5);
    expect(s.moveX).toBeGreaterThan(0.5);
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

  it('カジュアル: キーボード入力時は TOUCH_DIRECT_STEER が有効になり、Shift 押下中は TOUCH_REVERSE が有効になる', () => {
    const input = new InputManager();
    input.setPreset('casual');
    const base = input.sampleState();
    expect(base.actions & InputAction.TOUCH_DIRECT_STEER).toBeTruthy();
    expect(base.actions & InputAction.TOUCH_REVERSE).toBe(0);

    input.handleKeyDown('ShiftLeft');
    const rev = input.sampleState();
    expect(rev.actions & InputAction.TOUCH_DIRECT_STEER).toBeTruthy();
    expect(rev.actions & InputAction.TOUCH_REVERSE).toBeTruthy();

    input.setPreset('type1');
    const t1 = input.sampleState();
    expect(t1.actions & InputAction.TOUCH_DIRECT_STEER).toBe(0);
    expect(t1.actions & InputAction.TOUCH_REVERSE).toBe(0);
  });

  it('カジュアルの車両操舵: 仮想スティック同様にステアリングで滑らかに旋回し、Shift でバック、マウス照準は車体に干渉しない', () => {
    const world = makeWorld();
    const p = world.addPlayer('p1', 'A', false);
    const v = world.spawnVehicle('sedan', p.x, p.y, 0);
    v.driverId = p.id;
    p.vehicleId = v.id;

    const im = new InputManager();
    im.setPreset('casual');
    im.handleMouseButton(0, true);
    im.setMouseAim(-Math.PI / 2); // 北向きにマウス照準（今後の砲台用）
    im.handleKeyDown('KeyS'); // 南 (+Y) へ進みたい

    // 1ティックでは即座に PI/2 にならず、ステアリングで徐々に南へ向く
    const first = im.sampleState();
    expect(first.actions & InputAction.MOUSE_AIM).toBeTruthy();
    expect(first.aimAngle).toBeCloseTo(-Math.PI / 2, 6);
    world.applyInput('p1', first);
    world.step(1 / 60);
    expect(v.angle).toBeGreaterThan(0);
    expect(v.angle).toBeLessThan(Math.PI / 2);

    // 複数ティック進むと南 (+Y) 方向へ旋回しながら前進する
    for (let i = 0; i < 40; i++) {
      world.applyInput('p1', im.sampleState());
      world.step(1 / 60);
    }
    expect(v.angle).toBeGreaterThan(Math.PI * 0.25);
    expect(v.vy).toBeGreaterThan(0.5);

    // Shift + W (北 -Y 方向へバック): 車体の前向きとは逆の北側へバック速度が出る
    im.clearAll();
    v.vx = 0;
    v.vy = 0;
    v.angle = Math.PI / 2; // 南向き
    im.handleKeyDown('ShiftLeft');
    im.handleKeyDown('KeyW'); // 北 (-Y) 方向をバックで目指す
    for (let i = 0; i < 25; i++) {
      world.applyInput('p1', im.sampleState());
      world.step(1 / 60);
    }
    expect(v.vy).toBeLessThan(-0.5);
  });

  it('カジュアルのキー操作ガイドに車両バック表記が含まれる', () => {
    const casual = getControlHelpRows('casual')
      .map(([label, keys]) => `${label}:${keys}`)
      .join('|');
    expect(casual).toContain('車両バック');
  });
});
