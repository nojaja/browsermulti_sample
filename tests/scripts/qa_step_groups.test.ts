import { describe, expect, it } from 'vitest';
import { groupSteps, runStepGroups } from '../../scripts/lib/qa_step_groups.mjs';

/**
 * ステップを作る
 * @param name 名前
 * @param group 同時に実行する組
 * @returns ステップ
 */
const step = (name: string, group?: string) => ({ name, command: `run ${name}`, group });

describe('QA ステップのまとめ方', () => {
  it('同じ group が続くステップだけを 1 組にし、group の無いステップは単独にする', () => {
    const steps = [step('a'), step('b'), step('c', 'x'), step('d', 'x'), step('e', 'y'), step('f')];
    expect(groupSteps(steps).map((g) => g.map((s) => s.name))).toEqual([['a'], ['b'], ['c', 'd'], ['e'], ['f']]);
  });
});

describe('QA ステップの実行', () => {
  /**
   * 開始・終了の順を記録しながら、2 組（x: a,b / y: c）を実行する
   * @param failing 失敗させるステップ名
   * @returns 記録・報告された結果・全体の成否
   */
  async function runRecorded(failing: string[]) {
    const events: string[] = [];
    const reported: string[] = [];
    const groups = groupSteps([step('a', 'x'), step('b', 'x'), step('c', 'y')]);
    const ok = await runStepGroups(
      groups,
      async ({ name }) => {
        events.push(`start ${name}`);
        // a は b より後に終わる
        for (let i = 0; i < (name === 'a' ? 5 : 1); i++) await Promise.resolve();
        events.push(`end ${name}`);
        return { code: failing.includes(name) ? 1 : 0 };
      },
      ({ name }, { code }) => reported.push(`${name}=${code}`),
    );
    return { events, reported, ok };
  }

  it('組の中は同時に始め、次の組は前の組が全て終わってから始める。報告は定義順', async () => {
    const { events, reported, ok } = await runRecorded([]);
    expect(events).toEqual(['start a', 'start b', 'end b', 'end a', 'start c', 'end c']);
    expect(reported).toEqual(['a=0', 'b=0', 'c=0']);
    expect(ok).toBe(true);
  });

  it('失敗があれば、同じ組の結果を全て報告してから止め、次の組は始めない', async () => {
    const { events, reported, ok } = await runRecorded(['b']);
    expect(events).not.toContain('start c');
    expect(reported).toEqual(['a=0', 'b=1']);
    expect(ok).toBe(false);
  });
});
