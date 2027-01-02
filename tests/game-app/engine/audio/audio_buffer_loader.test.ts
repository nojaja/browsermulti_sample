import { expect, it } from 'vitest';
import { AudioBufferLoader } from '../../../../src/game-app/engine/audio/AudioBufferLoader';

it('再生環境の初期化前は生データを再利用しデコード完了とは判定しない', async () => {
  const loader = new AudioBufferLoader();
  const key = 'sfx/collision';
  await expect(loader.loadBuffer(key, null)).resolves.toBe(false);
  await expect(loader.prefetchRawBuffer('sfx/unknown')).resolves.toBeNull();
  const raw = new ArrayBuffer(4);
  loader.rawAudioCache.set(key, raw);
  await expect(loader.prefetchRawBuffer(key)).resolves.toBe(raw);
  await expect(loader.loadBuffer(key, null)).resolves.toBe(false);
});
