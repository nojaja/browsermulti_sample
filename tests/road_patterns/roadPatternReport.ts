import fs from 'node:fs';
import path from 'node:path';
import { buildRoadNetworkGeometry, type ProceduralRoadMeshData } from '../../domain/road/roadNetwork';
import { CHUNK_METERS, type MapEdge, type MapNode } from '../../domain/schema/mapSchema';
import { buildRoadPatternProject, pickCase, ROAD_PATTERN_CASES, type RoadPatternCase } from './roadPatternFixture';
import { idealEdgesWithBends } from './roadPatternIdeal';
import { type Bounds, idealCenterline, measureRoadPattern, type RoadPatternMasks, type RoadPatternMetrics } from './roadPatternMetrics';

/** SVG に描くケース周辺の範囲（チャンク中心から ±m） */
const VIEW_HALF = 80;

/**
 *
 * @param v
 */
const f1 = (v: number) => Math.round(v * 100) / 100;

/**
 * [x,h,y] 三角形配列を 1 本の path データへ
 * @param verts
 * @param b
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
 * マスクを横方向ランの矩形列へ
 * @param mask
 * @param m
 */
function maskPath(mask: Uint8Array, m: RoadPatternMasks): string {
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
      const x = m.bounds.x0 + s * m.cell;
      const y = m.bounds.y0 + j * m.cell;
      parts.push(`M${f1(x)} ${f1(y)}h${f1((i - s) * m.cell)}v${m.cell}h${f1(-(i - s) * m.cell)}Z`);
    }
  }
  return parts.join('');
}

/**
 * V3SceneBuilder と同じ規則で横断歩道・停止線の矩形を描く
 * @param mesh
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
 *
 * @param c
 * @param mesh
 * @param nodes
 * @param edges
 * @param masks
 */
function caseSvg(
  c: RoadPatternCase,
  mesh: ProceduralRoadMeshData,
  nodes: MapNode[],
  edges: MapEdge[],
  masks: RoadPatternMasks | null,
): string {
  const cx = c.cx * CHUNK_METERS + CHUNK_METERS / 2;
  const cy = c.cy * CHUNK_METERS + CHUNK_METERS / 2;
  const b = { x0: cx - VIEW_HALF, y0: cy - VIEW_HALF, x1: cx + VIEW_HALF, y1: cy + VIEW_HALF };
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const body: string[] = [
    `<rect x="${b.x0}" y="${b.y0}" width="${VIEW_HALF * 2}" height="${VIEW_HALF * 2}" fill="#24382c"/>`,
    `<path d="${trianglesPath(mesh.layer1RoadVertices, b)}" fill="#262b33"/>`,
    `<path d="${trianglesPath(mesh.layer1SidewalkVertices, b)}" fill="#64748b"/>`,
    `<path d="${trianglesPath(mesh.layer2LineVertices, b)}" fill="#f8fafc"/>`,
    `<g fill="#f1f5f9">${decalsSvg(mesh)}</g>`,
  ];
  if (masks) {
    const layers: Array<[Uint8Array, string]> = [
      [masks.holes, '#ef4444'],
      [masks.sidewalkOnRoad, '#d946ef'],
      [masks.markingsInJunction, '#facc15'],
      [masks.overshoot, '#f97316'],
      [masks.sidewalkHoles, '#22d3ee'],
    ];
    for (const [m, color] of layers) body.push(`<path d="${maskPath(m, masks)}" fill="${color}" fill-opacity="0.75"/>`);
    for (const e of edges) {
      const a = nodeMap.get(e.from);
      const z = nodeMap.get(e.to);
      if (!a || !z) continue;
      const pts = idealCenterline(e, a, z).map(([x, y]) => `${f1(x)},${f1(y)}`);
      body.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#84cc16" stroke-width="0.35" stroke-dasharray="2 1.5"/>`);
    }
    for (const core of mesh.intersectionCores) {
      if (!nodeMap.has(core.nodeId)) continue;
      body.push(
        `<polygon points="${core.polygon.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ')}" fill="none" stroke="#fb923c" stroke-width="0.4"/>`,
      );
    }
    for (const n of nodes) body.push(`<circle cx="${n.x}" cy="${n.y}" r="0.9" fill="#ef4444"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x0} ${b.y0} ${VIEW_HALF * 2} ${VIEW_HALF * 2}" width="800" height="800">${body.join('')}</svg>`;
}

export interface RoadPatternCaseResult extends RoadPatternCase {
  metrics: RoadPatternMetrics;
  intersectionCores: ProceduralRoadMeshData['intersectionCores'];
  decals: ProceduralRoadMeshData['layer3DecalPlacements'];
}

/**
 * 全ケースを生成・計測し、outDir に fixture.json / metrics.json / summary.md / SVG を書き出す
 * @param label 比較ラベル（before / after 等）
 * @param outDir 出力ディレクトリ
 * @returns ケースごとの結果
 */
export function writeRoadPatternReport(label: string, outDir: string): RoadPatternCaseResult[] {
  fs.mkdirSync(path.join(outDir, 'svg'), { recursive: true });
  const project = buildRoadPatternProject();
  fs.writeFileSync(path.join(outDir, 'fixture.json'), JSON.stringify(project, null, 2));

  const results: RoadPatternCaseResult[] = [];
  for (const c of ROAD_PATTERN_CASES) {
    const { nodes, edges } = pickCase(project, c.id);
    // ケース単体で生成する（他ケースの影響を受けないよう）。地形はフラットなので渡さない
    const mesh = buildRoadNetworkGeometry(nodes, edges);
    const bounds = {
      x0: c.cx * CHUNK_METERS,
      y0: c.cy * CHUNK_METERS,
      x1: (c.cx + 1) * CHUNK_METERS,
      y1: (c.cy + 1) * CHUNK_METERS,
    };
    // 浅角度の L 字曲げは意図した形状（曲げ後の中心線）を理想とする
    const ideal = idealEdgesWithBends(nodes, edges).edges;
    const { metrics, masks } = measureRoadPattern(mesh, nodes, ideal, bounds);
    fs.writeFileSync(path.join(outDir, 'svg', `${c.id}.svg`), caseSvg(c, mesh, nodes, ideal, null));
    fs.writeFileSync(path.join(outDir, 'svg', `${c.id}_diag.svg`), caseSvg(c, mesh, nodes, ideal, masks));
    results.push({ ...c, metrics, intersectionCores: mesh.intersectionCores, decals: mesh.layer3DecalPlacements });
  }

  fs.writeFileSync(
    path.join(outDir, 'metrics.json'),
    JSON.stringify({ label, generatedAt: new Date().toISOString(), cases: results }, null, 2),
  );

  const rows = results.map((r) => {
    const m = r.metrics;
    return `| ${r.id} | ${r.title} | ${m.carriagewayHolesM2} | ${m.sidewalkOnCarriagewayM2} | ${m.markingsInJunctionM2} | ${m.roadOvershootM2} | ${m.sidewalkHolesM2} | ${m.roadOverdrawM2} | ${m.misplacedDecals}/${m.decals.crosswalk + m.decals.stopLine} | ${[...new Set(m.warnings)].join(', ')} |`;
  });
  /**
   *
   * @param k
   */
  const sum = (k: keyof RoadPatternMetrics) =>
    Math.round(results.reduce((a, r) => a + (r.metrics[k] as number), 0) * 10) / 10;
  const md = [
    `# 道路パターン計測: ${label}`,
    '',
    '単位は m²（0.25m グリッド）。理想形状は入力グラフから独立に求めた中心線±規定幅（浅角度で L 字に曲げた枝は、曲げ後の中心線を理想とする）。',
    '',
    '| ケース | 内容 | 車道欠け | 歩道が車道上 | 交差点内の区画線 | 車道はみ出し | 歩道欠け | 車道多重描画 | 誤配置デカール | 警告 |',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|---|',
    ...rows,
    `| **合計** | | ${sum('carriagewayHolesM2')} | ${sum('sidewalkOnCarriagewayM2')} | ${sum('markingsInJunctionM2')} | ${sum('roadOvershootM2')} | ${sum('sidewalkHolesM2')} | ${sum('roadOverdrawM2')} | ${results.reduce((a, r) => a + r.metrics.misplacedDecals, 0)} | |`,
    '',
    '診断SVG（`svg/*_diag.svg`）の色: 赤=車道欠け / 紫=歩道が車道上 / 黄=交差点内の区画線 / 橙=車道はみ出し / 水色=歩道欠け / 緑破線=理想中心線 / 橙線=交差点コア',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(outDir, 'summary.md'), md);
  return results;
}

const label = process.argv[2] ?? 'before';
const outDir = path.resolve(process.argv[3] ?? path.join('docs', 'road_patterns', label));
writeRoadPatternReport(label, outDir);
console.log(`road pattern report written: ${outDir}`);
