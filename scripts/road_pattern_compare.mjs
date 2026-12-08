// 道路パターン計測・撮影結果をラベル横並びで比較する HTML を生成する
// 使い方: node scripts/road_pattern_compare.mjs before [after ...] [--dir docs/artifacts/<調査名>]（既定 docs/artifacts/road_patterns）
// 出力: <dir>/compare.html（各ラベルの metrics.json・PNG・SVG を相対参照）
// metrics.json に metricDefs（[[キー, 表示名], ...]）・legend（[[色, 名前], ...]）・title・description・
// extraImages（[[見出し, 'svg/{id}_xxx.svg'], ...]）があればそれを使う（無ければ道路パターンの既定）。
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const dirFlag = args.indexOf('--dir');
const ROOT = path.resolve(process.cwd(), dirFlag >= 0 ? args.splice(dirFlag, 2)[1] : path.join('docs', 'artifacts', 'road_patterns'));
const labels = args;
if (labels.length === 0) labels.push('before');

const DEFAULT_METRICS = [
  ['carriagewayHolesM2', '車道欠け'],
  ['sidewalkOnCarriagewayM2', '歩道が車道上'],
  ['markingsInJunctionM2', '交差点内の区画線'],
  ['roadOvershootM2', '車道はみ出し'],
  ['sidewalkHolesM2', '歩道欠け'],
  ['roadOverdrawM2', '車道多重描画'],
  ['misplacedDecals', '誤配置デカール'],
];

const data = labels.map((label) => {
  const file = path.join(ROOT, label, 'metrics.json');
  if (!fs.existsSync(file)) throw new Error(`metrics.json がありません: ${file}`);
  return { label, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
});
const meta = data[data.length - 1];
const METRICS = meta.metricDefs ?? DEFAULT_METRICS;
const LEGEND = meta.legend ?? [
  ['#ef4444', '車道欠け'],
  ['#d946ef', '歩道が車道上'],
  ['#facc15', '交差点内の区画線'],
  ['#f97316', '車道はみ出し'],
  ['#22d3ee', '歩道欠け'],
  ['#84cc16', '理想中心線'],
  ['#fb923c', '交差点コア'],
];
const TITLE = meta.title ?? '曲線道路・交差点パターン比較';
const DESCRIPTION =
  meta.description ??
  '計測は 0.25m グリッド、単位 m²（誤配置デカールは個数）。理想形状は入力グラフから生成実装と独立に求めた中心線±規定幅。値は小さいほど良い（車道多重描画は Z ファイティング要因の参考値）。';
const EXTRA_IMAGES = meta.extraImages ?? [];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (src, alt) =>
  fs.existsSync(path.join(ROOT, src)) ? `<img loading="lazy" src="${src}" alt="${esc(alt)}">` : '<div class="missing">未取得</div>';

const totals = data.map((d) =>
  Object.fromEntries(METRICS.map(([k]) => [k, Math.round(d.cases.reduce((a, c) => a + (c.metrics[k] ?? 0), 0) * 10) / 10])),
);

const totalRows = METRICS.map(
  ([k, name]) => `<tr><th>${name}</th>${totals.map((t) => `<td>${t[k]}</td>`).join('')}</tr>`,
).join('');

const sections = data[0].cases
  .map((c) => {
    const metricRows = METRICS.map(([k, name]) => {
      const vals = data.map((d) => d.cases.find((x) => x.id === c.id)?.metrics[k] ?? '-');
      return `<tr><th>${name}</th>${vals.map((v) => `<td>${v}</td>`).join('')}</tr>`;
    }).join('');
    const warn = data.map((d) => [...new Set(d.cases.find((x) => x.id === c.id)?.metrics.warnings ?? [])].join(', ') || '-');
    const cols = (kind) =>
      data
        .map((d) => {
          const src =
            kind === 'classic'
              ? `${d.label}/preview_classic/${c.id}.png`
              : kind === 'overview'
                ? `${d.label}/preview_overview/${c.id}.png`
                : kind === 'diag'
                  ? `${d.label}/svg/${c.id}_diag.svg`
                  : `${d.label}/svg/${c.id}.svg`;
          return `<figure><figcaption>${esc(d.label)}</figcaption>${img(src, `${c.id} ${d.label} ${kind}`)}</figure>`;
        })
        .join('');
    return `<section id="${c.id}">
<h2>${esc(c.id)} — ${esc(c.title)}</h2>
<p class="focus">${esc(c.focus)}</p>
<table><tr><th></th>${data.map((d) => `<th>${esc(d.label)}</th>`).join('')}</tr>${metricRows}<tr><th>警告</th>${warn.map((w) => `<td>${esc(w)}</td>`).join('')}</tr></table>
<h3>実ゲームプレビュー（カメラ「標準」）</h3><div class="row">${cols('classic')}</div>
<h3>メッシュ上面図（診断オーバーレイ）</h3><div class="row">${cols('diag')}</div>${EXTRA_IMAGES.map(([title, pattern]) => `<h3>${esc(title)}</h3><div class="row">${data.map((d) => `<figure><figcaption>${esc(d.label)}</figcaption>${img(`${d.label}/${pattern.replace('{id}', c.id)}`, `${c.id} ${d.label} ${title}`)}</figure>`).join('')}</div>`).join('')}
<details><summary>全景（自由俯瞰・標準角度）／素のメッシュ上面図</summary><div class="row">${cols('overview')}</div><div class="row">${cols('svg')}</div></details>
</section>`;
  })
  .join('\n');

const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(TITLE)}</title>
<style>
:root{--bg:#f8fafc;--fg:#0f172a;--muted:#64748b;--line:#cbd5e1;--card:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#0f172a;--fg:#e2e8f0;--muted:#94a3b8;--line:#334155;--card:#1e293b}}
body{margin:0;padding:16px;background:var(--bg);color:var(--fg);font:14px/1.6 system-ui,sans-serif}
h1{font-size:20px}h2{font-size:17px;margin:32px 0 4px}h3{font-size:14px;margin:16px 0 6px;color:var(--muted)}
.focus{margin:0 0 8px;color:var(--muted)}
table{border-collapse:collapse;margin:8px 0}th,td{border:1px solid var(--line);padding:2px 8px;text-align:right}th{text-align:left;font-weight:600}
.row{display:grid;grid-template-columns:repeat(${labels.length},minmax(0,1fr));gap:12px}
figure{margin:0;background:var(--card);border:1px solid var(--line);border-radius:6px;padding:6px}
figcaption{font-weight:600;margin-bottom:4px}img{width:100%;height:auto;display:block}
.missing{padding:24px;text-align:center;color:var(--muted)}
nav a{margin-right:10px}
.legend span{display:inline-block;width:12px;height:12px;margin:0 4px 0 12px;vertical-align:-1px;border-radius:2px}
</style></head><body>
<h1>${esc(TITLE)}（${labels.map(esc).join(' / ')}）</h1>
<p>${esc(DESCRIPTION)}</p>
<p class="legend">診断色:${LEGEND.map(([color, name]) => `<span style="background:${color}"></span>${esc(name)}`).join('')}</p>
<h2>合計</h2><table><tr><th></th>${labels.map((l) => `<th>${esc(l)}</th>`).join('')}</tr>${totalRows}</table>
<nav>${data[0].cases.map((c) => `<a href="#${c.id}">${esc(c.id)}</a>`).join('')}</nav>
${sections}
</body></html>`;

fs.writeFileSync(path.join(ROOT, 'compare.html'), html);
console.log(`written: ${path.join(ROOT, 'compare.html')}`);
