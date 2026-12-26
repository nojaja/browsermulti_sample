/**
 * 高速道路の合流・分岐の標示（ゼブラ・通り抜ける車線の破線・路肩の線。road_geometry_and_junction §9.7）
 */
import type { MapEdge } from '../../schema/mapSchema';
import { type Vec2, lerp, offsetPolyline, pointAtDistance, slicePolyline } from '../centerline';
import { isExpressway } from '../expressway';
import { edgeLineOffset, isOneway } from '../roadLanes';
import type { LayoutArm, LayoutNode } from '../roadLayout';
import { EXPRESSWAY_DASH } from './LaneMarkings';
import { segmentQuad } from './RightTurnMarkings';

/** ゼブラの脇に残す、道の中心から測った幅 [m]（外側の 1 車線は空ける） */
const KEEP_CLEAR = 1.5;
/** ゼブラを描き始める幅・山形の縞の間隔と太さ・縁の線の太さ・縁の線を区切る長さ [m] */
const ZEBRA_WIDTH_MIN = 0.4;
const CHEVRON_STEP = 4;
const CHEVRON_THICKNESS = 0.9;
const OUTLINE_WIDTH = 0.15;
const OUTLINE_STEP = 2;
/** 破線と路肩の線の太さ [m] */
const DASH_WIDTH = 0.2;
const EDGE_LINE_WIDTH = 0.18;

/** 一方通行の 3 本が集まる合流・分岐 */
export interface ExpresswayFork {
  kind: 'merge' | 'diverge';
  /** 並んで延びる 2 本（本線側・合流または分岐する側） */
  through: LayoutArm;
  branch: LayoutArm;
}

/**
 * 接続点へ入ってくる枝か
 * @param arm 枝
 * @param edge 線
 * @returns 入ってくるなら true
 */
function isIncoming(arm: LayoutArm, edge: MapEdge): boolean {
  return (arm.end === 'to') === (edge.onewayDirection !== 'backward');
}

/**
 * 2 本の枝がどれだけまっすぐ向かい合うか
 * @param a 枝
 * @param b 枝
 * @returns まっすぐなほど大きい値
 */
function straightness(a: LayoutArm, b: LayoutArm): number {
  return -Math.cos(a.angle - b.angle);
}

/**
 * 接続点が一方通行の高速道路の合流・分岐か調べる
 * @param ln レイアウトノード
 * @param edgeMap エッジ ID → エッジ
 * @returns 合流・分岐（違えば undefined）
 */
export function findExpresswayFork(ln: LayoutNode, edgeMap: ReadonlyMap<string, MapEdge>): ExpresswayFork | undefined {
  const arms = ln.arms.map((arm) => ({ arm, edge: edgeMap.get(arm.edgeId) as MapEdge }));
  if (arms.length !== 3 || !arms.every(({ edge }) => isExpressway(edge) && isOneway(edge))) return undefined;
  const incoming = arms.filter(({ arm, edge }) => isIncoming(arm, edge));
  if (incoming.length === 0 || incoming.length === 3) return undefined;
  const isMerge = incoming.length === 2;
  const pair = arms.filter((a) => incoming.includes(a) === isMerge);
  const stem = arms.find((a) => !pair.includes(a))?.arm as LayoutArm;
  const [through, branch] = pair.map((a) => a.arm).sort((a, b) => straightness(b, stem) - straightness(a, stem));
  return { kind: isMerge ? 'merge' : 'diverge', through, branch };
}

/**
 * 線が本線へ合流するとき、走る向きに見て寄っていく側
 * @param ln 端のレイアウトノード
 * @param edge 線
 * @param edgeMap エッジ ID → エッジ
 * @returns 右 = 1、左 = -1（合流する線でなければ undefined）
 */
export function mergeSideAt(
  ln: LayoutNode | undefined,
  edge: MapEdge,
  edgeMap: ReadonlyMap<string, MapEdge>,
): 1 | -1 | undefined {
  const fork = ln && findExpresswayFork(ln, edgeMap);
  if (fork?.kind !== 'merge' || fork.branch.edgeId !== edge.id) return undefined;
  const { mouth, dir } = fork.branch;
  const [dx, dy] = [fork.through.mouth[0] - mouth[0], fork.through.mouth[1] - mouth[1]];
  // 枝の向きは接続点から離れる向きなので、走る向きの右は (dir.y, -dir.x)
  return dx * dir[1] - dy * dir[0] > 0 ? 1 : -1;
}

/**
 * 2 点を結ぶ帯（頂点の並びは面の向きをそろえる）
 * @param a 始点
 * @param b 終点
 * @param width 幅
 * @returns 四角形
 */
function band(a: Vec2, b: Vec2, width: number): Vec2[] {
  return segmentQuad(a, b, width / 2);
}

/**
 * 折れ線に沿った帯
 * @param line 折れ線
 * @param width 幅
 * @returns 四角形
 */
function bands(line: Vec2[], width: number): Vec2[][] {
  return line.slice(1).map((p, i) => band(line[i], p, width));
}

/** ゼブラの横断面（本線側の縁・合流する側の縁・幅） */
interface ZebraSection {
  a: Vec2;
  b: Vec2;
  width: number;
}

/**
 * 接続点からの距離の位置で、2 本の道の間に描くゼブラの横断面
 * @param fork 合流・分岐
 * @param d 接続点からの距離
 * @returns 横断面
 */
function zebraSection(fork: ExpresswayFork, d: number): ZebraSection {
  const [p, q] = [fork.through, fork.branch].map((arm) => pointAtDistance(arm.outward, d).point);
  const gap = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const t = gap > 0 ? KEEP_CLEAR / gap : 0;
  return { a: lerp(p, q, t), b: lerp(q, p, t), width: gap - 2 * KEEP_CLEAR };
}

/**
 * 2 本の道の間を埋めるゼブラ（三角の先端から、床版が分かれる所まで）
 * @param fork 合流・分岐
 * @returns 四角形
 */
function zebraQuads(fork: ExpresswayFork): Vec2[][] {
  const { through, branch } = fork;
  const end = Math.min(through.trim, branch.trim);
  let start = 0;
  while (start < end && zebraSection(fork, start).width < ZEBRA_WIDTH_MIN) start++;
  const quads: Vec2[][] = [];
  /**
   * 舗装のある所か（縁石が先端で丸まる所は舗装が無いので、床版の間が開く手前で止める）
   * @param d 接続点からの距離
   * @returns 舗装があれば true
   */
  const isPaved = (d: number): boolean =>
    zebraSection(fork, d).width + 2 * KEEP_CLEAR < through.halfWidth + branch.halfWidth;
  for (let d = start; d + OUTLINE_STEP <= end && isPaved(d + OUTLINE_STEP); d += OUTLINE_STEP) {
    const [s, e] = [zebraSection(fork, d), zebraSection(fork, d + OUTLINE_STEP)];
    quads.push(band(s.a, e.a, OUTLINE_WIDTH), band(s.b, e.b, OUTLINE_WIDTH));
  }
  for (let d = start; ; d += CHEVRON_STEP) {
    const skew = Math.max(0, zebraSection(fork, d).width) / 2;
    if (d + skew + CHEVRON_THICKNESS > end || !isPaved(d + skew + CHEVRON_THICKNESS)) break;
    const [s0, s1, e0, e1] = [d, d + CHEVRON_THICKNESS, d + skew, d + skew + CHEVRON_THICKNESS].map((at) =>
      zebraSection(fork, at),
    );
    const [m0, m1] = [lerp(s0.a, s0.b, 0.5), lerp(s1.a, s1.b, 0.5)];
    quads.push([m0, m1, e1.a, e0.a], [m0, m1, e1.b, e0.b]);
  }
  return quads;
}

/**
 * 本線側の車線の境目を、合流・分岐の中でも続ける破線
 * @param arm 本線側の枝
 * @returns 四角形
 */
function throughDashes(arm: LayoutArm): Vec2[][] {
  const [dash, period] = EXPRESSWAY_DASH;
  const quads: Vec2[][] = [];
  for (let d = arm.trim - period + dash; d > 0; d -= period) {
    quads.push(...bands(slicePolyline(arm.outward, Math.max(0, d - dash), d), DASH_WIDTH));
  }
  return quads;
}

/**
 * 合流・分岐の外側に続く路肩の線
 * @param ln レイアウトノード
 * @param fork 合流・分岐
 * @returns 四角形
 */
function shoulderLines(ln: LayoutNode, fork: ExpresswayFork): Vec2[][] {
  const inPair = ln.arms.map((arm) => arm === fork.through || arm === fork.branch);
  return ln.sidewalkCorners.flatMap(({ inner }, i) => {
    if (inPair[i] && inPair[(i + 1) % inPair.length]) return [];
    const arm = ln.arms[i];
    // 角の線は枝の +n 側から始まり、舗装は進む向きの左（-n 側）にある
    const inset = arm.halfWidth - edgeLineOffset('R1_2L');
    return bands(offsetPolyline(inner, inset), EDGE_LINE_WIDTH);
  });
}

/**
 * 合流・分岐の標示を決める
 * @param ln レイアウトノード
 * @param edgeMap エッジ ID → エッジ
 * @returns 白い四角形（合流・分岐でなければ空）
 */
export function planExpresswayForkMarkings(ln: LayoutNode, edgeMap: ReadonlyMap<string, MapEdge>): Vec2[][] {
  const fork = findExpresswayFork(ln, edgeMap);
  if (!fork) return [];
  return [...zebraQuads(fork), ...throughDashes(fork.through), ...shoulderLines(ln, fork)];
}
