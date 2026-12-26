/**
 * 高架道路の縦断をならすための、基準の地面の高さ（road_geometry_and_junction §9.6）
 */
import { packCellKey, pushToCell } from '../../math/cellGrid';
import type { MapEdge } from '../../schema/mapSchema';
import { type Vec2, densifyPolyline } from '../centerline';
import { ROAD_WIDTH_METERS } from '../profiles';
import type { RoadLayout } from '../roadLayout';
import { groundZ, isSmoothDeck } from './EdgeElevation';
import type { DeckProfile, GroundNodeLevel, RampLanding, TerrainRef } from './NetworkTypes';

/** 線の上で地面の高さを調べる間隔 [m] */
const SAMPLE_STEP = 6;
/** 高さをならす範囲（線に沿った片側の長さ） [m] */
const SMOOTH_RADIUS = 60;
/** 指定した高さより、桁下が低くなってよい量 [m]（高さ 10m のとき 8m 以上を保つための余裕を含む） */
const MAX_SAG = 1.5;
/** 線の外の点で、周りの高さを混ぜる半径 [m] */
const BLEND_RADIUS = 15;
/** 近くの点を探すための格子の大きさ [m] */
const SAMPLE_CELL = 40;

/** 線の上の点 */
interface DeckSample {
  p: Vec2;
  /** 横断面の中で最も高い地面 */
  ground: number;
  /** 線でつながる隣の点と、そこまでの長さ */
  links: Array<{ to: DeckSample; length: number }>;
}

/**
 * 横断面（左端・中央・右端）の中で最も高い地面
 * @param terrain 地形
 * @param pts 線の点
 * @param i 点の番号
 * @param half 車道の半幅 [m]
 * @returns 標高
 */
function crossSectionGround(terrain: TerrainRef, pts: Vec2[], i: number, half: number): number {
  const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [nx, ny] = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
  return Math.max(...[-half, 0, half].map((d) => groundZ(terrain, pts[i][0] + nx * d, pts[i][1] + ny * d, 0)));
}

/**
 * 線の両端の点の番号を、端のノードに対応付ける
 * @param edge 線
 * @param i 点の番号
 * @param last 最後の点の番号
 * @returns ノード ID（途中の点なら undefined）
 */
function endNodeId(edge: MapEdge, i: number, last: number): string | undefined {
  if (i === 0) return edge.from;
  return i === last ? edge.to : undefined;
}

/**
 * 隣り合う点を結ぶ
 * @param a 点
 * @param b 隣の点
 * @param length 間の長さ
 */
function link(a: DeckSample, b: DeckSample, length: number): void {
  a.links.push({ to: b, length });
  b.links.push({ to: a, length });
}

/**
 * 線 1 本の上に点を並べる
 * @param edge 線
 * @param centerline 中心線
 * @param terrain 地形
 * @param nodes ノードにある点（線どうしで共有する。無ければ加える）
 * @returns 並べた点
 */
function sampleDeck(
  edge: MapEdge,
  centerline: Vec2[],
  terrain: TerrainRef,
  nodes: Map<string, DeckSample>,
): DeckSample[] {
  const pts = densifyPolyline(centerline, SAMPLE_STEP);
  const half = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5;
  const line = pts.map((p, i): DeckSample => {
    const nodeId = endNodeId(edge, i, pts.length - 1);
    const ground = crossSectionGround(terrain, pts, i, half);
    const sample = nodes.get(nodeId ?? '') ?? { p, ground, links: [] };
    sample.ground = Math.max(sample.ground, ground);
    if (nodeId !== undefined) nodes.set(nodeId, sample);
    return sample;
  });
  for (let i = 1; i < line.length; i++) {
    link(line[i - 1], line[i], Math.hypot(pts[i][0] - line[i - 1].p[0], pts[i][1] - line[i - 1].p[1]));
  }
  return line;
}

/**
 * 対象の線の上に点を並べ、線のつながりどおりに結ぶ（交差点の点は共有する）
 * @param edges 対象の線
 * @param layout 道路レイアウト
 * @param terrain 地形
 * @returns 点
 */
function sampleDecks(edges: MapEdge[], layout: RoadLayout, terrain: TerrainRef): DeckSample[] {
  const nodes = new Map<string, DeckSample>();
  const samples = edges.flatMap((edge) => {
    const line = layout.edges.get(edge.id);
    return line ? sampleDeck(edge, line.centerline, terrain, nodes) : [];
  });
  return [...new Set(samples)];
}

/**
 * 線に沿って、ならす範囲にある点と、そこまでの長さ
 * @param start 起点
 * @returns 点と長さ
 */
function samplesWithin(start: DeckSample): Map<DeckSample, number> {
  const reach = new Map([[start, 0]]);
  // 追加した点も続けてたどる
  for (const [sample] of reach) {
    for (const { to, length } of sample.links) {
      const total = (reach.get(sample) as number) + length;
      if (total > SMOOTH_RADIUS || total >= (reach.get(to) ?? Infinity)) continue;
      // 短い道が後から見つかった点は、たどり直すために入れ直す
      reach.delete(to);
      reach.set(to, total);
    }
  }
  return reach;
}

/**
 * 点ごとに、ならした地面の高さを求める
 *
 * 範囲内の最大値を取ってから同じ範囲で平均すると、なめらかで、しかも元の地面を下回らない。
 * 平らな所と谷では、地面の平均をそのまま使う。
 * @param samples 点
 * @returns 高さ
 */
function smoothGround(samples: DeckSample[]): number[] {
  const near = new Map(samples.map((s) => [s, [...samplesWithin(s)]]));
  const crest = new Map(samples.map((s) => [s, Math.max(...(near.get(s) ?? []).map(([n]) => n.ground))]));
  /**
   * 近い点ほど重くした平均
   * @param s 点
   * @param value 点の値
   * @returns 平均
   */
  const average = (s: DeckSample, value: (n: DeckSample) => number): number => {
    let [sum, total] = [0, 0];
    for (const [n, distance] of near.get(s) ?? []) {
      const weight = 1 - distance / (SMOOTH_RADIUS + SAMPLE_STEP);
      sum += value(n) * weight;
      total += weight;
    }
    return sum / total;
  };
  return samples.map((s) =>
    Math.max(
      average(s, (n) => n.ground),
      average(s, (n) => crest.get(n) as number) - MAX_SAG,
    ),
  );
}

/**
 * 取付道路が地上の交差点に着く口元を集める
 * @param ramps 取付道路
 * @param layout 道路レイアウト
 * @param levels 地上の交差点の路面標高
 * @returns 取付道路のエッジ ID → 口元
 */
function collectLandings(
  ramps: MapEdge[],
  layout: RoadLayout,
  levels: ReadonlyMap<string, GroundNodeLevel>,
): Map<string, RampLanding> {
  const landings = new Map<string, RampLanding>();
  for (const ramp of ramps) {
    for (const id of [ramp.from, ramp.to]) {
      const level = levels.get(id);
      const arm = layout.nodes.get(id)?.arms.find((a) => a.edgeId === ramp.id);
      if (level && arm) landings.set(ramp.id, { mouth: arm.mouth, halfWidth: arm.halfWidth, level });
    }
  }
  return landings;
}

/**
 * 位置の周りの点を探す関数を作る
 * @param samples 点
 * @returns 位置 → 最も近い点から BLEND_RADIUS 以内の点の番号と距離（漏れなく含む）
 */
function createSampleFinder(samples: readonly DeckSample[]): (p: Vec2) => Array<[index: number, distance: number]> {
  const cells = new Map<number, number[]>();
  for (const [i, { p }] of samples.entries()) {
    pushToCell(cells, packCellKey(Math.floor(p[0] / SAMPLE_CELL), Math.floor(p[1] / SAMPLE_CELL)), i);
  }
  return (p) => {
    /**
     * 点までの距離を付ける
     * @param i 点の番号
     * @returns 番号と距離
     */
    const measure = (i: number): [number, number] => [i, Math.hypot(samples[i].p[0] - p[0], samples[i].p[1] - p[1])];
    const [cx, cy] = [Math.floor(p[0] / SAMPLE_CELL), Math.floor(p[1] / SAMPLE_CELL)];
    const near = [-1, 0, 1].flatMap((dx) =>
      [-1, 0, 1].flatMap((dy) => (cells.get(packCellKey(cx + dx, cy + dy)) ?? []).map(measure)),
    );
    // 周りの 9 マスは、格子 1 つ分の距離までの点をすべて含む。それで足りなければ全部を調べる
    const isEnough = near.some(([, distance]) => distance + BLEND_RADIUS <= SAMPLE_CELL);
    return isEnough ? near : samples.map((_, i) => measure(i));
  };
}

/**
 * 縦断をならす高架の情報を作る
 *
 * 高架につながる取付道路も点に含め、つなぎ目で高さがずれないようにする。
 * @param edges 全エッジ（一部だけを渡すと、残りの線の高さが変わる）
 * @param layout 道路レイアウト
 * @param terrain 地形
 * @param levels 地上の交差点の路面標高
 * @returns 高架の情報（対象の高架か地形が無ければ undefined）
 */
export function createDeckProfile(
  edges: MapEdge[],
  layout: RoadLayout,
  terrain: TerrainRef,
  levels: ReadonlyMap<string, GroundNodeLevel> = new Map(),
): DeckProfile | undefined {
  const decks = edges.filter(isSmoothDeck);
  if (decks.length === 0 || !terrain.surface) return undefined;
  const nodeIds = new Set(decks.flatMap((e) => [e.from, e.to]));
  const ramps = edges.filter((e) => e.elevationMode === 'ramp' && (nodeIds.has(e.from) || nodeIds.has(e.to)));
  const samples = sampleDecks([...decks, ...ramps], layout, terrain);
  const heights = smoothGround(samples);
  const findNear = createSampleFinder(samples);
  return {
    nodeIds,
    landings: collectLandings(ramps, layout, levels),
    /**
     * 最も近い点の周りの高さを、距離に応じて混ぜる
     * @param p 位置
     * @returns ならした地面の標高
     */
    groundAt(p: Vec2): number {
      const near = findNear(p);
      const radius = Math.min(...near.map(([, distance]) => distance)) + BLEND_RADIUS;
      let [sum, total] = [0, 0];
      for (const [i, distance] of near) {
        if (distance >= radius) continue;
        const weight = (1 - (distance / radius) ** 2) ** 2;
        sum += heights[i] * weight;
        total += weight;
      }
      return sum / total;
    },
  };
}
