import { isPavedEdge, isRailEdge } from '../rail/railEdge';
import type { MapEdge, MapNode } from '../schema/mapSchema';
import {
  evaluateEdgeCenterline,
  filletPolyline,
  intersectLines,
  pointAtDistance,
  polylineLength,
  quadraticBezierPoint,
  trimPolyline,
  type Vec2,
} from './centerline';
import { ROAD_LANE_COUNT, ROAD_WIDTH_METERS, roadHalfWidth, SIDEWALK_WIDTH_METERS } from './profiles';

/** ノード種別（road_geometry_and_junction_spec §4.1） */
export type JunctionKind = 'dead_end' | 'waypoint' | 'none' | 'pedestrian_crossing' | 'junction';

/** ノードに接続する枝 */
export interface LayoutArm {
  edgeId: string;
  /** エッジのどちらの端がこのノードか */
  end: 'from' | 'to';
  /** ノードでの枝の向き（実接線, rad） */
  angle: number;
  /** ノードから口元までの弧長（m） */
  trim: number;
  /** 口元（トリム端）の中心線上の点 */
  mouth: Vec2;
  /** 口元での単位接線（ノードから離れる向き） */
  dir: Vec2;
  halfWidth: number;
  /** +n 側 / −n 側の歩道幅 */
  sidewalkPlus: number;
  sidewalkMinus: number;
  /** 浅角度のため L 字に曲げた枝か */
  bent: boolean;
  /** ノードから外向きの中心線 */
  outward: Vec2[];
}

export interface LayoutNode {
  nodeId: string;
  kind: JunctionKind;
  /** 角度の昇順 */
  arms: LayoutArm[];
  /** 交差点の車道舗装多角形（dead_end は空） */
  carriageway: Vec2[];
  /** 隅の歩道（内側 = 縁石曲線、外側 = 歩道外縁曲線、同じ点数） */
  sidewalkCorners: Array<{ inner: Vec2[]; outer: Vec2[] }>;
}

export interface LayoutEdge {
  edgeId: string;
  /** 曲げ適用後の中心線（from→to） */
  centerline: Vec2[];
  trimStart: number;
  trimEnd: number;
  /** 両端をトリムした中心線 */
  base: Vec2[];
}

export interface RoadLayoutWarning {
  code: string;
  nodeId?: string;
  edgeId?: string;
  x: number;
  y: number;
}

export interface RoadLayout {
  nodes: Map<string, LayoutNode>;
  edges: Map<string, LayoutEdge>;
  warnings: RoadLayoutWarning[];
}

/** 縁石の角丸半径 R_c（m） */
export const CURB_RETURN_RADIUS = 5;
/** 歩道外縁同士の余裕（m） */
const SIDEWALK_CORNER_MARGIN = 0.5;
/** 度数 2 以上のノードでの最小トリム（m） */
export const MIN_TRIM = 2;
const MAX_TRIM = 35;
const MAX_TRIM_RATIO = 0.45;
/** 高速道路の合流・分岐: 2 本の床版が離れるまでの最大の長さ・調べる刻み・床版の間の余裕（壁高欄 2 枚分を含む）（m） */
const MERGE_TRIM_MAX = 130;
const MERGE_TRIM_STEP = 1;
const MERGE_DECK_GAP = 1;
const DEG = Math.PI / 180;
/** これ未満の隣接枝角度は浅角度として曲げる */
export const SHALLOW_ANGLE = 60 * DEG;
/** 浅角度判定の入力誤差許容（座標丸め等） */
const SHALLOW_TOLERANCE = 0.5 * DEG;
/** これ未満の元データ角度は鋭角警告 */
const ACUTE_ANGLE = 30 * DEG;
/** 直進関係とみなす角度差の許容（180° ± この値） */
export const STRAIGHT_TOLERANCE = 20 * DEG;
const BEND_MIN_EDGE_LENGTH = 40;
const BEND_CLEARANCE = 10;
/** 曲げた枝が元の中心線へ合流する位置の余裕（m）と、エッジ長に対する上限比 */
const BEND_JOIN_MARGIN = 2;
const BEND_JOIN_MAX_RATIO = 0.85;
/** 隅曲線の分割数 */
const CORNER_SEGMENTS = 10;
/** 外角の隅曲線で、歩道外縁側の制御点に許す追加距離（m） */
const OUTER_CORNER_EXTRA_REACH = 8;
/** 変換由来の経由点を表すノード ID の目印 */
const WAYPOINT_MARKER = '_wp_';
const TWO_PI = Math.PI * 2;

/**
 * 角度を [0, 2π) へ正規化する
 * @param a 角度（rad）
 * @returns 正規化した角度
 */
function norm2pi(a: number): number {
  return ((a % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * 2 角度の差（0〜π）
 * @param a 角度 A
 * @param b 角度 B
 * @returns 差（rad）
 */
function angleDiff(a: number, b: number): number {
  const d = norm2pi(a - b);
  return d > Math.PI ? TWO_PI - d : d;
}

/**
 * from から to へ反時計回り（角度増加方向）に測った隣接角（0 は 2π とする）
 * @param from 始まりの角度
 * @param to 終わりの角度
 * @returns 隣接角（(0, 2π]）
 */
function ccwGap(from: number, to: number): number {
  return norm2pi(to - from) || TWO_PI;
}

/**
 * 2 点間距離
 * @param a 点 A
 * @param b 点 B
 * @returns 距離（m）
 */
function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/**
 * 変換由来の経由点か
 * @param nodeId ノード ID
 * @returns 経由点なら true
 */
export function isWaypointNodeId(nodeId: string): boolean {
  return nodeId.includes(WAYPOINT_MARKER);
}

interface Incidence {
  edge: MapEdge;
  end: 'from' | 'to';
}

interface AngledIncidence extends Incidence {
  angle: number;
}

/** レイアウト構築中に共有する状態 */
interface LayoutContext {
  nodeMap: Map<string, MapNode>;
  lines: Map<string, Vec2[]>;
  incident: Map<string, Incidence[]>;
  valid: MapEdge[];
  bent: Set<string>;
  warnings: RoadLayoutWarning[];
}

/**
 * ノードから外向きの中心線
 * @param ctx レイアウト状態
 * @param inc 接続
 * @returns 外向き中心線
 */
function outwardOf(ctx: LayoutContext, inc: Incidence): Vec2[] {
  const pts = ctx.lines.get(inc.edge.id) ?? [];
  return inc.end === 'from' ? pts : [...pts].reverse();
}

/**
 * ノードでの初期接線角
 * @param outward 外向き中心線
 * @returns 角度（rad）
 */
function initialAngle(outward: Vec2[]): number {
  const p = pointAtDistance(outward, Math.min(0.5, polylineLength(outward) / 2));
  return Math.atan2(p.tangent[1], p.tangent[0]);
}

/**
 * 枝の歩道幅（+n 側 / −n 側）
 * @param inc 接続
 * @returns 歩道幅
 */
function sidewalksOf(inc: Incidence): { plus: number; minus: number } {
  const left = SIDEWALK_WIDTH_METERS[inc.edge.sidewalkLeft];
  const right = SIDEWALK_WIDTH_METERS[inc.edge.sidewalkRight];
  return inc.end === 'from' ? { plus: left, minus: right } : { plus: right, minus: left };
}

/**
 * 枝の外縁半幅（車道半幅＋広い側の歩道幅）
 * @param inc 接続
 * @returns 外縁半幅（m）
 */
function outerHalfOf(inc: Incidence): number {
  const sw = sidewalksOf(inc);
  return roadHalfWidth(inc.edge.roadProfile) + Math.max(sw.plus, sw.minus);
}

/**
 * ノードの接続を角度の昇順で返す
 * @param ctx レイアウト状態
 * @param nodeId ノード ID
 * @returns 角度付きの接続
 */
function sortedIncidence(ctx: LayoutContext, nodeId: string): AngledIncidence[] {
  return (ctx.incident.get(nodeId) ?? [])
    .map((inc) => ({ ...inc, angle: initialAngle(outwardOf(ctx, inc)) }))
    .sort((x, y) => x.angle - y.angle);
}

/**
 * エッジの中心線を評価し、ノードごとの接続を集める（自己ループ・欠落ノードは除外）
 * @param nodes ノード
 * @param edges エッジ
 * @returns レイアウト状態
 */
function collectEdges(nodes: MapNode[], edges: MapEdge[]): LayoutContext {
  const ctx: LayoutContext = {
    nodeMap: new Map(nodes.map((n) => [n.id, n])),
    lines: new Map(),
    incident: new Map(),
    valid: [],
    bent: new Set(),
    warnings: [],
  };
  for (const edge of edges) {
    const a = ctx.nodeMap.get(edge.from);
    const b = ctx.nodeMap.get(edge.to);
    // 川と立入禁止の柵は道路ではないため、交差点・道路帯・路面を作らない（river_and_bridge §3）
    if (!a || !b || !isPavedEdge(edge)) continue;
    if (edge.from === edge.to) {
      ctx.warnings.push({ code: 'SELF_LOOP_EDGE', edgeId: edge.id, x: a.x, y: a.y });
      continue;
    }
    const pts = evaluateEdgeCenterline(edge, a, b);
    if (polylineLength(pts) < 0.5) continue;
    ctx.lines.set(edge.id, pts);
    ctx.valid.push(edge);
    for (const inc of [
      { id: edge.from, end: 'from' as const },
      { id: edge.to, end: 'to' as const },
    ]) {
      const list = ctx.incident.get(inc.id) ?? [];
      list.push({ edge, end: inc.end });
      ctx.incident.set(inc.id, list);
    }
  }
  return ctx;
}

/**
 * 元データの隣接枝角度が 30° 未満なら鋭角警告を出す
 * @param ctx レイアウト状態
 * @param node ノード
 */
function warnAcute(ctx: LayoutContext, node: MapNode): void {
  const list = sortedIncidence(ctx, node.id);
  if (list.length < 2) return;
  const acute = list.some((arm, i) => ccwGap(arm.angle, list[(i + 1) % list.length].angle) < ACUTE_ANGLE);
  if (acute) ctx.warnings.push({ code: 'ACUTE_INTERSECTION', nodeId: node.id, x: node.x, y: node.y });
}

/**
 * 直進関係（ほぼ反対向き）の枝が他にあるか
 * @param arm 対象の枝
 * @param all 同じノードの全枝
 * @returns 直進関係にあれば true
 */
function isStraightThrough(arm: AngledIncidence, all: AngledIncidence[]): boolean {
  return all.some((o) => o !== arm && angleDiff(o.angle, arm.angle) >= Math.PI - STRAIGHT_TOLERANCE);
}

/**
 * 浅角度の組から曲げる枝を選ぶ（車線数 → 車道幅 → 直進関係 → ID 辞書順）
 * @param a 枝 A
 * @param b 枝 B
 * @param all 同じノードの全枝
 * @returns 曲げる枝が a なら true
 */
function shouldBendFirst(a: AngledIncidence, b: AngledIncidence, all: AngledIncidence[]): boolean {
  const la = ROAD_LANE_COUNT[a.edge.roadProfile];
  const lb = ROAD_LANE_COUNT[b.edge.roadProfile];
  if (la !== lb) return la < lb;
  const wa = ROAD_WIDTH_METERS[a.edge.roadProfile];
  const wb = ROAD_WIDTH_METERS[b.edge.roadProfile];
  if (wa !== wb) return wa < wb;
  const sa = isStraightThrough(a, all);
  const sb = isStraightThrough(b, all);
  if (sa !== sb) return !sa;
  return a.edge.id > b.edge.id;
}

interface BendPlan {
  bendee: AngledIncidence;
  partner: AngledIncidence;
  target: number;
  gap: number;
}

/**
 * 曲げた後の向き（相手枝から 90°。反対側の枝と 60° 取れなければ二等分方向）
 * @param partner 曲げない側の枝
 * @param far 曲げる枝の反対側の隣接枝
 * @param side 曲げる枝が相手枝の反時計回り側なら +1、時計回り側なら −1
 * @returns 目標角度（確保できなければ null）
 */
function bendTarget(partner: AngledIncidence, far: AngledIncidence, side: number): number | null {
  const target = partner.angle + side * (Math.PI / 2);
  if (angleDiff(target, far.angle) >= SHALLOW_ANGLE) return target;
  const span = side > 0 ? norm2pi(far.angle - partner.angle) : norm2pi(partner.angle - far.angle);
  return span / 2 < SHALLOW_ANGLE ? null : partner.angle + side * (span / 2);
}

/**
 * 隣接枝の組 (i, i+1) が浅角度なら曲げ計画を作る
 * @param arms 角度昇順の枝
 * @param i 組の先頭インデックス
 * @param tried 試行済みの枝キー（破壊的に追加）
 * @returns 曲げ計画（対象外なら null）
 */
function planForPair(arms: AngledIncidence[], i: number, tried: Set<string>): BendPlan | null {
  const n = arms.length;
  const a = arms[i];
  const b = arms[(i + 1) % n];
  const gap = ccwGap(a.angle, b.angle);
  // 座標丸めでちょうど 60° の入力が曲げ対象にならないよう許容を設ける
  if (gap >= SHALLOW_ANGLE - SHALLOW_TOLERANCE) return null;
  const bendA = shouldBendFirst(a, b, arms);
  const bendee = bendA ? a : b;
  const key = `${bendee.edge.id}|${bendee.end}`;
  if (tried.has(key)) return null;
  tried.add(key);
  const side = bendA ? -1 : 1;
  const far = arms[(arms.indexOf(bendee) + side + n) % n];
  const partner = bendA ? b : a;
  const target = bendTarget(partner, far, side);
  return target === null ? null : { bendee, partner, target, gap };
}

/**
 * 次に曲げる浅角度の枝を探す
 * @param arms 角度昇順の枝
 * @param tried 試行済みの枝キー
 * @returns 曲げ計画（無ければ null）
 */
function findBend(arms: AngledIncidence[], tried: Set<string>): BendPlan | null {
  for (let i = 0; i < arms.length; i++) {
    const plan = planForPair(arms, i, tried);
    if (plan) return plan;
  }
  return null;
}

/**
 * 浅角度の枝を L 字に曲げた外向き中心線を作る（road_geometry_and_junction_spec §4.3）
 * @param node ノード座標
 * @param outward 元の外向き中心線
 * @param plan 曲げ計画
 * @returns 曲げた外向き中心線（エッジが短く曲げられない場合は null）
 */
function bendOutward(node: Vec2, outward: Vec2[], plan: BendPlan): Vec2[] | null {
  const len = polylineLength(outward);
  if (len < BEND_MIN_EDGE_LENGTH) return null;
  const partnerOuter = outerHalfOf(plan.partner);
  const l1 = Math.min(partnerOuter + BEND_CLEARANCE, 0.35 * len);
  // 合流点は、元の中心線が相手枝の占有幅（相手外縁＋自分の外縁）から抜ける位置以降に取る
  const sinGap = Math.max(Math.sin(plan.gap), 1e-3);
  const clear = (partnerOuter + outerHalfOf(plan.bendee) + BEND_JOIN_MARGIN) / sinGap;
  const s = Math.min(Math.max(l1 / sinGap, clear, 1.5 * l1), BEND_JOIN_MAX_RATIO * len);
  const k: Vec2 = [node[0] + Math.cos(plan.target) * l1, node[1] + Math.sin(plan.target) * l1];
  const rest = trimPolyline(outward, s, 0);
  return filletPolyline([node, k, ...rest], Math.max(7, roadHalfWidth(plan.bendee.edge.roadProfile) + 1));
}

/**
 * 高速道路の線だけが集まる接続点か（浅い角度で合流・分岐するので、交差点の規則を当てない。§9.7）
 * @param ctx レイアウト状態
 * @param nodeId ノード ID
 * @returns 高速道路の線だけなら true
 */
function isExpresswayNode(ctx: LayoutContext, nodeId: string): boolean {
  return ctx.incident.get(nodeId)?.every(({ edge }) => edge.roadClass === 'expressway') ?? false;
}

/**
 * 度数 3 以上のノードで浅角度の枝を L 字に曲げる（中心線を更新する）
 * @param ctx レイアウト状態
 * @param node ノード
 */
function applyShallowBends(ctx: LayoutContext, node: MapNode): void {
  const degree = ctx.incident.get(node.id)?.length ?? 0;
  if (degree < 3 || isWaypointNodeId(node.id)) return;
  const tried = new Set<string>();
  for (let iter = 0; iter < degree; iter++) {
    const plan = findBend(sortedIncidence(ctx, node.id), tried);
    if (!plan) return;
    const shaped = bendOutward([node.x, node.y], outwardOf(ctx, plan.bendee), plan);
    if (!shaped) continue;
    ctx.lines.set(plan.bendee.edge.id, plan.bendee.end === 'from' ? shaped : [...shaped].reverse());
    ctx.bent.add(`${node.id}|${plan.bendee.edge.id}|${plan.bendee.end}`);
    ctx.warnings.push({ code: 'SHALLOW_ARM_BENT', nodeId: node.id, edgeId: plan.bendee.edge.id, x: node.x, y: node.y });
  }
}

/**
 * ノードの枝を作る（角度昇順、トリム前）
 * @param ctx レイアウト状態
 * @param node ノード
 * @returns 枝
 */
function buildArms(ctx: LayoutContext, node: MapNode): LayoutArm[] {
  return (ctx.incident.get(node.id) ?? [])
    .map((inc) => {
      const outward = outwardOf(ctx, inc);
      const sw = sidewalksOf(inc);
      const angle = initialAngle(outward);
      return {
        edgeId: inc.edge.id,
        end: inc.end,
        angle,
        trim: 0,
        mouth: [node.x, node.y] as Vec2,
        dir: [Math.cos(angle), Math.sin(angle)] as Vec2,
        halfWidth: roadHalfWidth(inc.edge.roadProfile),
        sidewalkPlus: sw.plus,
        sidewalkMinus: sw.minus,
        bent: ctx.bent.has(`${node.id}|${inc.edge.id}|${inc.end}`),
        outward,
      };
    })
    .sort((x, y) => x.angle - y.angle);
}

/**
 * ノード種別を判定する
 * @param nodeId ノード ID
 * @param degree 度数
 * @param override ノード種別上書き設定
 * @returns 種別
 */
function classify(nodeId: string, degree: number, override?: MapNode['override']): JunctionKind {
  if (degree === 1) return 'dead_end';
  if (override === 'none') return 'none';
  if (degree === 2) return isWaypointNodeId(nodeId) ? 'waypoint' : 'pedestrian_crossing';
  return 'junction';
}

/**
 * 隣接枝の組 (i, j) から口元に課すトリム下限（§4.4）
 * @param ai 枝 i
 * @param aj 枝 j（i の反時計回り側の隣）
 * @returns [i のトリム下限, j のトリム下限]
 */
function pairTrims(ai: LayoutArm, aj: LayoutArm): [number, number] {
  const theta = ccwGap(ai.angle, aj.angle);
  if (theta >= Math.PI - 1e-6) return [0, 0];
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  const hi = ai.halfWidth;
  const hj = aj.halfWidth;
  const wi = hi + ai.sidewalkPlus;
  const wj = hj + aj.sidewalkMinus;
  return [
    Math.max((hj + hi * c) / s + CURB_RETURN_RADIUS, (wj + wi * c) / s + SIDEWALK_CORNER_MARGIN),
    Math.max((hi + hj * c) / s + CURB_RETURN_RADIUS, (wi + wj * c) / s + SIDEWALK_CORNER_MARGIN),
  ];
}

/**
 * 高速道路の合流・分岐で、並んで延びる 2 本の床版が離れるまでの長さ
 * @param a 枝
 * @param b 隣の枝
 * @returns 両方の枝のトリム下限
 */
function mergeTrim(a: LayoutArm, b: LayoutArm): number {
  const gap = a.halfWidth + b.halfWidth + MERGE_DECK_GAP;
  const limit = Math.min(MERGE_TRIM_MAX, polylineLength(a.outward), polylineLength(b.outward));
  let d = 0;
  while (d < limit && dist(pointAtDistance(a.outward, d).point, pointAtDistance(b.outward, d).point) < gap) {
    d += MERGE_TRIM_STEP;
  }
  return d;
}

/**
 * ノードに接続するエッジがすべて鉄道（線路か駅）か判定する
 * @param ctx レイアウト状態
 * @param nodeId ノード ID
 * @returns 鉄道エッジのみ接続していれば true
 */
function isRailOnlyNode(ctx: LayoutContext, nodeId: string): boolean {
  // 接続の一覧は、接続するエッジがあるノードにだけある
  return ctx.incident.get(nodeId)?.every((inc) => isRailEdge(inc.edge)) ?? false;
}

/**
 * 各枝のトリム距離と口元を決める（度数 2 以上）。
 * 鉄道のみ接続するノード（接続・分岐点）は切り詰めを行わず中心線端点をそのまま使う。
 * @param arms 角度昇順の枝（破壊的に更新）
 * @param isNoneNode 交差点なしノードか否か
 * @param isRailOnly 鉄道のみの接続・分岐点か否か
 * @param isMerge 高速道路の線だけの接続点か否か
 */
function assignTrims(arms: LayoutArm[], isNoneNode: boolean, isRailOnly: boolean, isMerge: boolean): void {
  if (isRailOnly) {
    for (const arm of arms) {
      const at = pointAtDistance(arm.outward, 0);
      arm.mouth = at.point;
      arm.dir = at.tangent;
    }
    return;
  }
  const degree = arms.length;
  if (degree < 2) return;
  const need: number[] = arms.map(() => (isNoneNode ? 0 : MIN_TRIM));
  for (let i = 0; i < degree; i++) {
    const j = (i + 1) % degree;
    const isShallow = isMerge && ccwGap(arms[i].angle, arms[j].angle) < SHALLOW_ANGLE;
    const [ti, tj] = isShallow ? Array<number>(2).fill(mergeTrim(arms[i], arms[j])) : pairTrims(arms[i], arms[j]);
    need[i] = Math.max(need[i], ti);
    need[j] = Math.max(need[j], tj);
  }
  arms.forEach((arm, i) => {
    arm.trim = Math.min(need[i], isMerge ? MERGE_TRIM_MAX : MAX_TRIM, MAX_TRIM_RATIO * polylineLength(arm.outward));
    const at = pointAtDistance(arm.outward, arm.trim);
    arm.mouth = at.point;
    arm.dir = at.tangent;
  });
}

/**
 * 口元から法線方向へずらした点
 * @param arm 枝
 * @param off +n 方向のずらし量（m）
 * @returns 点
 */
function mouthOffset(arm: LayoutArm, off: number): Vec2 {
  return [arm.mouth[0] - arm.dir[1] * off, arm.mouth[1] + arm.dir[0] * off];
}

/**
 * 2 次ベジェ（制御点が無ければ直線）の隅曲線を CORNER_SEGMENTS+1 点で返す
 * @param p0 始点
 * @param c 制御点（null なら直線）
 * @param p1 終点
 * @returns 曲線上の点列
 */
function cornerCurve(p0: Vec2, c: Vec2 | null, p1: Vec2): Vec2[] {
  return Array.from({ length: CORNER_SEGMENTS + 1 }, (_, k): Vec2 => {
    const t = k / CORNER_SEGMENTS;
    return c ? quadraticBezierPoint(p0, c, p1, t) : [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t];
  });
}

interface CornerSpec {
  center: Vec2;
  reflex: boolean;
  reach: number;
}

/**
 * 隅曲線の制御点（2 本の縁石線の交点）。直線で結ぶべき場合は null
 * @param spec 隅の条件（ノード座標・外角か・外角で許す交点距離）
 * @param p0 枝 i 側の端点
 * @param d0 枝 i の向き
 * @param p1 枝 j 側の端点
 * @param d1 枝 j の向き
 * @returns 制御点
 */
function cornerControl(spec: CornerSpec, p0: Vec2, d0: Vec2, p1: Vec2, d1: Vec2): Vec2 | null {
  const hit = intersectLines(p0, d0, p1, d1);
  if (!hit || hit.s > 1e-6 || hit.r > 1e-6) return null;
  const c: Vec2 = [p0[0] + d0[0] * hit.s, p0[1] + d0[1] * hit.s];
  if (spec.reflex && dist(c, spec.center) > spec.reach) return null;
  return c;
}

/**
 * 交差点の車道舗装多角形と隅の歩道を作る（§4.5）
 * @param ln レイアウトノード（破壊的に更新）
 * @param center ノード座標
 */
function buildJunctionShape(ln: LayoutNode, center: Vec2): void {
  const { arms } = ln;
  if (arms.length < 2) return;
  const poly: Vec2[] = [];
  arms.forEach((ai, i) => {
    const aj = arms[(i + 1) % arms.length];
    const spec: CornerSpec = {
      center,
      reflex: ccwGap(ai.angle, aj.angle) >= Math.PI - 1e-6,
      reach: Math.max(ai.trim, aj.trim) + 2 * Math.max(ai.halfWidth, aj.halfWidth),
    };
    const a0 = mouthOffset(ai, ai.halfWidth);
    const b1 = mouthOffset(aj, -aj.halfWidth);
    const inner = cornerCurve(a0, cornerControl(spec, a0, ai.dir, b1, aj.dir), b1);
    const oa = mouthOffset(ai, ai.halfWidth + ai.sidewalkPlus);
    const ob = mouthOffset(aj, -(aj.halfWidth + aj.sidewalkMinus));
    const outerSpec = { ...spec, reach: spec.reach + OUTER_CORNER_EXTRA_REACH };
    const outer = cornerCurve(oa, cornerControl(outerSpec, oa, ai.dir, ob, aj.dir), ob);
    poly.push(mouthOffset(ai, -ai.halfWidth), ...inner.slice(0, -1));
    ln.sidewalkCorners.push({ inner, outer });
  });
  ln.carriageway = poly.filter((p, i) => dist(p, poly[(i + poly.length - 1) % poly.length]) > 1e-6);
}

/**
 * 単一ノードのレイアウト（トリム・種別・交差点形状）を構築する
 * @param ctx レイアウト状態
 * @param node 対象ノード
 * @param trimOf トリム記録先マップ
 * @returns 構築したレイアウトノード（接続枝が無ければ null）
 */
function buildLayoutNode(ctx: LayoutContext, node: MapNode, trimOf: Map<string, number>): LayoutNode | null {
  const arms = buildArms(ctx, node);
  if (arms.length === 0) return null;
  const railOnly = isRailOnlyNode(ctx, node.id);
  assignTrims(arms, node.override === 'none', railOnly, isExpresswayNode(ctx, node.id));
  for (const arm of arms) trimOf.set(`${arm.edgeId}|${arm.end}`, arm.trim);
  const ln: LayoutNode = {
    nodeId: node.id,
    kind: railOnly ? 'none' : classify(node.id, arms.length, node.override),
    arms,
    carriageway: [],
    sidewalkCorners: [],
  };
  if (!railOnly) buildJunctionShape(ln, [node.x, node.y]);
  return ln;
}

/**
 * 道路グラフから枝のトリム・浅角度の曲げ・交差点舗装を解決する（road_geometry_and_junction_spec §4）
 * @param nodes ノード
 * @param edges エッジ
 * @returns レイアウト
 */
export function resolveRoadLayout(nodes: MapNode[], edges: MapEdge[]): RoadLayout {
  const ctx = collectEdges(nodes, edges);
  for (const node of nodes) {
    if (isRailOnlyNode(ctx, node.id) || isExpresswayNode(ctx, node.id)) continue;
    warnAcute(ctx, node);
    applyShallowBends(ctx, node);
  }

  const layoutNodes = new Map<string, LayoutNode>();
  const trimOf = new Map<string, number>();
  for (const node of nodes) {
    const ln = buildLayoutNode(ctx, node, trimOf);
    if (ln) layoutNodes.set(node.id, ln);
  }

  const layoutEdges = new Map<string, LayoutEdge>();
  for (const edge of ctx.valid) {
    const centerline = ctx.lines.get(edge.id) ?? [];
    const trimStart = trimOf.get(`${edge.id}|from`) ?? 0;
    const trimEnd = trimOf.get(`${edge.id}|to`) ?? 0;
    layoutEdges.set(edge.id, {
      edgeId: edge.id,
      centerline,
      trimStart,
      trimEnd,
      base: trimPolyline(centerline, trimStart, trimEnd),
    });
  }
  return { nodes: layoutNodes, edges: layoutEdges, warnings: ctx.warnings };
}

const layoutCache = new WeakMap<MapEdge[], { nodes: MapNode[]; layout: RoadLayout }>();

/**
 * プロジェクトの道路レイアウトを取得する（同じ nodes / edges 配列に対してはキャッシュを返す）
 * 建物配置の占有判定など、点ごとに繰り返し参照する処理で見た目と同じ中心線を使うため。
 * @param nodes ノード配列
 * @param edges エッジ配列
 * @returns レイアウト
 */
export function getCachedRoadLayout(nodes: MapNode[], edges: MapEdge[]): RoadLayout {
  const hit = layoutCache.get(edges);
  if (hit && hit.nodes === nodes) return hit.layout;
  const layout = resolveRoadLayout(nodes, edges);
  layoutCache.set(edges, { nodes, layout });
  return layout;
}
