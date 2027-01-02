import { DEFAULT_START_TIME } from '../../domain/vfx/dayCycle';
import { loadV3MapProject } from '../../map/MapData';
import { getCatalogMapHash, loadMapCatalog, type MapId } from '../../map/MapSpecs';
import { getCachedV3MapProject } from '../../map/V3RuntimeBridge';
import { resolveGlyphInputDevice } from '../../shared/ControllerGlyphs';
import type { MatchConfig } from '../game/rules/GameRules';
import { WorldState } from '../game/WorldState';
import type { PlayerEntity } from '../game/WorldTypes';
import { type PlayerInputState } from '../input/InputManager';
import { decodeInputPacket, encodeInputPacket } from '../net/BinaryProtocol';
import {
  type MatchPlayerInfo,
  SnapshotInterpolator,
  applyInterpolatedSnapshot,
  buildMatchEndPayload,
} from '../net/PeerSync';
import { decodeReplayFile } from '../net/ReplayFile';
import { ReplayPlayer } from '../net/ReplayPlayer';
import type { ReplayData } from '../net/ReplayRecorder';
import { BotGoalDebugOverlay } from '../ui/BotGoalDebugOverlay';
import { FloatingScorePool } from '../ui/FloatingScorePool';
import { FpsGraphOverlay } from '../ui/FpsMonitor';
import { createMatchHudLayer } from '../ui/MatchHudLayer';
import { MatchTimerHud } from '../ui/MatchTimerHud';
import { Minimap } from '../ui/Minimap';
import { NotificationStack } from '../ui/NotificationStack';
import { detectTouchDevice } from '../ui/orientation';
import { ScoreHudManager } from '../ui/ScoreHudController';
import { PlayerPointerOverlay } from '../ui/ScreenPointer';
import { TutorialHud } from '../ui/TutorialHud';
import { BackgroundFrames } from './BackgroundFrames';
import { GameDestinationMarkers } from './GameDestinationMarkers';
import { GameMenus, type MatchFlow } from './GameMenus';
import { GameReplayControls } from './GameReplayControls';
import { GameSceneChunks } from './GameSceneChunks';
import { GameSceneLighting } from './GameSceneLighting';
import { GameSceneRuntime } from './GameSceneRuntime';
import { GameSession } from './GameSession';
import { GameViewport } from './GameViewport';
import { MapWaitLobbyError } from './MatchNetBridge';
import { type RenderFailureReason, renderRenderFailureScreen } from './screens/RenderFailureScreen';
import { renderResultScreen } from './screens/SettingsAndResultScreens';

/** 3D シーンを作っている間のロード画面の文言 */
const SCENE_LOADING_MESSAGE = '3D シーンとアセットを読み込んでいます...';

/**
 * ゲーム本体の組み立て役。各部品を生成してつなぎ、試合の開始・ゲームループ・終了を進める。
 */
export class GameApp implements MatchFlow {
  private readonly session = new GameSession();
  private readonly viewport: GameViewport;
  private readonly lighting: GameSceneLighting;
  private readonly chunks: GameSceneChunks;
  private readonly markers: GameDestinationMarkers;
  private readonly runtime: GameSceneRuntime;
  private readonly replay: GameReplayControls;
  private readonly menus: GameMenus;

  /** 試合開始からのシミュレーションのティック数（描画の復旧でループを作り直しても続きから数える） */
  private tickCounter = 0;

  /**
   * 各部品を、依存する部品だけを渡して組み立てる。
   * @param container ゲーム画面を描画するルートHTML要素
   */
  constructor(container: HTMLElement) {
    this.viewport = new GameViewport(container);
    this.lighting = new GameSceneLighting(this.session, this.viewport);
    this.chunks = new GameSceneChunks(this.session, this.lighting);
    this.markers = new GameDestinationMarkers(this.session);
    this.runtime = new GameSceneRuntime(this.session, this.viewport, this.lighting, this.chunks, this.markers);
    this.replay = new GameReplayControls(this.session, this.viewport, this.lighting);
    this.menus = new GameMenus(this.session, this.viewport, this.lighting, this.runtime, this.replay, this);
    /** 試合中の描画コンテキストの喪失を受け取る */
    this.runtime.onContextLost = () => {
      this.handleContextLost();
    };
  }

  /** アプリケーションを開始する（画面の用意と、招待URLからの参加判定）。 */
  start(): void {
    this.menus.start();
  }

  /**
   * 処理名: ゲスト試合開始
   * 処理概要: 受信したマッチ設定とプレイヤー一覧からゲスト用ワールド・シーン・HUDを構築しループを開始する。
   * 実装理由: ホスト主導のマルチプレイ試合にゲストとして参加し描画と入力送信を開始するため。
   * @param config 試合ルール・マップ設定
   * @param assignedId ホストから割り当てられたローカルプレイヤーID
   * @param guestCount 参加ゲスト数
   * @param players 参加プレイヤー情報一覧
   * @param isSpectator 観戦モードとして参加するか否か
   */
  async startMatchAsGuest(
    config: MatchConfig,
    assignedId: string,
    guestCount: number,
    players?: MatchPlayerInfo[],
    isSpectator = false,
  ): Promise<void> {
    const loadingUi = this.runtime.showLoadingOverlay('マップデータを準備しています...', 5);
    await new Promise<void>((r) => setTimeout(r, 0));
    if (!(await this.loadGuestMapOrWaitInLobby(config.mapId, loadingUi.update))) return;
    this.session.matchStartTime = config.startTime ?? DEFAULT_START_TIME;
    this.menus.lobbyPanel = null;
    this.menus.onGuestLobbyConnected = null;
    this.menus.onGuestSettingsReceived = null;
    this.menus.onGuestKicked = null;
    this.session.audio.stopMenuBgm();
    this.replay.paused = false;
    this.session.isSpectator = isSpectator;
    this.menus.matchEndedSent = false;
    this.tickCounter = 0;
    // リプレイ再生は相手のいない試合なので、ポーズ（Esc）などの試合中ショートカットを使えるようにする
    if (this.session.isReplay) this.session.matchInProgress = true;
    this.replay.guestInterpolator = new SnapshotInterpolator(80);
    loadingUi.update('ワールドと物理空間を構築しています...', 65);
    await new Promise<void>((r) => setTimeout(r, 0));
    this.session.world = this.menus.createMatchWorld(config);
    this.populateGuestWorldPlayers(this.session.world, players, guestCount);
    this.session.localPlayerId = assignedId;
    const firstPlayer = Array.from(this.session.world.players.values())[0];
    this.session.spectateTargetId = isSpectator ? (firstPlayer?.id ?? 'p1') : null;
    const lp = isSpectator ? firstPlayer : (this.session.world.players.get(this.session.localPlayerId) ?? firstPlayer);
    loadingUi.update(SCENE_LOADING_MESSAGE, 80);
    await this.openMatchScene(this.session.world, loadingUi.update, () => {
      if (lp) lp.loading = false;
      if (this.menus.guestEventChannel?.readyState === 'open') {
        this.menus.guestEventChannel.send(JSON.stringify({ type: 'player_ready', peerId: this.session.localPlayerId }));
      }
      this.enterMatch(lp);
    });
  }

  /**
   * 処理名: ホスト試合開始
   * 処理概要: ワールドを生成してローカル・Bot・ゲストを追加し、全ゲストへ開始通知を送りゲームループを起動する。
   * 実装理由: ホスト権威型シミュレーションを開始し全参加者と初期状態を同期するため。
   * @param config 試合ルール・マップ設定
   * @param botCount 生成するAI Bot数
   * @param hostSpectator ホストが観戦者として参加するか否か
   * @param recordReplay リプレイを記録するか（隠しモードのマルチプレイホストのみ有効。replay_and_free_camera.md §2）
   */
  async startMatchAsHost(
    config: MatchConfig,
    botCount: number,
    hostSpectator = false,
    recordReplay = false,
  ): Promise<void> {
    const loadingUi = this.runtime.showLoadingOverlay('マップデータを準備しています...', 5);
    await new Promise<void>((r) => setTimeout(r, 0));
    await loadMapCatalog({ refresh: true });
    await loadV3MapProject(config.mapId, {
      expectedHash: getCatalogMapHash(config.mapId),
      /**
       * マップロード進捗をロード画面へ反映する
       * @param text 状況テキスト
       * @param pct 進捗率 (0-100)
       * @returns 更新結果
       */
      onProgress: (text, pct) => loadingUi.update(text, pct !== undefined ? Math.round(pct * 0.6) : undefined),
    });
    this.viewport.tryLockLandscapeOrientation();
    this.session.matchStartTime = config.startTime ?? DEFAULT_START_TIME;
    this.menus.lastMatchConfig = { ...config };
    this.menus.lastBotCount = botCount;
    this.menus.lastHostSpectator = hostSpectator;
    this.menus.lastRecordReplay = recordReplay;
    this.viewport.discardPendingReplay();
    this.replay.replayRecorder = null;
    this.menus.lobbyPanel = null;
    this.menus.onGuestLobbyConnected = null;
    this.session.audio.stopMenuBgm();
    this.replay.paused = false;
    this.session.isGuest = false;
    this.session.isSpectator = hostSpectator;
    this.session.matchInProgress = true;
    this.menus.activeMatchConfig = config;
    this.menus.matchEndedSent = false;
    this.tickCounter = 0;
    loadingUi.update('ワールドと物理空間を構築しています...', 65);
    await new Promise<void>((r) => setTimeout(r, 0));
    this.session.world = this.menus.createMatchWorld(config);
    const profile = this.session.storage.loadProfile();
    this.session.localPlayerId = hostSpectator ? '' : 'p1';
    const localPlayer = hostSpectator
      ? null
      : this.session.world.addPlayer(this.session.localPlayerId, profile.name, false, profile.colorIndex);

    for (let i = 0; i < botCount; i++) {
      this.session.world.addPlayer(`bot_${i + 1}`, `Bot-${i + 1}`, true);
    }

    // 接続済みゲストを WorldState に追加し、全プレイヤー一覧を確定してから開始通知を送る
    const openGuests = this.menus.hostSessions.filter(
      (hs) => hs.session.eventChannel.readyState === 'open' && !hs.isSpectator,
    );
    const isMultiplayer = openGuests.length > 0;
    if (localPlayer && isMultiplayer) {
      localPlayer.loading = true;
    }
    for (const hs of openGuests) {
      const gp = this.session.world.addPlayer(
        hs.peerId,
        hs.guestName ?? `Guest-${hs.peerId}`,
        false,
        hs.guestColorIndex,
      );
      gp.loading = true;
      /**
       * 処理名: ゲスト入力パケット受信処理
       * 処理概要: ゲストから受信したバイナリ入力パケットをデコードしてワールドへ適用する。
       * 実装理由: 各ゲストの操作をホスト側シミュレーションへ反映するため。
       * @param ev メッセージイベント
       */
      hs.session.stateChannel.onmessage = (ev) => {
        if (ev.data instanceof ArrayBuffer) {
          const inp = decodeInputPacket(ev.data);
          this.session.world?.applyInput(hs.peerId, inp);
        }
      };
    }

    const playersPayload = this.menus.buildMatchPlayersPayload();
    this.replay.beginReplayRecording(recordReplay, config, playersPayload, openGuests.length);

    for (const hs of openGuests) {
      this.menus.sendMatchSeed(hs.session.eventChannel);
      hs.session.eventChannel.send(
        JSON.stringify({
          type: 'match_start',
          config,
          peerId: hs.peerId,
          guestCount: openGuests.length,
          players: playersPayload,
        }),
      );
    }

    const focusTarget = localPlayer ?? Array.from(this.session.world.players.values())[0];
    this.session.spectateTargetId = hostSpectator ? (focusTarget?.id ?? null) : null;
    loadingUi.update(SCENE_LOADING_MESSAGE, 80);
    await this.openMatchScene(this.session.world, loadingUi.update, () => {
      if (localPlayer) localPlayer.loading = false;
      this.enterMatch(focusTarget);
    });
  }

  /**
   * 処理名: 試合の 3D シーンの準備
   * 処理概要: シーンを作ってアセットを待ち、表示できたら後続の処理を行う。準備できなければエラー画面を出す。
   * 実装理由: WebGL を使えない端末・メモリ不足の端末で、ロード画面のまま止まるのを防ぐため。
   * @param world 表示するワールド
   * @param update ロード画面の進捗更新
   * @param onReady 表示できる状態になった後の処理
   */
  private async openMatchScene(
    world: WorldState,
    update: (text: string, percent?: number) => void,
    onReady: () => void,
  ): Promise<void> {
    try {
      this.runtime.initThreeScene(world);
      await this.runtime.waitForSpriteAssetsReady(update);
      if (this.runtime.contextLost) throw new Error('WebGL context lost while loading');
    } catch (err) {
      console.error(err);
      this.showRenderFailure('start', world, onReady);
      return;
    }
    onReady();
  }

  /**
   * 準備のできたシーンで、試合の画面とゲームループを始める
   * @param target カメラを向けるプレイヤー
   */
  private enterMatch(target: PlayerEntity | undefined): void {
    if (target) this.focusSpawnCamera(target);
    this.mountHud();
    this.startGameLoop();
  }

  /**
   * 試合中に描画コンテキストを失ったら、試合を止めて再開を選べる画面を出す（ロード中の喪失は openMatchScene が扱う）
   */
  private handleContextLost(): void {
    const { world } = this.session;
    if (!world || this.replay.rafId === null) return;
    this.showRenderFailure('lost', world, () => {
      this.enterMatch(this.runtime.resolveFocusPlayer());
      // 試合の途中なので、開始の拍手は鳴らさない
      this.menus.startApplausePending = false;
    });
  }

  /**
   * 壊れたシーンを片付けてエラー画面を出し、選ばれたらワールドを残したままシーンだけを作り直す
   * @param reason 描画できなくなった理由
   * @param world 表示するワールド
   * @param onReady 表示できる状態になった後の処理
   */
  private showRenderFailure(reason: RenderFailureReason, world: WorldState, onReady: () => void): void {
    this.menus.stopGameLoop();
    this.viewport.renderFailed = true;
    renderRenderFailureScreen({
      reason,
      /**
       * オーバーレイを生成する
       * @param html 表示 HTML
       * @returns オーバーレイ要素
       */
      createOverlay: (html) => this.viewport.createOverlay(html),
      /** シーンを作り直す */
      onRetry: () => {
        this.viewport.renderFailed = false;
        const { update } = this.runtime.showLoadingOverlay(SCENE_LOADING_MESSAGE, 80);
        void this.openMatchScene(world, update, onReady);
      },
      /** 試合をやめる */
      onLeave: () => {
        this.menus.leaveAndReturnToTitle();
      },
    });
  }

  /**
   * 開始時のカメラを追従対象へ合わせ、自分が参加しているときは広域表示から寄る
   * @param target 追従対象のプレイヤー
   */
  private focusSpawnCamera(target: PlayerEntity): void {
    this.viewport.cameraCtrl?.snapTo(target.x, target.y);
    if (!this.session.isSpectator) this.runtime.startSpawnZoomFromMapCenter();
    this.lighting.spawnZoomArmed = false;
  }

  /**
   * ゲスト側ワールドへ参加プレイヤーを登録し、アセットロード中の出待ち防止フラグを初期化する
   * @param world ワールド状態
   * @param players 参加プレイヤー情報一覧
   * @param guestCount ゲスト人数
   */
  private populateGuestWorldPlayers(
    world: WorldState,
    players: MatchPlayerInfo[] | undefined,
    guestCount: number,
  ): void {
    if (players && players.length > 0) {
      for (const p of players) {
        const added = world.addPlayer(p.id, p.name, p.isBot, p.colorIndex);
        added.loading = !p.isBot;
      }
      return;
    }
    world.addPlayer('p1', 'Host', false, 0).loading = true;
    for (let i = 1; i <= guestCount; i++) {
      world.addPlayer(`guest_${i}`, `Guest-${i}`, false, i % 6).loading = true;
    }
  }

  /**
   * 処理名: HUDマウント
   * 処理概要: スコア・タイマー・通知・フローティングスコアの各マネージャーとDOM要素を初期化し配置する。
   * 実装理由: 試合中の各種ステータスや操作UIを画面上に表示するため。
   */
  private mountHud(): void {
    this.viewport.hudLayer?.remove();
    this.viewport.scoreHud = new ScoreHudManager();
    this.viewport.timerHud = new MatchTimerHud();
    this.viewport.noticeStack = new NotificationStack();
    this.viewport.floatingPool = new FloatingScorePool();

    const hud = createMatchHudLayer({
      /** HUD の全画面ボタンから表示を切り替える。 */
      onFullscreen: () => {
        this.viewport.onFullscreenToggleClick();
      },
      /** 試合を一時停止してメニューを開く。 */
      onPause: () => {
        this.replay.paused = true;
        this.menus.showPauseMenu();
      },
      /**
       * 徒歩中に所持している武器への切り替えを要求する。
       * @param index 武器欄で選択されたスロット番号
       */
      onSelectSlot: (index) => {
        const player = this.session.world?.players.get(this.session.localPlayerId);
        if (!player || player.vehicleId || index >= player.weapons.length) return;
        this.viewport.input.requestWeaponSlot(index, player.activeWeaponIndex, player.weapons.length);
      },
    });
    this.viewport.minimap = new Minimap(
      (this.session.world && getCachedV3MapProject(this.session.world.map.id)) ?? null,
    );
    this.viewport.minimap.canvas.id = 'hud-minimap';
    hud.prepend(this.viewport.minimap.canvas);
    this.viewport.container.appendChild(hud);
    this.menus.tutorialHud?.dispose(this.viewport.hudLayer);
    this.menus.tutorialHud = null;
    if (this.session.world?.tutorial?.isEnabled()) {
      this.menus.tutorialHud = new TutorialHud(hud, {
        /**
         * ラップアップ後に次のステージ（マップ）へ遷移する
         * @param nextMapId 遷移先マップ ID
         */
        onNextStage: (nextMapId) => {
          this.session.audio.playUiClick();
          this.session.world?.tutorial?.confirmCurrentStep(this.session.world.players.get(this.session.localPlayerId));
          void this.startTutorialNextStage(nextMapId);
        },
        /**
         * タイトル画面へ戻る
         */
        onReturnToTitle: () => {
          this.session.audio.playUiClick();
          this.menus.leaveAndReturnToTitle();
        },
      });
    }
    this.viewport.container.appendChild(this.viewport.touchOverlay.root);
    this.runtime.pointerOverlay?.dispose();
    this.runtime.pointerOverlay = new PlayerPointerOverlay(this.viewport.container);
    this.viewport.hudLayer = hud;
    // 前の試合と同じ内容（全員 $0 など）でも、作り直した空の要素へ必ず書き込む
    this.viewport.hudUpdater.resetAllSignatures();
    this.viewport.updateFullscreenButtons();

    const lpHotbar = this.session.world?.players.get(this.session.localPlayerId);
    this.viewport.hudUpdater.syncHotbarModeClass(
      this.viewport.hudLayer,
      this.viewport.touchOverlay.getControlMode(),
      lpHotbar,
    );
    this.viewport.applyTouchLayout();
  }

  /**
   * 処理名: ゲームループ開始
   * 処理概要: 固定タイムステップによるシミュレーション更新と描画を行う requestAnimationFrame ループを起動する。
   * 実装理由: フレームレートに依存しない安定した物理・ゲーム進行と滑らかな描画を実現するため。
   */
  private startGameLoop(): void {
    this.menus.cleanupFpsOverlay();
    this.session.audioDirector.reset();
    this.menus.startApplausePending = true;
    this.menus.fpsOverlay = new FpsGraphOverlay(document.body, { initiallyVisible: false, topPx: 8, rightPx: 8 });
    /**
     * F3 キーで FPS オーバーレイの表示を切り替える
     * @param e キーボードイベント
     */
    this.menus.fpsKeyHandler = (e: KeyboardEvent) => {
      if (e.key === 'F3') {
        e.preventDefault();
        this.menus.fpsOverlay?.toggle();
      }
    };
    window.addEventListener('keydown', this.menus.fpsKeyHandler);
    this.replay.botGoalOverlay = new BotGoalDebugOverlay(document.body);
    this.replay.botGoalOverlayTimer = 0;
    let lastTime = performance.now();
    let acc = 0;
    const fixedDt = 1 / 60;
    let lastSampledInput: PlayerInputState | null = null;

    /**
     * 処理名: フレーム更新
     * 処理概要: 経過時間を蓄積して固定ティックでワールドを更新し、通信同期・描画・HUD更新を実行する。
     * 実装理由: 毎フレームのアニメーションループで入力・物理・ネットワーク・描画を統合処理するため。
     * @param now 現在時刻（ミリ秒）
     * @param isBackground 画面が隠れていて、描画を省くか
     */
    const runFrame = (now: number, isBackground: boolean) => {
      if (
        !this.session.world ||
        !this.viewport.renderer ||
        !this.lighting.scene ||
        !this.viewport.cameraCtrl ||
        !this.lighting.spriteRenderer
      )
        return;

      const rawDtMs = Math.max(0.5, now - lastTime);
      const rawDt = Math.min(0.05, rawDtMs / 1000);
      lastTime = now;
      this.menus.fpsOverlay?.update(rawDtMs);
      this.handleGamepadMenuButton();

      const shouldFreeze = this.replay.shouldFreezeSimulation();
      // リプレイが match_end を流してリザルトへ移ったら、このフレームの残りは処理しない
      if (!shouldFreeze && this.replay.advanceReplay(rawDt)) return;

      if (!shouldFreeze) {
        acc += rawDt;
        while (acc >= fixedDt) {
          this.tickCounter++;
          lastSampledInput = this.stepSimulationTick(fixedDt, this.tickCounter);
          acc -= fixedDt;
        }
      }

      if (this.session.isGuest) {
        if (!shouldFreeze) {
          this.session.world.elapsedSec += rawDt;
        }
        const interpolated = this.replay.guestInterpolator.sample(performance.now());
        applyInterpolatedSnapshot(this.session.world, interpolated);
      }

      this.presentFrame(rawDt, lastSampledInput, isBackground);
      this.handleMatchEndIfFinished();
    };
    /**
     * requestAnimationFrame のコールバック
     * @param now 現在時刻（ミリ秒）
     */
    const frame = (now: number) => {
      this.replay.rafId = requestAnimationFrame(frame);
      this.replay.backgroundFrames?.noteFrame();
      runFrame(now, false);
    };
    this.replay.backgroundFrames = new BackgroundFrames((now) => runFrame(now, true));
    this.replay.rafId = requestAnimationFrame(frame);
  }

  /**
   * ゲームパッドの START で、試合中のポーズメニューを開閉する（Esc キーと同じ動作）
   */
  private handleGamepadMenuButton(): void {
    if (this.viewport.input.consumeGamepadMenuPress() && this.session.matchInProgress) this.menus.togglePauseMenu();
  }

  /**
   * 進めたワールドの状態を、音・カメラ・画面へ反映する
   * @param rawDt フレーム経過時間（秒）
   * @param lastSampledInput 直近の入力状態
   * @param isBackground 画面が隠れていて、描画を省くか
   */
  private presentFrame(rawDt: number, lastSampledInput: PlayerInputState | null, isBackground: boolean): void {
    const local = this.runtime.resolveFocusPlayer();
    this.replay.updateBotGoalOverlay(local, rawDt);
    if (local) this.updateLocalPlayerPresentation(local, rawDt, lastSampledInput);
    if (isBackground) this.runtime.updateWithoutRendering(local, rawDt);
    else this.runtime.updateWorldHudAndRender(local, rawDt);
    this.playStartApplauseWhenReady();
  }

  /**
   * 試合開始の拍手を、開始時の広域表示からの寄りが終わったところで 1 回だけ鳴らす（shadow_sfx_and_casual_controls §2.2）
   */
  private playStartApplauseWhenReady(): void {
    if (!this.menus.startApplausePending || this.viewport.cameraCtrl?.isSpawnZooming()) return;
    this.menus.startApplausePending = false;
    this.session.audio.playMatchStartApplause();
  }

  /**
   * 固定タイムステップ1ティック分のシミュレーション更新
   * 入力サンプリング・ゲスト送信またはホスト物理ステップ・定期同期を実行する。
   * startGameLoop内frame関数の認知的複雑度を大幅に削減するために実装。
   * @param fixedDt 固定タイムステップ（秒）
   * @param tickCounter 累計ティックカウンタ
   * @returns サンプリングされたローカル入力状態
   */
  private stepSimulationTick(fixedDt: number, tickCounter: number): PlayerInputState {
    if (!this.replay.paused) {
      this.lighting.updateMouseAim();
    }
    const inp: PlayerInputState = this.replay.paused
      ? { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 }
      : this.viewport.input.sampleState();
    if (this.session.isGuest) {
      if (!this.session.isSpectator && this.menus.guestStateChannel?.readyState === 'open') {
        this.menus.guestStateChannel.send(encodeInputPacket(inp));
      }
      return inp;
    }

    if (!this.session.world) return inp;
    this.replay.replayRecorder?.setTimeMs((tickCounter * 1000) / 60);
    if (!this.session.isSpectator) {
      this.session.world.applyInput(this.session.localPlayerId, inp);
    }
    this.session.world.step(fixedDt);

    const lp = this.session.world.players.get(this.session.localPlayerId);
    this.session.audioDirector.processHostAudioEvents(
      this.session.world,
      this.session.localPlayerId,
      lp?.x ?? 0,
      lp?.y ?? 0,
      this.viewport.cameraCtrl,
      (x, y, z, cls, lx, ly) => this.lighting.triggerPostFxShock(x, y, z, cls, lx, ly),
    );
    this.menus.netBridge.broadcastHostCombatEvents();
    this.menus.netBridge.broadcastPeriodicHostSync(tickCounter);
    return inp;
  }

  /**
   * ローカルプレイヤーの音響・カメラ・UI表示状態の更新
   * ラジオ・エンジン音・空間音響・タッチUI・カメラ追従・透視シェーダを一括更新する。
   * frame関数の認知的複雑度を10以下に抑えるために実装。
   * @param local フォーカス対象プレイヤー
   * @param rawDt フレーム経過時間（秒）
   * @param lastSampledInput 直近の入力状態
   */
  private updateLocalPlayerPresentation(
    local: PlayerEntity,
    rawDt: number,
    lastSampledInput: PlayerInputState | null,
  ): void {
    if (!this.session.world) return;
    const veh = local.vehicleId ? (this.session.world.vehicles.get(local.vehicleId) ?? null) : null;
    this.session.audioDirector.updatePlayerAudio(this.session.world, local, veh, rawDt, lastSampledInput);
    this.viewport.touchOverlay.setInVehicle(Boolean(veh), veh?.spec.specialAction === 'cannon');
    this.viewport.touchOverlay.setNearEnterableVehicle(
      !veh && local.alive && this.session.world.vehiclePhysics.hasEnterableVehicleNear(local),
    );
    this.viewport.touchOverlay.setGamepadInUse(this.viewport.input.isGamepadInUse());
    this.viewport.noticeStack.setWasted(!local.alive);
    this.updateTutorialPresentation();
    this.runtime.updateCameraAndSeeThrough(local, veh, rawDt, lastSampledInput);
  }

  /**
   * チュートリアル進行 HUD の同期と、操作方式の自動設定・成功エフェクト・効果音の再生を行う
   */
  private updateTutorialPresentation(): void {
    const tutorial = this.session.world?.tutorial;
    if (!tutorial?.isEnabled() || !this.menus.tutorialHud) return;
    const step = tutorial.getCurrentStep();
    this.viewport.input.setTutorialMultiMoveMode(Boolean(step?.detectControlMode));
    this.viewport.input.setTutorialMoveOnlyMode(Boolean(step?.lockActionsExceptMove));
    this.viewport.input.setTutorialGamepadJumpCapture(Boolean(step?.bindGamepadJump));

    const capturedJump = this.viewport.input.consumeCapturedGamepadJumpButton();
    if (capturedJump !== null) {
      const settings = this.session.storage.loadSettings();
      this.session.storage.saveSettings({ ...settings, gamepadJumpButton: capturedJump });
      this.viewport.noticeStack.pushCenterNotice(
        `ジャンプボタンを設定しました (Button ${capturedJump + 1})`,
        'pickup',
        2.5,
      );
    }

    const device = resolveGlyphInputDevice(
      this.viewport.input.getPreset(),
      detectTouchDevice(),
      this.viewport.input.isGamepadInUse(),
    );
    this.menus.tutorialHud.update(tutorial, device, this.viewport.hudLayer);
    while (tutorial.recentStepClears.length > 0) {
      const ev = tutorial.recentStepClears.shift();
      if (!ev) break;
      const clearedStep = tutorial.config.steps[ev.stepIndex];
      if (clearedStep?.detectControlMode) {
        this.applyDetectedTutorialControlMode();
      }
      this.menus.tutorialHud.playSuccessEffect(ev);
      this.session.audio.playMissionComplete();
    }
  }

  /**
   * チュートリアル 1 ステップ目で検出された移動方式を操作設定へ反映・保存する
   */
  private applyDetectedTutorialControlMode(): void {
    const source = this.viewport.input.getLastTutorialMoveSource();
    if (source === 'type1' || source === 'casual') {
      this.viewport.input.setPreset(source);
      if (this.session.world) this.session.world.controlPreset = source;
      const settings = this.session.storage.loadSettings();
      this.session.storage.saveSettings({ ...settings, controlPreset: source });
      const label = source === 'type1' ? '矢印タンク' : 'カジュアル';
      this.viewport.noticeStack.pushCenterNotice(`操作設定を「${label}」に設定しました`, 'pickup', 3.0);
    } else if (source === 'gamepad') {
      this.viewport.noticeStack.pushCenterNotice('コントローラ操作を検出しました', 'pickup', 3.0);
    }
  }

  /**
   * チュートリアルモード（専用マップ・Bot 0・警察無効）を開始する
   */
  async startTutorialMatch(): Promise<void> {
    this.viewport.clearOverlay();
    await this.startMatchAsHost(
      {
        mode: 'points',
        mapId: 'tutorial',
        targetValue: 0,
        timeLimitSec: 0,
        copsEnabled: false,
        maxWantedLevel: 0,
      },
      0,
      false,
      false,
    );
  }

  /**
   * チュートリアル完了後に次のステージ（指定マップのソロ＋Bot戦）へ移動する
   * @param nextMapId 遷移先マップ ID
   */
  private async startTutorialNextStage(nextMapId: string): Promise<void> {
    this.menus.stopGameLoop();
    await this.startMatchAsHost(
      {
        mode: 'points',
        mapId: (nextMapId || 'shibuya') as MapId,
        targetValue: 5000,
        timeLimitSec: 300,
        copsEnabled: true,
        maxWantedLevel: 3,
      },
      3,
      false,
      false,
    );
  }

  /**
   * ゲスト開始時にマップをロードする（404時はホスト配布を試み、試合中待機指示なら false を返す）
   * @param mapId マップ ID
   * @param onProgress 進捗表示コールバック
   * @returns ロード完了なら true、ロビー待機となった場合は false
   */
  private async loadGuestMapOrWaitInLobby(
    mapId: string,
    onProgress?: (text: string, percent?: number) => void,
  ): Promise<boolean> {
    try {
      await loadMapCatalog({ refresh: true });
      await loadV3MapProject(mapId, {
        expectedHash: getCatalogMapHash(mapId),
        /**
         * 404 時にホストへマップ配布を要求する
         * @param id マップ ID
         * @returns tar.gz バイト列
         */
        onNotFound: (id) => {
          onProgress?.('ホストからマップデータを受信しています...', 25);
          return this.menus.netBridge.requestMapFromHost(id);
        },
        /**
         * マップロード進捗をロード画面へ反映する
         * @param text 状況テキスト
         * @param pct 進捗率 (0-100)
         * @returns 更新結果
         */
        onProgress: (text, pct) => onProgress?.(text, pct !== undefined ? Math.round(pct * 0.6) : undefined),
      });
      return true;
    } catch (err) {
      if (err instanceof MapWaitLobbyError) {
        if (this.menus.guestEventChannel?.readyState === 'open') {
          this.menus.guestEventChannel.send(JSON.stringify({ type: 'guest_left_game' }));
        }
        this.menus.showGuestJoinScreen(this.menus.activeRoomId ?? '', true);
        this.menus.lobbyPanel?.addSystemMessage(
          'ホストは現在試合中です。カスタムマップの配布は試合開始前のみ可能なため、終了までロビーで待機してください。',
        );
        return false;
      }
      throw err;
    }
  }

  /**
   * 試合終了判定とリザルト遷移
   * ルール上の終了条件を満たした場合にホストから終了通知を送信しリザルト画面へ遷移する。
   * frame関数の認知的複雑度を10以下に抑えるために実装。
   */
  private handleMatchEndIfFinished(): void {
    if (!this.session.world?.rules.isFinished()) return;
    if (!this.session.isGuest && !this.menus.matchEndedSent) {
      this.menus.matchEndedSent = true;
      this.menus.netBridge.sendToOpenGuests({ type: 'match_end', payload: buildMatchEndPayload(this.session.world) });
    }
    this.showResultScreen();
  }

  /**
   * 処理名: リザルト画面表示
   */
  showResultScreen(): void {
    const world = this.session.world;
    this.session.matchInProgress = false;
    this.menus.stopGameLoop();
    if (!world) return;
    const replay = this.replay.finishReplayRecording();
    renderResultScreen({
      isReplay: this.session.isReplay,
      replayDownload: replay ? () => this.replay.downloadPendingReplay() : null,
      world,
      localPlayerId: this.session.localPlayerId,
      storage: this.session.storage,
      isGuest: this.session.isGuest,
      isMultiplayerHost: this.replay.isMultiplayerHost,
      hostSessions: this.menus.hostSessions,
      lastMatchConfig: this.menus.lastMatchConfig,
      activeMatchConfig: this.menus.activeMatchConfig,
      lastBotCount: this.menus.lastBotCount,
      lastHostSpectator: this.menus.lastHostSpectator,
      /**
       * オーバーレイを生成する。
       * @param html 表示HTML
       * @returns オーバーレイ要素
       */
      createOverlay: (html) => this.viewport.createOverlay(html),
      /**
       * リザルト画面の自動遷移タイマーを解除する。
       */
      clearResultAutoTimer: () => {
        this.viewport.clearResultAutoTimer();
      },
      /**
       * 自動遷移タイマーIDを保存する。
       * @param id タイマーID
       */
      setResultAutoTimerId: (id) => {
        this.viewport.resultAutoTimerId = id;
      },
      /**
       * ゲストをロビー画面へ戻す。
       */
      returnGuestToLobbyScreen: () => {
        this.menus.netBridge.returnGuestToLobbyScreen();
      },
      /**
       * 試合を離脱してタイトル画面へ戻る。
       */
      leaveAndReturnToTitle: () => {
        this.menus.leaveAndReturnToTitle();
      },
      /**
       * ロビー画面を表示する。
       * @param isHost ホストかどうか
       */
      showLobbyScreen: (isHost) => {
        this.menus.showLobbyScreen(isHost);
      },
      /**
       * ホストとして試合を開始する。
       * @param cfg マッチ設定
       * @param botCount Bot数
       * @param hostSpectator 観戦モードか否か
       */
      startMatchAsHost: (cfg, botCount, hostSpectator) => {
        this.startMatchAsHost(cfg, botCount, hostSpectator, this.menus.lastRecordReplay);
      },
      /**
       * タイトル画面へ戻る。
       */
      showTitleScreen: () => {
        this.menus.showTitleScreen();
      },
    });
    if (replay) this.replay.holdReplayOnCurrentOverlay(replay.bytes, replay.fileName);
  }

  /**
   * 処理名: リプレイファイルからの再生開始
   * 処理概要: 選んだファイルを読み込んで検証し、再生を始める。読み込めなければ案内して何もしない。
   * @param file リプレイファイル
   */
  async startReplayFromFile(file: File): Promise<void> {
    let data: ReplayData;
    try {
      data = decodeReplayFile(new Uint8Array(await file.arrayBuffer()));
    } catch {
      alert('リプレイファイルを読み込めませんでした');
      return;
    }
    this.startReplay(data);
  }

  /**
   * 処理名: リプレイ再生開始（replay_and_free_camera.md §3.2）
   * 処理概要: リプレイの擬似チャネルを観戦ゲストの受信処理へ渡し、冒頭（シード → match_start）を流してゲストと同じ試合開始を行う。
   * 実装理由: WebRTC を使わず、観戦ゲストと同じ処理で記録した試合を再現するため。
   * @param data リプレイデータ
   */
  private startReplay(data: ReplayData): void {
    this.menus.stopGameLoop();
    this.replay.isMultiplayerHost = false;
    this.menus.hostSessions = [];
    this.session.isGuest = true;
    this.session.isReplay = true;
    const player = new ReplayPlayer(data);
    this.replay.replayPlayer = player;
    this.menus.guestEventChannel = player.eventChannel;
    this.menus.guestStateChannel = player.stateChannel;
    this.menus.netBridge.setupGuestReceivers();
    player.startHeader();
  }

  /**
   * 処理名: リプレイ再生の終了
   * 処理概要: 再生と擬似チャネルを捨て、通常の状態へ戻す。
   */
  endReplay(): void {
    if (!this.session.isReplay) return;
    this.session.isReplay = false;
    this.replay.replayPlayer = null;
    this.menus.guestEventChannel = null;
    this.menus.guestStateChannel = null;
  }

  /**
   * ゲームアプリ全体のグローバルイベント・ループ・描画リソースを解放する
   */
  dispose(): void {
    for (const cleanup of this.menus.globalEventCleanups) {
      cleanup();
    }
    this.menus.globalEventCleanups.length = 0;
    this.menus.cleanupFpsOverlay();
    if (this.viewport.renderer && typeof this.viewport.renderer.dispose === 'function') {
      this.runtime.disposeThreeScene();
    }
  }
}
