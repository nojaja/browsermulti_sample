import fs from 'node:fs';
import path from 'node:path';
import { buildRoadNetworkGeometry, type ProceduralRoadMeshData } from '../../domain/road/roadNetwork';
import { CHUNK_METERS, type MapEdge, type MapNode, TERRAIN_CELL_METERS } from '../../domain/schema/mapSchema';
import { buildTerrainChunkMeshVertices } from '../../domain/terrain/terrain';
import { pickCase } from '../road_patterns/roadPatternFixture';
import { idealEdgesWithBends } from '../road_patterns/roadPatternIdeal';
import { type Bounds, idealCenterline, measureRoadPattern } from '../road_patterns/roadPatternMetrics';
import { buildSlopePatternProject, SLOPE_PATTERN_CASES, type SlopePatternCase } from './slopePatternFixture';
import {
  measureSlopePattern,
  sampleProfile,
  type SlopePatternMasks,
  type SlopePatternMetrics,
  type SlopeProfile,
} from './slopePatternMetrics';

/** 計測・SVG の範囲（チャンク中心から ±m）。チャンク端のセル（隣チャンクとの継ぎ目）は含めない */
const VIEW_HALF = 75;

/** 比較 HTML（scripts/road_pattern_compare.mjs）に渡す指標定義 */
const METRIC_DEFS: Array<[keyof SlopePatternMetrics | 'carriagewayHolesM2', string]> = [
  ['terrainOverRoadM2', '車道上に地形'],
  ['terrainOverSidewalkM2', '歩道上に地形'],
  ['maxTerrainOverRoadM', '地形突き出し最大(m)'],
  ['decalBuriedM2', 'デカール埋没'],
  ['buriedDecals', '埋没デカール数'],
  ['roadSeamM2', '路面の段差・食い違い'],
  ['roadStepM2', '路面の段差(隣接)'],
  ['roadFloatM2', '路面の浮き'],
  ['roadOffSpecM2', '路面高さ≠理想'],
  ['terrainOffSpecM2', '地形≠理想(双線形)'],
  ['terrainCracksM2', '地形の裂け目'],
  ['carriagewayHolesM2', '車道欠け(平面)'],
];
const LEGEND: Array<[string, string]> = [
  ['#ef4444', '車道上に地形'],
  ['#d946ef', '歩道上に地形'],
  ['#facc15', 'デカール埋没'],
  ['#22d3ee', '路面の段差・食い違い'],
  ['#3b82f6', '路面の浮き'],
  ['#ffffff', '地形の裂け目'],
  ['#84cc16', '理想中心線'],
];

/**
 *
 * @param v
 */
const f1 = (v: number) => Math.round(v * 100) / 100;

/**
 * 標高 → 地形の塗り色（低=暗い緑、高=明るい黄土）
 * @param z 標高
 * @returns CSS 色
 */
function terrainColor(z: number): string {
  const t = Math.max(0, Math.min(1, z / 18));
  return `rgb(${Math.round(36 + t * 150)},${Math.round(56 + t * 110)},${Math.round(44 + t * 30)})`;
}

/**
 * [x,h,y] 三角形配列を path へ（範囲外は除外）
 * @param verts 三角形頂点
 * @param b 範囲
 * @returns path データ
 */
function trianglesPath(verts: Float32Array, b: Bounds): string {
  const parts: string[] = [];
  for (let t = 0; t + 8 < verts.length; t += 9) {
    const xs = [verts[t], verts[t + 3], verts[t + 6]];
    const ys = [verts[t + 2], verts[t + 5], verts[t + 8]];
    if (Math.max(...xs) < b.x0 || Math.min(...xs) > b.x1 || Math.max(...ys) < b.y0 || Math.min(...ys) > b.y1) continue;
    parts.push(`M${f1(xs[0])} ${f1(ys[0])}L${f1(xs[1])} ${f1(ys[1])}L${f1(xs[2])} ${f1(ys[2])}Z`);
  }
  return parts.join('');
}

/**
 * 地形三角形を標高色で塗る
 * @param verts 地形メッシュ
 * @param b 範囲
 * @returns SVG 要素列
 */
function terrainSvg(verts: Float32Array, b: Bounds): string {
  const out: string[] = [];
  for (let t = 0; t + 8 < verts.length; t += 9) {
    const xs = [verts[t], verts[t + 3], verts[t + 6]];
    const ys = [verts[t + 2], verts[t + 5], verts[t + 8]];
    if (Math.max(...xs) < b.x0 || Math.min(...xs) > b.x1 || Math.max(...ys) < b.y0 || Math.min(...ys) > b.y1) continue;
    const z = (verts[t + 1] + verts[t + 4] + verts[t + 7]) / 3;
    out.push(
      `<path d="M${f1(xs[0])} ${f1(ys[0])}L${f1(xs[1])} ${f1(ys[1])}L${f1(xs[2])} ${f1(ys[2])}Z" fill="${terrainColor(z)}" stroke="${terrainColor(z)}" stroke-width="0.1"/>`,
    );
  }
  return out.join('');
}

/**
 * マスクを横方向ランの矩形列へ
 * @param mask マスク
 * @param m マスク情報
 * @returns path データ
 */
function maskPath(mask: Uint8Array, m: SlopePatternMasks): string {
  const parts: string[] = [];
  for (let j = 0; j < m.rows; j++) {
    let i = 0;
    while (i < m.cols) {
      if (!mask[j * m.cols + i]) {
        i++;
        continue;
      }
      const s = i;
      while (i < m.cols && mask[j * m.cols + i]) i++;
      parts.push(`M${f1(m.bounds.x0 + s * m.cell)} ${f1(m.bounds.y0 + j * m.cell)}h${f1((i - s) * m.cell)}v${m.cell}h${f1(-(i - s) * m.cell)}Z`);
    }
  }
  return parts.join('');
}

/**
 * 横断歩道・停止線を描く
 * @param mesh 道路メッシュ
 * @returns SVG 要素列
 */
function decalsSvg(mesh: ProceduralRoadMeshData): string {
  /**
   *
   * @param cx
   * @param cy
   * @param ang
   * @param along
   * @param across
   * @param off
   */
  const rect = (cx: number, cy: number, ang: number, along: number, across: number, off: number) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    const pts = [
      [-along / 2, off - across / 2],
      [along / 2, off - across / 2],
      [along / 2, off + across / 2],
      [-along / 2, off + across / 2],
    ].map(([u, v]) => `${f1(cx + u * c - v * s)},${f1(cy + u * s + v * c)}`);
    return `<polygon points="${pts.join(' ')}"/>`;
  };
  const out: string[] = [];
  for (const d of mesh.layer3DecalPlacements) {
    if (d.kind === 'stop_line') out.push(rect(d.x, d.y, d.angle, 0.45, d.width ?? 4, 0));
    else if (d.kind === 'crosswalk') {
      const count = Math.max(3, Math.floor((d.width ?? 6) / 1.05));
      for (let i = 0; i < count; i++) out.push(rect(d.x, d.y, d.angle, 2.4, 0.48, (i - (count - 1) / 2) * 1.05));
    }
  }
  return out.join('');
}

/**
 * 地形格子（25m）と格子点の標高ラベル
 * @param b 範囲
 * @param ground 理想地表
 * @returns SVG 要素列
 */
function gridSvg(b: Bounds, ground: (x: number, y: number) => number): string {
  const out: string[] = [];
  const g0x = Math.ceil(b.x0 / TERRAIN_CELL_METERS) * TERRAIN_CELL_METERS;
  const g0y = Math.ceil(b.y0 / TERRAIN_CELL_METERS) * TERRAIN_CELL_METERS;
  for (let x = g0x; x <= b.x1; x += TERRAIN_CELL_METERS) out.push(`<line x1="${x}" y1="${b.y0}" x2="${x}" y2="${b.y1}"/>`);
  for (let y = g0y; y <= b.y1; y += TERRAIN_CELL_METERS) out.push(`<line x1="${b.x0}" y1="${y}" x2="${b.x1}" y2="${y}"/>`);
  const labels: string[] = [];
  for (let x = g0x; x <= b.x1; x += TERRAIN_CELL_METERS) {
    for (let y = g0y; y <= b.y1; y += TERRAIN_CELL_METERS) {
      labels.push(`<text x="${x + 0.8}" y="${y - 0.8}">${f1(ground(x + 0.01, y + 0.01))}</text>`);
    }
  }
  return `<g stroke="#000" stroke-opacity="0.35" stroke-width="0.2" stroke-dasharray="1 1">${out.join('')}</g><g font-size="3" fill="#fff" stroke="#000" stroke-width="0.4" paint-order="stroke">${labels.join('')}</g>`;
}

interface CaseData {
  c: SlopePatternCase;
  mesh: ProceduralRoadMeshData;
  terrainVerts: Float32Array;
  nodes: MapNode[];
  edges: MapEdge[];
  bounds: Bounds;
}

/**
 * 上面図（diag=true で破綻マスク・格子・理想中心線を重ねる）
 * @param d ケースデータ
 * @param masks マスク
 * @param ground 理想地表
 * @returns SVG
 */
function caseSvg(d: CaseData, masks: SlopePatternMasks | null, ground: (x: number, y: number) => number): string {
  const b = d.bounds;
  const body: string[] = [
    terrainSvg(d.terrainVerts, b),
    `<path d="${trianglesPath(d.mesh.layer1RoadVertices, b)}" fill="#262b33"/>`,
    `<path d="${trianglesPath(d.mesh.layer1SidewalkVertices, b)}" fill="#64748b"/>`,
    `<path d="${trianglesPath(d.mesh.layer2LineVertices, b)}" fill="#f8fafc"/>`,
    `<g fill="#f1f5f9">${decalsSvg(d.mesh)}</g>`,
  ];
  if (masks) {
    const layers: Array<[Uint8Array, string]> = [
      [masks.terrainOverRoad, '#ef4444'],
      [masks.terrainOverSidewalk, '#d946ef'],
      [masks.roadFloat, '#3b82f6'],
      [masks.roadSeam, '#22d3ee'],
      [masks.decalBuried, '#facc15'],
      [masks.terrainCracks, '#ffffff'],
    ];
    for (const [m, color] of layers) body.push(`<path d="${maskPath(m, masks)}" fill="${color}" fill-opacity="0.8"/>`);
    const nodeMap = new Map(d.nodes.map((n) => [n.id, n]));
    for (const e of d.edges) {
      const a = nodeMap.get(e.from), z = nodeMap.get(e.to);
      if (!a || !z) continue;
      const pts = idealCenterline(e, a, z).map(([x, y]) => `${f1(x)},${f1(y)}`);
      body.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#84cc16" stroke-width="0.35" stroke-dasharray="2 1.5"/>`);
    }
    body.push(gridSvg(b, ground));
  }
  const w = b.x1 - b.x0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x0} ${b.y0} ${w} ${b.y1 - b.y0}" width="800" height="800">${body.join('')}</svg>`;
}

/**
 * 断面プロファイル図（縦方向を誇張）
 * @param profiles プロファイル
 * @returns SVG
 */
function profileSvg(profiles: SlopeProfile[]): string {
  const W = 900, PH = 170, PAD = 34;
  const H = profiles.length * PH + 30;
  const parts: string[] = [`<rect width="${W}" height="${H}" fill="#fff"/>`];
  const series: Array<[keyof SlopeProfile, string, string]> = [
    ['ideal', '#16a34a', '4 3'],
    ['terrain', '#a16207', ''],
    ['sidewalk', '#64748b', ''],
    ['road', '#111827', ''],
  ];
  profiles.forEach((p, pi) => {
    const y0 = 20 + pi * PH;
    const vals = [...p.terrain, ...p.ideal, ...p.road, ...p.sidewalk].filter((v) => Number.isFinite(v));
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const span = Math.max(1, hi - lo);
    const sMax = p.s[p.s.length - 1] || 1;
    /**
     *
     * @param s
     */
    const X = (s: number) => PAD + (s / sMax) * (W - PAD * 2);
    /**
     *
     * @param z
     */
    const Y = (z: number) => y0 + PH - 30 - ((z - lo) / span) * (PH - 50);
    parts.push(`<text x="${PAD}" y="${y0 + 8}" font-size="12" font-family="sans-serif">${p.name}（縦 ${f1(lo)}〜${f1(hi)}m を拡大）</text>`);
    parts.push(`<line x1="${PAD}" y1="${y0 + PH - 30}" x2="${W - PAD}" y2="${y0 + PH - 30}" stroke="#cbd5e1"/>`);
    for (const [key, color, dash] of series) {
      const arr = p[key] as number[];
      let d = '';
      let pen = false;
      arr.forEach((v, i) => {
        if (!Number.isFinite(v)) {
          pen = false;
          return;
        }
        d += `${pen ? 'L' : 'M'}${f1(X(p.s[i]))} ${f1(Y(v))}`;
        pen = true;
      });
      parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${key === 'road' ? 1.6 : 1.2}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`);
    }
    // 地形が路面より上に出ている区間を赤で塗る
    p.road.forEach((v, i) => {
      if (Number.isFinite(v) && Number.isFinite(p.terrain[i]) && p.terrain[i] >= v - 0.02) {
        parts.push(`<rect x="${f1(X(p.s[i]) - 0.8)}" y="${y0 + PH - 28}" width="1.6" height="6" fill="#ef4444"/>`);
      }
    });
  });
  parts.push(
    `<g font-size="11" font-family="sans-serif"><text x="${PAD}" y="${H - 6}">黒=車道上面 / 灰=歩道上面 / 茶=地形メッシュ上面 / 緑破線=理想地表（双線形）/ 赤印=地形が車道以上</text></g>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${parts.join('')}</svg>`;
}

export interface SlopePatternCaseResult extends SlopePatternCase {
  metrics: SlopePatternMetrics & { carriagewayHolesM2: number; warnings: string[] };
}

/**
 * 全ケースを生成・計測し、outDir に fixture.json / metrics.json / summary.md / SVG を書き出す
 * @param label 比較ラベル（before / after 等）
 * @param outDir 出力ディレクトリ
 * @returns ケースごとの結果
 */
export function writeSlopePatternReport(label: string, outDir: string): SlopePatternCaseResult[] {
  fs.mkdirSync(path.join(outDir, 'svg'), { recursive: true });
  const project = buildSlopePatternProject();
  fs.writeFileSync(path.join(outDir, 'fixture.json'), JSON.stringify(project, null, 2));

  const results: SlopePatternCaseResult[] = [];
  for (const c of SLOPE_PATTERN_CASES) {
    const { nodes, edges } = pickCase(project, c.id);
    // 道路はケース単体で、地形はプロジェクト全体（実ゲームと同じ）で生成する
    const mesh = buildRoadNetworkGeometry(nodes, edges, project.terrainCells, project.chunksX);
    const terrainVerts = buildTerrainChunkMeshVertices(project, c.cx, c.cy);
    const cx = c.cx * CHUNK_METERS + CHUNK_METERS / 2;
    const cy = c.cy * CHUNK_METERS + CHUNK_METERS / 2;
    const bounds = { x0: cx - VIEW_HALF, y0: cy - VIEW_HALF, x1: cx + VIEW_HALF, y1: cy + VIEW_HALF };
    const ideal = idealEdgesWithBends(nodes, edges).edges;
    const flat = measureRoadPattern(mesh, nodes, ideal, bounds).metrics;
    const { metrics, masks, rasters } = measureSlopePattern({
      road: mesh,
      terrainVertices: terrainVerts,
      cells: project.terrainCells,
      chunksX: project.chunksX,
      bounds,
    });
    const d: CaseData = { c, mesh, terrainVerts, nodes, edges: ideal, bounds };
    fs.writeFileSync(path.join(outDir, 'svg', `${c.id}.svg`), caseSvg(d, null, rasters.ideal));
    fs.writeFileSync(path.join(outDir, 'svg', `${c.id}_diag.svg`), caseSvg(d, masks, rasters.ideal));

    // 断面: 各エッジの中心線（縦断）＋チャンク中心を通る東西・南北の線
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const profiles: SlopeProfile[] = [
      sampleProfile('東西断面（中心を通る x 方向）', [[cx - VIEW_HALF + 1, cy], [cx + VIEW_HALF - 1, cy]], rasters),
      sampleProfile('南北断面（中心を通る y 方向）', [[cx, cy - VIEW_HALF + 1], [cx, cy + VIEW_HALF - 1]], rasters),
    ];
    for (const e of ideal) {
      const a = nodeMap.get(e.from), z = nodeMap.get(e.to);
      if (a && z) profiles.push(sampleProfile(`縦断 ${e.id.split('__')[1]}（${e.from.split('__')[1]}→${e.to.split('__')[1]}）`, idealCenterline(e, a, z), rasters));
    }
    fs.writeFileSync(path.join(outDir, 'svg', `${c.id}_profile.svg`), profileSvg(profiles));

    results.push({
      ...c,
      metrics: { ...metrics, carriagewayHolesM2: flat.carriagewayHolesM2, warnings: mesh.warnings.map((w) => w.code) },
    });
  }

  fs.writeFileSync(
    path.join(outDir, 'metrics.json'),
    JSON.stringify(
      {
        label,
        generatedAt: new Date().toISOString(),
        title: '標高上の曲線道路・交差点パターン比較',
        description:
          '計測は 0.25m グリッド、単位 m²（個数・m 表記を除く）。理想地表は地形セルから仕様どおり双線形補間で独立に計算。値は小さいほど良い。',
        metricDefs: METRIC_DEFS,
        legend: LEGEND,
        extraImages: [['断面プロファイル', 'svg/{id}_profile.svg']],
        cases: results,
      },
      null,
      2,
    ),
  );

  const header = METRIC_DEFS.map(([, n]) => n).join(' | ');
  const rows = results.map(
    (r) =>
      `| ${r.id} | ${r.title} | ${METRIC_DEFS.map(([k]) => (k === 'buriedDecals' ? `${r.metrics.buriedDecals}/${r.metrics.decalTotal}` : r.metrics[k])).join(' | ')} |`,
  );
  /**
   *
   * @param k
   */
  const sum = (k: string) =>
    Math.round(results.reduce((a, r) => a + ((r.metrics as unknown as Record<string, number>)[k] ?? 0), 0) * 10) / 10;
  const md = [
    `# 標高パターン計測: ${label}`,
    '',
    '単位は m²（0.25m グリッド、チャンク中心 ±75m）。理想地表は地形セルの四隅標高の双線形補間（仕様 §2.1）を独立に計算。',
    '',
    `| ケース | 内容 | ${header} |`,
    `|---|---|${METRIC_DEFS.map(() => '---:').join('|')}|`,
    ...rows,
    `| **合計** | | ${METRIC_DEFS.map(([k]) => (k === 'maxTerrainOverRoadM' ? Math.max(...results.map((r) => r.metrics.maxTerrainOverRoadM)) : sum(k))).join(' | ')} |`,
    '',
    `診断SVG（\`svg/*_diag.svg\`）の色: ${LEGEND.map(([c, n]) => `${n}=${c}`).join(' / ')}。格子線は 25m 地形セル、数値は格子点の標高。`,
    '断面SVG（`svg/*_profile.svg`）: 黒=車道上面 / 灰=歩道上面 / 茶=地形メッシュ上面 / 緑破線=理想地表 / 赤印=地形が車道以上',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(outDir, 'summary.md'), md);
  return results;
}

const label = process.argv[2] ?? 'before';
const outDir = path.resolve(process.argv[3] ?? path.join('docs', 'slope_patterns', label));
writeSlopePatternReport(label, outDir);
console.log(`slope pattern report written: ${outDir}`);
