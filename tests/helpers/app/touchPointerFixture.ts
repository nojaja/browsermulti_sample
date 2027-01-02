import type { InputAction, InputManager } from '../../../src/game-app/input/InputManager';

/**
 * テスト用のモック DOMRect を生成する。
 * @param left 左端 X
 * @param top 上端 Y
 * @param width 幅
 * @param height 高さ
 * @returns モック DOMRect
 */
export function createRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    /**
     * DOMRect の JSON シリアライズモック。
     * @returns 空オブジェクト
     */
    toJSON: () => ({}),
  } as DOMRect;
}

/**
 * ポインタイベントを生成して対象要素へディスパッチする。
 * @param el 対象要素
 * @param type イベント種別
 * @param pointerId ポインタ ID
 * @param clientX X座標
 * @param clientY Y座標
 * @param pointerType ポインタ種別（touch / mouse）
 * @returns ディスパッチされたイベント
 */
export function dispatchPointer(
  el: EventTarget,
  type: string,
  pointerId: number,
  clientX: number,
  clientY: number,
  pointerType = 'touch',
): PointerEvent {
  const ev = new Event(type, { bubbles: true, cancelable: true }) as PointerEvent;
  Object.defineProperties(ev, {
    pointerId: { value: pointerId },
    clientX: { value: clientX },
    clientY: { value: clientY },
    pointerType: { value: pointerType },
    button: { value: 0 },
  });
  el.dispatchEvent(ev);
  return ev;
}

/**
 * TouchOverlay から InputManager へ渡された入力を記録するフェイク。
 * sampleState を介さずに後進・照準・プレビューなどの呼び出し結果を直接検証するために使う。
 */
export class RecordingTouchInput {
  /** 押下中のタッチアクションビット */
  actions = 0;
  /** 発火されたワンショットアクション */
  oneShots: InputAction[] = [];
  /** 現在の後進状態 */
  reverse = false;
  /** タッチ照準角（未設定は null） */
  aim: number | null = null;
  /** エイム十字プレビューの状態 */
  preview: { active: boolean; angle: number | null } = { active: false, angle: null };
  /** 左スティック入力値 */
  stick: [number, number] = [0, 0];
  /** clearAll の呼び出し回数 */
  clearAllCalls = 0;

  /**
   * 押下中アクションの更新を記録する。
   * @param action 対象アクション
   * @param active 有効化するなら true
   */
  setTouchAction(action: InputAction, active: boolean): void {
    this.actions = active ? this.actions | action : this.actions & ~action;
  }

  /**
   * ワンショットアクションを記録する。
   * @param action 発火したアクション
   */
  triggerOneShotAction(action: InputAction): void {
    this.oneShots.push(action);
  }

  /**
   * 後進状態を記録する。
   * @param reverse 後進なら true
   */
  setTouchReverse(reverse: boolean): void {
    this.reverse = reverse;
  }

  /**
   * タッチ照準角を記録する。
   * @param angle 照準角（ラジアン）
   */
  setTouchAim(angle: number): void {
    this.aim = angle;
  }

  /** タッチ照準を解除する。 */
  clearTouchAim(): void {
    this.aim = null;
  }

  /**
   * エイム十字プレビューを記録する。
   * @param active 表示するなら true
   * @param angle プレビュー角（未指定は null）
   */
  setTouchAimPreview(active: boolean, angle: number | null = null): void {
    this.preview = { active, angle };
  }

  /**
   * 左スティック入力値を記録する。
   * @param x 横方向入力
   * @param y 縦方向入力
   */
  setTouchStick(x: number, y: number): void {
    this.stick = [x, y];
  }

  /** 全入力のクリアを記録する。 */
  clearAll(): void {
    this.clearAllCalls += 1;
    this.actions = 0;
    this.reverse = false;
    this.aim = null;
  }

  /**
   * TouchOverlay のコンストラクタへ渡すための型変換。
   * @returns InputManager として扱えるこのフェイク
   */
  asInputManager(): InputManager {
    return this as unknown as InputManager;
  }
}

/**
 * CSS transform の translate(xpx, ypx) からオフセットを取り出す。
 * @param transform style.transform の値
 * @returns [x, y]（translate 形式でなければ null）
 */
export function parseTranslate(transform: string): [number, number] | null {
  const m = /^translate\((-?[\d.e+-]+)px, (-?[\d.e+-]+)px\)$/.exec(transform);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
