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
    up: ['ArrowUp'],
    down: ['ArrowDown'],
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    fire: ['ControlLeft', 'ControlRight'],
    enterExit: ['Enter'],
    jumpHandbrake: ['Space'],
    prevWeapon: ['KeyZ'],
    nextWeapon: ['KeyX'],
    special: ['Tab'],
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

  setPreset(preset: ControlPreset): void {
    this.preset = preset in PRESETS ? preset : 'type1';
  }

  getPreset(): ControlPreset {
    return this.preset;
  }

  handleKeyDown(code: string): void {
    this.pressedKeys.add(code);
  }

  handleKeyUp(code: string): void {
    this.pressedKeys.delete(code);
  }

  setMouseAim(angleRad: number): void {
    this.aimAngle = angleRad;
    this.hasExplicitAim = true;
  }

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

  setTouchPedal(pedalY: number): void {
    this.touchPedalY = Math.max(-1, Math.min(1, pedalY));
  }

  setTouchAction(action: InputAction, active: boolean): void {
    if (active) {
      this.touchActions |= action;
    } else {
      this.touchActions &= ~action;
    }
  }

  triggerOneShotAction(action: InputAction): void {
    this.oneShotActions |= action;
  }

  clearAll(): void {
    this.pressedKeys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchPedalY = 0;
    this.touchActions = 0;
    this.oneShotActions = 0;
  }

  private anyPressed(codes: string[]): boolean {
    return codes.some((c) => this.pressedKeys.has(c));
  }

  sampleState(): PlayerInputState {
    const map = PRESETS[this.preset];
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

    // ゲームパッド入力のポーリング（ブラウザ環境のみ）
    let gx = 0;
    let gy = 0;
    let gActions = 0;
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      const pad = pads[0];
      if (pad) {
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
      }
    }

    const usingTouch = Math.abs(this.touchMoveX) > 0 || Math.abs(this.touchMoveY) > 0;
    const moveX = Math.max(-1, Math.min(1, kx + this.touchMoveX + gx));
    const moveY = Math.max(-1, Math.min(1, ky + this.touchMoveY + this.touchPedalY + gy));

    if ((!map.isTank || usingTouch) && !this.hasExplicitAim && (Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05)) {
      this.aimAngle = Math.atan2(moveY, moveX);
    }

    let actions = this.touchActions | this.oneShotActions | gActions;
    if (map.isTank && !usingTouch) {
      actions |= InputAction.TANK_MODE;
    }
    if (this.anyPressed(map.fire)) actions |= InputAction.FIRE;
    if (this.anyPressed(map.enterExit)) actions |= InputAction.ENTER_EXIT;
    if (this.anyPressed(map.jumpHandbrake)) actions |= InputAction.JUMP_HANDBRAKE;
    if (this.anyPressed(map.prevWeapon)) actions |= InputAction.PREV_WEAPON;
    if (this.anyPressed(map.nextWeapon)) actions |= InputAction.NEXT_WEAPON;
    if (this.anyPressed(map.special)) actions |= InputAction.SPECIAL;
    if (this.anyPressed(map.cameraPan)) actions |= InputAction.CAMERA_PAN;
    if (this.anyPressed(map.sprint)) actions |= InputAction.SPRINT;
    if (this.anyPressed(map.radio)) actions |= InputAction.RADIO;
    if (this.pressedKeys.has('Digit1')) actions |= InputAction.WEAPON_1;
    if (this.pressedKeys.has('Digit2')) actions |= InputAction.WEAPON_2;
    if (this.pressedKeys.has('Digit3')) actions |= InputAction.WEAPON_3;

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
}
