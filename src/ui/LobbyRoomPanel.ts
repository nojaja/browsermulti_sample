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

  setParticipants(participants: LobbyParticipant[]): void {
    this.participants = [...participants];
    this.renderParticipants();
  }

  getParticipants(): LobbyParticipant[] {
    return [...this.participants];
  }

  addChatMessage(msg: LobbyChatMessage): void {
    this.messages.push(msg);
    if (this.messages.length > 50) {
      this.messages.shift();
    }
    this.renderMessages();
  }

  addSystemMessage(text: string): void {
    this.addChatMessage({
      senderId: 'system',
      senderName: 'システム',
      colorHex: '#22c55e',
      text,
      isSystem: true,
    });
  }

  getMessages(): LobbyChatMessage[] {
    return [...this.messages];
  }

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
