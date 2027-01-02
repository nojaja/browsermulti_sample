import { gzipSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { decodeReplayFile, encodeReplayFile, ReplayFileError } from '../../../src/game-app/net/ReplayFile';
import {
  DEFAULT_REPLAY_MAX_STATE_BYTES,
  REPLAY_FORMAT,
  REPLAY_VERSION,
  ReplayRecorder,
} from '../../../src/game-app/net/ReplayRecorder';

const NOT_REPLAY = 'リプレイファイルではありません';

const BAD_FRAME = 'フレームの形が不正です';

/**
 * JSON を gzip したファイル
 * @param json 中身
 * @returns ファイル
 */
function fileOf(json: unknown): Uint8Array {
  return gzipSync(strToU8(JSON.stringify(json)));
}

describe('リプレイファイル', () => {
  const HEAD = { format: 'tct-replay', version: REPLAY_VERSION, frames: [] };

  it('形式名と 256MiB の上限は決まった値', () => {
    expect(REPLAY_FORMAT).toBe('tct-replay');
    expect(DEFAULT_REPLAY_MAX_STATE_BYTES).toBe(268435456);
  });

  it.each([
    ['null', null, NOT_REPLAY],
    ['数', 5, NOT_REPLAY],
    ['別の形式', { ...HEAD, format: 'x' }, NOT_REPLAY],
    ['別の版', { ...HEAD, version: 99 }, '対応していない版のリプレイです'],
    ['フレームが無い', { ...HEAD, frames: 'x' }, 'フレームがありません'],
    ['フレームが配列でない', { ...HEAD, frames: [{ length: 3 }] }, BAD_FRAME],
    ['フレームの要素が足りない', { ...HEAD, frames: [[1, 'e']] }, BAD_FRAME],
    ['フレームの要素が多い', { ...HEAD, frames: [[1, 'e', '', 1]] }, BAD_FRAME],
    ['時刻が文字', { ...HEAD, frames: [['1', 'e', '']] }, BAD_FRAME],
    ['中身が数', { ...HEAD, frames: [[1, 'e', 1]] }, BAD_FRAME],
    ['種別が未知', { ...HEAD, frames: [[1, 'x', '']] }, 'フレームの種別が不正です'],
  ])('%s のファイルは理由を付けて断る', (_name, json, message) => {
    expect(() => decodeReplayFile(fileOf(json))).toThrow(new ReplayFileError(message));
    expect(new ReplayFileError(message).name).toBe('ReplayFileError');
  });

  it('gzip でないファイルも断り、省いた項目は空として読む', () => {
    expect(() => decodeReplayFile(new Uint8Array([1, 2, 3]))).toThrow(NOT_REPLAY);
    expect(decodeReplayFile(fileOf(HEAD))).toEqual({
      ...HEAD,
      recordedAt: '',
      mapId: '',
      durationMs: 0,
      truncated: false,
    });
  });

  it('大きな状態パケットも、全バイトの値を保って往復する', () => {
    const bytes = Uint8Array.from({ length: 0x8000 * 2 + 7 }, (_, i) => (i * 7) % 256);
    const recorder = new ReplayRecorder('shibuya');
    recorder.recordState(bytes.buffer);
    const [frame] = decodeReplayFile(encodeReplayFile(recorder.finish())).frames;
    expect(frame.kind).toBe('s');
    expect(new Uint8Array(frame.data as ArrayBuffer)).toEqual(bytes);
  });

  it('状態は上限ちょうどまで記録し、超えたら状態もイベントも記録しない。まとめた後の記録は混ざらない', () => {
    const recorder = new ReplayRecorder('shibuya', 10);
    recorder.recordState(new ArrayBuffer(6));
    recorder.recordState(new ArrayBuffer(4));
    const data = recorder.finish();
    expect([data.frames.length, data.truncated]).toEqual([2, false]);
    recorder.recordEvent('{}');
    expect(data.frames).toHaveLength(2);
    recorder.recordState(new ArrayBuffer(1));
    recorder.recordState(new ArrayBuffer(0));
    recorder.recordEvent('{}');
    const after = recorder.finish();
    expect([after.frames.length, after.truncated]).toEqual([3, true]);
  });
});
