import { segmentProjectionT } from '../math/scalar';
import { type DeckArea, visibleBarrierSpans } from './barrierOpenings';
import { lerp as lerpVec2, offsetPolyline, type Vec2 } from './centerline';

/** 高架床版の厚み [m] */
export const VIADUCT_DECK_THICKNESS = 0.8;
/** 高架左右の壁高欄の幅 [m] */
export const VIADUCT_BARRIER_WIDTH = 0.35;
/** 高架左右の壁高欄の高さ [m]（ジャンプで乗り越え可能） */
export const VIADUCT_BARRIER_HEIGHT = 1.0;
/** 高架橋脚の設置間隔 [m] */
export const VIADUCT_PILLAR_INTERVAL = 28;
/** 高架の終点の手前で、橋脚を置かない長さ [m] */
const VIADUCT_PILLAR_END_MARGIN = 6;
/** 交差点に掛かる橋脚を、線に沿ってずらして探す最大の距離と刻み [m]（隣の橋脚を追い越さないよう、間隔の半分より短い） */
const PIER_SHIFT_MAX = 13;
const PIER_SHIFT_STEP = 1;
/** 探す順のずらし量 [m]（近い順に、手前・先） */
const PIER_SHIFTS = Array.from(
  { length: PIER_SHIFT_MAX / PIER_SHIFT_STEP },
  (_, i) => (i + 1) * PIER_SHIFT_STEP,
).flatMap((d) => [-d, d]);
/** 交差点から脚の中心まで空ける、歩道の外側の距離 [m] */
const PIER_JUNCTION_MARGIN = 2;

/** 壁高欄の物理判定セグメント */
export interface ViaductBarrierSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  zBottom: number;
  zTop: number;
  /** 取付道路を横切る閉鎖壁か（上端が路面のすぐ下にあり、坂を上る車は越えて走る） */
  underDeck?: boolean;
}

/**
 * 高架の床版の外形（壁高欄の外側の左右の縁。中心線の各点に対応し、高さは路面の標高）
 * 投影影の桁の縞と、高架下の暗さの判定に使う（visual_update_daytime_tokyo_spec §7.5）。
 */
export interface ViaductDeckOutline {
  /** 鉄道の外側に鋼製の桁を描く床版。物理判定には使用しない。 */
  rail?: boolean;
  /** 門型架線柱を立てない範囲（駅のホームの区間。上屋の梁で架線を支える。rail_station §3） */
  portalGaps?: readonly DeckArea[];
  /** 左の縁 [x, y, 路面の標高] */
  left: Array<[number, number, number]>;
  /** 右の縁 [x, y, 路面の標高] */
  right: Array<[number, number, number]>;
}

/** ラーメン橋脚の梁の半幅 [m] */
export const PORTAL_BEAM_HALF_THICK = 0.7;

/** 橋脚の物理判定矩形 */
export interface ViaductPillarBox {
  x: number;
  y: number;
  w: number;
  d: number;
  zBottom: number;
  zTop: number;
  kind: 'column' | 'portal';
  /** ラーメン橋脚の梁（左の脚にだけ持たせる。もう一方の脚の中心へ渡す） */
  beam?: { toX: number; toY: number; zBottom: number; halfThick: number };
}

/** 地上道路の参照（橋脚種別判定用） */
export interface GroundRoadRef {
  pts: Vec2[];
  halfWidth: number;
  hasMedian: boolean;
  sidewalkWidth: number;
  /** 始点・終点から、交差点（横断歩道まで）とみなす長さ [m]（交差点でない端は 0。省略時は両端とも交差点でない） */
  junctionEnds?: readonly [number, number];
}

/** 橋脚を立てる位置 */
export interface PillarSite {
  point: Vec2;
  /** 床版の向き（単位ベクトル） */
  tangent: Vec2;
  /** 地面からの床版の高さ [m] */
  height: number;
}

type Vec3 = [number, number, number];

/**
 * 1枚の三角形を頂点配列へ追加する（座標系: [x, z, y]）
 * @param out 出力先頂点配列
 * @param a 頂点A
 * @param b 頂点B
 * @param c 頂点C
 */
function pushTri(out: number[], a: Vec3, b: Vec3, c: Vec3): void {
  out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
}

/**
 * 四角形 (bl, br, tr, tl) を2枚の三角形として頂点配列へ追加する
 * @param out 出力先頂点配列
 * @param bl 左下
 * @param br 右下
 * @param tr 右上
 * @param tl 左上
 */
function pushQuad(out: number[], bl: Vec3, br: Vec3, tr: Vec3, tl: Vec3): void {
  pushTri(out, bl, br, tr);
  pushTri(out, bl, tr, tl);
}

/**
 * 軸平行ボックスをメッシュ頂点配列へ追加する
 * @param out 出力先頂点配列
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w X方向幅
 * @param d Y方向奥行
 * @param z0 底面 Z
 * @param z1 上面 Z
 */
export function pushAxisBox(out: number[], cx: number, cy: number, w: number, d: number, z0: number, z1: number): void {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const x0 = cx - hw;
  const x1 = cx + hw;
  const y0 = cy - hd;
  const y1 = cy + hd;
  pushQuad(out, [x0, z0, y0], [x1, z0, y0], [x1, z1, y0], [x0, z1, y0]);
  pushQuad(out, [x1, z0, y1], [x0, z0, y1], [x0, z1, y1], [x1, z1, y1]);
  pushQuad(out, [x0, z0, y1], [x0, z0, y0], [x0, z1, y0], [x0, z1, y1]);
  pushQuad(out, [x1, z0, y0], [x1, z0, y1], [x1, z1, y1], [x1, z1, y0]);
  pushQuad(out, [x0, z1, y0], [x1, z1, y0], [x1, z1, y1], [x0, z1, y1]);
}

/**
 * 任意の2点 (p0 -> p1) を結ぶ幅付き壁/梁ボックスを生成する
 * @param out 出力先頂点配列
 * @param p0 始点 [x, y]
 * @param p1 終点 [x, y]
 * @param halfThick 半幅 [m]
 * @param z0 底面 Z
 * @param z1 上面 Z（始点側）
 * @param z1End 上面 Z（終点側。省略時は始点側と同じ）
 */
export function pushOrientedWall(
  out: number[],
  p0: Vec2,
  p1: Vec2,
  halfThick: number,
  z0: number,
  z1: number,
  z1End = z1,
): void {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return;
  const nx = (-dy / len) * halfThick;
  const ny = (dx / len) * halfThick;
  const a0: Vec2 = [p0[0] + nx, p0[1] + ny];
  const a1: Vec2 = [p1[0] + nx, p1[1] + ny];
  const b0: Vec2 = [p0[0] - nx, p0[1] - ny];
  const b1: Vec2 = [p1[0] - nx, p1[1] - ny];
  pushQuad(out, [a0[0], z0, a0[1]], [a1[0], z0, a1[1]], [a1[0], z1End, a1[1]], [a0[0], z1, a0[1]]);
  pushQuad(out, [b1[0], z0, b1[1]], [b0[0], z0, b0[1]], [b0[0], z1, b0[1]], [b1[0], z1End, b1[1]]);
  pushQuad(out, [a0[0], z1, a0[1]], [a1[0], z1End, a1[1]], [b1[0], z1End, b1[1]], [b0[0], z1, b0[1]]);
  pushQuad(out, [b0[0], z0, b0[1]], [b1[0], z0, b1[1]], [a1[0], z0, a1[1]], [a0[0], z0, a0[1]]);
}

/**
 * ポリライン区間 i の始点・終点路面標高を取得する
 * @param pts 中心線ポリライン
 * @param zAt 路面標高取得関数
 * @param i 区間インデックス
 * @returns [z0, z1]
 */
function segmentRoadZ(pts: Vec2[], zAt: (p: Vec2, idx: number) => number, i: number): [number, number] {
  return [zAt(pts[i], i), zAt(pts[i + 1], i + 1)];
}

/**
 * 高架・取付道路の床版側面・底面と左右の壁高欄メッシュ・物理セグメントを生成する
 * @param pts 中心線ポリライン
 * @param halfWidth 車道半幅 [m]
 * @param zAt 中心線点に対応する路面標高取得関数
 * @param outVerts 構造物メッシュ頂点出力先
 * @param outBarriers 壁高欄物理セグメント出力先
 * @param outDecks 床版の外形の出力先（任意）
 * @param openings 壁高欄を置かない床版（線路の分岐でつながる相手）
 */
export function emitViaductDeckAndBarriers(
  pts: Vec2[],
  halfWidth: number,
  zAt: (p: Vec2, idx: number) => number,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
  outDecks?: ViaductDeckOutline[],
  openings: readonly DeckArea[] = [],
): void {
  if (pts.length < 2) return;
  const leftInner = offsetPolyline(pts, halfWidth);
  const leftOuter = offsetPolyline(pts, halfWidth + VIADUCT_BARRIER_WIDTH);
  const rightInner = offsetPolyline(pts, -halfWidth);
  const rightOuter = offsetPolyline(pts, -(halfWidth + VIADUCT_BARRIER_WIDTH));
  outDecks?.push({
    left: leftOuter.map((p, i): [number, number, number] => [p[0], p[1], zAt(pts[i], i)]),
    right: rightOuter.map((p, i): [number, number, number] => [p[0], p[1], zAt(pts[i], i)]),
  });

  for (let i = 0; i < pts.length - 1; i++) {
    const [z0, z1] = segmentRoadZ(pts, zAt, i);
    emitDeckUnderside(leftOuter.slice(i, i + 2), rightOuter.slice(i, i + 2), [z0, z1], outVerts);
    const edgeZ: [number, number] = [z0, z1];
    emitBarrierSide(
      [leftInner[i], leftInner[i + 1]],
      [leftOuter[i], leftOuter[i + 1]],
      edgeZ,
      openings,
      false,
      outVerts,
      outBarriers,
    );
    emitBarrierSide(
      [rightInner[i], rightInner[i + 1]],
      [rightOuter[i], rightOuter[i + 1]],
      edgeZ,
      openings,
      true,
      outVerts,
      outBarriers,
    );
  }
}

/**
 * 床版の底面を出力する
 * @param left 左の縁
 * @param right 右の縁
 * @param zs 各点の路面標高
 * @param outVerts 構造物メッシュ頂点出力先
 */
export function emitDeckUnderside(left: Vec2[], right: Vec2[], zs: readonly number[], outVerts: number[]): void {
  for (let i = 0; i < left.length - 1; i++) {
    const [b0, b1] = [zs[i] - VIADUCT_DECK_THICKNESS, zs[i + 1] - VIADUCT_DECK_THICKNESS];
    pushQuad(
      outVerts,
      [left[i][0], b0, left[i][1]],
      [right[i][0], b0, right[i][1]],
      [right[i + 1][0], b1, right[i + 1][1]],
      [left[i + 1][0], b1, left[i + 1][1]],
    );
  }
}

/**
 * 床版の 1 区間の片側に、壁高欄のメッシュ（外側・内側・天端）と物理セグメントを出力する
 * @param inner 内側の縁の始点・終点
 * @param outer 外側の縁の始点・終点
 * @param z 始点・終点の路面標高
 * @param openings 壁高欄を置かない床版
 * @param isRight 進行方向の右側か（面の向きを外へ揃える）
 * @param outVerts 構造物メッシュ頂点出力先
 * @param outBarriers 壁高欄物理セグメント出力先
 */
export function emitBarrierSide(
  inner: [Vec2, Vec2],
  outer: [Vec2, Vec2],
  z: [number, number],
  openings: readonly DeckArea[],
  isRight: boolean,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
): void {
  for (const span of visibleBarrierSpans(inner[0], inner[1], openings)) {
    const [in0, in1] = span.map((t) => lerpVec2(inner[0], inner[1], t));
    const [out0, out1] = span.map((t) => lerpVec2(outer[0], outer[1], t));
    const [z0, z1] = span.map((t) => z[0] + (z[1] - z[0]) * t);
    const ends = [
      { inner: in0, outer: out0, z: z0 },
      { inner: in1, outer: out1, z: z1 },
    ];
    const [a, b] = isRight ? [ends[1], ends[0]] : ends;
    const [topA, topB] = [a.z + VIADUCT_BARRIER_HEIGHT, b.z + VIADUCT_BARRIER_HEIGHT];
    pushQuad(
      outVerts,
      [a.outer[0], a.z - VIADUCT_DECK_THICKNESS, a.outer[1]],
      [b.outer[0], b.z - VIADUCT_DECK_THICKNESS, b.outer[1]],
      [b.outer[0], topB, b.outer[1]],
      [a.outer[0], topA, a.outer[1]],
    );
    pushQuad(
      outVerts,
      [b.inner[0], b.z, b.inner[1]],
      [a.inner[0], a.z, a.inner[1]],
      [a.inner[0], topA, a.inner[1]],
      [b.inner[0], topB, b.inner[1]],
    );
    pushQuad(
      outVerts,
      [a.inner[0], topA, a.inner[1]],
      [a.outer[0], topA, a.outer[1]],
      [b.outer[0], topB, b.outer[1]],
      [b.inner[0], topB, b.inner[1]],
    );
    const zMid = (z0 + z1) * 0.5;
    outBarriers.push({
      x0: in0[0],
      y0: in0[1],
      x1: in1[0],
      y1: in1[1],
      zBottom: zMid,
      zTop: zMid + VIADUCT_BARRIER_HEIGHT,
    });
  }
}

/**
 * 取付道路（ramp）スロープ部の側面スカートメッシュと地上進入防止バリアの上限高さ [m]
 */
const RAMP_SKIRT_MAX_HEIGHT = 5.0;

/** スロープの横断面（スカート壁の左右の縁・路面の標高・地上の標高） */
interface RampSection {
  left: Vec2;
  right: Vec2;
  z: number;
  g: number;
}

/**
 * スカート壁を立てる高さの横断面か（地上から 5.0m 未満）
 * @param s 横断面
 * @returns 立てるなら true
 */
function isSkirted(s: RampSection): boolean {
  return s.z - s.g < RAMP_SKIRT_MAX_HEIGHT;
}

/**
 * 地上からの高さがちょうど 5.0m になる横断面を、区間の途中に作る
 * @param a 始点側の横断面
 * @param b 終点側の横断面（始点側とは 5.0m をはさんで反対の高さ）
 * @returns 5.0m の横断面
 */
function sectionAtSkirtLimit(a: RampSection, b: RampSection): RampSection {
  const h0 = a.z - a.g;
  const t = (RAMP_SKIRT_MAX_HEIGHT - h0) / (b.z - b.g - h0);
  return {
    left: lerpVec2(a.left, b.left, t),
    right: lerpVec2(a.right, b.right, t),
    z: a.z + (b.z - a.z) * t,
    g: a.g + (b.g - a.g) * t,
  };
}

/**
 * 取付道路スロープ1区間分の左右スカート壁と進入防止バリアを出力する
 * @param a 始点側の横断面
 * @param b 終点側の横断面
 * @param outVerts 頂点出力先
 * @param outBarriers バリア出力先
 */
function emitRampSkirtSegment(
  a: RampSection,
  b: RampSection,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
): void {
  const [topA, topB] = [a.z - VIADUCT_DECK_THICKNESS, b.z - VIADUCT_DECK_THICKNESS];
  if (topA > a.g || topB > b.g) {
    const [bottomA, bottomB] = [Math.min(topA, a.g - 0.5), Math.min(topB, b.g - 0.5)];
    pushQuad(
      outVerts,
      [a.left[0], bottomA, a.left[1]],
      [b.left[0], bottomB, b.left[1]],
      [b.left[0], topB, b.left[1]],
      [a.left[0], topA, a.left[1]],
    );
    pushQuad(
      outVerts,
      [b.right[0], bottomB, b.right[1]],
      [a.right[0], bottomA, a.right[1]],
      [a.right[0], topA, a.right[1]],
      [b.right[0], topB, b.right[1]],
    );
  }
  const zMid = (a.z + b.z) * 0.5;
  const gMid = (a.g + b.g) * 0.5;
  if (zMid - gMid < 0.45) return;
  for (const side of ['left', 'right'] as const) {
    const [[x0, y0], [x1, y1]] = [a[side], b[side]];
    outBarriers.push({ x0, y0, x1, y1, zBottom: gMid - 0.5, zTop: zMid - 0.2 });
  }
}

/**
 * 5m打ち切り位置で左右スカートを接続する横断閉鎖壁（両面）と物理バリアを出力する
 * @param s 打ち切り位置の横断面
 * @param outVerts 頂点出力先
 * @param outBarriers バリア出力先
 */
function emitRampCutoffClosure(s: RampSection, outVerts: number[], outBarriers: ViaductBarrierSegment[]): void {
  const zBottom = s.g - 0.5;
  const zTop = s.z - VIADUCT_DECK_THICKNESS;
  for (const [p, q] of [
    [s.left, s.right],
    [s.right, s.left],
  ]) {
    pushQuad(outVerts, [p[0], zBottom, p[1]], [q[0], zBottom, q[1]], [q[0], zTop, q[1]], [p[0], zTop, p[1]]);
  }
  outBarriers.push({
    x0: s.left[0],
    y0: s.left[1],
    x1: s.right[0],
    y1: s.right[1],
    zBottom,
    zTop: s.z - 0.2,
    underDeck: true,
  });
}

/**
 * 横断面の間のうち、地上から 5.0m 未満の範囲にスカート壁を立て、途中で打ち切った所を閉じる
 * @param a 始点側の横断面
 * @param b 終点側の横断面
 * @param outVerts 頂点出力先
 * @param outBarriers バリア出力先
 */
function emitRampSkirtBetween(
  a: RampSection,
  b: RampSection,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
): void {
  if (!isSkirted(a) && !isSkirted(b)) return;
  const start = isSkirted(a) ? a : sectionAtSkirtLimit(a, b);
  const end = isSkirted(b) ? b : sectionAtSkirtLimit(a, b);
  emitRampSkirtSegment(start, end, outVerts, outBarriers);
  if (start !== a) emitRampCutoffClosure(start, outVerts, outBarriers);
  if (end !== b) emitRampCutoffClosure(end, outVerts, outBarriers);
}

/**
 * 取付道路（`ramp`）スロープ側面に地上との隙間を塞ぐスカート壁と進入防止バリアを生成する
 * 地上から 5.0m 未満の区間のみスカートを生成し、5.0m 以上となった箇所で打ち切って反対側スカートと閉鎖壁で接続する。
 * @param pts 中心線ポリライン
 * @param halfWidth 車道半幅 [m]
 * @param zAt スロープ路面標高取得関数
 * @param groundAt 地上標高取得関数
 * @param outVerts 構造物メッシュ頂点出力先
 * @param outBarriers 進入防止バリアセグメント出力先
 */
export function emitRampSkirts(
  pts: Vec2[],
  halfWidth: number,
  zAt: (p: Vec2, idx: number) => number,
  groundAt: (p: Vec2) => number,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
): void {
  const skirtHalf = halfWidth + VIADUCT_BARRIER_WIDTH;
  const leftOuter = offsetPolyline(pts, skirtHalf);
  const rightOuter = offsetPolyline(pts, -skirtHalf);
  const sections = pts.map((p, i): RampSection => {
    const [left, right] = [leftOuter[i], rightOuter[i]];
    return { left, right, z: zAt(p, i), g: (groundAt(left) + groundAt(right)) * 0.5 };
  });

  for (let i = 0; i < sections.length - 1; i++) {
    emitRampSkirtBetween(sections[i], sections[i + 1], outVerts, outBarriers);
  }
}

/**
 * 高架交差点の隅角部ポリラインに沿って壁高欄を追加する（接点の車道口元は開放する）
 * @param cornerPoly 隅角部ポリライン
 * @param zAt 標高関数
 * @param outVerts 出力先頂点配列
 * @param outBarriers 出力先壁高欄セグメント配列
 * @param openings 壁高欄を置かない床版（線路の分岐でつながる線）
 */
export function emitViaductCornerBarrier(
  cornerPoly: Vec2[],
  zAt: (p: Vec2) => number,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
  openings: readonly DeckArea[] = [],
): void {
  for (let i = 0; i < cornerPoly.length - 1; i++) {
    const p0 = cornerPoly[i];
    const p1 = cornerPoly[i + 1];
    const z = (zAt(p0) + zAt(p1)) * 0.5;
    const top = z + VIADUCT_BARRIER_HEIGHT;
    for (const span of visibleBarrierSpans(p0, p1, openings)) {
      const [a, b] = span.map((t) => lerpVec2(p0, p1, t));
      pushOrientedWall(outVerts, a, b, VIADUCT_BARRIER_WIDTH * 0.5, z - VIADUCT_DECK_THICKNESS, top);
      outBarriers.push({ x0: a[0], y0: a[1], x1: b[0], y1: b[1], zBottom: z, zTop: top });
    }
  }
}

/** 点から折れ線への投影 */
interface PolylineProjection {
  dist: number;
  closest: Vec2;
  dir: Vec2;
  along: number;
  total: number;
}

/**
 * 点からポリライン上の最近傍点と接線方向・距離を求める
 * @param p 対象点
 * @param pts ポリライン
 * @returns 最近傍情報（along は始点からの長さ、total は全長）
 */
function projectPointToPolyline(p: Vec2, pts: Vec2[]): PolylineProjection {
  let bestDist = Infinity;
  let along = 0;
  let total = 0;
  let [x, y] = pts[0];
  let [dirX, dirY] = [1, 0];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-8) continue;
    const t = segmentProjectionT(p[0], p[1], a[0], a[1], b[0], b[1], 1e-8);
    const cx = a[0] + dx * t;
    const cy = a[1] + dy * t;
    const d = Math.hypot(p[0] - cx, p[1] - cy);
    const len = Math.sqrt(lenSq);
    if (d < bestDist) {
      bestDist = d;
      x = cx;
      y = cy;
      dirX = dx / len;
      dirY = dy / len;
      along = total + len * t;
    }
    total += len;
  }
  return { dist: bestDist, closest: [x, y], dir: [dirX, dirY], along, total };
}

/**
 * 地上の交差点（車道・横断歩道・隅の歩道）に掛かる位置か
 * @param p 脚の中心
 * @param groundRoads 地上道路参照一覧
 * @returns 交差点に掛かるなら true
 */
function isInJunction(p: Vec2, groundRoads: readonly GroundRoadRef[]): boolean {
  return groundRoads.some(({ pts, halfWidth, sidewalkWidth, junctionEnds }) => {
    if (!junctionEnds) return false;
    const { dist, along, total } = projectPointToPolyline(p, pts);
    if (dist > halfWidth + sidewalkWidth + PIER_JUNCTION_MARGIN) return false;
    return along < junctionEnds[0] || total - along < junctionEnds[1];
  });
}

/**
 * 各地点の真下の地上道路を調べ、柱式橋脚またはラーメン橋脚を設置する
 * 交差点に掛かる橋脚は線に沿って前後へずらし、ずらす先が無ければ置かない（road_geometry_and_junction §5）。
 * スロープ（取付道路等）にも対応できるよう、橋脚位置の補間路面標高と地上標高の差が minClearanceMeters 以上の場合のみ設置する。
 * @param pts 高架中心線ポリライン
 * @param zAt 高架路面標高取得関数
 * @param groundAt 地上標高取得関数
 * @param groundRoads 地上道路参照一覧
 * @param outVerts 出力先頂点配列
 * @param outPillars 出力先橋脚物理配列
 * @param minClearanceMeters 橋脚を設置する最小路面-地上高低差 [m]（既定 2.0、ramp時は 5.0）
 * @param planLegs 下段の床版をまたぐ脚の位置（undefined なら通常の橋脚、null なら橋脚を置かない）
 */
export function emitViaductPillars(
  pts: Vec2[],
  zAt: (p: Vec2, idx: number) => number,
  groundAt: (p: Vec2) => number,
  groundRoads: GroundRoadRef[],
  outVerts: number[],
  outPillars: ViaductPillarBox[],
  minClearanceMeters = 2.0,
  planLegs?: (site: PillarSite) => [Vec2, Vec2] | null | undefined,
): void {
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cum[cum.length - 1];
  if (total < 16) return;

  const first = Math.min(total * 0.5, VIADUCT_PILLAR_INTERVAL * 0.5);
  const count = Math.floor((total - VIADUCT_PILLAR_END_MARGIN - first) / VIADUCT_PILLAR_INTERVAL) + 1;
  const positions = Array.from({ length: count }, (_, k) => first + k * VIADUCT_PILLAR_INTERVAL);
  const reqHeight = Math.max(minClearanceMeters, 2.0 + VIADUCT_DECK_THICKNESS);
  /**
   * 中心線上の位置に立てる橋脚を決める
   * @param s 始点からの長さ [m]
   * @returns 橋脚（高さが足りない・立てる場所が無いなら null）
   */
  const planAt = (s: number): Pier | null => {
    const end = cum.findIndex((c) => c >= s);
    const start = end - 1;
    const t = (s - cum[start]) / (cum[end] - cum[start]);
    const p = lerpVec2(pts[start], pts[end], t);
    const deckZ0 = zAt(pts[start], start);
    const deckZ = deckZ0 + (zAt(pts[end], end) - deckZ0) * t;
    const gz = groundAt(p);
    if (deckZ - gz < reqHeight) return null;
    const pillarTop = deckZ - VIADUCT_DECK_THICKNESS;
    const length = cum[end] - cum[start];
    const tangent: Vec2 = [(pts[end][0] - pts[start][0]) / length, (pts[end][1] - pts[start][1]) / length];
    const legs = planLegs?.({ point: p, tangent, height: deckZ - gz });
    if (legs === null) return null;
    if (legs) return { feet: legs, zBottoms: [groundAt(legs[0]), groundAt(legs[1])], pillarTop };
    return planSinglePier(p, gz, pillarTop, groundRoads);
  };
  for (const s of positions) {
    const pier = shiftOutOfJunction(s, total, planAt, groundRoads);
    if (pier) emitPier(pier, outVerts, outPillars);
  }
}

/** 立てる橋脚（足が 1 本なら柱式、2 本ならラーメン橋脚） */
type Pier =
  | { feet: [Vec2]; size: number; zBottom: number; pillarTop: number }
  | { feet: [Vec2, Vec2]; zBottoms: [number, number]; pillarTop: number };

/**
 * 橋脚が交差点に掛かるとき、線に沿って近い順に前後へずらして、掛からない位置を探す
 * @param s 本来の位置（始点からの長さ）[m]
 * @param total 線の全長 [m]
 * @param planAt 位置ごとの橋脚
 * @param groundRoads 地上道路参照一覧
 * @returns 橋脚（立てられる位置が無ければ null）
 */
function shiftOutOfJunction(
  s: number,
  total: number,
  planAt: (s: number) => Pier | null,
  groundRoads: readonly GroundRoadRef[],
): Pier | null {
  const pier = planAt(s);
  /**
   * どの足も交差点に掛からないか
   * @param candidate 橋脚
   * @returns 掛からなければ true
   */
  const isClear = (candidate: Pier): boolean => !candidate.feet.some((foot) => isInJunction(foot, groundRoads));
  if (!pier || isClear(pier)) return pier;
  for (const shift of PIER_SHIFTS) {
    const at = s + shift;
    if (at <= 0 || at > total - VIADUCT_PILLAR_END_MARGIN) continue;
    const moved = planAt(at);
    if (moved && isClear(moved)) return moved;
  }
  return null;
}

/**
 * 橋脚を出力する
 * @param pier 橋脚
 * @param outVerts 出力先頂点配列
 * @param outPillars 出力先橋脚物理配列
 */
function emitPier(pier: Pier, outVerts: number[], outPillars: ViaductPillarBox[]): void {
  if ('zBottoms' in pier) {
    emitPortalPillar(pier.feet, pier.zBottoms, pier.pillarTop, outVerts, outPillars);
    return;
  }
  const { size, zBottom, pillarTop: zTop } = pier;
  const [[x, y]] = pier.feet;
  pushAxisBox(outVerts, x, y, size, size, zBottom, zTop);
  outPillars.push({ x, y, w: size, d: size, zBottom, zTop, kind: 'column' });
}

/**
 * 1箇所の橋脚（柱式橋脚またはラーメン橋脚）を、真下の道路に合わせて決める
 * @param p 橋脚基準座標
 * @param gz 地面標高
 * @param pillarTop 橋脚天端標高
 * @param groundRoads 地上道路参照一覧
 * @returns 橋脚
 */
function planSinglePier(p: Vec2, gz: number, pillarTop: number, groundRoads: GroundRoadRef[]): Pier {
  let hitRoad: GroundRoadRef | null = null;
  let hitProj: PolylineProjection | null = null;
  for (const r of groundRoads) {
    const proj = projectPointToPolyline(p, r.pts);
    const totalHalf = r.halfWidth + r.sidewalkWidth;
    if (proj.dist <= totalHalf + 1.0 && (!hitProj || proj.dist < hitProj.dist)) {
      hitRoad = r;
      hitProj = proj;
    }
  }

  if (!hitRoad || !hitProj) {
    // 真下に道路が無い場合 → 柱式橋脚
    return { feet: [p], size: 1.8, zBottom: gz, pillarTop };
  }

  if (hitRoad.hasMedian) {
    // 中央分離帯付き道路がある場合 → 分離帯に柱式橋脚
    return { feet: [hitProj.closest], size: 1.1, zBottom: gz, pillarTop };
  }

  // それ以外の道路がある場合 → ラーメン橋脚（地上部の道路外まで伸びる門型構造）
  const nx = -hitProj.dir[1];
  const ny = hitProj.dir[0];
  const spanHalf = hitRoad.halfWidth + hitRoad.sidewalkWidth + 1.5;
  const leftLeg: Vec2 = [hitProj.closest[0] + nx * spanHalf, hitProj.closest[1] + ny * spanHalf];
  const rightLeg: Vec2 = [hitProj.closest[0] - nx * spanHalf, hitProj.closest[1] - ny * spanHalf];
  return { feet: [leftLeg, rightLeg], zBottoms: [gz, gz], pillarTop };
}

/**
 * 左右の脚を梁で結んだラーメン橋脚を配置する
 * @param legs 脚の中心
 * @param zBottoms 脚ごとの足元の標高
 * @param pillarTop 橋脚天端標高
 * @param outVerts 出力先頂点配列
 * @param outPillars 出力先橋脚物理配列
 */
function emitPortalPillar(
  legs: [Vec2, Vec2],
  zBottoms: [number, number],
  pillarTop: number,
  outVerts: number[],
  outPillars: ViaductPillarBox[],
): void {
  const [leftLeg, rightLeg] = legs;
  const beamBottom = Math.max(Math.max(...zBottoms) + 4.5, pillarTop - 1.2);
  pushAxisBox(outVerts, leftLeg[0], leftLeg[1], 1.2, 1.2, zBottoms[0], pillarTop);
  pushAxisBox(outVerts, rightLeg[0], rightLeg[1], 1.2, 1.2, zBottoms[1], pillarTop);
  pushOrientedWall(outVerts, leftLeg, rightLeg, PORTAL_BEAM_HALF_THICK, beamBottom, pillarTop);
  outPillars.push(
    {
      x: leftLeg[0],
      y: leftLeg[1],
      w: 1.2,
      d: 1.2,
      zBottom: zBottoms[0],
      zTop: pillarTop,
      kind: 'portal',
      beam: { toX: rightLeg[0], toY: rightLeg[1], zBottom: beamBottom, halfThick: PORTAL_BEAM_HALF_THICK },
    },
    { x: rightLeg[0], y: rightLeg[1], w: 1.2, d: 1.2, zBottom: zBottoms[1], zTop: pillarTop, kind: 'portal' },
  );
}
