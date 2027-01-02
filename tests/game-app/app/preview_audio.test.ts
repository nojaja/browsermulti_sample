import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPreviewAudio } from '../../../src/game-app/app/PreviewAudio';
import { StorageService } from '../../../src/game-app/app/StorageService';
import { AudioEngine } from '../../../src/game-app/engine/audio/AudioEngine';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/**
 * 音響エンジンの呼び出しを記録しながら、プレビューの音を作る
 * @returns 作った音響エンジン・画面のイベント先・記録
 */
function setup() {
  const win = new EventTarget();
  const doc = new EventTarget();
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  const settings = { ...new StorageService().loadSettings(), masterVolume: 0.11, bgmVolume: 0.22, seVolume: 0.33 };
  vi.spyOn(StorageService.prototype, 'loadSettings').mockReturnValue(settings);
  const proto = AudioEngine.prototype;
  const calls = {
    master: vi.spyOn(proto, 'setVolume').mockImplementation(() => undefined),
    bgm: vi.spyOn(proto, 'setBgmVolume').mockImplementation(() => undefined),
    se: vi.spyOn(proto, 'setSeVolume').mockImplementation(() => undefined),
    unlock: vi.spyOn(proto, 'unlock').mockImplementation(() => undefined),
    resume: vi.spyOn(proto, 'resumeIfStopped').mockImplementation(() => undefined),
  };
  const listen = vi.spyOn(win, 'addEventListener');
  return { audio: createPreviewAudio(), win, doc, calls, listen };
}

describe('実ゲームプレビューの音', () => {
  it('ゲーム本体の設定から、全体・BGM・効果音の音量を決める', () => {
    const { audio, calls } = setup();
    expect(audio).toBeInstanceOf(AudioEngine);
    expect(calls.master.mock.calls).toEqual([[0.11]]);
    expect(calls.bgm.mock.calls).toEqual([[0.22]]);
    expect(calls.se.mock.calls).toEqual([[0.33]]);
  });

  it.each(['pointerdown', 'touchstart', 'keydown'])('%s で鳴り始める', (type) => {
    const { win, calls, listen } = setup();
    expect(calls.unlock).not.toHaveBeenCalled();
    win.dispatchEvent(new Event(type));
    expect(calls.unlock).toHaveBeenCalledTimes(1);
    // 画面側の処理に止められず、スクロールも妨げない登録にする
    expect(listen).toHaveBeenCalledWith(type, expect.any(Function), { capture: true, passive: true });
  });

  it('画面へ戻ったときと表示が切り替わったときに再開する', () => {
    const { win, doc, calls } = setup();
    expect(calls.resume).not.toHaveBeenCalled();
    win.dispatchEvent(new Event('focus'));
    expect(calls.resume).toHaveBeenCalledTimes(1);
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(calls.resume).toHaveBeenCalledTimes(2);
    expect(calls.unlock).not.toHaveBeenCalled();
  });
});
