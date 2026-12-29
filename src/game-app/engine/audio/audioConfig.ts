/**
 * オーディオ・ラジオ局設定ファイル
 * ステーション数や音声アセットパスを可変長で追加・変更できます。
 */

/** ラジオ局定義 */
export interface RadioStation {
  /** 局を識別する一意のID（例: 'off', 'kirakira'） */
  id: string;
  /** HUD に表示される局名 */
  name: string;
  /** プロシージャル再生時のテンポ (BPM)。OFF時は 0 */
  tempoBpm: number;
  /** プロシージャル再生時のメロディ音階周波数配列 (Hz) */
  notesHz: number[];
  /** AUDIO_ASSET_PATHS 内の再生対象BGMキー（任意） */
  assetKey?: string;
}

/** ラジオ局リスト（先頭はラジオOFF局を推奨。リスト数は任意に追加・削除可能） */
export const RADIO_STATIONS: RadioStation[] = [
  { id: 'off', name: 'RADIO OFF', tempoBpm: 0, notesHz: [] },
  {
    id: 'kirakira',
    name: 'CH1: キラキラ (MusMus)',
    tempoBpm: 124,
    notesHz: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0],
    assetKey: 'bgm/radio_kirakira',
  },
  {
    id: 'summertime_accel',
    name: 'CH2: サマータイム・アクセル (MusMus)',
    tempoBpm: 136,
    notesHz: [329.63, 392.0, 440.0, 493.88, 587.33, 493.88, 440.0, 392.0],
    assetKey: 'bgm/radio_summertime_accel',
  },
  {
    id: 'curiosity',
    name: 'CH3: キュリオシティ (MusMus)',
    tempoBpm: 108,
    notesHz: [293.66, 349.23, 440.0, 523.25, 493.88, 440.0, 349.23, 329.63],
    assetKey: 'bgm/radio_curiosity',
  },
  {
    id: 'full_throttle',
    name: 'CH4: Full Throttle (Gemini)',
    tempoBpm: 142,
    notesHz: [220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 220.0, 196.0],
    assetKey: 'bgm/full_throttle',
  },
  {
    id: 'keys_to_an_empty_hallway',
    name: 'CH5: Keys to an Empty Hallway (Gemini)',
    tempoBpm: 98,
    notesHz: [293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63],
    assetKey: 'bgm/keys_to_an_empty_hallway',
  },
  {
    id: 'midnight_velocity',
    name: 'CH6: Midnight Velocity (Gemini)',
    tempoBpm: 132,
    notesHz: [246.94, 293.66, 369.99, 440.0, 369.99, 293.66, 246.94, 220.0],
    assetKey: 'bgm/midnight_velocity',
  },
  {
    id: 'no_return_on_this_flight',
    name: 'CH7: No Return On This Flight (Gemini)',
    tempoBpm: 126,
    notesHz: [196.0, 246.94, 293.66, 392.0, 349.23, 293.66, 246.94, 196.0],
    assetKey: 'bgm/no_return_on_this_flight',
  },
  {
    id: 'warehouse_pressure',
    name: 'CH8: Warehouse Pressure (Gemini)',
    tempoBpm: 138,
    notesHz: [164.81, 196.0, 220.0, 246.94, 220.0, 196.0, 164.81, 146.83],
    assetKey: 'bgm/warehouse_pressure',
  },
  {
    id: 'catch_the_fire',
    name: 'CH9: Catch The Fire (Gemini)',
    tempoBpm: 132,
    notesHz: [220.0, 277.18, 329.63, 440.0, 392.0, 329.63, 277.18, 246.94],
    assetKey: 'bgm/catch_the_fire',
  },
];

/**
 * 音声アセットパスマップ（キー: 論理アセット名、値: URL またはフォールバック候補URL配列）
 * 新しい効果音やラジオBGMを追加する場合はここにエントリを追加してください。
 */
export const AUDIO_ASSET_PATHS: Record<string, string | string[]> = {
  'sfx/engine_kei': 'assets/sfx/engine_kei.wav',
  'sfx/engine_sedan': 'assets/sfx/engine_sedan.wav',
  'sfx/engine_sports': 'assets/sfx/engine_sports.wav',
  'sfx/engine_supercar': 'assets/sfx/engine_supercar.wav',
  'sfx/engine_emergency': 'assets/sfx/engine_emergency.wav',
  'sfx/engine_truck': 'assets/sfx/engine_truck.wav',
  'sfx/engine_bike': 'assets/sfx/engine_bike.wav',
  'sfx/engine_ev': 'assets/sfx/engine_ev.wav',
  'sfx/siren_police_jp': 'assets/sfx/siren_police_jp.wav',
  'sfx/siren_ambulance_jp': 'assets/sfx/siren_ambulance_jp.wav',
  'sfx/horn_car': 'assets/sfx/horn_car.wav',
  'sfx/horn_truck': 'assets/sfx/horn_truck.wav',
  'sfx/city_ambience': 'assets/sfx/city_ambience.wav',
  'sfx/shot_pistol': 'assets/sfx/shot_pistol.wav',
  'sfx/shot_smg': 'assets/sfx/shot_smg.wav',
  'sfx/shot_shotgun': 'assets/sfx/shot_shotgun.wav',
  'sfx/shot_rocket': 'assets/sfx/shot_rocket.wav',
  'sfx/shot_flame': 'assets/sfx/shot_flame.wav',
  'sfx/explosion': 'assets/sfx/explosion.wav',
  'sfx/collision': 'assets/sfx/collision.wav',
  'sfx/vehicle_run_over': 'assets/sfx/vehicle_run_over.mp3',
  'sfx/pickup': 'assets/sfx/pickup.wav',
  'sfx/ui_click': 'assets/sfx/ui_click.wav',
  'sfx/radio_static': 'assets/sfx/radio_static.wav',
  'sfx/police_radio_squelch': 'assets/sfx/police_radio_squelch.wav',
  'sfx/player_death_laugh_1': 'assets/sfx/player_death_laugh_1.wav',
  'sfx/player_death_laugh_2': 'assets/sfx/player_death_laugh_2.wav',
  'sfx/player_death_laugh_3': 'assets/sfx/player_death_laugh_3.wav',
  'sfx/player_death_laugh_4': 'assets/sfx/player_death_laugh_4.wav',
  // Pixabay 外部 SE（shadow_sfx_and_casual_controls_spec §2）
  'sfx/rocket_loop': 'assets/sfx/rocket_loop.wav',
  'sfx/player_blown_scream': 'assets/sfx/player_blown_scream.wav',
  'sfx/match_start_applause': 'assets/sfx/match_start_applause.wav',
  // 目的地ミッション成功のレジスター音
  'sfx/mission_complete': 'assets/sfx/mission_complete.wav',
  'bgm/radio_kirakira': ['assets/bgm/radio_kirakira.ogg', 'assets/bgm/radio_kirakira.mp3'],
  'bgm/radio_summertime_accel': ['assets/bgm/radio_summertime_accel.ogg', 'assets/bgm/radio_summertime_accel.mp3'],
  'bgm/radio_curiosity': ['assets/bgm/radio_curiosity.ogg', 'assets/bgm/radio_curiosity.mp3'],
  'bgm/full_throttle': 'assets/bgm/full_throttle.ogg',
  'bgm/keys_to_an_empty_hallway': 'assets/bgm/keys_to_an_empty_hallway.ogg',
  'bgm/midnight_velocity': 'assets/bgm/midnight_velocity.ogg',
  'bgm/no_return_on_this_flight': 'assets/bgm/no_return_on_this_flight.ogg',
  'bgm/warehouse_pressure': 'assets/bgm/warehouse_pressure.ogg',
  'bgm/catch_the_fire': 'assets/bgm/catch_the_fire.ogg',
  // 車両の周囲 BGM（宣伝トラック。assets_src/vehicles/adtruck/adtruck.json の spec.music）
  'bgm/甘露で決まり！夢の高収入ライフ': 'assets/bgm/甘露で決まり！夢の高収入ライフ.ogg',
  'bgm/title_theme': ['assets/bgm/title_theme.ogg', 'assets/bgm/title_theme.mp3'],
};

/** タイトル・メニューの曲のキー */
export const MENU_BGM_KEY = 'bgm/title_theme';

/** 鳴らさなくなった曲のデコード済みデータを手放すまでの時間 [秒] */
export const BGM_IDLE_RELEASE_SEC = 10;

/** 起動時に読み込む BGM（タイトル画面ですぐ流すため） */
const EAGER_BGM_KEYS: ReadonlySet<string> = new Set([MENU_BGM_KEY]);

/**
 * 曲（長くて、デコードすると大きい音源）のキーか
 * @param key 音声アセットキー
 * @returns 曲なら true
 */
export function isBgmKey(key: string): boolean {
  return key.startsWith('bgm/');
}

/**
 * 遅延読み込みする音声か
 * ラジオ曲・車両 BGM（タイトル BGM 以外の bgm/*）は容量が大きいため起動時には読み込まず、選局したときや
 * 車両の BGM が聞こえる距離に入ったときに取得する。効果音とタイトル BGM は起動時に読み込む。
 * @param key 音声アセットキー
 * @returns 遅延読み込みなら true
 */
export function isLazyAudioKey(key: string): boolean {
  return isBgmKey(key) && !EAGER_BGM_KEYS.has(key);
}
