import { loadV4MapProject } from '../../map/MapData';
import { packOpfsMapAsTarGz } from '../../map/opfsMapStorage';
import type { AudioEngine } from '../engine/audio/AudioEngine';
import { PLAYER_COLORS } from '../game/constants';
import type { MatchConfig } from '../game/rules/GameRules';
import type { WorldState } from '../game/WorldState';
import type { ScorePopupCategory } from '../game/WorldTypes';
import {
  decodeInputPacket,
  decodeRadarPositionsPacket,
  decodeSnapshotPacket,
  encodeRadarPositionsPacket,
  encodeSnapshotPacket,
  filterEntitiesByAOI,
} from '../net/BinaryProtocol';
import { applyGuestProfileUpdate, type LobbyMatchSettings } from '../net/LobbyState';
import { encodeMapTransferMessages, MapTransferReceiver } from '../net/MapTransferProtocol';
import {
  applyMatchEndPayload,
  applyRadarPositions,
  applyVfxEventsPayload,
  applyWorldSyncPayload,
  buildHostSnapshotEntities,
  buildVfxEventsPayload,
  buildWorldSyncPayload,
  type MatchEndPayload,
  type MatchPlayerInfo,
  type SnapshotInterpolator,
  type VfxEventsPayload,
  type WorldSyncPayload,
} from '../net/PeerSync';
import type { ReplayRecorder } from '../net/ReplayRecorder';
import type { PeerMessageChannel } from '../net/RoomSignaling';
import { parseMatchSeedMessage } from '../net/SeedSync';
import type { FloatingScorePool } from '../ui/FloatingScorePool';
import type { LobbyChatMessage, LobbyParticipant, LobbyRoomPanel } from '../ui/LobbyRoomPanel';
import type { NotificationStack } from '../ui/NotificationStack';
import type { HostSessionEntry } from './screens/LobbyScreens';
import type { StorageService } from './StorageService';

/**
 * MatchNetBridge が GameApp の状態へアクセスするためのコンテキスト
 */
export interface MatchNetContext {
  storage: StorageService;
  audio: AudioEngine;
  getWorld: () => WorldState | null;
  getLocalPlayerId: () => string;
  getHostSessions: () => HostSessionEntry[];
  getActiveMatchConfig: () => MatchConfig | null;
  getMatchInProgress: () => boolean;
  setMatchInProgress: (v: boolean) => void;
  getActiveRoomId: () => string | null;
  getGuestStateChannel: () => PeerMessageChannel<ArrayBuffer> | null;
  getGuestEventChannel: () => PeerMessageChannel<string> | null;
  getGuestInterpolator: () => SnapshotInterpolator;
  getNoticeStack: () => NotificationStack;
  getFloatingPool: () => FloatingScorePool;
  getLobbyPanel: () => LobbyRoomPanel | null;
  getLobbySettings: (ov: HTMLDivElement) => LobbyMatchSettings;
  sendMatchSeed: (channel: { send(data: string): void }) => void;
  buildMatchPlayersPayload: () => MatchPlayerInfo[];
  onGuestLobbyConnected: () => void;
  onGuestSettingsReceived: (settings: LobbyMatchSettings) => void;
  onGuestKicked: (reason: string) => void;
  setHostDistributedSeed: (seed: number) => void;
  startMatchAsGuest: (
    config: MatchConfig,
    assignedId: string,
    guestCount: number,
    players?: MatchPlayerInfo[],
    isSpectator?: boolean,
  ) => Promise<void>;
  stopGameLoop: () => void;
  showTitleScreen: () => void;
  showGuestJoinScreen: (prefillRoomId: string, alreadyConnected: boolean) => void;
  showResultScreen: () => void;
  /** 記録中のリプレイ（隠しモードで記録 ON のホストのみ。replay_and_free_camera_spec §2.2） */
  getReplayRecorder?: () => ReplayRecorder | null;
}

/** 試合中のためホストがマップ配布を拒否し、ロビー待機を指示した場合のエラー */
export class MapWaitLobbyError extends Error {
  readonly mapId: string;
  readonly reason: string;

  /**
   * MapWaitLobbyError を生成する
   * @param mapId 対象マップ ID
   * @param reason ロビー待機となった理由
   */
  constructor(mapId: string, reason: string) {
    super(`Map "${mapId}" transfer deferred (${reason}); waiting in lobby.`);
    this.name = 'MapWaitLobbyError';
    this.mapId = mapId;
    this.reason = reason;
  }
}

/**
 * ホスト・ゲスト間の P2P メッセージ処理および定期スナップショット配信を担当するブリッジ
 */
export class MatchNetBridge {
  private readonly mapTransferReceiver = new MapTransferReceiver();

  /**
   * ネットブリッジを初期化する。
   * @param ctx GameApp 状態アクセスコンテキスト
   */
  constructor(private readonly ctx: MatchNetContext) {}

  /**
   * ゲスト側: ホストへ map_request を送り tar.gz データを取得する（試合中は MapWaitLobbyError）
   * @param mapId マップ ID
   * @returns tar.gz バイト列
   */
  async requestMapFromHost(mapId: string): Promise<Uint8Array> {
    const ch = this.ctx.getGuestEventChannel();
    if (!ch || ch.readyState !== 'open') {
      throw new Error('Guest event channel is not open for map transfer');
    }
    const result = await this.mapTransferReceiver.waitForMap(mapId, (json) => ch.send(json));
    if (result.waitLobby) {
      throw new MapWaitLobbyError(mapId, result.reason);
    }
    return result.data;
  }

  /**
   * 試合中の途中参加ゲスト処理
   * @param hostSession 対象ゲストのホストセッション情報
   */
  handleMidGameGuestJoin(hostSession: HostSessionEntry): void {
    const world = this.ctx.getWorld();
    const activeMatchConfig = this.ctx.getActiveMatchConfig();
    if (!this.ctx.getMatchInProgress() || !world || !activeMatchConfig) return;
    const { session } = hostSession;
    const hostSessions = this.ctx.getHostSessions();

    if (!hostSession.isSpectator && !world.players.has(hostSession.peerId)) {
      const joinedPlayer = world.addPlayer(
        hostSession.peerId,
        hostSession.guestName ?? `Guest-${hostSession.peerId}`,
        false,
        hostSession.guestColorIndex,
      );
      /**
       * 途中参加ゲストのバイナリ入力パケットをデコードしワールドへ適用する。
       * @param stateEv メッセージイベント
       */
      session.stateChannel.onmessage = (stateEv) => {
        if (stateEv.data instanceof ArrayBuffer) {
          this.ctx.getWorld()?.applyInput(hostSession.peerId, decodeInputPacket(stateEv.data));
        }
      };
      const joinedInfo: MatchPlayerInfo = {
        id: joinedPlayer.id,
        name: joinedPlayer.name,
        isBot: false,
        colorIndex: joinedPlayer.colorIndex,
      };
      const joinedMsg = JSON.stringify({ type: 'player_joined', player: joinedInfo });
      this.recorder()?.recordEvent(joinedMsg);
      for (const other of hostSessions) {
        if (other !== hostSession && other.session.eventChannel.readyState === 'open') {
          other.session.eventChannel.send(joinedMsg);
        }
      }
    }

    const isSpectator = Boolean(hostSession.isSpectator);
    this.ctx.sendMatchSeed(session.eventChannel);
    session.eventChannel.send(
      JSON.stringify({
        type: 'match_start',
        config: activeMatchConfig,
        peerId: hostSession.peerId,
        isSpectator,
        guestCount: hostSessions.filter((hs) => !hs.isSpectator).length,
        players: this.ctx.buildMatchPlayersPayload(),
      }),
    );
    if (!isSpectator) {
      session.eventChannel.send(JSON.stringify({ type: 'world_sync', payload: buildWorldSyncPayload(world) }));
    }
  }

  /**
   * 試合中のゲスト退出処理
   * @param hostSession 退出したゲストのホストセッション情報
   */
  handleGuestMatchDeparture(hostSession: HostSessionEntry): void {
    const world = this.ctx.getWorld();
    if (!world) return;
    const removedPlayer = world.removePlayer(hostSession.peerId);
    if (!removedPlayer) return;
    const guestName = hostSession.guestName ?? removedPlayer.name ?? hostSession.peerId;
    const noticeText = `${guestName} が退出しました`;
    this.ctx.getNoticeStack().pushCenterNotice(noticeText, 'kill');
    this.sendToOpenGuests({ type: 'HUD_NOTICE', kind: 'kill', text: noticeText }, hostSession.peerId);
    this.sendToOpenGuests({ type: 'PLAYER_LEFT', peerId: hostSession.peerId }, hostSession.peerId);
  }

  /**
   * ホスト側ゲストイベントメッセージ処理
   * @param ov ロビーオーバーレイ要素
   * @param hostSession 送信元ゲストセッション
   * @param rawData 受信したJSON文字列
   * @param syncParticipants 参加者一覧同期コールバック
   * @param broadcastSystemMessage システムメッセージ配信コールバック
   * @param broadcastLobbyChat ロビーチャット配信コールバック
   */
  handleHostGuestMessage(
    ov: HTMLDivElement,
    hostSession: HostSessionEntry,
    rawData: unknown,
    syncParticipants: () => void,
    broadcastSystemMessage: (text: string) => void,
    broadcastLobbyChat: (chatMsg: LobbyChatMessage) => void,
  ): void {
    try {
      const msg = JSON.parse(rawData as string) as Record<string, unknown>;
      if (msg.type === 'guest_profile') {
        this.applyHostGuestProfileMessage(ov, hostSession, msg, syncParticipants, broadcastSystemMessage);
      } else if (msg.type === 'player_ready') {
        const readyPlayer = this.ctx.getWorld()?.players.get(hostSession.peerId);
        if (readyPlayer) {
          readyPlayer.loading = false;
        }
      } else if (msg.type === 'guest_left_game') {
        this.handleGuestMatchDeparture(hostSession);
      } else if (msg.type === 'map_request' && typeof msg.mapId === 'string') {
        void this.handleHostMapRequest(hostSession, msg.mapId);
      } else if (msg.type === 'lobby_chat' && typeof msg.text === 'string' && msg.text.trim()) {
        const gColorIdx = hostSession.guestColorIndex ?? 1;
        broadcastLobbyChat({
          senderId: hostSession.peerId,
          senderName: hostSession.guestName ?? `Guest-${hostSession.peerId}`,
          colorHex: PLAYER_COLORS[gColorIdx % PLAYER_COLORS.length],
          text: msg.text.trim(),
        });
      }
    } catch {
      // ignore invalid event payload
    }
  }

  /**
   * ゲストプロフィール更新メッセージ適用
   * @param ov ロビーオーバーレイ要素
   * @param hostSession 対象ゲストセッション
   * @param msg 受信メッセージ
   * @param syncParticipants 参加者一覧同期コールバック
   * @param broadcastSystemMessage システムメッセージ配信コールバック
   */
  private applyHostGuestProfileMessage(
    ov: HTMLDivElement,
    hostSession: HostSessionEntry,
    msg: Record<string, unknown>,
    syncParticipants: () => void,
    broadcastSystemMessage: (text: string) => void,
  ): void {
    const update = applyGuestProfileUpdate(
      {
        peerId: hostSession.peerId,
        guestName: hostSession.guestName,
        announcedJoin: hostSession.announcedJoin,
      },
      { name: msg.name as string | undefined, colorIndex: msg.colorIndex as number | undefined },
    );
    hostSession.guestName = update.guestName;
    hostSession.announcedJoin = update.announcedJoin;
    if (typeof msg.colorIndex === 'number') {
      hostSession.guestColorIndex = msg.colorIndex;
    }
    syncParticipants();
    if (!hostSession.isSpectator) {
      hostSession.session.eventChannel.send(
        JSON.stringify({
          type: 'lobby_settings',
          settings: this.ctx.getLobbySettings(ov),
        }),
      );
    }
    if (update.systemMessage) {
      broadcastSystemMessage(update.systemMessage);
    }
    this.handleMidGameGuestJoin(hostSession);
  }

  /**
   * 処理名: ゲスト受信チャネル設定
   */
  setupGuestReceivers(): void {
    const eventCh = this.ctx.getGuestEventChannel();
    const stateCh = this.ctx.getGuestStateChannel();
    if (!eventCh || !stateCh) return;
    let connectedNotified = false;

    /**
     * チャネル開通時にゲストのプロフィールをホストへ送信する。
     */
    const onChannelOpen = () => {
      const ch = this.ctx.getGuestEventChannel();
      if (ch?.readyState !== 'open') return;
      const profile = this.ctx.storage.loadProfile();
      ch.send(
        JSON.stringify({
          type: 'guest_profile',
          name: profile.name,
          colorIndex: profile.colorIndex,
        }),
      );
      if (!connectedNotified) {
        connectedNotified = true;
        this.ctx.onGuestLobbyConnected();
      }
    };
    if (eventCh.readyState === 'open') {
      onChannelOpen();
    } else {
      eventCh.addEventListener('open', onChannelOpen, { once: true });
    }

    /**
     * ゲストイベントメッセージ受信ハンドラ
     * @param ev メッセージイベント
     */
    eventCh.onmessage = (ev) => {
      const msg = JSON.parse(ev.data as string) as Record<string, unknown>;
      this.handleGuestEventMessage(msg);
    };

    /**
     * ゲスト状態パケット受信ハンドラ
     * @param ev メッセージイベント
     */
    stateCh.onmessage = (ev) => {
      if (ev.data instanceof ArrayBuffer) {
        const world = this.ctx.getWorld();
        if (ev.data.byteLength % 12 !== 6 && world) {
          applyRadarPositions(world, decodeRadarPositionsPacket(ev.data));
        } else {
          const snap = decodeSnapshotPacket(ev.data);
          this.ctx.getGuestInterpolator().pushSnapshot(performance.now(), snap.entities);
        }
      }
    };
  }

  /**
   * ゲスト受信イベントメッセージ振り分け
   * @param msg パース済みJSONメッセージオブジェクト
   */
  /**
   * ホスト側でゲストからの map_request を処理し、開始前のみ tar.gz を配布する
   * @param hostSession 要求元ゲストのセッション
   * @param mapId 要求されたマップ ID
   */
  private async handleHostMapRequest(hostSession: HostSessionEntry, mapId: string): Promise<void> {
    const ch = hostSession.session.eventChannel;
    if (ch.readyState !== 'open') return;
    if (this.ctx.getMatchInProgress() && hostSession.joinedMidGame) {
      ch.send(JSON.stringify({ type: 'map_wait_lobby', mapId, reason: 'match_in_progress' }));
      return;
    }
    const tarGz = await this.resolveMapTarGzForHost(mapId);
    if (!tarGz) {
      if (ch.readyState === 'open') {
        ch.send(JSON.stringify({ type: 'map_wait_lobby', mapId, reason: 'not_found' }));
      }
      return;
    }
    for (const payload of encodeMapTransferMessages(mapId, tarGz)) {
      if (ch.readyState !== 'open') return;
      ch.send(payload);
    }
  }

  /**
   * ホスト配布用に OPFS または静的配信から tar.gz を解決する
   * @param mapId マップ ID
   * @returns tar.gz バイト列（未存在時は null）
   */
  private async resolveMapTarGzForHost(mapId: string): Promise<Uint8Array | null> {
    try {
      let tarGz = await packOpfsMapAsTarGz(mapId);
      if (!tarGz) {
        await loadV4MapProject(mapId).catch(() => null);
        tarGz = await packOpfsMapAsTarGz(mapId);
      }
      return tarGz;
    } catch {
      return null;
    }
  }

  /**
   * ゲスト受信イベントメッセージ振り分け
   * @param msg パース済みJSONメッセージオブジェクト
   */
  private handleGuestEventMessage(msg: Record<string, unknown>): void {
    if (this.mapTransferReceiver.handleMessage(msg)) return;
    const type = msg.type as string;
    if (this.handleGuestLobbyEvent(type, msg)) return;
    if (this.handleGuestWorldEvent(type, msg)) return;
    this.handleGuestHudEvent(type, msg);
  }

  /**
   * ゲスト側ロビー関連イベント処理
   * @param type メッセージ種別
   * @param msg メッセージ本体
   * @returns 処理対象だった場合は true
   */
  private handleGuestLobbyEvent(type: string, msg: Record<string, unknown>): boolean {
    if (type === 'lobby_players' && Array.isArray(msg.players)) {
      this.ctx.getLobbyPanel()?.setParticipants(msg.players as LobbyParticipant[]);
      return true;
    }
    if (type === 'lobby_settings' && msg.settings) {
      const settings = msg.settings as LobbyMatchSettings;
      this.ctx.onGuestSettingsReceived(settings);
      this.prefetchGuestMapIfAvailable(settings.mapId);
      return true;
    }
    if (type === 'kicked' || type === 'room_full') {
      this.ctx.onGuestKicked(String(msg.reason ?? 'ルームから切断されました。'));
      return true;
    }
    if (type === 'lobby_chat') {
      this.ctx.getLobbyPanel()?.addChatMessage({
        senderId: String(msg.senderId ?? ''),
        senderName: String(msg.senderName ?? 'Player'),
        colorHex: String(msg.colorHex ?? '#38bdf8'),
        text: String(msg.text ?? ''),
        isSystem: Boolean(msg.isSystem),
      });
      return true;
    }
    const hostSeed = parseMatchSeedMessage(msg);
    if (hostSeed !== null) {
      this.ctx.setHostDistributedSeed(hostSeed);
      return true;
    }
    if (type === 'match_start') {
      void this.ctx.startMatchAsGuest(
        msg.config as MatchConfig,
        msg.peerId as string,
        msg.guestCount as number,
        msg.players as MatchPlayerInfo[] | undefined,
        Boolean(msg.isSpectator),
      );
      return true;
    }
    if (type === 'return_to_lobby') {
      this.returnGuestToLobbyScreen();
      return true;
    }
    if (type === 'host_ended_game') {
      this.ctx.stopGameLoop();
      this.ctx.setMatchInProgress(false);
      this.ctx.showTitleScreen();
      return true;
    }
    return false;
  }

  /**
   * ロビー設定で通知されたマップを試合開始前に事前取得する
   * @param mapId マップ ID
   */
  private prefetchGuestMapIfAvailable(mapId?: string): void {
    if (!mapId || typeof fetch !== 'function') return;
    void loadV4MapProject(mapId, {
      /**
       * 404 時にホストへマップ配布を要求する
       * @param id マップ ID
       * @returns tar.gz バイト列
       */
      onNotFound: (id) => this.requestMapFromHost(id),
    }).catch(() => {});
  }

  /**
   * 処理名: ゲストのロビー復帰処理
   */
  returnGuestToLobbyScreen(): void {
    this.ctx.setMatchInProgress(false);
    this.ctx.stopGameLoop();
    this.ctx.showGuestJoinScreen(this.ctx.getActiveRoomId() ?? '', true);
  }

  /**
   * ゲスト側ワールド同期イベント処理
   * @param type メッセージ種別
   * @param msg メッセージ本体
   * @returns 処理対象だった場合は true
   */
  private handleGuestWorldEvent(type: string, msg: Record<string, unknown>): boolean {
    const world = this.ctx.getWorld();
    if (!world) return false;
    if (type === 'player_joined' && msg.player) {
      const p = msg.player as MatchPlayerInfo;
      if (!world.players.has(p.id)) {
        world.addPlayer(p.id, p.name, p.isBot, p.colorIndex);
      }
      return true;
    }
    if (!msg.payload) return false;
    if (type === 'match_end') {
      applyMatchEndPayload(world, msg.payload as MatchEndPayload);
      this.ctx.showResultScreen();
      return true;
    }
    if (type === 'world_sync') {
      applyWorldSyncPayload(world, msg.payload as WorldSyncPayload);
      return true;
    }
    if (type === 'VFX_EVENTS') {
      applyVfxEventsPayload(world, msg.payload as VfxEventsPayload);
      return true;
    }
    return false;
  }

  /**
   * ゲスト側HUD・効果音イベント処理
   * @param type メッセージ種別
   * @param msg メッセージ本体
   */
  private handleGuestHudEvent(type: string, msg: Record<string, unknown>): void {
    switch (type) {
      case 'SCORE_POPUP':
        this.ctx
          .getFloatingPool()
          .spawn(
            Number(msg.x ?? 0),
            Number(msg.y ?? 0),
            Number(msg.z ?? 0.5),
            Number(msg.amount ?? 0),
            (msg.category as ScorePopupCategory) ?? 'minor_hit',
          );
        break;
      case 'HUD_NOTICE':
        this.applyGuestHudNotice(msg);
        break;
      case 'PLAYER_KILL_SFX':
        if (msg.victimId !== this.ctx.getLocalPlayerId()) {
          this.ctx.audio.playPlayerDeathLaugh();
        }
        break;
      case 'MISSION_COMPLETE_SFX':
        this.ctx.audio.playMissionComplete();
        break;
      case 'PLAYER_LEFT':
        if (typeof msg.peerId === 'string') {
          this.ctx.getWorld()?.removePlayer(msg.peerId);
        }
        break;
      case 'CHAT':
        this.ctx
          .getNoticeStack()
          .pushChatMessage(
            String(msg.senderId ?? ''),
            String(msg.senderName ?? 'Player'),
            String(msg.colorHex ?? '#38bdf8'),
            String(msg.text ?? ''),
          );
        break;
      default:
        break;
    }
  }

  /**
   * ゲスト側HUD通知バナー適用
   * @param msg 通知メッセージ本体
   */
  private applyGuestHudNotice(msg: Record<string, unknown>): void {
    const text = String(msg.text ?? '');
    const stack = this.ctx.getNoticeStack();
    if (msg.kind === 'vehicle') {
      stack.showVehicleBanner(text);
    } else {
      stack.pushCenterNotice(text, msg.kind === 'pickup' ? 'pickup' : 'kill');
    }
  }

  /**
   * ホスト側キル・スコア・HUD通知イベントのローカル反映およびゲスト配信
   */
  broadcastHostCombatEvents(): void {
    const world = this.ctx.getWorld();
    if (!world) return;
    const localPlayerId = this.ctx.getLocalPlayerId();
    for (const k of world.recentKills) {
      if (k.victimId !== localPlayerId) {
        this.ctx.audio.playPlayerDeathLaugh();
      }
      this.sendToOpenGuests({ type: 'PLAYER_KILL_SFX', attackerId: k.attackerId, victimId: k.victimId }, k.victimId);
    }
    const floatingPool = this.ctx.getFloatingPool();
    for (const sp of world.recentScorePopups) {
      floatingPool.spawn(sp.x, sp.y, sp.z, sp.amount, sp.category);
      this.sendToOpenGuests({ type: 'SCORE_POPUP', ...sp });
    }
    const vfxPayload = buildVfxEventsPayload(world);
    if (vfxPayload) {
      this.sendToOpenGuests({ type: 'VFX_EVENTS', payload: vfxPayload });
    }
    this.broadcastHostHudNotices(world, localPlayerId);
    this.deliverMissionCompleteSfx(world, localPlayerId);
  }

  /**
   * 目的地ミッションを成功させた本人にだけ効果音を鳴らす（ホスト自身はその場で再生し、ゲストへは通知を送る）
   * @param world ワールド状態
   * @param localPlayerId ローカルプレイヤーID
   */
  private deliverMissionCompleteSfx(world: WorldState, localPlayerId: string): void {
    for (const ev of world.vehicleMissions.recentEvents) {
      if (ev.type !== 'completed') continue;
      if (ev.ownerId === localPlayerId) this.ctx.audio.playMissionComplete();
      else this.sendToGuest(ev.ownerId, { type: 'MISSION_COMPLETE_SFX' });
    }
  }

  /**
   * ホスト側HUD通知のローカル表示およびゲスト配信
   * @param world ワールド状態
   * @param localPlayerId ローカルプレイヤーID
   */
  private broadcastHostHudNotices(world: WorldState, localPlayerId: string): void {
    for (const hn of world.recentHudNotices) {
      if (hn.kind === 'kill' || hn.playerId === localPlayerId) {
        this.applyGuestHudNotice({ kind: hn.kind, text: hn.text });
      }
      this.deliverHudNoticeToGuests(hn.kind, hn.text, hn.playerId);
    }
  }

  /**
   * ゲストへのHUD通知配信
   * @param kind 通知種別
   * @param text 通知テキスト
   * @param playerId 対象プレイヤーID
   */
  private deliverHudNoticeToGuests(kind: string, text: string, playerId: string): void {
    const payload = { type: 'HUD_NOTICE', kind, text };
    if (kind === 'kill') {
      this.sendToOpenGuests(payload);
      return;
    }
    this.sendToGuest(playerId, payload);
  }

  /**
   * 特定のゲスト 1 人へのJSON送信（未接続なら何もしない。リプレイには記録しない）
   * @param peerId 送信先ピアID
   * @param payload JSON化する送信オブジェクト
   */
  private sendToGuest(peerId: string, payload: Record<string, unknown>): void {
    const target = this.ctx.getHostSessions().find((hs) => hs.peerId === peerId);
    if (target && target.session.eventChannel.readyState === 'open') {
      target.session.eventChannel.send(JSON.stringify(payload));
    }
  }

  /**
   * 開いているゲストイベントチャネルへのJSONブロードキャスト
   * @param payload JSON化する送信オブジェクト
   * @param excludePeerId 送信対象から除外するピアID
   */
  sendToOpenGuests(payload: Record<string, unknown>, excludePeerId?: string): void {
    const serialized = JSON.stringify(payload);
    // 全員宛ての送信は、観戦ゲストが受け取るものとして除外先に関係なく記録する
    this.recorder()?.recordEvent(serialized);
    for (const hs of this.ctx.getHostSessions()) {
      if (hs.peerId !== excludePeerId && hs.session.eventChannel.readyState === 'open') {
        hs.session.eventChannel.send(serialized);
      }
    }
  }

  /**
   * ホスト側定期ワールド同期配信
   * @param tickCounter 累計ティックカウンタ
   */
  broadcastPeriodicHostSync(tickCounter: number): void {
    const world = this.ctx.getWorld();
    const hostSessions = this.ctx.getHostSessions();
    const recorder = this.recorder();
    if (!world || (hostSessions.length === 0 && !recorder)) return;
    if (tickCounter % 3 === 0) {
      this.broadcastSnapshots(tickCounter);
    }
    if (tickCounter % 6 === 0 || world.recentPickups.length > 0) {
      this.sendToOpenGuests({ type: 'world_sync', payload: buildWorldSyncPayload(world) });
    }
    if (tickCounter % 12 === 0) {
      const coords = Array.from(world.players.values()).map((pl) => ({ x: pl.x, y: pl.y }));
      const pkt = encodeRadarPositionsPacket(coords);
      recorder?.recordState(pkt);
      for (const hs of hostSessions) {
        if (hs.session.stateChannel.readyState === 'open') {
          hs.session.stateChannel.send(pkt);
        }
      }
    }
  }

  /**
   * 記録中のリプレイ
   * @returns 記録中なら記録、そうでなければ null
   */
  private recorder(): ReplayRecorder | null {
    return this.ctx.getReplayRecorder?.() ?? null;
  }

  /**
   * 処理名: スナップショット配信
   * @param tick 現在のシミュレーションティック番号
   */
  private broadcastSnapshots(tick: number): void {
    const world = this.ctx.getWorld();
    if (!world) return;
    const all = buildHostSnapshotEntities(world);
    // AOI で絞らないパケットは記録・観戦ゲスト・位置不明のゲストで中身が同じなので、必要になったとき 1 回だけ作る
    let fullPacket: ArrayBuffer | null = null;
    const recorder = this.recorder();
    if (recorder) {
      fullPacket = encodeSnapshotPacket(tick, all);
      recorder.recordState(fullPacket);
    }
    for (const hs of this.ctx.getHostSessions()) {
      if (hs.session.stateChannel.readyState !== 'open') continue;
      const gp = hs.isSpectator ? undefined : world.players.get(hs.peerId);
      if (gp) {
        hs.session.stateChannel.send(encodeSnapshotPacket(tick, filterEntitiesByAOI(all, gp.x, gp.y, 90)));
        continue;
      }
      fullPacket ??= encodeSnapshotPacket(tick, all);
      hs.session.stateChannel.send(fullPacket);
    }
  }
}
