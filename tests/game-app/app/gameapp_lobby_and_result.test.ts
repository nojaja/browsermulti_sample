// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import { handleGuestHostDisconnected, type LobbyScreenContext } from '../../../src/game-app/app/screens/LobbyScreens';
import type { LobbyRoomPanel } from '../../../src/game-app/ui/LobbyRoomPanel';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { disposeTrackedGameApps, trackGameApp } from '../../helpers/app/gameAppTracker';

const APP_ROOT_HTML = '<div id="app"></div>';

// 生成した GameApp を破棄し、window へ登録したリスナーを後続のテスト（別ファイル含む）へ残さない
afterEach(() => disposeTrackedGameApps());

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
    const app = trackGameApp(new GameApp(container));
    (
      gameAppParts<{ showGuestJoinScreen: (prefillRoomId: string, alreadyConnected?: boolean) => void }>(app)).showGuestJoinScreen('K7M2P9', true);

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
    const app = trackGameApp(new GameApp(container));
    const internal = gameAppParts<{
      showGuestJoinScreen: (prefillRoomId: string, alreadyConnected?: boolean) => void;
      buildLobbyScreenContext: () => LobbyScreenContext;
      lobbyPanel: LobbyRoomPanel | null;
    }>(app);

    internal.showGuestJoinScreen('K7M2P9', true);
    const statusEl = container.querySelector('#join-status') as HTMLDivElement;
    const joinBtn = container.querySelector('#btn-join-room') as HTMLButtonElement;
    const roomInput = container.querySelector('#inp-room-id') as HTMLInputElement;
    expect(joinBtn.hidden).toBe(true);

    handleGuestHostDisconnected(internal.buildLobbyScreenContext(), internal.lobbyPanel!, statusEl, joinBtn, roomInput);

    expect(statusEl.textContent).toContain('ホストから切断されました');
    const msgs = internal.lobbyPanel!.getMessages();
    expect(msgs.some((m) => m.text.includes('ホストから切断されました'))).toBe(true);
    expect(joinBtn.hidden).toBe(false);
    expect(roomInput.readOnly).toBe(false);
  });

  it('ひとりで遊ぶのリザルト画面は「ロビーに戻る」ボタンと自動開始カウントダウンを表示・実行しない', async () => {
    const { createMinimalTestWorld } = await import('../../helpers/world/testMapProject');
    const container = document.getElementById('app')!;
    const app = trackGameApp(new GameApp(container));
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'Player1', false);

    const internal = gameAppParts<{
      world: ReturnType<typeof createMinimalTestWorld> | null;
      localPlayerId: string;
      isMultiplayerHost: boolean;
      isGuest: boolean;
      resultAutoTimerId: number | null;
      showResultScreen: () => void;
    }>(app);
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
  it('保持中のリプレイは、それを表示したオーバーレイが消えると破棄される (§2.3)', () => {
    const app = trackGameApp(new GameApp(document.getElementById('app') as HTMLElement));
    const internal = gameAppParts<{
      pendingReplay: unknown;
      holdReplayOnCurrentOverlay(bytes: Uint8Array, fileName: string): void;
      createOverlay(html: string): HTMLDivElement;
    }>(app);
    internal.createOverlay('<p>result</p>');
    internal.holdReplayOnCurrentOverlay(new Uint8Array([1]), 'a.tctreplay');
    expect(internal.pendingReplay).not.toBeNull();
    internal.createOverlay('<p>next</p>');
    expect(internal.pendingReplay).toBeNull();
  });

  it('buildLobbyScreenContext の setState は undefined の項目を上書きしない', () => {
    const app = trackGameApp(new GameApp(document.getElementById('app') as HTMLElement));
    const internal = gameAppParts<{
      activeRoomId: string | null;
      isGuest: boolean;
      buildLobbyScreenContext: () => LobbyScreenContext;
    }>(app);
    internal.activeRoomId = 'ROOM123';
    internal.isGuest = false;

    internal.buildLobbyScreenContext().setState({
      activeRoomId: undefined,
      isGuest: true,
    });

    expect(internal.activeRoomId).toBe('ROOM123');
    expect(internal.isGuest).toBe(true);
  });

  it('録画中のリプレイがある場合はリザルト画面に保存ボタンを表示しクリックでダウンロードする', async () => {
    const { createMinimalTestWorld } = await import('../../helpers/world/testMapProject');
    const container = document.getElementById('app')!;
    const app = trackGameApp(new GameApp(container));
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'Player1', false);

    const internal = gameAppParts<{
      world: ReturnType<typeof createMinimalTestWorld> | null;
      localPlayerId: string;
      replayRecorder: { finish: (now: Date) => unknown } | null;
      pendingReplay: { bytes: Uint8Array; fileName: string } | null;
      showResultScreen: () => void;
    }>(app);
    internal.world = world;
    internal.localPlayerId = 'p1';
    internal.replayRecorder = {
      finish: vi.fn((now: Date) => ({
        version: 1,
        createdAt: now.toISOString(),
        seed: 1,
        config: { mode: 'ffa', durationSec: 120, botCount: 0, startTime: 'noon' },
        players: [],
        frames: [],
      })),
    };

    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-replay');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    internal.showResultScreen();

    const saveBtn = container.querySelector('#btn-replay-download') as HTMLButtonElement | null;
    expect(saveBtn).not.toBeNull();
    expect(internal.pendingReplay).not.toBeNull();

    saveBtn!.click();
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    revokeObjectUrlSpy.mockRestore();
  });
});
