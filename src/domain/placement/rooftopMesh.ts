import { pointsBounds } from '../math/bounds';
import { evenPositions } from '../math/cellGrid';
import { rectPolygon as rectPoly } from '../math/scalar';
import type { SunState } from '../vfx/sunPath';
import type { ProceduralBuildingDescriptor } from './proceduralStructures';
import { type Vec2, type RoofClip, ccw, clipConvex, roofClipRect, clampToRoofClip } from './roofClip';
import { type PipeStrip, routeRoofPipe } from './roofPipes';
import { roofTopRings, roofTopZ } from './roofRings';
import { insideDistance, type RooftopItem, type RooftopItemKind, type RooftopPlan } from './rooftopPlan';
import { turnPoint, turnShadows, turnTriangles } from './rooftopRotation';
import type { ExposedWall } from './structures/StationPieces';
export {
  type Vec3,
  type RoofTriangles,
  type RoofDetail,
  type RooftopShadow,
  HELIPAD_COLORS,
  AVIATION_LIGHT_MIN_HEIGHT,
  newRoofTriangles,
  rooftopItemTriangleCount,
  billboardSpan,
  emitRooftopItem,
} from './rooftopEquipment';
import {
  type Vec3,
  type Rgb,
  type RoofTriangles,
  markDetail,
  type RooftopShadow,
  AVIATION_LIGHT_MIN_HEIGHT,
  AVIATION_LIGHT_LIFT,
  CROWN_ANTENNA_HEIGHT,
  newRoofTriangles,
  lin,
  flat,
  box,
  fenceWalls,
  itemBox,
  emitRooftopItem,
  surfaceColor,
} from './rooftopEquipment';

export { type Vec2, type RoofClip, clipConvex, roofClipRect, clampToRoofClip } from './roofClip';

/** チャンクあたりの三角形の上限（§5.1） */
export const ROOFTOP_TRIANGLE_BUDGET = { low: 2000, medium: 6000, high: 12000 } as const;
/** 押さえコンクリートの伸縮目地の間隔・幅 [m]・高さ・暗さ */
const JOINT_SPACING = 3;
const JOINT_WIDTH = 0.08;
const JOINT_LIFT = 0.03;
const JOINT_DARKNESS = 0.75;
/** パラペットの高さ・厚さ [m]・天端（笠木）の色（§5.2） */
export const PARAPET_HEIGHT = 0.6;
export const PARAPET_THICKNESS = 0.3;
export const PARAPET_CAP_HEX = 0xdcdad4;
/** 屋上の影の屋上面からの高さ・不透明度（太陽の濃さ 1 のとき。§10.6） */
export const ROOFTOP_SHADOW_LIFT = 0.05;
export const ROOFTOP_SHADOW_OPACITY = 0.58;

/**
 * 押さえコンクリートの伸縮目地（3m ごと。屋上の多角形で切り取る）
 * @param plan 配置
 * @param out 出力先
 */
export function emitRoofJoints(plan: RooftopPlan, out: RoofTriangles): void {
  if (plan.surface !== 'concrete') return;
  const rgb = surfaceColor(plan, JOINT_DARKNESS);
  const h = plan.z + JOINT_LIFT;
  for (const ring of plan.rings) {
    for (const strip of jointStrips(ring)) {
      const clipped = clipConvex(strip, ring);
      if (clipped.length > 0) flat(out, clipped, h, rgb);
    }
  }
}

/**
 * 多角形の外接矩形に 3m ごとに引いた目地の帯（切り取る前）
 * @param ring 多角形
 * @returns 帯の列
 */
function jointStrips(ring: ReadonlyArray<Vec2>): Vec2[][] {
  const { minX: x0, maxX: x1, minY: y0, maxY: y1 } = pointsBounds(ring);
  const hw = JOINT_WIDTH / 2;
  const strips: Vec2[][] = [];
  // 外接矩形の縁ちょうどには引かない
  for (const x of evenPositions(x0 + JOINT_SPACING, x1 - 1e-3, JOINT_SPACING))
    strips.push(rectPoly(x - hw, y0 - 1, x + hw, y1 + 1));
  for (const y of evenPositions(y0 + JOINT_SPACING, y1 - 1e-3, JOINT_SPACING))
    strips.push(rectPoly(x0 - 1, y - hw, x1 + 1, y + hw));
  return strips;
}

/**
 * 影の頂点（足元の点・高さ）を今の太陽でずらし、屋上の矩形へ収めた位置（頂点シェーダと同じ計算。§10.6）
 * @param p 足元の点
 * @param h 高さ [m]
 * @param clip 屋上の矩形
 * @param sun 今の太陽
 * @param out 書き込み先
 * @returns out
 */
export function rooftopShadowVertex(
  p: Readonly<Vec2>,
  h: number,
  clip: Readonly<RoofClip>,
  sun: Readonly<SunState>,
  out: Vec2 = [0, 0],
): Vec2 {
  const len = h * sun.lengthPerMeter;
  return clampToRoofClip(p[0] + sun.dirX * len, p[1] + sun.dirY * len, clip, out);
}

/**
 * 設備が屋上面に落とす影（足元の矩形を高さ 0〜h で掃引した柱。機械置場は囲いの壁ごと。§10.6）
 * @param it 設備
 * @param plan 配置
 * @param out 出力先
 * @param inset 屋上の矩形を内側へ縮める量（既定はパラペットの厚さ）
 */
export function emitItemShadow(
  it: RooftopItem,
  plan: RooftopPlan,
  out: RooftopShadow[],
  inset: number = PARAPET_THICKNESS,
): void {
  if (it.z > plan.z + 1e-6 || it.kind === 'green_roof' || it.kind === 'helipad') return;
  const clip = roofClipRect(plan.rings[it.ring], inset);
  const boxes = it.kind === 'mech_yard' ? fenceWalls(it) : [itemBox(it, 0, 0)];
  for (const b of boxes) {
    out.push({ poly: rectPoly(b.x0, b.y0, b.x1, b.y1), z: plan.z + ROOFTOP_SHADOW_LIFT, h: it.h, clip });
  }
}

/**
 * 凸多角形を各辺から w だけ内側へ寄せる
 * @param ring 凸多角形
 * @param w 幅
 * @returns 内側の多角形
 */
function offsetInward(ring: ReadonlyArray<Vec2>, w: number): Vec2[] {
  const p = ccw(ring);
  const n = p.length;
  const lines = p.map((a, i) => {
    const b = p[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    return { a: [a[0] + nx * w, a[1] + ny * w] as Vec2, d: [b[0] - a[0], b[1] - a[1]] as Vec2 };
  });
  return lines.map((cur, i) => {
    const prev = lines[(i - 1 + n) % n];
    const den = prev.d[0] * cur.d[1] - prev.d[1] * cur.d[0];
    if (Math.abs(den) < 1e-12) return cur.a;
    const t = ((cur.a[0] - prev.a[0]) * cur.d[1] - (cur.a[1] - prev.a[1]) * cur.d[0]) / den;
    return [prev.a[0] + prev.d[0] * t, prev.a[1] + prev.d[1] * t];
  });
}

/**
 * パラペットの天端（高さ 0.6m・厚さ 0.3m の明るい笠木。立ち上がりの面は真上から見えないので描かない。§5.2）
 * @param plan 配置
 * @param out 出力先
 */
export function emitParapets(plan: RooftopPlan, out: RoofTriangles): void {
  const cap = lin(PARAPET_CAP_HEX);
  const z1 = plan.z + PARAPET_HEIGHT;
  if (plan.edges) {
    for (const strip of plan.edges.map(parapetStrip)) {
      flat(out, strip, z1, cap);
      markDetail(out, 2, 12);
    }
    return;
  }
  for (const ring of plan.rings) {
    const outer = ccw(ring);
    const inner = offsetInward(outer, PARAPET_THICKNESS);
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      flat(out, [outer[i], outer[j], inner[j], inner[i]], z1, cap);
      markDetail(out, 2, 12);
    }
  }
}

/**
 * 壁 1 枚の上の、パラペットの天端の帯
 * @param wall 外に面した壁
 * @returns 帯の四隅（反時計回り）
 */
function parapetStrip(wall: ExposedWall): Vec2[] {
  const { from, to, normal } = wall;
  /**
   * 壁の点を屋上の内側へずらす
   * @param p 点
   * @returns ずらした点
   */
  const inner = (p: Vec2): Vec2 => [p[0] - normal[0] * PARAPET_THICKNESS, p[1] - normal[1] * PARAPET_THICKNESS];
  return ccw([from, to, inner(to), inner(from)]);
}

/**
 * パラペットが屋上の内側へ落とす影（全辺の天端の帯を高さ 0〜0.6m で掃引した柱。太陽の向きで落ちる辺が変わる。
 * 外へ向かう辺の影は屋上の矩形の縁に潰れて見えない。§10.6）
 * @param plan 配置
 * @param out 出力先
 */
export function emitParapetShadows(plan: RooftopPlan, out: RooftopShadow[]): void {
  // 棟の一部だけを囲む縁は、影を留める屋上の範囲が 1 つの矩形にならないため、影を描かない
  if (plan.edges) return;
  for (const ring of plan.rings) {
    const outer = ccw(ring);
    const inner = offsetInward(outer, PARAPET_THICKNESS);
    const clip = roofClipRect(ring, PARAPET_THICKNESS);
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      out.push({
        poly: [outer[i], outer[j], inner[j], inner[i]],
        z: plan.z + ROOFTOP_SHADOW_LIFT,
        h: PARAPET_HEIGHT,
        clip,
      });
    }
  }
}

/**
 * 出力先へ別の出力をつなげる
 * @param out 出力先
 * @param add 追加分
 */
function append(out: RoofTriangles, add: RoofTriangles): void {
  for (const detail of add.details ?? [])
    (out.details ??= []).push({ ...detail, first: detail.first + out.positions.length / 9 });
  for (const v of add.positions) out.positions.push(v);
  for (const v of add.colors) out.colors.push(v);
}

/**
 * 上限で残す優先度（平面の面積。囲いの中の設備は囲いの面積で、囲いのすぐ後に並ぶ）
 * @param it 設備
 * @param plan 配置
 * @returns 優先度（大きいほど先に残す）
 */
function dropPriority(it: RooftopItem, plan: RooftopPlan): number {
  if (!it.inYard) return it.w * it.d;
  const yard = plan.items.find((y) => y.kind === 'mech_yard');
  return yard ? yard.w * yard.d - 1e-6 * (1 + plan.items.indexOf(it)) : it.w * it.d;
}

/** チャンクの三角形の組み立て方 */
export interface RooftopBuildOptions {
  /** 描画時は影の掃引メッシュと配管も上限に含め、目地はシェーダで描く */
  renderDetails?: boolean;
  /** パラペットと目地を描くか（Low は描かない。既定は描く） */
  parapets?: boolean;
}

/** チャンクの屋上の組み立て結果 */
export interface RooftopBuildResult extends RoofTriangles {
  /** 上限で間引いた設備数 */
  droppedItems: number;
  /** 残した設備の種類 */
  keptKinds: Set<RooftopItemKind>;
  /** 屋上の影（パラペットと残した設備の分。描画時は上限内に収める） */
  shadows: RooftopShadow[];
}

/**
 * チャンク内の全屋上の三角形（パラペットを先に出し、設備は平面の大きい順に（囲いの中の設備は囲いと一緒に）、目地は最後に上限まで。§5.1）
 * @param plans チャンク内の配置
 * @param budget 三角形の上限
 * @param opts 組み立て方
 * @returns 三角形・間引いた設備数・残した設備の種類・屋上の影
 */
export function buildRooftopTriangles(
  plans: ReadonlyArray<RooftopPlan>,
  budget: number,
  opts: RooftopBuildOptions = {},
): RooftopBuildResult {
  const parapets = opts.parapets ?? true;
  const out = newRoofTriangles();
  const shadows: RooftopShadow[] = [];
  const limit = opts.renderDetails ? Math.floor(budget * 0.78) : budget;
  if (parapets) emitRoofEdges(plans, out, shadows, limit);
  const { used, dropped, keptKinds, kept } = emitItemsWithinBudget(plans, limit, out, shadows, parapets);
  if (opts.renderDetails) {
    if (parapets) {
      const pipeLimit = Math.floor(budget * 0.86);
      emitRoofPipes(plans, kept, out, pipeLimit);
      emitRoofWalkways(plans, kept, out, pipeLimit);
    }
    // 矩形の影は上下 4 面分の三角形と側面 8 三角形。背の高い設備を優先する。
    shadows.sort((a, b) => b.h - a.h);
    shadows.length = Math.min(shadows.length, Math.floor((budget - out.positions.length / 9) / 12));
  } else if (parapets && dropped === 0) emitJointsWithinBudget(plans, budget - used, out);
  return { ...out, droppedItems: dropped, keptKinds, shadows };
}

/**
 * パラペットと影を屋上単位で組み立て、途中で途切れる帯を避ける。
 * @param plans 屋上群
 * @param out 設備の出力
 * @param shadows 影の出力
 * @param limit 三角形上限
 */
function emitRoofEdges(
  plans: readonly RooftopPlan[],
  out: RoofTriangles,
  shadows: RooftopShadow[],
  limit: number,
): void {
  for (const p of plans) {
    if (out.positions.length / 9 + p.rings.reduce((n, r) => n + 2 * r.length, 0) > limit) continue;
    const [first, firstShadow] = [out.positions.length, shadows.length];
    emitParapets(p, out);
    emitParapetShadows(p, shadows);
    turnTriangles(p.turn, out, first);
    turnShadows(p.turn, shadows, firstShadow);
  }
}

/**
 * 設備を平面の大きい順に上限まで積み、残した設備の影を shadows へ積む（上限を超えたら以降は全て間引く）
 * @param plans チャンク内の配置
 * @param budget 三角形の上限
 * @param out 三角形の出力先
 * @param shadows 屋上の影の出力先
 * @param parapets パラペットを描くか（屋上の矩形をパラペットの厚さだけ縮める）
 * @returns 使った三角形数・間引いた設備数・残した設備の種類
 */
function emitItemsWithinBudget(
  plans: ReadonlyArray<RooftopPlan>,
  budget: number,
  out: RoofTriangles,
  shadows: RooftopShadow[],
  parapets: boolean,
): { used: number; dropped: number; keptKinds: Set<RooftopItemKind>; kept: Set<RooftopItem> } {
  const kept = new Set<RooftopItem>();
  const entries = plans.flatMap((plan) => plan.items.map((it) => ({ plan, it, key: dropPriority(it, plan) })));
  entries.sort((a, b) => b.key - a.key);
  const keptKinds = new Set<RooftopItemKind>();
  let used = out.positions.length / 9;
  let dropped = 0;
  for (const { plan, it } of entries) {
    const part = newRoofTriangles();
    emitRooftopItem(it, plan, part);
    const tris = part.positions.length / 9;
    if (dropped > 0 || used + tris > budget) {
      dropped++;
      continue;
    }
    turnTriangles(plan.turn, part, 0);
    append(out, part);
    const firstShadow = shadows.length;
    emitItemShadow(it, plan, shadows, parapets ? PARAPET_THICKNESS : 0);
    turnShadows(plan.turn, shadows, firstShadow);
    used += tris;
    keptKinds.add(it.kind);
    kept.add(it);
  }
  return { used, dropped, keptKinds, kept };
}

/** 屋上の配管の経路 */
interface PipePath {
  strips: PipeStrip[];
  plan: RooftopPlan;
}

/**
 * 単一屋上の塔屋から空調機器への配管経路を予算内で収集する
 * @param plan 屋上計画
 * @param kept 上限内に残った設備
 * @param remaining 残り三角形予算
 * @param paths 経路収集先
 * @returns 更新後の残り予算
 */
function collectPlanPipePaths(plan: RooftopPlan, kept: Set<RooftopItem>, remaining: number, paths: PipePath[]): number {
  const available = plan.items.filter((it) => kept.has(it));
  const source = available.find((it) => it.kind === 'penthouse');
  if (!source) return remaining;
  let budget = remaining;
  for (const target of available) {
    if (target.kind !== 'ac_row' && target.kind !== 'cooling_tower' && target.kind !== 'cubicle') continue;
    const strips = routeRoofPipe(plan, source, target);
    const cost = strips.length * 2;
    if (cost > budget) continue;
    budget -= cost;
    paths.push({ strips, plan });
  }
  return budget;
}

/**
 * 描画される塔屋と空調機器のみをつなぎ、経路単位で上限に収める。
 * @param plans 屋上群
 * @param kept 上限内に残った設備
 * @param out 出力先
 * @param limit 影の枠を除いた上限
 */
function emitRoofPipes(plans: readonly RooftopPlan[], kept: Set<RooftopItem>, out: RoofTriangles, limit: number): void {
  const paths: PipePath[] = [];
  let remaining = limit - out.positions.length / 9;
  for (const plan of plans) {
    remaining = collectPlanPipePaths(plan, kept, remaining, paths);
  }
  // 全経路の平面を先に確保し、余力のある場合だけ経路単位で側面と接地影を追加する。
  for (const { strips, plan } of paths) {
    const extra = strips.length * 10;
    const solid = remaining >= extra;
    if (solid) remaining -= extra;
    const first = out.positions.length;
    emitPipeStrips(strips, plan.z, out, solid);
    turnTriangles(plan.turn, out, first);
  }
}

/**
 * 防水面より上に配管を敷き、断面と接地影を描くための座標を付ける。
 * @param strips 配管経路
 * @param z 屋上の標高
 * @param out 出力先
 * @param solid 立体の配管を建てるか
 */
function emitPipeStrips(strips: PipeStrip[], z: number, out: RoofTriangles, solid: boolean): void {
  for (const r of strips) {
    const footprint = rectPoly(r.x0, r.y0, r.x1, r.y1);
    if (!solid) {
      flat(out, footprint, z + 0.045, lin(0xb4b8b9));
      markDetail(out, 2, 3);
      continue;
    }
    // 安全確認済みの幅 48 cm に影まで収める。直交部では一方の天端を少し上げる。
    const alongX = r.x1 - r.x0 > r.y1 - r.y0;
    flat(out, footprint, z + 0.04, lin(0x3a3e44));
    const duct = {
      x0: r.x0 + 0.045,
      y0: r.y0 + 0.045,
      x1: r.x1 - 0.105,
      y1: r.y1 - 0.105,
      z0: z + 0.055,
      z1: z + (alongX ? 0.34 : 0.31),
    };
    box(out, duct, lin(0x6f767d), lin(0xcbd0d0));
    markDetail(out, 10, 3);
  }
}

/**
 * 保守マットの候補矩形が他設備や屋上外周と干渉しないか判定する
 * @param rect 候補矩形 [x0, y0, x1, y1]
 * @param ring 屋上多角形
 * @param items 屋上上の設備
 * @param source 塔屋
 * @param planZ 屋上の標高
 * @returns 配置可能なら真
 */
function isWalkwayRectClear(
  rect: [number, number, number, number],
  ring: ReadonlyArray<Vec2>,
  items: ReadonlyArray<RooftopItem>,
  source: RooftopItem,
  planZ: number,
): boolean {
  const [x0, y0, x1, y1] = rect;
  if (!rectPoly(x0, y0, x1, y1).every((pt) => insideDistance(ring, pt) >= 0.4)) return false;
  return items.every(
    (it) =>
      it === source ||
      it.ring !== source.ring ||
      it.z > planZ + 0.01 ||
      x1 + 0.1 <= it.x - it.w / 2 ||
      it.x + it.w / 2 + 0.1 <= x0 ||
      y1 + 0.1 <= it.y - it.d / 2 ||
      it.y + it.d / 2 + 0.1 <= y0,
  );
}

/**
 * 塔屋の 4 辺から干渉しない位置を選んで保守用防滑マットを 1 枚置く
 * @param plan 屋上計画
 * @param items 残っている設備
 * @param out 出力先
 * @param matColor マット色
 * @returns 消費した三角形数（0 または 2）
 */
function emitPenthouseWalkwayMat(
  plan: RooftopPlan,
  items: ReadonlyArray<RooftopItem>,
  out: RoofTriangles,
  matColor: Rgb,
): number {
  const source = items.find((it) => it.kind === 'penthouse');
  const ring = source ? plan.rings[source.ring] : undefined;
  if (!source || !ring) return 0;
  const { x, y, w, d } = source;
  const candidates: Array<[number, number, number, number]> = [
    [x - w * 0.45, y + d / 2 + 0.14, x + w * 0.45, y + d / 2 + 1.04],
    [x - w * 0.45, y - d / 2 - 1.04, x + w * 0.45, y - d / 2 - 0.14],
    [x + w / 2 + 0.14, y - d * 0.45, x + w / 2 + 1.04, y + d * 0.45],
    [x - w / 2 - 1.04, y - d * 0.45, x - w / 2 - 0.14, y + d * 0.45],
  ];
  const hit = candidates.find((rect) => isWalkwayRectClear(rect, ring, items, source, plan.z));
  if (!hit) return 0;
  flat(out, rectPoly(hit[0], hit[1], hit[2], hit[3]), plan.z + 0.032, matColor);
  markDetail(out, 2, 13);
  return 2;
}

/**
 * 屋上多角形の各隅内側に排水ドレンを追加する
 * @param ring 屋上多角形
 * @param z 屋上の標高
 * @param out 出力先
 * @param remaining 残り三角形数
 * @param drainColor ドレン色
 * @returns 消費した三角形数
 */
function emitCornerDrains(
  ring: ReadonlyArray<Vec2>,
  z: number,
  out: RoofTriangles,
  remaining: number,
  drainColor: Rgb,
): number {
  if (ring.length < 4 || remaining < 2) return 0;
  const cornerCount = Math.min(4, ring.length, Math.floor(remaining / 2));
  for (let i = 0; i < cornerCount; i++) {
    const [px, py] = ring[i];
    const next = ring[(i + 1) % ring.length];
    const prev = ring[(i + ring.length - 1) % ring.length];
    const l1 = Math.hypot(next[0] - px, next[1] - py) || 1;
    const l2 = Math.hypot(prev[0] - px, prev[1] - py) || 1;
    const cx = px + ((next[0] - px) / l1 + (prev[0] - px) / l2) * 1.15;
    const cy = py + ((next[1] - py) / l1 + (prev[1] - py) / l2) * 1.15;
    flat(out, rectPoly(cx - 0.36, cy - 0.36, cx + 0.36, cy + 0.36), z + 0.028, drainColor);
    markDetail(out, 2, 14);
  }
  return cornerCount * 2;
}

/**
 * 予算に余力がある場合のみ、大型屋上の塔屋脇や空き隅へ保守用防滑マット・排水ドレンを追加する
 * @param plans 屋上群
 * @param kept 上限内に残った設備
 * @param out 出力先
 * @param limit 三角形上限
 */
function emitRoofWalkways(
  plans: readonly RooftopPlan[],
  kept: Set<RooftopItem>,
  out: RoofTriangles,
  limit: number,
): void {
  const matColor = lin(0x4b7d6b);
  const drainColor = lin(0x3a3e42);
  let remaining = limit - out.positions.length / 9;
  for (const plan of plans) {
    if (remaining < 2) return;
    const items = plan.items.filter((it) => kept.has(it));
    const first = out.positions.length;
    remaining -= emitPenthouseWalkwayMat(plan, items, out, matColor);
    if (plan.rings[0]) remaining -= emitCornerDrains(plan.rings[0], plan.z, out, remaining, drainColor);
    turnTriangles(plan.turn, out, first);
  }
}

/**
 * 目地を屋上ごとに残りの上限まで積む
 * @param plans チャンク内の配置
 * @param left 残りの三角形数
 * @param out 出力先
 */
function emitJointsWithinBudget(plans: ReadonlyArray<RooftopPlan>, left: number, out: RoofTriangles): void {
  let rest = left;
  for (const p of plans) {
    const joints = newRoofTriangles();
    emitRoofJoints(p, joints);
    const tris = joints.positions.length / 9;
    if (tris > rest) break;
    turnTriangles(p.turn, joints, 0);
    append(out, joints);
    rest -= tris;
  }
}

/**
 * ヘリポートの四角形の 4 隅の航空障害灯
 * @param plan 屋上の配置
 * @returns 位置 [x, 高さ, y] の列
 */
function helipadLightPositions(plan: RooftopPlan | null): Vec3[] {
  if (!plan) return [];
  const out: Vec3[] = [];
  for (const it of plan.items) {
    if (it.kind !== 'helipad') continue;
    const h = it.z + AVIATION_LIGHT_LIFT;
    for (const sy of [-1, 1]) {
      for (const sx of [-1, 1]) {
        const [x, y] = turnPoint(plan.turn, [it.x + (sx * it.w) / 2, it.y + (sy * it.d) / 2]);
        out.push([x, h, y]);
      }
    }
  }
  return out;
}

/**
 * 航空障害灯の位置（高さ 35m 以上またはヘリポートのある建物の屋上の 4 隅。stepped_crown は頂部アンテナの先端、
 * ヘリポートはその 4 隅にも。§5.3）
 * @param b 建物記述子
 * @param plan 屋上の配置（ヘリポートを探す。無ければ高さだけで決める）
 * @returns 位置 [x, 高さ, y] の列
 */
export function aviationLightPositions(b: ProceduralBuildingDescriptor, plan: RooftopPlan | null = null): Vec3[] {
  const top = roofTopZ(b);
  const pads = helipadLightPositions(plan);
  if (top - b.baseZ < AVIATION_LIGHT_MIN_HEIGHT && pads.length === 0) return [];
  const pts = roofTopRings(b).flat();
  if (pts.length === 0) return [];
  /**
   * 指標が最大の頂点
   * @param score 指標
   * @returns 頂点
   */
  const pick = (score: (p: Vec2) => number): Vec2 => pts.reduce((m, p) => (score(p) > score(m) ? p : m));
  const corners = [
    pick((p) => -p[0] - p[1]),
    pick((p) => p[0] - p[1]),
    pick((p) => -p[0] + p[1]),
    pick((p) => p[0] + p[1]),
  ];
  const out: Vec3[] = corners.map((p): Vec3 => [p[0], top + AVIATION_LIGHT_LIFT, p[1]]);
  if (b.roofShape === 'stepped_crown') out.push([b.x, top + b.roofHeight + CROWN_ANTENNA_HEIGHT, b.y]);
  out.push(...pads);
  return out;
}
