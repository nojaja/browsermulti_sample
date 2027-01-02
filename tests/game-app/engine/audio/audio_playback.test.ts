import { expect, it } from 'vitest';
import { AudioPlayback } from '../../../../src/game-app/engine/audio/AudioPlayback';

it('再生前に設定したBGMと効果音の音量は独立し、マスター音量の変更後も保持される', () => {
  const player = new AudioPlayback();
  player.setBgmVolume(1.2);
  player.setSeVolume(0.35);
  player.setVolume(0);
  expect(player.getBgmVolume()).toBe(1);
  expect(player.getSeVolume()).toBe(0.35);
  player.setSeVolume(-1);
  player.setVolume(1);
  expect(player.getBgmVolume()).toBe(1);
  expect(player.getSeVolume()).toBe(0);
});
