import { mapPointerOffsetToStick } from '../ui/orientation';
import { InputAction, type InputManager } from './InputManager';

const LARGE_BTN_CLASS = 'touch-btn touch-btn-large';
const FIRE_STICK_DEADZONE = 10;
const FIRE_KNOB_MAX_RADIUS = 18;
const DOUBLE_TAP_WINDOW_MS = 300;
const DEFAULT_TOUCH_MODE = 'plan_a' as const;
const PLAN_E_MODE = 'plan_e' as const;
const ZERO_TRANSLATE = 'translate(0px, 0px)';

/** スマホ仮想コントローラの操作方式（A/Bテスト用） */
export type TouchControlMode = 'plan_a' | 'plan_b' | 'plan_d' | 'plan_e';

/**
 * 保存値などからのスマホ操作方式の正規化
 * @param value 操作方式 ID（不明な値を含む）
 * @returns 有効なスマホ操作方式（不正値は plan_a）
 */
export function normalizeTouchControlMode(value: unknown): TouchControlMode {
  if (value === DEFAULT_TOUCH_MODE || value === 'plan_b' || value === 'plan_d' || value === PLAN_E_MODE) {
    return value;
  }
  return DEFAULT_TOUCH_MODE;
}

/**
 * スマートフォン・タブレット向けマルチタッチ仮想コントローラ
 * 徒歩時と車両乗車時で右ボタンのコンテキストを切り替え、案A/案B/案Dの3方式に対応する
 */
export class TouchOverlay {
  readonly root: HTMLDivElement;
  private stickBase: HTMLDivElement;
  private stickKnob: HTMLDivElement;
  private fireBtn: HTMLButtonElement;
  private fireLabel: HTMLSpanElement;
  private fireKnob: HTMLDivElement;
  private enterBtn: HTMLButtonElement;
  private jumpBtn: HTMLButtonElement;
  private subJumpBtn: HTMLButtonElement;
  private reverseBtn: HTMLButtonElement;

  private stickPointerId: number | null = null;
  private stickCenterX = 0;
  private stickCenterY = 0;
  private firePointerId: number | null = null;
  private fireCenterX = 0;
  private fireCenterY = 0;
  private fireAimAngle: number | null = null;
  private lastLeftTapAt = 0;
  private readonly maxRadius = 52;
  private inVehicle = false;
  private reverseActive = false;
  private rotated90 = false;
  private controlMode: TouchControlMode = DEFAULT_TOUCH_MODE;

  /**
   * 処理名: コンストラクタ
   * 処理概要: 仮想スティック・各種アクションボタン・後進トグルボタンを生成しイベントを紐付ける。
   * 実装理由: モバイル端末でのタッチ操作UIを一括構築して InputManager へ接続するため。
   * @param input 入力状態を反映する InputManager インスタンス
   */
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

    // 案D向け: 左スティック上部の補助跳躍ボタン（徒歩時のみ表示）
    this.subJumpBtn = this.makeHoldBtn('🦘', 'touch-btn touch-btn-jump-sub', InputAction.JUMP_HANDBRAKE, 'jump-sub');

    // 右ボタンエリア（2列×2行: 上段 乗降 / 後進トグル、下段 攻撃・特殊 / 跳躍・ブレーキ）
    const rightZone = document.createElement('div');
    rightZone.className = 'touch-right-zone';

    this.fireBtn = document.createElement('button');
    this.fireBtn.type = 'button';
    this.fireBtn.className = `${LARGE_BTN_CLASS} touch-btn-fire`;
    this.fireBtn.dataset.action = 'fire';
    this.fireLabel = document.createElement('span');
    this.fireLabel.className = 'touch-btn-label';
    this.fireKnob = document.createElement('div');
    this.fireKnob.className = 'touch-fire-knob';
    this.fireBtn.append(this.fireLabel, this.fireKnob);
    this.preventDoubleTapZoom(this.fireBtn);
    this.bindFireEvents();

    this.enterBtn = this.makeTapBtn('🚗 乗車', 'touch-btn touch-btn-enter', InputAction.ENTER_EXIT, 'enter');
    this.jumpBtn = this.makeHoldBtn('🦘 跳躍', `${LARGE_BTN_CLASS} touch-btn-jump`, InputAction.JUMP_HANDBRAKE, 'jump');
    this.reverseBtn = this.createBaseButton('↩️ 後進', `${LARGE_BTN_CLASS} touch-btn-reverse`, () => {
      this.onReversePointerDown();
    });
    this.reverseBtn.dataset.action = 'reverse';
    this.bindReverseReleaseEvents();

    rightZone.append(this.enterBtn, this.reverseBtn, this.fireBtn, this.jumpBtn);
    this.root.append(leftZone, this.subJumpBtn, rightZone);
    this.preventDoubleTapZoom(this.root);

    this.bindStickEvents(leftZone);
    this.refreshLayout();
  }

  /**
   * 処理名: ダブルタップズーム抑止
   * 処理概要: 指定要素の touchend / dblclick / gesturestart イベントのデフォルト動作を無効化する。
   * 実装理由: 連打操作時にブラウザの拡大やテキスト選択が誤発動するのを防ぐため。
   * @param el イベントを抑止する対象のHTML要素
   */
  private preventDoubleTapZoom(el: HTMLElement): void {
    el.addEventListener('touchend', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('dblclick', (e) => e.preventDefault());
    el.addEventListener('gesturestart', (e) => e.preventDefault());
  }

  /**
   * 処理名: ベースボタン生成
   * 処理概要: 共通のクラス・ラベル・ズーム抑止・押下コールバックを持つボタン要素を作成する。
   * 実装理由: 各種タッチボタンの生成ロジックを共通化し重複を排除するため。
   * @param label ボタン表示ラベル
   * @param cls CSSクラス名
   * @param onPointerDown pointerdown時に実行するコールバック
   * @returns 生成されたボタン要素
   */
  private createBaseButton(label: string, cls: string, onPointerDown: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
    btn.textContent = label;
    this.preventDoubleTapZoom(btn);
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onPointerDown();
    });
    return btn;
  }

  /**
   * 処理名: ホールドボタン生成
   * 処理概要: 押下中のみアクションを有効化し、解放時に無効化するボタンを生成する。
   * 実装理由: 射撃やブレーキなど継続入力が必要な操作に対応するため。
   * @param label ボタン表示ラベル
   * @param cls CSSクラス名
   * @param action 紐付ける入力アクション
   * @param actionKey data-action 属性値
   * @returns 生成されたボタン要素
   */
  private makeHoldBtn(label: string, cls: string, action: InputAction, actionKey: string): HTMLButtonElement {
    const btn = this.createBaseButton(label, cls, () => this.input.setTouchAction(action, true));
    btn.dataset.action = actionKey;
    /**
     * 処理名: ホールド解除ハンドラ
     * 処理概要: ポインタ解放時に対象アクションを無効化する。
     * 実装理由: 指を離した瞬間にアクション入力を停止するため。
     * @returns アクション無効化処理の結果
     */
    const up = () => this.input.setTouchAction(action, false);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    return btn;
  }

  /**
   * 処理名: タップボタン生成
   * 処理概要: 押下時にワンショットアクションを発火するボタンを生成する。
   * 実装理由: 乗降など1回押すごとにトリガーしたい操作に対応するため。
   * @param label ボタン表示ラベル
   * @param cls CSSクラス名
   * @param action 紐付ける入力アクション
   * @param actionKey data-action 属性値
   * @returns 生成されたボタン要素
   */
  private makeTapBtn(label: string, cls: string, action: InputAction, actionKey: string): HTMLButtonElement {
    const btn = this.createBaseButton(label, cls, () => this.input.triggerOneShotAction(action));
    btn.dataset.action = actionKey;
    return btn;
  }

  /**
   * 処理名: 後進ボタン押下処理
   * 処理概要: 案Eでは押下中のみ後進ON（ホールド式）、それ以外の方式ではトグル切替を行う。
   * 実装理由: 案Eの乗車時バック操作を直感的なホールド式にするため。
   */
  private onReversePointerDown(): void {
    this.reverseActive = this.controlMode === PLAN_E_MODE ? true : !this.reverseActive;
    this.input.setTouchReverse(this.reverseActive);
    this.refreshLayout();
  }

  /**
   * 処理名: 後進ボタン解放イベント登録
   * 処理概要: 案E時に指を離したタイミングで後進状態を即座に解除する。
   * 実装理由: ホールド式後進ボタンから指が離れた際にバック走行が残留しないようにするため。
   */
  private bindReverseReleaseEvents(): void {
    /**
     * 処理名: ホールド後進解除ハンドラ
     * 処理概要: 案E選択中かつ後進有効時に後進状態を無効化する。
     */
    const releaseReverse = () => {
      if (this.controlMode !== PLAN_E_MODE || !this.reverseActive) return;
      this.reverseActive = false;
      this.input.setTouchReverse(false);
      this.refreshLayout();
    };
    this.reverseBtn.addEventListener('pointerup', releaseReverse);
    this.reverseBtn.addEventListener('pointercancel', releaseReverse);
    this.reverseBtn.addEventListener('pointerleave', releaseReverse);
  }

  /**
   * 処理名: 攻撃ボタン（右スティック兼用）イベント登録
   * 処理概要: 攻撃ボタンの押下・ドラッグ照準（案B/案D/案E）・解放イベントを登録する。
   * 実装理由: 各操作方式に応じた攻撃・照準挙動を切り替えるため。
   */
  private bindFireEvents(): void {
    this.fireBtn.addEventListener('pointerdown', (e) => this.handleFirePointerDown(e));
    this.fireBtn.addEventListener('pointermove', (e) => this.handleFirePointerMove(e));
    this.fireBtn.addEventListener('pointerup', (e) => this.handleFireRelease(e, true));
    this.fireBtn.addEventListener('pointercancel', (e) => this.handleFireRelease(e, false));
  }

  /**
   * 処理名: 攻撃ボタン押下処理
   * 処理概要: 案E徒歩時はスワイプ待機のみ行い、それ以外は即座に攻撃アクションを有効化する。
   * 実装理由: 案Eではタッチのみの発射を抑止し、スワイプ照準→離し撃ちを実現するため。
   * @param e ポインタイベント
   */
  private handleFirePointerDown(e: PointerEvent): void {
    e.preventDefault();
    const isPlanEOnFoot = this.controlMode === PLAN_E_MODE && !this.inVehicle;
    if (!isPlanEOnFoot) {
      this.input.setTouchAction(InputAction.FIRE, true);
    }
    if (!this.isRightAimStickActive() || this.firePointerId !== null) return;
    this.firePointerId = e.pointerId;
    this.fireAimAngle = null;
    this.fireBtn.setPointerCapture?.(e.pointerId);
    const rect = this.fireBtn.getBoundingClientRect();
    this.fireCenterX = rect.left + rect.width / 2;
    this.fireCenterY = rect.top + rect.height / 2;
    this.updateFireStick(e.clientX, e.clientY);
  }

  /**
   * 処理名: 攻撃ボタンスワイプ処理
   * 処理概要: 右攻撃スティックが有効な方式でドラッグ中の照準角を更新する。
   * @param e ポインタイベント
   */
  private handleFirePointerMove(e: PointerEvent): void {
    if (!this.isRightAimStickActive() || e.pointerId !== this.firePointerId) return;
    this.updateFireStick(e.clientX, e.clientY);
  }

  /**
   * 処理名: 攻撃ボタン解放処理
   * 処理概要: 案E徒歩時で方向指定済みならワンショット攻撃を発火し、照準状態をリセットする。
   * @param e ポインタイベント
   * @param shouldFireOnRelease 正常な解放（pointerup）なら true
   */
  private handleFireRelease(e: PointerEvent, shouldFireOnRelease: boolean): void {
    this.input.setTouchAction(InputAction.FIRE, false);
    if (e.pointerId !== this.firePointerId) return;
    if (shouldFireOnRelease && this.controlMode === PLAN_E_MODE && !this.inVehicle && this.fireAimAngle !== null) {
      this.input.triggerOneShotAimFire(this.fireAimAngle);
    }
    this.resetFireStick();
  }

  /**
   * 処理名: 右攻撃スティック有効判定
   * 処理概要: 現在の操作方式・乗降状態で右攻撃ボタンを方向スティックとして扱うか判定する。
   * @returns 右攻撃スティックが有効なら true
   */
  private isRightAimStickActive(): boolean {
    if (this.controlMode === DEFAULT_TOUCH_MODE) return false;
    return !(this.controlMode === PLAN_E_MODE && this.inVehicle);
  }

  /**
   * 処理名: 右攻撃スティック更新
   * 処理概要: ポインタ座標からドラッグ方向を算出し、デッドゾーン超過時にタッチ照準角を更新する。
   * 実装理由: 移動方向と独立した360度照準（逃げ撃ち等）を可能にするため。
   * @param clientX ポインタのクライアントX座標
   * @param clientY ポインタのクライアントY座標
   */
  private updateFireStick(clientX: number, clientY: number): void {
    const rawDx = clientX - this.fireCenterX;
    const rawDy = clientY - this.fireCenterY;
    const { x: dx, y: dy } = mapPointerOffsetToStick(rawDx, rawDy, this.rotated90);
    const dist = Math.hypot(dx, dy);
    if (dist < FIRE_STICK_DEADZONE) {
      this.fireAimAngle = null;
      this.fireKnob.style.transform = ZERO_TRANSLATE;
      return;
    }
    const clamped = Math.min(FIRE_KNOB_MAX_RADIUS, dist);
    const angle = Math.atan2(dy, dx);
    this.fireAimAngle = angle;
    this.fireKnob.style.transform = `translate(${Math.cos(angle) * clamped}px, ${Math.sin(angle) * clamped}px)`;
    this.input.setTouchAim(angle);
  }

  /**
   * 処理名: 右攻撃スティック初期化
   * 処理概要: 右攻撃スティックのポインタ捕捉・ノブ位置・タッチ照準フラグを初期化する。
   * 実装理由: ボタン解放時やリセット時に照準状態が残留しないようにするため。
   */
  private resetFireStick(): void {
    this.firePointerId = null;
    this.fireAimAngle = null;
    this.fireKnob.style.transform = ZERO_TRANSLATE;
    this.input.clearTouchAim();
  }

  /**
   * 処理名: スティックイベント登録
   * 処理概要: 左スティックエリアのポインタ捕捉・移動追従・解放リセットイベントを登録する。
   * 実装理由: マルチタッチ環境でも他ボタン操作と干渉せずスティックを追従させるため。
   * @param zone スティック操作を受け付ける左ゾーン要素
   */
  private bindStickEvents(zone: HTMLElement): void {
    zone.addEventListener('pointerdown', (e) => {
      if (this.stickPointerId !== null) return;
      e.preventDefault();
      this.handleLeftDoubleTapJump();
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

    /**
     * 処理名: スティック解放リセット
     * 処理概要: 捕捉中のポインタが離れた際にノブ位置と入力値を原点へ戻す。
     * 実装理由: 指を離した後に移動入力が残らないようにするため。
     * @param e ポインタイベント
     */
    const reset = (e: PointerEvent) => {
      if (e.pointerId !== this.stickPointerId) return;
      this.stickPointerId = null;
      this.stickKnob.style.transform = ZERO_TRANSLATE;
      this.input.setTouchStick(0, 0);
    };
    zone.addEventListener('pointerup', reset);
    zone.addEventListener('pointercancel', reset);
  }

  /**
   * 処理名: 案D 左ダブルタップ跳躍判定
   * 処理概要: 案Dかつ徒歩時に左スティック領域を短時間内に2回タップした場合、跳躍を発火する。
   * 実装理由: 右親指で照準・攻撃したまま左親指操作だけで跳躍を行えるようにするため。
   */
  private handleLeftDoubleTapJump(): void {
    const now = performance.now();
    if (this.controlMode === 'plan_d' && !this.inVehicle && now - this.lastLeftTapAt <= DOUBLE_TAP_WINDOW_MS) {
      this.input.triggerOneShotAction(InputAction.JUMP_HANDBRAKE);
      this.lastLeftTapAt = 0;
      return;
    }
    this.lastLeftTapAt = now;
  }

  /**
   * 処理名: スティック位置更新
   * 処理概要: ポインタ座標から中心基準のオフセットを算出し、ノブ表示と正規化入力値を更新する。
   * 実装理由: 視覚的なノブの追従とゲーム入力の正規化を同期させるため。
   * @param clientX ポインタのクライアントX座標
   * @param clientY ポインタのクライアントY座標
   */
  private updateStick(clientX: number, clientY: number): void {
    const rawDx = clientX - this.stickCenterX;
    const rawDy = clientY - this.stickCenterY;
    const { x: dx, y: dy } = mapPointerOffsetToStick(rawDx, rawDy, this.rotated90);
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(this.maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    this.stickKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    this.input.setTouchStick(kx / this.maxRadius, ky / this.maxRadius);
  }

  /**
   * 処理名: スマホ操作方式設定
   * 処理概要: 案A / 案B / 案D を切り替え、進行中の右スティック照準をクリアしてUIを更新する。
   * 実装理由: 設定画面からA/Bテスト用の操作方式を即座に切り替えられるようにするため。
   * @param mode 適用するスマホ操作方式
   */
  setControlMode(mode: TouchControlMode): void {
    this.controlMode = normalizeTouchControlMode(mode);
    this.resetFireStick();
    this.refreshLayout();
  }

  /**
   * 処理名: スマホ操作方式取得
   * 処理概要: 現在選択されているスマホ操作方式を返す。
   * 実装理由: GameApp 側でキャンバス直接タッチ攻撃の可否を判定するため。
   * @returns 現在のスマホ操作方式
   */
  getControlMode(): TouchControlMode {
    return this.controlMode;
  }

  /**
   * 処理名: キャンバス直接タッチ照準可否判定
   * 処理概要: 現在のスマホ操作方式がキャンバス直接タッチ照準（案A）を許可するかを返す。
   * 実装理由: ツインスティック方式（案B/案D）選択時にキャンバス誤タップでの射撃を防ぐため。
   * @returns キャンバス直接タッチ照準を許可する場合は true
   */
  allowsCanvasDirectAim(): boolean {
    return this.controlMode === DEFAULT_TOUCH_MODE;
  }

  /**
   * 処理名: 90度回転モード設定
   * 処理概要: スマホ縦画面の90度回転表示中かどうかのフラグを更新する。
   * 実装理由: 回転表示中にスティックのドラッグ変位をローカル座標系へ正しく変換するため。
   * @param rotated 90度回転表示中なら true
   */
  setRotated(rotated: boolean): void {
    this.rotated90 = rotated;
  }

  /**
   * 処理名: 乗車状態設定
   * 処理概要: プレイヤーが車両に乗車中か否かを更新し、変化があればUIレイアウトを切り替える。
   * 実装理由: 徒歩時と乗車時でボタンのラベルやペダル表示を動的に切り替えるため。
   * @param inVehicle 車両に乗車中なら true
   */
  setInVehicle(inVehicle: boolean): void {
    if (this.inVehicle === inVehicle) return;
    this.inVehicle = inVehicle;
    this.refreshLayout();
  }

  /**
   * 処理名: タッチオーバーレイ初期化
   * 処理概要: スティック位置・全入力状態・乗車状態を初期値へリセットする。
   * 実装理由: 試合終了やポーズ時にタッチ入力が残存するのを防ぐため。
   */
  reset(): void {
    this.stickPointerId = null;
    this.stickKnob.style.transform = ZERO_TRANSLATE;
    this.lastLeftTapAt = 0;
    this.resetFireStick();
    this.reverseActive = false;
    this.input.clearAll();
    if (this.inVehicle) {
      this.inVehicle = false;
    }
    this.refreshLayout();
  }

  /**
   * 処理名: レイアウト再描画
   * 処理概要: 乗車状態・後進トグル状態・スマホ操作方式に応じてボタン表示と補助UIを更新する。
   * 実装理由: コンテキストや選択方式に応じた最適な操作ボタンをユーザーへ提示するため。
   */
  private refreshLayout(): void {
    const inVehicle = this.inVehicle;
    const isPlanE = this.controlMode === PLAN_E_MODE;
    if (isPlanE && !inVehicle && this.reverseActive) {
      this.reverseActive = false;
      this.input.setTouchReverse(false);
    }
    this.root.classList.toggle('is-plan-e', isPlanE);
    this.root.classList.toggle('is-in-vehicle', inVehicle);
    this.enterBtn.textContent = inVehicle ? '🚶 降車' : '🚗 乗車';
    const vehicleFireLabel = isPlanE ? '🚨 特殊' : '🚨 特殊/撃';
    this.fireLabel.textContent = inVehicle ? vehicleFireLabel : '🔫 攻撃';
    this.fireBtn.classList.toggle('is-aim-stick', this.isRightAimStickActive());
    this.jumpBtn.textContent = inVehicle ? '🛑 ブレーキ' : '🦘 跳躍';
    this.reverseBtn.hidden = isPlanE && !inVehicle;
    this.subJumpBtn.hidden = !(this.controlMode === 'plan_d' && !inVehicle);
    this.reverseBtn.textContent = this.reverseActive ? '⬆️ 前進' : '↩️ 後進';
    this.reverseBtn.classList.toggle('is-active', this.reverseActive);
  }
}
