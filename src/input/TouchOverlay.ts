import { InputAction, InputManager } from './InputManager';
import { MobileControlMode } from '../app/StorageService';

/**
 * スマートフォン・タブレット向けマルチタッチ仮想コントローラ
 * 徒歩時と車両乗車時で右ボタンの表示を動的に切り替える（1スティック / 2ペダル対応）
 */
export class TouchOverlay {
  readonly root: HTMLDivElement;
  private stickBase: HTMLDivElement;
  private stickKnob: HTMLDivElement;
  private fireBtn: HTMLButtonElement;
  private enterBtn: HTMLButtonElement;
  private weaponBtn: HTMLButtonElement;
  private jumpBtn: HTMLButtonElement;
  private accelBtn: HTMLButtonElement;
  private brakeBtn: HTMLButtonElement;

  private stickPointerId: number | null = null;
  private stickCenterX = 0;
  private stickCenterY = 0;
  private readonly maxRadius = 52;
  private inVehicle = false;
  private controlMode: MobileControlMode = 'single_stick';

  constructor(private input: InputManager) {
    this.root = document.createElement('div');
    this.root.className = 'touch-overlay';

    // 左スティックエリア
    const leftZone = document.createElement('div');
    leftZone.className = 'touch-left-zone';
    this.stickBase = document.createElement('div');
    this.stickBase.className = 'touch-stick-base';
    this.stickKnob = document.createElement('div');
    this.stickKnob.className = 'touch-stick-knob';
    this.stickBase.appendChild(this.stickKnob);
    leftZone.appendChild(this.stickBase);

    // 右ボタンエリア
    const rightZone = document.createElement('div');
    rightZone.className = 'touch-right-zone';

    this.fireBtn = this.makeHoldBtn('🔫 攻撃', 'touch-btn touch-btn-fire', InputAction.FIRE);
    this.enterBtn = this.makeTapBtn('🚗 乗降', 'touch-btn touch-btn-enter', InputAction.ENTER_EXIT);
    this.weaponBtn = document.createElement('button');
    this.weaponBtn.type = 'button';
    this.weaponBtn.className = 'touch-btn touch-btn-small';
    this.weaponBtn.textContent = '🔄 武器';
    this.preventDoubleTapZoom(this.weaponBtn);
    this.weaponBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.input.triggerOneShotAction(this.inVehicle ? InputAction.RADIO : InputAction.NEXT_WEAPON);
    });
    this.jumpBtn = this.makeHoldBtn('🦘 跳躍', 'touch-btn touch-btn-small', InputAction.JUMP_HANDBRAKE);

    this.accelBtn = this.makePedalBtn('🔼 アクセル', -1, 'accel');
    this.brakeBtn = this.makePedalBtn('🔽 ブレーキ', 1, 'brake');
    this.accelBtn.style.display = 'none';
    this.brakeBtn.style.display = 'none';

    rightZone.append(this.enterBtn, this.weaponBtn, this.jumpBtn, this.fireBtn, this.brakeBtn, this.accelBtn);
    this.root.append(leftZone, rightZone);
    this.preventDoubleTapZoom(this.root);

    this.bindStickEvents(leftZone);
  }

  private preventDoubleTapZoom(el: HTMLElement): void {
    el.addEventListener('touchend', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('dblclick', (e) => e.preventDefault());
    el.addEventListener('gesturestart', (e) => e.preventDefault());
  }

  private makePedalBtn(label: string, pedalY: number, kind: 'accel' | 'brake'): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'touch-btn touch-btn-small';
    btn.dataset.pedal = kind;
    btn.textContent = label;
    this.preventDoubleTapZoom(btn);
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.input.setTouchPedal(pedalY);
    });
    const up = () => this.input.setTouchPedal(0);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    return btn;
  }

  setControlMode(mode: MobileControlMode): void {
    if (this.controlMode === mode) return;
    this.controlMode = mode;
    this.refreshLayout();
  }

  private makeHoldBtn(label: string, cls: string, action: InputAction): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
    btn.textContent = label;
    this.preventDoubleTapZoom(btn);
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.input.setTouchAction(action, true);
    });
    const up = () => this.input.setTouchAction(action, false);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    return btn;
  }

  private makeTapBtn(label: string, cls: string, action: InputAction): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
    btn.textContent = label;
    this.preventDoubleTapZoom(btn);
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.input.triggerOneShotAction(action);
    });
    return btn;
  }

  private bindStickEvents(zone: HTMLElement): void {
    zone.addEventListener('pointerdown', (e) => {
      if (this.stickPointerId !== null) return;
      e.preventDefault();
      this.stickPointerId = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      const rect = this.stickBase.getBoundingClientRect();
      this.stickCenterX = rect.left + rect.width / 2;
      this.stickCenterY = rect.top + rect.height / 2;
      this.updateStick(e.clientX, e.clientY);
    });

    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.stickPointerId) return;
      this.updateStick(e.clientX, e.clientY);
    });

    const reset = (e: PointerEvent) => {
      if (e.pointerId !== this.stickPointerId) return;
      this.stickPointerId = null;
      this.stickKnob.style.transform = 'translate(0px, 0px)';
      this.input.setTouchStick(0, 0);
    };
    zone.addEventListener('pointerup', reset);
    zone.addEventListener('pointercancel', reset);
  }

  private updateStick(clientX: number, clientY: number): void {
    const dx = clientX - this.stickCenterX;
    const dy = clientY - this.stickCenterY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(this.maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    this.stickKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    this.input.setTouchStick(kx / this.maxRadius, ky / this.maxRadius);
  }

  setInVehicle(inVehicle: boolean): void {
    if (this.inVehicle === inVehicle) return;
    this.inVehicle = inVehicle;
    this.refreshLayout();
  }

  reset(): void {
    this.stickPointerId = null;
    this.stickKnob.style.transform = 'translate(0px, 0px)';
    this.input.clearAll();
    if (this.inVehicle) {
      this.inVehicle = false;
      this.refreshLayout();
    }
  }

  private refreshLayout(): void {
    const inVehicle = this.inVehicle;
    const twoPedal = inVehicle && this.controlMode === 'two_pedal';
    this.enterBtn.textContent = inVehicle ? '🚶 降車' : '🚗 乗車';
    this.fireBtn.textContent = inVehicle ? '🚨 特殊/撃' : '🔫 攻撃';
    this.weaponBtn.textContent = inVehicle ? '📻 ラジオ' : '🔄 武器';
    this.weaponBtn.style.display = 'flex';
    this.jumpBtn.textContent = inVehicle ? '🛑 ブレーキ' : '🦘 跳躍';
    this.accelBtn.style.display = twoPedal ? 'flex' : 'none';
    this.brakeBtn.style.display = twoPedal ? 'flex' : 'none';
  }
}
