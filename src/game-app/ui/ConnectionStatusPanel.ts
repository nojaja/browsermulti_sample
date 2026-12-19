import type { ConnectionDiagnostics, ConnectionStepStatus, RelayEndpointState } from '../net/ConnectionDiagnostics';
import { escapeHtml } from './LobbyRoomPanel';

const CLS_CONNECTING = 'is-connecting';

/**
 * 処理名: ステップアイコン解決
 * 処理概要: 接続ステップの状態に対応するアイコン文字と CSS クラス名を返す。
 * 実装理由: 進行中・完了・停滞・エラーを直感的に識別できるようにするため。
 * @param status ステップの進行状態
 * @returns アイコン文字と修飾クラス名
 */
function getStepVisual(status: ConnectionStepStatus): { icon: string; cls: string } {
  switch (status) {
    case 'done':
      return { icon: '✓', cls: 'is-done' };
    case 'active':
      return { icon: '…', cls: 'is-active' };
    case 'stalled':
      return { icon: '!', cls: 'is-stalled' };
    case 'error':
      return { icon: '✕', cls: 'is-error' };
    default:
      return { icon: '○', cls: 'is-pending' };
  }
}

/**
 * 処理名: リレー状態表示ラベル取得
 * 処理概要: リレー端点の状態を短い日本語ラベルとクラス名へ変換する。
 * 実装理由: 詳細リスト内でどのリレーが接続済み・失敗かを一目で判別できるようにするため。
 * @param state リレー端点の状態
 * @returns ラベルとクラス名
 */
function getRelayStateVisual(state: RelayEndpointState): { label: string; cls: string } {
  switch (state) {
    case 'open':
      return { label: '接続中', cls: 'is-open' };
    case 'connecting':
      return { label: '試行中', cls: CLS_CONNECTING };
    default:
      return { label: '未接続', cls: 'is-closed' };
  }
}

/**
 * 処理名: パネルトーンクラス解決
 * 処理概要: 診断スナップショットから外枠・状態色の修飾クラスを返す。
 * 実装理由: 正常接続・停滞警告・エラー状態を色で直感的に区別するため。
 * @param diag 最新の通信診断スナップショット
 * @returns CSS 修飾クラス名
 */
function resolvePanelToneClass(diag: ConnectionDiagnostics): string {
  if (diag.stage === 'connected') return 'is-connected';
  if (diag.stage === 'error' || diag.stage === 'disconnected') return 'is-error';
  if (diag.stalledStage) return 'is-stalled';
  return CLS_CONNECTING;
}

/**
 * 処理名: 停滞・エラー案内HTML生成
 * 処理概要: 停滞箇所・原因・対処方法の案内ボックス HTML を生成する。
 * 実装理由: buildConnectionStatusHtml のネストと複雑度を抑え可読性を保つため。
 * @param diag 最新の通信診断スナップショット
 * @param toneClass 状態トーンクラス
 * @returns 案内ボックス HTML（正常時は空文字列）
 */
function buildIssueBoxHtml(diag: ConnectionDiagnostics, toneClass: string): string {
  const hasIssue = Boolean(diag.stalledStage) || diag.stage === 'error' || diag.stage === 'disconnected';
  if (!hasIssue) return '';

  const titleHtml = diag.stalledStage
    ? `<div class="conn-issue-title">⚠ 停滞箇所: ${escapeHtml(diag.stalledStage)}</div>`
    : '';
  const reasonHtml = diag.stalledReason ? `<div class="conn-issue-reason">${escapeHtml(diag.stalledReason)}</div>` : '';
  const adviceItems = diag.advice.map((a) => `<li>${escapeHtml(a)}</li>`).join('');
  const adviceHtml =
    diag.advice.length > 0
      ? `<div class="conn-advice-title">対処方法</div><ul class="conn-advice-list">${adviceItems}</ul>`
      : '';

  return `<div class="conn-issue-box ${toneClass}">${titleHtml}${reasonHtml}${adviceHtml}</div>`;
}

/**
 * 処理名: リレー・ICE詳細HTML生成
 * 処理概要: 公開リレー一覧とピア ICE 状態一覧の HTML を生成する。
 * 実装理由: ネストしたテンプレートリテラルを避けて保守性を高めるため。
 * @param diag 最新の通信診断スナップショット
 * @returns 詳細コンテンツ HTML
 */
function buildDetailsBodyHtml(diag: ConnectionDiagnostics): string {
  const relayItems = diag.relaySummary.urls
    .map((item) => {
      const v = getRelayStateVisual(item.state);
      return `<li class="conn-relay-item"><span class="conn-relay-url">${escapeHtml(item.url)}</span><span class="conn-relay-badge ${v.cls}">${v.label}</span></li>`;
    })
    .join('');
  const relayListHtml =
    diag.relaySummary.urls.length > 0
      ? relayItems
      : '<li class="conn-relay-empty">リレーソケット情報はまだありません</li>';

  const iceItems = diag.peerSummary.iceStates
    .map((p) => {
      const cls = p.direct ? 'is-open' : CLS_CONNECTING;
      return `<li class="conn-relay-item"><span class="conn-relay-url">${escapeHtml(p.peerId.slice(0, 12))}</span><span class="conn-relay-badge ${cls}">${escapeHtml(p.iceConnectionState)}</span></li>`;
    })
    .join('');
  const iceSectionHtml =
    diag.peerSummary.iceStates.length > 0
      ? `<div class="conn-sub-title">P2P 接続状態 (ICE)</div><ul class="conn-relay-list">${iceItems}</ul>`
      : '';

  return `<div class="conn-sub-title">公開リレー一覧</div><ul class="conn-relay-list">${relayListHtml}</ul>${iceSectionHtml}`;
}

/**
 * 処理名: 通信診断HTML生成
 * 処理概要: ConnectionDiagnostics スナップショットから通信状況・停滞箇所・対処方法・リレー詳細のHTMLを生成する。
 * 実装理由: ホスト・ゲスト双方の画面で同じ診断UIを安全（エスケープ済み）に描画するため。
 * @param diag 最新の通信診断スナップショット
 * @param detailsOpen 詳細（リレーURL一覧・ICE状態）の折りたたみ開閉状態
 * @returns 診断パネルのHTML文字列
 */
export function buildConnectionStatusHtml(diag: ConnectionDiagnostics, detailsOpen = false): string {
  const toneClass = resolvePanelToneClass(diag);
  const relayRatio = diag.relaySummary.total > 0 ? `${diag.relaySummary.open}/${diag.relaySummary.total}` : '探索中';

  const stepsHtml = diag.steps
    .map((step) => {
      const visual = getStepVisual(step.status);
      const detailHtml = step.detail ? `<span class="conn-step-detail">${escapeHtml(step.detail)}</span>` : '';
      return `<li class="conn-step ${visual.cls}">
        <span class="conn-step-icon">${visual.icon}</span>
        <span class="conn-step-label">${escapeHtml(step.label)}</span>
        ${detailHtml}
      </li>`;
    })
    .join('');

  const issueHtml = buildIssueBoxHtml(diag, toneClass);
  const detailsBodyHtml = buildDetailsBodyHtml(diag);
  const openAttr = detailsOpen ? ' open' : '';

  return `
    <div class="conn-diag-panel ${toneClass}">
      <div class="conn-diag-header">
        <span class="conn-diag-status">${escapeHtml(diag.statusLabel)}</span>
        <span class="conn-diag-meta">リレー ${escapeHtml(relayRatio)} ・ 経過 ${diag.elapsedSec}秒</span>
      </div>
      <ul class="conn-steps">${stepsHtml}</ul>
      ${issueHtml}
      <details class="conn-details"${openAttr}>
        <summary>リレー接続状況・詳細 (${escapeHtml(relayRatio)})</summary>
        <div class="conn-details-body">${detailsBodyHtml}</div>
      </details>
    </div>
  `;
}

/**
 * ホスト・ゲストの接続待機画面に通信状況・停滞箇所・リレー状況・対処方法を表示するパネル
 */
export class ConnectionStatusPanel {
  private container: HTMLElement | null = null;
  private lastDiag: ConnectionDiagnostics | null = null;
  private detailsOpen = false;

  /**
   * 処理名: パネルマウント
   * 処理概要: 指定コンテナに診断パネルを紐付け、既存の診断スナップショットがあれば描画する。
   * 実装理由: ホストロビー・ゲスト参加画面で共通の表示ライフサイクルを扱うため。
   * @param container 描画先の親HTML要素
   */
  mount(container: HTMLElement): void {
    this.container = container;
    if (this.lastDiag) {
      this.render();
    }
  }

  /**
   * 処理名: 診断状態更新
   * 処理概要: 最新の診断スナップショットを保持し、詳細折りたたみ状態を維持したまま再描画する。
   * 実装理由: 1秒ごとの定期更新中にユーザーが開いたリレー詳細が勝手に閉じないようにするため。
   * @param diag 最新の通信診断スナップショット
   */
  update(diag: ConnectionDiagnostics): void {
    this.lastDiag = diag;
    this.render();
  }

  /**
   * 処理名: パネルクリア
   * 処理概要: 表示内容と保持中のスナップショットを消去する。
   * 実装理由: 入力エラーや画面離脱時に古い診断情報が残らないようにするため。
   */
  clear(): void {
    this.lastDiag = null;
    this.detailsOpen = false;
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  /**
   * 処理名: パネル描画
   * 処理概要: 現在の折りたたみ状態を記録しつつ DOM を更新する。
   * 実装理由: 再描画のたびに `<details>` の開閉状態を引き継ぐため。
   */
  private render(): void {
    if (!this.container || !this.lastDiag) return;
    const prevDetails = this.container.querySelector('.conn-details') as HTMLDetailsElement | null;
    if (prevDetails) {
      this.detailsOpen = prevDetails.open;
    }
    this.container.innerHTML = buildConnectionStatusHtml(this.lastDiag, this.detailsOpen);
    const nextDetails = this.container.querySelector('.conn-details') as HTMLDetailsElement | null;
    nextDetails?.addEventListener('toggle', () => {
      this.detailsOpen = nextDetails.open;
    });
  }
}
