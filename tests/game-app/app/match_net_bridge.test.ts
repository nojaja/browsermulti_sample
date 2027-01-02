import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  MapWaitLobbyError as MapWaitLobbyErrorType,
  MatchNetBridge as MatchNetBridgeType,
  MatchNetContext,
} from '../../../src/game-app/app/MatchNetBridge';
import type { HostSessionEntry } from '../../../src/game-app/app/screens/LobbyScreens';
import { PLAYER_COLORS } from '../../../src/game-app/game/constants';
import type { MatchConfig } from '../../../src/game-app/game/rules/GameRules';
import { WorldState } from '../../../src/game-app/game/WorldState';
import {
  decodeSnapshotPacket,
  encodeRadarPositionsPacket,
  encodeSnapshotPacket,
} from '../../../src/game-app/net/BinaryProtocol';
import type { ChannelReadyState, PeerMessageChannel } from '../../../src/game-app/net/RoomSignaling';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

const mocks = vi.hoisted(() => ({
  packOpfsMapAsTarGz: vi.fn(),
  loadV4MapProject: vi.fn(),
  applyMatchEndPayload: vi.fn(),
  applyWorldSyncPayload: vi.fn(),
  applyVfxEventsPayload: vi.fn(),
  applyRadarPositions: vi.fn(),
}));

vi.mock('../../../src/map/storage/opfsMapStorage', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  packOpfsMapAsTarGz: mocks.packOpfsMapAsTarGz,
}));
vi.mock('../../../src/map/MapData', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadV4MapProject: mocks.loadV4MapProject,
}));
vi.mock('../../../src/game-app/net/PeerSync', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  applyMatchEndPayload: mocks.applyMatchEndPayload,
  applyWorldSyncPayload: mocks.applyWorldSyncPayload,
  applyVfxEventsPayload: mocks.applyVfxEventsPayload,
  applyRadarPositions: mocks.applyRadarPositions,
}));

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュール版の
// MatchNetBridge を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の依存に結びつける。
vi.resetModules();
const { MapWaitLobbyError, MatchNetBridge } = await import('../../../src/game-app/app/MatchNetBridge');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

const CONFIG: MatchConfig = testMatchConfig();

const OV = {} as HTMLDivElement;

/** 送信内容を記録するモックチャネル */
interface FakeChannel<T> extends Omit<PeerMessageChannel<T>, 'readyState'> {
  readyState: ChannelReadyState;
  sent: T[];
  listeners: Array<{ type: string; handler: () => void; options: unknown }>;
}

/**
 * 送信内容を記録するモックチャネルを生成する
 * @param readyState 接続状態
 * @returns モックチャネル
 */
function channel<T>(readyState: ChannelReadyState = 'open'): FakeChannel<T> {
  const ch: FakeChannel<T> = {
    readyState,
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    sent: [],
    listeners: [],
    /**
     * 送信内容を記録する
     * @param data 送信データ
     */
    send(data: T) {
      ch.sent.push(data);
    },
    /**
     * リスナー登録を記録する
     * @param type イベント種別
     * @param handler ハンドラ
     * @param options オプション
     */
    addEventListener(type: string, handler: () => void, options?: unknown) {
      ch.listeners.push({ type, handler, options });
    },
  } as FakeChannel<T>;
  return ch;
}

/** テスト用ホストセッション */
interface FakeSession extends HostSessionEntry {
  session: { stateChannel: FakeChannel<ArrayBuffer>; eventChannel: FakeChannel<string> };
}

/**
 * テスト用ホストセッションを生成する
 * @param peerId ピア ID
 * @param opts 上書き値
 * @returns ホストセッション
 */
function hostSession(
  peerId: string,
  opts: Partial<HostSessionEntry> & { eventState?: ChannelReadyState; stateState?: ChannelReadyState } = {},
): FakeSession {
  const { eventState, stateState, ...rest } = opts;
  return {
    peerId,
    trysteroPeerId: `tr_${peerId}`,
    announcedJoin: true,
    isSpectator: false,
    ...rest,
    session: { stateChannel: channel<ArrayBuffer>(stateState), eventChannel: channel<string>(eventState) },
  };
}

/**
 * 送信済み JSON をパースする
 * @param ch チャネル
 * @returns パース済みメッセージ
 */
function sentJson(ch: FakeChannel<string>): Array<Record<string, unknown>> {
  return ch.sent.map((s) => JSON.parse(s) as Record<string, unknown>);
}

/**
 * テスト用コンテキストを生成する
 * @param overrides 上書き値
 * @returns コンテキストと各モック
 */
function makeCtx(overrides: Partial<MatchNetContext> = {}) {
  const notice = { pushCenterNotice: vi.fn(), showVehicleBanner: vi.fn(), pushChatMessage: vi.fn() };
  const pool = { spawn: vi.fn() };
  const lobbyPanel = { setParticipants: vi.fn(), addChatMessage: vi.fn() };
  const interpolator = { pushSnapshot: vi.fn() };
  const ctx = {
    storage: { loadProfile: vi.fn(() => ({ name: 'Me', colorIndex: 3 })) },
    audio: { playPlayerDeathLaugh: vi.fn(), playMissionComplete: vi.fn() },
    getWorld: vi.fn(() => null),
    getLocalPlayerId: vi.fn(() => 'p1'),
    getHostSessions: vi.fn(() => []),
    getActiveMatchConfig: vi.fn(() => CONFIG),
    getMatchInProgress: vi.fn(() => true),
    setMatchInProgress: vi.fn(),
    getActiveRoomId: vi.fn(() => 'room-1'),
    getGuestStateChannel: vi.fn(() => null),
    getGuestEventChannel: vi.fn(() => null),
    getGuestInterpolator: vi.fn(() => interpolator),
    getNoticeStack: vi.fn(() => notice),
    getFloatingPool: vi.fn(() => pool),
    getLobbyPanel: vi.fn(() => lobbyPanel),
    getLobbySettings: vi.fn(() => ({ mapId: 'shibuya' })),
    sendMatchSeed: vi.fn(),
    buildMatchPlayersPayload: vi.fn(() => [{ id: 'p1', name: 'Host', isBot: false, colorIndex: 0 }]),
    onGuestLobbyConnected: vi.fn(),
    onGuestSettingsReceived: vi.fn(),
    onGuestKicked: vi.fn(),
    setHostDistributedSeed: vi.fn(),
    startMatchAsGuest: vi.fn(() => Promise.resolve()),
    stopGameLoop: vi.fn(),
    showTitleScreen: vi.fn(),
    showGuestJoinScreen: vi.fn(),
    showResultScreen: vi.fn(),
    ...overrides,
  } as unknown as MatchNetContext;
  return { ctx, notice, pool, lobbyPanel, interpolator };
}

/**
 * ホスト 1 人のワールドを生成する
 * @returns ワールド
 */
function makeWorld(): WorldState {
  const world = new WorldState(CONFIG, { seed: 1 });
  world.addPlayer('p1', 'Host', false);
  return world;
}

/**
 * 非同期処理の完了を待つ
 */
async function flush(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.loadV4MapProject.mockResolvedValue(undefined);
  mocks.packOpfsMapAsTarGz.mockResolvedValue(null);
});

describe('MapWaitLobbyError', () => {
  it('マップ ID・理由・名前・メッセージを保持する', () => {
    const err = new MapWaitLobbyError('m1', 'match_in_progress');
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('MapWaitLobbyError');
    expect(err.mapId).toBe('m1');
    expect(err.reason).toBe('match_in_progress');
    expect(err.message).toBe('Map "m1" transfer deferred (match_in_progress); waiting in lobby.');
  });
});

describe('requestMapFromHost（ゲスト）', () => {
  it('イベントチャネルが無い場合は例外', async () => {
    const { ctx } = makeCtx();
    await expect(new MatchNetBridge(ctx).requestMapFromHost('m')).rejects.toThrow(
      'Guest event channel is not open for map transfer',
    );
  });

  it('イベントチャネルが open でない場合は例外を送出し送信しない', async () => {
    const ch = channel<string>('connecting');
    const { ctx } = makeCtx({ getGuestEventChannel: vi.fn(() => ch) });
    const req = new MatchNetBridge(ctx).requestMapFromHost('m');
    // 送信は await より前に同期で起きるため、先に確かめる（送ってしまう実装でも応答待ちで止まらず失敗させる）
    expect(ch.sent).toEqual([]);
    await expect(req).rejects.toThrow(/not open/);
  });

  it('map_request を送り、map_wait_lobby 受信で MapWaitLobbyError を送出する', async () => {
    const ch = channel<string>();
    const st = channel<ArrayBuffer>();
    const { ctx } = makeCtx({ getGuestEventChannel: vi.fn(() => ch), getGuestStateChannel: vi.fn(() => st) });
    const bridge = new MatchNetBridge(ctx);
    bridge.setupGuestReceivers();
    const req = bridge.requestMapFromHost('m1');
    expect(sentJson(ch).at(-1)).toMatchObject({ type: 'map_request', mapId: 'm1' });
    ch.onmessage?.({ data: JSON.stringify({ type: 'map_wait_lobby', mapId: 'm1', reason: 'not_found' }) } as never);
    const err = await req.catch((e: unknown) => e);
    expect(err).toBeInstanceOf(MapWaitLobbyError);
    expect((err as MapWaitLobbyErrorType).reason).toBe('not_found');
    expect((err as MapWaitLobbyErrorType).mapId).toBe('m1');
  });
});

describe('handleMidGameGuestJoin（ホスト）', () => {
  it('試合中でない・ワールドが無い・設定が無い場合は何もしない', () => {
    const cases: Array<Partial<MatchNetContext>> = [
      { getMatchInProgress: vi.fn(() => false), getWorld: vi.fn(() => makeWorld()) },
      { getWorld: vi.fn(() => null) },
      { getWorld: vi.fn(() => makeWorld()), getActiveMatchConfig: vi.fn(() => null) },
    ];
    for (const ov of cases) {
      const guest = hostSession('g1');
      const { ctx } = makeCtx(ov);
      new MatchNetBridge(ctx).handleMidGameGuestJoin(guest);
      expect(guest.session.eventChannel.sent).toEqual([]);
      expect(ctx.sendMatchSeed).not.toHaveBeenCalled();
    }
  });

  it('新規プレイヤーを追加し、入力適用・他ゲストへの通知・match_start・world_sync を送る', () => {
    const world = makeWorld();
    const guest = hostSession('g1', { guestName: 'Alice', guestColorIndex: 4 });
    const other = hostSession('g2');
    const closed = hostSession('g3', { eventState: 'closed' });
    const spectator = hostSession('s1', { isSpectator: true });
    const recorder = { recordEvent: vi.fn(), recordState: vi.fn() };
    const { ctx } = makeCtx({
      getWorld: vi.fn(() => world),
      getHostSessions: vi.fn(() => [guest, other, closed, spectator]),
      getReplayRecorder: vi.fn(() => recorder as never),
    });
    new MatchNetBridge(ctx).handleMidGameGuestJoin(guest);

    const joined = world.players.get('g1');
    expect(joined?.name).toBe('Alice');
    expect(joined?.isBot).toBe(false);
    expect(joined?.colorIndex).toBe(4);

    const expectedJoin = {
      type: 'player_joined',
      player: { id: 'g1', name: 'Alice', isBot: false, colorIndex: 4 },
    };
    expect(recorder.recordEvent).toHaveBeenCalledWith(JSON.stringify(expectedJoin));
    expect(sentJson(other.session.eventChannel)).toEqual([expectedJoin]);
    expect(closed.session.eventChannel.sent).toEqual([]);

    expect(ctx.sendMatchSeed).toHaveBeenCalledWith(guest.session.eventChannel);
    const msgs = sentJson(guest.session.eventChannel);
    expect(msgs.map((m) => m.type)).toEqual(['match_start', 'world_sync']);
    expect(msgs[0]).toEqual({
      type: 'match_start',
      config: CONFIG,
      peerId: 'g1',
      isSpectator: false,
      guestCount: 3,
      players: [{ id: 'p1', name: 'Host', isBot: false, colorIndex: 0 }],
    });
    expect(msgs[1].payload).toBeTruthy();

    // 途中参加ゲストの入力（ArrayBuffer のみ）をワールドへ適用する
    const applyInput = vi.spyOn(world, 'applyInput');
    guest.session.stateChannel.onmessage?.({ data: 'text' } as never);
    expect(applyInput).not.toHaveBeenCalled();
    guest.session.stateChannel.onmessage?.({ data: new ArrayBuffer(13) } as never);
    expect(applyInput).toHaveBeenCalledWith('g1', expect.objectContaining({ seq: 0 }));
  });

  it('名前未設定なら Guest-<peerId> で追加する', () => {
    const world = makeWorld();
    const guest = hostSession('g9');
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [guest]) });
    new MatchNetBridge(ctx).handleMidGameGuestJoin(guest);
    expect(world.players.get('g9')?.name).toBe('Guest-g9');
  });

  it('既に参加済みのプレイヤーは追加・通知しない', () => {
    const world = makeWorld();
    world.addPlayer('g1', 'Old', false);
    const guest = hostSession('g1', { guestName: 'New' });
    const other = hostSession('g2');
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [guest, other]) });
    new MatchNetBridge(ctx).handleMidGameGuestJoin(guest);
    expect(world.players.get('g1')?.name).toBe('Old');
    expect(other.session.eventChannel.sent).toEqual([]);
    expect(guest.session.stateChannel.onmessage).toBeNull();
  });

  it('観戦者はプレイヤー追加せず、world_sync も送らない', () => {
    const world = makeWorld();
    const spec = hostSession('s1', { isSpectator: true });
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [spec]) });
    new MatchNetBridge(ctx).handleMidGameGuestJoin(spec);
    expect(world.players.has('s1')).toBe(false);
    const msgs = sentJson(spec.session.eventChannel);
    expect(msgs).toHaveLength(1);
    expect(msgs[0]).toMatchObject({ type: 'match_start', isSpectator: true, guestCount: 0 });
  });
});

describe('handleGuestMatchDeparture（ホスト）', () => {
  it('ワールドが無い・プレイヤーがいない場合は何もしない', () => {
    const other = hostSession('g2');
    const { ctx, notice } = makeCtx({ getHostSessions: vi.fn(() => [other]) });
    new MatchNetBridge(ctx).handleGuestMatchDeparture(hostSession('g1'));
    const world = makeWorld();
    const { ctx: ctx2, notice: notice2 } = makeCtx({
      getWorld: vi.fn(() => world),
      getHostSessions: vi.fn(() => [other]),
    });
    new MatchNetBridge(ctx2).handleGuestMatchDeparture(hostSession('nobody'));
    expect(notice.pushCenterNotice).not.toHaveBeenCalled();
    expect(notice2.pushCenterNotice).not.toHaveBeenCalled();
    expect(other.session.eventChannel.sent).toEqual([]);
  });

  it('退出通知と PLAYER_LEFT を退出者以外へ送る（名前はセッション名を優先）', () => {
    const world = makeWorld();
    world.addPlayer('g1', 'WorldName', false);
    const leaving = hostSession('g1', { guestName: 'Alice' });
    const other = hostSession('g2');
    const { ctx, notice } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [leaving, other]) });
    new MatchNetBridge(ctx).handleGuestMatchDeparture(leaving);
    expect(world.players.has('g1')).toBe(false);
    expect(notice.pushCenterNotice).toHaveBeenCalledWith('Alice が退出しました', 'kill');
    expect(sentJson(other.session.eventChannel)).toEqual([
      { type: 'HUD_NOTICE', kind: 'kill', text: 'Alice が退出しました' },
      { type: 'PLAYER_LEFT', peerId: 'g1' },
    ]);
    expect(leaving.session.eventChannel.sent).toEqual([]);
  });

  it('セッション名が無ければワールド上の名前を使う', () => {
    const world = makeWorld();
    world.addPlayer('g1', 'WorldName', false);
    const { ctx, notice } = makeCtx({ getWorld: vi.fn(() => world) });
    new MatchNetBridge(ctx).handleGuestMatchDeparture(hostSession('g1'));
    expect(notice.pushCenterNotice).toHaveBeenCalledWith('WorldName が退出しました', 'kill');
  });
});

describe('handleHostGuestMessage（ホスト）', () => {
  /**
   * メッセージを処理させる
   * @param bridge ブリッジ
   * @param session 送信元セッション
   * @param msg メッセージ
   * @returns 各コールバック
   */
  function handle(bridge: MatchNetBridgeType, session: HostSessionEntry, msg: unknown) {
    const sync = vi.fn();
    const system = vi.fn();
    const chat = vi.fn();
    bridge.handleHostGuestMessage(OV, session, typeof msg === 'string' ? msg : JSON.stringify(msg), sync, system, chat);
    return { sync, system, chat };
  }

  it('guest_profile: 名前・色を反映し、ロビー設定と参加メッセージを送る', () => {
    const guest = hostSession('g1', { announcedJoin: false });
    const { ctx } = makeCtx({ getMatchInProgress: vi.fn(() => false) });
    const { sync, system } = handle(new MatchNetBridge(ctx), guest, {
      type: 'guest_profile',
      name: '  Bob  ',
      colorIndex: 5,
    });
    expect(guest.guestName).toBe('Bob');
    expect(guest.announcedJoin).toBe(true);
    expect(guest.guestColorIndex).toBe(5);
    expect(sync).toHaveBeenCalledTimes(1);
    expect(ctx.getLobbySettings).toHaveBeenCalledWith(OV);
    expect(sentJson(guest.session.eventChannel)).toEqual([{ type: 'lobby_settings', settings: { mapId: 'shibuya' } }]);
    expect(system).toHaveBeenCalledWith('Bob がルームに参加しました。');
  });

  it('guest_profile: 数値でない色は無視し、変更が無ければシステムメッセージを出さない', () => {
    const guest = hostSession('g1', { guestName: 'Bob', guestColorIndex: 2 });
    const { ctx } = makeCtx({ getMatchInProgress: vi.fn(() => false) });
    const { system } = handle(new MatchNetBridge(ctx), guest, { type: 'guest_profile', name: 'Bob', colorIndex: '7' });
    expect(guest.guestColorIndex).toBe(2);
    expect(system).not.toHaveBeenCalled();
  });

  it('guest_profile: 観戦者にはロビー設定を送らず、試合中なら途中参加処理を行う', () => {
    const world = makeWorld();
    const spec = hostSession('s1', { isSpectator: true });
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [spec]) });
    handle(new MatchNetBridge(ctx), spec, { type: 'guest_profile', name: 'Viewer' });
    expect(sentJson(spec.session.eventChannel).map((m) => m.type)).toEqual(['match_start']);
  });

  it('player_ready: 対象プレイヤーの読み込み中フラグを下ろす', () => {
    const world = makeWorld();
    const p = world.addPlayer('g1', 'G', false);
    p.loading = true;
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world) });
    handle(new MatchNetBridge(ctx), hostSession('g1'), { type: 'player_ready' });
    expect(p.loading).toBe(false);
  });

  it('guest_left_game: 退出処理を行う', () => {
    const world = makeWorld();
    world.addPlayer('g1', 'G', false);
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world) });
    handle(new MatchNetBridge(ctx), hostSession('g1'), { type: 'guest_left_game' });
    expect(world.players.has('g1')).toBe(false);
  });

  it('lobby_chat: 本文を trim して色・名前付きで配信する', () => {
    const { ctx } = makeCtx();
    const bridge = new MatchNetBridge(ctx);
    const named = handle(bridge, hostSession('g1', { guestName: 'Bob', guestColorIndex: PLAYER_COLORS.length + 2 }), {
      type: 'lobby_chat',
      text: '  hi  ',
    });
    expect(named.chat).toHaveBeenCalledWith({
      senderId: 'g1',
      senderName: 'Bob',
      colorHex: PLAYER_COLORS[2],
      text: 'hi',
    });
    const anon = handle(bridge, hostSession('g2'), { type: 'lobby_chat', text: 'yo' });
    expect(anon.chat).toHaveBeenCalledWith({
      senderId: 'g2',
      senderName: 'Guest-g2',
      colorHex: PLAYER_COLORS[1],
      text: 'yo',
    });
  });

  it('lobby_chat: 空白のみ・文字列以外・不正 JSON・未知種別は無視する', () => {
    const { ctx } = makeCtx();
    const bridge = new MatchNetBridge(ctx);
    const guest = hostSession('g1');
    for (const msg of [
      { type: 'lobby_chat', text: '   ' },
      { type: 'lobby_chat', text: 3 },
      { type: 'chat', text: 'x' },
      '{not json',
    ]) {
      const { chat, sync } = handle(bridge, guest, msg);
      expect(chat).not.toHaveBeenCalled();
      expect(sync).not.toHaveBeenCalled();
    }
    expect(guest.session.eventChannel.sent).toEqual([]);
  });
});

describe('map_request の処理（ホスト）', () => {
  const TAR = new Uint8Array([1, 2, 3, 4]);

  /**
   * map_request を送る
   * @param ctxOv コンテキスト上書き
   * @param session 送信元
   * @param mapId マップ ID
   * @returns 送信元セッション
   */
  async function request(ctxOv: Partial<MatchNetContext>, session: FakeSession, mapId: unknown = 'm1') {
    const { ctx } = makeCtx(ctxOv);
    new MatchNetBridge(ctx).handleHostGuestMessage(
      OV,
      session,
      JSON.stringify({ type: 'map_request', mapId }),
      vi.fn(),
      vi.fn(),
      vi.fn(),
    );
    await flush();
    return sentJson(session.session.eventChannel);
  }

  it('OPFS にあればそのまま配布する（静的ロードは行わない）', async () => {
    mocks.packOpfsMapAsTarGz.mockResolvedValue(TAR);
    const msgs = await request({ getMatchInProgress: vi.fn(() => false) }, hostSession('g1'));
    expect(mocks.loadV4MapProject).not.toHaveBeenCalled();
    expect(msgs.length).toBeGreaterThanOrEqual(2);
    expect(msgs[0].type).toBe('map_transfer_start');
    expect(msgs.some((m) => m.type === 'map_wait_lobby')).toBe(false);
  });

  it('OPFS に無ければ静的ロード後に再パックして配布する', async () => {
    mocks.packOpfsMapAsTarGz.mockResolvedValueOnce(null).mockResolvedValueOnce(TAR);
    const msgs = await request({ getMatchInProgress: vi.fn(() => false) }, hostSession('g1'));
    expect(mocks.loadV4MapProject).toHaveBeenCalledWith('m1');
    expect(msgs[0].type).toBe('map_transfer_start');
  });

  it('静的ロードが終わるのを待ってから再パックする', async () => {
    let loaded = false;
    mocks.loadV4MapProject.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
      loaded = true;
    });
    mocks.packOpfsMapAsTarGz.mockImplementation(() => Promise.resolve(loaded ? TAR : null));
    const session = hostSession('g1');
    await request({ getMatchInProgress: vi.fn(() => false) }, session);
    await flush();
    expect(sentJson(session.session.eventChannel)[0].type).toBe('map_transfer_start');
  });

  it('見つからない・例外時は not_found を返す', async () => {
    expect(await request({ getMatchInProgress: vi.fn(() => false) }, hostSession('g1'))).toEqual([
      { type: 'map_wait_lobby', mapId: 'm1', reason: 'not_found' },
    ]);
    mocks.packOpfsMapAsTarGz.mockRejectedValueOnce(new Error('boom'));
    expect(await request({ getMatchInProgress: vi.fn(() => false) }, hostSession('g1'))).toEqual([
      { type: 'map_wait_lobby', mapId: 'm1', reason: 'not_found' },
    ]);
  });

  it('試合中の途中参加ゲストには match_in_progress を返す。途中参加でなければ配布する', async () => {
    mocks.packOpfsMapAsTarGz.mockResolvedValue(TAR);
    expect(await request({}, hostSession('g1', { joinedMidGame: true }))).toEqual([
      { type: 'map_wait_lobby', mapId: 'm1', reason: 'match_in_progress' },
    ]);
    const msgs = await request({}, hostSession('g1', { joinedMidGame: false }));
    expect(msgs[0].type).toBe('map_transfer_start');
    const notInMatch = await request(
      { getMatchInProgress: vi.fn(() => false) },
      hostSession('g1', { joinedMidGame: true }),
    );
    expect(notInMatch[0].type).toBe('map_transfer_start');
  });

  it('チャネルが閉じていれば何も送らず、mapId が文字列でなければ無視する', async () => {
    mocks.packOpfsMapAsTarGz.mockResolvedValue(TAR);
    expect(
      await request({ getMatchInProgress: vi.fn(() => false) }, hostSession('g1', { eventState: 'closed' })),
    ).toEqual([]);
    expect(await request({ getMatchInProgress: vi.fn(() => false) }, hostSession('g1'), 42)).toEqual([]);
    expect(mocks.packOpfsMapAsTarGz).not.toHaveBeenCalled();
  });

  it('配布中にチャネルが閉じたら送信を止める', async () => {
    mocks.packOpfsMapAsTarGz.mockResolvedValue(new Uint8Array(200_000));
    const guest = hostSession('g1');
    const ch = guest.session.eventChannel;
    const origSend = ch.send.bind(ch);
    /**
     * 送信を記録したあとチャネルを閉じる
     * @param data 送信データ
     */
    ch.send = (data: string) => {
      origSend(data);
      ch.readyState = 'closed';
    };
    const msgs = await request({ getMatchInProgress: vi.fn(() => false) }, guest);
    expect(msgs).toHaveLength(1);
  });

  it('パック完了前にチャネルが閉じた場合は not_found も送らない', async () => {
    const guest = hostSession('g1');
    mocks.packOpfsMapAsTarGz.mockImplementation(async () => {
      guest.session.eventChannel.readyState = 'closed';
      return null;
    });
    expect(await request({ getMatchInProgress: vi.fn(() => false) }, guest)).toEqual([]);
  });
});

describe('setupGuestReceivers（ゲスト）', () => {
  /**
   * ゲスト受信をセットアップする
   * @param ov コンテキスト上書き
   * @param state イベントチャネル状態
   * @returns 各モック
   */
  function setup(ov: Partial<MatchNetContext> = {}, state: ChannelReadyState = 'open') {
    const ev = channel<string>(state);
    const st = channel<ArrayBuffer>();
    const parts = makeCtx({ getGuestEventChannel: vi.fn(() => ev), getGuestStateChannel: vi.fn(() => st), ...ov });
    const bridge = new MatchNetBridge(parts.ctx);
    bridge.setupGuestReceivers();
    /**
     * ゲストへメッセージを届ける
     * @param msg メッセージ
     */
    const deliver = (msg: Record<string, unknown>): void => {
      ev.onmessage?.({ data: JSON.stringify(msg) } as never);
    };
    return { ...parts, ev, st, bridge, deliver };
  }

  it('チャネルが揃っていなければ何も設定しない', () => {
    const ev = channel<string>();
    const { ctx } = makeCtx({ getGuestEventChannel: vi.fn(() => ev) });
    new MatchNetBridge(ctx).setupGuestReceivers();
    expect(ev.onmessage).toBeNull();
    expect(ev.sent).toEqual([]);
    const st = channel<ArrayBuffer>();
    const { ctx: ctx2 } = makeCtx({ getGuestStateChannel: vi.fn(() => st) });
    new MatchNetBridge(ctx2).setupGuestReceivers();
    expect(st.onmessage).toBeNull();
  });

  it('open 済みなら即座にプロフィールを送り接続通知する', () => {
    const { ev, ctx } = setup();
    expect(sentJson(ev)).toEqual([{ type: 'guest_profile', name: 'Me', colorIndex: 3 }]);
    expect(ctx.onGuestLobbyConnected).toHaveBeenCalledTimes(1);
    expect(ev.listeners).toEqual([]);
  });

  it('未 open なら open イベントで一度だけ送信し、接続通知は一回だけ', () => {
    const { ev, ctx } = setup({}, 'connecting');
    expect(ev.sent).toEqual([]);
    expect(ev.listeners).toHaveLength(1);
    expect(ev.listeners[0].type).toBe('open');
    expect(ev.listeners[0].options).toEqual({ once: true });
    ev.listeners[0].handler();
    expect(ev.sent).toEqual([]);
    ev.readyState = 'open';
    ev.listeners[0].handler();
    ev.listeners[0].handler();
    expect(ev.sent).toHaveLength(2);
    expect(ctx.onGuestLobbyConnected).toHaveBeenCalledTimes(1);
  });

  it('lobby_players / lobby_chat をロビーパネルへ反映する', () => {
    const { deliver, lobbyPanel } = setup();
    deliver({ type: 'lobby_players', players: [{ id: 'a' }] });
    expect(lobbyPanel.setParticipants).toHaveBeenCalledWith([{ id: 'a' }]);
    deliver({ type: 'lobby_players', players: 'x' });
    expect(lobbyPanel.setParticipants).toHaveBeenCalledTimes(1);
    deliver({ type: 'lobby_chat' });
    expect(lobbyPanel.addChatMessage).toHaveBeenLastCalledWith({
      senderId: '',
      senderName: 'Player',
      colorHex: '#38bdf8',
      text: '',
      isSystem: false,
    });
    deliver({ type: 'lobby_chat', senderId: 's', senderName: 'N', colorHex: '#fff', text: 't', isSystem: 1 });
    expect(lobbyPanel.addChatMessage).toHaveBeenLastCalledWith({
      senderId: 's',
      senderName: 'N',
      colorHex: '#fff',
      text: 't',
      isSystem: true,
    });
  });

  it('lobby_settings を通知し、マップを事前取得する（404 時はホストへ要求）', async () => {
    const { deliver, ctx, ev } = setup();
    deliver({ type: 'lobby_settings', settings: { mapId: 'm1' } });
    expect(ctx.onGuestSettingsReceived).toHaveBeenCalledWith({ mapId: 'm1' });
    expect(mocks.loadV4MapProject).toHaveBeenCalledTimes(1);
    expect(mocks.loadV4MapProject.mock.calls[0][0]).toBe('m1');
    const opts = mocks.loadV4MapProject.mock.calls[0][1] as { onNotFound: (id: string) => Promise<Uint8Array> };
    void opts.onNotFound('m1').catch(() => {});
    expect(sentJson(ev).at(-1)).toMatchObject({ type: 'map_request', mapId: 'm1' });

    deliver({ type: 'lobby_settings', settings: {} });
    expect(mocks.loadV4MapProject).toHaveBeenCalledTimes(1);
    deliver({ type: 'lobby_settings' });
    expect(ctx.onGuestSettingsReceived).toHaveBeenCalledTimes(2);
    await flush();
  });

  it('fetch が使えない環境では事前取得しない', () => {
    vi.stubGlobal('fetch', undefined);
    try {
      const { deliver } = setup();
      deliver({ type: 'lobby_settings', settings: { mapId: 'm1' } });
      expect(mocks.loadV4MapProject).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('kicked / room_full で切断理由を通知する', () => {
    const { deliver, ctx } = setup();
    deliver({ type: 'kicked', reason: 'bye' });
    deliver({ type: 'room_full' });
    expect(ctx.onGuestKicked).toHaveBeenNthCalledWith(1, 'bye');
    expect(ctx.onGuestKicked).toHaveBeenNthCalledWith(2, 'ルームから切断されました。');
  });

  it('match_seed / match_start / return_to_lobby / host_ended_game を処理する', () => {
    const { deliver, ctx } = setup();
    deliver({ type: 'match_seed', seed: 77 });
    expect(ctx.setHostDistributedSeed).toHaveBeenCalledWith(77);
    deliver({ type: 'match_start', config: CONFIG, peerId: 'g1', guestCount: 2, players: [], isSpectator: 1 });
    expect(ctx.startMatchAsGuest).toHaveBeenCalledWith(CONFIG, 'g1', 2, [], true);
    expect(ctx.stopGameLoop).not.toHaveBeenCalled();
    deliver({ type: 'return_to_lobby' });
    expect(ctx.setMatchInProgress).toHaveBeenLastCalledWith(false);
    expect(ctx.stopGameLoop).toHaveBeenCalledTimes(1);
    expect(ctx.showGuestJoinScreen).toHaveBeenCalledWith('room-1', true);
    expect(ctx.showTitleScreen).not.toHaveBeenCalled();
    deliver({ type: 'host_ended_game' });
    expect(ctx.stopGameLoop).toHaveBeenCalledTimes(2);
    expect(ctx.setMatchInProgress).toHaveBeenCalledTimes(2);
    expect(ctx.showTitleScreen).toHaveBeenCalledTimes(1);
  });

  it('ルーム ID が無ければ空文字でロビーへ戻る', () => {
    const { bridge, ctx } = setup({ getActiveRoomId: vi.fn(() => null) });
    bridge.returnGuestToLobbyScreen();
    expect(ctx.showGuestJoinScreen).toHaveBeenCalledWith('', true);
  });

  it('ワールドイベント（player_joined / match_end / world_sync / VFX_EVENTS）を適用する', () => {
    const world = makeWorld();
    const { deliver, ctx } = setup({ getWorld: vi.fn(() => world) });
    deliver({ type: 'player_joined', player: { id: 'g2', name: 'B', isBot: true, colorIndex: 2 } });
    expect(world.players.get('g2')).toMatchObject({ name: 'B', isBot: true, colorIndex: 2 });
    deliver({ type: 'player_joined', player: { id: 'g2', name: 'C', isBot: false, colorIndex: 1 } });
    expect(world.players.get('g2')?.name).toBe('B');

    deliver({ type: 'match_end' });
    expect(mocks.applyMatchEndPayload).not.toHaveBeenCalled();
    expect(ctx.showResultScreen).not.toHaveBeenCalled();
    deliver({ type: 'match_end', payload: { a: 1 } });
    expect(mocks.applyMatchEndPayload).toHaveBeenCalledWith(world, { a: 1 });
    expect(ctx.showResultScreen).toHaveBeenCalledTimes(1);
    deliver({ type: 'world_sync', payload: { b: 2 } });
    expect(mocks.applyWorldSyncPayload).toHaveBeenCalledWith(world, { b: 2 });
    deliver({ type: 'VFX_EVENTS', payload: { c: 3 } });
    expect(mocks.applyVfxEventsPayload).toHaveBeenCalledWith(world, { c: 3 });
    expect(mocks.applyWorldSyncPayload).toHaveBeenCalledTimes(1);
    expect(mocks.applyMatchEndPayload).toHaveBeenCalledTimes(1);
  });

  it('ワールドが無ければワールドイベントは適用しない', () => {
    const { deliver, ctx } = setup();
    deliver({ type: 'match_end', payload: { a: 1 } });
    deliver({ type: 'world_sync', payload: { b: 2 } });
    expect(mocks.applyMatchEndPayload).not.toHaveBeenCalled();
    expect(mocks.applyWorldSyncPayload).not.toHaveBeenCalled();
    expect(ctx.showResultScreen).not.toHaveBeenCalled();
  });

  it('SCORE_POPUP をフローティングスコアとして表示する（既定値付き）', () => {
    const { deliver, pool } = setup();
    deliver({ type: 'SCORE_POPUP', x: 1, y: 2, z: 3, amount: 400, category: 'kill_weapon' });
    expect(pool.spawn).toHaveBeenLastCalledWith(1, 2, 3, 400, 'kill_weapon');
    deliver({ type: 'SCORE_POPUP' });
    expect(pool.spawn).toHaveBeenLastCalledWith(0, 0, 0.5, 0, 'minor_hit');
  });

  it('HUD_NOTICE を種別ごとに表示する', () => {
    const { deliver, notice } = setup();
    deliver({ type: 'HUD_NOTICE', kind: 'vehicle', text: 'car' });
    expect(notice.showVehicleBanner).toHaveBeenCalledWith('car');
    deliver({ type: 'HUD_NOTICE', kind: 'pickup', text: 'gun' });
    expect(notice.pushCenterNotice).toHaveBeenLastCalledWith('gun', 'pickup');
    deliver({ type: 'HUD_NOTICE', kind: 'busted' });
    expect(notice.pushCenterNotice).toHaveBeenLastCalledWith('', 'kill');
    expect(notice.showVehicleBanner).toHaveBeenCalledTimes(1);
  });

  it('PLAYER_KILL_SFX は自分以外の死亡時だけ笑い声を鳴らす', () => {
    const { deliver, ctx } = setup();
    deliver({ type: 'PLAYER_KILL_SFX', victimId: 'p1' });
    expect(ctx.audio.playPlayerDeathLaugh).not.toHaveBeenCalled();
    deliver({ type: 'PLAYER_KILL_SFX', victimId: 'p2' });
    expect(ctx.audio.playPlayerDeathLaugh).toHaveBeenCalledTimes(1);
  });

  it('MISSION_COMPLETE_SFX でミッション成功の効果音を鳴らす', () => {
    const { deliver, ctx } = setup();
    deliver({ type: 'MISSION_COMPLETE_SFX' });
    expect(ctx.audio.playMissionComplete).toHaveBeenCalledTimes(1);
  });

  it('PLAYER_LEFT は peerId が文字列のときだけ削除する', () => {
    const world = makeWorld();
    world.addPlayer('g2', 'B', false);
    const removeSpy = vi.spyOn(world, 'removePlayer');
    const { deliver } = setup({ getWorld: vi.fn(() => world) });
    deliver({ type: 'PLAYER_LEFT', peerId: 5 });
    expect(removeSpy).not.toHaveBeenCalled();
    deliver({ type: 'PLAYER_LEFT', peerId: 'g2' });
    expect(world.players.has('g2')).toBe(false);
  });

  it('CHAT を通知スタックへ追加する（既定値付き）', () => {
    const { deliver, notice } = setup();
    deliver({ type: 'CHAT' });
    expect(notice.pushChatMessage).toHaveBeenLastCalledWith('', 'Player', '#38bdf8', '');
    deliver({ type: 'CHAT', senderId: 'a', senderName: 'b', colorHex: 'c', text: 'd' });
    expect(notice.pushChatMessage).toHaveBeenLastCalledWith('a', 'b', 'c', 'd');
  });

  it('状態パケット: スナップショットは補間へ、レーダーはワールドへ渡す', () => {
    const world = makeWorld();
    const { st, interpolator } = setup({ getWorld: vi.fn(() => world) });
    st.onmessage?.({ data: 'text' } as never);
    expect(interpolator.pushSnapshot).not.toHaveBeenCalled();
    const snap = encodeSnapshotPacket(5, []);
    st.onmessage?.({ data: snap } as never);
    expect(interpolator.pushSnapshot).toHaveBeenCalledWith(expect.any(Number), []);
    const radar = encodeRadarPositionsPacket([{ x: 1, y: 2 }]);
    st.onmessage?.({ data: radar } as never);
    expect(mocks.applyRadarPositions).toHaveBeenCalledTimes(1);
    expect(mocks.applyRadarPositions.mock.calls[0][0]).toBe(world);
    expect(interpolator.pushSnapshot).toHaveBeenCalledTimes(1);
  });

  it('状態パケット: ワールドが無ければスナップショットとして扱う', () => {
    const { st, interpolator } = setup();
    st.onmessage?.({ data: encodeSnapshotPacket(5, []) } as never);
    expect(interpolator.pushSnapshot).toHaveBeenCalledTimes(1);
    expect(mocks.applyRadarPositions).not.toHaveBeenCalled();
  });
});

describe('broadcastHostCombatEvents（ホスト）', () => {
  it('ワールドが無ければ何もしない', () => {
    const g = hostSession('g1');
    const { ctx, pool } = makeCtx({ getHostSessions: vi.fn(() => [g]) });
    new MatchNetBridge(ctx).broadcastHostCombatEvents();
    expect(g.session.eventChannel.sent).toEqual([]);
    expect(pool.spawn).not.toHaveBeenCalled();
  });

  it('キル・スコア・VFX をローカル反映してゲストへ配信する', () => {
    const world = makeWorld();
    const g = hostSession('g1');
    const { ctx, pool } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [g]) });
    world.recentKills.push({ attackerId: 'g1', victimId: 'p1', x: 0, y: 0 });
    // 自分以外が倒れた 2 回だけ笑い声を鳴らす
    for (let i = 0; i < 2; i++) world.recentKills.push({ attackerId: 'p1', victimId: 'g1', x: 0, y: 0 });
    world.recentScorePopups.push({ x: 1, y: 2, z: 3, amount: 100, category: 'kill_weapon' });
    world.recentExplosions.push({
      eventId: 1,
      x: 0,
      y: 0,
      z: 0,
      radius: 3,
      explosionClass: 'small',
      attackerId: null,
    } as never);
    new MatchNetBridge(ctx).broadcastHostCombatEvents();
    expect(ctx.audio.playPlayerDeathLaugh).toHaveBeenCalledTimes(2);
    expect(pool.spawn).toHaveBeenCalledWith(1, 2, 3, 100, 'kill_weapon');
    const msgs = sentJson(g.session.eventChannel);
    expect(msgs.map((m) => m.type)).toEqual(['PLAYER_KILL_SFX', 'SCORE_POPUP', 'VFX_EVENTS']);
    expect(msgs[0]).toEqual({ type: 'PLAYER_KILL_SFX', attackerId: 'g1', victimId: 'p1' });
    expect(msgs[1]).toEqual({ type: 'SCORE_POPUP', x: 1, y: 2, z: 3, amount: 100, category: 'kill_weapon' });
  });

  it('VFX が無ければ VFX_EVENTS を送らない', () => {
    const world = makeWorld();
    const g = hostSession('g1');
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [g]) });
    new MatchNetBridge(ctx).broadcastHostCombatEvents();
    expect(g.session.eventChannel.sent).toEqual([]);
  });

  it.each([
    { ownerId: 'p1', type: 'completed', local: 1, g1: 0 },
    { ownerId: 'g1', type: 'completed', local: 0, g1: 1 },
    { ownerId: 'bot', type: 'completed', local: 0, g1: 0 },
    { ownerId: 'p1', type: 'started', local: 0, g1: 0 },
    { ownerId: 'p1', type: 'failed', local: 0, g1: 0 },
    { ownerId: 'g1', type: 'cancelled', local: 0, g1: 0 },
  ] as const)('ミッション成功音は達成した本人だけに鳴らす ($ownerId / $type)', ({ ownerId, type, local, g1 }) => {
    const world = makeWorld();
    const guest = hostSession('g1');
    const other = hostSession('g2');
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [guest, other]) });
    world.vehicleMissions.recentEvents.push({
      ownerId,
      type,
      vehicleId: 'v1',
      missionId: 'm1',
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
    });
    new MatchNetBridge(ctx).broadcastHostCombatEvents();
    expect(ctx.audio.playMissionComplete).toHaveBeenCalledTimes(local);
    expect(sentJson(guest.session.eventChannel)).toEqual(g1 ? [{ type: 'MISSION_COMPLETE_SFX' }] : []);
    expect(other.session.eventChannel.sent).toEqual([]);
  });

  it('HUD 通知: kill は全員、それ以外は対象者だけ（ローカルは自分宛てのみ表示）', () => {
    const world = makeWorld();
    const g1 = hostSession('g1');
    const g2 = hostSession('g2');
    const g3 = hostSession('g3', { eventState: 'closed' });
    const { ctx, notice } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [g1, g2, g3]) });
    world.recentHudNotices.push({ kind: 'kill', text: 'k', playerId: 'g1' });
    world.recentHudNotices.push({ kind: 'pickup', text: 'mine', playerId: 'p1' });
    world.recentHudNotices.push({ kind: 'vehicle', text: 'car', playerId: 'p1' });
    world.recentHudNotices.push({ kind: 'pickup', text: 'g2only', playerId: 'g2' });
    world.recentHudNotices.push({ kind: 'pickup', text: 'closed', playerId: 'g3' });
    new MatchNetBridge(ctx).broadcastHostCombatEvents();
    expect(notice.pushCenterNotice.mock.calls).toEqual([
      ['k', 'kill'],
      ['mine', 'pickup'],
    ]);
    expect(notice.showVehicleBanner).toHaveBeenCalledWith('car');
    expect(sentJson(g1.session.eventChannel)).toEqual([{ type: 'HUD_NOTICE', kind: 'kill', text: 'k' }]);
    expect(sentJson(g2.session.eventChannel)).toEqual([
      { type: 'HUD_NOTICE', kind: 'kill', text: 'k' },
      { type: 'HUD_NOTICE', kind: 'pickup', text: 'g2only' },
    ]);
    expect(g3.session.eventChannel.sent).toEqual([]);
  });
});

describe('sendToOpenGuests（ホスト）', () => {
  it('除外先・閉じたチャネルを除いて送信し、記録は常に行う', () => {
    const a = hostSession('a');
    const b = hostSession('b');
    const c = hostSession('c', { eventState: 'closed' });
    const recorder = { recordEvent: vi.fn(), recordState: vi.fn() };
    const { ctx } = makeCtx({
      getHostSessions: vi.fn(() => [a, b, c]),
      getReplayRecorder: vi.fn(() => recorder as never),
    });
    new MatchNetBridge(ctx).sendToOpenGuests({ type: 'X' }, 'a');
    expect(a.session.eventChannel.sent).toEqual([]);
    expect(b.session.eventChannel.sent).toEqual(['{"type":"X"}']);
    expect(c.session.eventChannel.sent).toEqual([]);
    expect(recorder.recordEvent).toHaveBeenCalledWith('{"type":"X"}');
  });
});

describe('broadcastPeriodicHostSync（ホスト）', () => {
  it('ワールドが無い、またはゲストも記録も無ければ何もしない', () => {
    const g = hostSession('g1');
    const { ctx } = makeCtx({ getHostSessions: vi.fn(() => [g]) });
    new MatchNetBridge(ctx).broadcastPeriodicHostSync(12);
    expect(g.session.eventChannel.sent).toEqual([]);
    expect(g.session.stateChannel.sent).toEqual([]);
    const world = makeWorld();
    const spy = vi.spyOn(world.players, 'values');
    const { ctx: ctx2 } = makeCtx({ getWorld: vi.fn(() => world) });
    new MatchNetBridge(ctx2).broadcastPeriodicHostSync(12);
    expect(spy).not.toHaveBeenCalled();
  });

  it('記録が無くてもゲストがいれば配信する', () => {
    const world = makeWorld();
    const g = hostSession('g1');
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [g]) });
    new MatchNetBridge(ctx).broadcastPeriodicHostSync(6);
    expect(sentJson(g.session.eventChannel).map((m) => m.type)).toEqual(['world_sync']);
    expect(g.session.stateChannel.sent).toHaveLength(1);
  });

  it('ティック周期に応じてスナップショット・world_sync・レーダーを送る', () => {
    const world = makeWorld();
    const g = hostSession('g1');
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [g]) });
    const bridge = new MatchNetBridge(ctx);
    bridge.broadcastPeriodicHostSync(1);
    expect(g.session.eventChannel.sent).toEqual([]);
    expect(g.session.stateChannel.sent).toEqual([]);
    bridge.broadcastPeriodicHostSync(3);
    expect(g.session.stateChannel.sent).toHaveLength(1);
    expect(g.session.eventChannel.sent).toEqual([]);
    world.recentPickups.push({} as never);
    bridge.broadcastPeriodicHostSync(4);
    expect(sentJson(g.session.eventChannel).map((m) => m.type)).toEqual(['world_sync']);
    world.recentPickups.length = 0;
    g.session.stateChannel.sent.length = 0;
    bridge.broadcastPeriodicHostSync(12);
    // スナップショット + レーダー（1 プレイヤー = 4 バイト）
    expect(g.session.stateChannel.sent.map((b) => b.byteLength % 12)).toEqual([6, 4]);
  });

  it('観戦者には全エンティティ、プレイヤーには AOI 内のみ、閉じたチャネルには送らない', () => {
    const world = makeWorld();
    const far = world.addPlayer('g1', 'Far', false);
    far.x = 100000;
    far.y = 100000;
    const g = hostSession('g1');
    const spec = hostSession('s1', { isSpectator: true });
    const closed = hostSession('c1', { stateState: 'closed' });
    const unknown = hostSession('u1');
    const { ctx } = makeCtx({ getWorld: vi.fn(() => world), getHostSessions: vi.fn(() => [g, spec, closed, unknown]) });
    new MatchNetBridge(ctx).broadcastPeriodicHostSync(3);
    const specCount = decodeSnapshotPacket(spec.session.stateChannel.sent[0]).entities.length;
    const guestEntities = decodeSnapshotPacket(g.session.stateChannel.sent[0]).entities;
    expect(specCount).toBeGreaterThan(guestEntities.length);
    expect(guestEntities.length).toBeGreaterThanOrEqual(1);
    expect(decodeSnapshotPacket(unknown.session.stateChannel.sent[0]).entities).toHaveLength(specCount);
    expect(closed.session.stateChannel.sent).toEqual([]);
  });

  it('全体のスナップショットは 1 回だけ作り、記録・観戦者・位置不明のゲストで共有する', () => {
    const world = makeWorld();
    world.addPlayer('g1', 'Guest', false);
    const specs = [hostSession('s1', { isSpectator: true }), hostSession('s2', { isSpectator: true })];
    const unknown = hostSession('u1');
    const g = hostSession('g1');
    const recorder = { recordEvent: vi.fn(), recordState: vi.fn() };
    const { ctx } = makeCtx({
      getWorld: vi.fn(() => world),
      getHostSessions: vi.fn(() => [...specs, unknown, g]),
      getReplayRecorder: vi.fn(() => recorder as never),
    });
    new MatchNetBridge(ctx).broadcastPeriodicHostSync(3);
    const recorded = recorder.recordState.mock.calls[0][0] as ArrayBuffer;
    expect(decodeSnapshotPacket(recorded).serverTick).toBe(3);
    for (const hs of [...specs, unknown]) expect(hs.session.stateChannel.sent[0]).toBe(recorded);
    expect(g.session.stateChannel.sent[0]).not.toBe(recorded);
  });

  it('レーダーは開いている状態チャネルにだけ送り、記録にも残す', () => {
    const world = makeWorld();
    const g = hostSession('g1');
    const closed = hostSession('c1', { stateState: 'closed' });
    const recorder = { recordEvent: vi.fn(), recordState: vi.fn() };
    const { ctx } = makeCtx({
      getWorld: vi.fn(() => world),
      getHostSessions: vi.fn(() => [g, closed]),
      getReplayRecorder: vi.fn(() => recorder as never),
    });
    new MatchNetBridge(ctx).broadcastPeriodicHostSync(12);
    expect(closed.session.stateChannel.sent).toEqual([]);
    expect(recorder.recordState.mock.calls.map((c) => (c[0] as ArrayBuffer).byteLength)).toContain(4);
  });
});
