import { describe, expect, it } from 'vitest';
import { upperDriveLetter } from '../scripts/lib/drive_letter.mjs';

const WIN_UPPER = 'D:\\devs\\project';

describe('upperDriveLetter（CLI 起動時の cwd 正規化）', () => {
  it.each([
    { input: 'd:\\devs\\project', expected: WIN_UPPER },
    { input: 'd:/devs/project', expected: 'D:/devs/project' },
    { input: WIN_UPPER, expected: WIN_UPPER },
    { input: '/home/user/project', expected: '/home/user/project' },
    { input: 'devs/d:/x', expected: 'devs/d:/x' },
  ])('$input → $expected', ({ input, expected }) => {
    expect(upperDriveLetter(input)).toBe(expected);
  });
});
