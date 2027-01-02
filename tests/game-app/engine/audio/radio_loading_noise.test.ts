import { expect, it, vi } from 'vitest';
import { AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';
import { installFakeAudio } from '../../../helpers/audio/fakeAudio';

describe('BGM ロード中のラジオノイズ', () => {
  it('5. BGMロード時のラジオノイズはワンショットSEを使わずシームレスなループ用ノイズバッファを使用する', () => {
    installFakeAudio();
    const audio = new AudioEngine();
    audio.unlock();
    const requestSpy = vi
      .spyOn(audio as unknown as { requestBuffer: (k: string) => string }, 'requestBuffer')
      .mockReturnValue('loading');
    audio.enterVehicleRadio('veh1');
    audio.selectRadioStation(1);
    audio.updateEngine(true, 0, 1, 0.016, 'taxi');
    const staticLoop = audio['radio']['staticLoop'];
    expect(staticLoop).not.toBeNull();
    expect(staticLoop?.key).toBe('procedural/radio_static_loop');
    expect(staticLoop?.source.loop).toBe(true);
    const buf = staticLoop?.source.buffer;
    expect(buf).not.toBeNull();
    if (buf) {
      const ch = buf.getChannelData(0);
      // クロスフェードにより先頭と末尾のサンプル差が大きく跳ねない（クリックノイズなし）
      expect(Math.abs(ch[0] - ch[ch.length - 1])).toBeLessThan(0.3);
    }
    requestSpy.mockRestore();
  });
});
