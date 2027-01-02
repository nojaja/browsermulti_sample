import { describe, expect, it } from 'vitest';
import { DRIVE_RELAUNCH_ENV, planUpperDriveRelaunch, upperDriveLetter } from '../../scripts/lib/drive_letter.mjs';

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

const LOWER_VITEST = 'd:\\devs\\project\\node_modules\\vitest\\vitest.mjs';
const UPPER_VITEST = 'D:\\devs\\project\\node_modules\\vitest\\vitest.mjs';
const NODE = 'C:\\node\\node.exe';

describe('planUpperDriveRelaunch（小文字ドライブから直接起動された Vitest の再起動計画）', () => {
  it('小文字ドライブの vitest.mjs なら大文字ドライブの同じ引数で再起動する計画を返す', () => {
    const plan = planUpperDriveRelaunch({
      platform: 'win32',
      execArgv: ['--no-warnings'],
      argv: [NODE, LOWER_VITEST, 'run', 'tests/a.test.ts'],
      cwd: 'd:\\devs\\project',
      env: {},
    });
    expect(plan).toEqual({ args: ['--no-warnings', UPPER_VITEST, 'run', 'tests/a.test.ts'], cwd: WIN_UPPER });
  });

  it.each([
    { name: '大文字ドライブで起動済み', platform: 'win32', script: UPPER_VITEST, env: {} },
    { name: 'Windows 以外', platform: 'linux', script: '/home/u/node_modules/vitest/vitest.mjs', env: {} },
    {
      name: '再起動済み（無限再起動の防止）',
      platform: 'win32',
      script: LOWER_VITEST,
      env: { [DRIVE_RELAUNCH_ENV]: '1' },
    },
    { name: 'Vitest CLI 以外からの読み込み', platform: 'win32', script: 'd:\\devs\\project\\tool.mjs', env: {} },
  ])('$name なら再起動しない', ({ platform, script, env }) => {
    const plan = planUpperDriveRelaunch({ platform, execArgv: [], argv: [NODE, script, 'run'], cwd: 'd:\\devs', env });
    expect(plan).toBeNull();
  });
});
