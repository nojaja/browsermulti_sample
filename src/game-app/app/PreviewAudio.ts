import { AudioEngine } from '../engine/audio/AudioEngine';
import { StorageService } from './StorageService';

/**
 * 実ゲームプレビューの音（音量はゲーム本体の設定に従う）
 * ブラウザの自動再生の制限により、最初の操作（クリック・タッチ・キー）から鳴り始める。
 * 画面が隠れている間も鳴らし続け（V3PreviewRunner が進める）、ブラウザや OS に止められたら、戻ったときに再開する。
 * @returns 音響エンジン
 */
export function createPreviewAudio(): AudioEngine {
  const audio = new AudioEngine();
  const settings = new StorageService().loadSettings();
  audio.setVolume(settings.masterVolume);
  audio.setBgmVolume(settings.bgmVolume);
  audio.setSeVolume(settings.seVolume);
  for (const type of ['pointerdown', 'touchstart', 'keydown'] as const) {
    window.addEventListener(type, () => audio.unlock(), { capture: true, passive: true });
  }
  window.addEventListener('focus', () => audio.resumeIfStopped());
  document.addEventListener('visibilitychange', () => audio.resumeIfStopped());
  return audio;
}
