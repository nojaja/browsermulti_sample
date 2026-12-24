import { AudioEngine } from '../engine/audio/AudioEngine';
import { StorageService } from './StorageService';

/**
 * 実ゲームプレビューの音（音量はゲーム本体の設定に従う）
 * ブラウザの自動再生の制限により、最初の操作（クリック・タッチ・キー）から鳴り始める。
 * タブが隠れている間は描画ループが止まって音を更新できないため、ループ音を止める（表示に戻ると次の更新で鳴り直す）。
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
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.stopAllGameLoops();
  });
  return audio;
}
