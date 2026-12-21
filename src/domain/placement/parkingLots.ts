/**
 * タイムズ風のコインパーキング（平面駐車場）プロシージャル生成ロジック
 *
 * ドメイン層（Pure TypeScript / DOM・Three.js 非依存）。
 * 高層ビル以外の建物を低確率で置き換え、道路側が開口した乗り入れ可能な駐車場記述子を生成する。
 */

/** 置き換え対象外とする高層ビルの高さ閾値 [m]（概ね6〜7階以上） */
export const PARKING_HIGH_RISE_HEIGHT_METERS = 22;

/** 置き換え判定の母数（1 / MOD ≒ 約 6.25%） */
export const PARKING_REPLACE_PROBABILITY_MOD = 16;

/** パーキングの 1 駐車枠あたりの標準幅・奥行 [m] */
export const PARKING_STALL_WIDTH = 2.5;
export const PARKING_STALL_DEPTH = 4.6;

/** パーキング生成に必要な最小スペース（幅・奥行）[m] */
export const PARKING_MIN_WIDTH = 5.5;
export const PARKING_MIN_DEPTH = 5.5;

/** 車道（歩道＋マージン込みのクリアランス境界）からパーキング端までの最大許容距離 [m] */
export const PARKING_MAX_ROAD_GAP_METERS = 5.0;

/** 駐車枠内の車両進行方向の余白・進入路幅の最小値 [m] */
const EDGE_MARGIN = 0.6;
const MIN_DRIVEWAY_DEPTH = 1.6;
const SIGN_INSET = 0.55;
const PAY_MACHINE_INSET = 0.65;

/** タイムズ風パーキングの 1 駐車枠 */
export interface ParkingStallDescriptor {
  /** 枠中心のローカル X（facingRad=0 で +Y が道路側） */
  localX: number;
  /** 枠中心のローカル Y（道路側が正、奥側が負） */
  localY: number;
  /** 枠幅 [m] */
  width: number;
  /** 枠奥行 [m] */
  depth: number;
  /** 枠番号（1 始まり） */
  index: number;
  /** ロック板（フラップ板）が起き上がっているか（演出バリエーション） */
  flapRaised: boolean;
}

/** パーキング上の精算機・看板などの設備位置（ローカル座標） */
export interface ParkingFixtureLocal {
  localX: number;
  localY: number;
}

/** タイムズ風平面パーキングの記述子 */
export interface ParkingLotDescriptor {
  cx: number;
  cy: number;
  bx: number;
  by: number;
  /** フットプリント左端 X [m] */
  x: number;
  /** フットプリント上端 Y [m] */
  y: number;
  /** フットプリント幅 [m] */
  w: number;
  /** フットプリント奥行 [m] */
  d: number;
  /** 接地標高 [m] */
  baseZ: number;
  /** 道路側の向き [rad]（0 = +X, π/2 = +Y, π = -X, -π/2 = -Y） */
  facingRad: number;
  /** 駐車枠一覧（ローカル座標: +Y を道路側とする座標系） */
  stalls: ParkingStallDescriptor[];
  /** タイムズ風「P」ポール看板の位置（ローカル座標） */
  signPos: ParkingFixtureLocal;
  /** 精算機の位置（ローカル座標） */
  payMachinePos: ParkingFixtureLocal;
  /** 照明ポールの位置（ローカル座標、広さに応じて 1〜2 本） */
  lightPositions: ParkingFixtureLocal[];
  /** 満空状態（true = 空車 / 緑点灯、false = 満車 / 赤点灯） */
  isVacant: boolean;
  /** 決定論的バリエーション用ハッシュ */
  variantHash: number;
}

/** 建物からパーキングへの置き換え可否判定に必要な最小情報 */
export interface ReplaceableBuildingLike {
  kind: string;
  layers: ReadonlyArray<{ zBottom: number; height: number }>;
  baseZ: number;
  footprintShape?: string;
  footprintPolygon?: ReadonlyArray<[number, number]>;
}

/** 中心座標表現の軸平行矩形 */
export interface ParkingRect {
  x: number;
  y: number;
  w: number;
  d: number;
}

/** 道路隣接判定用の地上道路線分（clearanceHalf 未定義の高架道路は対象外） */
export interface ParkingRoadSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  clearanceHalf?: number;
}

/**
 * 点から線分への最近傍点と距離を求める
 * @param px 点 X
 * @param py 点 Y
 * @param seg 道路線分
 * @returns 最近傍点と距離
 */
function closestPointOnRoadSeg(
  px: number,
  py: number,
  seg: ParkingRoadSegment,
): { x: number; y: number; dist: number } {
  const dx = seg.x1 - seg.x0;
  const dy = seg.y1 - seg.y0;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 1e-8 ? Math.max(0, Math.min(1, ((px - seg.x0) * dx + (py - seg.y0) * dy) / lenSq)) : 0;
  const cx = seg.x0 + dx * t;
  const cy = seg.y0 + dy * t;
  return { x: cx, y: cy, dist: Math.hypot(px - cx, py - cy) };
}

/**
 * 中心座標矩形の 4 隅・中心から道路線分までの最短距離を求める
 * @param rect 中心座標矩形
 * @param seg 道路線分
 * @returns 最短距離 [m]
 */
function minRectDistToRoadSeg(rect: ParkingRect, seg: ParkingRoadSegment): number {
  const hw = rect.w * 0.5;
  const hd = rect.d * 0.5;
  const samples: Array<[number, number]> = [
    [rect.x, rect.y],
    [rect.x - hw, rect.y - hd],
    [rect.x + hw, rect.y - hd],
    [rect.x + hw, rect.y + hd],
    [rect.x - hw, rect.y + hd],
  ];
  let best = Number.POSITIVE_INFINITY;
  for (const [sx, sy] of samples) {
    const d = closestPointOnRoadSeg(sx, sy, seg).dist;
    if (d < best) best = d;
  }
  return best;
}

/**
 * パーキングの最小設置スペース（幅・奥行）を満たすか判定する
 * @param w ワールド幅 [m]
 * @param d ワールド奥行 [m]
 * @param facingRad 道路側の向き [rad]
 * @returns 設置可能なら true
 */
export function hasSufficientParkingSpace(w: number, d: number, facingRad: number): boolean {
  const { localW, localD } = computeParkingLocalSize(w, d, facingRad);
  return localW >= PARKING_MIN_WIDTH && localD >= PARKING_MIN_DEPTH;
}

/**
 * 2 つの中心座標矩形がマージンを含めて重なるか判定する
 * @param a 矩形 A
 * @param b 矩形 B
 * @param margin 最小離間マージン [m]
 * @returns 重なる場合 true
 */
export function parkingRectsOverlap(a: ParkingRect, b: ParkingRect, margin = 0): boolean {
  return Math.abs(a.x - b.x) < (a.w + b.w) * 0.5 + margin && Math.abs(a.y - b.y) < (a.d + b.d) * 0.5 + margin;
}

/**
 * ベクトル (dx, dy) を 4 方向（0, π/2, π, -π/2）の角度へスナップする
 * @param dx X 成分
 * @param dy Y 成分
 * @returns スナップ後の角度 [rad]
 */
function snapVectorToCardinalRad(dx: number, dy: number): number {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 0 : Math.PI;
  }
  return dy >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
}

/**
 * 矩形が地上道路と重ならず、かつ車道に隣接している場合のみ、
 * 最も近い車道側へ向かう入り口方向（facingRad）を返す。
 * 条件を満たさない場合は null を返す。
 * @param rect パーキング候補矩形（x, y は中心座標）
 * @param roadSegments 道路線分配列
 * @returns 車道側の向き [rad]、または生成不可なら null
 */
export function resolveParkingRoadFacing(
  rect: ParkingRect,
  roadSegments: ReadonlyArray<ParkingRoadSegment>,
): number | null {
  let bestGap = Number.POSITIVE_INFINITY;
  let bestDirX = 0;
  let bestDirY = 0;

  for (const seg of roadSegments) {
    const clearanceHalf = seg.clearanceHalf;
    if (clearanceHalf === undefined) continue;

    // 歩道外縁＋マージン込みのクリアランス境界を基準とする。
    // 実車道・歩道領域（clearanceHalf - 1.5m 未満）へ矩形の隅でも侵入していれば不可。
    const minCornerDist = minRectDistToRoadSeg(rect, seg);
    if (minCornerDist < Math.max(0, clearanceHalf - 1.5)) {
      return null;
    }

    const gap = minCornerDist - clearanceHalf;
    if (gap < bestGap) {
      bestGap = gap;
      const cp = closestPointOnRoadSeg(rect.x, rect.y, seg);
      bestDirX = cp.x - rect.x;
      bestDirY = cp.y - rect.y;
    }
  }

  if (bestGap > PARKING_MAX_ROAD_GAP_METERS) return null;
  if (Math.hypot(bestDirX, bestDirY) < 1e-4) return null;
  const facingRad = snapVectorToCardinalRad(bestDirX, bestDirY);
  return hasSufficientParkingSpace(rect.w, rect.d, facingRad) ? facingRad : null;
}

/**
 * 建物の接地高さから最上層までの高さ [m] を計算する
 * @param building 対象建物
 * @returns 地面からの高さ [m]
 */
export function computeBuildingHeightAboveBase(building: ReplaceableBuildingLike): number {
  let maxTop = building.baseZ;
  for (const layer of building.layers) {
    const top = layer.zBottom + layer.height;
    if (top > maxTop) maxTop = top;
  }
  return Math.max(0, maxTop - building.baseZ);
}

/**
 * パーキングへの置き換え候補（高層ビル以外・駅ビル以外・軸平行ボックス形状）かどうかを判定する
 * @param building 対象建物
 * @returns 置き換え可能なら true
 */
export function isReplaceableByParking(building: ReplaceableBuildingLike): boolean {
  if (building.kind === 'station_complex') return false;
  if (building.footprintShape && building.footprintShape !== 'box') return false;
  if (building.footprintPolygon && building.footprintPolygon.length > 0) return false;
  return computeBuildingHeightAboveBase(building) < PARKING_HIGH_RISE_HEIGHT_METERS;
}

/**
 * 決定論的ハッシュを用いて、対象建物を低確率でパーキングに置き換えるか判定する
 * @param building 対象建物
 * @param hash 決定論的ハッシュ値
 * @returns 置き換える場合 true
 */
export function shouldReplaceBuildingWithParking(building: ReplaceableBuildingLike, hash: number): boolean {
  if (!isReplaceableByParking(building)) return false;
  const h = Math.abs(Math.floor(hash));
  return h % PARKING_REPLACE_PROBABILITY_MOD === 0;
}

/**
 * 道路側向き（facingRad）に応じて、ワールド幅・奥行からローカル幅・奥行（ローカル +Y を道路側）を得る
 * @param w ワールド X 方向幅 [m]
 * @param d ワールド Y 方向奥行 [m]
 * @param facingRad 道路側の向き [rad]
 * @returns ローカル幅（道路に平行）・ローカル奥行（道路に直交）
 */
export function computeParkingLocalSize(w: number, d: number, facingRad: number): { localW: number; localD: number } {
  const cosAbs = Math.abs(Math.cos(facingRad));
  // facingRad ≒ 0 or π（道路が ±X 方向）なら幅と奥行を入れ替える
  if (cosAbs > 0.7) {
    return { localW: d, localD: w };
  }
  return { localW: w, localD: d };
}

/**
 * ローカル座標（+Y = 道路側）をワールド座標へ変換する
 * @param centerX パーキング中心 X [m]
 * @param centerY パーキング中心 Y [m]
 * @param facingRad 道路側の向き [rad]
 * @param localX ローカル X（道路に向かって右方向）
 * @param localY ローカル Y（道路側が正）
 * @returns ワールド [x, y]
 */
export function parkingLocalToWorld(
  centerX: number,
  centerY: number,
  facingRad: number,
  localX: number,
  localY: number,
): [number, number] {
  // facingRad がローカル +Y の向きを指すので、+Y = (cos, sin), +X = (sin, -cos)
  const fx = Math.cos(facingRad);
  const fy = Math.sin(facingRad);
  const rx = fy;
  const ry = -fx;
  return [centerX + rx * localX + fx * localY, centerY + ry * localX + fy * localY];
}

/**
 * 駐車枠のレイアウト（1 列または 2 列）を決定論的に生成する
 * @param localW ローカル幅（道路に平行）[m]
 * @param localD ローカル奥行（道路に直交）[m]
 * @param hash ハッシュ値
 * @returns 駐車枠配列
 */
function buildParkingStalls(localW: number, localD: number, hash: number): ParkingStallDescriptor[] {
  const usableW = Math.max(PARKING_STALL_WIDTH, localW - EDGE_MARGIN * 2);
  const stallCount = Math.max(1, Math.floor(usableW / PARKING_STALL_WIDTH));
  const actualStallW = usableW / stallCount;
  const stallDepth = Math.min(PARKING_STALL_DEPTH, Math.max(3.2, localD - MIN_DRIVEWAY_DEPTH));
  const backRowY = -localD * 0.5 + EDGE_MARGIN + stallDepth * 0.5;

  const stalls: ParkingStallDescriptor[] = [];
  let idx = 1;
  for (let i = 0; i < stallCount; i++) {
    const lx = -usableW * 0.5 + (i + 0.5) * actualStallW;
    const flapRaised = ((hash >> (i % 16)) & 1) === 1;
    stalls.push({
      localX: lx,
      localY: backRowY,
      width: actualStallW,
      depth: stallDepth,
      index: idx++,
      flapRaised,
    });
  }
  return stalls;
}

/** パーキング記述子生成パラメータ */
export interface ParkingLotBuildParams {
  cx: number;
  cy: number;
  bx: number;
  by: number;
  x: number;
  y: number;
  w: number;
  d: number;
  baseZ: number;
  facingRad: number;
  hash: number;
}

/**
 * パーキングの置き換え元矩形からタイムズ風パーキング記述子を構築する
 * @param params 生成パラメータ
 * @returns パーキング記述子
 */
export function buildParkingLotDescriptor(params: ParkingLotBuildParams): ParkingLotDescriptor {
  const { localW, localD } = computeParkingLocalSize(params.w, params.d, params.facingRad);
  const stalls = buildParkingStalls(localW, localD, params.hash);
  const sideSign = (params.hash & 2) === 0 ? -1 : 1;

  // 看板は道路に面した手前側の片隅、精算機は看板脇（やや内側）に配置
  const signPos: ParkingFixtureLocal = {
    localX: sideSign * (localW * 0.5 - SIGN_INSET),
    localY: localD * 0.5 - SIGN_INSET,
  };
  const payMachinePos: ParkingFixtureLocal = {
    localX: sideSign * (localW * 0.5 - PAY_MACHINE_INSET),
    localY: localD * 0.5 - Math.min(2.1, localD * 0.3),
  };

  const lightPositions: ParkingFixtureLocal[] = [
    { localX: -sideSign * (localW * 0.5 - 0.5), localY: -localD * 0.5 + 0.5 },
  ];
  if (localW >= 12) {
    lightPositions.push({ localX: sideSign * (localW * 0.5 - 0.5), localY: -localD * 0.5 + 0.5 });
  }

  return {
    cx: params.cx,
    cy: params.cy,
    bx: params.bx,
    by: params.by,
    x: params.x,
    y: params.y,
    w: params.w,
    d: params.d,
    baseZ: params.baseZ,
    facingRad: params.facingRad,
    stalls,
    signPos,
    payMachinePos,
    lightPositions,
    isVacant: (params.hash & 4) === 0,
    variantHash: Math.abs(Math.floor(params.hash)),
  };
}
