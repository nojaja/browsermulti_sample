import { PLAYER_COLORS } from '../game/constants';

export interface LobbyParticipant {
  id: string;
  name: string;
  colorIndex: number;
  role: 'host' | 'guest';
}

export interface LobbyChatMessage {
  senderId: string;
  senderName: string;
  colorHex: string;
  text: string;
  isSystem?: boolean;
}

/**
 * 処理名: HTMLエスケープ
 * 処理概要: ユーザー入力文字列に含まれるHTML特殊文字を実体参照へ置換する。
 * 実装理由: チャットメッセージやプレイヤー名を介したXSSインジェクションを防止するため。
 * @param text エスケープ対象の文字列
 * @returns エスケープ済みの安全なHTML文字列
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * ホストロビー設定画面・ルーム参加画面で共通利用する参加者一覧＆ロビーチャットパネル
 */
export class LobbyRoomPanel {
  private participants: LobbyParticipant[] = [];
  private messages: LobbyChatMessage[] = [];
  private countEl: HTMLElement | null = null;
  private participantsEl: HTMLElement | null = null;
  private logEl: HTMLElement | null = null;
  private onKick: ((participantId: string) => void) | null = null;

  /**
   * 処理名: パネルマウント
   * 処理概要: 指定コンテナ内に参加者一覧とロビーチャットのHTMLを構築し送信イベントを登録する。
   * 実装理由: ホスト画面・ゲスト画面の双方で共通のロビー通信UIを再利用するため。
   * @param container 描画先の親HTML要素
   * @param onSendChat チャット送信時に呼ばれるコールバック
   * @param options キック機能などのオプション設定
   * @param options.onKick ゲストキックボタン押下時のコールバック
   */
  mount(
    container: HTMLElement,
    onSendChat: (text: string) => void,
    options?: { onKick?: (participantId: string) => void }
  ): void {
    this.onKick = options?.onKick ?? null;
    container.innerHTML = `
      <div class="lobby-comm-panel">
        <div class="lobby-section">
          <div id="lobby-participants-title" class="lobby-section-title">参加プレイヤー (0名)</div>
          <div id="lobby-participants" class="lobby-participants-list"></div>
        </div>
        <div class="lobby-section">
          <div class="lobby-section-title">ロビーチャット</div>
          <div id="lobby-chat-log" class="lobby-chat-log"></div>
          <div class="lobby-chat-form">
            <input id="lobby-chat-input" type="text" maxlength="160" placeholder="メッセージを入力..." />
            <button id="lobby-chat-send" class="btn" type="button">送信</button>
          </div>
        </div>
      </div>
    `;

    this.countEl = container.querySelector('#lobby-participants-title');
    this.participantsEl = container.querySelector('#lobby-participants');
    this.logEl = container.querySelector('#lobby-chat-log');

    const input = container.querySelector('#lobby-chat-input') as HTMLInputElement;
    const sendBtn = container.querySelector('#lobby-chat-send') as HTMLButtonElement;

    /**
     * 処理名: チャット送信処理
     * 処理概要: 入力欄のテキストをトリムし、空でなければ入力欄をクリアして送信コールバックを実行する。
     * 実装理由: 送信ボタンクリックとEnterキー押下で共通の送信ロジックを実行するため。
     */
    const submit = () => {
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      onSendChat(text);
    };

    sendBtn.addEventListener('click', submit);
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        submit();
      }
    });

    this.renderParticipants();
    this.renderMessages();
  }

  /**
   * 処理名: 参加者一覧設定
   * 処理概要: 最新の参加者リストを保持しDOM表示を再描画する。
   * 実装理由: プレイヤーの入退出や名前変更をUIへ即座に反映するため。
   * @param participants 参加プレイヤー情報の配列
   */
  setParticipants(participants: LobbyParticipant[]): void {
    this.participants = [...participants];
    this.renderParticipants();
  }

  /**
   * 処理名: 参加者一覧取得
   * 処理概要: 現在保持している参加者リストのコピーを返す。
   * 実装理由: 外部から内部配列を直接変更されるのを防ぎつつ状態を参照可能にするため。
   * @returns 参加プレイヤー情報の配列
   */
  getParticipants(): LobbyParticipant[] {
    return [...this.participants];
  }

  /**
   * 処理名: チャットメッセージ追加
   * 処理概要: メッセージを履歴末尾に追加し（最大50件）、ログ表示を更新する。
   * 実装理由: 受信または送信したロビーチャットを古い順に保持・表示するため。
   * @param msg 追加するチャットメッセージ
   */
  addChatMessage(msg: LobbyChatMessage): void {
    this.messages.push(msg);
    if (this.messages.length > 50) {
      this.messages.shift();
    }
    this.renderMessages();
  }

  /**
   * 処理名: システムメッセージ追加
   * 処理概要: システム通知用のフォーマットでチャットメッセージを追加する。
   * 実装理由: 接続完了や入退出などのシステムイベントをチャットログ上で視認しやすくするため。
   * @param text 表示するシステム通知テキスト
   */
  addSystemMessage(text: string): void {
    this.addChatMessage({
      senderId: 'system',
      senderName: 'システム',
      colorHex: '#22c55e',
      text,
      isSystem: true,
    });
  }

  /**
   * 処理名: チャット履歴取得
   * 処理概要: 現在保持しているチャットメッセージ履歴のコピーを返す。
   * 実装理由: テスト検証や外部参照時に不変性を保って履歴を提供するため。
   * @returns チャットメッセージの配列
   */
  getMessages(): LobbyChatMessage[] {
    return [...this.messages];
  }

  /**
   * 処理名: 参加者一覧描画
   * 処理概要: 参加者数タイトルと各参加者のカラー・ロール・キックボタンをDOMへ描画する。
   * 実装理由: 現在のロビー参加状況とホストのキック操作UIを最新化するため。
   */
  private renderParticipants(): void {
    if (this.countEl) {
      this.countEl.textContent = `参加プレイヤー (${this.participants.length}名)`;
    }
    if (!this.participantsEl) return;
    if (this.participants.length === 0) {
      this.participantsEl.innerHTML = `<div class="lobby-empty">接続中のプレイヤーはいません</div>`;
      return;
    }
    this.participantsEl.innerHTML = this.participants
      .map((p) => {
        const col = PLAYER_COLORS[p.colorIndex % PLAYER_COLORS.length];
        const roleLabel = p.role === 'host' ? 'ホスト' : 'ゲスト';
        const kickBtn =
          this.onKick && p.role === 'guest'
            ? `<button class="lobby-kick-btn" type="button" data-kick-id="${escapeHtml(p.id)}" title="キック">✕</button>`
            : '';
        return `<div class="lobby-participant-item">
          <span class="lobby-color-dot" style="background:${col}"></span>
          <span style="font-weight:700;color:${col}">${escapeHtml(p.name)}</span>
          <span class="lobby-role-badge">${roleLabel}</span>
          ${kickBtn}
        </div>`;
      })
      .join('');
    if (this.onKick) {
      const kickHandler = this.onKick;
      this.participantsEl.querySelectorAll<HTMLButtonElement>('.lobby-kick-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const targetId = btn.dataset.kickId;
          if (targetId) kickHandler(targetId);
        });
      });
    }
  }

  /**
   * 処理名: チャットログ描画
   * 処理概要: メッセージ履歴をエスケープしてチャットログ要素へ描画し最下部へスクロールする。
   * 実装理由: 新着メッセージが常に視界に入るようにしつつ安全なHTML描画を行うため。
   */
  private renderMessages(): void {
    if (!this.logEl) return;
    if (this.messages.length === 0) {
      this.logEl.innerHTML = `<div class="lobby-empty">チャットメッセージはまだありません</div>`;
      return;
    }
    this.logEl.innerHTML = this.messages
      .map((m) =>
        m.isSystem
          ? `<div class="lobby-chat-line lobby-chat-system">[${escapeHtml(m.senderName)}] ${escapeHtml(m.text)}</div>`
          : `<div class="lobby-chat-line"><span style="color:${m.colorHex};font-weight:700">${escapeHtml(m.senderName)}:</span> ${escapeHtml(m.text)}</div>`
      )
      .join('');
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }
}
