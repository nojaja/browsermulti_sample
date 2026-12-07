/**
 * 工事現場（visual_update_daytime_tokyo_spec §9.2）
 *
 * 片側 2 車線以上の道路の路肩側の車線（0 番）の中ほどを、決まった長さだけ工事で塞ぐ。
 * 場所は車線ネットワークから決定論的に決まるので、ホスト・ゲスト・描画で同じになる（同期不要）。
 * NPC の車両は塞がれた区間を止まっている障害物として扱い、隣の車線へ移って避ける（LaneDriving）。
 * 当たり判定は既存の配置物（街灯・自販機など）と同じく持たない。
 */

import { type LaneNetwork, type LanePath, lanePointAt, projectOnLane } from './laneNetwork';

/** 工事現場 1 か所 */
export interface ConstructionSite {
  /** 塞ぐ車線の ID */
  pathId: string;
  /** 作業帯（仮囲い・バリケードで囲む区間）の始まりと終わりの弧長 [m] */
  s0: number;
  s1: number;
  /** 塞ぐ区間の始まり（手前のカラーコーンのテーパーの始まり）の弧長 [m] */
  closureStart: number;
  /** 車線の幅 [m] */
  laneWidth: number;
  /** 路肩側の向き（車線の進行方向の左法線 (-sin, cos) に掛ける符号。右隣の車線から離れる側） */
  curbSign: 1 | -1;
}

/** 車線を塞ぐ区間（弧長） */
export interface LaneClosure {
  start: number;
  end: number;
}

/** 工事にする確率（候補の車線ごと） */
export const CONSTRUCTION_CHANCE = 0.2;
/** 1 マップの工事現場の上限 */
export const CONSTRUCTION_MAX_SITES = 6;
/** 作業帯の長さ [m] */
export const CONSTRUCTION_WORK_LENGTH = 16;
/** 手前のカラーコーンのテーパーの長さ [m] */
export const CONSTRUCTION_TAPER_LENGTH = 8;
/** 候補にする車線の最小の長さ [m] */
export const CONSTRUCTION_MIN_LANE_LENGTH = 80;
/** 車線の両端（交差点・停止線）から空ける距離 [m] */
export const CONSTRUCTION_END_MARGIN = 30;
/** 隣の車線が無いときの車線の幅 [m] */
const DEFAULT_LANE_WIDTH = 3.25;

/**
 * 文字列の決定論的な 0..1 の値
 * @param text 文字列
 * @returns 0 以上 1 未満
 */
function hashText01(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * 工事の候補の車線か（路肩側の 0 番で、片側 2 車線以上・十分長い車線）
 * @param p 経路
 * @returns 候補なら true
 */
function isCandidateLane(p: LanePath): boolean {
  return p.kind === 'lane' && p.laneIndex === 0 && p.laneCount >= 2 && p.length >= CONSTRUCTION_MIN_LANE_LENGTH;
}

/**
 * 車線の幅（右隣の車線の中心までの距離）
 * @param net 車線ネットワーク
 * @param path 車線
 * @param s 弧長
 * @returns 幅 [m]
 */
export function laneWidthAt(net: LaneNetwork, path: LanePath, s: number): number {
  const right = path.rightId ? net.paths.get(path.rightId) : undefined;
  if (!right) return DEFAULT_LANE_WIDTH;
  const p = lanePointAt(path, s);
  const d = projectOnLane(right, p.x, p.y).dist;
  return d > 1 && d < 6 ? d : DEFAULT_LANE_WIDTH;
}

/**
 * 路肩側の向き（左法線 (-sin, cos) の側が右隣の車線から離れる側なら 1）
 * @param net 車線ネットワーク
 * @param path 車線
 * @param s 弧長
 * @returns 符号
 */
export function curbSideSign(net: LaneNetwork, path: LanePath, s: number): 1 | -1 {
  const right = path.rightId ? net.paths.get(path.rightId) : undefined;
  if (!right) return 1;
  const p = lanePointAt(path, s);
  const lx = p.x - Math.sin(p.heading);
  const ly = p.y + Math.cos(p.heading);
  return projectOnLane(right, lx, ly).dist > projectOnLane(right, p.x, p.y).dist ? 1 : -1;
}

/**
 * 1 本の車線に工事現場を置く（中ほどから少しずらす。両端の空きが足りなければ置かない）
 * @param net 車線ネットワーク
 * @param p 車線
 * @returns 工事現場（置けなければ null）
 */
function siteOnLane(net: LaneNetwork, p: LanePath): ConstructionSite | null {
  const end = Math.min(p.length, p.stopS ?? p.length) - CONSTRUCTION_END_MARGIN;
  const start = CONSTRUCTION_END_MARGIN + CONSTRUCTION_TAPER_LENGTH;
  const room = end - start - CONSTRUCTION_WORK_LENGTH;
  if (room < 0) return null;
  const s0 = start + room * (0.3 + hashText01(`${p.id}#pos`) * 0.4);
  const s1 = s0 + CONSTRUCTION_WORK_LENGTH;
  return {
    pathId: p.id,
    s0,
    s1,
    closureStart: s0 - CONSTRUCTION_TAPER_LENGTH,
    laneWidth: laneWidthAt(net, p, (s0 + s1) / 2),
    curbSign: curbSideSign(net, p, (s0 + s1) / 2),
  };
}

/** 工事現場を置ける範囲（プレイ可能範囲） */
export interface ConstructionArea {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * 工事現場の作業区間の両端が範囲内か
 * @param path 車線
 * @param site 工事現場
 * @param area 範囲（省略時は常に true）
 * @returns 範囲内なら true
 */
function siteInArea(path: LanePath, site: ConstructionSite, area: ConstructionArea | undefined): boolean {
  if (!area) return true;
  for (const at of [site.closureStart, site.s1]) {
    const q = lanePointAt(path, at);
    if (q.x < area.minX || q.x > area.maxX || q.y < area.minY || q.y > area.maxY) return false;
  }
  return true;
}

/**
 * 工事現場を選ぶ（決定論的。1 つのエッジに 1 か所まで、マップ全体で上限まで）
 * @param net 車線ネットワーク
 * @param area 置ける範囲（プレイ可能範囲。省略時はどこでも）
 * @returns 工事現場
 */
export function planConstructionSites(net: LaneNetwork, area?: ConstructionArea): ConstructionSite[] {
  const candidates = [...net.paths.values()]
    .filter(isCandidateLane)
    .map((p) => ({ p, r: hashText01(p.id) }))
    .filter((c) => c.r < CONSTRUCTION_CHANCE)
    .sort((a, b) => a.r - b.r);
  const sites: ConstructionSite[] = [];
  const usedEdges = new Set<string>();
  for (const { p } of candidates) {
    if (sites.length >= CONSTRUCTION_MAX_SITES) break;
    if (p.edgeId && usedEdges.has(p.edgeId)) continue;
    const site = siteOnLane(net, p);
    if (!site || !siteInArea(p, site, area)) continue;
    sites.push(site);
    if (p.edgeId) usedEdges.add(p.edgeId);
  }
  return sites;
}

const siteCache = new WeakMap<LaneNetwork, { sites: ConstructionSite[]; closures: Map<string, LaneClosure[]> }>();

/**
 * 車線ネットワークの工事現場と、車線ごとの塞ぐ区間（キャッシュ付き。1 つのネットワークには常に同じ範囲を渡すこと）
 * @param net 車線ネットワーク
 * @param area 置ける範囲（プレイ可能範囲）
 * @returns 工事現場と塞ぐ区間
 */
export function getConstructionSites(
  net: LaneNetwork,
  area?: ConstructionArea,
): {
  sites: ConstructionSite[];
  closures: Map<string, LaneClosure[]>;
} {
  let hit = siteCache.get(net);
  if (!hit) {
    const sites = planConstructionSites(net, area);
    const closures = new Map<string, LaneClosure[]>();
    for (const s of sites) {
      const list = closures.get(s.pathId) ?? [];
      list.push({ start: s.closureStart, end: s.s1 });
      closures.set(s.pathId, list);
    }
    hit = { sites, closures };
    siteCache.set(net, hit);
  }
  return hit;
}

/**
 * 車線の前方で最も近い塞がれた区間の始まり（今いる位置より手前に始まる区間は見ない）
 * @param closures 塞ぐ区間（車線ごと）
 * @param pathId 車線
 * @param s 今の弧長
 * @returns 始まりの弧長（無ければ null）
 */
export function closureAheadStart(closures: Map<string, LaneClosure[]>, pathId: string, s: number): number | null {
  const list = closures.get(pathId);
  if (!list) return null;
  let best: number | null = null;
  for (const c of list) {
    if (c.start >= s && (best === null || c.start < best)) best = c.start;
  }
  return best;
}

/**
 * 車線の [from, to] の弧長の範囲が塞がれた区間に掛かるか
 * @param closures 塞ぐ区間（車線ごと）
 * @param pathId 車線
 * @param from 範囲の始まり
 * @param to 範囲の終わり
 * @returns 掛かれば true
 */
export function isLaneRangeClosed(
  closures: Map<string, LaneClosure[]>,
  pathId: string,
  from: number,
  to: number,
): boolean {
  const list = closures.get(pathId);
  if (!list) return false;
  return list.some((c) => c.start <= to && c.end >= from);
}

/** 工事現場の小物の種類 */
export type ConstructionPropKind = 'cone' | 'barricade' | 'hoarding';

/** 工事現場の小物（カラーコーン・バリケード・仮囲いの板） */
export interface ConstructionProp {
  kind: ConstructionPropKind;
  x: number;
  y: number;
  /** 向き（車線の進行方向）[rad] */
  heading: number;
  /** 進行方向の長さ・横幅 [m]（仮囲いの板の大きさ。コーン・バリケードは既定の大きさ） */
  length: number;
  width: number;
}

/** カラーコーンの間隔 [m] */
export const CONE_SPACING = 2;
/** 仮囲いの、作業帯の端からの内側への余白 [m] */
const HOARDING_MARGIN = 0.5;

/**
 * 車線の中心から横へずらした点
 * @param path 車線
 * @param s 弧長
 * @param lateral 左法線 (-sin, cos) の向きを正とする横のずれ [m]
 * @returns 位置と向き
 */
function offsetPoint(path: LanePath, s: number, lateral: number): { x: number; y: number; heading: number } {
  const p = lanePointAt(path, s);
  return { x: p.x - Math.sin(p.heading) * lateral, y: p.y + Math.cos(p.heading) * lateral, heading: p.heading };
}

/**
 * 1 か所の工事現場の小物
 * 手前は路肩側から車線の中ほどへ斜めに並ぶカラーコーン（テーパー）、作業帯の車道側はコーンの列、
 * 両端にバリケード、作業帯の中に仮囲い（白い板の箱）を置く。
 * @param path 車線
 * @param site 工事現場
 * @returns 小物
 */
export function constructionSiteProps(path: LanePath, site: ConstructionSite): ConstructionProp[] {
  const half = (site.laneWidth / 2) * site.curbSign;
  const edge = half - 0.35 * site.curbSign;
  const inner = -edge;
  const out: ConstructionProp[] = [];
  /**
   * カラーコーンを 1 つ置く
   * @param s 弧長
   * @param lateral 横のずれ
   */
  const cone = (s: number, lateral: number): void => {
    const p = offsetPoint(path, s, lateral);
    out.push({ kind: 'cone', x: p.x, y: p.y, heading: p.heading, length: 0.4, width: 0.4 });
  };
  const taperSteps = Math.round(CONSTRUCTION_TAPER_LENGTH / CONE_SPACING);
  for (let i = 0; i < taperSteps; i++) {
    const t = i / taperSteps;
    cone(site.closureStart + CONSTRUCTION_TAPER_LENGTH * t, edge + (inner - edge) * t);
  }
  for (let s = site.s0; s <= site.s1 + 1e-6; s += CONE_SPACING) cone(s, inner);
  for (const s of [site.s0, site.s1]) {
    const p = offsetPoint(path, s, 0);
    out.push({ kind: 'barricade', x: p.x, y: p.y, heading: p.heading, length: 0.5, width: site.laneWidth - 1.2 });
  }
  const mid = offsetPoint(path, (site.s0 + site.s1) / 2, 0.2 * site.curbSign);
  out.push({
    kind: 'hoarding',
    x: mid.x,
    y: mid.y,
    heading: mid.heading,
    length: CONSTRUCTION_WORK_LENGTH - 2 * (1 + HOARDING_MARGIN),
    width: site.laneWidth - 1.6,
  });
  return out;
}
