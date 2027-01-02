// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MatchHudUpdaterSource from '../../../../src/game-app/app/MatchHudUpdater.ts?raw';
import MatchNetBridgeSource from '../../../../src/game-app/app/MatchNetBridge.ts?raw';
import GuestLobbySource from '../../../../src/game-app/app/screens/GuestLobby.ts?raw';
import { readHostLobbySettings, renderLobbyInviteCard } from '../../../../src/game-app/app/screens/HostLobby';
import HostLobbySource from '../../../../src/game-app/app/screens/HostLobby.ts?raw';
import { buildLobbyOverlayHtml, readBaseSetupValues } from '../../../../src/game-app/app/screens/LobbyForm';
import LobbyFormSource from '../../../../src/game-app/app/screens/LobbyForm.ts?raw';
import LobbyScreensSource from '../../../../src/game-app/app/screens/LobbyScreens.ts?raw';
import { buildSettingsHtml } from '../../../../src/game-app/app/screens/SettingsAndResultScreens';
import SettingsAndResultScreensSource from '../../../../src/game-app/app/screens/SettingsAndResultScreens.ts?raw';
import { type HostLobbySettings, StorageService } from '../../../../src/game-app/app/StorageService';
import { checkWiring } from '../../../helpers/app/checkWiring';
import { gameSources } from '../../../helpers/app/gameAppSource';
const css = readFileSync('src/game-app/ui/styles.css', 'utf8');

const sources = [
  ...gameSources,
  MatchHudUpdaterSource,
  LobbyScreensSource,
  HostLobbySource,
  GuestLobbySource,
  LobbyFormSource,
  SettingsAndResultScreensSource,
  MatchNetBridgeSource,
];
const APP_ROOT_HTML = '<div id="app"></div>';

describe('ホスト設定永続化・再戦時ホストロビー遷移・参照モード表示', () => {
  it('styles.css の .hud-spectate-banner に視認性向上のための白縁 text-shadow が設定されている', () => {
    checkWiring(css, '.hud-spectate-banner', true, 'css');
    const blockMatch = css.match(/\.hud-spectate-banner\s*\{[\s\S]*?\}/);
    expect(blockMatch).not.toBeNull();
    expect(blockMatch![0]).toContain('text-shadow');
    expect(blockMatch![0]).toContain('#ffffff');
  });

  it('廃止した名前変更ボタンと横表示の強制オーバーレイを置かない', () => {
    // 名前はフォーカスアウトで反映するので、変更ボタンは置かない
    checkWiring(sources, 'btn-host-rename', false, 'src');
    checkWiring(sources, 'btn-guest-rename', false, 'src');

    // スマホ縦画面時は横表示強制オーバーレイを出さず、90度回転表示にする
    checkWiring(sources, 'orientation-lock-overlay', false, 'src');
    checkWiring(css, 'orientation-lock-overlay', false, 'css');
    checkWiring(css, 'is-portrait-rotated', true, 'css');
  });

  describe('開始時間はマッチ設定・ホストロビー設定に置く（visual_update_daytime_tokyo_spec §10.1）', () => {
    beforeEach(() => {
      document.body.innerHTML = APP_ROOT_HTML;
    });

    afterEach(() => {
      document.body.innerHTML = '';
    });

    const initial: HostLobbySettings = {
      mapId: 'shibuya',
      mode: 'points',
      botCount: 2,
      timeLimitSec: 300,
      copsEnabled: true,
      targetValue: 50000,
      maxGuests: 5,
      hostSpectator: false,
      allowMidGameJoin: false,
      startTime: 'night',
    };

    it.each([false, true])('ホスト=%s の画面に 朝・昼・夜・なし の「開始時間」があり、保存値を選ぶ', (host) => {
      const ov = document.createElement('div');
      ov.innerHTML = buildLobbyOverlayHtml(host, initial, 'Host', '');
      const sel = ov.querySelector('#sel-start-time') as HTMLSelectElement | null;
      expect(sel).not.toBeNull();
      expect(sel!.closest('.field')!.querySelector('label')!.textContent).toBe('開始時間');
      expect(Array.from(sel!.options).map((o) => o.value)).toEqual(['none', 'morning', 'noon', 'night']);
      expect(sel!.value).toBe('night');
      sel!.value = 'morning';
      expect(readBaseSetupValues(ov).startTime).toBe('morning');
      if (host) expect(readHostLobbySettings(ov, { setState: vi.fn() }).startTime).toBe('morning');
    });

    it('保存値が無ければ「なし（昼固定）」を選ぶ', () => {
      const ov = document.createElement('div');
      ov.innerHTML = buildLobbyOverlayHtml(false, { ...initial, startTime: undefined }, 'Host', '');
      expect((ov.querySelector('#sel-start-time') as HTMLSelectElement).value).toBe('none');
    });

    it('ゲーム中の設定画面には開始時間を置かない', () => {
      const html = buildSettingsHtml(new StorageService().loadSettings());
      expect(html).not.toContain('開始時間');
      expect(html).not.toContain('sel-start');
    });
  });

  describe('招待カードUIのデフォルト非表示(***)・ボタン横並び・戻るボタン文言変更', () => {
    beforeEach(() => {
      document.body.innerHTML = APP_ROOT_HTML;
    });

    afterEach(() => {
      vi.restoreAllMocks();
      document.body.innerHTML = '';
    });

    it('ルームIDは***固定表示＋横に表示ボタン、下にIDコピー/URLコピー/QRコードが並び、新しいルームID生成ボタンが削除されている', async () => {
      checkWiring(sources, 'btn-gen-invite', false, 'src');
      checkWiring(sources, '新しいルームIDを生成', false, 'src');
      checkWiring(sources, 'ルームを解散', true, 'src');
      checkWiring(sources, 'タイトルへ戻る', true, 'src');

      const out = document.createElement('div');
      document.body.appendChild(out);

      const writeTextSpy = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: writeTextSpy },
      });

      renderLobbyInviteCard(out, 'K7M2P9', 'https://example.com/#room=K7M2P9', 'data:image/png;base64,AAA');

      // 1. ルームIDは固定表示でデフォルト '******'（*マスク）、横に表示ボタンがある
      const roomIdInput = out.querySelector('#inp-room-id-out') as HTMLInputElement | null;
      const toggleRoomBtn = out.querySelector('#btn-toggle-room-id') as HTMLButtonElement | null;
      expect(roomIdInput).not.toBeNull();
      expect(toggleRoomBtn).not.toBeNull();
      expect(roomIdInput!.hidden).toBe(false);
      expect(roomIdInput!.value).toBe('******');
      expect(roomIdInput!.nextElementSibling).toBe(toggleRoomBtn);

      toggleRoomBtn!.click();
      expect(roomIdInput!.value).toBe('K7M2P9');
      toggleRoomBtn!.click();
      expect(roomIdInput!.value).toBe('******');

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
