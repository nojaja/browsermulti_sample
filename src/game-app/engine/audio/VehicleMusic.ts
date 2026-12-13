import type { VehicleMusicSpec } from '../../game/GameTypes';

/** 車両 BGM の判定に使う車両の状態 */
export interface VehicleMusicSource {
  exploded: boolean;
  sirenActive: boolean;
  driverId: string | null;
}

/**
 * 車両乗車中の車載ラジオ再生が許可されているか（専用 BGM `music` が定義されている車両はラジオ再生なし）
 * @param spec 車両スペック（music プロパティ参照）
 * @returns ラジオ再生が許可されていれば true
 */
export function isVehicleRadioAllowed(spec: { music?: VehicleMusicSpec } | undefined): boolean {
  return !spec?.music;
}

/**
 * 車両 BGM を流しているか
 * @param music 車両の BGM 設定
 * @param v 車両の状態
 * @returns 流していれば true（爆発した車両は流さない）
 */
export function isVehicleMusicPlaying(music: VehicleMusicSpec, v: VehicleMusicSource): boolean {
  if (v.exploded) return false;
  if (music.when === 'siren') return v.sirenActive;
  if (music.when === 'driven') return v.driverId !== null;
  return true;
}

/**
 * 距離に応じた車両 BGM の音量
 * 基準距離までは基礎音量のまま、その先は逆距離減衰（volume × ref / (ref + rolloff × (d − ref))）で小さくし、
 * 可聴距離で 0 になるよう直線で絞る（可聴距離の境で音が急に途切れないようにするため）。
 * @param music 車両の BGM 設定
 * @param distance 聞き手までの距離 [m]
 * @returns 音量（0..volume）
 */
export function computeVehicleMusicGain(music: VehicleMusicSpec, distance: number): number {
  const { volume, refDistance: ref, rolloff, maxDistance: max } = music;
  if (distance >= max) return 0;
  if (distance <= ref) return volume;
  const inverse = ref / (ref + rolloff * (distance - ref));
  const taper = 1 - (distance - ref) / (max - ref);
  return volume * inverse * taper;
}
