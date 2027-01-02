// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { PLAYER_COLORS } from '../../../src/game-app/game/constants';
import { LobbyRoomPanel } from '../../../src/game-app/ui/LobbyRoomPanel';

describe('LobbyRoomPanel (ホストロビー・ルーム参加画面の参加者一覧＆チャット)', () => {
  it('参加プレイヤー一覧を表示・更新できる（ホストロビー設定画面）', () => {
    const container = document.createElement('div');
    const panel = new LobbyRoomPanel();
    panel.mount(container, () => {});

    panel.setParticipants([
      { id: 'p1', name: 'HostPlayer', colorIndex: 0, role: 'host' },
      { id: 'guest_1', name: 'GuestAlpha', colorIndex: 1, role: 'guest' },
    ]);

    const listEl = container.querySelector('#lobby-participants');
    expect(listEl).not.toBeNull();
    expect(listEl!.textContent).toContain('HostPlayer');
    expect(listEl!.textContent).toContain('GuestAlpha');
    expect(listEl!.textContent).toContain('ホスト');
    expect(listEl!.textContent).toContain('ゲスト');
    expect(container.textContent).toContain('2');
  });

  it('接続成功システムメッセージの表示と、チャットメッセージの送受信ができる（ルームに参加画面）', () => {
    const container = document.createElement('div');
    const sentTexts: string[] = [];
    const panel = new LobbyRoomPanel();
    panel.mount(container, (text) => sentTexts.push(text));

    // 接続成功時のシステムメッセージ表示
    panel.addSystemMessage('ホストとの接続に成功しました！');
    const logEl = container.querySelector('#lobby-chat-log')!;
    expect(logEl.textContent).toContain('ホストとの接続に成功しました！');

    // チャット入力欄からメッセージ送信
    const input = container.querySelector('#lobby-chat-input') as HTMLInputElement;
    const sendBtn = container.querySelector('#lobby-chat-send') as HTMLButtonElement;
    expect(input).not.toBeNull();
    expect(sendBtn).not.toBeNull();

    input.value = 'よろしくお願いします！';
    sendBtn.click();
    expect(sentTexts).toEqual(['よろしくお願いします！']);
    expect(input.value).toBe('');

    // 空白のみは送信されない
    input.value = '   ';
    sendBtn.click();
    expect(sentTexts).toHaveLength(1);

    // 受信したチャットメッセージがログに表示される
    panel.addChatMessage({
      senderId: 'p1',
      senderName: 'HostPlayer',
      colorHex: '#22c55e',
      text: 'ようこそ！',
    });
    expect(logEl.textContent).toContain('HostPlayer');
    expect(logEl.textContent).toContain('ようこそ！');
  });

  it('Enterキーでもチャット送信でき、送信後も入力欄の再描画でメッセージが消えない', () => {
    const container = document.createElement('div');
    const onSend = vi.fn();
    const panel = new LobbyRoomPanel();
    panel.mount(container, onSend);

    const input = container.querySelector('#lobby-chat-input') as HTMLInputElement;
    input.value = '  準備OK  ';
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    expect(input.dispatchEvent(space)).toBe(true);
    expect(onSend).not.toHaveBeenCalled();

    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    expect(input.dispatchEvent(enter)).toBe(false);

    expect(onSend).toHaveBeenCalledWith('準備OK');
    expect(input.value).toBe('');
  });

  it('ホスト画面で onKick を指定するとゲストにのみキックボタンが表示されクリックで発火する', () => {
    const container = document.createElement('div');
    const kicked: string[] = [];
    const panel = new LobbyRoomPanel();
    panel.mount(container, () => {}, {
      /**
       * キックボタン押下時コールバック
       *
       * キック対象のプレイヤー ID をテスト検証用配列へ記録する。
       * ホスト画面のキック操作発火をテストで検証するために定義。
       * @param id - キック対象のプレイヤー ID
       * @returns 記録後の配列長
       */
      onKick: (id) => kicked.push(id),
    });

    panel.setParticipants([
      { id: 'p1', name: 'HostPlayer', colorIndex: 0, role: 'host' },
      { id: 'guest_1', name: 'GuestAlpha', colorIndex: 1, role: 'guest' },
      { id: 'guest_2', name: 'GuestBeta', colorIndex: 2, role: 'guest' },
    ]);

    const kickBtns = container.querySelectorAll('.lobby-kick-btn');
    expect(kickBtns).toHaveLength(2);
    expect(container.querySelector('[data-kick-id="p1"]')).toBeNull();

    const g1Btn = container.querySelector('[data-kick-id="guest_1"]') as HTMLButtonElement;
    expect(g1Btn).not.toBeNull();
    g1Btn.click();
    expect(kicked).toEqual(['guest_1']);
  });

  it('マウント時に保持済みの参加者を描き、名前の特殊文字とゲストの色を表示する', () => {
    const container = document.createElement('div');
    const panel = new LobbyRoomPanel();
    const name = 'A &amp; <em>"Guest"</em>';
    const guest = { id: 'guest', name, colorIndex: PLAYER_COLORS.length + 1, role: 'guest' } as const;
    panel.setParticipants([guest]);
    panel.mount(container, vi.fn());

    const list = container.querySelector('#lobby-participants')!;
    expect(container.querySelector('#lobby-participants-title')?.textContent).toBe('参加プレイヤー (1名)');
    expect(list.textContent).toContain(name);
    expect(list.querySelector('em')).toBeNull();
    expect(list.querySelector('.lobby-kick-btn')).toBeNull();
    expect(list.querySelector('.lobby-color-dot')?.getAttribute('style')).toBe(`background:${PLAYER_COLORS[1]}`);
    expect(panel.getParticipants()).toEqual([guest]);
    panel.getParticipants().pop();
    expect(panel.getParticipants()).toEqual([guest]);

    panel.setParticipants([]);
    expect(container.querySelector('#lobby-participants-title')?.textContent).toBe('参加プレイヤー (0名)');
    expect(list.textContent).toBe('接続中のプレイヤーはいません');
  });

  it('最新50件のチャットを古い順に表示し、システム通知を区別して末尾までスクロールする', () => {
    const panel = new LobbyRoomPanel();
    for (let i = 1; i <= 49; i++) {
      panel.addSystemMessage(`通知 ${i}`);
    }
    const text = 'A &amp; <em>"Chat"</em>';
    panel.addChatMessage({ senderId: 'guest', senderName: 'Guest', colorHex: '#facc15', text });
    expect(panel.getMessages()).toHaveLength(50);
    expect(panel.getMessages()[0].text).toBe('通知 1');

    const container = document.createElement('div');
    panel.mount(container, vi.fn());
    const log = container.querySelector('#lobby-chat-log')!;
    expect(log.lastElementChild?.textContent).toBe(`Guest: ${text}`);
    expect(log.lastElementChild?.className).toBe('lobby-chat-line');
    expect(log.querySelector('em')).toBeNull();
    Object.defineProperty(log, 'scrollHeight', { value: 200 });

    panel.addSystemMessage('接続しました');
    expect(log.children).toHaveLength(50);
    expect(log.firstElementChild?.textContent).toBe('[システム] 通知 2');
    expect(log.lastElementChild?.textContent).toBe('[システム] 接続しました');
    expect(log.lastElementChild?.classList.contains('lobby-chat-system')).toBe(true);
    expect(log.scrollTop).toBe(200);
  });
});
