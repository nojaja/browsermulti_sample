import { segmentProjectionT } from '../math/scalar';
import { lerp as lerpVec2, offsetPolyline, type Vec2 } from './centerline';

/** 高架床版の厚み [m] */
export const VIADUCT_DECK_THICKNESS = 0.8;
/** 高架左右の壁高欄の幅 [m] */
export const VIADUCT_BARRIER_WIDTH = 0.35;
/** 高架左右の壁高欄の高さ [m]（ジャンプで乗り越え可能） */
export const VIADUCT_BARRIER_HEIGHT = 1.0;
/** 高架橋脚の設置間隔 [m] */
export const VIADUCT_PILLAR_INTERVAL = 28;

/** 壁高欄の物理判定セグメント */
export interface ViaductBarrierSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  zBottom: number;
  zTop: number;
}

/** 橋脚の物理判定矩形 */
/**
 * 高架の床版の外形（壁高欄の外側の左右の縁。中心線の各点に対応し、高さは路面の標高）
 * 投影影の桁の縞と、高架下の暗さの判定に使う（visual_update_daytime_tokyo_spec §7.5）。
 */
export interface ViaductDeckOutline {
  /** 鉄道の外側に鋼製の桁を描く床版。物理判定には使用しない。 */
  rail?: boolean;
  /** 左の縁 [x, y, 路面の標高] */
  left: Array<[number, number, number]>;
  /** 右の縁 [x, y, 路面の標高] */
  right: Array<[number, number, number]>;
}

/** ラーメン橋脚の梁の半幅 [m] */
export const PORTAL_BEAM_HALF_THICK = 0.7;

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
 * @param z1 上面 Z
 */
function pushOrientedWall(out: number[], p0: Vec2, p1: Vec2, halfThick: number, z0: number, z1: number): void {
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
  pushQuad(out, [a0[0], z0, a0[1]], [a1[0], z0, a1[1]], [a1[0], z1, a1[1]], [a0[0], z1, a0[1]]);
  pushQuad(out, [b1[0], z0, b1[1]], [b0[0], z0, b0[1]], [b0[0], z1, b0[1]], [b1[0], z1, b1[1]]);
  pushQuad(out, [a0[0], z1, a0[1]], [a1[0], z1, a1[1]], [b1[0], z1, b1[1]], [b0[0], z1, b0[1]]);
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
 */
export function emitViaductDeckAndBarriers(
  pts: Vec2[],
  halfWidth: number,
  zAt: (p: Vec2, idx: number) => number,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
  outDecks?: ViaductDeckOutline[],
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
    const b0 = z0 - VIADUCT_DECK_THICKNESS;
    const b1 = z1 - VIADUCT_DECK_THICKNESS;
    const t0 = z0 + VIADUCT_BARRIER_HEIGHT;
    const t1 = z1 + VIADUCT_BARRIER_HEIGHT;

    // 床版底面
    pushQuad(
      outVerts,
      [leftOuter[i][0], b0, leftOuter[i][1]],
      [rightOuter[i][0], b0, rightOuter[i][1]],
      [rightOuter[i + 1][0], b1, rightOuter[i + 1][1]],
      [leftOuter[i + 1][0], b1, leftOuter[i + 1][1]],
    );
    // 左壁高欄（外側・内側・天端）
    pushQuad(
      outVerts,
      [leftOuter[i][0], b0, leftOuter[i][1]],
      [leftOuter[i + 1][0], b1, leftOuter[i + 1][1]],
      [leftOuter[i + 1][0], t1, leftOuter[i + 1][1]],
      [leftOuter[i][0], t0, leftOuter[i][1]],
    );
    pushQuad(
      outVerts,
      [leftInner[i + 1][0], z1, leftInner[i + 1][1]],
      [leftInner[i][0], z0, leftInner[i][1]],
      [leftInner[i][0], t0, leftInner[i][1]],
      [leftInner[i + 1][0], t1, leftInner[i + 1][1]],
    );
    pushQuad(
      outVerts,
      [leftInner[i][0], t0, leftInner[i][1]],
      [leftOuter[i][0], t0, leftOuter[i][1]],
      [leftOuter[i + 1][0], t1, leftOuter[i + 1][1]],
      [leftInner[i + 1][0], t1, leftInner[i + 1][1]],
    );
    // 右壁高欄（外側・内側・天端）
    pushQuad(
      outVerts,
      [rightOuter[i + 1][0], b1, rightOuter[i + 1][1]],
      [rightOuter[i][0], b0, rightOuter[i][1]],
      [rightOuter[i][0], t0, rightOuter[i][1]],
      [rightOuter[i + 1][0], t1, rightOuter[i + 1][1]],
    );
    pushQuad(
      outVerts,
      [rightInner[i][0], z0, rightInner[i][1]],
      [rightInner[i + 1][0], z1, rightInner[i + 1][1]],
      [rightInner[i + 1][0], t1, rightInner[i + 1][1]],
      [rightInner[i][0], t0, rightInner[i][1]],
    );
    pushQuad(
      outVerts,
      [rightOuter[i][0], t0, rightOuter[i][1]],
      [rightInner[i][0], t0, rightInner[i][1]],
      [rightInner[i + 1][0], t1, rightInner[i + 1][1]],
      [rightOuter[i + 1][0], t1, rightOuter[i + 1][1]],
    );

    const zMid = (z0 + z1) * 0.5;
    const zTopMid = (t0 + t1) * 0.5;
    outBarriers.push(
      {
        x0: leftInner[i][0],
        y0: leftInner[i][1],
        x1: leftInner[i + 1][0],
        y1: leftInner[i + 1][1],
        zBottom: zMid,
        zTop: zTopMid,
      },
      {
        x0: rightInner[i][0],
        y0: rightInner[i][1],
        x1: rightInner[i + 1][0],
        y1: rightInner[i + 1][1],
        zBottom: zMid,
        zTop: zTopMid,
      },
    );
  }
}

/**
 * 取付道路（ramp）スロープ部の側面スカートメッシュと地上進入防止バリアの上限高さ [m]
 */
const RAMP_SKIRT_MAX_HEIGHT = 5.0;

/**
 * スロープ1区間の左右端点・標高パラメータ
 */
interface RampSegmentSpan {
  l0: Vec2;
  l1: Vec2;
  r0: Vec2;
  r1: Vec2;
  z0: number;
  z1: number;
  g0: number;
  g1: number;
}

/**
 * 取付道路スロープ1区間分の左右スカート壁と進入防止バリアを出力する
 * @param l0 左側始点
 * @param l1 左側終点
 * @param r0 右側始点
 * @param r1 右側終点
 * @param z0 始点路面標高
 * @param z1 終点路面標高
 * @param g0 始点地上標高
 * @param g1 終点地上標高
 * @param outVerts 頂点出力先
 * @param outBarriers バリア出力先
 */
function emitRampSkirtSegment(
  l0: Vec2,
  l1: Vec2,
  r0: Vec2,
  r1: Vec2,
  z0: number,
  z1: number,
  g0: number,
  g1: number,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
): void {
  const b0 = z0 - VIADUCT_DECK_THICKNESS;
  const b1 = z1 - VIADUCT_DECK_THICKNESS;
  if (b0 > g0 || b1 > g1) {
    pushQuad(
      outVerts,
      [l0[0], Math.min(b0, g0 - 0.5), l0[1]],
      [l1[0], Math.min(b1, g1 - 0.5), l1[1]],
      [l1[0], b1, l1[1]],
      [l0[0], b0, l0[1]],
    );
    pushQuad(
      outVerts,
      [r1[0], Math.min(b1, g1 - 0.5), r1[1]],
      [r0[0], Math.min(b0, g0 - 0.5), r0[1]],
      [r0[0], b0, r0[1]],
      [r1[0], b1, r1[1]],
    );
  }
  const zMid = (z0 + z1) * 0.5;
  const gMid = (g0 + g1) * 0.5;
  if (zMid - gMid >= 0.45) {
    const zBottom = gMid - 0.5;
    const zTop = zMid - 0.2;
    outBarriers.push(
      { x0: l0[0], y0: l0[1], x1: l1[0], y1: l1[1], zBottom, zTop },
      { x0: r0[0], y0: r0[1], x1: r1[0], y1: r1[1], zBottom, zTop },
    );
  }
}

/**
 * 5m打ち切り位置で左右スカートを接続する横断閉鎖壁と物理バリアを出力する
 * @param leftPt 左側打ち切り点
 * @param rightPt 右側打ち切り点
 * @param zCut 路面標高
 * @param gCut 地上標高
 * @param outVerts 頂点出力先
 * @param outBarriers バリア出力先
 */
function emitRampCutoffClosure(
  leftPt: Vec2,
  rightPt: Vec2,
  zCut: number,
  gCut: number,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
): void {
  const zBottom = gCut - 0.5;
  const deckBottom = zCut - VIADUCT_DECK_THICKNESS;
  if (deckBottom > gCut) {
    pushQuad(
      outVerts,
      [leftPt[0], zBottom, leftPt[1]],
      [rightPt[0], zBottom, rightPt[1]],
      [rightPt[0], deckBottom, rightPt[1]],
      [leftPt[0], deckBottom, leftPt[1]],
    );
    pushQuad(
      outVerts,
      [rightPt[0], zBottom, rightPt[1]],
      [leftPt[0], zBottom, leftPt[1]],
      [leftPt[0], deckBottom, leftPt[1]],
      [rightPt[0], deckBottom, rightPt[1]],
    );
  }
  outBarriers.push({
    x0: leftPt[0],
    y0: leftPt[1],
    x1: rightPt[0],
    y1: rightPt[1],
    zBottom,
    zTop: zCut - 0.2,
  });
}

/**
 * 5m境界をまたぐスロープ区間について、5m未満側のスカートと打ち切り閉鎖壁を出力する
 * @param l0 左側始点
 * @param l1 左側終点
 * @param r0 右側始点
 * @param r1 右側終点
 * @param z0 始点路面標高
 * @param z1 終点路面標高
 * @param g0 始点地上標高
 * @param g1 終点地上標高
 * @param outVerts 頂点出力先
 * @param outBarriers バリア出力先
 */
/**
 * スロープ1区間のうち 5.0m 境界を跨ぐ箇所を切り詰めてスカート壁と閉鎖壁を出力する
 * @param span 区間端点・標高パラメータ
 * @param outVerts 頂点出力先
 * @param outBarriers バリア出力先
 */
function emitRampCutoffSegment(span: RampSegmentSpan, outVerts: number[], outBarriers: ViaductBarrierSegment[]): void {
  const { l0, l1, r0, r1, z0, z1, g0, g1 } = span;
  const h0 = z0 - g0;
  const h1 = z1 - g1;
  const tCut = Math.max(0, Math.min(1, (RAMP_SKIRT_MAX_HEIGHT - h0) / (h1 - h0)));
  const cutL = lerpVec2(l0, l1, tCut);
  const cutR = lerpVec2(r0, r1, tCut);
  const zCut = z0 + (z1 - z0) * tCut;
  const gCut = g0 + (g1 - g0) * tCut;
  if (h0 < RAMP_SKIRT_MAX_HEIGHT) {
    emitRampSkirtSegment(l0, cutL, r0, cutR, z0, zCut, g0, gCut, outVerts, outBarriers);
  } else {
    emitRampSkirtSegment(cutL, l1, cutR, r1, zCut, z1, gCut, g1, outVerts, outBarriers);
  }
  emitRampCutoffClosure(cutL, cutR, zCut, gCut, outVerts, outBarriers);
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
  if (pts.length < 2) return;
  const skirtHalf = halfWidth + VIADUCT_BARRIER_WIDTH;
  const leftOuter = offsetPolyline(pts, skirtHalf);
  const rightOuter = offsetPolyline(pts, -skirtHalf);

  for (let i = 0; i < pts.length - 1; i++) {
    const [z0, z1] = segmentRoadZ(pts, zAt, i);
    const g0 = (groundAt(leftOuter[i]) + groundAt(rightOuter[i])) * 0.5;
    const g1 = (groundAt(leftOuter[i + 1]) + groundAt(rightOuter[i + 1])) * 0.5;
    const h0 = z0 - g0;
    const h1 = z1 - g1;
    if (h0 >= RAMP_SKIRT_MAX_HEIGHT && h1 >= RAMP_SKIRT_MAX_HEIGHT) continue;

    if (h0 < RAMP_SKIRT_MAX_HEIGHT && h1 < RAMP_SKIRT_MAX_HEIGHT) {
      emitRampSkirtSegment(
        leftOuter[i],
        leftOuter[i + 1],
        rightOuter[i],
        rightOuter[i + 1],
        z0,
        z1,
        g0,
        g1,
        outVerts,
        outBarriers,
      );
      continue;
    }
    emitRampCutoffSegment(
      {
        l0: leftOuter[i],
        l1: leftOuter[i + 1],
        r0: rightOuter[i],
        r1: rightOuter[i + 1],
        z0,
        z1,
        g0,
        g1,
      },
      outVerts,
      outBarriers,
    );
  }
}

/**
 * 高架交差点の隅角部ポリラインに沿って壁高欄を追加する（接点の車道口元は開放する）
 * @param cornerPoly 隅角部ポリライン
 * @param zAt 標高関数
 * @param outVerts 出力先頂点配列
 * @param outBarriers 出力先壁高欄セグメント配列
 */
export function emitViaductCornerBarrier(
  cornerPoly: Vec2[],
  zAt: (p: Vec2) => number,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
): void {
  for (let i = 0; i < cornerPoly.length - 1; i++) {
    const p0 = cornerPoly[i];
    const p1 = cornerPoly[i + 1];
    const z = (zAt(p0) + zAt(p1)) * 0.5;
    pushOrientedWall(
      outVerts,
      p0,
      p1,
      VIADUCT_BARRIER_WIDTH * 0.5,
      z - VIADUCT_DECK_THICKNESS,
      z + VIADUCT_BARRIER_HEIGHT,
    );
    outBarriers.push({ x0: p0[0], y0: p0[1], x1: p1[0], y1: p1[1], zBottom: z, zTop: z + VIADUCT_BARRIER_HEIGHT });
  }
}

/**
 * 点からポリライン上の最近傍点と接線方向・距離を求める
 * @param p 対象点
 * @param pts ポリライン
 * @returns 最近傍情報
 */
function projectPointToPolyline(p: Vec2, pts: Vec2[]): { dist: number; closest: Vec2; dir: Vec2 } {
  let bestDist = Infinity;
  let bestPt: Vec2 = pts[0];
  let bestDir: Vec2 = [1, 0];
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
    if (d < bestDist) {
      bestDist = d;
      bestPt = [cx, cy];
      const len = Math.sqrt(lenSq);
      bestDir = [dx / len, dy / len];
    }
  }
  return { dist: bestDist, closest: bestPt, dir: bestDir };
}

/**
 * 各地点の真下の地上道路を調べ、柱式橋脚またはラーメン橋脚を設置する
 * スロープ（取付道路等）にも対応できるよう、橋脚位置の補間路面標高と地上標高の差が minClearanceMeters 以上の場合のみ設置する。
 * @param pts 高架中心線ポリライン
 * @param zAt 高架路面標高取得関数
 * @param groundAt 地上標高取得関数
 * @param groundRoads 地上道路参照一覧
 * @param outVerts 出力先頂点配列
 * @param outPillars 出力先橋脚物理配列
 * @param minClearanceMeters 橋脚を設置する最小路面-地上高低差 [m]（既定 2.0、ramp時は 5.0）
 */
export function emitViaductPillars(
  pts: Vec2[],
  zAt: (p: Vec2, idx: number) => number,
  groundAt: (p: Vec2) => number,
  groundRoads: GroundRoadRef[],
  outVerts: number[],
  outPillars: ViaductPillarBox[],
  minClearanceMeters = 2.0,
): void {
  if (pts.length < 2) return;
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cum[cum.length - 1];
  if (total < 16) return;

  let nextS = Math.min(total * 0.5, VIADUCT_PILLAR_INTERVAL * 0.5);
  const endLimit = total - 6;
  const reqHeight = Math.max(minClearanceMeters, 2.0 + VIADUCT_DECK_THICKNESS);
  for (let i = 0; i < pts.length - 1 && nextS <= endLimit; i++) {
    if (cum[i + 1] < nextS) continue;
    const segLen = Math.max(1e-4, cum[i + 1] - cum[i]);
    const t = (nextS - cum[i]) / segLen;
    const p: Vec2 = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
    const deckZ0 = zAt(pts[i], i);
    const deckZ = deckZ0 + (zAt(pts[i + 1], i + 1) - deckZ0) * t;
    const gz = groundAt(p);
    if (deckZ - gz >= reqHeight) {
      placeSinglePillar(p, gz, deckZ - VIADUCT_DECK_THICKNESS, groundRoads, outVerts, outPillars);
    }
    nextS += VIADUCT_PILLAR_INTERVAL;
  }
}

/**
 * 1箇所の橋脚（柱式橋脚またはラーメン橋脚）を配置する
 * @param p 橋脚基準座標
 * @param gz 地面標高
 * @param pillarTop 橋脚天端標高
 * @param groundRoads 地上道路参照一覧
 * @param outVerts 出力先頂点配列
 * @param outPillars 出力先橋脚物理配列
 */
function placeSinglePillar(
  p: Vec2,
  gz: number,
  pillarTop: number,
  groundRoads: GroundRoadRef[],
  outVerts: number[],
  outPillars: ViaductPillarBox[],
): void {
  let hitRoad: GroundRoadRef | null = null;
  let hitProj: { dist: number; closest: Vec2; dir: Vec2 } | null = null;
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
    pushAxisBox(outVerts, p[0], p[1], 1.8, 1.8, gz, pillarTop);
    outPillars.push({ x: p[0], y: p[1], w: 1.8, d: 1.8, zBottom: gz, zTop: pillarTop, kind: 'column' });
    return;
  }

  if (hitRoad.hasMedian) {
    // 中央分離帯付き道路がある場合 → 分離帯に柱式橋脚
    const cx = hitProj.closest[0];
    const cy = hitProj.closest[1];
    pushAxisBox(outVerts, cx, cy, 1.1, 1.1, gz, pillarTop);
    outPillars.push({ x: cx, y: cy, w: 1.1, d: 1.1, zBottom: gz, zTop: pillarTop, kind: 'column' });
    return;
  }

  // それ以外の道路がある場合 → ラーメン橋脚（地上部の道路外まで伸びる門型構造）
  const nx = -hitProj.dir[1];
  const ny = hitProj.dir[0];
  const spanHalf = hitRoad.halfWidth + hitRoad.sidewalkWidth + 1.5;
  const leftLeg: Vec2 = [hitProj.closest[0] + nx * spanHalf, hitProj.closest[1] + ny * spanHalf];
  const rightLeg: Vec2 = [hitProj.closest[0] - nx * spanHalf, hitProj.closest[1] - ny * spanHalf];
  const beamBottom = Math.max(gz + 4.5, pillarTop - 1.2);
  pushAxisBox(outVerts, leftLeg[0], leftLeg[1], 1.2, 1.2, gz, pillarTop);
  pushAxisBox(outVerts, rightLeg[0], rightLeg[1], 1.2, 1.2, gz, pillarTop);
  pushOrientedWall(outVerts, leftLeg, rightLeg, PORTAL_BEAM_HALF_THICK, beamBottom, pillarTop);
  outPillars.push(
    {
      x: leftLeg[0],
      y: leftLeg[1],
      w: 1.2,
      d: 1.2,
      zBottom: gz,
      zTop: pillarTop,
      kind: 'portal',
      beam: { toX: rightLeg[0], toY: rightLeg[1], zBottom: beamBottom, halfThick: PORTAL_BEAM_HALF_THICK },
    },
    { x: rightLeg[0], y: rightLeg[1], w: 1.2, d: 1.2, zBottom: gz, zTop: pillarTop, kind: 'portal' },
  );
}
