import { gzipSync, strToU8 } from 'fflate';
import { describe, expect, it, vi } from 'vitest';
import { canUseFreeCamera, isHiddenModeEnabled } from '../src/app/HiddenMode';
import { MatchNetBridge, type MatchNetContext } from '../src/app/MatchNetBridge';
import type { HostSessionEntry } from '../src/app/screens/LobbyScreens';
import type { MatchConfig } from '../src/game/rules/GameRules';
import { WorldState } from '../src/game/WorldState';
import { buildReplayFileName, decodeReplayFile, encodeReplayFile, ReplayFileError } from '../src/net/ReplayFile';
import { ReplayPlayer } from '../src/net/ReplayPlayer';
import {
  buildReplayHeaderEvents,
  REPLAY_FORMAT,
  REPLAY_VERSION,
  type ReplayData,
  ReplayRecorder,
} from '../src/net/ReplayRecorder';

const CONFIG: MatchConfig = {
  mode: 'points',
  mapId: 'shibuya',
  targetValue: 50000,
  timeLimitSec: 300,
  copsEnabled: false,
  maxWantedLevel: 4,
};

/**
 * 指定バイト列の ArrayBuffer を作る
 * @param bytes 中身
 * @returns ArrayBuffer
 */
function buf(...bytes: number[]): ArrayBuffer {
  return new Uint8Array(bytes).buffer;
}

describe('隠しモードの判定 (replay_and_free_camera_spec §1)', () => {
  it.each([
    ['?hidden=1', true],
    ['?hidden=true', true],
    ['?hidden=ON', true],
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

describe('リプレイ記録 ReplayRecorder (§2.2)', () => {
  it('イベントと状態をシミュレーション時刻付きで順に記録し、finish でリプレイデータにまとめる', () => {
    const rec = new ReplayRecorder('shibuya');
    for (const ev of buildReplayHeaderEvents(
      1234,
      CONFIG,
      [{ id: 'p1', name: 'Host', isBot: false, colorIndex: 0 }],
      1,
    )) {
      rec.recordEvent(ev);
    }
    rec.setTimeMs(50);
    rec.recordState(buf(1, 2, 3));
    rec.setTimeMs(100);
    rec.recordEvent({ type: 'world_sync', payload: { a: 1 } });

    const data = rec.finish(new Date('2026-12-09T03:04:05Z'));
    expect(data.format).toBe(REPLAY_FORMAT);
    expect(data.version).toBe(REPLAY_VERSION);
    expect(data.mapId).toBe('shibuya');
    expect(data.recordedAt).toBe('2026-12-09T03:04:05.000Z');
    expect(data.durationMs).toBe(100);
    expect(data.truncated).toBe(false);
    expect(data.frames.map((f) => [f.t, f.kind])).toEqual([
      [0, 'e'],
      [0, 'e'],
      [50, 's'],
      [100, 'e'],
    ]);
    // ヘッダは シード → 観戦者向け match_start
    expect(JSON.parse(data.frames[0].data as string)).toEqual({ type: 'match_seed', seed: 1234 });
    const start = JSON.parse(data.frames[1].data as string);
    expect(start).toMatchObject({ type: 'match_start', config: CONFIG, peerId: '', isSpectator: true, guestCount: 1 });
    expect(start.players).toHaveLength(1);
    expect(JSON.parse(data.frames[3].data as string)).toEqual({ type: 'world_sync', payload: { a: 1 } });
  });

  it('状態パケットの合計が上限を超えたら以後を記録せず truncated にする', () => {
    const rec = new ReplayRecorder('shibuya', 5);
    rec.recordState(buf(1, 2, 3));
    rec.recordState(buf(4, 5, 6));
    rec.recordEvent({ type: 'world_sync' });
    const data = rec.finish();
    expect(data.truncated).toBe(true);
    expect(data.frames).toHaveLength(1);
  });
});

describe('リプレイファイル (§2.4)', () => {
  const sample: ReplayData = {
    format: REPLAY_FORMAT,
    version: REPLAY_VERSION,
    recordedAt: '2026-12-09T03:04:05.000Z',
    mapId: 'shibuya',
    durationMs: 50,
    truncated: false,
    frames: [
      { t: 0, kind: 'e', data: '{"type":"match_seed","seed":1}' },
      { t: 50, kind: 's', data: buf(0, 255, 7, 128) },
    ],
  };

  it('gzip した JSON に書き出し、読み込むとバイナリも含めて元に戻る', () => {
    const bytes = encodeReplayFile(sample);
    expect(bytes[0]).toBe(0x1f); // gzip マジック
    expect(bytes[1]).toBe(0x8b);
    const back = decodeReplayFile(bytes);
    expect(back.mapId).toBe('shibuya');
    expect(back.frames[0]).toEqual(sample.frames[0]);
    const st = back.frames[1];
    expect(st.kind).toBe('s');
    expect(Array.from(new Uint8Array(st.data as ArrayBuffer))).toEqual([0, 255, 7, 128]);
  });

  it.each([
    ['gzip でない', strToU8('hello')],
    ['JSON でない', gzipSync(strToU8('not json'))],
    ['format 違い', gzipSync(strToU8(JSON.stringify({ format: 'x', version: 1, frames: [] })))],
    ['version 違い', gzipSync(strToU8(JSON.stringify({ format: REPLAY_FORMAT, version: 99, frames: [] })))],
    [
      'フレームの形が不正',
      gzipSync(strToU8(JSON.stringify({ format: REPLAY_FORMAT, version: REPLAY_VERSION, frames: [[0, 'x', 1]] }))),
    ],
  ])('%s ファイルは ReplayFileError', (_label, bytes) => {
    expect(() => decodeReplayFile(bytes)).toThrow(ReplayFileError);
  });

  it('ファイル名は tct-replay-YYYYMMDD-HHMMSS.tctreplay（ローカル時刻）', () => {
    expect(buildReplayFileName(new Date(2026, 11, 9, 7, 5, 3))).toBe('tct-replay-20261209-070503.tctreplay');
  });
});

describe('リプレイ再生 ReplayPlayer (§3.2)', () => {
  /**
   * 再生対象のリプレイデータ
   * @returns データ
   */
  function makeData(): ReplayData {
    return {
      format: REPLAY_FORMAT,
      version: REPLAY_VERSION,
      recordedAt: '',
      mapId: 'shibuya',
      durationMs: 200,
      truncated: false,
      frames: [
        { t: 0, kind: 'e', data: '{"type":"match_seed","seed":5}' },
        { t: 0, kind: 'e', data: '{"type":"match_start"}' },
        { t: 0, kind: 'e', data: '{"type":"world_sync","payload":{}}' },
        { t: 50, kind: 's', data: buf(9) },
        { t: 200, kind: 'e', data: '{"type":"match_end","payload":{}}' },
      ],
    };
  }

  it('擬似チャネルは常に open で、送信は捨てる', () => {
    const player = new ReplayPlayer(makeData());
    expect(player.eventChannel.readyState).toBe('open');
    expect(player.stateChannel.readyState).toBe('open');
    expect(() => player.eventChannel.send('{"type":"player_ready"}')).not.toThrow();
  });

  it('開始時は match_start まで流し、以後は経過時間に応じて時刻が来たフレームを流す', () => {
    const player = new ReplayPlayer(makeData());
    const onEvent = vi.fn();
    const onState = vi.fn();
    player.eventChannel.onmessage = onEvent;
    player.stateChannel.onmessage = onState;
    /**
     * 流れたイベントの種別
     * @returns 種別（流れた順）
     */
    const events = (): string[] => onEvent.mock.calls.map(([ev]) => JSON.parse(ev.data).type);

    player.startHeader();
    expect(events()).toEqual(['match_seed', 'match_start']);

    player.advance(0);
    expect(events()).toEqual(['match_seed', 'match_start', 'world_sync']);
    player.advance(49);
    expect(onState).not.toHaveBeenCalled();
    player.advance(1);
    expect(onState.mock.calls.map(([ev]) => new Uint8Array(ev.data)[0])).toEqual([9]);
    expect(player.isFinished()).toBe(false);
    player.advance(1000);
    expect(events().at(-1)).toBe('match_end');
    expect(player.isFinished()).toBe(true);
    expect(player.timeMs).toBe(1050);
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
