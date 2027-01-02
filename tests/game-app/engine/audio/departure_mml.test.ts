import { describe, expect, it } from 'vitest';
import { JRE_IKST_010_01_MML, parseDepartureMml } from '../../../../src/game-app/engine/audio/DepartureMml';

/**
 * 1 トラックの MML をパースし、イベントを [開始ステップ, 長さ, MIDI] の組で返す
 * @param line MML 1 行
 * @returns イベントの組と総ステップ数・BPM
 */
function parseTrack(line: string) {
  const parsed = parseDepartureMml(line);
  return {
    notes: parsed.events.map((e) => [e.startStep, e.durationSteps, e.midi]),
    totalSteps: parsed.totalSteps,
    bpm: parsed.bpm,
  };
}

describe('parseDepartureMml 音符', () => {
  it('大文字の音名と制御文字も受け付ける', () => {
    expect(parseTrack('O5L8C').notes).toEqual([[0, 2, 60]]);
  });

  it('臨時記号 + と # は半音上げ、- は半音下げ、重ねると加算する', () => {
    expect(parseTrack('c+d#e-f++g--').notes.map((n) => n[2])).toEqual([49, 51, 51, 55, 53]);
  });
});

describe('parseDepartureMml 音列', () => {
  it.each([
    {
      name: '音符: 音名をオクターブ×12＋半音で MIDI 番号にし、既定はオクターブ 4・4 分音符（4 ステップ）',
      mml: 'cdefgab',
      notes: [
        [0, 4, 48],
        [4, 4, 50],
        [8, 4, 52],
        [12, 4, 53],
        [16, 4, 55],
        [20, 4, 57],
        [24, 4, 59],
      ],
    },
    {
      name: '音符: 音長の数字は 16 / 音長 ステップ、付点は 1 個ごとに 1.5 倍',
      mml: 'c16c8c2c1c4.c4..c32',
      notes: [
        [0, 1, 48],
        [1, 2, 48],
        [3, 8, 48],
        [11, 16, 48],
        [27, 6, 48],
        [33, 9, 48],
        [42, 0.5, 48],
      ],
    },
    {
      name: '制御トークン: 休符は既定音長・数字・付点に従って進み、音を出さない',
      mml: 'rcr8cr4.cl2rc',
      notes: [
        [4, 4, 48],
        [10, 4, 48],
        [20, 4, 48],
        [32, 8, 48],
      ],
    },
    {
      name: '制御トークン: 解釈できない文字は読み飛ばす',
      mml: 'c x|c',
      notes: [
        [0, 4, 48],
        [4, 4, 48],
      ],
    },
    {
      name: 'タイ: & の後の同じ音高は直前の音を延長する',
      mml: 'c4&c8d',
      notes: [
        [0, 6, 48],
        [6, 4, 50],
      ],
    },
    {
      name: 'タイ: & の後でも音高が違えば新しい音になる',
      mml: 'c&d',
      notes: [
        [0, 4, 48],
        [4, 4, 50],
      ],
    },
    {
      name: 'タイ: タイは次の音符で解除され、& の無い同じ音高は延長しない',
      mml: 'c&cc',
      notes: [
        [0, 8, 48],
        [8, 4, 48],
      ],
    },
  ])('$name', ({ mml, notes }) => {
    expect(parseTrack(mml).notes).toEqual(notes);
  });
});

describe('parseDepartureMml 制御トークン', () => {
  it('o でオクターブ指定、> と < で上下する', () => {
    expect(parseTrack('o2c>c>c<<<c').notes.map((n) => n[2])).toEqual([24, 36, 48, 12]);
  });

  it('l で既定音長を変え、l0 や数字の無い l は無視する', () => {
    expect(parseTrack('l8cl0cl c').notes.map((n) => n[1])).toEqual([2, 2, 2]);
  });

  it('数字の無い o は無視する', () => {
    expect(parseTrack('o5o c').notes.map((n) => n[2])).toEqual([60]);
  });

  it('t は 40〜240 の範囲だけテンポとして採用し、無ければ 112', () => {
    expect(parseTrack('c').bpm).toBe(112);
    expect(parseTrack('t40c').bpm).toBe(40);
    expect(parseTrack('t240c').bpm).toBe(240);
    expect(parseTrack('t39c').bpm).toBe(112);
    expect(parseTrack('t241c').bpm).toBe(112);
    expect(parseTrack('t c').bpm).toBe(112);
    expect(parseTrack('t90t300c').bpm).toBe(90);
  });
});

describe('parseDepartureMml タイ', () => {
  it('休符をはさむとタイも延長対象も解除される', () => {
    expect(parseTrack('c&rc').notes).toEqual([
      [0, 4, 48],
      [8, 4, 48],
    ]);
    expect(parseTrack('cr&c').notes).toEqual([
      [0, 4, 48],
      [8, 4, 48],
    ]);
  });

  it('オクターブ記号をはさんでもタイは保たれる', () => {
    expect(parseTrack('c&>c<c').notes).toEqual([
      [0, 4, 48],
      [4, 4, 60],
      [8, 4, 48],
    ]);
    expect(parseTrack('c&><c').notes).toEqual([[0, 8, 48]]);
  });
});

describe('parseDepartureMml 複数トラック', () => {
  it('空行を除いた先頭 6 行をトラック 0〜5 とし、CRLF も行区切りにする', () => {
    const parsed = parseDepartureMml('c\r\n\n  d  \ne\nf\ng\na\nb');
    expect(parsed.events.map((e) => [e.trackIndex, e.midi])).toEqual([
      [0, 48],
      [1, 50],
      [2, 52],
      [3, 53],
      [4, 55],
      [5, 57],
    ]);
  });

  it('各トラックのステップは 0 から数え、テンポは後のトラックの t 指定が優先される', () => {
    const parsed = parseDepartureMml('t100cc\nt150d');
    expect(parsed.events.map((e) => [e.trackIndex, e.startStep])).toEqual([
      [0, 0],
      [0, 4],
      [1, 0],
    ]);
    expect(parsed.bpm).toBe(150);
    expect(parseDepartureMml('t100c\nd').bpm).toBe(100);
  });

  it('総ステップ数は 52 を下限とし、最長トラックの終端を切り上げる', () => {
    expect(parseDepartureMml('c').totalSteps).toBe(52);
    expect(parseDepartureMml('l1cccc').totalSteps).toBe(64);
    expect(parseDepartureMml('l1ccc\nl1ccccc32').totalSteps).toBe(65);
    expect(parseDepartureMml('l1cccr4').totalSteps).toBe(52);
    expect(parseDepartureMml('l1cccr4c16').totalSteps).toBe(53);
  });
});

describe('JRE-IKST-010-01 既定 MML', () => {
  it('6 トラック 173 音・テンポ 112・52 ステップで、先頭はタイを含む主旋律になる', () => {
    const parsed = parseDepartureMml(JRE_IKST_010_01_MML);
    expect([parsed.bpm, parsed.totalSteps, parsed.events.length]).toEqual([112, 52, 173]);
    const counts = [0, 1, 2, 3, 4, 5].map((t) => parsed.events.filter((e) => e.trackIndex === t).length);
    expect(counts).toEqual([31, 31, 31, 30, 25, 25]);
    expect(parsed.events.slice(0, 4).map((e) => [e.startStep, e.durationSteps, e.midi])).toEqual([
      [0, 2, 74],
      [2, 1, 67],
      [3, 5, 70],
      [9, 1, 74],
    ]);
  });
});
