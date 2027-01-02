import { describe, expect, it, vi } from 'vitest';
import { canUseFreeCamera, isHiddenModeEnabled } from '../../../src/game-app/app/HiddenMode';
import { MatchNetBridge, type MatchNetContext } from '../../../src/game-app/app/MatchNetBridge';
import type { HostSessionEntry } from '../../../src/game-app/app/screens/LobbyScreens';
import type { MatchConfig } from '../../../src/game-app/game/rules/GameRules';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { decodeReplayFile, encodeReplayFile } from '../../../src/game-app/net/ReplayFile';
import { ReplayPlayer } from '../../../src/game-app/net/ReplayPlayer';
import { buildReplayHeaderEvents, type ReplayData, ReplayRecorder } from '../../../src/game-app/net/ReplayRecorder';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

const CONFIG: MatchConfig = testMatchConfig();

describe('隠しモードの判定 (replay_and_free_camera_spec §1)', () => {
  it.each([
    ['?hidden=1', true],
    ['?hidden=true', true],
    ['?hidden=ON', true],
    ['?hidden=%201%20', true],
    ['?seed=3&hidden=1', true],
    ['', false],
    ['?hidden=0', false],
    ['?hidden=', false],
    ['?hiddenx=1', false],
  ])('%s → %s', (search, expected) => {
    expect(isHiddenModeEnabled(search)).toBe(expected);
  });

  it.each([
    [{ hiddenMode: true, isSpectator: true, isReplay: false }, true],
    [{ hiddenMode: true, isSpectator: false, isReplay: true }, true],
    [{ hiddenMode: true, isSpectator: false, isReplay: false }, false],
    [{ hiddenMode: false, isSpectator: true, isReplay: true }, false],
  ])('フリーカメラ利用可否 %j → %s (§4.1)', (state, expected) => {
    expect(canUseFreeCamera(state)).toBe(expected);
  });
});

/**
 * ホスト側ブリッジのコンテキスト（記録付き）
 * @param world ワールド
 * @param hostSessions ホストのゲストセッション
 * @param recorder 記録
 * @returns コンテキスト
 */
function hostContext(world: WorldState, hostSessions: HostSessionEntry[], recorder: ReplayRecorder): MatchNetContext {
  return {
    getWorld: vi.fn(() => world),
    getHostSessions: vi.fn(() => hostSessions),
    getReplayRecorder: vi.fn(() => recorder),
    getLocalPlayerId: vi.fn(() => 'p1'),
    audio: { playPlayerDeathLaugh: vi.fn() },
    getFloatingPool: vi.fn(() => ({ spawn: vi.fn() })),
    getNoticeStack: vi.fn(() => ({ pushCenterNotice: vi.fn(), showVehicleBanner: vi.fn() })),
  } as unknown as MatchNetContext;
}

describe('ホストの同期送信の記録 (MatchNetBridge, §2.2)', () => {
  /**
   * 記録付きのネットブリッジを作る
   * @param hostSessions ホストのゲストセッション
   * @returns ブリッジ・記録・ワールド
   */
  function makeBridge(hostSessions: HostSessionEntry[] = []) {
    const world = new WorldState(CONFIG, { seed: 1 });
    world.addPlayer('p1', 'Host', false);
    world.addPlayer('bot_1', 'Bot-1', true);
    const recorder = new ReplayRecorder('shibuya');
    return { bridge: new MatchNetBridge(hostContext(world, hostSessions, recorder)), recorder, world };
  }

  /**
   * 記録済みイベントの種別一覧
   * @param data リプレイデータ
   * @returns 種別
   */
  function eventTypes(data: ReplayData): string[] {
    return data.frames.filter((f) => f.kind === 'e').map((f) => JSON.parse(f.data as string).type);
  }

  it('ゲストが 0 人でも定期同期（全エンティティのスナップショット・world_sync・レーダー）を記録する', () => {
    const { bridge, recorder } = makeBridge();
    bridge.broadcastPeriodicHostSync(12);
    const data = recorder.finish();
    expect(eventTypes(data)).toEqual(['world_sync']);
    const states = data.frames.filter((f) => f.kind === 's').map((f) => (f.data as ArrayBuffer).byteLength);
    // スナップショット（ヘッダ 6 バイト + 12 バイト/エンティティ）とレーダー（4 バイト/プレイヤー）
    expect(states.some((n) => n % 12 === 6)).toBe(true);
    expect(states).toContain(2 * 4);
  });

  it('全員宛ての送信は記録し、特定ゲスト宛ての HUD 通知は記録しない', () => {
    const send = vi.fn();
    const guest = {
      peerId: 'p2',
      session: { eventChannel: { readyState: 'open', send } },
    } as unknown as HostSessionEntry;
    const { bridge, recorder, world } = makeBridge([guest]);
    bridge.sendToOpenGuests({ type: 'PLAYER_LEFT', peerId: 'p2' }, 'p2');
    world.clearTickEvents();
    world.recentHudNotices.push({ kind: 'pickup', text: 'x', playerId: 'p2' } as never);
    world.recentHudNotices.push({ kind: 'kill', text: 'k', playerId: 'p2' } as never);
    bridge.broadcastHostCombatEvents();
    expect(eventTypes(recorder.finish())).toEqual(['PLAYER_LEFT', 'HUD_NOTICE']);
    // ゲストへの送信は従来どおり（pickup は対象ゲストへ、kill は全員へ）
    expect(send).toHaveBeenCalledTimes(2);
  });
});

describe('記録 → ファイル → 再生 → 観戦ゲストの受信処理 (§3.2)', () => {
  it('ホストの送信を記録したリプレイを再生すると、観戦者として試合を始めスナップショット・world_sync を受け取る', () => {
    const hostWorld = new WorldState(CONFIG, { seed: 7 });
    hostWorld.addPlayer('p1', 'Host', false);
    hostWorld.addPlayer('bot_1', 'Bot-1', true);
    const recorder = new ReplayRecorder('shibuya');
    const hostBridge = new MatchNetBridge(hostContext(hostWorld, [], recorder));
    const players = [...hostWorld.players.values()].map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      colorIndex: p.colorIndex,
    }));
    for (const ev of buildReplayHeaderEvents(7, CONFIG, players, 0)) recorder.recordEvent(ev);
    for (let tick = 1; tick <= 12; tick++) {
      recorder.setTimeMs((tick * 1000) / 60);
      hostBridge.broadcastPeriodicHostSync(tick);
    }
    const data = decodeReplayFile(encodeReplayFile(recorder.finish()));

    // 再生側: 擬似チャネルを観戦ゲストの受信処理へ渡す
    const player = new ReplayPlayer(data);
    const guestWorld = new WorldState(CONFIG, { seed: 7 });
    const setSeed = vi.fn();
    const startMatchAsGuest = vi.fn(() => Promise.resolve());
    const pushSnapshot = vi.fn();
    const guestBridge = new MatchNetBridge({
      storage: { loadProfile: vi.fn(() => ({ name: 'Viewer', colorIndex: 0 })) },
      getWorld: vi.fn(() => guestWorld),
      getGuestEventChannel: vi.fn(() => player.eventChannel),
      getGuestStateChannel: vi.fn(() => player.stateChannel),
      getGuestInterpolator: vi.fn(() => ({ pushSnapshot })),
      onGuestLobbyConnected: vi.fn(),
      setHostDistributedSeed: setSeed,
      startMatchAsGuest,
    } as unknown as MatchNetContext);
    guestBridge.setupGuestReceivers();

    player.startHeader();
    expect(setSeed.mock.calls).toEqual([[7]]);
    expect(startMatchAsGuest).toHaveBeenCalledTimes(1);
    const args = startMatchAsGuest.mock.calls[0] as unknown[];
    expect(args[1]).toBe(''); // 割り当て ID なし
    expect(args[4]).toBe(true); // 観戦者

    player.advance(1000);
    expect(player.isFinished()).toBe(true);
    // 3 ティックごとのスナップショット 4 回分（全エンティティ）
    expect(pushSnapshot).toHaveBeenCalledTimes(4);
    expect((pushSnapshot.mock.calls[0][1] as unknown[]).length).toBeGreaterThanOrEqual(2);
  });
});
