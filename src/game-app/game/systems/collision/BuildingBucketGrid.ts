import { buildDenseCellIndex } from '../../../../domain/math/denseCellIndex';
import type { BuildingCollisionBox } from '../../../../map/MapData';

/** 建物矩形の空間バケットの一辺 [m] */
export const BOX_BUCKET_METERS = 20;
/** バケット一辺の逆数（検索側の座標変換用） */
const INV_BOX_BUCKET = 1 / BOX_BUCKET_METERS;

/**
 * ワールド座標を検索用の空間バケット座標へ変換する（検索側の範囲計算をこの1か所にそろえる）
 * @param v ワールド座標 [m]
 * @returns バケット座標
 */
export function toBucketCoord(v: number): number {
  return Math.floor(v * INV_BOX_BUCKET);
}

/**
 * 建物連続矩形の 20m 空間バケット（密な 2 次元配列）。
 * 当たり判定はゲーム中 1 ティックに数千回バケットを引くため、
 * Smi に収まらない数値キーの Map ではなく、建物の外接範囲だけを覆う配列で持つ。
 * 登録先のバケット座標は矩形の端を BOX_BUCKET_METERS で割って求め、同じバケット内は登録順に並ぶ。
 */
export class BuildingBucketGrid {
  /**
   * @param minBx 左端バケット X
   * @param minBy 上端バケット Y
   * @param spanX 横バケット数
   * @param spanY 縦バケット数
   * @param cells バケットごとの建物矩形配列（空バケットは undefined）
   */
  private constructor(
    private readonly minBx: number,
    private readonly minBy: number,
    private readonly spanX: number,
    private readonly spanY: number,
    private readonly cells: Array<BuildingCollisionBox[] | undefined>,
  ) {}

  /**
   * 建物矩形配列から空間バケットを作る
   * @param boxes 建物矩形配列
   * @returns 空間バケット
   */
  static build(boxes: BuildingCollisionBox[]): BuildingBucketGrid {
    const index = buildDenseCellIndex(
      boxes.map((box) => ({
        gx0: Math.floor(box.minX / BOX_BUCKET_METERS),
        gx1: Math.floor(box.maxX / BOX_BUCKET_METERS),
        gy0: Math.floor(box.minY / BOX_BUCKET_METERS),
        gy1: Math.floor(box.maxY / BOX_BUCKET_METERS),
      })),
    );
    const cells = Array.from({ length: index.spanX * index.spanY }, (_, k) => {
      const start = index.cellStart[k];
      const end = index.cellStart[k + 1];
      if (start === end) return undefined;
      return Array.from(index.cellItems.subarray(start, end), (item) => boxes[item]);
    });
    return new BuildingBucketGrid(index.minGx, index.minGy, index.spanX, index.spanY, cells);
  }

  /**
   * 矩形 [minX, maxX] × [minY, maxY] に重なる空でないバケットの建物配列を out へ集める（by → bx の順）。
   * 範囲は格子の中へ切り詰める（格子外・無限大・NaN の範囲でも格子の大きさを超えて回らない）。
   * 当たり判定の最頻出経路でコールバック（呼び出しごとのクロージャ生成）を使わずに済ませるため、呼び出し側の再利用バッファへ詰める。
   * @param minX 最小 X
   * @param maxX 最大 X
   * @param minY 最小 Y
   * @param maxY 最大 Y
   * @param out 出力先（先頭から上書きし、長さを詰める）
   * @returns out
   */
  listsInRect(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    out: BuildingCollisionBox[][],
  ): BuildingCollisionBox[][] {
    out.length = 0;
    // 格子の中へ切り詰める（無限大の座標でも格子の大きさで止まり、NaN は比較が false でループに入らない）
    const lx0 = Math.max(0, toBucketCoord(minX) - this.minBx);
    const lx1 = Math.min(this.spanX - 1, toBucketCoord(maxX) - this.minBx);
    const ly0 = Math.max(0, toBucketCoord(minY) - this.minBy);
    const ly1 = Math.min(this.spanY - 1, toBucketCoord(maxY) - this.minBy);
    for (let ly = ly0; ly <= ly1; ly++) {
      const row = ly * this.spanX;
      for (let lx = lx0; lx <= lx1; lx++) {
        const list = this.cells[row + lx];
        if (list) out.push(list);
      }
    }
    return out;
  }

  /**
   * 範囲の端のバケット X を、格子の横の範囲へ切り詰める（無限大でも格子の大きさで止まる）
   * @param bx バケット X
   * @returns 格子の左端の 1 つ外から右端の 1 つ外までのバケット X
   */
  clampBx(bx: number): number {
    return Math.max(this.minBx - 1, Math.min(this.minBx + this.spanX, bx));
  }

  /**
   * 範囲の端のバケット Y を、格子の縦の範囲へ切り詰める
   * @param by バケット Y
   * @returns 格子の上端の 1 つ外から下端の 1 つ外までのバケット Y
   */
  clampBy(by: number): number {
    return Math.max(this.minBy - 1, Math.min(this.minBy + this.spanY, by));
  }

  /**
   * バケット (bx, by) の建物矩形配列を返す
   * @param bx バケット X
   * @param by バケット Y
   * @returns 建物矩形配列（範囲外・空なら undefined）
   */
  get(bx: number, by: number): BuildingCollisionBox[] | undefined {
    const lx = bx - this.minBx;
    const ly = by - this.minBy;
    // 横にはみ出すと隣の行を指すので弾く。縦のはみ出しと NaN は配列の範囲外になり undefined が返る
    if (lx < 0 || lx >= this.spanX) return undefined;
    return this.cells[ly * this.spanX + lx];
  }
}
