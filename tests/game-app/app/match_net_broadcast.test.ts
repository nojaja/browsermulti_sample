import { describe, expect, it, vi } from 'vitest';
import type { MatchNetContext } from '../../../src/game-app/app/MatchNetBridge';
import {
  decodeSnapshotPacket,
  encodeRadarPositionsPacket,
  encodeSnapshotPacket,
} from '../../../src/game-app/net/BinaryProtocol';
import type { ChannelReadyState } from '../../../src/game-app/net/RoomSignaling';
import {
  mocks,
  MatchNetBridge,
  CONFIG,
  channel,
  hostSession,
  sentJson,
  makeCtx,
  makeWorld,
  flush,
} from '../../helpers/app/netBridgeFixture';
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
