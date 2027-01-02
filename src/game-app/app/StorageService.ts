import { DEFAULT_START_TIME, type StartTimeSetting } from '../../domain/vfx/dayCycle';
import { type NightTuning, normalizeNightTuning } from '../../domain/vfx/nightTuning';
import type { CameraMode } from '../engine/camera/CameraController';
import type { MapId } from '../game/GameTypes';
import type { GameMode } from '../game/rules/GameRules';
import type { ControlPreset } from '../input/InputManager';
import { DEFAULT_TOUCH_MODE, type TouchControlMode } from '../input/TouchOverlay';
import { isTouchPrimaryDevice } from '../ui/orientation';

export type QualityPreset = 'low' | 'medium' | 'high';

export interface PlayerProfile {
  name: string;
  colorIndex: number;
  lastMapId: MapId;
}

/** 同じブラウザで使用する音量・画質・操作・カメラの設定。 */
export interface GameSettings {
  masterVolume: number;
  seVolume: number;
  bgmVolume: number;
  quality: QualityPreset;
  joystickSensitivity: number;
  controlPreset?: ControlPreset;
  /** ゲームパッドのジャンプに割り当てるフェイスボタン番号（0〜3。既定 0） */
  gamepadJumpButton?: number;
  touchControlMode?: TouchControlMode;
  cameraMode?: CameraMode;
  /** 隠しモードのスマホ表示で使う基礎ズーム倍率。 */
  mobileBaseZoom?: number;
  /** 夜の見え方の調整（スライダーの倍率。visual_update_daytime_tokyo.md §10.11） */
  nightTuning?: NightTuning;
}

export interface PlayerStats {
  totalMatches: number;
  totalKills: number;
  highScores: Partial<Record<MapId, number>>;
}

export interface HostLobbySettings {
  mapId: MapId;
  mode: GameMode;
  botCount: number;
  timeLimitSec: number;
  copsEnabled: boolean;
  targetValue: number;
  maxGuests: number;
  hostSpectator: boolean;
  allowMidGameJoin: boolean;
  /** 開始時間（朝・昼・夜・なし。なしは昼固定。試合の設定。visual_update_daytime_tokyo.md §10.1） */
  startTime?: StartTimeSetting;
}

const KEY_PREFIX = 'urban25d_v1_';

/** スマホ表示の基礎ズーム設定で使う範囲と標準倍率。 */
export const MOBILE_BASE_ZOOM = { min: 0.3, max: 3, standard: 1 };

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
  joystickSensitivity: 1.0,
  touchControlMode: DEFAULT_TOUCH_MODE,
  // 既定は標準（真上）。航空写真（15° 傾斜）でも破綻なく表示できること
  cameraMode: 'classic',
};

const DEFAULT_STATS: PlayerStats = {
  totalMatches: 0,
  totalKills: 0,
  highScores: {},
};

const DEFAULT_HOST_LOBBY_SETTINGS: HostLobbySettings = {
  mapId: 'shibuya',
  mode: 'points',
  botCount: 2,
  timeLimitSec: 300,
  copsEnabled: true,
  targetValue: 50000,
  maxGuests: 5,
  hostSpectator: false,
  allowMidGameJoin: false,
  startTime: DEFAULT_START_TIME,
};

/**
 * 処理名: ローカルストレージ永続化サービス
 * 処理概要: プレイヤープロフィール、設定、戦績、ホスト設定を localStorage に保存・読込する。
 * 実装理由: サーバーレスのクライアントサイド環境でユーザー設定と戦績を保持するため。
 */
export class StorageService {
  /**
   * 処理名: JSONデータ読込
   * 処理概要: 指定キーのJSONを localStorage から取得し、デフォルト値とマージして返す。
   * 実装理由: 項目追加時の後方互換性を保ちつつ、破損データや非対応環境でも安全にフォールバックするため。
   * @param key ストレージキー（プレフィックス除く）
   * @param fallback 読込失敗時や未保存時に使用するデフォルト値
   * @returns 復元された設定オブジェクト
   */
  private readJson<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(KEY_PREFIX + key);
      if (!raw) return structuredClone(fallback);
      return { ...structuredClone(fallback), ...JSON.parse(raw) };
    } catch {
      return structuredClone(fallback);
    }
  }

  /**
   * 処理名: JSONデータ保存
   * 処理概要: 指定キーに対してオブジェクトをJSONシリアライズして localStorage へ書き込む。
   * 実装理由: 容量制限やプライベートブラウズによる例外でゲーム進行が停止するのを防ぐため。
   * @param key ストレージキー（プレフィックス除く）
   * @param value 保存するデータオブジェクト
   */
  private writeJson<T>(key: string, value: T): void {
    try {
      localStorage.setItem(KEY_PREFIX + key, JSON.stringify(value));
    } catch {
      // プライベートブラウズ等で容量制限がある場合は無視
    }
  }

  /**
   * 処理名: プロフィール読込
   * 処理概要: 保存済みのプレイヤープロフィールを取得する。
   * 実装理由: 起動時に前回のプレイヤー名・色・選択マップを復元するため。
   * @returns プレイヤープロフィール
   */
  loadProfile(): PlayerProfile {
    return this.readJson('profile', DEFAULT_PROFILE);
  }

  /**
   * 処理名: プロフィール保存
   * 処理概要: プレイヤープロフィールを localStorage に永続化する。
   * 実装理由: ロビーで変更したプレイヤー設定を次回起動時にも維持するため。
   * @param profile 保存するプレイヤープロフィール
   */
  saveProfile(profile: PlayerProfile): void {
    this.writeJson('profile', profile);
  }

  /**
   * 処理名: ゲーム設定読込
   * 処理概要: 保存済みの音量・画質・操作設定を取得する。画質が未保存なら、スマホ・タブレットは Low、それ以外は Medium とする。
   * 実装理由: ユーザーが調整した各種環境設定をセッション間で維持するため。
   * @returns ゲーム設定オブジェクト
   */
  loadSettings(): GameSettings {
    const s = this.readJson('settings', {
      ...DEFAULT_SETTINGS,
      quality: isTouchPrimaryDevice() ? 'low' : DEFAULT_SETTINGS.quality,
    });
    const zoom = s.mobileBaseZoom;
    const mobileBaseZoom =
      typeof zoom === 'number' && zoom >= MOBILE_BASE_ZOOM.min && zoom <= MOBILE_BASE_ZOOM.max
        ? zoom
        : MOBILE_BASE_ZOOM.standard;
    return { ...s, mobileBaseZoom, nightTuning: normalizeNightTuning(s.nightTuning) };
  }

  /**
   * 処理名: ゲーム設定保存
   * 処理概要: 音量・画質・操作設定を localStorage に永続化する。
   * 実装理由: 設定画面での変更内容を即座に永続化するため。
   * @param settings 保存するゲーム設定
   */
  saveSettings(settings: GameSettings): void {
    this.writeJson('settings', settings);
  }

  /**
   * 処理名: 戦績読込
   * 処理概要: 保存済みの累計試合数・撃破数・ハイスコアを取得する。
   * 実装理由: タイトル画面やリザルト画面でプレイヤーの通算戦績を表示するため。
   * @returns プレイヤー戦績オブジェクト
   */
  loadStats(): PlayerStats {
    return this.readJson('stats', DEFAULT_STATS);
  }

  /**
   * 処理名: ホストロビー設定読込
   * 処理概要: 保存済みのマルチルーム作成用デフォルト設定を取得する。
   * 実装理由: ホストが毎回同じルールやBot数を設定し直す手間を省くため。
   * @returns ホストロビー設定オブジェクト
   */
  loadHostLobbySettings(): HostLobbySettings {
    return this.readJson('host_lobby', DEFAULT_HOST_LOBBY_SETTINGS);
  }

  /**
   * 処理名: ホストロビー設定保存
   * 処理概要: マルチルーム作成時の設定を localStorage に永続化する。
   * 実装理由: 次回ルーム作成時に前回のルール設定を自動復元するため。
   * @param settings 保存するホスト設定
   */
  saveHostLobbySettings(settings: HostLobbySettings): void {
    this.writeJson('host_lobby', settings);
  }

  /**
   * 処理名: 試合結果記録
   * 処理概要: 試合終了時のスコアと撃破数を累計戦績に加算し、マップ別ハイスコアを更新保存する。
   * 実装理由: マッチ完了ごとにプレイヤーの成長記録と自己ベストを永続化するため。
   * @param mapId プレイしたマップID
   * @param score 獲得スコア
   * @param kills 獲得撃破数
   * @returns 更新後のプレイヤー戦績
   */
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
