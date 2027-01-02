import { afterEach, describe, expect, it, vi } from 'vitest';
import { getControlHelpRows, getPickupHelpItems } from '../../../src/game-app/input/controlHelp';
import { InputAction, InputManager } from '../../../src/game-app/input/InputManager';

afterEach(() => vi.unstubAllGlobals());

describe('操作ガイドの表示内容', () => {
  const keyboardCommon = [
    ['車に乗降', 'Enter / F'],
    ['ジャンプ / ブレーキ', 'Space'],
  ];

  it.each([
    {
      preset: 'type1',
      move: '↑↓←→ / WASD',
      walking: '通常歩行（減速）',
      fire: 'Ctrl / J',
      weapon: 'Z / X / 1〜0',
      special: 'Tab / E',
    },
    {
      preset: 'casual',
      move: 'WASD（徒歩:マウス照準）',
      walking: '通常歩行 / 車両バック',
      fire: '左クリック',
      weapon: 'ホイール / 1〜0',
      special: '右クリック',
    },
  ] as const)('$preset のPCガイドを正しい操作順で表示する', ({ preset, move, walking, fire, weapon, special }) => {
    expect(getControlHelpRows(preset)).toEqual([
      ['移動 / 運転', move],
      [walking, 'Shift（押下中）'],
      ['攻撃 / パンチ', fire],
      ...keyboardCommon,
      ['武器切替', weapon],
      ['特殊 / クラクション', special],
      ['ラジオ / ポーズ', 'R / Esc'],
    ]);
  });

  it.each([
    { mode: 'plan_a', title: '攻撃 / 特殊', fire: '🔫 攻撃ボタン', jump: '🦘 跳躍ボタン', preset: 'type1' },
    {
      mode: 'plan_a',
      title: '狙って攻撃',
      fire: '画面をタッチ（押した方向へ攻撃）',
      jump: '🦘 跳躍ボタン',
      preset: 'casual',
    },
    {
      mode: 'plan_b',
      title: '狙って攻撃',
      fire: '🔫 攻撃ボタンをドラッグして照準＆射撃',
      jump: '🦘 跳躍ボタン',
      preset: 'type1',
    },
    {
      mode: 'plan_d',
      title: '狙って攻撃',
      fire: '🔫 攻撃ボタンをドラッグして照準＆射撃',
      jump: '🦘 右ボタン / 左サブ跳躍 / 左ダブルタップ',
      preset: 'casual',
    },
    {
      mode: 'plan_e',
      title: '狙って攻撃',
      fire: '🔫 攻撃ボタンをスワイプして離すまで連射',
      jump: '🦘 跳躍 / ブレーキ（外側スワイプで後進）',
      preset: 'casual',
    },
  ] as const)('$preset の $mode は攻撃と跳躍の案内だけを操作方式に合わせる', ({ preset, mode, title, fire, jump }) => {
    expect(getControlHelpRows(preset, true, mode)).toEqual([
      ['移動 / 運転', '左スティック'],
      [title, fire],
      ['ジャンプ / ブレーキ', jump],
      ['車に乗降', '🚗 乗車ボタン'],
      ['バック切替', '↩️ 後進ボタン'],
      ['武器切替', '画面下武器をタップ'],
    ]);
  });

  it('配置アイテムごとに画像と効果を表示する', () => {
    expect(getPickupHelpItems()).toEqual([
      {
        iconUrl: './assets/ui/icon_pickup_weapon.png',
        label: '武器',
        description: '銃器・火炎放射器・ロケット等を取得',
      },
      { iconUrl: './assets/ui/icon_pickup_health.png', label: 'ヘルス', description: '体力を回復' },
      { iconUrl: './assets/ui/icon_pickup_armor.png', label: 'アーマー', description: '防御ゲージを付与' },
      {
        iconUrl: './assets/ui/icon_pickup_powerup.png',
        label: 'パワーアップ',
        description: '無敵・倍ダメ・電撃等の特殊効果',
      },
      { iconUrl: './assets/ui/icon_pickup_money.png', label: 'マネー', description: 'ボーナススコアを獲得' },
    ]);
  });
});

describe('ゲームパッドとホットバーの入力', () => {
  it.each([
    [0, InputAction.JUMP_HANDBRAKE],
    [1, InputAction.BACK_PEDAL | InputAction.TOUCH_DIRECT_STEER | InputAction.TOUCH_REVERSE],
    [2, 0],
    [3, InputAction.ENTER_EXIT],
    [4, InputAction.PREV_WEAPON],
    [5, InputAction.NEXT_WEAPON],
    [6, InputAction.SPECIAL],
    [7, InputAction.FIRE],
  ])('ゲームパッドのボタン %s をアクション %s へ変換する', (pressed, action) => {
    const buttons = Array.from({ length: 8 }, (_, index) => ({ pressed: index === pressed }));
    vi.stubGlobal('navigator', { getGamepads: vi.fn().mockReturnValue([{ axes: [0.15, 0], buttons }]) });
    expect(new InputManager().sampleState()).toEqual({
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.SPRINT | InputAction.TANK_MODE | action,
      weaponSlot: 0,
    });
  });

  it('アナログ入力をキーボード入力と合成し、切断時にはパッドの入力を解除する', () => {
    const getGamepads = vi
      .fn()
      .mockReturnValueOnce([{ axes: [0.6, -0.8], buttons: [] }])
      .mockReturnValue([null]);
    vi.stubGlobal('navigator', { getGamepads });
    const input = new InputManager();
    input.handleKeyDown('ArrowRight');
    expect(input.sampleState()).toMatchObject({ seq: 1, moveX: 1, moveY: -0.8 });
    expect(input.sampleState()).toMatchObject({ seq: 2, moveX: 1, moveY: 0 });
    input.handleKeyUp('ArrowRight');
    expect(input.sampleState()).toMatchObject({ seq: 3, moveX: 0, moveY: 0 });
  });

  it.each([
    { target: 10, current: 8, slots: 12, direction: InputAction.NEXT_WEAPON, count: 2 },
    { target: 10, current: 0, slots: 12, direction: InputAction.PREV_WEAPON, count: 2 },
    { target: 11, current: 5, slots: 12, direction: InputAction.NEXT_WEAPON, count: 6 },
    { target: 11, current: 11, slots: 12, direction: 0, count: 0 },
    { target: 12, current: 0, slots: 12, direction: 0, count: 0 },
    { target: -1, current: 0, slots: 12, direction: 0, count: 0 },
    { target: 0, current: 0, slots: 1, direction: 0, count: 0 },
  ])('スロット $current から $target への切替を一入力ずつ送る', ({ target, current, slots, direction, count }) => {
    const input = new InputManager();
    input.requestWeaponSlot(target, current, slots);
    const mask = InputAction.PREV_WEAPON | InputAction.NEXT_WEAPON;
    for (let i = 0; i < count; i++) {
      const frame = input.sampleState();
      expect(frame.actions & mask).toBe(direction);
      expect(frame.weaponSlot).toBe(0);
    }
    const done = input.sampleState();
    expect(done.actions & mask).toBe(0);
    expect(done.weaponSlot).toBe(0);
  });

  it('フォーカス解除で保留中の攻撃、武器予約、タッチプレビュー、移動を破棄する', () => {
    const input = new InputManager();
    input.setPreset('casual');
    input.handleKeyDown('KeyW');
    input.setTouchStick(0.6, 0.8);
    input.setTouchReverse(true);
    input.setTouchAim(1);
    input.setTouchAimPreview(true, 2);
    input.triggerOneShotAimFire(3);
    input.setTouchAction(InputAction.ENTER_EXIT, true);
    input.handleMouseButton(2, true);
    input.requestWeaponSlot(10, 0, 12);
    input.requestWeaponSlot(2, 0, 12);
    input.clearAll();
    expect(input.getTouchAimPreview()).toEqual({ active: false, angleRad: null });
    expect(input.sampleState()).toEqual({
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: Math.PI,
      actions: InputAction.SPRINT | InputAction.TOUCH_DIRECT_STEER,
      weaponSlot: 0,
    });
  });
});
