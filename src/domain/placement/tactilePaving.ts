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
/** 歩道面の高さ（地面から）[m] */
const SIDEWALK_TOP = 0.15;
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

/** 歩道の判定 */
export interface TactileSurfaces {
  isSidewalk(x: number, y: number): boolean;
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
 * 1 つの並びの点字ブロック
 * @param run 並び
 * @param groundAt 地面の高さ
 * @param out 出力先
 * @param chunkKeysFilter 構築対象チャンクキー集合（省略時は全チャンク）
 */
function pushRun(
  run: readonly SidewalkFrontageSample[],
  groundAt: (x: number, y: number) => number,
  out: TactileTile[],
  chunkKeysFilter?: Set<string>,
): void {
  const pts = run.map((s) => frontagePoint(s, s.sidewalkWidth / 2));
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
    const length = end ? TACTILE_DOT_LENGTH : gap + 0.02;
    const width = end ? TACTILE_DOT_WIDTH : TACTILE_LINE_WIDTH;
    const ax = Math.cos(angle) * (length / 2);
    const ay = Math.sin(angle) * (length / 2);
    const nx = -Math.sin(angle) * (width / 2);
    const ny = Math.cos(angle) * (width / 2);
    const lift = SIDEWALK_TOP + TACTILE_LIFT;
    out.push({
      kind: end ? 'dot' : 'line',
      x: p.x,
      y: p.y,
      z: groundAt(p.x, p.y) + lift,
      zCorners: [
        groundAt(p.x - ax - nx, p.y - ay - ny) + lift,
        groundAt(p.x + ax - nx, p.y + ay - ny) + lift,
        groundAt(p.x + ax + nx, p.y + ay + ny) + lift,
        groundAt(p.x - ax + nx, p.y - ay + ny) + lift,
      ],
      angle,
      length,
      width,
    });
  }
}

/**
 * 点字ブロックを並べる（決定論的）
 * @param project マップ
 * @param surfaces 歩道の判定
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
  for (const run of collectRuns(samples, surfaces)) pushRun(run, groundAt, out, chunkKeysFilter);
  return out;
}
