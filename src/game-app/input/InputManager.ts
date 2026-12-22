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
  /** カジュアル操作でマウス照準中（徒歩の向きを aimAngle へ即座に合わせる） */
  MOUSE_AIM = 1 << 10,
  /** 戦車砲塔の左回転（Zキー） */
  TURRET_LEFT = 1 << 11,
  /** 戦車砲塔の右回転（Xキー） */
  TURRET_RIGHT = 1 << 12,
  TOUCH_DIRECT_STEER = 1 << 13,
  TOUCH_REVERSE = 1 << 14,
}

/** 操作プリセット: type1 = 矢印タンク、casual = キーボード＋マウス（shadow_sfx_and_casual_controls_spec §3） */
export type ControlPreset = 'type1' | 'casual';

/** 廃止したプリセット ID の読み替え（保存済み設定の互換） */
const LEGACY_PRESETS: Record<string, ControlPreset> = { type2: 'type1', wasd_direct: 'casual' };

/**
 * 保存値などからの操作プリセットの正規化（廃止した type2 は type1、wasd_direct は casual。不明時はタッチ端末なら casual、PCなら type1）
 * @param value プリセット ID（不明な値を含む）
 * @param isTouchDevice スマホ等のタッチデバイスの場合は true
 * @returns 有効な操作プリセット
 */
export function normalizeControlPreset(value: unknown, isTouchDevice = false): ControlPreset {
  if (value === 'type1' || value === 'casual') return value;
  if (typeof value === 'string' && value in LEGACY_PRESETS) return LEGACY_PRESETS[value];
  return isTouchDevice ? 'casual' : 'type1';
}

/** 武器スロット 1〜10 に対応する数字キー（1〜9, 0） */
const WEAPON_SLOT_KEYS = [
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
/** 直接選べる武器スロット数 */
export const DIRECT_WEAPON_SLOTS = WEAPON_SLOT_KEYS.length;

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
  /** 押下中の数字キーの武器スロット番号（1〜10。押していなければ 0 / 省略） */
  weaponSlot?: number;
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
  /** マウス（左クリック攻撃・右クリック特殊・ホイール武器切替・照準）を使うか */
  mouse: boolean;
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
    mouse: false,
  },
  // 攻撃は左クリック・特殊は右クリック・武器切替はホイール（キーボードには割り当てない）
  casual: {
    up: ['KeyW'],
    down: ['KeyS'],
    left: ['KeyA'],
    right: ['KeyD'],
    fire: [],
    enterExit: ['Enter', 'KeyF'],
    jumpHandbrake: ['Space'],
    prevWeapon: [],
    nextWeapon: [],
    special: [],
    cameraPan: [],
    sprint: ['ShiftLeft', 'ShiftRight'],
    radio: ['KeyR'],
    isTank: false,
    mouse: true,
  },
};

/** マウスボタン番号 → アクション（0: 左クリック、2: 右クリック） */
const MOUSE_BUTTON_ACTIONS: Record<number, InputAction> = { 0: InputAction.FIRE, 2: InputAction.SPECIAL };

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
  private touchReverse = false;
  private touchActions = 0;
  private oneShotActions = 0;
  private queuedWeaponActions: InputAction[] = [];
  private aimAngle = 0;
  private mouseAimAngle = 0;
  private hasExplicitAim = false;
  private touchAimAngle = 0;
  private hasTouchAim = false;
  private touchAimPreviewActive = false;
  private touchAimPreviewAngle: number | null = null;
  private oneShotTouchAimAngle = 0;
  private hasOneShotTouchAim = false;
  private seq = 0;
  private mouseActions = 0;
  private oneShotWeaponSlot = 0;

  /**
   * 処理名: 操作プリセット設定
   * 処理概要: キーボード操作プリセットを切り替える（不正な値は type1 にフォールバック）。
   * 実装理由: ユーザーが設定画面で選択した操作方式を即座に反映するため。
   * @param preset 適用する操作プリセット名
   */
  setPreset(preset: ControlPreset): void {
    this.preset = normalizeControlPreset(preset);
    this.mouseActions = 0;
    this.hasExplicitAim = false;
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
    if (!PRESETS[this.preset].mouse || !Number.isFinite(angleRad)) return;
    this.mouseAimAngle = angleRad;
    this.hasExplicitAim = true;
  }

  /**
   * 処理名: タッチ独立照準角設定
   * 処理概要: スマホのツインスティック等による独立照準角度（ラジアン）を設定する。
   * 実装理由: PC操作プリセットに関わらず、右攻撃スティックで移動と独立した360度照準を可能にするため。
   * @param angleRad ワールド空間の照準角度（ラジアン）
   */
  setTouchAim(angleRad: number): void {
    if (!Number.isFinite(angleRad)) return;
    this.touchAimAngle = angleRad;
    this.hasTouchAim = true;
  }

  /**
   * 処理名: タッチ独立照準解除
   * 処理概要: 右攻撃スティック等による独立照準フラグを解除する。
   * 実装理由: 攻撃スティックを離した後に移動方向ベースの照準へ戻すため。
   */
  clearTouchAim(): void {
    this.hasTouchAim = false;
  }

  /**
   * 処理名: タッチ照準プレビュー設定
   * 処理概要: 案Eの攻撃ボタンタッチ〜スワイプ中のエイム用十字表示状態とプレビュー角度を更新する。
   * 実装理由: 発射閾値に達する前のタッチ・スワイプ中も狙っている角度をプレイヤーへ視覚提示するため。
   * @param active エイム用十字を表示する場合は true
   * @param angleRad ワールド空間のプレビュー角度（未確定時は null / undefined）
   */
  setTouchAimPreview(active: boolean, angleRad?: number | null): void {
    this.touchAimPreviewActive = active;
    this.touchAimPreviewAngle = active && typeof angleRad === 'number' && Number.isFinite(angleRad) ? angleRad : null;
  }

  /**
   * 処理名: タッチ照準プレビュー取得
   * 処理概要: 現在のエイム用十字の表示有無とプレビュー角度を返す。
   * @returns プレビュー状態と角度
   */
  getTouchAimPreview(): { active: boolean; angleRad: number | null } {
    return {
      active: this.touchAimPreviewActive,
      angleRad: this.touchAimPreviewAngle,
    };
  }

  /**
   * 処理名: タッチ照準ワンショット攻撃発火
   * 処理概要: 案Eのスワイプ離し撃ち用に、指定角度での独立照準と攻撃を1ティック分だけ予約する。
   * 実装理由: 指を離した瞬間の照準角度で確実に1回だけ発射し、次ティックへ残留させないため。
   * @param angleRad 発射時のワールド空間照準角度（ラジアン）
   */
  triggerOneShotAimFire(angleRad: number): void {
    if (!Number.isFinite(angleRad)) return;
    this.oneShotTouchAimAngle = angleRad;
    this.hasOneShotTouchAim = true;
    this.oneShotActions |= InputAction.FIRE;
  }

  /**
   * 処理名: マウスボタン入力
   * 処理概要: マウスを使うプリセットで、左クリックを攻撃・右クリックを特殊として押下中だけ有効にする。
   * 実装理由: カジュアル操作の左クリック攻撃・右クリック特殊を押し続けアクションとして送るため。
   * @param button MouseEvent.button（0: 左、2: 右）
   * @param pressed 押下なら true
   */
  handleMouseButton(button: number, pressed: boolean): void {
    const action = MOUSE_BUTTON_ACTIONS[button];
    if (!action || !PRESETS[this.preset].mouse) return;
    if (pressed) this.mouseActions |= action;
    else this.mouseActions &= ~action;
  }

  /**
   * 処理名: マウスホイール入力
   * 処理概要: マウスを使うプリセットで、下回しを次の武器・上回しを前の武器のワンショットにする。
   * 実装理由: カジュアル操作のホイール武器切替のため。
   * @param deltaY WheelEvent.deltaY（正: 下回し）
   */
  handleWheel(deltaY: number): void {
    if (!PRESETS[this.preset].mouse || deltaY === 0) return;
    this.triggerOneShotAction(deltaY > 0 ? InputAction.NEXT_WEAPON : InputAction.PREV_WEAPON);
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
   * 処理名: タッチ後進モード設定
   * 処理概要: モバイル操作の後進/前進トグル状態を保持する。
   * 実装理由: 徒歩時の後ろ歩きや車両乗車時のバック走行をトグルボタンで切り替えるため。
   * @param reverse 後進モードなら true
   */
  setTouchReverse(reverse: boolean): void {
    if (this.touchReverse === reverse) return;
    this.touchReverse = reverse;
    this.aimAngle = Math.atan2(Math.sin(this.aimAngle + Math.PI), Math.cos(this.aimAngle + Math.PI));
  }

  /**
   * 処理名: ホットバー武器スロット選択要求
   * 処理概要: インベントリの任意スロットインデックスに対応する選択アクションを送信キューへ積む。
   * 実装理由: 画面中央下のホットバーをタッチして直接武器を切り替えられるようにするため。
   * @param targetIndex 選択したいスロット番号（0始まり）
   * @param currentIndex 現在のスロット番号
   * @param totalSlots 所有スロット総数
   */
  requestWeaponSlot(targetIndex: number, currentIndex: number, totalSlots: number): void {
    if (totalSlots <= 1 || targetIndex < 0 || targetIndex >= totalSlots) return;
    if (targetIndex < DIRECT_WEAPON_SLOTS) {
      this.oneShotWeaponSlot = targetIndex + 1;
      return;
    }
    const forwardSteps = (((targetIndex - currentIndex) % totalSlots) + totalSlots) % totalSlots;
    const backwardSteps = totalSlots - forwardSteps;
    const action = forwardSteps <= backwardSteps ? InputAction.NEXT_WEAPON : InputAction.PREV_WEAPON;
    const count = Math.min(forwardSteps, backwardSteps);
    for (let i = 0; i < count; i++) {
      this.queuedWeaponActions.push(action);
    }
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
    this.touchReverse = false;
    this.touchActions = 0;
    this.oneShotActions = 0;
    this.queuedWeaponActions.length = 0;
    this.mouseActions = 0;
    this.oneShotWeaponSlot = 0;
    this.hasTouchAim = false;
    this.touchAimPreviewActive = false;
    this.touchAimPreviewAngle = null;
    this.hasOneShotTouchAim = false;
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
    const moveY = Math.max(-1, Math.min(1, ky + this.touchMoveY + gy));

    const queuedWeaponAction = this.queuedWeaponActions.shift() ?? 0;
    let actions =
      this.touchActions |
      this.oneShotActions |
      this.mouseActions |
      queuedWeaponAction |
      gActions |
      this.collectKeyActions(map);
    const isAttacking = (actions & (InputAction.FIRE | InputAction.SPECIAL)) !== 0;
    if (this.pressedKeys.has('KeyZ')) actions |= InputAction.TURRET_LEFT;
    if (this.pressedKeys.has('KeyX')) actions |= InputAction.TURRET_RIGHT;
    this.updateMoveAimAngle(map.isTank, usingTouch, moveX, moveY);
    if (map.isTank && !usingTouch) {
      actions |= InputAction.TANK_MODE;
    }
    const useOneShotTouchAim = this.hasOneShotTouchAim;
    const useTouchAim = !useOneShotTouchAim && this.hasTouchAim;
    const useMouseAim = !useOneShotTouchAim && !useTouchAim && map.mouse && this.hasExplicitAim && isAttacking;
    if (useOneShotTouchAim || useTouchAim || useMouseAim) {
      actions |= InputAction.MOUSE_AIM;
    }
    const weaponSlot = this.oneShotWeaponSlot || this.sampleWeaponSlotKey();
    this.oneShotWeaponSlot = 0;
    actions |= this.collectDirectSteerActions(map, usingTouch);

    this.oneShotActions = 0;
    this.hasOneShotTouchAim = false;
    this.seq += 1;

    let resolvedAimAngle = this.aimAngle;
    if (useOneShotTouchAim) {
      resolvedAimAngle = this.oneShotTouchAimAngle;
    } else if (useTouchAim) {
      resolvedAimAngle = this.touchAimAngle;
    } else if (useMouseAim) {
      resolvedAimAngle = this.mouseAimAngle;
    }
    return {
      seq: this.seq,
      moveX,
      moveY,
      aimAngle: resolvedAimAngle,
      actions,
      weaponSlot,
    };
  }

  /**
   * 移動方向に基づく照準角の更新
   * タンク操作以外の場合に、移動ベクトルから移動向きを算出して保持する。
   * @param isTank タンク操作プリセットかどうか
   * @param usingTouch タッチ移動入力中かどうか
   * @param moveX X方向移動入力
   * @param moveY Y方向移動入力
   */
  private updateMoveAimAngle(isTank: boolean, usingTouch: boolean, moveX: number, moveY: number): void {
    if (isTank && !usingTouch) return;
    if (Math.abs(moveX) <= 0.05 && Math.abs(moveY) <= 0.05) return;
    this.aimAngle = usingTouch && this.touchReverse ? Math.atan2(-moveY, -moveX) : Math.atan2(moveY, moveX);
  }

  /**
   * 処理名: 直接操舵アクション収集
   * 処理概要: タッチ操作またはカジュアル操作（キーボード）時の直接進行方向指定・バックフラグを返す。
   * 実装理由: 車両乗車時にモバイル仮想スティックと同等の8方向ステアリングとShiftバックを実現するため。
   * @param map 使用中のキーマップ定義
   * @param usingTouch タッチ移動入力中かどうか
   * @returns 直接操舵関連のアクションビットマスク
   */
  private collectDirectSteerActions(map: KeyBindingMap, usingTouch: boolean): number {
    if (usingTouch) {
      return InputAction.TOUCH_DIRECT_STEER | (this.touchReverse ? InputAction.TOUCH_REVERSE : 0);
    }
    if (!map.mouse) return 0;
    return InputAction.TOUCH_DIRECT_STEER | (this.anyPressed(map.sprint) ? InputAction.TOUCH_REVERSE : 0);
  }

  /**
   * 押下中の数字キーの武器スロット番号（1〜9 → 1〜9、0 → 10。押していなければ 0）
   * @returns 武器スロット番号
   */
  private sampleWeaponSlotKey(): number {
    const idx = WEAPON_SLOT_KEYS.findIndex((code) => this.pressedKeys.has(code));
    return idx + 1;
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
   * キーマップ定義の押下状態からアクションビットマスクを構築する（数字キーは weaponSlot で送る）。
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
    return actions;
  }
}
