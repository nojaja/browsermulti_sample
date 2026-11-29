export enum InputAction {
  NONE = 0,
  FIRE = 1 << 0,
  ENTER_EXIT = 1 << 1,
  SPECIAL = 1 << 2,
  NEXT_WEAPON = 1 << 3,
  PREV_WEAPON = 1 << 4,
  SPRINT = 1 << 5,
  RADIO = 1 << 6,
  JUMP_HANDBRAKE = 1 << 7,
  CAMERA_PAN = 1 << 8,
  TANK_MODE = 1 << 9,
  WEAPON_1 = 1 << 10,
  WEAPON_2 = 1 << 11,
  WEAPON_3 = 1 << 12,
}

export type ControlPreset = 'type1' | 'type2' | 'wasd_direct';

/**
 * テキスト入力要素判定
 * キーボードイベントのターゲットがテキスト入力欄（INPUT/TEXTAREA/SELECT/contentEditable）かを判定する。
 * 入力欄フォーカス中に矢印キー等のゲーム操作ショートカットが誤爆・preventDefault されるのを防ぐために使用。
 * @param target イベントターゲット要素
 * @returns テキスト入力対象要素であれば true
 */
export function isTextInputElement(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as { tagName?: unknown; isContentEditable?: unknown };
  if (el.isContentEditable === true) return true;
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export interface PlayerInputState {
  seq: number;
  moveX: number;
  moveY: number;
  aimAngle: number;
  actions: number;
}

interface KeyBindingMap {
  up: string[];
  down: string[];
  left: string[];
  right: string[];
  fire: string[];
  enterExit: string[];
  jumpHandbrake: string[];
  prevWeapon: string[];
  nextWeapon: string[];
  special: string[];
  cameraPan: string[];
  sprint: string[];
  radio: string[];
  isTank: boolean;
}

const PRESETS: Record<ControlPreset, KeyBindingMap> = {
  type1: {
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    fire: ['ControlLeft', 'ControlRight', 'KeyJ'],
    enterExit: ['Enter', 'KeyF'],
    jumpHandbrake: ['Space'],
    prevWeapon: ['KeyZ'],
    nextWeapon: ['KeyX'],
    special: ['Tab', 'KeyE'],
    cameraPan: ['AltLeft', 'AltRight'],
    sprint: ['ShiftLeft', 'ShiftRight'],
    radio: ['KeyR'],
    isTank: true,
  },
  type2: {
    up: ['KeyU'],
    down: ['KeyI'],
    left: ['KeyZ'],
    right: ['KeyX'],
    fire: ['Space'],
    enterExit: ['KeyW'],
    jumpHandbrake: ['KeyP'],
    prevWeapon: ['ShiftLeft'],
    nextWeapon: ['Tab'],
    special: ['KeyS'],
    cameraPan: ['KeyA'],
    sprint: [],
    radio: ['KeyR'],
    isTank: true,
  },
  wasd_direct: {
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    fire: ['Space', 'ControlLeft', 'KeyJ'],
    enterExit: ['KeyF', 'Enter'],
    jumpHandbrake: ['KeyC'],
    prevWeapon: ['KeyZ'],
    nextWeapon: ['KeyQ', 'KeyX'],
    special: ['KeyH', 'KeyE', 'Tab'],
    cameraPan: ['AltLeft'],
    sprint: ['ShiftLeft', 'ShiftRight'],
    radio: ['KeyR'],
    isTank: false,
  },
};

const TOUCH_DEADZONE = 0.15;

/**
 * PC（Type1 / Type2 / WASD / Gamepad）とスマホ（マルチタッチ）を
 * 統一 PlayerInputState へ正規化する入力マネージャ
 */
export class InputManager {
  private preset: ControlPreset = 'type1';
  private pressedKeys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchPedalY = 0;
  private touchActions = 0;
  private oneShotActions = 0;
  private aimAngle = 0;
  private hasExplicitAim = false;
  private seq = 0;

  /**
   * 処理名: 操作プリセット設定
   * 処理概要: キーボード操作プリセットを切り替える（不正な値は type1 にフォールバック）。
   * 実装理由: ユーザーが設定画面で選択した操作方式を即座に反映するため。
   * @param preset 適用する操作プリセット名
   */
  setPreset(preset: ControlPreset): void {
    this.preset = preset in PRESETS ? preset : 'type1';
  }

  /**
   * 処理名: 操作プリセット取得
   * 処理概要: 現在設定されているキーボード操作プリセットを返す。
   * 実装理由: UI表示や外部モジュールが現在の操作方式を参照できるようにするため。
   * @returns 現在の操作プリセット名
   */
  getPreset(): ControlPreset {
    return this.preset;
  }

  /**
   * 処理名: キー押下処理
   * 処理概要: 押下されたキーコードをアクティブキー集合に追加する。
   * 実装理由: 毎フレームのサンプリング時に同時押し状態を正確に判定するため。
   * @param code KeyboardEvent.code の値
   */
  handleKeyDown(code: string): void {
    this.pressedKeys.add(code);
  }

  /**
   * 処理名: キー解放処理
   * 処理概要: 離されたキーコードをアクティブキー集合から削除する。
   * 実装理由: キー解放後の移動や攻撃入力の残留を防ぐため。
   * @param code KeyboardEvent.code の値
   */
  handleKeyUp(code: string): void {
    this.pressedKeys.delete(code);
  }

  /**
   * 処理名: マウス照準角設定
   * 処理概要: 明示的な照準角度（ラジアン）を設定し明示照準フラグを有効化する。
   * 実装理由: マウスやポインタによる照準方向を移動方向より優先して反映するため。
   * @param angleRad ワールド空間の照準角度（ラジアン）
   */
  setMouseAim(angleRad: number): void {
    this.aimAngle = angleRad;
    this.hasExplicitAim = true;
  }

  /**
   * 処理名: タッチスティック入力設定
   * 処理概要: 仮想スティックのXY傾きにデッドゾーンとクランプを適用して移動入力へ反映する。
   * 実装理由: 指の微小なブレを無視しつつ滑らかなアナログ移動を実現するため。
   * @param x 横方向入力値（-1.0〜1.0）
   * @param y 縦方向入力値（-1.0〜1.0）
   */
  setTouchStick(x: number, y: number): void {
    const mag = Math.hypot(x, y);
    if (mag < TOUCH_DEADZONE) {
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      return;
    }
    const clamped = Math.min(1, mag);
    const scale = (clamped - TOUCH_DEADZONE) / (1 - TOUCH_DEADZONE);
    this.touchMoveX = (x / mag) * scale;
    this.touchMoveY = (y / mag) * scale;
  }

  /**
   * 処理名: タッチペダル入力設定
   * 処理概要: 2ペダルモード時のアクセル/ブレーキ入力値を -1〜1 にクランプして保持する。
   * 実装理由: 車両運転時の直感的なペダル操作を移動Y軸へ統合するため。
   * @param pedalY ペダル入力値（-1=前進/アクセル、1=後退/ブレーキ）
   */
  setTouchPedal(pedalY: number): void {
    this.touchPedalY = Math.max(-1, Math.min(1, pedalY));
  }

  /**
   * 処理名: タッチ継続アクション設定
   * 処理概要: 攻撃やブレーキなど押し続けアクションのビットフラグをON/OFFする。
   * 実装理由: 仮想ボタンの押下中のみアクションを維持するため。
   * @param action 対象の入力アクションビット
   * @param active 有効化するか否か
   */
  setTouchAction(action: InputAction, active: boolean): void {
    if (active) {
      this.touchActions |= action;
    } else {
      this.touchActions &= ~action;
    }
  }

  /**
   * 処理名: ワンショットアクション発火
   * 処理概要: 次のサンプリングで1回だけ消費される単発アクションフラグをセットする。
   * 実装理由: 乗降や武器切替などのタップ操作を確実に1ティック分だけ伝達するため。
   * @param action 発火する入力アクションビット
   */
  triggerOneShotAction(action: InputAction): void {
    this.oneShotActions |= action;
  }

  /**
   * 処理名: 全入力状態クリア
   * 処理概要: 押下中キー・タッチスティック・ペダル・アクションフラグをすべて初期化する。
   * 実装理由: フォーカス喪失やポーズ時に押しっぱなし状態が残留するのを防ぐため。
   */
  clearAll(): void {
    this.pressedKeys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchPedalY = 0;
    this.touchActions = 0;
    this.oneShotActions = 0;
  }

  /**
   * 処理名: キー群押下判定
   * 処理概要: 指定されたキーコード配列のいずれかが現在押下されているか判定する。
   * 実装理由: 複数キー割り当てに対応した入力判定を簡潔に記述するため。
   * @param codes 判定対象のキーコード配列
   * @returns いずれかのキーが押下中なら true
   */
  private anyPressed(codes: string[]): boolean {
    return codes.some((c) => this.pressedKeys.has(c));
  }

  /**
   * 処理名: 入力状態サンプリング
   * 処理概要: キーボード・タッチ・ゲームパッドの入力を統合し、1ティック分の入力状態スナップショットを生成する。
   * 実装理由: 複数デバイスからの入力を統一フォーマットへ正規化してシミュレーションや通信へ渡すため。
   * @returns 正規化されたプレイヤー入力状態
   */
  sampleState(): PlayerInputState {
    const map = PRESETS[this.preset];
    const [kx, ky] = this.sampleKeyboardMove(map);
    const { gx, gy, gActions } = this.pollGamepad();

    const usingTouch = Math.abs(this.touchMoveX) > 0 || Math.abs(this.touchMoveY) > 0;
    const moveX = Math.max(-1, Math.min(1, kx + this.touchMoveX + gx));
    const moveY = Math.max(-1, Math.min(1, ky + this.touchMoveY + this.touchPedalY + gy));

    if ((!map.isTank || usingTouch) && !this.hasExplicitAim && (Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05)) {
      this.aimAngle = Math.atan2(moveY, moveX);
    }

    let actions = this.touchActions | this.oneShotActions | gActions | this.collectKeyActions(map);
    if (map.isTank && !usingTouch) {
      actions |= InputAction.TANK_MODE;
    }

    this.oneShotActions = 0;
    this.seq += 1;

    return {
      seq: this.seq,
      moveX,
      moveY,
      aimAngle: this.aimAngle,
      actions,
    };
  }

  /**
   * キーボード移動ベクトル算出
   * プリセットに応じた上下左右キーの押下状態から正規化済み移動ベクトルを返す。
   * sampleStateの認知的複雑度を下げ、キーボード移動計算を独立させるために実装。
   * @param map 使用中のキーマップ定義
   * @returns [moveX, moveY] のタプル
   */
  private sampleKeyboardMove(map: KeyBindingMap): [number, number] {
    let kx = 0;
    let ky = 0;
    if (this.anyPressed(map.left)) kx -= 1;
    if (this.anyPressed(map.right)) kx += 1;
    if (this.anyPressed(map.up)) ky -= 1;
    if (this.anyPressed(map.down)) ky += 1;

    if (!map.isTank && kx !== 0 && ky !== 0) {
      const inv = Math.SQRT1_2;
      kx *= inv;
      ky *= inv;
    }
    return [kx, ky];
  }

  /**
   * ゲームパッド入力のポーリング
   * 接続中の先頭ゲームパッドからアナログスティックと各ボタンのアクションを取得する。
   * sampleStateの分岐ネストを解消し、ブラウザ非対応環境での安全性を分離するために実装。
   * @returns スティック座標(gx, gy)とボタンアクションビット(gActions)
   */
  private pollGamepad(): { gx: number; gy: number; gActions: number } {
    let gx = 0;
    let gy = 0;
    let gActions = 0;
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return { gx, gy, gActions };
    }
    const pad = navigator.getGamepads()[0];
    if (!pad) return { gx, gy, gActions };

    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;
    if (Math.hypot(ax, ay) > TOUCH_DEADZONE) {
      gx = ax;
      gy = ay;
    }
    if (pad.buttons[0]?.pressed || pad.buttons[7]?.pressed) gActions |= InputAction.FIRE;
    if (pad.buttons[3]?.pressed) gActions |= InputAction.ENTER_EXIT;
    if (pad.buttons[2]?.pressed) gActions |= InputAction.SPECIAL;
    if (pad.buttons[1]?.pressed || pad.buttons[5]?.pressed) gActions |= InputAction.JUMP_HANDBRAKE;
    if (pad.buttons[4]?.pressed) gActions |= InputAction.NEXT_WEAPON;
    return { gx, gy, gActions };
  }

  /**
   * キーボードアクションビット収集
   * キーマップ定義および数字キー(1〜3)の押下状態からアクションビットマスクを構築する。
   * 多数のif文による複雑度増加を抑え、テーブル駆動で保守性を高めるために実装。
   * @param map 使用中のキーマップ定義
   * @returns キーボード由来のアクションビットマスク
   */
  private collectKeyActions(map: KeyBindingMap): number {
    const bindings: Array<[string[], InputAction]> = [
      [map.fire, InputAction.FIRE],
      [map.enterExit, InputAction.ENTER_EXIT],
      [map.jumpHandbrake, InputAction.JUMP_HANDBRAKE],
      [map.prevWeapon, InputAction.PREV_WEAPON],
      [map.nextWeapon, InputAction.NEXT_WEAPON],
      [map.special, InputAction.SPECIAL],
      [map.cameraPan, InputAction.CAMERA_PAN],
      [map.radio, InputAction.RADIO],
    ];
    let actions = 0;
    for (const [codes, flag] of bindings) {
      if (this.anyPressed(codes)) actions |= flag;
    }
    // デフォルトはダッシュ有効、Shift押下時のみ通常歩行（SPRINT解除）
    if (!this.anyPressed(map.sprint)) {
      actions |= InputAction.SPRINT;
    }
    if (this.pressedKeys.has('Digit1')) actions |= InputAction.WEAPON_1;
    if (this.pressedKeys.has('Digit2')) actions |= InputAction.WEAPON_2;
    if (this.pressedKeys.has('Digit3')) actions |= InputAction.WEAPON_3;
    return actions;
  }
}
