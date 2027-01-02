// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GiantVisionFrame } from '../../../src/domain/vfx/giantVision';
import { installRecordingCanvas2d } from '../../helpers/rendering/recordingCanvas2d';

afterEach(() => vi.restoreAllMocks());

/**
 * 番組の絵を、使い回しの絵が無い状態から順に描いて、描画命令を記録する
 * @param frames 映す内容（省略した項目は番組 0・時刻 0・切り替え演出なし）
 * @param hours ゲーム内の時刻 [時]
 * @returns フレームごとの描画命令
 */
async function record(frames: ReadonlyArray<Partial<GiantVisionFrame>>, hours = 9.5): Promise<string[][]> {
  vi.resetModules();
  const canvas = installRecordingCanvas2d(HTMLCanvasElement.prototype);
  const { drawGiantVisionFrame } = await import('../../../src/map/buildings/GiantVisionPrograms');
  const ctx = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
  return frames.map((frame) => {
    const from = canvas.log.length;
    drawGiantVisionFrame(ctx, { program: 0, time: 0, transition: 1, ...frame } as GiantVisionFrame, hours);
    return canvas.log.slice(from);
  });
}

/**
 * 塗った文字だけを取り出す
 * @param log 描画命令
 * @returns 文字（位置は除く）
 */
function texts(log: readonly string[]): string[] {
  return log.flatMap((l) => /^fillText\((.*),[^,]+,[^,]+\)$/.exec(l)?.[1] ?? []);
}

describe('巨大ビジョンの番組の絵', () => {
  // 時刻は、まばたき・耳の動き・文字のずれが起きる瞬間と起きない瞬間を選ぶ
  it.each([
    { name: 'NEON 24', program: 0, times: [0.09, 1.3] },
    { name: '三毛ネコ', program: 1, times: [0.87, 1.2] },
    { name: 'ビート', program: 2, times: [0.4] },
    { name: '街の情報', program: 3, times: [1.7] },
    { name: 'ソーダ', program: 4, times: [2.3] },
    { name: 'アニメ', program: 5, times: [1.25] },
  ])('$name の描画命令は変わらない', async ({ program, times }) => {
    const frames = await record(times.map((time) => ({ program, time })));
    frames.forEach((log, i) => expect(`\n${log.join('\n')}\n`).toMatchSnapshot(`${times[i]} 秒`));
  });

  it('光る文字の絵は、文字・大きさ・色ごとに 1 度だけ描いて使い回す', async () => {
    const [first, second] = await record([{ time: 1.3 }, { time: 1.3 }]);
    // 光らせるため 2 度重ねて描く。流れる帯の文字は光らないので毎回 2 つ描く
    expect(texts(first).filter((t) => t === 'NEON 24')).toHaveLength(2);
    expect(texts(first).filter((t) => t === 'ネオン横丁')).toHaveLength(2);
    expect(texts(second)).toHaveLength(2);
    expect(second.filter((l) => l.startsWith('drawImage'))).toHaveLength(2);
  });

  it.each([
    [0, '00:00'],
    [9.5, '09:30'],
    [23.99, '23:59'],
    [24.25, '00:15'],
  ])('街の情報の時計は %s 時を %s と表す', async (hours, clock) => {
    const [log] = await record([{ program: 3 }], hours);
    expect(texts(log)).toContain(clock);
  });

  it('アニメ告知の文字は 3 つを順に替えて一巡する', async () => {
    const frames = await record([0, 1.2, 2.3, 3.4].map((time) => ({ program: 5, time })));
    expect(frames.map((log) => texts(log)[0])).toEqual([
      '新時代、覚醒。',
      'CYBER BLADE',
      '近日公開決定',
      '新時代、覚醒。',
    ]);
  });

  it('流れる文字の帯は、文字列の長さ分だけ流れると元の位置へ戻る', async () => {
    const text = '★ 24時間営業 SHIBUYA NIGHT SPOT ★ グルメ・エンタメ・ライブ ★ OPEN NOW ';
    const span = [...text].reduce((sum, c) => sum + (c.charCodeAt(0) < 0x100 ? 0.62 : 1) * 18, 0);
    const frames = await record([0, 1, span / 95 + 1].map((time) => ({ time })));
    const xs = frames.map((log) =>
      log.filter((l) => l.startsWith(`fillText(${text}`)).map((l) => Number(l.split(',').at(-2))),
    );
    expect(xs[0][0]).toBeCloseTo(28, 4);
    expect(xs[0][1] - xs[0][0]).toBeCloseTo(span, 4);
    expect(xs[1][0]).toBeCloseTo(28 - 95, 4);
    expect(xs[2][0]).toBeCloseTo(28 - 95, 4);
  });

  it('切り替え演出は、終わるまでの間だけ番組の上に重ねる', async () => {
    const [plain, half] = await record([
      { program: 1, time: 1.2 },
      { program: 1, time: 1.2, transition: 0.5 },
    ]);
    expect(half.slice(0, plain.length)).toEqual(plain);
    expect(half.slice(plain.length)).toMatchSnapshot('切り替えの途中');
  });

  it('絵を描けない環境でも止まらない', async () => {
    vi.resetModules();
    const { drawGiantVisionFrame } = await import('../../../src/map/buildings/GiantVisionPrograms');
    const canvas = installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const ctx = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    drawGiantVisionFrame(ctx, { program: 4, time: 0, transition: 1 }, 0);
    expect(canvas.log.filter((l) => l.startsWith('drawImage')).length).toBeGreaterThan(34);
  });
});
