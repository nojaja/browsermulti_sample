import { MapId } from '../game/constants';
import { ControlPreset } from '../input/InputManager';
import { TimeOfDay } from '../engine/LightingShadowSystem';
import { CameraMode } from '../engine/CameraController';

export type QualityPreset = 'low' | 'medium' | 'high';
export type MobileControlMode = 'single_stick' | 'two_pedal';

export interface PlayerProfile {
  name: string;
  colorIndex: number;
  lastMapId: MapId;
}

export interface GameSettings {
  masterVolume: number;
  seVolume: number;
  bgmVolume: number;
  quality: QualityPreset;
  mobileControlMode: MobileControlMode;
  joystickSensitivity: number;
  controlPreset?: ControlPreset;
  timeOfDay?: TimeOfDay;
  cameraMode?: CameraMode;
}

export interface PlayerStats {
  totalMatches: number;
  totalKills: number;
  highScores: Partial<Record<MapId, number>>;
}

const KEY_PREFIX = 'urban25d_v1_';

const DEFAULT_PROFILE: PlayerProfile = {
  name: 'Player1',
  colorIndex: 0,
  lastMapId: 'shibuya',
};

const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.7,
  seVolume: 0.8,
  bgmVolume: 0.5,
  quality: 'medium',
  mobileControlMode: 'single_stick',
  joystickSensitivity: 1.0,
  cameraMode: 'aerial',
};

const DEFAULT_STATS: PlayerStats = {
  totalMatches: 0,
  totalKills: 0,
  highScores: {},
};

/**
 * localStorage による完全クライアントサイド永続化サービス
 */
export class StorageService {
  private readJson<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(KEY_PREFIX + key);
      if (!raw) return structuredClone(fallback);
      return { ...structuredClone(fallback), ...JSON.parse(raw) };
    } catch {
      return structuredClone(fallback);
    }
  }

  private writeJson<T>(key: string, value: T): void {
    try {
      localStorage.setItem(KEY_PREFIX + key, JSON.stringify(value));
    } catch {
      // プライベートブラウズ等で容量制限がある場合は無視
    }
  }

  loadProfile(): PlayerProfile {
    return this.readJson('profile', DEFAULT_PROFILE);
  }

  saveProfile(profile: PlayerProfile): void {
    this.writeJson('profile', profile);
  }

  loadSettings(): GameSettings {
    return this.readJson('settings', DEFAULT_SETTINGS);
  }

  saveSettings(settings: GameSettings): void {
    this.writeJson('settings', settings);
  }

  loadStats(): PlayerStats {
    return this.readJson('stats', DEFAULT_STATS);
  }

  recordMatchResult(mapId: MapId, score: number, kills: number): PlayerStats {
    const stats = this.loadStats();
    stats.totalMatches += 1;
    stats.totalKills += kills;
    const prevBest = stats.highScores[mapId] ?? 0;
    if (score > prevBest) {
      stats.highScores[mapId] = score;
    }
    this.writeJson('stats', stats);
    return stats;
  }
}
