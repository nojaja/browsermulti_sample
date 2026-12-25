import { mapPointerOffsetToStick } from '../ui/orientation';
import { type ControlPreset, InputAction, type InputManager } from './InputManager';
import {
  insetsForRotatedView,
  PLAN_F_LAYOUT,
  type PlanFPartId,
  resolveVpadFrame,
  resolveVpadPart,
  resolveVpadTouchArea,
  type VpadRect,
} from './vpadLayout';
import { applyVpadRect, clearVpadRect, readSafeAreaInsets, VPAD_UNIT_VAR } from './vpadPlacement';

const LARGE_BTN_CLASS = 'touch-btn touch-btn-large';
const FIRE_STICK_DEADZONE = 10;
const FIRE_OUTER_RADIUS_DEFAULT = 38;
const FIRE_TRIGGER_RATIO_PLAN_E = 0.65;
const FIRE_PREVIEW_DEADZONE_PLAN_E = 4;
const FIRE_KNOB_MAX_RADIUS = 18;
const BRAKE_REVERSE_THRESHOLD = 20;
const BRAKE_KNOB_UP_MAX = 28;
const BRAKE_KNOB_DOWN_MAX = 4;
const BRAKE_KNOB_SIDE_MAX = 14;
const DOUBLE_TAP_WINDOW_MS = 300;
const PLAN_A_MODE = 'plan_a' as const;
const PLAN_E_MODE = 'plan_e' as const;
const PLAN_F_MODE = 'plan_f' as const;
/** スマホ操作方式の初期設定（未保存・不正値のとき） */
export const DEFAULT_TOUCH_MODE = PLAN_F_MODE;
/** 案F 照準射撃スティックのデッドゾーン（外周半径比） */
const PLAN_F_AIM_DEADZONE = 0.14;
/** 案F 照準射撃スティックの外周射撃閾値（外周半径比、outerFireThreshold） */
const PLAN_F_OUTER_FIRE_THRESHOLD = 0.62;
/** 案F の徒歩⇔乗車切替時に解除する押下中タッチアクション */
const PLAN_F_CANCEL_ACTIONS: readonly InputAction[] = [
  InputAction.FIRE,
  InputAction.JUMP_HANDBRAKE,
  InputAction.SPECIAL,
];
/** 乗降ボタンの接近強調クラス（設計書の contextMode） */
const ENTER_CONTEXT_CLASS = 'is-context';
/** 後進中の跳躍/ブレーキボタン強調クラス */
const REVERSING_CLASS = 'is-reversing';
/** ゲームパッド操作中に仮想コントローラを隠すクラス */
const GAMEPAD_HIDDEN_CLASS = 'is-gamepad-hidden';
const ZERO_TRANSLATE = 'translate(0px, 0px)';
/** 案E乗車時のブレーキスティック基準位置（ボタン下端からの距離 px） */
const BRAKE_CENTER_BOTTOM_OFFSET = 18;

/** スマホ仮想コントローラの操作方式（A/Bテスト用） */
export type TouchControlMode = 'plan_a' | 'plan_b' | 'plan_d' | 'plan_e' | 'plan_f';

/** 有効なスマホ操作方式の一覧 */
const TOUCH_CONTROL_MODES: readonly TouchControlMode[] = [PLAN_A_MODE, 'plan_b', 'plan_d', PLAN_E_MODE, PLAN_F_MODE];

/**
 * 乗降ボタンの表示ラベル
 * @param inVehicle 車両に乗車中なら true
 * @returns 乗車中は降車、徒歩時は乗車のラベル
 */
function enterLabelFor(inVehicle: boolean): string {
  return inVehicle ? '🚶 降車' : '🚗 乗車';
}

/**
 * 後進トグルボタンの表示ラベル
 * @param reverseActive 後進中なら true
 * @returns 後進中は前進へ戻す、それ以外は後進のラベル
 */
function reverseLabelFor(reverseActive: boolean): string {
  return reverseActive ? '⬆️ 前進' : '↩️ 後進';
}

/**
 * 攻撃ボタンの表示ラベル
 * @param mode スマホ操作方式
 * @param inVehicle 車両に乗車中なら true
 * @returns 方式・乗車状態に応じた攻撃ボタンのラベル
 */
function fireLabelFor(mode: TouchControlMode, inVehicle: boolean): string {
  if (mode === PLAN_F_MODE) return '◎ 攻撃';
  if (!inVehicle) return '🔫 攻撃';
  return mode === PLAN_E_MODE ? '🚨 特殊' : '🚨 特殊/撃';
}

/**
 * 跳躍/ブレーキボタンの表示ラベル
 * @param mode スマホ操作方式
 * @param inVehicle 車両に乗車中なら true
 * @returns 徒歩は跳躍、乗車中はブレーキ（案Fは押下中後進）のラベル
 */
function jumpLabelFor(mode: TouchControlMode, inVehicle: boolean): string {
  if (!inVehicle) return '🦘 跳躍';
  return mode === PLAN_F_MODE ? '↩️ 後進' : '🛑 ブレーキ';
}

/**
 * 案E / 案F のスワイプ射撃系方式か判定する
 * @param mode スマホ操作方式
 * @returns 攻撃ボタンをスワイプで照準・射撃する方式なら true
 */
function isSwipeFireMode(mode: TouchControlMode): boolean {
  return mode === PLAN_E_MODE || mode === PLAN_F_MODE;
}

/**
 * 中心からのドラッグ量を半径でクランプしたオフセットへ変換する
 * @param dx ローカルXオフセット
 * @param dy ローカルYオフセット
 * @param radius クランプ半径（px）
 * @returns クランプ後のオフセット (kx, ky) と方向角
 */
function clampStickOffset(dx: number, dy: number, radius: number): { kx: number; ky: number; angle: number } {
  const clamped = Math.min(radius, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  return { kx: Math.cos(angle) * clamped, ky: Math.sin(angle) * clamped, angle };
}

/**
 * 実際に適用する操作プリセットの解決
 * タッチ端末で案E / 案F を選択中は、保存済みの操作方式（PC）に関わらず基礎動作をカジュアルと同じにする。
 * @param preset 保存済み（正規化済み）の操作方式（PC）
 * @param touchMode スマホ操作方式
 * @param isTouchDevice タッチ端末なら true
 * @returns 入力・Bot 操作性同期に適用する操作プリセット
 */
export function resolveEffectiveControlPreset(
  preset: ControlPreset,
  touchMode: TouchControlMode,
  isTouchDevice: boolean,
): ControlPreset {
  return isTouchDevice && isSwipeFireMode(touchMode) ? 'casual' : preset;
}

/**
 * 保存値などからのスマホ操作方式の正規化
 * @param value 操作方式 ID（不明な値を含む）
 * @returns 有効なスマホ操作方式（不正値は初期設定の plan_f）
 */
export function normalizeTouchControlMode(value: unknown): TouchControlMode {
  return TOUCH_CONTROL_MODES.find((mode) => mode === value) ?? DEFAULT_TOUCH_MODE;
}

/**
 * スマートフォン・タブレット向けマルチタッチ仮想コントローラ
 * 徒歩時と車両乗車時で右ボタンのコンテキストを切り替え、案A/案B/案D/案E/案Fの5方式に対応する
 */
export class TouchOverlay {
  readonly root: HTMLDivElement;
  private stickBase: HTMLDivElement;
  private stickKnob: HTMLDivElement;
  private fireBtn: HTMLButtonElement;
  private fireLabel: HTMLSpanElement;
  private fireKnob: HTMLDivElement;
  private enterBtn: HTMLButtonElement;
  private enterSubBtn: HTMLButtonElement;
  private jumpBtn: HTMLButtonElement;
  private jumpReverseHint: HTMLSpanElement;
  private jumpLabel: HTMLSpanElement;
  private jumpKnob: HTMLDivElement;
  private subJumpBtn: HTMLButtonElement;
  private reverseBtn: HTMLButtonElement;
  private hornBtn: HTMLButtonElement;
  private handbrakeBtn: HTMLButtonElement;
  private leftZone: HTMLDivElement;
  /** セーフエリア（env(safe-area-inset-*)）計測用の不可視要素 */
  private safeAreaProbe: HTMLDivElement;
  /** 案F の解決済みインベントリ配置（案F 以外・非表示時は null） */
  private planFInventory: (VpadRect & { scale: number }) | null = null;

  private stickPointerId: number | null = null;
  private stickCenterX = 0;
  private stickCenterY = 0;
  private stickRadius = 52;
  private firePointerId: number | null = null;
  private fireCenterX = 0;
  private fireCenterY = 0;
  private fireOuterRadius = FIRE_OUTER_RADIUS_DEFAULT;
  private jumpPointerId: number | null = null;
  private jumpCenterX = 0;
  private jumpCenterY = 0;
  private lastLeftTapAt = 0;
  private readonly maxRadius = 52;
  private inVehicle = false;
  private inTank = false;
  private reverseActive = false;
  private rotated90 = false;
  private controlMode: TouchControlMode = DEFAULT_TOUCH_MODE;
  private nearEnterableVehicle = false;
  /** 案F 照準射撃スティックで現在のタッチ中に最後に確定した照準角（未照準は null） */
  private lastPlanFAim: number | null = null;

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
    this.leftZone = leftZone;
    this.stickBase = document.createElement('div');
    this.stickBase.className = 'touch-stick-base';
    this.stickKnob = document.createElement('div');
    this.stickKnob.className = 'touch-stick-knob';
    this.stickBase.appendChild(this.stickKnob);
    leftZone.appendChild(this.stickBase);

    // 案D向け: 左スティック上部の補助跳躍ボタン（徒歩時のみ表示）
    this.subJumpBtn = this.makeHoldBtn('🦘', 'touch-btn touch-btn-jump-sub', InputAction.JUMP_HANDBRAKE, 'jump-sub');
    // 案A/案E向け: 左スティック右下の乗降ボタン（右側と合わせて合計2個）
    this.enterSubBtn = this.makeTapBtn(
      'touch-btn touch-btn-enter touch-btn-enter-sub',
      InputAction.ENTER_EXIT,
      'enter-sub',
    );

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

    this.enterBtn = this.makeTapBtn('touch-btn touch-btn-enter', InputAction.ENTER_EXIT, 'enter');

    this.jumpBtn = document.createElement('button');
    this.jumpBtn.type = 'button';
    this.jumpBtn.className = `${LARGE_BTN_CLASS} touch-btn-jump`;
    this.jumpBtn.dataset.action = 'jump';
    this.jumpReverseHint = document.createElement('span');
    this.jumpReverseHint.className = 'touch-jump-reverse-hint';
    this.jumpReverseHint.textContent = '↩️ 後進';
    this.jumpLabel = document.createElement('span');
    this.jumpLabel.className = 'touch-btn-label';
    this.jumpKnob = document.createElement('div');
    this.jumpKnob.className = 'touch-jump-knob';
    this.jumpBtn.append(this.jumpReverseHint, this.jumpLabel, this.jumpKnob);
    this.preventDoubleTapZoom(this.jumpBtn);
    this.bindJumpEvents();

    this.reverseBtn = this.createBaseButton(`${LARGE_BTN_CLASS} touch-btn-reverse`, () => {
      this.onReversePointerDown();
    });
    this.reverseBtn.dataset.action = 'reverse';
    this.bindReverseReleaseEvents();

    // 案F 向け: 乗車時のクラクション（特殊）ボタン
    this.hornBtn = this.makeHoldBtn('🔊 ホーン', `${LARGE_BTN_CLASS} touch-btn-horn`, InputAction.SPECIAL, 'horn');
    // 案F 向け: 乗車時のハンドブレーキボタン（設計書の紫ブレーキ BRK）
    this.handbrakeBtn = this.makeHoldBtn(
      '🛑 ブレーキ',
      `${LARGE_BTN_CLASS} touch-btn-handbrake`,
      InputAction.JUMP_HANDBRAKE,
      'handbrake',
    );

    rightZone.append(this.enterBtn, this.reverseBtn, this.fireBtn, this.jumpBtn, this.hornBtn, this.handbrakeBtn);
    this.safeAreaProbe = document.createElement('div');
    this.safeAreaProbe.className = 'touch-safe-area-probe';
    this.root.append(leftZone, this.subJumpBtn, this.enterSubBtn, rightZone, this.safeAreaProbe);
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
   * 処理概要: 共通のクラス・ズーム抑止・押下コールバックを持つボタン要素を作成する（ラベルは呼び出し側か refreshLayout で設定する）。
   * 実装理由: 各種タッチボタンの生成ロジックを共通化し重複を排除するため。
   * @param cls CSSクラス名
   * @param onPointerDown pointerdown時に実行するコールバック
   * @returns 生成されたボタン要素
   */
  private createBaseButton(cls: string, onPointerDown: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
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
    const btn = this.createBaseButton(cls, () => this.input.setTouchAction(action, true));
    btn.textContent = label;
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
   * 実装理由: 乗降など1回押すごとにトリガーしたい操作に対応するため（ラベルは refreshLayout で乗車状態に応じて設定する）。
   * @param cls CSSクラス名
   * @param action 紐付ける入力アクション
   * @param actionKey data-action 属性値
   * @returns 生成されたボタン要素
   */
  private makeTapBtn(cls: string, action: InputAction, actionKey: string): HTMLButtonElement {
    const btn = this.createBaseButton(cls, () => this.input.triggerOneShotAction(action));
    btn.dataset.action = actionKey;
    return btn;
  }

  /**
   * 処理名: 後進ボタン押下処理
   * 処理概要: 案Eでは押下中のみ後進ON、それ以外の方式ではトグル切替を行う。
   * 実装理由: 方式ごとのバック操作挙動を切り替えるため。
   */
  private onReversePointerDown(): void {
    this.reverseActive = this.controlMode === PLAN_E_MODE ? true : !this.reverseActive;
    this.input.setTouchReverse(this.reverseActive);
    this.refreshLayout();
  }

  /**
   * 処理名: 後進ボタン解放イベント登録
   * 処理概要: 案E時に指を離したタイミングで後進状態を即座に解除する。
   * 実装理由: ホールド操作時にバック走行が残留しないようにするため。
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
    this.fireBtn.addEventListener('pointerup', (e) => this.handleFireRelease(e));
    this.fireBtn.addEventListener('pointercancel', (e) => this.handleFireRelease(e));
  }

  /**
   * 処理名: 攻撃ボタン押下処理
   * 処理概要: 案E徒歩時はスワイプ待機のみ行い、それ以外は即座に攻撃アクションを有効化する。
   * 実装理由: 案Eではタッチのみの発射を抑止し、スワイプ後に離すまで連射するため。
   * @param e ポインタイベント
   */
  private handleFirePointerDown(e: PointerEvent): void {
    e.preventDefault();
    if (!this.isSwipeFireOnFoot()) {
      this.input.setTouchAction(InputAction.FIRE, true);
    }
    if (!this.isRightAimStickActive() || this.firePointerId !== null) return;
    this.firePointerId = e.pointerId;
    this.fireBtn.setPointerCapture?.(e.pointerId);
    const rect = this.fireBtn.getBoundingClientRect();
    this.fireCenterX = rect.left + rect.width / 2;
    this.fireCenterY = rect.top + rect.height / 2;
    this.fireOuterRadius = rect.width > 0 ? rect.width / 2 : FIRE_OUTER_RADIUS_DEFAULT;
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
   * 処理概要: 攻撃アクションと右スティック照準状態をリセットする。
   * @param e ポインタイベント
   */
  private handleFireRelease(e: PointerEvent): void {
    this.input.setTouchAction(InputAction.FIRE, false);
    if (e.pointerId !== this.firePointerId) return;
    this.resetFireStick();
  }

  /**
   * 処理名: 右攻撃スティック有効判定
   * 処理概要: 現在の操作方式・乗降状態で右攻撃ボタンを方向スティックとして扱うか判定する。
   * @returns 右攻撃スティックが有効なら true
   */
  private isRightAimStickActive(): boolean {
    if (this.controlMode === PLAN_A_MODE) return false;
    return !(isSwipeFireMode(this.controlMode) && this.inVehicle && !this.inTank);
  }

  /**
   * 処理名: スワイプ射撃（徒歩・戦車）判定
   * 処理概要: 案E / 案F かつ徒歩時または戦車乗車時（タッチのみでは発射せずスワイプ照準する方式）か判定する。
   * @returns スワイプ射撃方式の徒歩時・戦車乗車時なら true
   */
  private isSwipeFireOnFoot(): boolean {
    return isSwipeFireMode(this.controlMode) && (!this.inVehicle || this.inTank);
  }

  /**
   * 処理名: 右攻撃スティック更新
   * 処理概要: ポインタ座標からドラッグ方向を算出し、デッドゾーン超過時にタッチ照準角（案E徒歩・戦車時は連射も）を更新する。
   * 実装理由: 移動方向と独立した360度照準（逃げ撃ち・戦車砲塔エイム等）を可能にするため。
   * @param clientX ポインタのクライアントX座標
   * @param clientY ポインタのクライアントY座標
   */
  private updateFireStick(clientX: number, clientY: number): void {
    const rawDx = clientX - this.fireCenterX;
    const rawDy = clientY - this.fireCenterY;
    const { x: dx, y: dy } = mapPointerOffsetToStick(rawDx, rawDy, this.rotated90);
    const dist = Math.hypot(dx, dy);
    const useOnFootAim = !this.inVehicle || this.inTank;
    if (this.controlMode === PLAN_F_MODE && useOnFootAim) {
      this.updatePlanFAimStick(dx, dy, dist);
      return;
    }
    const isPlanEOnFoot = this.controlMode === PLAN_E_MODE && useOnFootAim;
    const fireThreshold = isPlanEOnFoot ? this.fireOuterRadius * FIRE_TRIGGER_RATIO_PLAN_E : FIRE_STICK_DEADZONE;
    if (isPlanEOnFoot ? dist <= fireThreshold : dist < fireThreshold) {
      this.updateFireStickDeadzone(dx, dy, dist, isPlanEOnFoot);
      return;
    }
    const maxKnobRadius = isPlanEOnFoot ? this.fireOuterRadius : FIRE_KNOB_MAX_RADIUS;
    const clamped = Math.min(maxKnobRadius, dist);
    const angle = Math.atan2(dy, dx);
    this.fireKnob.style.transform = `translate(${Math.cos(angle) * clamped}px, ${Math.sin(angle) * clamped}px)`;
    this.input.setTouchAim(angle);
    if (isPlanEOnFoot) {
      this.input.setTouchAimPreview(true, angle);
      this.input.setTouchAction(InputAction.FIRE, true);
    }
  }

  /**
   * 処理名: 案F 照準射撃スティック更新
   * 処理概要: 倒し量 mag をデッドゾーン(0.14)・外周射撃閾値(0.62)で判定し、照準・エイム十字・連射を更新する。
   * 実装理由: 設計書の rotate_vision（照準）/ fire_manual（外周保持で連射）を既存のタッチ照準・FIRE へ読み替えるため。
   * @param dx ローカルXオフセット
   * @param dy ローカルYオフセット
   * @param dist 中心からの距離
   */
  private updatePlanFAimStick(dx: number, dy: number, dist: number): void {
    const { kx, ky, angle } = clampStickOffset(dx, dy, this.fireOuterRadius);
    this.fireKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    const mag = Math.min(1, dist / this.fireOuterRadius);
    if (mag < PLAN_F_AIM_DEADZONE) {
      this.input.setTouchAction(InputAction.FIRE, false);
      this.holdPlanFAim();
      return;
    }
    this.lastPlanFAim = angle;
    this.input.setTouchAim(angle);
    this.input.setTouchAimPreview(true, angle);
    this.input.setTouchAction(InputAction.FIRE, mag >= PLAN_F_OUTER_FIRE_THRESHOLD);
  }

  /**
   * 処理名: 案F 照準角保持
   * 処理概要: デッドゾーン内では直前の照準角を維持し、未照準ならエイム十字のみ表示する。
   * 実装理由: 離上・デッドゾーン時に照準向きをリセットしない設計書の規約を満たすため。
   */
  private holdPlanFAim(): void {
    if (this.lastPlanFAim === null) {
      this.input.clearTouchAim();
      this.input.setTouchAimPreview(true, null);
      return;
    }
    this.input.setTouchAim(this.lastPlanFAim);
    this.input.setTouchAimPreview(true, this.lastPlanFAim);
  }

  /**
   * 処理名: 右攻撃スティックデッドゾーン内更新
   * 処理概要: 発射閾値以内のドラッグに対してノブ位置と案Eのエイム用十字プレビューを更新する。
   * 実装理由: updateFireStickの認知的複雑度を下げ、プレビュー処理と発射処理を分離するため。
   * @param dx ローカルXオフセット
   * @param dy ローカルYオフセット
   * @param dist 中心からの距離
   * @param isPlanEOnFoot 案Eかつ徒歩時なら true
   */
  private updateFireStickDeadzone(dx: number, dy: number, dist: number, isPlanEOnFoot: boolean): void {
    if (!isPlanEOnFoot) {
      this.fireKnob.style.transform = ZERO_TRANSLATE;
      return;
    }
    if (dist >= FIRE_PREVIEW_DEADZONE_PLAN_E) {
      const previewAngle = Math.atan2(dy, dx);
      const clamped = Math.min(this.fireOuterRadius, dist);
      this.fireKnob.style.transform = `translate(${Math.cos(previewAngle) * clamped}px, ${Math.sin(previewAngle) * clamped}px)`;
      this.input.setTouchAim(previewAngle);
      this.input.setTouchAimPreview(true, previewAngle);
    } else {
      this.fireKnob.style.transform = ZERO_TRANSLATE;
      this.input.clearTouchAim();
      this.input.setTouchAimPreview(true, null);
    }
    this.input.setTouchAction(InputAction.FIRE, false);
  }

  /**
   * 処理名: 右攻撃スティック初期化
   * 処理概要: 右攻撃スティックのポインタ捕捉・ノブ位置・タッチ照準フラグを初期化する。
   * 実装理由: ボタン解放時やリセット時に照準状態が残留しないようにするため。
   */
  private resetFireStick(): void {
    this.firePointerId = null;
    this.lastPlanFAim = null;
    this.fireKnob.style.transform = ZERO_TRANSLATE;
    this.input.clearTouchAim();
    this.input.setTouchAimPreview(false);
  }

  /**
   * 処理名: 跳躍/ブレーキボタンイベント登録
   * 処理概要: 通常の跳躍/ブレーキ押下と、案E乗車時のカプセル型ブレーキ/後進スティック操作を登録する。
   * 実装理由: 案E乗車時にタップでブレーキ・外側スワイプ保持で後進をシームレスに切り替えられるようにするため。
   */
  private bindJumpEvents(): void {
    this.jumpBtn.addEventListener('pointerdown', (e) => this.handleJumpPointerDown(e));
    this.jumpBtn.addEventListener('pointermove', (e) => this.handleJumpPointerMove(e));
    this.jumpBtn.addEventListener('pointerup', (e) => this.handleJumpRelease(e));
    this.jumpBtn.addEventListener('pointercancel', (e) => this.handleJumpRelease(e));
  }

  /**
   * 処理名: 跳躍/ブレーキ押下処理
   * 処理概要: 跳躍/ブレーキアクションを有効化し、案E乗車時はブレーキスティックの追跡を開始する（案F乗車時は押下中後進）。
   * @param e ポインタイベント
   */
  private handleJumpPointerDown(e: PointerEvent): void {
    e.preventDefault();
    if (this.controlMode === PLAN_F_MODE && this.inVehicle) {
      this.startPlanFReverse(e.pointerId);
      return;
    }
    this.input.setTouchAction(InputAction.JUMP_HANDBRAKE, true);
    if (!this.isBrakeStickActive() || this.jumpPointerId !== null) return;
    this.jumpPointerId = e.pointerId;
    this.jumpBtn.setPointerCapture?.(e.pointerId);
    const rect = this.jumpBtn.getBoundingClientRect();
    this.jumpCenterX = rect.left + rect.width / 2;
    // 案E乗車時はブレーキ側（下側）をスティック初期位置基準とする
    this.jumpCenterY = rect.height > 0 ? rect.bottom - BRAKE_CENTER_BOTTOM_OFFSET : rect.top;
    this.updateBrakeStick(e.clientX, e.clientY);
  }

  /**
   * 処理名: 案F 押下中後進開始
   * 処理概要: 紫ボタン（PURPLE BRAKE）押下でポインタをキャプチャし、離上まで進行方向を逆転（後進）させる。
   * 実装理由: 案F の乗車時に後退手段を提供するため（ハンドブレーキは付与しない）。
   * @param pointerId 押下したポインタ ID
   */
  private startPlanFReverse(pointerId: number): void {
    if (this.jumpPointerId !== null) return;
    this.jumpPointerId = pointerId;
    this.jumpBtn.setPointerCapture?.(pointerId);
    this.reverseActive = true;
    this.input.setTouchReverse(true);
    this.jumpBtn.classList.add(REVERSING_CLASS);
  }

  /**
   * 処理名: ブレーキスティックスワイプ処理
   * 処理概要: 案E乗車中のスワイプ位置に応じてブレーキと後進を切り替える。
   * @param e ポインタイベント
   */
  private handleJumpPointerMove(e: PointerEvent): void {
    if (!this.isBrakeStickActive() || e.pointerId !== this.jumpPointerId) return;
    this.updateBrakeStick(e.clientX, e.clientY);
  }

  /**
   * 処理名: 跳躍/ブレーキ解放処理
   * 処理概要: 指を離した際にブレーキと案E後進を解除し前進状態へ戻す。
   * @param e ポインタイベント
   */
  private handleJumpRelease(e: PointerEvent): void {
    this.input.setTouchAction(InputAction.JUMP_HANDBRAKE, false);
    if (e.pointerId !== this.jumpPointerId) return;
    this.resetBrakeStick();
  }

  /**
   * 処理名: ブレーキスティック有効判定
   * 処理概要: 案Eかつ車両乗車中か否かを判定する。
   * @returns カプセル型ブレーキスティック有効時 true
   */
  private isBrakeStickActive(): boolean {
    return this.controlMode === PLAN_E_MODE && this.inVehicle;
  }

  /**
   * 処理名: ブレーキスティック更新
   * 処理概要: 縦長カプセルの下〜中央保持ではブレーキ、上部分（「後進」）へのスワイプ保持では後進を有効化する。
   * @param clientX ポインタのクライアントX座標
   * @param clientY ポインタのクライアントY座標
   */
  private updateBrakeStick(clientX: number, clientY: number): void {
    const rawDx = clientX - this.jumpCenterX;
    const rawDy = clientY - this.jumpCenterY;
    const { x: dx, y: dy } = mapPointerOffsetToStick(rawDx, rawDy, this.rotated90);
    const clampedX = Math.max(-BRAKE_KNOB_SIDE_MAX, Math.min(BRAKE_KNOB_SIDE_MAX, dx));
    const clampedY = Math.max(-BRAKE_KNOB_UP_MAX, Math.min(BRAKE_KNOB_DOWN_MAX, dy));
    this.jumpKnob.style.transform = Math.hypot(dx, dy) > 2 ? `translate(${clampedX}px, ${clampedY}px)` : ZERO_TRANSLATE;

    const wantReverse = dy <= -BRAKE_REVERSE_THRESHOLD;
    this.reverseActive = wantReverse;
    this.input.setTouchReverse(wantReverse);
    this.input.setTouchAction(InputAction.JUMP_HANDBRAKE, !wantReverse);
    this.jumpBtn.classList.toggle(REVERSING_CLASS, wantReverse);
  }

  /**
   * 処理名: ブレーキスティック初期化
   * 処理概要: カプセル型ブレーキスティック（案E）・押下中後進ボタン（案F）のポインタ捕捉・ノブ位置・後進状態を前進へ戻す。
   */
  private resetBrakeStick(): void {
    this.jumpPointerId = null;
    this.jumpKnob.style.transform = ZERO_TRANSLATE;
    this.jumpBtn.classList.remove(REVERSING_CLASS);
    if (isSwipeFireMode(this.controlMode) && this.reverseActive) {
      this.reverseActive = false;
      this.input.setTouchReverse(false);
    }
  }

  /**
   * 処理名: スティックイベント登録
   * 処理概要: 左スティックエリアのポインタ捕捉・移動追従・解放リセットイベントを登録する。
   * 実装理由: マルチタッチ環境でも他ボタン操作と干渉せずスティックを追従させるため。
   * @param zone スティック操作を受け付ける左ゾーン要素
   */
  private bindStickEvents(zone: HTMLElement): void {
    zone.addEventListener('pointerdown', (e) => this.handleStickPointerDown(zone, e));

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
      this.resetLeftStick();
    };
    zone.addEventListener('pointerup', reset);
    zone.addEventListener('pointercancel', reset);
  }

  /**
   * 処理名: 左スティック押下処理
   * 処理概要: ポインタを捕捉してスティック原点と半径を決め、案F では外周をタッチ開始位置へ移動（浮遊原点）する。
   * 実装理由: 固定原点（案A〜E）と浮遊原点（案F）のスティック開始処理を一元化するため。
   * @param zone スティック操作を受け付ける左ゾーン要素
   * @param e ポインタイベント
   */
  private handleStickPointerDown(zone: HTMLElement, e: PointerEvent): void {
    if (this.stickPointerId !== null) return;
    e.preventDefault();
    this.handleLeftDoubleTapJump();
    this.stickPointerId = e.pointerId;
    zone.setPointerCapture(e.pointerId);
    const rect = this.stickBase.getBoundingClientRect();
    this.stickCenterX = rect.left + rect.width / 2;
    this.stickCenterY = rect.top + rect.height / 2;
    const isPlanF = this.controlMode === PLAN_F_MODE;
    this.stickRadius = isPlanF && rect.width > 0 ? rect.width / 2 : this.maxRadius;
    if (isPlanF) this.floatStickOrigin(e.clientX, e.clientY);
    this.updateStick(e.clientX, e.clientY);
  }

  /**
   * 処理名: 浮遊スティック原点移動
   * 処理概要: スティック外周をタッチ開始位置へ移動表示し、その位置を入力原点にする。
   * 実装理由: 案F の浮遊原点スティック（タッチ開始位置を中心とする）を実現するため。
   * @param clientX タッチ開始のクライアントX座標
   * @param clientY タッチ開始のクライアントY座標
   */
  private floatStickOrigin(clientX: number, clientY: number): void {
    const { x, y } = mapPointerOffsetToStick(clientX - this.stickCenterX, clientY - this.stickCenterY, this.rotated90);
    this.stickBase.style.transform = `translate(${x}px, ${y}px)`;
    this.stickCenterX = clientX;
    this.stickCenterY = clientY;
  }

  /**
   * 処理名: 左スティック初期化
   * 処理概要: ポインタ追跡を解除し、ノブ・外周を初期位置へ戻してニュートラル入力を通知する。
   * 実装理由: 離上・キャンセル時に移動入力が張り付かないようにするため。
   */
  private resetLeftStick(): void {
    this.stickPointerId = null;
    this.stickKnob.style.transform = ZERO_TRANSLATE;
    if (this.stickBase.style.transform) this.stickBase.style.transform = ZERO_TRANSLATE;
    this.input.setTouchStick(0, 0);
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
    const { kx, ky } = clampStickOffset(dx, dy, this.stickRadius);
    this.stickKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    this.input.setTouchStick(kx / this.stickRadius, ky / this.stickRadius);
  }

  /**
   * 処理名: スマホ操作方式設定
   * 処理概要: 案A / 案B / 案D / 案E / 案F を切り替え、進行中の右スティック・ブレーキ照準をクリアしてUIを更新する。
   * 実装理由: 設定画面からA/Bテスト用の操作方式を即座に切り替えられるようにするため。
   * @param mode 適用するスマホ操作方式
   */
  setControlMode(mode: TouchControlMode): void {
    this.controlMode = normalizeTouchControlMode(mode);
    this.resetFireStick();
    this.resetBrakeStick();
    this.refreshLayout();
    this.relayout();
  }

  /**
   * 処理名: スマホ操作方式取得
   * 処理概要: 現在選択されているスマホ操作方式を返す。
   * 実装理由: GameApp 側でキャンバス直接タッチ攻撃の可否やホットバー配置を判定するため。
   * @returns 現在のスマホ操作方式
   */
  getControlMode(): TouchControlMode {
    return this.controlMode;
  }

  /**
   * 処理名: キャンバス直接タッチ照準可否判定
   * 処理概要: 現在のスマホ操作方式がキャンバス直接タッチ照準（案A）を許可するかを返す。
   * 実装理由: ツインスティック方式（案B/案D/案E/案F）選択時にキャンバス誤タップでの射撃を防ぐため。
   * @returns キャンバス直接タッチ照準を許可する場合は true
   */
  allowsCanvasDirectAim(): boolean {
    return this.controlMode === PLAN_A_MODE;
  }

  /**
   * 処理名: 90度回転モード設定
   * 処理概要: スマホ縦画面の90度回転表示中かどうかのフラグを更新する。
   * 実装理由: 回転表示中にスティックのドラッグ変位をローカル座標系へ正しく変換するため。
   * @param rotated 90度回転表示中なら true
   */
  setRotated(rotated: boolean): void {
    this.rotated90 = rotated;
    this.relayout();
  }

  /**
   * 処理名: 設計書配置の再解決
   * 処理概要: 案F 選択中はルート実寸とセーフエリアから設計書のアンカー起点規約で各部品の位置・寸法を解決してインライン配置し、
   * 論理 1px の実寸を CSS 変数 --vpad-u として渡す。案F 以外・非表示（実寸 0）の場合は配置を解除する。
   * 実装理由: 設計書の「アンカー起点 + 相対座標 × scale」の解決手順を実行時に適用するため（画面サイズ・回転変更時にも呼ぶ）。
   */
  relayout(): void {
    const width = this.root.clientWidth;
    const height = this.root.clientHeight;
    if (this.controlMode !== PLAN_F_MODE || width <= 0 || height <= 0) {
      this.clearPlanFLayout();
      return;
    }
    const notch = insetsForRotatedView(readSafeAreaInsets(this.safeAreaProbe), this.rotated90);
    const frame = resolveVpadFrame(width, height, notch);
    /**
     * 部品 ID の本体矩形を解決する。
     * @param id 部品 ID
     * @returns 実機 px の矩形
     */
    const part = (id: PlanFPartId) => resolveVpadPart(frame, PLAN_F_LAYOUT[id]);
    const zone = resolveVpadTouchArea(frame, PLAN_F_LAYOUT.moveArea);
    applyVpadRect(this.leftZone, zone);
    applyVpadRect(this.stickBase, part('moveStick'), zone);
    for (const [el, id] of this.planFButtonParts()) applyVpadRect(el, part(id));
    this.root.style.setProperty(VPAD_UNIT_VAR, `${frame.scale}px`);
    this.planFInventory = { ...part('inventory'), scale: frame.scale };
  }

  /**
   * 処理名: 案F 配置解除
   * 処理概要: relayout で適用したインライン配置・--vpad-u・インベントリ配置を解除する。
   * 実装理由: 他方式ではスタイルシートの配置へ戻すため。
   */
  private clearPlanFLayout(): void {
    for (const el of [this.leftZone, this.stickBase]) clearVpadRect(el);
    for (const [el] of this.planFButtonParts()) clearVpadRect(el);
    this.root.style.removeProperty(VPAD_UNIT_VAR);
    this.planFInventory = null;
  }

  /**
   * 処理名: 案F ボタンと設計書部品の対応
   * 処理概要: オーバーレイ直下に絶対配置するボタン要素と設計書の部品 ID の組を返す。
   * 実装理由: 配置適用と解除で同じ対応表を使うため。
   * @returns [ボタン要素, 部品 ID] の配列
   */
  private planFButtonParts(): [HTMLElement, PlanFPartId][] {
    return [
      [this.enterSubBtn, 'enterLeft'],
      [this.enterBtn, 'enterRight'],
      [this.fireBtn, 'fire'],
      [this.jumpBtn, 'jump'],
      [this.handbrakeBtn, 'handbrake'],
      [this.hornBtn, 'horn'],
    ];
  }

  /**
   * 処理名: 案F インベントリ配置取得
   * 処理概要: 直近の relayout で解決したインベントリ（ホットバー）の矩形と論理 1px の実寸を返す。
   * 実装理由: オーバーレイ外の HUD レイヤーにあるホットバーへ同じ解決結果を適用するため。
   * @returns インベントリ配置（案F 以外・非表示時は null）
   */
  getInventoryPlacement(): (VpadRect & { scale: number }) | null {
    return this.planFInventory ? { ...this.planFInventory } : null;
  }

  /**
   * 処理名: 乗車状態設定
   * 処理概要: プレイヤーが車両に乗車中か否かを更新し、変化があればUIレイアウトを切り替える。
   * 実装理由: 徒歩時と乗車時でボタンのラベルやペダル表示を動的に切り替えるため。
   * @param inVehicle 車両に乗車中なら true
   * @param isTank 戦車（砲塔エイム対応車両）に乗車中なら true
   */
  setInVehicle(inVehicle: boolean, isTank = false): void {
    const nextTank = inVehicle && isTank;
    if (this.inVehicle === inVehicle && this.inTank === nextTank) return;
    this.inVehicle = inVehicle;
    this.inTank = nextTank;
    this.resetFireStick();
    this.resetBrakeStick();
    if (this.controlMode === PLAN_F_MODE) this.cancelPlanFActiveInputs();
    this.refreshLayout();
  }

  /**
   * 処理名: ゲームパッド操作中の非表示切替
   * 処理概要: ゲームパッドで操作している間、仮想コントローラ全体を見えなくし、タッチにも反応しないようにする。
   * 画面を押さえている途中では隠さない（押したままの入力が残らないようにするため）。
   * 実装理由: 外付けコントローラを使うとき、使わない仮想コントローラで画面をふさがないようにするため。
   * @param inUse ゲームパッドで操作中なら true
   */
  setGamepadInUse(inUse: boolean): void {
    const holding = this.stickPointerId !== null || this.firePointerId !== null || this.jumpPointerId !== null;
    this.root.classList.toggle(GAMEPAD_HIDDEN_CLASS, inUse && !holding);
  }

  /**
   * 処理名: 案F 状態遷移時の入力キャンセル
   * 処理概要: 徒歩⇔乗車で非表示になる部品（攻撃・跳躍/ハンドブレーキ・特殊）の押下中入力を解除する。
   * 実装理由: 設計書の入力キャンセル規約は非表示になった部品のみが対象のため。左移動/操舵スティック（gp_move）は
   * 両状態で表示される同一部品（乗車時は stateOverrides でラベル・moveMode のみ上書き）なので、操作を継続させ解除しない。
   */
  private cancelPlanFActiveInputs(): void {
    for (const action of PLAN_F_CANCEL_ACTIONS) {
      this.input.setTouchAction(action, false);
    }
  }

  /**
   * 処理名: 乗車可能車両接近状態設定
   * 処理概要: 徒歩時に乗車可能車両へ接近しているかを受け取り、乗降ボタンの強調表示を更新する。
   * 実装理由: 設計書の contextMode（near('vehicle')）をゲーム側の乗車判定範囲から供給するため。
   * @param near 乗車可能車両に接近中なら true
   */
  setNearEnterableVehicle(near: boolean): void {
    if (this.nearEnterableVehicle === near) return;
    this.nearEnterableVehicle = near;
    this.refreshEnterButtons();
  }

  /**
   * 処理名: タッチオーバーレイ初期化
   * 処理概要: スティック位置・全入力状態・乗車状態を初期値へリセットする。
   * 実装理由: 試合終了やポーズ時にタッチ入力が残存するのを防ぐため。
   */
  reset(): void {
    this.stickPointerId = null;
    this.stickKnob.style.transform = ZERO_TRANSLATE;
    if (this.stickBase.style.transform) this.stickBase.style.transform = ZERO_TRANSLATE;
    this.lastLeftTapAt = 0;
    this.nearEnterableVehicle = false;
    this.resetFireStick();
    this.resetBrakeStick();
    this.reverseActive = false;
    this.input.clearAll();
    this.inVehicle = false;
    this.inTank = false;
    this.refreshLayout();
  }

  /**
   * 処理名: レイアウト再描画
   * 処理概要: 乗車状態・後進トグル状態・スマホ操作方式に応じてボタン表示と補助UIを更新する。
   * 実装理由: コンテキストや選択方式に応じた最適な操作ボタンをユーザーへ提示するため。
   */
  private refreshLayout(): void {
    const inVehicle = this.inVehicle;
    const isPlanA = this.controlMode === PLAN_A_MODE;
    const isPlanE = this.controlMode === PLAN_E_MODE;
    if (isPlanE && !inVehicle && this.reverseActive) {
      this.reverseActive = false;
      this.input.setTouchReverse(false);
    }
    const isPlanF = this.controlMode === PLAN_F_MODE;
    this.root.classList.toggle('is-plan-a', isPlanA);
    this.root.classList.toggle('is-plan-e', isPlanE);
    this.root.classList.toggle('is-plan-f', isPlanF);
    this.root.classList.toggle('is-in-vehicle', inVehicle);

    this.refreshEnterButtons();
    this.enterSubBtn.hidden = !(isPlanA || isSwipeFireMode(this.controlMode));

    this.fireLabel.textContent = fireLabelFor(this.controlMode, inVehicle);
    this.fireBtn.hidden = isPlanA && !inVehicle;
    this.fireBtn.classList.toggle('is-aim-stick', this.isRightAimStickActive());

    this.jumpLabel.textContent = jumpLabelFor(this.controlMode, inVehicle);
    this.jumpReverseHint.hidden = !this.isBrakeStickActive();
    this.jumpBtn.classList.toggle('is-brake-stick', this.isBrakeStickActive());

    this.reverseBtn.hidden = (isPlanA && !inVehicle) || isSwipeFireMode(this.controlMode);
    this.subJumpBtn.hidden = !(this.controlMode === 'plan_d' && !inVehicle);
    this.hornBtn.hidden = !(isPlanF && inVehicle);
    this.handbrakeBtn.hidden = !(isPlanF && inVehicle);
    this.reverseBtn.textContent = reverseLabelFor(this.reverseActive);
    this.reverseBtn.classList.toggle('is-active', this.reverseActive);
  }

  /**
   * 処理名: 乗降ボタン表示更新
   * 処理概要: 乗車状態に応じたラベルと、徒歩時の乗車可能車両接近強調（is-context）を左右の乗降ボタンへ反映する。
   * 実装理由: 乗降ボタンの表示更新を refreshLayout と接近状態更新で共有するため。
   */
  private refreshEnterButtons(): void {
    const label = enterLabelFor(this.inVehicle);
    const highlight = this.nearEnterableVehicle && !this.inVehicle;
    for (const btn of [this.enterBtn, this.enterSubBtn]) {
      btn.textContent = label;
      btn.classList.toggle(ENTER_CONTEXT_CLASS, highlight);
    }
  }
}
