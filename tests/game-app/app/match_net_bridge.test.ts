import { describe, expect, it, vi } from 'vitest';
import type {
  MapWaitLobbyError as MapWaitLobbyErrorType,
  MatchNetBridge as MatchNetBridgeType,
  MatchNetContext,
} from '../../../src/game-app/app/MatchNetBridge';
import type { HostSessionEntry } from '../../../src/game-app/app/screens/LobbyScreens';
import { PLAYER_COLORS } from '../../../src/game-app/game/constants';
import {
  mocks,
  MapWaitLobbyError,
  MatchNetBridge,
  CONFIG,
  OV,
  channel,
  type FakeSession,
  hostSession,
  sentJson,
  makeCtx,
  makeWorld,
  flush,
} from '../../helpers/app/netBridgeFixture';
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
