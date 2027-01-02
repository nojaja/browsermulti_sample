import type { MatchConfig } from '../game/rules/GameRules';
import type { PlayerEntity } from '../game/WorldTypes';
import { decodeRadarPositionsPacket, decodeSnapshotPacket } from '../net/BinaryProtocol';
import {
  type MatchPlayerInfo,
  SnapshotInterpolator,
  applyInterpolatedSnapshot,
  applyRadarPositions,
} from '../net/PeerSync';
import { buildReplayFileName, encodeReplayFile } from '../net/ReplayFile';
import { REPLAY_SEEK_STEP_MS, ReplayPlayer, type ReplaySeekState } from '../net/ReplayPlayer';
import { ReplayRecorder, buildReplayHeaderEvents } from '../net/ReplayRecorder';
import { BotGoalDebugOverlay, formatBotGoalDebugLines } from '../ui/BotGoalDebugOverlay';
import type { BackgroundFrames } from './BackgroundFrames';
import { buildSeedReproUrl, formatSeedNotice } from './DebugSeed';
import type { GameSceneLighting } from './GameSceneLighting';
import type { GameSession } from './GameSession';
import type { GameViewport } from './GameViewport';
import { canShowBotGoalDebug, canUseFreeCamera } from './HiddenMode';

/** 参照モードの Bot 目標表示（F4）の更新間隔 [秒]（replay_and_free_camera.md §5.1） */
const BOT_GOAL_OVERLAY_INTERVAL_SEC = 0.2;

/**
 * リプレイの記録・早送り・シークと、隠しモードの自由カメラ・Bot の目標表示。
 */
export class GameReplayControls {
  rafId: number | null = null;
  /** 画面が隠れている間も進行と音を進める仕組み（試合中だけ） */
  backgroundFrames: BackgroundFrames | null = null;

  /** 参照モードの Bot 目標表示（隠しモード F4。replay_and_free_camera.md §5） */
  botGoalOverlay: BotGoalDebugOverlay | null = null;

  /** Bot 目標表示の次回更新までの秒数 */
  botGoalOverlayTimer = 0;

  paused = false;

  guestInterpolator = new SnapshotInterpolator(80);

  isMultiplayerHost = false;

  /** 現在の試合のシード（デバッグ: F8 / gameDebug.seed() で取得、?seed= で再現） */
  matchSeed: number | null = null;

  /** 記録中のリプレイ（隠しモードで記録 ON のホストの試合中のみ。§2.2） */
  replayRecorder: ReplayRecorder | null = null;

  /** リプレイ再生（再生中のみ。§3.2） */
  replayPlayer: ReplayPlayer | null = null;

  /**
   * @param session 試合の状態
   * @param viewport 画面の枠
   * @param lighting シーンの描画資源と照明
   */
  constructor(
    private readonly session: GameSession,
    private readonly viewport: GameViewport,
    private readonly lighting: GameSceneLighting,
  ) {}

  /**
   * 処理名: 試合シード表示 (デバッグ)
   * 処理概要: F8 押下で現在の試合シードを中央通知とコンソールに表示し、再現用 URL をクリップボードへコピーする。
   * 実装理由: 不具合が起きた瞬間にシードを控え、?seed= で同じ試合を再現するため。
   */
  showMatchSeed(): void {
    if (this.matchSeed === null) return;
    const url = buildSeedReproUrl(window.location.href, this.matchSeed);
    this.viewport.noticeStack.pushCenterNotice(formatSeedNotice(this.matchSeed), 'pickup', 3);
    console.info(`[debug] match seed=${this.matchSeed} 再現: ${url}`);
    navigator.clipboard?.writeText(url).catch(() => undefined);
  }

  /**
   * 処理名: フリーカメラのキー処理（隠しモード。replay_and_free_camera.md §4.1）
   * 処理概要: P で参照モード・リプレイ再生中のフリーカメラを切り替え、フリーカメラ中は移動キーを観戦対象の切替より先に消費する。
   * 実装理由: 観戦・リプレイで試合全体を自由な視点から見るため。
   * @param e キーボードイベント
   * @returns キーを消費した場合は true
   */
  private handleFreeCameraKey(e: KeyboardEvent): boolean {
    if (this.handleReplaySeekKey(e)) return true;
    if (!this.session.world || this.rafId === null || this.paused) return false;
    if (e.code === 'KeyP') {
      if (e.repeat) return false;
      if (
        !canUseFreeCamera({
          hiddenMode: this.session.hiddenMode,
          isSpectator: this.session.isSpectator,
          isReplay: this.session.isReplay,
        })
      ) {
        return false;
      }
      this.toggleFreeCamera();
      return true;
    }
    return this.lighting.freeCamera.handleKey(e.code, true);
  }

  /**
   * 処理名: フリーカメラの切替
   * 処理概要: 現在のゲームカメラの注視点からフリーカメラを始め、OFF ではゲームの投影へ戻して中央通知で状態を表示する。
   */
  private toggleFreeCamera(): void {
    if (!this.viewport.cameraCtrl) return;
    const on = this.lighting.freeCamera.toggle(
      this.viewport.cameraCtrl.getCenterX(),
      this.viewport.cameraCtrl.getCenterY(),
    );
    if (!on) this.viewport.cameraCtrl.restoreProjection();
    this.viewport.noticeStack.pushCenterNotice(`FREE CAMERA: ${on ? 'ON' : 'OFF'}`, 'pickup', 1.5);
  }

  /**
   * 処理名: リプレイ記録の終了
   * 処理概要: ホストの記録をリプレイファイルの中身にまとめ、記録をやめる。
   * @returns ファイルの中身とファイル名（記録していなければ null）
   */
  finishReplayRecording(): { bytes: Uint8Array; fileName: string } | null {
    const recorder = this.replayRecorder;
    this.replayRecorder = null;
    if (!recorder || this.session.isGuest) return null;
    const now = new Date();
    return { bytes: encodeReplayFile(recorder.finish(now)), fileName: buildReplayFileName(now) };
  }

  /**
   * 処理名: リプレイの保持
   * 処理概要: 保存できるリプレイを、いま表示しているオーバーレイ（リザルト画面）に結び付けて持つ。
   * 実装理由: その画面から離れたとき（オーバーレイが消えたとき）に破棄するため（replay_and_free_camera.md §2.3）。
   * @param bytes ファイルの中身
   * @param fileName ファイル名
   */
  holdReplayOnCurrentOverlay(bytes: Uint8Array, fileName: string): void {
    this.viewport.pendingReplay = { bytes, fileName };
    this.viewport.pendingReplayOverlay = this.viewport.overlayLayer;
  }

  /**
   * 処理名: リプレイのダウンロード
   * 処理概要: 保持中のリプレイをファイルとしてダウンロードさせる（何度でも可）。
   */
  downloadPendingReplay(): void {
    if (!this.viewport.pendingReplay) return;
    const { bytes, fileName } = this.viewport.pendingReplay;
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/gzip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * 処理名: リプレイシークのキー処理（隠しモード。replay_and_free_camera.md §3.3）
   * 処理概要: hidden=1 のリプレイ再生中に Ctrl+← で 5 秒戻り、Ctrl+→ で 5 秒進む。
   * @param e キーボードイベント
   * @returns キーを消費した場合は true
   */
  private handleReplaySeekKey(e: KeyboardEvent): boolean {
    if (!this.session.hiddenMode || !this.session.isReplay || !this.replayPlayer) return false;
    if (!this.session.world || this.rafId === null || this.paused) return false;
    if (!e.ctrlKey || e.altKey || e.shiftKey) return false;
    if (e.code === 'ArrowLeft') {
      e.preventDefault();
      this.applyReplaySeek(-REPLAY_SEEK_STEP_MS);
      return true;
    }
    if (e.code === 'ArrowRight') {
      e.preventDefault();
      this.applyReplaySeek(REPLAY_SEEK_STEP_MS);
      return true;
    }
    return false;
  }

  /**
   * 処理名: リプレイシークと状態パッチの適用
   * 処理概要: 再生時刻を相対移動し、参加者順序・world_sync・補間バッファ・スナップショット・レーダー・HUD を整合させる。
   * @param deltaMs シーク移動量 [ms]（負値で巻き戻し、正値で早送り）
   */
  private applyReplaySeek(deltaMs: number): void {
    if (!this.replayPlayer || !this.session.world) return;
    const state = this.replayPlayer.seekBy(deltaMs);
    this.session.world.elapsedSec = state.timeMs / 1000;
    this.session.world.rules.elapsedSec = state.timeMs / 1000;
    this.session.world.clearTickEvents();
    this.session.world.fireZones.length = 0;
    this.session.world.hazards.length = 0;
    this.session.world.playerCorpses.length = 0;
    this.session.world.vehicleMissions.activeMissions.clear();

    if (state.worldSyncJson) {
      this.syncReplaySeekPlayers(state.players);
      this.replayPlayer.eventChannel.onmessage?.({ data: state.worldSyncJson });
      // world_sync 適用後に発生した player_joined が applySyncedCombatants で削除されないよう最終集合と順序を再同期する
      this.syncReplaySeekPlayers(state.players);
    } else {
      this.syncReplaySeekPlayers(state.players);
      this.resetPlayersForInitialReplaySeek();
    }

    this.guestInterpolator.clear();
    this.applyReplaySeekBinary(state);

    for (const p of this.session.world.players.values()) {
      this.viewport.scoreHud.snapScore(p.id, p.score);
    }
    this.viewport.hudUpdater.resetAllSignatures();
    this.viewport.noticeStack.pushCenterNotice(this.formatReplaySeekNotice(deltaMs, state.timeMs), 'pickup', 1.2);

    if (state.matchEndJson) {
      this.replayPlayer.eventChannel.onmessage?.({ data: state.matchEndJson });
    }
  }

  /**
   * シーク先時刻の参加者一覧に合わせて world.players の存在と挿入順序を揃える
   * applyInterpolatedSnapshot は players の配列インデックスで numericId を引くため順序維持が必要。
   * @param targetPlayers シーク先時刻の参加者一覧
   */
  private syncReplaySeekPlayers(targetPlayers: MatchPlayerInfo[]): void {
    if (!this.session.world || targetPlayers.length === 0) return;
    const targetIds = new Set(targetPlayers.map((p) => p.id));
    for (const existingId of Array.from(this.session.world.players.keys())) {
      if (!targetIds.has(existingId)) {
        this.session.world.removePlayer(existingId);
      }
    }
    const ordered = new Map<string, PlayerEntity>();
    for (const info of targetPlayers) {
      let player = this.session.world.players.get(info.id);
      if (!player) {
        player = this.session.world.addPlayer(info.id, info.name, info.isBot, info.colorIndex);
      }
      ordered.set(info.id, player);
    }
    this.session.world.players.clear();
    for (const [id, player] of ordered) {
      this.session.world.players.set(id, player);
    }
    if (!this.session.spectateTargetId || !this.session.world.players.has(this.session.spectateTargetId)) {
      this.session.spectateTargetId = targetPlayers[0]?.id ?? null;
    }
  }

  /**
   * world_sync がまだ存在しない冒頭付近へ戻した際、各プレイヤーの累積値を初期状態へリセットする
   */
  private resetPlayersForInitialReplaySeek(): void {
    if (!this.session.world) return;
    for (const p of this.session.world.players.values()) {
      p.alive = true;
      p.hp = 100;
      p.armor = 0;
      p.score = 0;
      p.kills = 0;
      p.deaths = 0;
      p.wantedLevel = 0;
      p.respawnTimer = 0;
      p.stunTimer = 0;
      p.invulnTimer = 0;
      p.invisTimer = 0;
      p.electroTimer = 0;
      p.doubleDamageTimer = 0;
      p.fastReloadTimer = 0;
    }
    for (const pk of this.session.world.pickups) {
      pk.respawnTimer = 0;
    }
  }

  /**
   * シーク先時刻の最新スナップショット・レーダーバイナリを即時反映する
   * @param state シーク先のリプレイ状態
   */
  private applyReplaySeekBinary(state: ReplaySeekState): void {
    if (!this.session.world) return;
    if (state.snapshotData) {
      const snap = decodeSnapshotPacket(state.snapshotData);
      applyInterpolatedSnapshot(this.session.world, snap.entities);
      this.guestInterpolator.pushSnapshot(performance.now(), snap.entities);
    }
    if (state.radarData) {
      applyRadarPositions(this.session.world, decodeRadarPositionsPacket(state.radarData));
    }
  }

  /**
   * シーク操作の短い通知文言を整形する
   * @param deltaMs シーク移動量 [ms]
   * @param timeMs シーク後の再生時刻 [ms]
   * @returns 通知文字列
   */
  private formatReplaySeekNotice(deltaMs: number, timeMs: number): string {
    const totalSec = Math.floor(Math.max(0, timeMs) / 1000);
    const min = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const sec = String(totalSec % 60).padStart(2, '0');
    const stepSec = Math.round(Math.abs(deltaMs) / 1000);
    return deltaMs < 0 ? `⏪ -${stepSec}s (${min}:${sec})` : `⏩ +${stepSec}s (${min}:${sec})`;
  }

  /**
   * 処理名: リプレイ再生の進行
   * 処理概要: 経過時間だけ再生時刻を進めて記録フレームを流し、match_end の無い（打ち切りの）リプレイは流し終えた時点で試合を終える。
   * @param dt 経過時間 [秒]
   * @returns リザルトへ移ってゲームループが止まったら true
   */
  advanceReplay(dt: number): boolean {
    if (!this.replayPlayer) return false;
    this.replayPlayer.advance(dt * 1000);
    if (this.replayPlayer.isFinished() && this.session.world && !this.session.world.rules.isFinished()) {
      this.session.world.rules.forceFinish();
    }
    return this.rafId === null;
  }

  /**
   * 処理名: シミュレーション停止判定
   * 処理概要: ソロ（とリプレイ再生）のポーズ中だけ止める。マルチプレイは相手がいるので止めない。
   * @returns 止めるなら true
   */
  shouldFreezeSimulation(): boolean {
    if (!this.paused) return false;
    return this.session.isReplay || !(this.isMultiplayerHost || this.session.isGuest);
  }

  /**
   * 処理名: リプレイ記録の開始（replay_and_free_camera.md §2.2）
   * 処理概要: 隠しモードで記録 ON のマルチプレイホストの試合だけ記録を作り、冒頭（シード → 観戦者向け match_start）を記録する。
   * @param recordReplay ロビーの「記録」が ON か
   * @param config 試合設定
   * @param players 全参加者
   * @param guestCount 参加ゲスト数（観戦を除く）
   */
  beginReplayRecording(
    recordReplay: boolean,
    config: MatchConfig,
    players: MatchPlayerInfo[],
    guestCount: number,
  ): void {
    if (!this.session.hiddenMode || !recordReplay || !this.isMultiplayerHost || this.matchSeed === null) return;
    const recorder = new ReplayRecorder(config.mapId);
    for (const ev of buildReplayHeaderEvents(this.matchSeed, config, players, guestCount)) recorder.recordEvent(ev);
    this.replayRecorder = recorder;
  }

  /**
   * 処理名: 隠しモードのキー処理
   * 処理概要: フリーカメラ（P・移動キー）と Bot 目標表示（F4）のキーを順に処理する。
   * @param e キーボードイベント
   * @returns キーを消費した場合は true
   */
  handleHiddenModeKey(e: KeyboardEvent): boolean {
    return this.handleFreeCameraKey(e) || this.handleBotGoalDebugKey(e);
  }

  /**
   * 処理名: Bot 目標表示のキー処理（隠しモード。replay_and_free_camera.md §5.1）
   * 処理概要: 参照モードの試合中に F4 で Bot 目標表示を切り替え、中央通知で状態を出す。
   * @param e キーボードイベント
   * @returns キーを消費した場合は true
   */
  private handleBotGoalDebugKey(e: KeyboardEvent): boolean {
    if (e.code !== 'F4' || e.repeat || !this.session.matchInProgress || this.paused || !this.botGoalOverlay)
      return false;
    if (!canShowBotGoalDebug({ hiddenMode: this.session.hiddenMode, isSpectator: this.session.isSpectator }))
      return false;
    e.preventDefault();
    const enabled = this.botGoalOverlay.toggle();
    this.botGoalOverlayTimer = 0;
    this.viewport.noticeStack.pushCenterNotice(`BOT GOALS: ${enabled ? 'ON' : 'OFF'}`, 'pickup', 1.5);
    return true;
  }

  /**
   * 処理名: Bot 目標表示の更新（replay_and_free_camera.md §5）
   * 処理概要: ON の間、表示中のプレイヤーが Bot ならその目標と目的スタックを 0.2 秒ごとに描き直し、Bot でなければ隠す。
   * @param focus 表示中のプレイヤー
   * @param dt 経過時間 [秒]
   */
  updateBotGoalOverlay(focus: PlayerEntity | undefined, dt: number): void {
    const overlay = this.botGoalOverlay;
    const world = this.session.world;
    if (!overlay?.isEnabled() || !world) return;
    this.botGoalOverlayTimer -= dt;
    if (this.botGoalOverlayTimer > 0) return;
    this.botGoalOverlayTimer = BOT_GOAL_OVERLAY_INTERVAL_SEC;
    if (!this.session.isSpectator || !focus?.isBot) {
      overlay.render(null);
      return;
    }
    overlay.render(
      formatBotGoalDebugLines(
        focus,
        world.botAi.describeGoals(focus.id),
        world.elapsedSec,
        (id) => world.players.get(id)?.name ?? id,
      ),
    );
  }
}
