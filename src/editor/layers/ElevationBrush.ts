/**
 * 標高ブラシの設定と、地形セルへの塗り
 */
import { TERRAIN_CELL_METERS, type TerrainCell } from '../../domain/schema/mapSchema';
import type { ElevationBrushFillMode, ElevationBrushShape } from './LayerTypes';

/** ブラシが覆う地形セル範囲（両端を含む） */
interface CellBounds {
  minRx: number;
  maxRx: number;
  minRy: number;
  maxRy: number;
}

/**
 * 処理名: 標高ブラシ
 *
 * 処理概要:
 * 形状・塗り方・大きさ・変化量を保持し、ブラシ範囲の地形セルの標高を更新する
 *
 * 実装理由:
 * ブラシの大きさの制限と影響度の計算を、レイヤー操作全体の制御から切り離すため
 */
export class ElevationBrush {
  private shape: ElevationBrushShape = 'ellipse';
  private fillMode: ElevationBrushFillMode = 'gradient';
  private radiusMeters = 50;
  private gridCells = 2;
  private peakDelta = 6;

  /**
   * ブラシの形状
   * @returns 形状
   */
  getShape(): ElevationBrushShape {
    return this.shape;
  }

  /**
   * ブラシの形状を設定する
   * @param shape 形状
   */
  setShape(shape: ElevationBrushShape): void {
    this.shape = shape;
  }

  /**
   * ブラシの塗り方
   * @returns 塗り方
   */
  getFillMode(): ElevationBrushFillMode {
    return this.fillMode;
  }

  /**
   * ブラシの塗り方を設定する
   * @param fillMode 塗り方
   */
  setFillMode(fillMode: ElevationBrushFillMode): void {
    this.fillMode = fillMode;
  }

  /**
   * 矩形ブラシの一辺のセル数
   * @returns セル数
   */
  getGridCells(): number {
    return this.gridCells;
  }

  /**
   * 矩形ブラシの一辺のセル数を 1〜12 に収めて設定する
   * @param cells セル数
   */
  setGridCells(cells: number): void {
    this.gridCells = Math.max(1, Math.min(12, Math.round(cells)));
  }

  /**
   * 楕円ブラシの半径
   * @returns 半径 (m)
   */
  getRadiusMeters(): number {
    return this.radiusMeters;
  }

  /**
   * 楕円ブラシの半径を地形セル幅〜300m に収めて設定する
   * @param radius 半径 (m)
   */
  setRadiusMeters(radius: number): void {
    this.radiusMeters = Math.max(TERRAIN_CELL_METERS, Math.min(300, radius));
  }

  /**
   * 楕円ブラシの半径を増減する
   * @param delta 増減量 (m)
   */
  adjustRadiusMeters(delta: number): void {
    this.setRadiusMeters(this.radiusMeters + delta);
  }

  /**
   * 現在の形状に応じて大きさを増減する（矩形はセル数、楕円は 10m 単位）
   * @param stepDelta 増減ステップ
   */
  adjustSize(stepDelta: number): void {
    if (this.shape === 'rect') this.setGridCells(this.gridCells + stepDelta);
    else this.adjustRadiusMeters(stepDelta * 10);
  }

  /**
   * ブラシ 1 回あたりの最大変化量
   * @returns 変化量 (m)
   */
  getPeakDelta(): number {
    return this.peakDelta;
  }

  /**
   * ブラシ 1 回あたりの最大変化量を設定する
   * @param delta 変化量 (m)
   */
  setPeakDelta(delta: number): void {
    this.peakDelta = delta;
  }

  /**
   * 矩形ブラシが覆う地形セル範囲
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @returns 地形セルの範囲（両端を含む）
   */
  getRectGridBounds(wx: number, wy: number): CellBounds {
    const cx = Math.floor(wx / TERRAIN_CELL_METERS);
    const cy = Math.floor(wy / TERRAIN_CELL_METERS);
    const halfLow = Math.floor((this.gridCells - 1) / 2);
    const halfHigh = this.gridCells - 1 - halfLow;
    return {
      minRx: cx - halfLow,
      maxRx: cx + halfHigh,
      minRy: cy - halfLow,
      maxRy: cy + halfHigh,
    };
  }

  /**
   * 処理名: 標高ブラシの塗り
   *
   * 処理概要:
   * ブラシ範囲のセルだけを走査し、標高を更新した新しい配列を返す（範囲外のセルは元の要素を共有する）
   *
   * 実装理由:
   * ドラッグ中は移動のたびに呼ばれるため、マップ全体のセルの複製と判定を避ける
   * @param cells 現在の地形セル（変更しない）
   * @param cols 1 行のセル数
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param nextZ 現在の標高と影響度から更新後の標高を求める関数
   * @returns 更新後の地形セル
   */
  paint(
    cells: readonly TerrainCell[],
    cols: number,
    wx: number,
    wy: number,
    nextZ: (z: number, factor: number) => number,
  ): TerrainCell[] {
    const next = cells.slice();
    const bounds = this.shape === 'rect' ? this.getRectGridBounds(wx, wy) : this.ellipseGridBounds(wx, wy);
    const rows = Math.ceil(cells.length / cols);
    for (let ry = Math.max(0, bounds.minRy); ry <= Math.min(rows - 1, bounds.maxRy); ry++) {
      for (let rx = Math.max(0, bounds.minRx); rx <= Math.min(cols - 1, bounds.maxRx); rx++) {
        const factor = this.factorAt(rx, ry, wx, wy, bounds);
        const cell = cells[ry * cols + rx];
        if (cell && factor > 0) next[ry * cols + rx] = { ...cell, z: Number(nextZ(cell.z, factor).toFixed(2)) };
      }
    }
    return next;
  }

  /**
   * 楕円ブラシの外接矩形が掛かる地形セル範囲
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @returns 地形セルの範囲（両端を含む）
   */
  private ellipseGridBounds(wx: number, wy: number): CellBounds {
    return {
      minRx: Math.floor((wx - this.radiusMeters) / TERRAIN_CELL_METERS),
      maxRx: Math.floor((wx + this.radiusMeters) / TERRAIN_CELL_METERS),
      minRy: Math.floor((wy - this.radiusMeters) / TERRAIN_CELL_METERS),
      maxRy: Math.floor((wy + this.radiusMeters) / TERRAIN_CELL_METERS),
    };
  }

  /**
   * 現在の形状でのセルの影響度
   * @param rx セル列
   * @param ry セル行
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @param bounds ブラシが覆うセル範囲
   * @returns 影響度
   */
  private factorAt(rx: number, ry: number, wx: number, wy: number, bounds: CellBounds): number {
    return this.shape === 'rect' ? this.rectFactor(rx, ry, bounds) : this.ellipseFactor(rx, ry, wx, wy);
  }

  /**
   * 矩形ブラシ内のセルの影響度（平坦塗りは 1、グラデーションは中心からの距離に応じて 0.15 まで下がる）
   * @param rx セル列
   * @param ry セル行
   * @param bounds ブラシが覆うセル範囲
   * @returns 影響度
   */
  private rectFactor(rx: number, ry: number, bounds: CellBounds): number {
    if (this.fillMode === 'flat') return 1;
    const centerRx = (bounds.minRx + bounds.maxRx) * 0.5;
    const centerRy = (bounds.minRy + bounds.maxRy) * 0.5;
    const distance = Math.max(Math.abs(rx - centerRx), Math.abs(ry - centerRy));
    return Math.max(0.15, 1 - distance / (this.gridCells * 0.5));
  }

  /**
   * 楕円ブラシに対するセルの影響度（平坦塗りは 1、グラデーションは中心 1 から外周 0 へ下がる）
   * @param rx セル列
   * @param ry セル行
   * @param wx ブラシ中心 X
   * @param wy ブラシ中心 Y
   * @returns 影響度（セル中心がブラシ外の場合は 0）
   */
  private ellipseFactor(rx: number, ry: number, wx: number, wy: number): number {
    const dx = (rx + 0.5) * TERRAIN_CELL_METERS - wx;
    const dy = (ry + 0.5) * TERRAIN_CELL_METERS - wy;
    const normDist = Math.hypot(dx, dy) / this.radiusMeters;
    if (normDist > 1) return 0;
    return this.fillMode === 'flat' ? 1 : 1 - normDist;
  }
}
