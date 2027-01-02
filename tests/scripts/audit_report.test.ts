import { describe, expect, it } from 'vitest';
import { judgeLimit, judgeNone, summarizeAudit } from '../../scripts/lib/audit_report.mjs';

describe('監査の判定', () => {
  const WITH_WARN = { pass: 10, warn: 20 };
  it.each([
    [10, WITH_WARN, 'pass'],
    [10.1, WITH_WARN, 'warn'],
    [20, WITH_WARN, 'warn'],
    [20.1, WITH_WARN, 'fail'],
    [Number.NaN, WITH_WARN, 'fail'],
    [0, { pass: 0 }, 'pass'],
    [1, { pass: 0 }, 'fail'],
  ])('実測値 %s を上限 %j と比べると %s（注意の上限が無ければ、合格の上限を超えたら不合格）', (value, limit, level) => {
    expect(judgeLimit('項目', value, limit).level).toBe(level);
  });

  it('実測値は、整数ならそのまま、小数なら 2 桁で、単位と基準を付けて示す', () => {
    expect(judgeLimit('総量', 1.234, { pass: 2, warn: 3, unit: 'MB' }).detail).toBe('1.23MB（合格 ≤2MB・注意 ≤3MB）');
    expect(judgeLimit('件数', 4, { pass: 2 }).detail).toBe('4（合格 ≤2）');
  });

  it('見つかってはいけないものは、1 件でもあれば指定の判定で一覧を示す', () => {
    expect(judgeNone('項目', [])).toMatchObject({ level: 'pass', detail: 'なし' });
    expect(judgeNone('項目', ['a', 'b'])).toMatchObject({ level: 'fail', detail: '2 件: a、b' });
    expect(judgeNone('項目', ['a'], 'warn').level).toBe('warn');
  });

  it('不合格・注意・合格の順に示し、不合格があるときだけ終了コードを 1 にする', () => {
    const pass = judgeNone('良', []);
    const warn = judgeNone('注', ['x'], 'warn');
    const fail = judgeNone('否', ['y']);
    expect(summarizeAudit('監査', [pass, warn, fail])).toEqual({
      text: '監査（合格 1・注意 1・不合格 1）\n[FAIL] 否: 1 件: y\n[WARN] 注: 1 件: x\n[OK]   良: なし',
      exitCode: 1,
    });
    expect(summarizeAudit('監査', [pass, warn]).exitCode).toBe(0);
  });
});
