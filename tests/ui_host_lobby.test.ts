// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../src/app/GameApp';
import { type HostLobbySettings, StorageService } from '../src/app/StorageService';
import {
  buildLobbyOverlayHtml,
  handleGuestHostDisconnected,
  type LobbyScreenContext,
  readBaseSetupValues,
  readHostLobbySettings,
  renderLobbyInviteCard,
} from '../src/app/screens/LobbyScreens';
import { buildSettingsHtml } from '../src/app/screens/SettingsAndResultScreens';
import type { LobbyRoomPanel } from '../src/ui/LobbyRoomPanel';

const APP_SOURCE_PATHS = [
  'src/app/GameApp.ts',
  'src/app/MatchHudUpdater.ts',
  'src/app/screens/LobbyScreens.ts',
  'src/app/screens/SettingsAndResultScreens.ts',
  'src/app/MatchNetBridge.ts',
];

/**
 * アプリケーション層の関連ソースを連結して読み込む（仕様準拠検査用）
 * @returns 連結済みソースコード文字列
 */
function readAppSources(): string {
  return APP_SOURCE_PATHS.map((p) => readFileSync(resolve(process.cwd(), p), 'utf8')).join('\n');
}
const APP_ROOT_HTML = '<div id="app"></div>';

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
    const src = readAppSources();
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

    // 操作方式・モバイル操作の即時反映
    expect(src).toContain("addEventListener('change'");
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
      const app = new GameApp(document.getElementById('app')!) as unknown as {
        buildLobbyScreenContext: () => LobbyScreenContext;
        buildKeyControlsHelpHtml: () => string;
      };
      const ov = document.createElement('div');
      ov.innerHTML = buildLobbyOverlayHtml(host, initial, 'Host', app.buildKeyControlsHelpHtml());
      const sel = ov.querySelector('#sel-start-time') as HTMLSelectElement | null;
      expect(sel).not.toBeNull();
      expect(sel!.closest('.field')!.querySelector('label')!.textContent).toBe('開始時間');
      expect(Array.from(sel!.options).map((o) => o.value)).toEqual(['none', 'morning', 'noon', 'night']);
      expect(sel!.value).toBe('night');
      sel!.value = 'morning';
      expect(readBaseSetupValues(ov as HTMLDivElement).startTime).toBe('morning');
      if (host)
        expect(readHostLobbySettings(ov as HTMLDivElement, app.buildLobbyScreenContext()).startTime).toBe('morning');
    });

    it('保存値が無ければ「なし（昼固定）」を選ぶ', () => {
      const app = new GameApp(document.getElementById('app')!) as unknown as {
        buildKeyControlsHelpHtml: () => string;
      };
      const ov = document.createElement('div');
      ov.innerHTML = buildLobbyOverlayHtml(
        false,
        { ...initial, startTime: undefined },
        'Host',
        app.buildKeyControlsHelpHtml(),
      );
      expect((ov.querySelector('#sel-start-time') as HTMLSelectElement).value).toBe('none');
    });

    it('ゲーム中の設定画面には開始時間を置かず、試合の設定（MatchConfig.startTime）でゲストへ送る', () => {
      const html = buildSettingsHtml(new StorageService().loadSettings());
      expect(html).not.toContain('開始時間');
      expect(html).not.toContain('sel-start');
      const src = readAppSources();
      expect(src).toContain('maxWantedLevel: 4, startTime }');
      expect(src).toContain('this.matchStartTime = config.startTime');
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
      const src = readAppSources();
      expect(src).not.toContain('btn-gen-invite');
      expect(src).not.toContain('新しいルームIDを生成');
      expect(src).toContain('ルームを解散');
      expect(src).toContain('タイトルへ戻る');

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

  describe('ゲスト参加画面のマスク・既接続/切断制御とソロリザルト画面', () => {
    beforeEach(() => {
      document.body.innerHTML = APP_ROOT_HTML;
    });

    afterEach(() => {
      vi.restoreAllMocks();
      document.body.innerHTML = '';
    });

    it('既接続時はルームIDが*マスク表示・表示ボタンで解除でき、ルームに参加ボタンは非表示になる', () => {
      const container = document.getElementById('app')!;
      const app = new GameApp(container);
      (
        app as unknown as { showGuestJoinScreen: (prefillRoomId: string, alreadyConnected?: boolean) => void }
      ).showGuestJoinScreen('K7M2P9', true);

      const roomInput = container.querySelector('#inp-room-id') as HTMLInputElement;
      const toggleBtn = container.querySelector('#btn-toggle-join-room-id') as HTMLButtonElement | null;
      const joinBtn = container.querySelector('#btn-join-room') as HTMLButtonElement;

      expect(toggleBtn).not.toBeNull();
      expect(roomInput.value).toBe('******');
      expect(roomInput.readOnly).toBe(true);
      expect(joinBtn.hidden).toBe(true);

      toggleBtn!.click();
      expect(roomInput.value).toBe('K7M2P9');
      toggleBtn!.click();
      expect(roomInput.value).toBe('******');
    });

    it('ホスト切断時はロビーチャットにも切断メッセージを出力し、ルームに参加ボタンとID入力を再有効化する', () => {
      const container = document.getElementById('app')!;
      const app = new GameApp(container);
      const internal = app as unknown as {
        showGuestJoinScreen: (prefillRoomId: string, alreadyConnected?: boolean) => void;
        buildLobbyScreenContext: () => LobbyScreenContext;
        lobbyPanel: LobbyRoomPanel | null;
      };

      internal.showGuestJoinScreen('K7M2P9', true);
      const statusEl = container.querySelector('#join-status') as HTMLDivElement;
      const joinBtn = container.querySelector('#btn-join-room') as HTMLButtonElement;
      const roomInput = container.querySelector('#inp-room-id') as HTMLInputElement;
      expect(joinBtn.hidden).toBe(true);

      handleGuestHostDisconnected(
        internal.buildLobbyScreenContext(),
        internal.lobbyPanel!,
        statusEl,
        joinBtn,
        roomInput,
      );

      expect(statusEl.textContent).toContain('ホストから切断されました');
      const msgs = internal.lobbyPanel!.getMessages();
      expect(msgs.some((m) => m.text.includes('ホストから切断されました'))).toBe(true);
      expect(joinBtn.hidden).toBe(false);
      expect(roomInput.readOnly).toBe(false);
    });

    it('ひとりで遊ぶのリザルト画面は「ロビーに戻る」ボタンと自動開始カウントダウンを表示・実行しない', async () => {
      const { WorldState } = await import('../src/game/WorldState');
      const container = document.getElementById('app')!;
      const app = new GameApp(container);
      const world = new WorldState({
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 50000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      });
      world.addPlayer('p1', 'Player1', false);

      const internal = app as unknown as {
        world: InstanceType<typeof WorldState> | null;
        localPlayerId: string;
        isMultiplayerHost: boolean;
        isGuest: boolean;
        resultAutoTimerId: number | null;
        showResultScreen: () => void;
      };
      internal.world = world;
      internal.localPlayerId = 'p1';
      internal.isMultiplayerHost = false;
      internal.isGuest = false;

      internal.showResultScreen();

      expect(container.querySelector('#btn-lobby')).toBeNull();
      expect(container.querySelector('#result-auto-countdown')).toBeNull();
      expect(internal.resultAutoTimerId).toBeNull();
      expect(container.querySelector('#btn-again')).not.toBeNull();
      expect(container.querySelector('#btn-quit')).not.toBeNull();
    });
  });
});
