/**
 * 公園の木（visual_update_daytime_tokyo_spec §7.2）
 *
 * 公園タイル（10m の配置ブロック）ごとに、草と同じく決定論的なハッシュで木を置く。
 * 木漏れ日はこの木の影（植生の影）に入る。
 */

/** 公園の木の配置 */
export interface ParkTreePlacement {
  x: number;
  y: number;
  /** 根元の地面の高さ [m] */
  z: number;
  /** 樹冠の半径 [m] */
  canopyRadius: number;
  /** 樹冠の上端の高さ（地面から）[m] */
  height: number;
  rotationRad: number;
  /** 葉の色のばらつき（0..1） */
  tint: number;
}

/** 1 ブロックに木を置く確率 */
export const PARK_TREE_CHANCE = 0.65;
/** 樹冠の半径の範囲 [m] */
export const PARK_TREE_RADIUS_MIN = 2.4;
export const PARK_TREE_RADIUS_MAX = 3.4;
/** 樹冠の上端の高さの範囲 [m] */
export const PARK_TREE_HEIGHT_MIN = 6.5;
export const PARK_TREE_HEIGHT_MAX = 9.5;
/** 幹をブロックの縁からこれ以上内側に置く [m] */
export const PARK_TREE_EDGE_INSET = 1.5;
/** 幹の位置のずらし幅の比（置けなければ次の比で中心寄りに試す） */
export const PARK_TREE_RETRY_SPREADS = [1, 0.35] as const;
/** 樹冠の下端の高さ（木の高さに対する比） */
export const PARK_TREE_CANOPY_BASE = 0.38;

/**
 * 決定論的な 0..1 の乱数
 * @param a 入力値 A
 * @param b 入力値 B
 * @param salt 用途ごとの値
 * @returns 0 以上 1 未満
 */
function hash01(a: number, b: number, salt: number): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(salt | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 公園ブロックへ木を置くときの入力 */
export interface ParkTreeBlockInput {
  /** ブロック中心 */
  cx: number;
  cy: number;
  /** ブロックの一辺 [m] */
  size: number;
  seed: number;
  /** 幹を置いてよい点か（道路・歩道からの離れを見る） */
  isClear: (x: number, y: number) => boolean;
  /** 地面の高さ */
  groundAt: (x: number, y: number) => number;
}

/**
 * 公園の 1 ブロックに木を置く（置かない・道路に近いときは何もしない）
 * @param input ブロックと判定関数
 * @param out 出力先
 */
export function pushParkTreeInBlock(input: ParkTreeBlockInput, out: ParkTreePlacement[]): void {
  const bx = Math.round(input.cx);
  const by = Math.round(input.cy);
  if (hash01(bx, by, input.seed + 101) >= PARK_TREE_CHANCE) return;
  const half = Math.max(0, input.size / 2 - PARK_TREE_EDGE_INSET);
  const jx = hash01(bx, by, input.seed + 103) * 2 - 1;
  const jy = hash01(bx, by, input.seed + 107) * 2 - 1;
  // 道路に近くて置けなければ、同じ向きのままブロックの中心寄りへ寄せてもう一度試す
  const spread = PARK_TREE_RETRY_SPREADS.find((k) => input.isClear(input.cx + jx * half * k, input.cy + jy * half * k));
  if (spread === undefined) return;
  const x = input.cx + jx * half * spread;
  const y = input.cy + jy * half * spread;
  const size = hash01(bx, by, input.seed + 109);
  out.push({
    x,
    y,
    z: input.groundAt(x, y),
    canopyRadius: PARK_TREE_RADIUS_MIN + (PARK_TREE_RADIUS_MAX - PARK_TREE_RADIUS_MIN) * size,
    // 大きい樹冠ほど背も高くする（ばらつきは半分だけ独立）
    height:
      PARK_TREE_HEIGHT_MIN +
      (PARK_TREE_HEIGHT_MAX - PARK_TREE_HEIGHT_MIN) * (0.5 * size + 0.5 * hash01(bx, by, input.seed + 113)),
    rotationRad: hash01(bx, by, input.seed + 127) * Math.PI * 2,
    tint: hash01(bx, by, input.seed + 131),
  });
}

/**
 * 樹冠の高さ比 t（0 = 下端、1 = 上端）での断面の半径比（下寄りが最も太い楕円体）
 * @param t 樹冠の高さ比
 * @returns 樹冠の半径に対する比
 */
export function canopySliceRadius(t: number): number {
  const k = (t - 0.35) / 0.7;
  return Math.sqrt(Math.max(0.08, 1 - k * k));
}
