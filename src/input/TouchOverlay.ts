import { InputAction, InputManager } from './InputManager';
import { mapPointerOffsetToStick } from '../ui/orientation';

const LARGE_BTN_CLASS = 'touch-btn touch-btn-large';

/**
 * スマートフォン・タブレット向けマルチタッチ仮想コントローラ
 * 徒歩時と車両乗車時で右ボタンのコンテキストを切り替える（1スティック＋後進トグル対応）
 */
export class TouchOverlay {
  readonly root: HTMLDivElement;
  private stickBase: HTMLDivElement;
  private stickKnob: HTMLDivElement;
  private fireBtn: HTMLButtonElement;
  private enterBtn: HTMLButtonElement;
  private jumpBtn: HTMLButtonElement;
  private reverseBtn: HTMLButtonElement;

  private stickPointerId: number | null = null;
  private stickCenterX = 0;
  private stickCenterY = 0;
  private readonly maxRadius = 52;
  private inVehicle = false;
  private reverseActive = false;
  private rotated90 = false;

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

    // 右ボタンエリア（2列×2行: 上段 乗降 / 後進トグル、下段 跳躍・ブレーキ / 攻撃）
    const rightZone = document.createElement('div');
    rightZone.className = 'touch-right-zone';

    this.fireBtn = this.makeHoldBtn('🔫 攻撃', `${LARGE_BTN_CLASS} touch-btn-fire`, InputAction.FIRE, 'fire');
    this.enterBtn = this.makeTapBtn('🚗 乗車', 'touch-btn touch-btn-enter', InputAction.ENTER_EXIT, 'enter');
    this.jumpBtn = this.makeHoldBtn(
      '🦘 跳躍',
      `${LARGE_BTN_CLASS} touch-btn-jump`,
      InputAction.JUMP_HANDBRAKE,
      'jump'
    );
    this.reverseBtn = this.createBaseButton('↩️ 後進', `${LARGE_BTN_CLASS} touch-btn-reverse`, () => {
      this.reverseActive = !this.reverseActive;
      this.input.setTouchReverse(this.reverseActive);
      this.refreshLayout();
    });
    this.reverseBtn.dataset.action = 'reverse';

    rightZone.append(this.enterBtn, this.reverseBtn, this.jumpBtn, this.fireBtn);
    this.root.append(leftZone, rightZone);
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
  private createBaseButton(
    label: string,
    cls: string,
    onPointerDown: () => void
  ): HTMLButtonElement {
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
   * 処理名: スティックイベント登録
   * 処理概要: 左スティックエリアのポインタ捕捉・移動追従・解放リセットイベントを登録する。
   * 実装理由: マルチタッチ環境でも他ボタン操作と干渉せずスティックを追従させるため。
   * @param zone スティック操作を受け付ける左ゾーン要素
   */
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

    /**
     * 処理名: スティック解放リセット
     * 処理概要: 捕捉中のポインタが離れた際にノブ位置と入力値を原点へ戻す。
     * 実装理由: 指を離した後に移動入力が残らないようにするため。
     * @param e ポインタイベント
     */
    const reset = (e: PointerEvent) => {
      if (e.pointerId !== this.stickPointerId) return;
      this.stickPointerId = null;
      this.stickKnob.style.transform = 'translate(0px, 0px)';
      this.input.setTouchStick(0, 0);
    };
    zone.addEventListener('pointerup', reset);
    zone.addEventListener('pointercancel', reset);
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
    this.stickKnob.style.transform = 'translate(0px, 0px)';
    this.reverseActive = false;
    this.input.clearAll();
    if (this.inVehicle) {
      this.inVehicle = false;
    }
    this.refreshLayout();
  }

  /**
   * 処理名: レイアウト再描画
   * 処理概要: 乗車状態と後進トグル状態に応じて各ボタンのラベルと表示を更新する。
   * 実装理由: コンテキストに応じた最適な操作ボタンをユーザーへ提示するため。
   */
  private refreshLayout(): void {
    const inVehicle = this.inVehicle;
    this.enterBtn.textContent = inVehicle ? '🚶 降車' : '🚗 乗車';
    this.fireBtn.textContent = inVehicle ? '🚨 特殊/撃' : '🔫 攻撃';
    this.jumpBtn.textContent = inVehicle ? '🛑 ブレーキ' : '🦘 跳躍';
    this.reverseBtn.textContent = this.reverseActive ? '⬆️ 前進' : '↩️ 後進';
    this.reverseBtn.classList.toggle('is-active', this.reverseActive);
  }
}
