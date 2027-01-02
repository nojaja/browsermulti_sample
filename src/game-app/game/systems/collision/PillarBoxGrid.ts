import { insertIntoCells, packCellKey } from '../../../../domain/math/cellGrid';
import type { ViaductPillarBox } from '../../../../domain/road/viaductStructure';
import type { BuildingCollisionBox } from '../../../../map/MapData';

/** 高架橋脚 1 本の当たり判定（橋脚は動かないため、矩形を使い回す） */
export interface PillarHitBox {
  box: BuildingCollisionBox;
  zBottom: number;
  zTop: number;
}

/** 区画の大きさ [m] */
const CELL_METERS = 16;
/** 区画の外側へ、これだけ離れた橋脚まで各区画に載せる [m]（調べる範囲の半分の長さの上限） */
const REACH_METERS = 16;

/** 橋脚の無い区画で返す空の一覧 */
const NO_PILLARS: readonly PillarHitBox[] = [];

/**
 * 高架橋脚を区画ごとに分けた一覧。
 * 高架の長いマップでは橋脚が多く、車両ごとに全部を調べると時間がかかるため、調べる範囲の中心がある区画だけを見る。
 * どの区画の中でも、橋脚は元の並び順のまま 1 度だけ現れる。
 */
export class PillarBoxGrid {
  private readonly all: PillarHitBox[];
  private readonly cells = new Map<number, PillarHitBox[]>();

  /**
   * 橋脚を区画へ振り分ける
   * @param pillars 高架橋脚
   */
  constructor(pillars: readonly ViaductPillarBox[]) {
    this.all = pillars.map(({ x, y, w, d, zBottom, zTop }) => ({
      box: { minX: x - w * 0.5, maxX: x + w * 0.5, minY: y - d * 0.5, maxY: y + d * 0.5 },
      zBottom,
      zTop,
    }));
    for (const item of this.all) {
      const { minX, maxX, minY, maxY } = item.box;
      const reach = {
        minX: minX - REACH_METERS,
        maxX: maxX + REACH_METERS,
        minY: minY - REACH_METERS,
        maxY: maxY + REACH_METERS,
      };
      insertIntoCells(this.cells, reach, CELL_METERS, item);
    }
  }

  /**
   * 範囲に重なり得る橋脚の一覧（重ならないものも含むので、呼び出し側で範囲と高さを確かめる）
   * @param minX 範囲の最小 X
   * @param maxX 範囲の最大 X
   * @param minY 範囲の最小 Y
   * @param maxY 範囲の最大 Y
   * @returns 橋脚の一覧（書き換えないこと）
   */
  near(minX: number, maxX: number, minY: number, maxY: number): readonly PillarHitBox[] {
    if (Math.max(maxX - minX, maxY - minY) > REACH_METERS * 2) return this.all;
    const gx = Math.floor((minX + maxX) / (CELL_METERS * 2));
    const gy = Math.floor((minY + maxY) / (CELL_METERS * 2));
    return this.cells.get(packCellKey(gx, gy)) ?? NO_PILLARS;
  }
}
