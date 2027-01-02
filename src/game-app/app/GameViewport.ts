import * as THREE from 'three';
import type { PostFxPipeline } from '../../shared/PostFxPipeline';
import { CameraController } from '../engine/camera/CameraController';
import { type ControlPreset, InputManager, normalizeControlPreset } from '../input/InputManager';
import { computePointerNdc } from '../input/mouseAim';
import { TouchOverlay, normalizeTouchControlMode, resolveEffectiveControlPreset } from '../input/TouchOverlay';
import { FloatingScorePool } from '../ui/FloatingScorePool';
import {
  formatFullscreenButtonLabel,
  isFullscreenActive,
  shouldShowFullscreenControl,
  shouldShowGlobalFullscreenButton,
  toggleDocumentFullscreen,
} from '../ui/fullscreen';
import { MatchTimerHud } from '../ui/MatchTimerHud';
import type { Minimap } from '../ui/Minimap';
import { NotificationStack } from '../ui/NotificationStack';
import { computeLogicalViewportSize, detectTouchDevice, shouldRotatePortraitViewport } from '../ui/orientation';
import { ScoreHudManager } from '../ui/ScoreHudController';
import { MatchHudUpdater } from './MatchHudUpdater';
import { buildKeyControlsHelpHtml } from './screens/SettingsAndResultScreens';

/**
 * 画面の枠（向き・大きさ・全画面）と、その上に重ねる画面の土台。
 */
export class GameViewport {
  scoreHud = new ScoreHudManager();

  timerHud = new MatchTimerHud();

  noticeStack = new NotificationStack();

  floatingPool = new FloatingScorePool();

  input = new InputManager();

  readonly hudUpdater = new MatchHudUpdater();

  touchOverlay = new TouchOverlay(this.input);

  renderer: THREE.WebGLRenderer | null = null;

  /** ポストエフェクト（無効・非対応なら null で、シーンを直接画面へ描く。visual_update_daytime_tokyo.md §6） */
  postFx: PostFxPipeline | null = null;

  cameraCtrl: CameraController | null = null;

  resultAutoTimerId: number | null = null;

  /** リザルト画面で保存できるリプレイ（その画面を離れると破棄。§2.3） */
  pendingReplay: { bytes: Uint8Array; fileName: string } | null = null;

  /** pendingReplay を表示しているオーバーレイ */
  pendingReplayOverlay: HTMLDivElement | null = null;

  /** カーソル位置（描画キャンバスの正規化デバイス座標。未取得なら null） */
  mouseNdc: { x: number; y: number } | null = null;

  hudLayer: HTMLDivElement | null = null;

  /** 画面左下のミニマップ（ui_hud_and_score §3.6） */
  minimap: Minimap | null = null;

  overlayLayer: HTMLDivElement | null = null;

  /** 描画エラー画面を表示しているか（試合中のショートカットで別の画面に置き換えないため） */
  renderFailed = false;

  private globalFullscreenBtn: HTMLButtonElement | null = null;

  private isPortraitRotated = false;

  /**
   * @param container ゲーム画面を描画するルートHTML要素
   */
  constructor(readonly container: HTMLElement) {}

  /**
   * 処理名: タッチ操作レイアウト適用
   * 処理概要: タッチオーバーレイの設計書配置を再解決し、解決済みのインベントリ配置をホットバーへ適用する。
   * 実装理由: 画面サイズ・回転・操作方式の変更時に、設計書のアンカー起点規約どおりの位置へ追従させるため。
   */
  applyTouchLayout(): void {
    this.touchOverlay.relayout();
    const inventory = this.touchOverlay.getInventoryPlacement();
    this.hudUpdater.applyHotbarPlacement(this.hudLayer, inventory);
    this.minimap?.setTouchUnit(inventory?.scale ?? null);
  }

  /**
   * 処理名: 縦画面90度回転状態更新
   * 処理概要: スマホ縦画面時にルートコンテナへ90度回転クラスを付与し、タッチ入力座標系を同期する。
   * 実装理由: 横表示強制メッセージを表示せず、描画全体を90度回転させた状態でプレイ可能にするため。
   */
  updateViewportRotation(): void {
    this.isPortraitRotated = shouldRotatePortraitViewport(detectTouchDevice(), window.innerWidth, window.innerHeight);
    this.container.classList.toggle('is-portrait-rotated', this.isPortraitRotated);
    this.touchOverlay.setRotated(this.isPortraitRotated);
  }

  /**
   * 処理名: 論理ビューポートサイズ取得
   * 処理概要: 90度回転表示の有無に応じた描画領域の幅と高さを返す。
   * 実装理由: レンダラーとカメラの初期化・リサイズ処理を共通化するため。
   * @returns 論理ビューポートの幅と高さ
   */
  getLogicalViewportSize(): { width: number; height: number } {
    return computeLogicalViewportSize(window.innerWidth, window.innerHeight, this.isPortraitRotated);
  }

  /**
   * 処理名: レンダラー・カメラリサイズ
   * 処理概要: 論理ビューポートサイズに合わせて Three.js レンダラーとカメラのアスペクト比を更新する。
   * 実装理由: 画面リサイズや端末回転時に描画崩れを防ぐため。
   */
  resizeRendererAndCamera(): void {
    if (this.renderer && this.cameraCtrl) {
      const { width, height } = this.getLogicalViewportSize();
      this.renderer.setSize(width, height);
      this.postFx?.setSize();
      this.cameraCtrl.resize(width, height);
    }
  }

  /**
   * 処理名: 横向きロック要求
   * 処理概要: ブラウザが Screen Orientation API をサポートしている場合に横画面ロックを試行する。
   * 実装理由: Android Chrome 等の対応モバイルブラウザで自動的に横表示へ固定するため。
   */
  tryLockLandscapeOrientation(): void {
    try {
      const ori = screen.orientation as { lock?: (orientation: string) => Promise<void> } | undefined;
      if (ori && typeof ori.lock === 'function') {
        void ori.lock('landscape').catch(() => {
          // 非対応ブラウザ・非フルスクリーン時はサイレントに無視し、オーバーレイ表示でフォールバック
        });
      }
    } catch {
      // ignore
    }
  }

  /**
   * 処理名: 実効操作プリセット解決
   * 処理概要: 保存値の操作方式（PC）を正規化し、タッチ端末で案E/案Fを選択中ならカジュアルへ置き換える。
   * 実装理由: 案E/案Fの基礎動作をカジュアルと同じにしつつ、保存済みの操作方式（PC）は書き換えないため。
   * @param controlPreset 保存値の操作方式（PC、不明値を含む）
   * @param touchControlMode 保存値のスマホ操作方式（不明値を含む）
   * @returns 入力・ワールドへ適用する操作プリセット
   */
  resolveControlPreset(controlPreset: unknown, touchControlMode: unknown): ControlPreset {
    const isTouch = detectTouchDevice();
    return resolveEffectiveControlPreset(
      normalizeControlPreset(controlPreset, isTouch),
      normalizeTouchControlMode(touchControlMode),
      isTouch,
    );
  }

  /**
   * 処理名: 常設フルスクリーンボタン生成
   * 処理概要: タイトル・ロビー・ポーズ・リザルト画面でも操作可能な全画面切替ボタンをコンテナ直下に配置する。
   * 実装理由: ゲーム画面以外の画面でもスマホ表示時に全画面化および解除を常時行えるようにするため。
   */
  mountGlobalFullscreenButton(): void {
    if (!shouldShowFullscreenControl(detectTouchDevice())) return;
    const btn = document.createElement('button');
    btn.id = 'app-fullscreen-btn';
    btn.type = 'button';
    btn.className = 'hud-pause-btn app-fullscreen-btn';
    btn.dataset.fullscreenToggle = '1';
    btn.textContent = formatFullscreenButtonLabel(isFullscreenActive());
    btn.addEventListener('click', () => {
      this.onFullscreenToggleClick();
    });
    this.container.appendChild(btn);
    this.globalFullscreenBtn = btn;
    this.updateFullscreenButtons();
  }

  /**
   * 処理名: フルスクリーン切替クリックハンドラ
   * 処理概要: 全画面状態のトグルを実行し、完了後にボタン表記・回転状態・レンダラーサイズを同期する。
   * 実装理由: ネイティブ fullscreenchange イベントが発火しない疑似フルスクリーン時にも即座にUIと描画領域を追従させるため。
   */
  onFullscreenToggleClick(): void {
    void toggleDocumentFullscreen().then(() => {
      this.handleFullscreenChange();
    });
  }

  /**
   * 処理名: フルスクリーン状態変化ハンドラ
   * 処理概要: 全画面切替ボタンの表示更新・画面リサイズ・横画面ロック試行を行う。
   * 実装理由: スマホで全画面表示へ移行/解除した際にキャンバス解像度と表示文言を即時追従させるため。
   */
  handleFullscreenChange(): void {
    this.updateFullscreenButtons();
    this.updateViewportRotation();
    this.resizeRendererAndCamera();
    if (isFullscreenActive()) {
      this.tryLockLandscapeOrientation();
    }
  }

  /**
   * 処理名: フルスクリーン切替ボタン文言・可視性更新
   * 処理概要: 現在のフルスクリーン状態と画面構成に応じて全画面トグルボタンのラベルと表示状態を更新する。
   * 実装理由: ゲーム画面内外を問わずユーザーが常に全画面切替・解除を実行できるようにするため。
   */
  updateFullscreenButtons(): void {
    const active = isFullscreenActive();
    const label = formatFullscreenButtonLabel(active);
    this.container.querySelectorAll<HTMLButtonElement>('[data-fullscreen-toggle]').forEach((btn) => {
      btn.textContent = label;
    });
    if (this.globalFullscreenBtn) {
      const showGlobal = shouldShowGlobalFullscreenButton(
        shouldShowFullscreenControl(detectTouchDevice()),
        Boolean(this.hudLayer),
        Boolean(this.overlayLayer),
      );
      this.globalFullscreenBtn.style.display = showGlobal ? 'inline-flex' : 'none';
    }
  }

  /**
   * 処理名: マウス入力の登録（カジュアル操作）
   * 処理概要: 描画キャンバス上のカーソル位置・左右クリック・ホイールを InputManager へ渡し、右クリックのメニューを抑止する。
   * 実装理由: カジュアル操作の左クリック攻撃・右クリック特殊・ホイール武器切替・マウス照準のため（shadow_sfx_and_casual_controls.md §3.2）。
   * @param canvas 描画キャンバス
   */
  /**
   * 処理名: ポインタNDC座標更新
   * 処理概要: クライアント座標を描画キャンバスの矩形基準の正規化デバイス座標 (-1〜1) へ変換して保持する。
   * 実装理由: マウス照準とスマホタッチ照準で共通の座標変換ロジックを使用するため。
   * @param clientX ポインタのクライアント X 座標
   * @param clientY ポインタのクライアント Y 座標
   * @param canvas 描画キャンバス要素
   */
  updatePointerNdc(clientX: number, clientY: number, canvas: HTMLCanvasElement): void {
    const ndc = computePointerNdc(clientX, clientY, canvas.getBoundingClientRect(), this.isPortraitRotated);
    if (ndc) {
      this.mouseNdc = ndc;
    }
  }

  /**
   * 処理名: リザルト自動遷移タイマー解除
   * 処理概要: リザルト画面の1分自動再戦カウントダウン用インターバルタイマーを停止する。
   * 実装理由: 画面遷移や手動操作時に不要なタイマー発火やメモリリークを防ぐため。
   */
  clearResultAutoTimer(): void {
    if (this.resultAutoTimerId !== null) {
      window.clearInterval(this.resultAutoTimerId);
      this.resultAutoTimerId = null;
    }
  }

  /**
   * 処理名: キー操作説明HTML生成
   * 処理概要: マッチ設定画面およびルーム参加画面に表示するPCキー操作ガイドのHTMLを構築する。
   * 実装理由: プレイヤーが試合開始前に基本操作・通常歩行・パンチ・乗降キーを確認できるようにするため。
   * @returns キー操作説明ボックスのHTML文字列
   */
  buildKeyControlsHelpHtml(): string {
    return buildKeyControlsHelpHtml(this.input.getPreset(), this.touchOverlay.getControlMode());
  }

  /**
   * 処理名: オーバーレイ消去
   * 処理概要: 現在表示中の画面オーバーレイDOM要素を削除し参照を解放する。
   * 実装理由: 画面遷移時に古いUI要素やイベントリスナーが残留しないようにするため。
   */
  clearOverlay(): void {
    this.clearResultAutoTimer();
    // リプレイを表示していたリザルト画面から離れたら、メモリ上のリプレイを破棄する（§2.3）
    if (this.pendingReplayOverlay && this.overlayLayer === this.pendingReplayOverlay) {
      this.discardPendingReplay();
    }
    if (this.overlayLayer) {
      this.overlayLayer.remove();
      this.overlayLayer = null;
    }
    this.updateFullscreenButtons();
  }

  /**
   * 処理名: オーバーレイ生成
   * 処理概要: 既存のオーバーレイを消去し、指定HTMLを内包した新規オーバーレイ要素を生成・表示する。
   * 実装理由: タイトル・ロビー・設定などの各メニュー画面を共通のカードレイアウトで切り替えるため。
   * @param html カード内に挿入するHTML文字列
   * @returns 生成されたオーバーレイのルート要素
   */
  createOverlay(html: string): HTMLDivElement {
    this.clearOverlay();
    const div = document.createElement('div');
    div.className = 'screen-overlay';
    div.innerHTML = `<div class="card">${html}</div>`;
    this.container.appendChild(div);
    this.overlayLayer = div;
    this.updateFullscreenButtons();
    return div;
  }

  /**
   * 処理名: 保持中のリプレイの破棄
   */
  discardPendingReplay(): void {
    this.pendingReplay = null;
    this.pendingReplayOverlay = null;
  }
}
