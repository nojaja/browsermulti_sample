import type { GlyphActionId, TutorialStep } from '../../domain/schema/tutorialSchema';
import {
  type GlyphInputDevice,
  GLYPH_ACTION_LABELS,
  renderGamepadBottomButtonGlyphHtml,
  renderGlyphActionHtml,
  renderGlyphBarHtml,
  renderThreeMoveModesHtml,
  renderTutorialDescriptionHtml,
} from '../../shared/ControllerGlyphs';
import type { TutorialStepClearEvent, TutorialSystem } from '../game/systems/tutorial/TutorialSystem';

/** チュートリアル HUD のアクションコールバック */
export interface TutorialHudCallbacks {
  /** ラップアップ後に次のステージ（指定マップ）へ移動する */
  onNextStage: (nextMapId: string) => void;
  /** タイトル画面へ戻る */
  onReturnToTitle: () => void;
}

/** ラップアップ画面で一覧表示する基本操作グリフ一覧 */
const WRAPUP_GLYPH_ACTIONS: readonly GlyphActionId[] = [
  'move',
  'jump',
  'enter_exit',
  'drive',
  'minimap',
  'attack',
  'weapon_switch',
];

/** 成功エフェクトの自動消滅時間 [ms] */
const SUCCESS_EFFECT_DURATION_MS = 1800;

/**
 * チュートリアル専用 HUD（説明カード・コントローラグリフ・ミニマップ強調・成功エフェクト・ラップアップ）を管理する
 */
export class TutorialHud {
  private readonly root: HTMLDivElement;
  private readonly panelEl: HTMLDivElement;
  private readonly effectEl: HTMLDivElement;
  private readonly callbacks: TutorialHudCallbacks;
  private lastRenderSignature = '';
  private effectTimerId: number | null = null;

  /**
   * チュートリアル HUD を指定コンテナへマウントする
   * @param container マウント先の HUD レイヤー要素
   * @param callbacks 次ステージ遷移・タイトル復帰コールバック
   */
  constructor(container: HTMLElement, callbacks: TutorialHudCallbacks) {
    this.callbacks = callbacks;
    this.root = document.createElement('div');
    this.root.className = 'tutorial-hud-root';

    this.panelEl = document.createElement('div');
    this.panelEl.className = 'tutorial-panel';
    this.root.appendChild(this.panelEl);

    this.effectEl = document.createElement('div');
    this.effectEl.className = 'tutorial-effect-layer';
    this.root.appendChild(this.effectEl);

    container.appendChild(this.root);
  }

  /**
   * チュートリアル状態と入力デバイスに応じて HUD 表示を同期する
   * @param tutorial チュートリアル進行システム
   * @param device 現在の入力デバイス種別
   * @param hudLayer ミニマップ強調対象の親 HUD レイヤー
   */
  update(tutorial: TutorialSystem, device: GlyphInputDevice, hudLayer: HTMLElement | null): void {
    const step = tutorial.getCurrentStep();
    const minimapEl = hudLayer?.querySelector('#hud-minimap') as HTMLElement | null;
    if (minimapEl) {
      minimapEl.classList.toggle('tutorial-minimap-highlight', Boolean(step?.highlightMinimap));
    }

    if (!step) {
      if (this.lastRenderSignature !== 'hidden') {
        this.lastRenderSignature = 'hidden';
        this.panelEl.style.display = 'none';
        this.panelEl.innerHTML = '';
      }
      return;
    }

    const idx = tutorial.getStepIndex();
    const total = tutorial.getTotalSteps();
    const sig = `${idx}:${step.id}:${device}:${step.title}:${step.description}`;
    if (sig === this.lastRenderSignature) return;
    this.lastRenderSignature = sig;
    this.panelEl.style.display = '';
    this.renderStepCard(step, idx, total, device, tutorial.config.nextMapId ?? 'shibuya');
  }

  /**
   * ステップ達成時の視覚エフェクト（リング / 紙吹雪 / フラッシュ＋CLEARバナー）を再生する
   * @param ev ステップ達成イベント
   */
  playSuccessEffect(ev: TutorialStepClearEvent): void {
    if (ev.effect === 'none') return;
    if (this.effectTimerId !== null) {
      window.clearTimeout(this.effectTimerId);
      this.effectTimerId = null;
    }

    const confettiHtml =
      ev.effect === 'confetti'
        ? Array.from({ length: 14 }, (_, i) => {
            const hue = (i * 27) % 360;
            const left = 12 + ((i * 67) % 76);
            const delay = (i % 5) * 0.06;
            return `<span class="tutorial-confetti" style="left:${left}%;background:hsl(${hue},90%,60%);animation-delay:${delay}s"></span>`;
          }).join('')
        : '';

    this.effectEl.innerHTML =
      `<div class="tutorial-effect-burst tutorial-effect-${ev.effect}">` +
      confettiHtml +
      `<div class="tutorial-clear-banner">✨ ${escapeHtml(ev.message)}</div>` +
      `</div>`;

    this.effectTimerId = window.setTimeout(() => {
      this.effectEl.innerHTML = '';
      this.effectTimerId = null;
    }, SUCCESS_EFFECT_DURATION_MS);
  }

  /**
   * DOM 要素とタイマーを解放する
   * @param hudLayer ミニマップ強調解除対象の親 HUD レイヤー
   */
  dispose(hudLayer?: HTMLElement | null): void {
    if (this.effectTimerId !== null) {
      window.clearTimeout(this.effectTimerId);
      this.effectTimerId = null;
    }
    hudLayer?.querySelector('#hud-minimap')?.classList.remove('tutorial-minimap-highlight');
    this.root.remove();
  }

  /**
   * 現在ステップの案内カード（またはラップアップ画面）を描画する
   * @param step 現在ステップ
   * @param idx 0 始まりステップ番号
   * @param total 総ステップ数
   * @param device 入力デバイス種別
   * @param nextMapId 次ステージのマップ ID
   */
  private renderStepCard(
    step: TutorialStep,
    idx: number,
    total: number,
    device: GlyphInputDevice,
    nextMapId: string,
  ): void {
    const pct = Math.round(((idx + 1) / Math.max(1, total)) * 100);
    const isGamepadJumpBind = Boolean(step.bindGamepadJump && device === 'gamepad');
    const descHtml = isGamepadJumpBind
      ? `コントローラ右の 4 ボタンのうち ${renderGamepadBottomButtonGlyphHtml()} を押してジャンプしよう！（押したボタンをジャンプに設定します）`
      : renderTutorialDescriptionHtml(step.description, device);
    const glyphBarHtml = step.detectControlMode
      ? renderThreeMoveModesHtml()
      : isGamepadJumpBind
        ? `<div class="ctrl-glyph-chip"><span class="ctrl-glyph-chip-label">ジャンプ</span>${renderGamepadBottomButtonGlyphHtml()}</div>`
        : renderGlyphBarHtml(step.glyphActions, device);
    const isWrapup = step.objective === 'confirm';

    const minimapHint = step.highlightMinimap
      ? `<div class="tutorial-minimap-callout">🗺️ 左下のミニマップに注目！ ★ が目的地の位置です</div>`
      : '';

    const wrapupSummary = isWrapup
      ? `<div class="tutorial-wrapup-grid">${WRAPUP_GLYPH_ACTIONS.map(
          (act) =>
            `<div class="tutorial-wrapup-item"><span>${GLYPH_ACTION_LABELS[act]}</span>${renderGlyphActionHtml(act, device)}</div>`,
        ).join('')}</div>` +
        `<div class="tutorial-wrapup-actions">` +
        `<button id="btn-tutorial-next-stage" class="btn btn-primary" type="button">🚗 次のステージへ進む</button>` +
        `<button id="btn-tutorial-title" class="btn" type="button">🏠 タイトルへ戻る</button>` +
        `</div>`
      : '';

    this.panelEl.classList.toggle('tutorial-panel-wrapup', isWrapup);
    this.panelEl.innerHTML =
      `<div class="tutorial-header">` +
      `<span class="tutorial-badge">TUTORIAL ${idx + 1} / ${total}</span>` +
      `<div class="tutorial-progress"><div class="tutorial-progress-fill" style="width:${pct}%"></div></div>` +
      `</div>` +
      `<div class="tutorial-title">${escapeHtml(step.title)}</div>` +
      `<div class="tutorial-desc">${descHtml}</div>` +
      (glyphBarHtml ? `<div class="tutorial-glyph-bar">${glyphBarHtml}</div>` : '') +
      minimapHint +
      wrapupSummary;

    if (isWrapup) {
      this.panelEl.querySelector('#btn-tutorial-next-stage')?.addEventListener('click', () => {
        this.callbacks.onNextStage(nextMapId);
      });
      this.panelEl.querySelector('#btn-tutorial-title')?.addEventListener('click', () => {
        this.callbacks.onReturnToTitle();
      });
    }
  }
}

/**
 * HTML 特殊文字をエスケープする
 * @param text 生文字列
 * @returns エスケープ済み文字列
 */
function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
