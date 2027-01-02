// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { escapeHtml, LobbyRoomPanel } from '../../../src/game-app/ui/LobbyRoomPanel';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ロビーの参加者とチャット', () => {
  it('特殊文字は何度出てきてもすべて置き換える', () => {
    expect(escapeHtml('&&<<>>""')).toBe('&amp;&amp;&lt;&lt;&gt;&gt;&quot;&quot;');
  });

  it('役割の名前・区切り・空のときの案内を表示する', () => {
    const root = document.createElement('div');
    const panel = new LobbyRoomPanel();
    panel.mount(root, vi.fn());
    const log = root.querySelector('#lobby-chat-log') as HTMLElement;
    const list = root.querySelector('#lobby-participants') as HTMLElement;
    expect(log.textContent).toBe('チャットメッセージはまだありません');
    panel.setParticipants([
      { id: 'h', name: 'H', colorIndex: 0, role: 'host' },
      { id: 'g', name: 'G', colorIndex: 1, role: 'guest' },
    ]);
    expect(list.textContent?.replace(/\s+/g, ' ').trim()).toBe('H ホスト G ゲスト');
    panel.addSystemMessage('入室');
    panel.addSystemMessage('退室');
    expect(log.textContent).toBe('[システム] 入室[システム] 退室');
    expect(panel.getMessages()[0]).toEqual({
      senderId: 'system',
      senderName: 'システム',
      colorHex: '#22c55e',
      text: '入室',
      isSystem: true,
    });
  });
});
