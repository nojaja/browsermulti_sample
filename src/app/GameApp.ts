import * as THREE from 'three';
import QRCode from 'qrcode';
import { MapId, PLAYER_COLORS } from '../game/constants';
import { MAPS } from '../map/MapData';
import { GameMode, MatchConfig } from '../game/rules/GameRules';
import { WorldState } from '../game/WorldState';
import { ControlPreset, InputAction, InputManager, PlayerInputState } from '../input/InputManager';
import { TouchOverlay } from '../input/TouchOverlay';
import { CameraController, CameraMode } from '../engine/CameraController';
import { ChunkRenderer } from '../engine/ChunkRenderer';
import { SpriteStackRenderer } from '../engine/SpriteStackRenderer';
import { AudioEngine, computeSpatialAttenuationAndPan, getHornSoundProfile } from '../engine/AudioEngine';
import { getTimeOfDayPalette, TimeOfDay } from '../engine/LightingShadowSystem';
import { TileType } from '../map/MapData';
import { StorageService, MobileControlMode } from './StorageService';
import { parseAssetsManifest } from './AssetManifest';
import {
  computeRadarIndicators,
  computeOrbitArrowPositions,
  computeNameTags,
} from '../ui/RadarIndicator';
import {
  ScoreHudManager,
  computeHeartCount,
  resolveActiveWeaponHud,
  resolveActiveBuffsHud,
  resolveHudRankList,
  resolveVehicleHealthHud,
} from '../ui/ScoreHudController';
import { MatchTimerHud } from '../ui/MatchTimerHud';
import { NotificationStack } from '../ui/NotificationStack';
import { FloatingScorePool } from '../ui/FloatingScorePool';
import { WorldHudRenderer } from '../ui/WorldHudRenderer';
import { buildResultBoardData } from '../ui/ResultBoard';
import { LobbyChatMessage, LobbyParticipant, LobbyRoomPanel } from '../ui/LobbyRoomPanel';
import { ScorePopupCategory } from '../game/WorldState';
import manifestCsvRaw from '../../assets/assets_manifest.csv?raw';
import {
  ActiveRoomHandle,
  bindRoomHashListener,
  buildInviteUrl,
  createHostRoom,
  extractRoomIdFromHash,
  generateRoomId,
  joinGuestRoom,
  normalizeRoomId,
  PeerChannelSession,
  PeerMessageChannel,
} from '../net/RoomSignaling';
import {
  applyGuestProfileUpdate,
  canAcceptGuestJoin,
  formatLobbySettingsRows,
  formatSpectateBannerText,
  LobbyMatchSettings,
  nextSpectateTargetId,
} from '../net/LobbyState';
import {
  decodeInputPacket,
  decodeRadarPositionsPacket,
  decodeSnapshotPacket,
  encodeInputPacket,
  encodeRadarPositionsPacket,
  encodeSnapshotPacket,
  filterEntitiesByAOI,
} from '../net/BinaryProtocol';
import {
  applyInterpolatedSnapshot,
  applyMatchEndPayload,
  applyRadarPositions,
  applyWorldSyncPayload,
  buildHostSnapshotEntities,
  buildMatchEndPayload,
  buildWorldSyncPayload,
  getPlayerColorHex,
  MatchEndPayload,
  MatchPlayerInfo,
  SnapshotInterpolator,
  WorldSyncPayload,
} from '../net/PeerSync';

/**
 * アプリケーション全体の画面遷移・ゲームループ・P2P同期を統合管理
 */
export class GameApp {
  private storage = new StorageService();
  private input = new InputManager();
  private audio = new AudioEngine();
  private touchOverlay = new TouchOverlay(this.input);

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private cameraCtrl: CameraController | null = null;
  private chunkRenderer: ChunkRenderer | null = null;
  private spriteRenderer: SpriteStackRenderer | null = null;
  private worldHudRenderer: WorldHudRenderer | null = null;

  private scoreHud = new ScoreHudManager();
  private timerHud = new MatchTimerHud();
  private noticeStack = new NotificationStack();
  private floatingPool = new FloatingScorePool();

  private world: WorldState | null = null;
  private localPlayerId = 'p1';
  private rafId: number | null = null;
  private paused = false;

  // WebRTC ホスト/ゲスト状態 (Trystero ルームシグナリング)
  private activeRoom: ActiveRoomHandle | null = null;
  private hostSessions: Array<{
    peerId: string;
    trysteroPeerId: string;
    session: PeerChannelSession;
    guestName?: string;
    guestColorIndex?: number;
    announcedJoin: boolean;
    isSpectator?: boolean;
  }> = [];
  private guestStateChannel: PeerMessageChannel<ArrayBuffer> | null = null;
  private guestEventChannel: PeerMessageChannel<string> | null = null;
  private guestInterpolator = new SnapshotInterpolator(80);
  private isGuest = false;
  private isMultiplayerHost = false;
  private activeRoomId: string | null = null;
  private activeInviteUrl: string | null = null;
  private activeQrDataUrl: string | null = null;
  private isSpectator = false;
  private spectateTargetId: string | null = null;
  private matchInProgress = false;
  private allowMidGameJoin = false;
  private activeMatchConfig: MatchConfig | null = null;
  private matchEndedSent = false;
  private lastRadioPressed = false;
  private lastVehicleId: string | null = null;
  private lastRadioSlotMask = 0;

  private hudLayer: HTMLDivElement | null = null;
  private overlayLayer: HTMLDivElement | null = null;
  private lobbyPanel: LobbyRoomPanel | null = null;
  private onGuestLobbyConnected: (() => void) | null = null;
  private onGuestSettingsReceived: ((settings: LobbyMatchSettings) => void) | null = null;
  private onGuestKicked: ((reason: string) => void) | null = null;

  constructor(private container: HTMLElement) {
    this.bindGlobalInputs();
  }

  start(): void {
    const settings = this.storage.loadSettings();
    if (settings.controlPreset) {
      this.input.setPreset(settings.controlPreset);
    }
    this.touchOverlay.setControlMode(settings.mobileControlMode);
    const hashRoomId = extractRoomIdFromHash(window.location.hash);
    if (hashRoomId) {
      this.showGuestJoinScreen(hashRoomId);
    } else {
      this.showTitleScreen();
    }
    bindRoomHashListener((roomId) => {
      this.handleRoomHashChange(roomId);
    });
  }

  private handleRoomHashChange(roomId: string): void {
    this.stopGameLoop();
    this.matchInProgress = false;
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.onGuestSettingsReceived = null;
    this.onGuestKicked = null;
    this.hostSessions = [];
    if (this.activeRoom) {
      void this.activeRoom.leave();
      this.activeRoom = null;
    }
    this.showGuestJoinScreen(roomId);
  }

  private bindGlobalInputs(): void {
    const unlockAudio = () => this.audio.unlock();
    window.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
    window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
    window.addEventListener('keydown', (e) => {
      this.audio.unlock();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'AltLeft', 'AltRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (this.isSpectator && this.world && !this.paused) {
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown') {
          this.spectateTargetId = nextSpectateTargetId(
            Array.from(this.world.players.keys()),
            this.spectateTargetId,
            1
          );
          return;
        }
        if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
          this.spectateTargetId = nextSpectateTargetId(
            Array.from(this.world.players.keys()),
            this.spectateTargetId,
            -1
          );
          return;
        }
      }
      this.input.handleKeyDown(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.input.handleKeyUp(e.code);
    });
    window.addEventListener('blur', () => {
      this.touchOverlay.reset();
    });
    window.addEventListener('resize', () => {
      if (this.renderer && this.cameraCtrl) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.renderer.setSize(w, h);
        this.cameraCtrl.resize(w, h);
      }
    });
  }

  private clearOverlay(): void {
    if (this.overlayLayer) {
      this.overlayLayer.remove();
      this.overlayLayer = null;
    }
  }

  private createOverlay(html: string): HTMLDivElement {
    this.clearOverlay();
    const div = document.createElement('div');
    div.className = 'screen-overlay';
    div.innerHTML = `<div class="card">${html}</div>`;
    this.container.appendChild(div);
    this.overlayLayer = div;
    return div;
  }

  showTitleScreen(): void {
    this.stopGameLoop();
    this.isMultiplayerHost = false;
    this.isGuest = false;
    this.hostSessions = [];
    if (this.activeRoom) {
      void this.activeRoom.leave();
      this.activeRoom = null;
    }
    this.activeRoomId = null;
    this.activeInviteUrl = null;
    this.activeQrDataUrl = null;
    const profile = this.storage.loadProfile();
    const stats = this.storage.loadStats();

    const ov = this.createOverlay(`
      <div class="title-logo">TOKYO 2.5D ACTION</div>
      <div class="subtitle">完全クライアントサイド / PC・スマホ対応 / 1〜6人マルチプレイ</div>
      <div class="field" style="margin-bottom:14px">
        <label>プレイヤー名（戦績: ${stats.totalMatches}戦 / ${stats.totalKills}キル）</label>
        <input id="inp-name" type="text" maxlength="16" value="${profile.name}" />
      </div>
      <div class="btn-stack">
        <button id="btn-solo" class="btn btn-primary">🚗 すぐ遊ぶ（1人 / Bot対戦）</button>
        <button id="btn-host" class="btn">📡 ルームを作る（ホスト）</button>
        <button id="btn-join" class="btn">🔗 ルームに参加（ゲスト）</button>
        <button id="btn-settings" class="btn">⚙️ 画質・音量・操作設定</button>
        <button id="btn-credits" class="btn">📜 ライセンス・クレジット</button>
      </div>
    `);

    const saveName = () => {
      const name = (ov.querySelector('#inp-name') as HTMLInputElement).value.trim() || 'Player1';
      this.storage.saveProfile({ ...profile, name });
    };

    ov.querySelector('#btn-solo')!.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      saveName();
      this.showLobbyScreen(false);
    });
    ov.querySelector('#btn-host')!.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      saveName();
      this.showLobbyScreen(true);
    });
    ov.querySelector('#btn-join')!.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      saveName();
      this.showGuestJoinScreen('');
    });
    ov.querySelector('#btn-settings')!.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.showSettingsScreen();
    });
    ov.querySelector('#btn-credits')!.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playUiClick();
      this.showCreditsScreen();
    });
    this.audio.startMenuBgm();
  }

  private showCreditsScreen(): void {
    const entries = parseAssetsManifest(manifestCsvRaw);
    const listHtml = entries
      .map(
        (e) => `<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:0.78rem">
          <strong>${e.sourceName}</strong> (${e.licenseType}) — ${e.author}
          <div style="color:#94a3b8">${e.notes}</div>
        </div>`
      )
      .join('');
    const ov = this.createOverlay(`
      <h2 style="margin-bottom:10px">📜 クレジット・ライセンス台帳</h2>
      <div style="max-height:280px;overflow-y:auto;margin-bottom:14px">${listHtml}</div>
      <button id="btn-back" class="btn btn-primary" style="width:100%">← 戻る</button>
    `);
    ov.querySelector('#btn-back')!.addEventListener('click', () => {
      this.lobbyPanel = null;
      this.onGuestLobbyConnected = null;
      this.showTitleScreen();
    });
  }

  private showLobbyScreen(isMultiplayerHost: boolean): void {
    this.isMultiplayerHost = isMultiplayerHost;
    const profile = this.storage.loadProfile();
    const hostSaved = isMultiplayerHost ? this.storage.loadHostLobbySettings() : null;
    const initialMapId = hostSaved ? hostSaved.mapId : profile.lastMapId;
    const initialMode = hostSaved ? hostSaved.mode : 'points';
    const initialBotCount = hostSaved ? hostSaved.botCount : 2;
    const initialTimeLimit = hostSaved ? hostSaved.timeLimitSec : 300;
    const initialCops = hostSaved ? hostSaved.copsEnabled : true;
    const initialTargetValue = hostSaved ? hostSaved.targetValue : 50000;
    const initialMaxGuests = hostSaved ? hostSaved.maxGuests : 5;
    const initialHostSpectator = hostSaved ? hostSaved.hostSpectator : false;
    const initialAllowMidJoin = hostSaved ? hostSaved.allowMidGameJoin : false;

    let hostName = profile.name;
    const mapOptions = MAPS.map(
      (m) => `<option value="${m.id}" ${m.id === initialMapId ? 'selected' : ''}>${m.name}</option>`
    ).join('');

    const ov = this.createOverlay(`
      <h2 style="margin-bottom:12px">${isMultiplayerHost ? '📡 ホストロビー設定' : '🚗 マッチ設定（1人 / Bot戦）'}</h2>
      ${
        isMultiplayerHost
          ? `<div class="field" style="margin-bottom:10px">
               <label>自分のプレイヤー名</label>
               <div style="display:flex;gap:6px;align-items:center">
                 <input id="inp-host-name" type="text" maxlength="16" value="${hostName}" style="flex:1" />
                 <button id="btn-host-rename" class="btn" type="button" style="white-space:nowrap">名前変更</button>
               </div>
             </div>`
          : ''
      }
      <div class="form-grid">
        <div class="field">
          <label>マップ</label>
          <select id="sel-map">${mapOptions}</select>
        </div>
        <div class="field">
          <label>ゲームモード</label>
          <select id="sel-mode">
            <option value="points" ${initialMode === 'points' ? 'selected' : ''}>Points（スコア戦）</option>
            <option value="frag" ${initialMode === 'frag' ? 'selected' : ''}>Frag（キル数戦）</option>
            <option value="tag" ${initialMode === 'tag' ? 'selected' : ''}>Tag（鬼ごっこ）</option>
          </select>
        </div>
        <div class="field">
          <label>AI Bot 数</label>
          <select id="sel-bots">
            <option value="0" ${initialBotCount === 0 ? 'selected' : ''}>0体（完全ソロ）</option>
            <option value="2" ${initialBotCount === 2 ? 'selected' : ''}>2体</option>
            <option value="3" ${initialBotCount === 3 ? 'selected' : ''}>3体</option>
            <option value="5" ${initialBotCount === 5 ? 'selected' : ''}>5体（フル6人）</option>
          </select>
        </div>
        <div class="field">
          <label>制限時間</label>
          <select id="sel-time">
            <option value="180" ${initialTimeLimit === 180 ? 'selected' : ''}>3分</option>
            <option value="300" ${initialTimeLimit === 300 ? 'selected' : ''}>5分</option>
            <option value="600" ${initialTimeLimit === 600 ? 'selected' : ''}>10分</option>
            <option value="0" ${initialTimeLimit === 0 ? 'selected' : ''}>無制限</option>
          </select>
        </div>
        <div class="field">
          <label>警察（手配度）</label>
          <select id="sel-cops">
            <option value="1" ${initialCops ? 'selected' : ''}>ON</option>
            <option value="0" ${!initialCops ? 'selected' : ''}>OFF</option>
          </select>
        </div>
        <div class="field">
          <label>勝利規定値</label>
          <input id="inp-target" type="number" value="${initialTargetValue}" min="0" step="1000" />
        </div>
        ${
          isMultiplayerHost
            ? `<div class="field">
                 <label>最大ゲスト数</label>
                 <select id="sel-max-guests">
                   <option value="1" ${initialMaxGuests === 1 ? 'selected' : ''}>1名</option>
                   <option value="2" ${initialMaxGuests === 2 ? 'selected' : ''}>2名</option>
                   <option value="3" ${initialMaxGuests === 3 ? 'selected' : ''}>3名</option>
                   <option value="4" ${initialMaxGuests === 4 ? 'selected' : ''}>4名</option>
                   <option value="5" ${initialMaxGuests === 5 ? 'selected' : ''}>5名</option>
                   <option value="6" ${initialMaxGuests === 6 ? 'selected' : ''}>6名</option>
                   <option value="7" ${initialMaxGuests === 7 ? 'selected' : ''}>7名</option>
                 </select>
               </div>
               <div class="field">
                 <label>ホスト参加形態</label>
                 <select id="sel-host-mode">
                   <option value="0" ${!initialHostSpectator ? 'selected' : ''}>プレイヤーとして参加</option>
                   <option value="1" ${initialHostSpectator ? 'selected' : ''}>参照モード（観戦のみ）</option>
                 </select>
               </div>
               <div class="field">
                 <label>途中参加</label>
                 <select id="sel-mid-join">
                   <option value="0" ${!initialAllowMidJoin ? 'selected' : ''}>OFF（開始後は参照モード）</option>
                   <option value="1" ${initialAllowMidJoin ? 'selected' : ''}>ON（途中から即時参加）</option>
                 </select>
               </div>`
            : ''
        }
      </div>
      ${
        isMultiplayerHost
          ? `<div id="host-lobby-panel"></div>
             <div id="invite-area" style="margin-bottom:12px">
               <button id="btn-gen-invite" class="btn" style="width:100%">🔄 新しいルームIDを生成</button>
               <div id="invite-output"></div>
             </div>`
          : ''
      }
      <div class="btn-stack">
        <button id="btn-start-match" class="btn btn-primary">▶ ゲーム開始</button>
        <button id="btn-back" class="btn">← 戻る</button>
      </div>
    `);

    if (isMultiplayerHost) {
      const lobbyPanelEl = ov.querySelector('#host-lobby-panel') as HTMLDivElement;
      const lobbyPanel = new LobbyRoomPanel();
      this.lobbyPanel = lobbyPanel;

      const readLobbySettings = (): LobbyMatchSettings => {
        const mapId = (ov.querySelector('#sel-map') as HTMLSelectElement).value as MapId;
        const mapName = MAPS.find((m) => m.id === mapId)?.name ?? mapId;
        const mode = (ov.querySelector('#sel-mode') as HTMLSelectElement).value as GameMode;
        const botCount = Number((ov.querySelector('#sel-bots') as HTMLSelectElement).value);
        const timeLimitSec = Number((ov.querySelector('#sel-time') as HTMLSelectElement).value);
        const copsEnabled = (ov.querySelector('#sel-cops') as HTMLSelectElement).value === '1';
        const targetValue = Number((ov.querySelector('#inp-target') as HTMLInputElement).value);
        const maxGuests = Number((ov.querySelector('#sel-max-guests') as HTMLSelectElement).value);
        const hostSpectator = (ov.querySelector('#sel-host-mode') as HTMLSelectElement).value === '1';
        const allowMidGameJoin = (ov.querySelector('#sel-mid-join') as HTMLSelectElement).value === '1';
        this.allowMidGameJoin = allowMidGameJoin;
        return {
          mapId,
          mapName,
          mode,
          botCount,
          timeLimitSec,
          copsEnabled,
          targetValue,
          maxGuests,
          allowMidGameJoin,
          hostSpectator,
        };
      };

      const syncLobbySettings = () => {
        const settings = readLobbySettings();
        this.storage.saveHostLobbySettings({
          mapId: settings.mapId,
          mode: settings.mode,
          botCount: settings.botCount,
          timeLimitSec: settings.timeLimitSec,
          copsEnabled: settings.copsEnabled,
          targetValue: settings.targetValue,
          maxGuests: settings.maxGuests,
          hostSpectator: Boolean(settings.hostSpectator),
          allowMidGameJoin: Boolean(settings.allowMidGameJoin),
        });
        for (const hs of this.hostSessions) {
          if (hs.session.eventChannel.readyState === 'open') {
            hs.session.eventChannel.send(JSON.stringify({ type: 'lobby_settings', settings }));
          }
        }
      };

      const buildParticipants = (): LobbyParticipant[] => {
        const hostSpectator = (ov.querySelector('#sel-host-mode') as HTMLSelectElement | null)?.value === '1';
        const list: LobbyParticipant[] = [
          {
            id: 'p1',
            name: hostSpectator ? `${hostName} (参照)` : hostName,
            colorIndex: profile.colorIndex,
            role: 'host',
          },
        ];
        for (const hs of this.hostSessions) {
          if (hs.session.eventChannel.readyState === 'open') {
            list.push({
              id: hs.peerId,
              name: hs.guestName ?? `Guest-${hs.peerId}`,
              colorIndex: hs.guestColorIndex ?? 1,
              role: 'guest',
            });
          }
        }
        return list;
      };

      const syncParticipants = () => {
        const participants = buildParticipants();
        lobbyPanel.setParticipants(participants);
        for (const hs of this.hostSessions) {
          if (hs.session.eventChannel.readyState === 'open') {
            hs.session.eventChannel.send(JSON.stringify({ type: 'lobby_players', players: participants }));
          }
        }
      };

      const broadcastLobbyChat = (chatMsg: LobbyChatMessage) => {
        lobbyPanel.addChatMessage(chatMsg);
        for (const hs of this.hostSessions) {
          if (hs.session.eventChannel.readyState === 'open') {
            hs.session.eventChannel.send(JSON.stringify({ type: 'lobby_chat', ...chatMsg }));
          }
        }
      };

      const broadcastSystemMessage = (text: string) => {
        broadcastLobbyChat({
          senderId: 'system',
          senderName: 'システム',
          colorHex: '#22c55e',
          text,
          isSystem: true,
        });
      };

      const kickGuestById = (targetPeerId: string) => {
        const idx = this.hostSessions.findIndex((hs) => hs.peerId === targetPeerId);
        if (idx < 0) return;
        const target = this.hostSessions[idx];
        const targetName = target.guestName ?? target.peerId;
        if (target.session.eventChannel.readyState === 'open') {
          target.session.eventChannel.send(
            JSON.stringify({ type: 'kicked', reason: 'ホストによりキックされました。' })
          );
        }
        this.hostSessions.splice(idx, 1);
        this.activeRoom?.kickPeer?.(target.trysteroPeerId);
        syncParticipants();
        broadcastSystemMessage(`${targetName} がホストによりキックされました。`);
      };

      lobbyPanel.mount(
        lobbyPanelEl,
        (text) => {
          const hostColor = PLAYER_COLORS[profile.colorIndex % PLAYER_COLORS.length];
          broadcastLobbyChat({
            senderId: 'p1',
            senderName: hostName,
            colorHex: hostColor,
            text,
          });
        },
        { onKick: kickGuestById }
      );
      syncParticipants();

      const hostNameInput = ov.querySelector('#inp-host-name') as HTMLInputElement;
      const hostRenameBtn = ov.querySelector('#btn-host-rename') as HTMLButtonElement;
      const applyHostRename = () => {
        const nextName = hostNameInput.value.trim().slice(0, 16);
        if (!nextName || nextName === hostName) {
          hostNameInput.value = hostName;
          return;
        }
        const prevName = hostName;
        hostName = nextName;
        const latestProfile = this.storage.loadProfile();
        this.storage.saveProfile({ ...latestProfile, name: nextName });
        syncParticipants();
        broadcastSystemMessage(`${prevName} が名前を ${nextName} に変更しました。`);
      };
      hostRenameBtn.addEventListener('click', applyHostRename);
      hostNameInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          applyHostRename();
        }
      });

      ['#sel-map', '#sel-mode', '#sel-bots', '#sel-time', '#sel-cops', '#inp-target', '#sel-max-guests', '#sel-host-mode', '#sel-mid-join'].forEach(
        (selector) => {
          ov.querySelector(selector)?.addEventListener('change', () => {
            syncLobbySettings();
            if (selector === '#sel-host-mode') syncParticipants();
          });
        }
      );

      const out = ov.querySelector('#invite-output') as HTMLDivElement;
      let guestSeq = this.hostSessions.length;

      const renderInviteCard = (roomId: string, url: string, qrDataUrl: string) => {
        out.innerHTML = `
          <div class="invite-card" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)">
            <div class="qr-box">
              <img src="${qrDataUrl}" alt="Invite QR" />
              <div style="font-size:0.75rem">
                このルームIDまたはURLを共有すると、複数人がそのまま参加できます（アンサーコード不要）
              </div>
            </div>
            <div class="field" style="margin-bottom:6px">
              <label>ルームID</label>
              <div style="display:flex;gap:6px;align-items:center">
                <input id="inp-room-id-out" style="flex:1;font-family:monospace;font-size:1.1rem;font-weight:700;letter-spacing:0.15em;text-align:center" readonly value="${roomId}" />
                <button id="btn-copy-room-id" class="btn" type="button" style="white-space:nowrap">📋 IDコピー</button>
              </div>
            </div>
            <div class="field">
              <label>招待URL</label>
              <div style="display:flex;gap:6px;align-items:center">
                <input id="inp-invite-url" class="inp-invite-url" style="flex:1" readonly value="${url}" />
                <button id="btn-copy-invite" class="btn btn-copy-invite" type="button" style="white-space:nowrap">📋 URLコピー</button>
              </div>
            </div>
          </div>
        `;

        const copyRoomBtn = out.querySelector('#btn-copy-room-id') as HTMLButtonElement;
        const roomIdInput = out.querySelector('#inp-room-id-out') as HTMLInputElement;
        copyRoomBtn.addEventListener('click', () => {
          void this.copyWithFeedback(roomId, copyRoomBtn, roomIdInput);
        });

        const copyInviteBtn = out.querySelector('#btn-copy-invite') as HTMLButtonElement;
        const inviteInput = out.querySelector('#inp-invite-url') as HTMLInputElement;
        copyInviteBtn.addEventListener('click', () => {
          void this.copyWithFeedback(url, copyInviteBtn, inviteInput);
        });
      };

      const openHostRoom = async () => {
        if (this.activeRoom) {
          await this.activeRoom.leave();
          this.activeRoom = null;
        }
        this.hostSessions = [];
        syncParticipants();

        const roomId = generateRoomId(6);
        const url = buildInviteUrl(window.location.href, roomId);
        const qrDataUrl = await QRCode.toDataURL(url, { width: 140, margin: 1 });
        this.activeRoomId = roomId;
        this.activeInviteUrl = url;
        this.activeQrDataUrl = qrDataUrl;

        renderInviteCard(roomId, url, qrDataUrl);

        this.activeRoom = createHostRoom(roomId, {
          onGuestJoin: (trysteroPeerId, session) => {
            const currentSettings = readLobbySettings();
            const activePlayerGuests = this.hostSessions.filter((hs) => !hs.isSpectator).length;
            const joinCheck = canAcceptGuestJoin(
              activePlayerGuests,
              currentSettings.maxGuests,
              this.matchInProgress,
              this.allowMidGameJoin
            );
            if (!joinCheck.allowed) {
              if (session.eventChannel.readyState === 'open') {
                session.eventChannel.send(
                  JSON.stringify({ type: 'room_full', reason: joinCheck.reason ?? 'ルームが満員です。' })
                );
              }
              this.activeRoom?.kickPeer?.(trysteroPeerId);
              return;
            }

            const peerId = `guest_${++guestSeq}`;
            const hostSession: {
              peerId: string;
              trysteroPeerId: string;
              session: PeerChannelSession;
              guestName?: string;
              guestColorIndex?: number;
              announcedJoin: boolean;
              isSpectator?: boolean;
            } = { peerId, trysteroPeerId, session, announcedJoin: false, isSpectator: joinCheck.asSpectator };

            session.eventChannel.onmessage = (ev) => {
              try {
                const msg = JSON.parse(ev.data as string);
                if (msg.type === 'guest_profile') {
                  const update = applyGuestProfileUpdate(
                    {
                      peerId: hostSession.peerId,
                      guestName: hostSession.guestName,
                      announcedJoin: hostSession.announcedJoin,
                    },
                    { name: msg.name, colorIndex: msg.colorIndex }
                  );
                  hostSession.guestName = update.guestName;
                  hostSession.announcedJoin = update.announcedJoin;
                  if (typeof msg.colorIndex === 'number') {
                    hostSession.guestColorIndex = msg.colorIndex;
                  }
                  syncParticipants();
                  if (!hostSession.isSpectator) {
                    session.eventChannel.send(
                      JSON.stringify({ type: 'lobby_settings', settings: readLobbySettings() })
                    );
                  }
                  if (update.systemMessage) {
                    broadcastSystemMessage(update.systemMessage);
                  }
                  if (this.matchInProgress && this.world && this.activeMatchConfig) {
                    if (!hostSession.isSpectator) {
                      if (!this.world.players.has(hostSession.peerId)) {
                        const joinedPlayer = this.world.addPlayer(
                          hostSession.peerId,
                          hostSession.guestName,
                          false,
                          hostSession.guestColorIndex
                        );
                        session.stateChannel.onmessage = (stateEv) => {
                          if (stateEv.data instanceof ArrayBuffer) {
                            const inp = decodeInputPacket(stateEv.data);
                            this.world?.applyInput(hostSession.peerId, inp);
                          }
                        };
                        const joinedInfo: MatchPlayerInfo = {
                          id: joinedPlayer.id,
                          name: joinedPlayer.name,
                          isBot: false,
                          colorIndex: joinedPlayer.colorIndex,
                        };
                        for (const other of this.hostSessions) {
                          if (other !== hostSession && other.session.eventChannel.readyState === 'open') {
                            other.session.eventChannel.send(
                              JSON.stringify({ type: 'player_joined', player: joinedInfo })
                            );
                          }
                        }
                      }
                      const playersPayload: MatchPlayerInfo[] = Array.from(this.world.players.values()).map((p) => ({
                        id: p.id,
                        name: p.name,
                        isBot: p.isBot,
                        colorIndex: p.colorIndex,
                      }));
                      session.eventChannel.send(
                        JSON.stringify({
                          type: 'match_start',
                          config: this.activeMatchConfig,
                          peerId: hostSession.peerId,
                          isSpectator: false,
                          guestCount: this.hostSessions.filter((hs) => !hs.isSpectator).length,
                          players: playersPayload,
                        })
                      );
                      session.eventChannel.send(
                        JSON.stringify({ type: 'world_sync', payload: buildWorldSyncPayload(this.world) })
                      );
                    } else {
                      const playersPayload: MatchPlayerInfo[] = Array.from(this.world.players.values()).map((p) => ({
                        id: p.id,
                        name: p.name,
                        isBot: p.isBot,
                        colorIndex: p.colorIndex,
                      }));
                      session.eventChannel.send(
                        JSON.stringify({
                          type: 'match_start',
                          config: this.activeMatchConfig,
                          peerId: hostSession.peerId,
                          isSpectator: true,
                          guestCount: this.hostSessions.filter((hs) => !hs.isSpectator).length,
                          players: playersPayload,
                        })
                      );
                    }
                  }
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
            };

            this.hostSessions.push(hostSession);
            if (!joinCheck.asSpectator) {
              session.eventChannel.send(JSON.stringify({ type: 'lobby_settings', settings: currentSettings }));
            }
            syncParticipants();
          },
          onGuestLeave: (trysteroPeerId) => {
            const idx = this.hostSessions.findIndex((hs) => hs.trysteroPeerId === trysteroPeerId);
            if (idx >= 0) {
              const removed = this.hostSessions[idx];
              this.hostSessions.splice(idx, 1);
              syncParticipants();
              if (removed.announcedJoin) {
                broadcastSystemMessage(`${removed.guestName ?? removed.peerId} が退出しました。`);
              }
            }
          },
        });
      };

      if (this.activeRoom && this.activeRoomId && this.activeInviteUrl && this.activeQrDataUrl) {
        renderInviteCard(this.activeRoomId, this.activeInviteUrl, this.activeQrDataUrl);
        syncLobbySettings();
        syncParticipants();
      } else {
        void openHostRoom();
      }
      ov.querySelector('#btn-gen-invite')!.addEventListener('click', () => {
        void openHostRoom();
      });
    }

    ov.querySelector('#btn-start-match')!.addEventListener('click', () => {
      const mapId = (ov.querySelector('#sel-map') as HTMLSelectElement).value as MapId;
      const mode = (ov.querySelector('#sel-mode') as HTMLSelectElement).value as GameMode;
      const botCount = Number((ov.querySelector('#sel-bots') as HTMLSelectElement).value);
      const timeLimitSec = Number((ov.querySelector('#sel-time') as HTMLSelectElement).value);
      const copsEnabled = (ov.querySelector('#sel-cops') as HTMLSelectElement).value === '1';
      const targetValue = Number((ov.querySelector('#inp-target') as HTMLInputElement).value);
      const hostSpectator =
        isMultiplayerHost && (ov.querySelector('#sel-host-mode') as HTMLSelectElement | null)?.value === '1';
      this.allowMidGameJoin =
        isMultiplayerHost && (ov.querySelector('#sel-mid-join') as HTMLSelectElement | null)?.value === '1';

      const activeGuestsCount = this.hostSessions.filter((hs) => !hs.isSpectator).length;
      if (hostSpectator && botCount === 0 && activeGuestsCount === 0) {
        alert('参照モードでは、ゲスト1名以上または AI Bot 1体以上が必要です。');
        return;
      }
      if (mode === 'tag' && botCount + activeGuestsCount + (hostSpectator ? 0 : 1) < 2) {
        alert('Tagモードは最低2名のプレイヤーが必要です。');
        return;
      }

      this.storage.saveProfile({ ...profile, lastMapId: mapId });
      if (isMultiplayerHost) {
        const maxGuests = Number((ov.querySelector('#sel-max-guests') as HTMLSelectElement).value);
        this.storage.saveHostLobbySettings({
          mapId,
          mode,
          botCount,
          timeLimitSec,
          copsEnabled,
          targetValue,
          maxGuests,
          hostSpectator,
          allowMidGameJoin: this.allowMidGameJoin,
        });
      }
      this.startMatchAsHost(
        { mode, mapId, targetValue, timeLimitSec, copsEnabled, maxWantedLevel: 4 },
        botCount,
        hostSpectator
      );
    });

    ov.querySelector('#btn-back')!.addEventListener('click', () => {
      this.lobbyPanel = null;
      this.onGuestLobbyConnected = null;
      this.hostSessions = [];
      if (this.activeRoom) {
        void this.activeRoom.leave();
        this.activeRoom = null;
      }
      this.showTitleScreen();
    });
  }

  private showGuestJoinScreen(prefillRoomId: string): void {
    const profile = this.storage.loadProfile();
    const ov = this.createOverlay(`
      <h2 style="margin-bottom:12px">🔗 ルームに参加（P2P）</h2>
      <div class="field" style="margin-bottom:10px">
        <label>自分のプレイヤー名</label>
        <div style="display:flex;gap:6px;align-items:center">
          <input id="inp-guest-name" type="text" maxlength="16" value="${profile.name}" style="flex:1" />
          <button id="btn-guest-rename" class="btn" type="button" style="white-space:nowrap">名前変更</button>
        </div>
      </div>
      <div class="field" style="margin-bottom:10px">
        <label>ホストからのルームID（または招待URL）</label>
        <input id="inp-room-id" type="text" placeholder="例: K7M2P9 または #room=K7M2P9 URL" value="${prefillRoomId}" style="font-family:monospace;font-size:1rem;letter-spacing:0.08em" />
      </div>
      <button id="btn-join-room" class="btn btn-primary" style="width:100%;margin-bottom:10px">🚪 ルームに参加</button>
      <div id="join-status"></div>
      <div id="guest-room-settings" style="display:none;margin-top:8px"></div>
      <div id="guest-lobby-panel" style="display:none;margin-top:10px"></div>
      <button id="btn-back" class="btn" style="width:100%;margin-top:8px">← 戻る</button>
    `);

    const guestPanelEl = ov.querySelector('#guest-lobby-panel') as HTMLDivElement;
    const settingsPanelEl = ov.querySelector('#guest-room-settings') as HTMLDivElement;
    const statusEl = ov.querySelector('#join-status') as HTMLDivElement;
    const roomInput = ov.querySelector('#inp-room-id') as HTMLInputElement;
    const guestNameInput = ov.querySelector('#inp-guest-name') as HTMLInputElement;
    const guestRenameBtn = ov.querySelector('#btn-guest-rename') as HTMLButtonElement;

    const applyGuestRename = () => {
      const nextName = guestNameInput.value.trim().slice(0, 16);
      const latest = this.storage.loadProfile();
      if (!nextName) {
        guestNameInput.value = latest.name;
        return;
      }
      if (nextName !== latest.name) {
        this.storage.saveProfile({ ...latest, name: nextName });
      }
      if (this.guestEventChannel?.readyState === 'open') {
        this.guestEventChannel.send(
          JSON.stringify({
            type: 'guest_profile',
            name: nextName,
            colorIndex: latest.colorIndex,
          })
        );
      }
    };
    guestRenameBtn.addEventListener('click', applyGuestRename);
    guestNameInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        applyGuestRename();
      }
    });

    const lobbyPanel = new LobbyRoomPanel();
    this.lobbyPanel = lobbyPanel;
    lobbyPanel.mount(guestPanelEl, (text) => {
      if (this.guestEventChannel?.readyState === 'open') {
        this.guestEventChannel.send(JSON.stringify({ type: 'lobby_chat', text }));
      }
    });
    this.onGuestLobbyConnected = () => {
      statusEl.innerHTML = '<p style="font-size:0.82rem;color:#4ade80">✅ ホストに接続しました！ゲーム開始を待機中...</p>';
      guestPanelEl.style.display = 'block';
      lobbyPanel.addSystemMessage('ホストとの接続に成功しました！ロビーチャットが利用できます。');
    };
    this.onGuestSettingsReceived = (settings) => {
      const rows = formatLobbySettingsRows(settings);
      settingsPanelEl.style.display = 'block';
      settingsPanelEl.innerHTML = `
        <div class="lobby-section-title">現在のゲーム設定</div>
        <div class="lobby-settings-summary">
          ${rows.map((r) => `<div><span style="color:#94a3b8">${r.label}:</span> <strong>${r.value}</strong></div>`).join('')}
        </div>
      `;
    };
    this.onGuestKicked = (reason) => {
      statusEl.innerHTML = `<p style="font-size:0.85rem;color:#f87171">⛔ ${reason}</p>`;
      guestPanelEl.style.display = 'none';
      settingsPanelEl.style.display = 'none';
      if (this.activeRoom) {
        void this.activeRoom.leave();
        this.activeRoom = null;
      }
    };

    const connectToRoom = async () => {
      let raw = roomInput.value.trim();
      if (raw.includes('#room=')) {
        raw = raw.split('#room=')[1];
      }
      const roomId = normalizeRoomId(raw);
      if (!roomId) {
        statusEl.innerHTML = '<p style="font-size:0.8rem;color:#f87171">ルームIDを入力してください。</p>';
        return;
      }
      if (this.activeRoom) {
        await this.activeRoom.leave();
        this.activeRoom = null;
      }
      statusEl.innerHTML = `<p style="font-size:0.8rem">ルーム <b>${roomId}</b> に接続中...（アンサーコード不要）</p>`;
      this.activeRoom = joinGuestRoom(roomId, {
        onHostConnected: (stateCh, eventCh) => {
          this.guestStateChannel = stateCh;
          this.guestEventChannel = eventCh;
          this.isGuest = true;
          this.setupGuestReceivers();
        },
        onHostDisconnected: () => {
          statusEl.innerHTML = '<p style="font-size:0.8rem;color:#f87171">ホストから切断されました。</p>';
        },
      });
    };

    ov.querySelector('#btn-join-room')!.addEventListener('click', () => {
      void connectToRoom();
    });

    ov.querySelector('#btn-back')!.addEventListener('click', () => {
      this.lobbyPanel = null;
      this.onGuestLobbyConnected = null;
      this.onGuestSettingsReceived = null;
      this.onGuestKicked = null;
      if (this.activeRoom) {
        void this.activeRoom.leave();
        this.activeRoom = null;
      }
      this.showTitleScreen();
    });
  }

  private async copyWithFeedback(
    text: string,
    button: HTMLButtonElement,
    inputEl?: HTMLInputElement | HTMLTextAreaElement
  ): Promise<void> {
    const prevLabel = button.textContent ?? 'コピー';
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else if (inputEl) {
        inputEl.focus();
        inputEl.select();
        document.execCommand('copy');
      }
      button.textContent = '✅ コピー済み';
    } catch {
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
        document.execCommand('copy');
        button.textContent = '✅ コピー済み';
      }
    }
    window.setTimeout(() => {
      button.textContent = prevLabel;
    }, 1500);
  }

  private showSettingsScreen(): void {
    const s = this.storage.loadSettings();
    const curPreset = s.controlPreset ?? 'type1';
    const curTod = s.timeOfDay ?? 'noon';
    const curCamMode: CameraMode = s.cameraMode ?? 'aerial';
    const ov = this.createOverlay(`
      <h2 style="margin-bottom:12px">⚙️ 設定</h2>
      <div class="form-grid">
        <div class="field">
          <label>画質プリセット</label>
          <select id="sel-qual">
            <option value="low" ${s.quality === 'low' ? 'selected' : ''}>Low（軽量）</option>
            <option value="medium" ${s.quality === 'medium' ? 'selected' : ''}>Medium（標準）</option>
            <option value="high" ${s.quality === 'high' ? 'selected' : ''}>High（高画質）</option>
          </select>
        </div>
        <div class="field">
          <label>操作方式（PC）</label>
          <select id="sel-ctrl">
            <option value="type1" ${curPreset === 'type1' ? 'selected' : ''}>Type1 (矢印タンク)</option>
            <option value="type2" ${curPreset === 'type2' ? 'selected' : ''}>Type2 (U/I/Z/X)</option>
            <option value="wasd_direct" ${curPreset === 'wasd_direct' ? 'selected' : ''}>WASD モダン (8方向)</option>
          </select>
        </div>
        <div class="field">
          <label>時間帯ライティング</label>
          <select id="sel-tod">
            <option value="noon" ${curTod === 'noon' ? 'selected' : ''}>Noon（昼・標準）</option>
            <option value="dusk" ${curTod === 'dusk' ? 'selected' : ''}>Dusk（夕方・ライト点灯）</option>
            <option value="night" ${curTod === 'night' ? 'selected' : ''}>Night（夜・ヘッドライト）</option>
          </select>
        </div>
        <div class="field">
          <label>カメラモード</label>
          <select id="sel-cam">
            <option value="aerial" ${curCamMode === 'aerial' ? 'selected' : ''}>航空写真（斜め15°）</option>
            <option value="classic" ${curCamMode === 'classic' ? 'selected' : ''}>標準（元の真上角度）</option>
          </select>
        </div>
        <div class="field">
          <label>モバイル操作</label>
          <select id="sel-mob">
            <option value="single_stick" ${s.mobileControlMode === 'single_stick' ? 'selected' : ''}>1スティック</option>
            <option value="two_pedal" ${s.mobileControlMode === 'two_pedal' ? 'selected' : ''}>2ペダル (車)</option>
          </select>
        </div>
        <div class="field">
          <label>マスター音量 (${Math.round(s.masterVolume * 100)}%)</label>
          <input id="inp-vol" type="range" min="0" max="1" step="0.1" value="${s.masterVolume}" />
        </div>
      </div>
      <div class="btn-stack">
        <button id="btn-save" class="btn btn-primary">保存して戻る</button>
      </div>
    `);
    ov.querySelector('#btn-save')!.addEventListener('click', () => {
      const quality = (ov.querySelector('#sel-qual') as HTMLSelectElement).value as 'low' | 'medium' | 'high';
      const controlPreset = (ov.querySelector('#sel-ctrl') as HTMLSelectElement).value as ControlPreset;
      const timeOfDay = (ov.querySelector('#sel-tod') as HTMLSelectElement).value as TimeOfDay;
      const cameraMode = (ov.querySelector('#sel-cam') as HTMLSelectElement).value as CameraMode;
      const mobileControlMode = (ov.querySelector('#sel-mob') as HTMLSelectElement).value as MobileControlMode;
      const masterVolume = Number((ov.querySelector('#inp-vol') as HTMLInputElement).value);
      this.storage.saveSettings({
        ...s,
        quality,
        masterVolume,
        controlPreset,
        timeOfDay,
        cameraMode,
        mobileControlMode,
      });
      this.cameraCtrl?.setMode(cameraMode);
      this.input.setPreset(controlPreset);
      this.touchOverlay.setControlMode(mobileControlMode);
      this.audio.setVolume(masterVolume);
      this.showTitleScreen();
    });
  }

  private setupGuestReceivers(): void {
    if (!this.guestEventChannel || !this.guestStateChannel) return;
    let connectedNotified = false;
    const onChannelOpen = () => {
      if (this.guestEventChannel?.readyState !== 'open') return;
      const profile = this.storage.loadProfile();
      this.guestEventChannel.send(
        JSON.stringify({
          type: 'guest_profile',
          name: profile.name,
          colorIndex: profile.colorIndex,
        })
      );
      if (!connectedNotified) {
        connectedNotified = true;
        this.onGuestLobbyConnected?.();
      }
    };
    if (this.guestEventChannel.readyState === 'open') {
      onChannelOpen();
    } else {
      this.guestEventChannel.addEventListener('open', onChannelOpen, { once: true });
    }
    this.guestEventChannel.onmessage = (ev) => {
      const msg = JSON.parse(ev.data as string);
      if (msg.type === 'lobby_players' && Array.isArray(msg.players)) {
        this.lobbyPanel?.setParticipants(msg.players as LobbyParticipant[]);
      } else if (msg.type === 'lobby_settings' && msg.settings) {
        this.onGuestSettingsReceived?.(msg.settings as LobbyMatchSettings);
      } else if (msg.type === 'kicked' || msg.type === 'room_full') {
        this.onGuestKicked?.(String(msg.reason ?? 'ルームから切断されました。'));
      } else if (msg.type === 'lobby_chat') {
        this.lobbyPanel?.addChatMessage({
          senderId: String(msg.senderId ?? ''),
          senderName: String(msg.senderName ?? 'Player'),
          colorHex: String(msg.colorHex ?? '#38bdf8'),
          text: String(msg.text ?? ''),
          isSystem: Boolean(msg.isSystem),
        });
      } else if (msg.type === 'match_start') {
        this.startMatchAsGuest(
          msg.config as MatchConfig,
          msg.peerId as string,
          msg.guestCount as number,
          msg.players as MatchPlayerInfo[] | undefined,
          Boolean(msg.isSpectator)
        );
      } else if (msg.type === 'player_joined' && this.world && msg.player) {
        const p = msg.player as MatchPlayerInfo;
        if (!this.world.players.has(p.id)) {
          this.world.addPlayer(p.id, p.name, p.isBot, p.colorIndex);
        }
      } else if (msg.type === 'match_end' && this.world && msg.payload) {
        applyMatchEndPayload(this.world, msg.payload as MatchEndPayload);
        this.showResultScreen();
      } else if (msg.type === 'world_sync' && this.world && msg.payload) {
        applyWorldSyncPayload(this.world, msg.payload as WorldSyncPayload);
      } else if (msg.type === 'SCORE_POPUP') {
        this.floatingPool.spawn(
          Number(msg.x ?? 0),
          Number(msg.y ?? 0),
          Number(msg.z ?? 0.5),
          Number(msg.amount ?? 0),
          (msg.category as ScorePopupCategory) ?? 'minor_hit'
        );
      } else if (msg.type === 'HUD_NOTICE') {
        if (msg.kind === 'vehicle') {
          this.noticeStack.showVehicleBanner(String(msg.text ?? ''));
        } else {
          this.noticeStack.pushCenterNotice(
            String(msg.text ?? ''),
            msg.kind === 'pickup' ? 'pickup' : 'kill'
          );
        }
      } else if (msg.type === 'PLAYER_KILL_SFX') {
        if (msg.victimId !== this.localPlayerId) {
          this.audio.playPlayerDeathLaugh();
        }
      } else if (msg.type === 'CHAT') {
        this.noticeStack.pushChatMessage(
          String(msg.senderId ?? ''),
          String(msg.senderName ?? 'Player'),
          String(msg.colorHex ?? '#38bdf8'),
          String(msg.text ?? '')
        );
      }
    };
    this.guestStateChannel.onmessage = (ev) => {
      if (ev.data instanceof ArrayBuffer) {
        if (ev.data.byteLength % 12 !== 6 && this.world) {
          applyRadarPositions(this.world, decodeRadarPositionsPacket(ev.data));
        } else {
          const snap = decodeSnapshotPacket(ev.data);
          this.guestInterpolator.pushSnapshot(performance.now(), snap.entities);
        }
      }
    };
  }

  private startMatchAsGuest(
    config: MatchConfig,
    assignedId: string,
    guestCount: number,
    players?: MatchPlayerInfo[],
    isSpectator = false
  ): void {
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.onGuestSettingsReceived = null;
    this.onGuestKicked = null;
    this.audio.stopMenuBgm();
    this.clearOverlay();
    this.paused = false;
    this.isSpectator = isSpectator;
    this.matchEndedSent = false;
    this.guestInterpolator = new SnapshotInterpolator(80);
    this.world = new WorldState(config);
    if (players && players.length > 0) {
      for (const p of players) {
        this.world.addPlayer(p.id, p.name, p.isBot, p.colorIndex);
      }
    } else {
      this.world.addPlayer('p1', 'Host', false, 0);
      for (let i = 1; i <= guestCount; i++) {
        this.world.addPlayer(`guest_${i}`, `Guest-${i}`, false, i % 6);
      }
    }
    this.localPlayerId = assignedId;
    const firstPlayer = Array.from(this.world.players.values())[0];
    this.spectateTargetId = isSpectator ? (firstPlayer?.id ?? 'p1') : null;
    const lp = isSpectator
      ? firstPlayer
      : (this.world.players.get(this.localPlayerId) ?? firstPlayer);
    this.initThreeScene(this.world);
    if (lp) {
      this.cameraCtrl?.snapTo(lp.x, lp.y);
    }
    this.mountHud();
    this.startGameLoop();
  }

  private startMatchAsHost(config: MatchConfig, botCount: number, hostSpectator = false): void {
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.audio.stopMenuBgm();
    this.clearOverlay();
    this.paused = false;
    this.isGuest = false;
    this.isSpectator = hostSpectator;
    this.matchInProgress = true;
    this.activeMatchConfig = config;
    this.matchEndedSent = false;
    this.world = new WorldState(config);
    const profile = this.storage.loadProfile();
    this.localPlayerId = hostSpectator ? '' : 'p1';
    const localPlayer = hostSpectator
      ? null
      : this.world.addPlayer(this.localPlayerId, profile.name, false, profile.colorIndex);

    for (let i = 0; i < botCount; i++) {
      this.world.addPlayer(`bot_${i + 1}`, `Bot-${i + 1}`, true);
    }

    // 接続済みゲストを WorldState に追加し、全プレイヤー一覧を確定してから開始通知を送る
    const openGuests = this.hostSessions.filter(
      (hs) => hs.session.eventChannel.readyState === 'open' && !hs.isSpectator
    );
    for (const hs of openGuests) {
      this.world.addPlayer(
        hs.peerId,
        hs.guestName ?? `Guest-${hs.peerId}`,
        false,
        hs.guestColorIndex
      );
      hs.session.stateChannel.onmessage = (ev) => {
        if (ev.data instanceof ArrayBuffer) {
          const inp = decodeInputPacket(ev.data);
          this.world?.applyInput(hs.peerId, inp);
        }
      };
    }

    const playersPayload: MatchPlayerInfo[] = Array.from(this.world.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      colorIndex: p.colorIndex,
    }));

    for (const hs of openGuests) {
      hs.session.eventChannel.send(
        JSON.stringify({
          type: 'match_start',
          config,
          peerId: hs.peerId,
          guestCount: openGuests.length,
          players: playersPayload,
        })
      );
    }

    const focusTarget = localPlayer ?? Array.from(this.world.players.values())[0];
    this.spectateTargetId = hostSpectator ? (focusTarget?.id ?? null) : null;
    this.initThreeScene(this.world);
    if (focusTarget) {
      this.cameraCtrl?.snapTo(focusTarget.x, focusTarget.y);
    }
    this.mountHud();
    this.startGameLoop();
  }

  private initThreeScene(world: WorldState): void {
    this.container.querySelectorAll('canvas').forEach((c) => c.remove());

    const settings = this.storage.loadSettings();
    const tod = settings.timeOfDay ?? 'noon';
    const palette = getTimeOfDayPalette(tod);
    const maxDpr = settings.quality === 'low' ? 1.0 : settings.quality === 'medium' ? 1.5 : 2.0;
    const maxDecals = settings.quality === 'low' ? 256 : settings.quality === 'medium' ? 1024 : 2048;

    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(palette.skyHex);

    const ambient = new THREE.AmbientLight(palette.ambientHex, palette.ambientIntensity);
    const dir = new THREE.DirectionalLight(palette.sunHex, palette.sunIntensity);
    dir.position.set(40, 80, 30);
    this.scene.add(ambient, dir);

    this.chunkRenderer = new ChunkRenderer(world.map, tod);
    this.spriteRenderer = new SpriteStackRenderer(tod, maxDecals);
    this.worldHudRenderer = new WorldHudRenderer();
    this.scene.add(this.chunkRenderer.group, this.spriteRenderer.group, this.worldHudRenderer.group);

    this.cameraCtrl = new CameraController(
      window.innerWidth / Math.max(1, window.innerHeight),
      settings.cameraMode ?? 'aerial'
    );
  }

  private mountHud(): void {
    this.hudLayer?.remove();
    this.scoreHud = new ScoreHudManager();
    this.timerHud = new MatchTimerHud();
    this.noticeStack = new NotificationStack();
    this.floatingPool = new FloatingScorePool();

    const hud = document.createElement('div');
    hud.className = 'hud-layer';
    hud.innerHTML = `
      <div class="hud-top-left">
        <div id="hud-ranks" style="display:flex;flex-direction:column;gap:4px"></div>
        <div id="hud-timer"></div>
      </div>
      <div id="hud-center" class="hud-top-center"></div>
      <div id="hud-wasted"></div>
      <div id="hud-chat" class="hud-bottom-left"></div>
      <div class="hud-top-right">
        <button id="hud-pause" class="hud-pause-btn">⏸ メニュー</button>
        <div id="hud-self" class="hud-box"></div>
      </div>
    `;
    this.container.appendChild(hud);
    this.container.appendChild(this.touchOverlay.root);
    this.hudLayer = hud;

    hud.querySelector('#hud-pause')!.addEventListener('click', () => {
      this.paused = true;
      this.showPauseMenu();
    });
  }

  private showPauseMenu(): void {
    this.touchOverlay.reset();
    const ov = this.createOverlay(`
      <h2 style="margin-bottom:12px">⏸ ポーズメニュー</h2>
      <p style="font-size:0.8rem;color:#94a3b8;margin-bottom:14px">
        Type1: ↑↓←→=移動・旋回 / LeftCtrl=攻撃 / Enter=乗降 / Space=ジャンプ・ハンドブレーキ / Z・X=武器切替 / 1・2・3=武器切替(徒歩)・ラジオ局切替(車) / R=ラジオ切替 / Tab=Special / LeftAlt+方向=カメラ移動
      </p>
      <div class="btn-stack">
        <button id="btn-resume" class="btn btn-primary">▶ ゲームに戻る</button>
        <button id="btn-finish" class="btn btn-danger">🏁 試合を終了してリザルトへ</button>
        <button id="btn-quit" class="btn">🏠 タイトルへ戻る</button>
      </div>
    `);
    ov.querySelector('#btn-resume')!.addEventListener('click', () => {
      this.paused = false;
      this.clearOverlay();
    });
    ov.querySelector('#btn-finish')!.addEventListener('click', () => {
      this.clearOverlay();
      this.world?.rules.forceFinish();
      this.paused = false;
    });
    ov.querySelector('#btn-quit')!.addEventListener('click', () => {
      this.showTitleScreen();
    });
  }

  private startGameLoop(): void {
    this.lastVehicleId = null;
    this.lastRadioSlotMask = 0;
    this.lastRadioPressed = false;
    let lastTime = performance.now();
    let acc = 0;
    const fixedDt = 1 / 60;
    let tickCounter = 0;
    let lastSampledInput: PlayerInputState | null = null;

    const frame = (now: number) => {
      this.rafId = requestAnimationFrame(frame);
      if (!this.world || !this.renderer || !this.scene || !this.cameraCtrl || !this.spriteRenderer) return;

      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!this.paused) {
        acc += rawDt;
        while (acc >= fixedDt) {
          const inp = this.input.sampleState();
          lastSampledInput = inp;
          if (this.isGuest) {
            if (!this.isSpectator && this.guestStateChannel?.readyState === 'open') {
              this.guestStateChannel.send(encodeInputPacket(inp));
            }
          } else {
            if (!this.isSpectator) {
              this.world.applyInput(this.localPlayerId, inp);
            }
            this.world.step(fixedDt);
            const lp = this.world.players.get(this.localPlayerId);
            const lx = lp?.x ?? 0;
            const ly = lp?.y ?? 0;

            for (const s of this.world.recentShots) {
              if (s.playerId === this.localPlayerId || Math.hypot(s.x - lx, s.y - ly) < 35) {
                this.audio.playShot(s.weaponId);
              }
            }
            for (const mh of this.world.recentMeleeHits) {
              if (mh.attackerId === this.localPlayerId || Math.hypot(mh.x - lx, mh.y - ly) < 35) {
                this.audio.playPunchHit();
              }
            }
            for (const exp of this.world.recentExplosions) {
              this.audio.playExplosion(Math.hypot(exp.x - lx, exp.y - ly));
              this.cameraCtrl?.triggerExplosionShake(exp.x, exp.y, exp.explosionClass);
            }
            for (const col of this.world.recentCollisions) {
              if (Math.hypot(col.x - lx, col.y - ly) < 40) {
                this.audio.playCollision(col.speed);
              }
            }
            for (const ro of this.world.recentVehicleRunOvers) {
              const dist = Math.hypot(ro.x - lx, ro.y - ly);
              if (dist < 45) {
                this.audio.playVehicleRunOver(dist, ro.speed);
              }
            }
            for (const pk of this.world.recentPickups) {
              if (pk.playerId === this.localPlayerId) {
                this.audio.playPickup();
              }
            }
            if (this.world.recentWantedIncreases.includes(this.localPlayerId)) {
              this.audio.playPoliceRadio();
            }
            for (const k of this.world.recentKills) {
              if (k.victimId !== this.localPlayerId) {
                this.audio.playPlayerDeathLaugh();
              }
              for (const hs of this.hostSessions) {
                if (hs.peerId !== k.victimId && hs.session.eventChannel.readyState === 'open') {
                  hs.session.eventChannel.send(
                    JSON.stringify({ type: 'PLAYER_KILL_SFX', attackerId: k.attackerId, victimId: k.victimId })
                  );
                }
              }
            }
            for (const sp of this.world.recentScorePopups) {
              this.floatingPool.spawn(sp.x, sp.y, sp.z, sp.amount, sp.category);
              for (const hs of this.hostSessions) {
                if (hs.session.eventChannel.readyState === 'open') {
                  hs.session.eventChannel.send(JSON.stringify({ type: 'SCORE_POPUP', ...sp }));
                }
              }
            }
            for (const hn of this.world.recentHudNotices) {
              if (hn.kind === 'kill' || hn.playerId === this.localPlayerId) {
                if (hn.kind === 'vehicle') {
                  this.noticeStack.showVehicleBanner(hn.text);
                } else {
                  this.noticeStack.pushCenterNotice(hn.text, hn.kind);
                }
              }
              if (hn.kind === 'kill') {
                for (const hs of this.hostSessions) {
                  if (hs.session.eventChannel.readyState === 'open') {
                    hs.session.eventChannel.send(
                      JSON.stringify({ type: 'HUD_NOTICE', kind: hn.kind, text: hn.text })
                    );
                  }
                }
              } else {
                const targetSession = this.hostSessions.find((hs) => hs.peerId === hn.playerId);
                if (targetSession && targetSession.session.eventChannel.readyState === 'open') {
                  targetSession.session.eventChannel.send(
                    JSON.stringify({ type: 'HUD_NOTICE', kind: hn.kind, text: hn.text })
                  );
                }
              }
            }
          }

          tickCounter++;
          // ホスト: 20Hz で接続ゲストへ AOI スナップショット送信
          if (!this.isGuest && tickCounter % 3 === 0 && this.hostSessions.length > 0) {
            this.broadcastSnapshots(tickCounter);
          }
          // ホスト: 10Hz またはピックアップ発生時に武器・装備・HP・ピックアップ状態を同期
          if (
            !this.isGuest &&
            this.hostSessions.length > 0 &&
            (tickCounter % 6 === 0 || this.world.recentPickups.length > 0)
          ) {
            const syncPayload = buildWorldSyncPayload(this.world);
            for (const hs of this.hostSessions) {
              if (hs.session.eventChannel.readyState === 'open') {
                hs.session.eventChannel.send(JSON.stringify({ type: 'world_sync', payload: syncPayload }));
              }
            }
          }
          // ホスト: 低頻度 (5Hz) で全プレイヤーの粗い座標を配信（AOI 外の方向矢印用）
          if (!this.isGuest && tickCounter % 12 === 0 && this.hostSessions.length > 0) {
            const coords = Array.from(this.world.players.values()).map((pl) => ({ x: pl.x, y: pl.y }));
            const pkt = encodeRadarPositionsPacket(coords);
            for (const hs of this.hostSessions) {
              if (hs.session.stateChannel.readyState === 'open') {
                hs.session.stateChannel.send(pkt);
              }
            }
          }
          acc -= fixedDt;
        }
      }

      if (this.isGuest) {
        if (!this.paused) {
          this.world.elapsedSec += rawDt;
        }
        const interpolated = this.guestInterpolator.sample(performance.now());
        applyInterpolatedSnapshot(this.world, interpolated);
      }

      const local = this.isSpectator
        ? (this.world.players.get(this.spectateTargetId ?? '') ?? Array.from(this.world.players.values())[0])
        : this.world.players.get(this.localPlayerId);
      if (local) {
        const veh = local.vehicleId ? this.world.vehicles.get(local.vehicleId) : null;
        const inVeh = Boolean(veh);
        const currentVehicleId = veh ? veh.id : null;
        if (currentVehicleId !== this.lastVehicleId) {
          if (this.lastVehicleId) {
            this.audio.exitVehicleRadio(this.lastVehicleId);
          }
          if (currentVehicleId) {
            this.audio.enterVehicleRadio(currentVehicleId);
          }
          this.lastVehicleId = currentVehicleId;
        }

        const radioSlotMask = lastSampledInput
          ? lastSampledInput.actions & (InputAction.WEAPON_1 | InputAction.WEAPON_2 | InputAction.WEAPON_3)
          : 0;
        if (inVeh) {
          const rising = radioSlotMask & ~this.lastRadioSlotMask;
          if ((rising & InputAction.WEAPON_1) !== 0) {
            this.audio.selectRadioStation(1);
          } else if ((rising & InputAction.WEAPON_2) !== 0) {
            this.audio.selectRadioStation(2);
          } else if ((rising & InputAction.WEAPON_3) !== 0) {
            this.audio.selectRadioStation(3);
          }
        }
        this.lastRadioSlotMask = radioSlotMask;

        const radioPressed = lastSampledInput ? (lastSampledInput.actions & InputAction.RADIO) !== 0 : false;
        if (veh && radioPressed && !this.lastRadioPressed) {
          this.audio.cycleRadioStation();
        }
        this.lastRadioPressed = radioPressed;

        const speed = veh ? Math.hypot(veh.vx, veh.vy) : Math.hypot(local.vx, local.vy);
        this.audio.updateEngine(Boolean(veh), speed, veh ? veh.gear : 1, rawDt, veh?.category);

        // 空間音響（都市環境音・近接サイレン・クラクション・山手線電車）
        let sirenType: 'none' | 'police' | 'ambulance' = 'none';
        let sirenDist = Infinity;
        let hornActive = false;
        let hornProfile: 'car' | 'truck' = 'car';
        let hornDist = Infinity;
        let hornPan = 0;
        for (const v of this.world.vehicles.values()) {
          if (v.exploded) continue;
          const dx = v.x - local.x;
          const dy = v.y - local.y;
          const d = Math.hypot(dx, dy);
          if (v.sirenActive && d < sirenDist) {
            sirenDist = d;
            sirenType = v.category === 'ambulance' ? 'ambulance' : 'police';
          }
          if (v.honking && d < hornDist) {
            hornActive = true;
            hornDist = d;
            hornProfile = getHornSoundProfile(v.category);
            hornPan = computeSpatialAttenuationAndPan(dx, dy, 55).pan;
          }
        }
        const trainDist = this.world.train.active
          ? Math.hypot(this.world.train.x - local.x, this.world.train.y - local.y)
          : Infinity;
        this.audio.updateSpatialAmbience({
          inGame: true,
          inVehicle: Boolean(veh),
          sirenType,
          sirenDistance: sirenDist,
          hornActive,
          hornProfile,
          hornDistance: hornDist,
          hornPan,
          trainActive: this.world.train.active,
          trainSpeed: this.world.train.speed ?? 0,
          trainDistance: trainDist,
        });
        this.touchOverlay.setInVehicle(Boolean(veh));
        this.noticeStack.setWasted(!local.alive);
        const isPan = lastSampledInput ? (lastSampledInput.actions & InputAction.CAMERA_PAN) !== 0 : false;
        const panX = isPan && lastSampledInput ? lastSampledInput.moveX * 16 : 0;
        const panY = isPan && lastSampledInput ? lastSampledInput.moveY * 16 : 0;
        this.cameraCtrl.update(
          local.x,
          local.y,
          veh ? veh.vx : local.vx,
          veh ? veh.vy : local.vy,
          Boolean(veh),
          rawDt,
          panX,
          panY,
          !local.alive
        );

        // See-Through (Bayer ディザ) 用に自機スクリーン座標・遮蔽判定を更新
        if (this.chunkRenderer) {
          const ndc = new THREE.Vector3(local.x, local.z + 0.8, local.y).project(this.cameraCtrl.camera);
          const screenU = (ndc.x + 1) * 0.5;
          const screenV = (ndc.y + 1) * 0.5;
          const fragZ = (ndc.z + 1) * 0.5;
          const southTile = this.world.getTileAtWorld(local.x, local.y + this.world.map.tileSize);
          const occluded = southTile === TileType.BUILDING;
          const size = this.renderer.getSize(new THREE.Vector2());
          const dpr = this.renderer.getPixelRatio();
          this.chunkRenderer.updateSeeThrough(screenU, screenV, fragZ, size.x * dpr, size.y * dpr, occluded, rawDt);
        }
      }

      // HUD ロールアップ・タイマー・通知・フローティングスコア・ワールド空間 UI 更新
      for (const c of this.world.rules.combatants) {
        this.scoreHud.setTargetScore(c.id, c.score);
      }
      this.scoreHud.update(rawDt);
      this.timerHud.update(this.world.rules.getRemainingSec(), rawDt);
      this.noticeStack.update(rawDt);
      this.floatingPool.update(rawDt);

      if (this.worldHudRenderer && local) {
        const playersArr = Array.from(this.world.players.values());
        const indicators = computeRadarIndicators(local, playersArr);
        const orbitArrows = computeOrbitArrowPositions(
          local.x,
          local.y,
          Boolean(local.vehicleId),
          indicators
        );
        const nameTags = computeNameTags(
          local.id,
          playersArr.map((pl) => ({
            id: pl.id,
            name: pl.name,
            x: pl.x,
            y: pl.y,
            z: pl.z,
            alive: pl.alive,
            invisTimer: pl.invisTimer,
            colorIndex: pl.colorIndex,
            inVehicle: Boolean(pl.vehicleId),
          }))
        );
        this.worldHudRenderer.sync(this.floatingPool, orbitArrows, nameTags);
      }

      this.spriteRenderer.sync(
        this.world,
        rawDt,
        this.isSpectator ? (this.spectateTargetId ?? this.localPlayerId) : this.localPlayerId
      );
      this.renderer.render(this.scene, this.cameraCtrl.camera);
      this.updateHud();

      if (this.world.rules.isFinished()) {
        if (!this.isGuest && !this.matchEndedSent) {
          this.matchEndedSent = true;
          const payload = buildMatchEndPayload(this.world);
          for (const hs of this.hostSessions) {
            if (hs.session.eventChannel.readyState === 'open') {
              hs.session.eventChannel.send(JSON.stringify({ type: 'match_end', payload }));
            }
          }
        }
        this.showResultScreen();
      }
    };
    this.rafId = requestAnimationFrame(frame);
  }

  private broadcastSnapshots(tick: number): void {
    if (!this.world) return;
    const all = buildHostSnapshotEntities(this.world);
    for (const hs of this.hostSessions) {
      if (hs.session.stateChannel.readyState !== 'open') continue;
      if (hs.isSpectator) {
        hs.session.stateChannel.send(encodeSnapshotPacket(tick, all));
        continue;
      }
      const gp = this.world.players.get(hs.peerId);
      const aoi = gp ? filterEntitiesByAOI(all, gp.x, gp.y, 90) : all;
      hs.session.stateChannel.send(encodeSnapshotPacket(tick, aoi));
    }
  }

  private updateHud(): void {
    if (!this.world || !this.hudLayer) return;
    const ranksEl = this.hudLayer.querySelector('#hud-ranks') as HTMLDivElement;
    const timerEl = this.hudLayer.querySelector('#hud-timer') as HTMLDivElement | null;
    const centerEl = this.hudLayer.querySelector('#hud-center') as HTMLDivElement;
    const wastedEl = this.hudLayer.querySelector('#hud-wasted') as HTMLDivElement | null;
    const chatEl = this.hudLayer.querySelector('#hud-chat') as HTMLDivElement | null;
    const selfEl = this.hudLayer.querySelector('#hud-self') as HTMLDivElement;

    const ranked = resolveHudRankList(this.world.rules.getRankedCombatants());
    const world = this.world;
    ranksEl.innerHTML = ranked
      .map((c, idx) => {
        const col = getPlayerColorHex(world, c.id, idx);
        const dispScore = this.scoreHud.getDisplayScore(c.id);
        return `<div class="hud-rank-item" style="border-left-color:${col};color:${col}">
          ${c.isTagTarget ? '👑 ' : ''}${c.name}: $${dispScore.toLocaleString()} (${c.kills}K)
        </div>`;
      })
      .join('');

    const rem = this.world.rules.getRemainingSec();
    if (timerEl) {
      timerEl.innerHTML = this.timerHud.isVisible()
        ? `<div class="hud-lcd-timer">${this.timerHud.formatTime(rem)}</div>`
        : '';
    }

    const lp = this.isSpectator
      ? (this.world.players.get(this.spectateTargetId ?? '') ?? Array.from(this.world.players.values())[0])
      : this.world.players.get(this.localPlayerId);
    const stars = lp && lp.wantedLevel > 0 ? '👮'.repeat(lp.wantedLevel) : '';
    const isSpotting = lp ? (this.world.npcManager.policeSpottingPlayer.get(lp.id) ?? false) : false;
    const layout = this.noticeStack.getLayoutState();
    const spectateBanner =
      this.isSpectator && lp
        ? `<div class="hud-vehicle-banner hud-spectate-banner">${formatSpectateBannerText(lp.name)}</div>`
        : '';
    const bannerHtml = layout.vehicleBanner
      ? `<div class="hud-vehicle-banner">${layout.vehicleBanner.text}</div>`
      : '';
    const noticesHtml = layout.centerNotices
      .map((n) => `<div class="hud-center-notice">${n.text}</div>`)
      .join('');
    centerEl.innerHTML = `
      ${spectateBanner}
      ${stars ? `<div class="hud-wanted-icons${isSpotting ? ' hud-wanted-spotting' : ''}" style="font-size:1.1rem;text-shadow:0 1px 3px #000">${stars}</div>` : ''}
      ${bannerHtml}
      ${noticesHtml}
    `;

    if (wastedEl) {
      wastedEl.innerHTML = layout.wastedVisible
        ? `<div class="hud-wasted-overlay">WASTED!</div>`
        : '';
    }

    if (chatEl) {
      chatEl.innerHTML = layout.chatMessages
        .map((m) => `<div class="hud-chat-line" style="color:${m.colorHex}">${m.senderName}: ${m.text}</div>`)
        .join('');
    }

    if (lp) {
      const lpCol = getPlayerColorHex(world, lp.id, 0);
      const heartCount = computeHeartCount(lp.hp, 100);
      const hearts = heartCount > 0 ? '❤️'.repeat(heartCount) : '💀';
      const wSlot = lp.weapons[lp.activeWeaponIndex] ?? lp.weapons[0];
      const veh = lp.vehicleId ? this.world.vehicles.get(lp.vehicleId) ?? null : null;
      const activeWeapon = resolveActiveWeaponHud(wSlot, veh);
      const guardCnt = this.world.guards.filter((g) => g.ownerId === lp.id).length;
      const buffs = resolveActiveBuffsHud({
        alive: lp.alive,
        armor: lp.armor,
        doubleDamageTimer: lp.doubleDamageTimer,
        fastReloadTimer: lp.fastReloadTimer,
        electroTimer: lp.electroTimer,
        invulnTimer: lp.invulnTimer,
        invisTimer: lp.invisTimer,
        guardCount: guardCnt,
      });
      const buffsHtml = buffs.length
        ? `<div class="hud-buffs-row">${buffs
            .map(
              (b) =>
                `<div class="hud-buff-item" style="color:${b.color}" title="${b.label}"><span>${b.symbol}</span>${b.valueText ? `<span style="font-size:0.7rem">${b.valueText}</span>` : ''}</div>`
            )
            .join('')}</div>`
        : '';
      const radioText = lp.vehicleId ? `📻 ${this.audio.getCurrentStation().name}` : '';
      const vehicleHpHud = resolveVehicleHealthHud(veh);
      const vehicleHpHtml = vehicleHpHud
        ? `<div class="hud-vehicle-hp" title="Vehicle HP: ${Math.ceil(vehicleHpHud.hp)}/${vehicleHpHud.maxHp}">
            <span class="hud-vehicle-hp-icon">🚗</span>
            <div class="hud-vehicle-hp-bar">
              <div class="hud-vehicle-hp-fill" style="width:${vehicleHpHud.percent.toFixed(1)}%;background:${vehicleHpHud.color}"></div>
            </div>
          </div>`
        : '';
      const selfDisplayScore = this.scoreHud.getDisplayScore(lp.id);

      selfEl.innerHTML = `
        <div style="color:${lpCol};font-weight:900">${lp.kills}K | $${selfDisplayScore.toLocaleString()}</div>
        <div style="text-align:left;min-width:110px">${hearts}</div>
        ${vehicleHpHtml}
        <div>🔫 ${activeWeapon.label} <span style="color:#22d3ee;font-weight:900">[${activeWeapon.ammoText}]</span></div>
        ${buffsHtml}
        ${radioText ? `<div style="font-size:0.72rem;color:#38bdf8">${radioText}</div>` : ''}
      `;
    }
  }

  private showResultScreen(): void {
    const world = this.world;
    this.matchInProgress = false;
    this.stopGameLoop();
    if (!world) return;

    const local = world.players.get(this.localPlayerId);
    if (local) {
      this.storage.recordMatchResult(world.map.id, local.score, local.kills);
    }

    const colorMap: Record<string, string> = {};
    world.rules.combatants.forEach((c, idx) => {
      colorMap[c.id] = getPlayerColorHex(world, c.id, idx);
    });
    const board = buildResultBoardData(world.rules, this.localPlayerId, colorMap);

    const fragsRowsHtml = board.fragsRows
      .map(
        (r) => `<tr>
          <td style="color:${r.colorHex};font-weight:800">#${r.rank} ${r.name}</td>
          <td>${r.kills}</td>
          <td>${r.deaths}</td>
          <td>$${r.score.toLocaleString()}</td>
        </tr>`
      )
      .join('');

    const killsHeaderCols = board.columns
      .map((c) => `<th style="color:${c.colorHex}">${c.name}</th>`)
      .join('');
    const killsMatrixHtml = board.killsMatrix
      .map((row) => {
        const cells = board.columns.map((col) => `<td>${row.killsByTarget[col.id] ?? 0}</td>`).join('');
        return `<tr><td style="color:${row.colorHex};font-weight:800">${row.killerName}</td>${cells}</tr>`;
      })
      .join('');

    const ov = this.createOverlay(`
      <div class="result-ribbon">${board.outcomeLabel}</div>
      <h2 style="margin-bottom:4px">🏆 GAME OVER!</h2>
      <div class="subtitle">勝者: ${board.winnerName}</div>
      <h3 style="font-size:0.85rem;margin-bottom:4px;color:#38bdf8">FRAGS</h3>
      <table class="result-table">
        <thead><tr><th>Player</th><th>Frags</th><th>Deaths</th><th>Score</th></tr></thead>
        <tbody>${fragsRowsHtml}</tbody>
      </table>
      <h3 style="font-size:0.85rem;margin-bottom:4px;color:#facc15">KILLS</h3>
      <table class="result-table">
        <thead><tr><th>Killer \\ Victim</th>${killsHeaderCols}</tr></thead>
        <tbody>${killsMatrixHtml}</tbody>
      </table>
      <div class="btn-stack">
        <button id="btn-again" class="btn btn-primary">🔄 もう一度遊ぶ</button>
        <button id="btn-title" class="btn">🏠 タイトルへ戻る</button>
      </div>
    `);

    ov.querySelector('#btn-again')!.addEventListener('click', () => this.showLobbyScreen(this.isMultiplayerHost));
    ov.querySelector('#btn-title')!.addEventListener('click', () => this.showTitleScreen());
  }

  private stopGameLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.stopAllGameLoops();
    this.hudLayer?.remove();
    this.hudLayer = null;
    this.touchOverlay.reset();
    this.touchOverlay.root.remove();
  }
}
