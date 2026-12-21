import {
  IN_SHADOW_BRIGHTNESS,
  pointInPolygon,
  SHADOW_DIR,
  SHADOW_LENGTH_PER_METER,
  type ShadowCaster,
} from '../placement/projectedShadow';
import { VIADUCT_DECK_THICKNESS, type ViaductDeckOutline, type ViaductPillarBox } from './viaductStructure';

/**
 * 首都高の高架下（visual_update_daytime_tokyo_spec §7.5）
 *
 * 床版の真下にいる車両・人物を「高架下」の暗さにするための判定を作る。
 * 床版は光を通さないため、床版の投影影に明暗の縞は入れない（オーナーレビューで決定）。
 */

/** 高架下の車両・人物の明るさ係数（建物・高架の影の係数と掛け合わせる） */
export const UNDER_VIADUCT_BRIGHTNESS = 0.58;
/** 床版の路面からこれ以上低い位置を高架下とみなす [m] */
export const UNDER_DECK_CLEARANCE = 1.5;

/**
 * ラーメン橋脚の梁の影を落とす物体（脚から脚へ渡した宙に浮いた箱。下端から上端までの断面を投影する）
 * @param leg 梁を持つ脚
 * @param beam 梁
 * @returns 影を落とす物体
 */
function portalBeamShadowCaster(leg: ViaductPillarBox, beam: NonNullable<ViaductPillarBox['beam']>): ShadowCaster {
  const dx = beam.toX - leg.x;
  const dy = beam.toY - leg.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * beam.halfThick;
  const ny = (dx / len) * beam.halfThick;
  return {
    polygon: [
      [leg.x + nx, leg.y + ny],
      [beam.toX + nx, beam.toY + ny],
      [beam.toX - nx, beam.toY - ny],
      [leg.x - nx, leg.y - ny],
    ],
    height: leg.zTop - leg.zBottom,
    baseHeight: Math.max(0, beam.zBottom - leg.zBottom),
  };
}

/**
 * 高架の橋脚の影を落とす物体（足元の矩形と、地面から橋脚の天端までの高さ。ラーメン橋脚は梁も）
 * 建物と同じく足元から太陽と反対へ伸びる影になる。上の部分の影は床版の影と重なる（ステンシルで二重に濃くならない）。
 * @param pillars 橋脚（柱式・ラーメン橋脚の脚）
 * @returns 影を落とす物体（高さの無い橋脚は除く）
 */
export function viaductPillarShadowCasters(pillars: ReadonlyArray<ViaductPillarBox>): ShadowCaster[] {
  const out: ShadowCaster[] = [];
  for (const p of pillars) {
    const height = p.zTop - p.zBottom;
    if (height <= 0) continue;
    if (p.beam) out.push(portalBeamShadowCaster(p, p.beam));
    const hw = p.w / 2;
    const hd = p.d / 2;
    out.push({
      polygon: [
        [p.x - hw, p.y - hd],
        [p.x + hw, p.y - hd],
        [p.x + hw, p.y + hd],
        [p.x - hw, p.y + hd],
      ],
      height,
    });
  }
  return out;
}

/** 高架下の判定 */
export interface UnderDeckField {
  /** 登録した床版の区間の数 */
  readonly segmentCount: number;
  /**
   * 点が床版の真下か（床版の路面より UNDER_DECK_CLEARANCE 以上低い）
   * @param x ワールド X
   * @param y ワールド Y
   * @param z 高さ（標高）
   * @returns 高架下なら true
   */
  isUnderDeckAt(x: number, y: number, z: number): boolean;
  /**
   * 点の真上の床版の路面の高さ（床版の下面が点より上にある区間のうち最も低いもの）
   * @param x ワールド X
   * @param y ワールド Y
   * @param z 高さ（標高）
   * @returns 路面の標高（真上に床版が無ければ null）
   */
  deckAbove(x: number, y: number, z: number): number | null;
}

/** 高架下の判定の空間格子の大きさ [m] */
const UNDER_DECK_CELL_METERS = 20;

interface DeckSegment {
  poly: Array<[number, number]>;
  zMin: number;
}

/**
 * 格子のキー
 * @param gx 格子 X
 * @param gy 格子 Y
 * @returns キー
 */
function deckCellKey(gx: number, gy: number): number {
  return (gy + 32768) * 65536 + (gx + 32768);
}

/**
 * 床版の区間を、外接矩形が重なる格子へ登録する
 * @param cells 格子 → 区間
 * @param seg 区間
 */
function registerDeckSegment(cells: Map<number, DeckSegment[]>, seg: DeckSegment): void {
  const xs = seg.poly.map((p) => p[0]);
  const ys = seg.poly.map((p) => p[1]);
  const C = UNDER_DECK_CELL_METERS;
  for (let gy = Math.floor(Math.min(...ys) / C); gy <= Math.floor(Math.max(...ys) / C); gy++) {
    for (let gx = Math.floor(Math.min(...xs) / C); gx <= Math.floor(Math.max(...xs) / C); gx++) {
      const key = deckCellKey(gx, gy);
      const list = cells.get(key);
      if (list) list.push(seg);
      else cells.set(key, [seg]);
    }
  }
}

/**
 * 床版の外形から高架下の判定を作る
 * @param decks 床版の外形
 * @returns 高架下の判定
 */
export function createUnderDeckField(decks: ReadonlyArray<ViaductDeckOutline>): UnderDeckField {
  const cells = new Map<number, DeckSegment[]>();
  let count = 0;
  for (const deck of decks) {
    for (let i = 0; i + 1 < deck.left.length; i++) {
      const l0 = deck.left[i];
      const l1 = deck.left[i + 1];
      const r0 = deck.right[i];
      const r1 = deck.right[i + 1];
      registerDeckSegment(cells, {
        poly: [
          [l0[0], l0[1]],
          [l1[0], l1[1]],
          [r1[0], r1[1]],
          [r0[0], r0[1]],
        ],
        zMin: Math.min(l0[2], l1[2], r0[2], r1[2]),
      });
      count++;
    }
  }
  const C = UNDER_DECK_CELL_METERS;
  return {
    segmentCount: count,
    /**
     * 点が床版の真下か
     * @param x ワールド X
     * @param y ワールド Y
     * @param z 高さ（標高）
     * @returns 高架下なら true
     */
    isUnderDeckAt(x: number, y: number, z: number): boolean {
      const list = cells.get(deckCellKey(Math.floor(x / C), Math.floor(y / C)));
      if (!list) return false;
      for (let i = 0; i < list.length; i++) {
        const seg = list[i];
        if (z < seg.zMin - UNDER_DECK_CLEARANCE && pointInPolygon(seg.poly, x, y)) return true;
      }
      return false;
    },
    /**
     * 点の真上の床版の路面の高さ
     * @param x ワールド X
     * @param y ワールド Y
     * @param z 高さ（標高）
     * @returns 路面の標高（無ければ null）
     */
    deckAbove(x: number, y: number, z: number): number | null {
      const list = cells.get(deckCellKey(Math.floor(x / C), Math.floor(y / C)));
      if (!list) return null;
      let best: number | null = null;
      for (let i = 0; i < list.length; i++) {
        const seg = list[i];
        if (seg.zMin - VIADUCT_DECK_THICKNESS < z - DECK_BLOCK_EPSILON) continue;
        if (best !== null && seg.zMin >= best) continue;
        if (pointInPolygon(seg.poly, x, y)) best = seg.zMin;
      }
      return best;
    },
  };
}

/** 床版の下面に触れている点（橋脚の天端）も床版の陰とみなす余裕 [m] */
const DECK_BLOCK_EPSILON = 0.05;
/** 太陽側へ余分に進めて床版の有無を見る距離 [m] */
const DECK_SUN_PROBE_MARGIN = 0.3;
/** 床版の陰の中の構造物（橋脚）の明るさ係数（建物・高架の影の中と同じ） */
export const UNDER_DECK_STRUCTURE_BRIGHTNESS = IN_SHADOW_BRIGHTNESS;

/**
 * 点から太陽へ向かう光が床版に遮られるか（橋脚の側面・床版の下の構造物が日なたに見えないようにする）
 * 点の真上の床版の下面の高さまで、太陽の仰角（投影影と同じ）で太陽側へ進んだ位置にも床版があれば遮られる。
 * @param field 高架下の判定
 * @param x ワールド X
 * @param y ワールド Y
 * @param z 高さ（標高）
 * @returns 床版の陰なら true
 */
export function isShadedByDeck(field: UnderDeckField, x: number, y: number, z: number): boolean {
  const deck = field.deckAbove(x, y, z);
  if (deck === null) return false;
  const rise = Math.max(0, deck - VIADUCT_DECK_THICKNESS - z);
  // 床版の太陽側の縁（床版の側面の下端）は陰にしないよう、少し先まで床版があるかを見る
  const d = rise * SHADOW_LENGTH_PER_METER + DECK_SUN_PROBE_MARGIN;
  // 太陽は影と反対の向き
  return field.deckAbove(x - SHADOW_DIR.x * d, y - SHADOW_DIR.y * d, z + rise - DECK_BLOCK_EPSILON) !== null;
}

/**
 * 高架の構造物（橋脚・梁など）の頂点ごとの明るさ（床版の陰は暗く、それ以外は 1）
 * @param verts 三角形頂点（[x, 高さ, y]）
 * @param field 高架下の判定
 * @returns 頂点ごとの RGB
 */
export function computeDeckShadeColors(verts: Float32Array, field: UnderDeckField): Float32Array {
  const out = new Float32Array(verts.length);
  for (let i = 0; i + 2 < verts.length; i += 3) {
    const v = isShadedByDeck(field, verts[i], verts[i + 2], verts[i + 1]) ? UNDER_DECK_STRUCTURE_BRIGHTNESS : 1;
    out[i] = v;
    out[i + 1] = v;
    out[i + 2] = v;
  }
  return out;
}
