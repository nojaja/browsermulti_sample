/**
 * 点字ブロック（視覚障害者誘導用ブロック。Phase 7 フィードバック）
 *
 * 地上の道路の歩道の中央に、黄色の線状ブロック（誘導）を道路に沿って並べ、
 * 歩道が途切れる両端（交差点・横断歩道の手前）には点状ブロック（警告）を置く。
 */

import { CHUNK_METERS, type MapProject } from '../schema/mapSchema';
import { frontagePoint, type SidewalkFrontageSample, sampleSidewalkFrontage } from './sidewalkFrontage';

/** 並べる間隔 [m] */
export const TACTILE_STEP = 1;
/** 線状ブロックの幅 [m]（ブロック 1 枚 = 30cm） */
export const TACTILE_LINE_WIDTH = 0.3;
/** 点状ブロックの大きさ（道路に沿った長さ・横幅）[m] */
export const TACTILE_DOT_LENGTH = 0.6;
export const TACTILE_DOT_WIDTH = 0.9;
/** 点字ブロックを置く最小の歩道の幅 [m] */
export const TACTILE_MIN_SIDEWALK = 2;
/** 交差点側の両端から空ける距離 [m] */
const TACTILE_END_MARGIN = 1;
/** 歩道面の高さ（地面から）[m]（roadNetwork の SIDEWALK_SURFACE_OFFSET と一致させる） */
const SIDEWALK_TOP = 0.12;
/** 歩道面から浮かせる高さ [m]（ちらつき防止） */
const TACTILE_LIFT = 0.012;
/** 隣の点とこれより離れたら並びを切る [m]（急な曲がりで斜めに伸びたブロックを作らない） */
export const TACTILE_MAX_GAP = 1.8;
/** 続いた並びとみなす最小の枚数 */
const MIN_RUN = 3;

/** 点字ブロック 1 枚（道路に沿った矩形） */
export interface TactileTile {
  kind: 'line' | 'dot';
  x: number;
  y: number;
  z: number;
  /** 4 隅の高さ [後左, 前左, 前右, 後右]（スロープ沿い配置用） */
  zCorners?: [number, number, number, number];
  /** 道路に沿った向き [rad] */
  angle: number;
  /** 道路に沿った長さ [m] */
  length: number;
  /** 横幅 [m] */
  width: number;
}

/** 歩道の判定・高さ参照 */
export interface TactileSurfaces {
  isSidewalk(x: number, y: number): boolean;
  /** 交差点の隅で車道へ張り出す頂点を除くための判定 */
  isRoad?(x: number, y: number): boolean;
  /**
   * 歩道メッシュの上面高さを返す（省略時や歩道外で null の場合は地面高さ + SIDEWALK_TOP にフォールバック）
   * @param x X 座標
   * @param y Y 座標
   * @returns 歩道上面の標高 [m] または null
   */
  sidewalkHeightAt?(x: number, y: number): number | null;
}

/**
 * 歩道の中央が歩道の範囲に入る点の続いた並び（エッジの片側ごと）
 * @param samples 歩道沿いの点
 * @param surfaces 歩道の判定
 * @returns 並び
 */
function collectRuns(
  samples: readonly SidewalkFrontageSample[],
  surfaces: TactileSurfaces,
): SidewalkFrontageSample[][] {
  const runs: SidewalkFrontageSample[][] = [];
  let run: SidewalkFrontageSample[] = [];
  let key = '';
  let prev = { x: Number.NaN, y: Number.NaN };
  for (const s of samples) {
    const k = `${s.edgeId}:${s.side}`;
    const p = frontagePoint(s, s.sidewalkWidth / 2);
    const ok = s.sidewalkWidth >= TACTILE_MIN_SIDEWALK && surfaces.isSidewalk(p.x, p.y);
    const gap = Math.hypot(p.x - prev.x, p.y - prev.y);
    const jump = Number.isNaN(gap) || gap > TACTILE_MAX_GAP;
    if (k !== key || !ok || jump) {
      if (run.length >= MIN_RUN) runs.push(run);
      run = [];
      key = k;
    }
    if (ok) run.push(s);
    prev = p;
  }
  if (run.length >= MIN_RUN) runs.push(run);
  return runs;
}

/**
 * 判定と描画の四隅を同じ順序、同じ計算で求める。
 * @param t ブロックの位置と向き、寸法
 * @returns 後左、前左、前右、後右のワールド座標
 */
export function tactileCorners(t: Pick<TactileTile, 'x' | 'y' | 'angle' | 'length' | 'width'>): [number, number][] {
  const ax = Math.cos(t.angle) * (t.length / 2);
  const ay = Math.sin(t.angle) * (t.length / 2);
  const nx = -Math.sin(t.angle) * (t.width / 2);
  const ny = Math.cos(t.angle) * (t.width / 2);
  return [
    [t.x - ax - nx, t.y - ay - ny],
    [t.x + ax - nx, t.y + ay - ny],
    [t.x + ax + nx, t.y + ay + ny],
    [t.x - ax + nx, t.y - ay + ny],
  ];
}

/**
 * 端の警告用と途中の誘導用で寸法を切り替える。
 * @param end 並びの端か
 * @param gap 隣のサンプルまでの距離
 * @returns 種類と寸法
 */
function tileSize(end: boolean, gap: number): Pick<TactileTile, 'kind' | 'width' | 'length'> {
  if (end) return { kind: 'dot', length: TACTILE_DOT_LENGTH, width: TACTILE_DOT_WIDTH };
  return { kind: 'line', length: gap + 0.02, width: TACTILE_LINE_WIDTH };
}

/**
 * 1 つの並びの点字ブロック
 * @param run 並び
 * @param surfaces 歩道の判定・高さ参照
 * @param groundAt 地面の高さ
 * @param out 出力先
 * @param chunkKeysFilter 構築対象チャンクキー集合（省略時は全チャンク）
 */
function pushRun(
  run: readonly SidewalkFrontageSample[],
  surfaces: TactileSurfaces,
  groundAt: (x: number, y: number) => number,
  out: TactileTile[],
  chunkKeysFilter?: Set<string>,
): void {
  const pts = run.map((s) => frontagePoint(s, s.sidewalkWidth / 2));
  /**
   * 指定座標の点字ブロック標高を返す（歩道メッシュ上面を優先し、歩道外ではフォールバック値を使う）
   * @param x X 座標
   * @param y Y 座標
   * @param fallbackCenterZ 中心点の歩道高さ（取れている場合）
   * @returns 点字ブロックの標高 [m]
   */
  const tileZ = (x: number, y: number, fallbackCenterZ: number | null): number => {
    return (surfaces.sidewalkHeightAt?.(x, y) ?? fallbackCenterZ ?? groundAt(x, y) + SIDEWALK_TOP) + TACTILE_LIFT;
  };
  for (let i = 0; i < run.length; i++) {
    const s = run[i];
    const p = pts[i];
    if (
      chunkKeysFilter &&
      !chunkKeysFilter.has(`${Math.floor(p.x / CHUNK_METERS)},${Math.floor(p.y / CHUNK_METERS)}`)
    ) {
      continue;
    }
    const q = pts[i + 1] ?? pts[i - 1];
    const gap = Math.hypot(q.x - p.x, q.y - p.y);
    const end = i === 0 || i === run.length - 1;
    const angle = Math.atan2(s.ty, s.tx);
    const tile = { ...p, angle, ...tileSize(end, gap) };
    const corners = tactileCorners(tile);
    // 描画バッファと同じ精度で境界を判定する。
    if (corners.some(([x, y]) => surfaces.isRoad?.(Math.fround(x), Math.fround(y)))) continue;
    const centerSwZ = surfaces.sidewalkHeightAt?.(p.x, p.y) ?? null;
    out.push({
      ...tile,
      z: tileZ(p.x, p.y, centerSwZ),
      zCorners: corners.map(([x, y]) => tileZ(x, y, centerSwZ)) as TactileTile['zCorners'],
    });
  }
}

/**
 * 点字ブロックを並べる（決定論的）
 * @param project マップ
 * @param surfaces 歩道の判定・高さ参照
 * @param groundAt 地面の高さ
 * @param chunkKeysFilter 構築対象チャンクキー集合（省略時は全チャンク）
 * @returns 点字ブロック
 */
export function planTactilePaving(
  project: MapProject,
  surfaces: TactileSurfaces,
  groundAt: (x: number, y: number) => number,
  chunkKeysFilter?: Set<string>,
): TactileTile[] {
  const out: TactileTile[] = [];
  const samples = sampleSidewalkFrontage(project, TACTILE_STEP, TACTILE_END_MARGIN);
  for (const run of collectRuns(samples, surfaces)) pushRun(run, surfaces, groundAt, out, chunkKeysFilter);
  return out;
}
