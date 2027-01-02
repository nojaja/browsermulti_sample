import { DEFAULT_START_TIME, type StartTimeSetting } from '../../domain/vfx/dayCycle';
import { AudioEngine } from '../engine/audio/AudioEngine';
import type { WorldState } from '../game/WorldState';
import { isHiddenModeEnabled } from './HiddenMode';
import { MatchAudioDirector } from './MatchAudioDirector';
import { StorageService } from './StorageService';

/**
 * 試合の状態（ワールド・自機・参加のしかた）と、画面をまたいで使う保存・音声。
 * 描画・画面遷移・リプレイの各部品が共有し、他の部品には依存しない。
 */
export class GameSession {
  storage = new StorageService();

  audio = new AudioEngine();

  readonly audioDirector = new MatchAudioDirector(this.audio);

  /** 試合の開始時間（試合の設定。ゲストはホストから受け取る。§10.1） */
  matchStartTime: StartTimeSetting = DEFAULT_START_TIME;

  world: WorldState | null = null;

  localPlayerId = 'p1';

  isGuest = false;

  isSpectator = false;

  spectateTargetId: string | null = null;

  matchInProgress = false;

  /** 隠しモード（?hidden=1。replay_and_free_camera.md §1） */
  readonly hiddenMode = isHiddenModeEnabled(window.location.search);

  /** リプレイ再生中か */
  isReplay = false;
}
