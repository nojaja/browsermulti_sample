import { offsetPolyline, type Vec2 } from './centerline';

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
export interface ViaductPillarBox {
  x: number;
  y: number;
  w: number;
  d: number;
  zBottom: number;
  zTop: number;
  kind: 'column' | 'portal';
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
function pushAxisBox(out: number[], cx: number, cy: number, w: number, d: number, z0: number, z1: number): void {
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
 * 高架・取付道路の床版側面・底面と左右の壁高欄メッシュ・物理セグメントを生成する
 * @param pts 中心線ポリライン
 * @param halfWidth 車道半幅 [m]
 * @param zAt 中心線点に対応する路面標高取得関数
 * @param outVerts 構造物メッシュ頂点出力先
 * @param outBarriers 壁高欄物理セグメント出力先
 */
export function emitViaductDeckAndBarriers(
  pts: Vec2[],
  halfWidth: number,
  zAt: (p: Vec2, idx: number) => number,
  outVerts: number[],
  outBarriers: ViaductBarrierSegment[],
): void {
  if (pts.length < 2) return;
  const leftInner = offsetPolyline(pts, halfWidth);
  const leftOuter = offsetPolyline(pts, halfWidth + VIADUCT_BARRIER_WIDTH);
  const rightInner = offsetPolyline(pts, -halfWidth);
  const rightOuter = offsetPolyline(pts, -(halfWidth + VIADUCT_BARRIER_WIDTH));

  for (let i = 0; i < pts.length - 1; i++) {
    const z0 = zAt(pts[i], i);
    const z1 = zAt(pts[i + 1], i + 1);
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
      { x0: leftInner[i][0], y0: leftInner[i][1], x1: leftInner[i + 1][0], y1: leftInner[i + 1][1], zBottom: zMid, zTop: zTopMid },
      { x0: rightInner[i][0], y0: rightInner[i][1], x1: rightInner[i + 1][0], y1: rightInner[i + 1][1], zBottom: zMid, zTop: zTopMid },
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
    pushOrientedWall(outVerts, p0, p1, VIADUCT_BARRIER_WIDTH * 0.5, z - VIADUCT_DECK_THICKNESS, z + VIADUCT_BARRIER_HEIGHT);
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
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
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
 * @param pts 高架中心線ポリライン
 * @param zAt 高架路面標高取得関数
 * @param groundAt 地上標高取得関数
 * @param groundRoads 地上道路参照一覧
 * @param outVerts 出力先頂点配列
 * @param outPillars 出力先橋脚物理配列
 */
export function emitViaductPillars(
  pts: Vec2[],
  zAt: (p: Vec2, idx: number) => number,
  groundAt: (p: Vec2) => number,
  groundRoads: GroundRoadRef[],
  outVerts: number[],
  outPillars: ViaductPillarBox[],
): void {
  if (pts.length < 2) return;
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cum[cum.length - 1];
  if (total < 16) return;

  let nextS = Math.min(total * 0.5, VIADUCT_PILLAR_INTERVAL * 0.5);
  const endLimit = total - 10;
  for (let i = 0; i < pts.length - 1 && nextS <= endLimit; i++) {
    if (cum[i + 1] < nextS) continue;
    const segLen = Math.max(1e-4, cum[i + 1] - cum[i]);
    const t = (nextS - cum[i]) / segLen;
    const p: Vec2 = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
    const deckZ = zAt(p, i);
    const gz = groundAt(p);
    const pillarTop = deckZ - VIADUCT_DECK_THICKNESS;
    if (pillarTop - gz >= 2.0) {
      placeSinglePillar(p, gz, pillarTop, groundRoads, outVerts, outPillars);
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
  pushOrientedWall(outVerts, leftLeg, rightLeg, 0.7, beamBottom, pillarTop);
  outPillars.push(
    { x: leftLeg[0], y: leftLeg[1], w: 1.2, d: 1.2, zBottom: gz, zTop: pillarTop, kind: 'portal' },
    { x: rightLeg[0], y: rightLeg[1], w: 1.2, d: 1.2, zBottom: gz, zTop: pillarTop, kind: 'portal' },
  );
}
