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
import { GameMenus } from './GameMenus';
import { MapWaitLobbyError } from './MatchNetBridge';
import { renderResultScreen } from './screens/SettingsAndResultScreens';

export { type ThreeResourceHolder } from './GameSceneRuntime';
export { disposeThreeResources } from './GameSceneRuntime';

/**
 * アプリケーション全体の画面遷移・ゲームループ・P2P同期を統合管理
 */
export class GameApp extends GameMenus {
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
  protected async startMatchAsGuest(
    config: MatchConfig,
    assignedId: string,
    guestCount: number,
    players?: MatchPlayerInfo[],
    isSpectator = false,
  ): Promise<void> {
    const loadingUi = this.showLoadingOverlay('マップデータを準備しています...', 5);
    await new Promise<void>((r) => setTimeout(r, 0));
    if (!(await this.loadGuestMapOrWaitInLobby(config.mapId, loadingUi.update))) return;
    this.matchStartTime = config.startTime ?? DEFAULT_START_TIME;
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.onGuestSettingsReceived = null;
    this.onGuestKicked = null;
    this.audio.stopMenuBgm();
    this.paused = false;
    this.isSpectator = isSpectator;
    this.matchEndedSent = false;
    // リプレイ再生は相手のいない試合なので、ポーズ（Esc）などの試合中ショートカットを使えるようにする
    if (this.isReplay) this.matchInProgress = true;
    this.guestInterpolator = new SnapshotInterpolator(80);
    loadingUi.update('ワールドと物理空間を構築しています...', 65);
    await new Promise<void>((r) => setTimeout(r, 0));
    this.world = this.createMatchWorld(config);
    this.populateGuestWorldPlayers(this.world, players, guestCount);
    this.localPlayerId = assignedId;
    const firstPlayer = Array.from(this.world.players.values())[0];
    this.spectateTargetId = isSpectator ? (firstPlayer?.id ?? 'p1') : null;
    const lp = isSpectator ? firstPlayer : (this.world.players.get(this.localPlayerId) ?? firstPlayer);
    loadingUi.update('3D シーンとアセットを読み込んでいます...', 80);
    this.initThreeScene(this.world);
    await this.waitForSpriteAssetsReady(loadingUi.update);
    if (lp) {
      lp.loading = false;
      this.focusSpawnCamera(lp);
    }
    if (this.guestEventChannel?.readyState === 'open') {
      this.guestEventChannel.send(JSON.stringify({ type: 'player_ready', peerId: this.localPlayerId }));
    }
    this.mountHud();
    this.startGameLoop();
  }

  /**
   * 処理名: ホスト試合開始
   * 処理概要: ワールドを生成してローカル・Bot・ゲストを追加し、全ゲストへ開始通知を送りゲームループを起動する。
   * 実装理由: ホスト権威型シミュレーションを開始し全参加者と初期状態を同期するため。
   * @param config 試合ルール・マップ設定
   * @param botCount 生成するAI Bot数
   * @param hostSpectator ホストが観戦者として参加するか否か
   * @param recordReplay リプレイを記録するか（隠しモードのマルチプレイホストのみ有効。replay_and_free_camera_spec §2）
   */
  protected async startMatchAsHost(
    config: MatchConfig,
    botCount: number,
    hostSpectator = false,
    recordReplay = false,
  ): Promise<void> {
    const loadingUi = this.showLoadingOverlay('マップデータを準備しています...', 5);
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
    this.tryLockLandscapeOrientation();
    this.matchStartTime = config.startTime ?? DEFAULT_START_TIME;
    this.lastMatchConfig = { ...config };
    this.lastBotCount = botCount;
    this.lastHostSpectator = hostSpectator;
    this.lastRecordReplay = recordReplay;
    this.discardPendingReplay();
    this.replayRecorder = null;
    this.lobbyPanel = null;
    this.onGuestLobbyConnected = null;
    this.audio.stopMenuBgm();
    this.paused = false;
    this.isGuest = false;
    this.isSpectator = hostSpectator;
    this.matchInProgress = true;
    this.activeMatchConfig = config;
    this.matchEndedSent = false;
    loadingUi.update('ワールドと物理空間を構築しています...', 65);
    await new Promise<void>((r) => setTimeout(r, 0));
    this.world = this.createMatchWorld(config);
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
      (hs) => hs.session.eventChannel.readyState === 'open' && !hs.isSpectator,
    );
    const isMultiplayer = openGuests.length > 0;
    if (localPlayer && isMultiplayer) {
      localPlayer.loading = true;
    }
    for (const hs of openGuests) {
      const gp = this.world.addPlayer(hs.peerId, hs.guestName ?? `Guest-${hs.peerId}`, false, hs.guestColorIndex);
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
          this.world?.applyInput(hs.peerId, inp);
        }
      };
    }

    const playersPayload = this.buildMatchPlayersPayload();
    this.beginReplayRecording(recordReplay, config, playersPayload, openGuests.length);

    for (const hs of openGuests) {
      this.sendMatchSeed(hs.session.eventChannel);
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

    const focusTarget = localPlayer ?? Array.from(this.world.players.values())[0];
    this.spectateTargetId = hostSpectator ? (focusTarget?.id ?? null) : null;
    loadingUi.update('3D シーンとアセットを読み込んでいます...', 80);
    this.initThreeScene(this.world);
    await this.waitForSpriteAssetsReady(loadingUi.update);
    if (localPlayer) {
      localPlayer.loading = false;
    }
    if (focusTarget) {
      this.focusSpawnCamera(focusTarget);
    }
    this.mountHud();
    this.startGameLoop();
  }

  /**
   * 開始時のカメラを追従対象へ合わせ、自分が参加しているときは広域表示から寄る
   * @param target 追従対象のプレイヤー
   */
  private focusSpawnCamera(target: PlayerEntity): void {
    this.cameraCtrl?.snapTo(target.x, target.y);
    if (!this.isSpectator) this.startSpawnZoomFromMapCenter();
    this.spawnZoomArmed = false;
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
    this.hudLayer?.remove();
    this.scoreHud = new ScoreHudManager();
    this.timerHud = new MatchTimerHud();
    this.noticeStack = new NotificationStack();
    this.floatingPool = new FloatingScorePool();

    const hud = createMatchHudLayer({
      /** HUD の全画面ボタンから表示を切り替える。 */
      onFullscreen: () => {
        this.onFullscreenToggleClick();
      },
      /** 試合を一時停止してメニューを開く。 */
      onPause: () => {
        this.paused = true;
        this.showPauseMenu();
      },
      /**
       * 徒歩中に所持している武器への切り替えを要求する。
       * @param index 武器欄で選択されたスロット番号
       */
      onSelectSlot: (index) => {
        const player = this.world?.players.get(this.localPlayerId);
        if (!player || player.vehicleId || index >= player.weapons.length) return;
        this.input.requestWeaponSlot(index, player.activeWeaponIndex, player.weapons.length);
      },
    });
    this.minimap = new Minimap((this.world && getCachedV3MapProject(this.world.map.id)) ?? null);
    this.minimap.canvas.id = 'hud-minimap';
    hud.prepend(this.minimap.canvas);
    this.container.appendChild(hud);
    this.tutorialHud?.dispose(this.hudLayer);
    this.tutorialHud = null;
    if (this.world?.tutorial?.isEnabled()) {
      this.tutorialHud = new TutorialHud(hud, {
        /**
         * ラップアップ後に次のステージ（マップ）へ遷移する
         * @param nextMapId 遷移先マップ ID
         */
        onNextStage: (nextMapId) => {
          this.audio.playUiClick();
          this.world?.tutorial?.confirmCurrentStep(this.world.players.get(this.localPlayerId));
          void this.startTutorialNextStage(nextMapId);
        },
        /**
         * タイトル画面へ戻る
         */
        onReturnToTitle: () => {
          this.audio.playUiClick();
          this.leaveAndReturnToTitle();
        },
      });
    }
    this.container.appendChild(this.touchOverlay.root);
    this.pointerOverlay?.dispose();
    this.pointerOverlay = new PlayerPointerOverlay(this.container);
    this.hudLayer = hud;
    // 前の試合と同じ内容（全員 $0 など）でも、作り直した空の要素へ必ず書き込む
    this.hudUpdater.resetAllSignatures();
    this.updateFullscreenButtons();

    const lpHotbar = this.world?.players.get(this.localPlayerId);
    this.hudUpdater.syncHotbarModeClass(this.hudLayer, this.touchOverlay.getControlMode(), lpHotbar);
    this.applyTouchLayout();
  }

  /**
   * 処理名: ゲームループ開始
   * 処理概要: 固定タイムステップによるシミュレーション更新と描画を行う requestAnimationFrame ループを起動する。
   * 実装理由: フレームレートに依存しない安定した物理・ゲーム進行と滑らかな描画を実現するため。
   */
  private startGameLoop(): void {
    this.cleanupFpsOverlay();
    this.audioDirector.reset();
    this.startApplausePending = true;
    this.fpsOverlay = new FpsGraphOverlay(document.body, { initiallyVisible: false, topPx: 8, rightPx: 8 });
    /**
     * F3 キーで FPS オーバーレイの表示を切り替える
     * @param e キーボードイベント
     */
    this.fpsKeyHandler = (e: KeyboardEvent) => {
      if (e.key === 'F3') {
        e.preventDefault();
        this.fpsOverlay?.toggle();
      }
    };
    window.addEventListener('keydown', this.fpsKeyHandler);
    this.botGoalOverlay = new BotGoalDebugOverlay(document.body);
    this.botGoalOverlayTimer = 0;
    let lastTime = performance.now();
    let acc = 0;
    const fixedDt = 1 / 60;
    let tickCounter = 0;
    let lastSampledInput: PlayerInputState | null = null;

    /**
     * 処理名: フレーム更新
     * 処理概要: 経過時間を蓄積して固定ティックでワールドを更新し、通信同期・描画・HUD更新を実行する。
     * 実装理由: 毎フレームのアニメーションループで入力・物理・ネットワーク・描画を統合処理するため。
     * @param now 現在時刻（ミリ秒）
     * @param isBackground 画面が隠れていて、描画を省くか
     */
    const runFrame = (now: number, isBackground: boolean) => {
      if (!this.world || !this.renderer || !this.scene || !this.cameraCtrl || !this.spriteRenderer) return;

      const rawDtMs = Math.max(0.5, now - lastTime);
      const rawDt = Math.min(0.05, rawDtMs / 1000);
      lastTime = now;
      this.fpsOverlay?.update(rawDtMs);
      this.handleGamepadMenuButton();

      const shouldFreeze = this.shouldFreezeSimulation();
      // リプレイが match_end を流してリザルトへ移ったら、このフレームの残りは処理しない
      if (!shouldFreeze && this.advanceReplay(rawDt)) return;

      if (!shouldFreeze) {
        acc += rawDt;
        while (acc >= fixedDt) {
          tickCounter++;
          lastSampledInput = this.stepSimulationTick(fixedDt, tickCounter);
          acc -= fixedDt;
        }
      }

      if (this.isGuest) {
        if (!shouldFreeze) {
          this.world.elapsedSec += rawDt;
        }
        const interpolated = this.guestInterpolator.sample(performance.now());
        applyInterpolatedSnapshot(this.world, interpolated);
      }

      this.presentFrame(rawDt, lastSampledInput, isBackground);
      this.handleMatchEndIfFinished();
    };
    /**
     * requestAnimationFrame のコールバック
     * @param now 現在時刻（ミリ秒）
     */
    const frame = (now: number) => {
      this.rafId = requestAnimationFrame(frame);
      this.backgroundFrames?.noteFrame();
      runFrame(now, false);
    };
    this.backgroundFrames = new BackgroundFrames((now) => runFrame(now, true));
    this.rafId = requestAnimationFrame(frame);
  }

  /**
   * ゲームパッドの START で、試合中のポーズメニューを開閉する（Esc キーと同じ動作）
   */
  private handleGamepadMenuButton(): void {
    if (this.input.consumeGamepadMenuPress() && this.matchInProgress) this.togglePauseMenu();
  }

  /**
   * 進めたワールドの状態を、音・カメラ・画面へ反映する
   * @param rawDt フレーム経過時間（秒）
   * @param lastSampledInput 直近の入力状態
   * @param isBackground 画面が隠れていて、描画を省くか
   */
  private presentFrame(rawDt: number, lastSampledInput: PlayerInputState | null, isBackground: boolean): void {
    const local = this.resolveFocusPlayer();
    this.updateBotGoalOverlay(local, rawDt);
    if (local) this.updateLocalPlayerPresentation(local, rawDt, lastSampledInput);
    if (isBackground) this.updateWithoutRendering(local, rawDt);
    else this.updateWorldHudAndRender(local, rawDt);
    this.playStartApplauseWhenReady();
  }

  /**
   * 試合開始の拍手を、開始時の広域表示からの寄りが終わったところで 1 回だけ鳴らす（shadow_sfx_and_casual_controls §2.2）
   */
  private playStartApplauseWhenReady(): void {
    if (!this.startApplausePending || this.cameraCtrl?.isSpawnZooming()) return;
    this.startApplausePending = false;
    this.audio.playMatchStartApplause();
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
    if (!this.paused) {
      this.updateMouseAim();
    }
    const inp: PlayerInputState = this.paused
      ? { seq: 0, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 }
      : this.input.sampleState();
    if (this.isGuest) {
      if (!this.isSpectator && this.guestStateChannel?.readyState === 'open') {
        this.guestStateChannel.send(encodeInputPacket(inp));
      }
      return inp;
    }

    if (!this.world) return inp;
    this.replayRecorder?.setTimeMs((tickCounter * 1000) / 60);
    if (!this.isSpectator) {
      this.world.applyInput(this.localPlayerId, inp);
    }
    this.world.step(fixedDt);

    const lp = this.world.players.get(this.localPlayerId);
    this.audioDirector.processHostAudioEvents(
      this.world,
      this.localPlayerId,
      lp?.x ?? 0,
      lp?.y ?? 0,
      this.cameraCtrl,
      (x, y, z, cls, lx, ly) => this.triggerPostFxShock(x, y, z, cls, lx, ly),
    );
    this.netBridge.broadcastHostCombatEvents();
    this.netBridge.broadcastPeriodicHostSync(tickCounter);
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
    if (!this.world) return;
    const veh = local.vehicleId ? (this.world.vehicles.get(local.vehicleId) ?? null) : null;
    this.audioDirector.updatePlayerAudio(this.world, local, veh, rawDt, lastSampledInput);
    this.touchOverlay.setInVehicle(Boolean(veh), veh?.spec.specialAction === 'cannon');
    this.touchOverlay.setNearEnterableVehicle(
      !veh && local.alive && this.world.vehiclePhysics.hasEnterableVehicleNear(local),
    );
    this.touchOverlay.setGamepadInUse(this.input.isGamepadInUse());
    this.noticeStack.setWasted(!local.alive);
    this.updateTutorialPresentation();
    this.updateCameraAndSeeThrough(local, veh, rawDt, lastSampledInput);
  }

  /**
   * チュートリアル進行 HUD の同期と、操作方式の自動設定・成功エフェクト・効果音の再生を行う
   */
  private updateTutorialPresentation(): void {
    const tutorial = this.world?.tutorial;
    if (!tutorial?.isEnabled() || !this.tutorialHud) return;
    const step = tutorial.getCurrentStep();
    this.input.setTutorialMultiMoveMode(Boolean(step?.detectControlMode));
    this.input.setTutorialMoveOnlyMode(Boolean(step?.lockActionsExceptMove));
    this.input.setTutorialGamepadJumpCapture(Boolean(step?.bindGamepadJump));

    const capturedJump = this.input.consumeCapturedGamepadJumpButton();
    if (capturedJump !== null) {
      const settings = this.storage.loadSettings();
      this.storage.saveSettings({ ...settings, gamepadJumpButton: capturedJump });
      this.noticeStack.pushCenterNotice(`ジャンプボタンを設定しました (Button ${capturedJump + 1})`, 'pickup', 2.5);
    }

    const device = resolveGlyphInputDevice(this.input.getPreset(), detectTouchDevice(), this.input.isGamepadInUse());
    this.tutorialHud.update(tutorial, device, this.hudLayer);
    while (tutorial.recentStepClears.length > 0) {
      const ev = tutorial.recentStepClears.shift();
      if (!ev) break;
      const clearedStep = tutorial.config.steps[ev.stepIndex];
      if (clearedStep?.detectControlMode) {
        this.applyDetectedTutorialControlMode();
      }
      this.tutorialHud.playSuccessEffect(ev);
      this.audio.playMissionComplete();
    }
  }

  /**
   * チュートリアル 1 ステップ目で検出された移動方式を操作設定へ反映・保存する
   */
  private applyDetectedTutorialControlMode(): void {
    const source = this.input.getLastTutorialMoveSource();
    if (source === 'type1' || source === 'casual') {
      this.input.setPreset(source);
      if (this.world) this.world.controlPreset = source;
      const settings = this.storage.loadSettings();
      this.storage.saveSettings({ ...settings, controlPreset: source });
      const label = source === 'type1' ? '矢印タンク' : 'カジュアル';
      this.noticeStack.pushCenterNotice(`操作設定を「${label}」に設定しました`, 'pickup', 3.0);
    } else if (source === 'gamepad') {
      this.noticeStack.pushCenterNotice('コントローラ操作を検出しました', 'pickup', 3.0);
    }
  }

  /**
   * チュートリアルモード（専用マップ・Bot 0・警察無効）を開始する
   */
  protected async startTutorialMatch(): Promise<void> {
    this.clearOverlay();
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
    this.stopGameLoop();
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
          return this.netBridge.requestMapFromHost(id);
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
        if (this.guestEventChannel?.readyState === 'open') {
          this.guestEventChannel.send(JSON.stringify({ type: 'guest_left_game' }));
        }
        this.showGuestJoinScreen(this.activeRoomId ?? '', true);
        this.lobbyPanel?.addSystemMessage(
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
    if (!this.world?.rules.isFinished()) return;
    if (!this.isGuest && !this.matchEndedSent) {
      this.matchEndedSent = true;
      this.netBridge.sendToOpenGuests({ type: 'match_end', payload: buildMatchEndPayload(this.world) });
    }
    this.showResultScreen();
  }

  /**
   * 処理名: リザルト画面表示
   */
  protected showResultScreen(): void {
    const world = this.world;
    this.matchInProgress = false;
    this.stopGameLoop();
    if (!world) return;
    const replay = this.finishReplayRecording();
    renderResultScreen({
      isReplay: this.isReplay,
      replayDownload: replay ? () => this.downloadPendingReplay() : null,
      world,
      localPlayerId: this.localPlayerId,
      storage: this.storage,
      isGuest: this.isGuest,
      isMultiplayerHost: this.isMultiplayerHost,
      hostSessions: this.hostSessions,
      lastMatchConfig: this.lastMatchConfig,
      activeMatchConfig: this.activeMatchConfig,
      lastBotCount: this.lastBotCount,
      lastHostSpectator: this.lastHostSpectator,
      /**
       * オーバーレイを生成する。
       * @param html 表示HTML
       * @returns オーバーレイ要素
       */
      createOverlay: (html) => this.createOverlay(html),
      /**
       * リザルト画面の自動遷移タイマーを解除する。
       */
      clearResultAutoTimer: () => {
        this.clearResultAutoTimer();
      },
      /**
       * 自動遷移タイマーIDを保存する。
       * @param id タイマーID
       */
      setResultAutoTimerId: (id) => {
        this.resultAutoTimerId = id;
      },
      /**
       * ゲストをロビー画面へ戻す。
       */
      returnGuestToLobbyScreen: () => {
        this.netBridge.returnGuestToLobbyScreen();
      },
      /**
       * 試合を離脱してタイトル画面へ戻る。
       */
      leaveAndReturnToTitle: () => {
        this.leaveAndReturnToTitle();
      },
      /**
       * ロビー画面を表示する。
       * @param isHost ホストかどうか
       */
      showLobbyScreen: (isHost) => {
        this.showLobbyScreen(isHost);
      },
      /**
       * ホストとして試合を開始する。
       * @param cfg マッチ設定
       * @param botCount Bot数
       * @param hostSpectator 観戦モードか否か
       */
      startMatchAsHost: (cfg, botCount, hostSpectator) => {
        this.startMatchAsHost(cfg, botCount, hostSpectator, this.lastRecordReplay);
      },
      /**
       * タイトル画面へ戻る。
       */
      showTitleScreen: () => {
        this.showTitleScreen();
      },
    });
    if (replay) this.holdReplayOnCurrentOverlay(replay.bytes, replay.fileName);
  }

  /**
   * 処理名: リプレイファイルからの再生開始
   * 処理概要: 選んだファイルを読み込んで検証し、再生を始める。読み込めなければ案内して何もしない。
   * @param file リプレイファイル
   */
  protected async startReplayFromFile(file: File): Promise<void> {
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
   * 処理名: リプレイ再生開始（replay_and_free_camera_spec §3.2）
   * 処理概要: リプレイの擬似チャネルを観戦ゲストの受信処理へ渡し、冒頭（シード → match_start）を流してゲストと同じ試合開始を行う。
   * 実装理由: WebRTC を使わず、観戦ゲストと同じ処理で記録した試合を再現するため。
   * @param data リプレイデータ
   */
  private startReplay(data: ReplayData): void {
    this.stopGameLoop();
    this.isMultiplayerHost = false;
    this.hostSessions = [];
    this.isGuest = true;
    this.isReplay = true;
    const player = new ReplayPlayer(data);
    this.replayPlayer = player;
    this.guestEventChannel = player.eventChannel;
    this.guestStateChannel = player.stateChannel;
    this.netBridge.setupGuestReceivers();
    player.startHeader();
  }

  /**
   * 処理名: リプレイ再生の終了
   * 処理概要: 再生と擬似チャネルを捨て、通常の状態へ戻す。
   */
  protected endReplay(): void {
    if (!this.isReplay) return;
    this.isReplay = false;
    this.replayPlayer = null;
    this.guestEventChannel = null;
    this.guestStateChannel = null;
  }

  /**
   * ゲームアプリ全体のグローバルイベント・ループ・描画リソースを解放する
   */
  dispose(): void {
    for (const cleanup of this.globalEventCleanups) {
      cleanup();
    }
    this.globalEventCleanups.length = 0;
    this.cleanupFpsOverlay();
    if (this.renderer && typeof this.renderer.dispose === 'function') {
      this.disposeThreeScene();
    }
  }
}
