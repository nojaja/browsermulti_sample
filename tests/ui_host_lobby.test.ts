import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GameApp } from '../src/app/GameApp';

describe('ホスト設定永続化・再戦時ホストロビー遷移・参照モード表示', () => {
  it('styles.css の .hud-spectate-banner に視認性向上のための白縁 text-shadow が設定されている', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/ui/styles.css'), 'utf8');
    expect(css).toContain('.hud-spectate-banner');
    const blockMatch = css.match(/\.hud-spectate-banner\s*\{[\s\S]*?\}/);
    expect(blockMatch).not.toBeNull();
    expect(blockMatch![0]).toContain('text-shadow');
    expect(blockMatch![0]).toContain('#ffffff');
  });

  it('GameApp.ts のリザルト画面・ロビーUI・テキスト入力・スマホ縦画面90度回転表示が新仕様に準拠している', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/app/GameApp.ts'), 'utf8');
    const css = readFileSync(resolve(process.cwd(), 'src/ui/styles.css'), 'utf8');

    // 名前変更ボタンを廃止し、フォーカスアウト (blur) で反映
    expect(src).not.toContain('btn-host-rename');
    expect(src).not.toContain('btn-guest-rename');
    expect(src).toContain("addEventListener('blur'");

    // テキストボックス内での矢印キー保護
    expect(src).toContain('isTextInputElement');

    // マッチ設定・ルーム参加画面のキー操作説明
    expect(src).toContain('buildKeyControlsHelpHtml');

    // スマホ縦画面時は横表示強制オーバーレイを出さず、90度回転表示にする
    expect(src).not.toContain('orientation-lock-overlay');
    expect(css).not.toContain('orientation-lock-overlay');
    expect(src).toContain('is-portrait-rotated');
    expect(css).toContain('is-portrait-rotated');

    // リザルト画面: ホスト3ボタン + 1分タイムアウト、ゲスト2ボタン
    expect(src).toContain('btn-again');
    expect(src).toContain('btn-lobby');
    expect(src).toContain('btn-quit');
    expect(src).toContain('return_to_lobby');
    expect(src).toContain('60');
    expect(src).toContain('hud-spectate-banner');
    expect(src).toContain('loadHostLobbySettings');
    expect(src).toContain('saveHostLobbySettings');

    // ポーズメニューから設定画面を開ける & Escキー開閉 & BGM/SE個別音量スライダー
    expect(src).toContain('btn-pause-settings');
    expect(src).toContain("e.code === 'Escape'");
    expect(src).toContain('inp-bgm-vol');
    expect(src).toContain('inp-se-vol');
    expect(src).toContain('setBgmVolume');
    expect(src).toContain('setSeVolume');

    // 時間帯ライティング・操作方式・モバイル操作の即時反映
    expect(src).toContain('applyTimeOfDay');
    expect(src).toContain("addEventListener('change'");
  });

  describe('招待カードUIのデフォルト非表示(***)・ボタン横並び・戻るボタン文言変更', () => {
    beforeEach(() => {
      document.body.innerHTML = '<div id="app"></div>';
    });

    afterEach(() => {
      vi.restoreAllMocks();
      document.body.innerHTML = '';
    });

    it('ルームIDは***固定表示＋横に表示ボタン、下にIDコピー/URLコピー/QRコードが並び、新しいルームID生成ボタンが削除されている', async () => {
      const src = readFileSync(resolve(process.cwd(), 'src/app/GameApp.ts'), 'utf8');
      expect(src).not.toContain('btn-gen-invite');
      expect(src).not.toContain('新しいルームIDを生成');
      expect(src).toContain('ルームを解散');
      expect(src).toContain('タイトルへ戻る');

      const container = document.getElementById('app')!;
      const app = new GameApp(container);
      const out = document.createElement('div');
      document.body.appendChild(out);

      const writeTextSpy = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: writeTextSpy },
      });

      (
        app as unknown as {
          renderLobbyInviteCard: (el: HTMLDivElement, roomId: string, url: string, qrDataUrl: string) => void;
        }
      ).renderLobbyInviteCard(out, 'K7M2P9', 'https://example.com/#room=K7M2P9', 'data:image/png;base64,AAA');

      // 1. ルームIDは固定表示でデフォルト '***'、横に表示ボタンがある
      const roomIdInput = out.querySelector('#inp-room-id-out') as HTMLInputElement | null;
      const toggleRoomBtn = out.querySelector('#btn-toggle-room-id') as HTMLButtonElement | null;
      expect(roomIdInput).not.toBeNull();
      expect(toggleRoomBtn).not.toBeNull();
      expect(roomIdInput!.hidden).toBe(false);
      expect(roomIdInput!.value).toBe('***');
      expect(roomIdInput!.nextElementSibling).toBe(toggleRoomBtn);

      toggleRoomBtn!.click();
      expect(roomIdInput!.value).toBe('K7M2P9');
      toggleRoomBtn!.click();
      expect(roomIdInput!.value).toBe('***');

      // 2. IDコピー・URLコピー・QRコードのボタンが同じ行に並んで表示され、QRコードはデフォルト非表示
      const copyRoomBtn = out.querySelector('#btn-copy-room-id') as HTMLButtonElement | null;
      const copyInviteBtn = out.querySelector('#btn-copy-invite') as HTMLButtonElement | null;
      const toggleQrBtn = out.querySelector('#btn-toggle-qr') as HTMLButtonElement | null;
      const qrBox = out.querySelector('.qr-box') as HTMLElement | null;
      expect(copyRoomBtn).not.toBeNull();
      expect(copyInviteBtn).not.toBeNull();
      expect(toggleQrBtn).not.toBeNull();
      expect(qrBox).not.toBeNull();
      expect(copyRoomBtn!.parentElement).toBe(copyInviteBtn!.parentElement);
      expect(copyInviteBtn!.parentElement).toBe(toggleQrBtn!.parentElement);
      expect(qrBox!.hidden).toBe(true);

      toggleQrBtn!.click();
      expect(qrBox!.hidden).toBe(false);
      toggleQrBtn!.click();
      expect(qrBox!.hidden).toBe(true);

      // 3. 招待URL表示欄は存在せず、IDコピー・URLコピーが正しい文字列をコピーする
      expect(out.querySelector('#inp-invite-url')).toBeNull();
      copyRoomBtn!.click();
      copyInviteBtn!.click();
      await Promise.resolve();
      expect(writeTextSpy).toHaveBeenCalledWith('K7M2P9');
      expect(writeTextSpy).toHaveBeenCalledWith('https://example.com/#room=K7M2P9');
    });
  });
});
