// 監査（成果物スキャン・起動確認・リソース監査）の判定と表示。基準値は docs/specs/performance_audit.md を正とする。

/** 1MB のバイト数 */
export const BYTES_PER_MB = 1024 * 1024;

/** 判定の重い順 */
const LEVEL_ORDER = ['fail', 'warn', 'pass'];

/** 判定の表示 */
const LEVEL_LABELS = { pass: '[OK]  ', warn: '[WARN]', fail: '[FAIL]' };

/**
 * 実測値を、合格・注意の上限と比べる（上限と同じ値は良い方に入れる）
 * @param {string} name 項目名
 * @param {number} value 実測値
 * @param {{ pass: number; warn?: number; unit?: string }} limit 上限（warn を省くと、合格の上限を超えたら不合格）
 * @returns {{ level: string; name: string; detail: string }} 判定
 */
export function judgeLimit(name, value, limit) {
  const { pass, warn = pass, unit = '' } = limit;
  const shown = Number.isInteger(value) ? String(value) : value.toFixed(2);
  const limits = warn === pass ? `合格 ≤${pass}${unit}` : `合格 ≤${pass}${unit}・注意 ≤${warn}${unit}`;
  const detail = `${shown}${unit}（${limits}）`;
  // 測れなかった値（NaN）を合格にしないよう、上限以下であることを確かめる
  if (value <= pass) return { level: 'pass', name, detail };
  return { level: value <= warn ? 'warn' : 'fail', name, detail };
}

/**
 * 見つかってはいけないものの一覧を判定する
 * @param {string} name 項目名
 * @param {string[]} found 見つかったもの
 * @param {string} level 1 件でもあった場合の判定
 * @returns {{ level: string; name: string; detail: string }} 判定
 */
export function judgeNone(name, found, level = 'fail') {
  if (found.length === 0) return { level: 'pass', name, detail: 'なし' };
  return { level, name, detail: `${found.length} 件: ${found.join('、')}` };
}

/**
 * 判定の一覧を、重い順の表示と終了コードにまとめる
 * @param {string} title 監査名
 * @param {Array<{ level: string; name: string; detail: string }>} results 判定の一覧
 * @returns {{ text: string; exitCode: number }} 表示と終了コード（不合格が 1 件でもあれば 1）
 */
export function summarizeAudit(title, results) {
  const count = (level) => results.filter((result) => result.level === level).length;
  const lines = LEVEL_ORDER.flatMap((level) =>
    results.filter((r) => r.level === level).map((r) => `${LEVEL_LABELS[level]} ${r.name}: ${r.detail}`),
  );
  const totals = `合格 ${count('pass')}・注意 ${count('warn')}・不合格 ${count('fail')}`;
  return { text: [`${title}（${totals}）`, ...lines].join('\n'), exitCode: count('fail') > 0 ? 1 : 0 };
}
