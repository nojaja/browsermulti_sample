/**
 * QA ステップ
 * @typedef {{ name: string; command: string; group?: string }} QaStep
 */

/**
 * 同じ group が続くステップを、同時に実行する 1 組にまとめる。group の無いステップは単独の組にする。
 * @template {QaStep} T
 * @param {T[]} steps 定義順のステップ
 * @returns {T[][]} 実行順の組
 */
export function groupSteps(steps) {
  /** @type {T[][]} */
  const groups = [];
  for (const step of steps) {
    const last = groups.at(-1);
    if (last && step.group && last[0].group === step.group) last.push(step);
    else groups.push([step]);
  }
  return groups;
}

/**
 * 組を順に、組の中は同時に実行する。失敗した組があれば、その組の結果を全て報告してから止める。
 * @template {QaStep} T
 * @template {{ code: number }} R
 * @param {T[][]} groups 実行順の組
 * @param {(step: T) => Promise<R>} run 1 ステップの実行
 * @param {(step: T, result: R) => void} report 結果の報告（定義順に呼ぶ）
 * @returns {Promise<boolean>} 全て成功したら true
 */
export async function runStepGroups(groups, run, report) {
  for (const group of groups) {
    const results = await Promise.all(group.map(run));
    for (const [i, result] of results.entries()) report(group[i], result);
    if (results.some((result) => result.code !== 0)) return false;
  }
  return true;
}
