import { describe, expect, it } from 'vitest';
import type { TerrainCell } from '../../src/domain/schema/mapSchema';
import { ElevationBrush } from '../../src/editor/layers/ElevationBrush';

// 地形セルは 1 辺 25m。5 列 × 4 行のマップで確かめる
const COLS = 5;

/**
 * 標高 0 の地形セルを並べる
 * @param count セル数
 * @returns 地形セル
 */
function flatCells(count = 20): TerrainCell[] {
  return Array.from({ length: count }, () => ({ z: 0 }) as TerrainCell);
}

/**
 * 影響度をそのまま標高として塗り、行ごとの値にする
 * @param brush ブラシ
 * @param wx ブラシ中心 X
 * @param wy ブラシ中心 Y
 * @returns 行ごとの標高
 */
function paintedRows(brush: ElevationBrush, wx: number, wy: number): number[][] {
  const z = brush.paint(flatCells(), COLS, wx, wy, (_z, factor) => factor).map((cell) => cell.z);
  return [0, 1, 2, 3].map((row) => z.slice(row * COLS, (row + 1) * COLS));
}

/**
 * 矩形ブラシを作る
 * @param cells 一辺のセル数
 * @param fillMode 塗り方
 * @returns ブラシ
 */
function rectBrush(cells: number, fillMode: 'flat' | 'gradient'): ElevationBrush {
  const brush = new ElevationBrush();
  brush.setShape('rect');
  brush.setGridCells(cells);
  brush.setFillMode(fillMode);
  return brush;
}

describe('標高ブラシ', () => {
  it('楕円の平坦塗りは、中心がちょうど半径の距離にあるセルまで塗る', () => {
    const brush = new ElevationBrush();
    brush.setFillMode('flat');
    brush.setRadiusMeters(25);
    expect(paintedRows(brush, 62.5, 37.5)).toEqual([
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
      [0, 0, 0, 0, 0],
    ]);
  });

  it('楕円のグラデーションは、中心 1 から半径の位置で 0 まで距離に比例して下がる', () => {
    const brush = new ElevationBrush();
    brush.setRadiusMeters(50);
    // 斜め隣は 25√2 / 50 = 0.707 → 0.29
    expect(paintedRows(brush, 62.5, 37.5)).toEqual([
      [0, 0.29, 0.5, 0.29, 0],
      [0, 0.5, 1, 0.5, 0],
      [0, 0.29, 0.5, 0.29, 0],
      [0, 0, 0, 0, 0],
    ]);
  });

  it('矩形の偶数セルは、中心のセルから右下へ広がる', () => {
    expect(paintedRows(rectBrush(2, 'flat'), 30, 30)).toEqual([
      [0, 0, 0, 0, 0],
      [0, 1, 1, 0, 0],
      [0, 1, 1, 0, 0],
      [0, 0, 0, 0, 0],
    ]);
  });

  it('矩形のグラデーションは、中心から離れるほど下がり 0.15 で止まる', () => {
    // 3 セル: 隣は 1 - 1 / 1.5 = 0.33
    expect(paintedRows(rectBrush(3, 'gradient'), 60, 30)).toEqual([
      [0, 0.33, 0.33, 0.33, 0],
      [0, 0.33, 1, 0.33, 0],
      [0, 0.33, 0.33, 0.33, 0],
      [0, 0, 0, 0, 0],
    ]);
    // 12 セル: 端は 1 - 5.5 / 6 = 0.08 なので 0.15 になる（列は 0〜11、行は 0〜11 を覆う）
    expect(paintedRows(rectBrush(12, 'gradient'), 130, 130)[0]).toEqual([0.15, 0.15, 0.15, 0.15, 0.15]);
  });

  it('マップの端をまたぐ範囲は、反対側の列や行に回り込まない', () => {
    expect(paintedRows(rectBrush(3, 'flat'), 0, 0)).toEqual([
      [1, 1, 0, 0, 0],
      [1, 1, 0, 0, 0],
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
    ]);
    expect(paintedRows(rectBrush(3, 'flat'), 124, 99)).toEqual([
      [0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0],
      [0, 0, 0, 1, 1],
      [0, 0, 0, 1, 1],
    ]);
  });

  it('元の配列とセルを変えず、範囲外のセルは同じ要素を共有する', () => {
    const cells = flatCells();
    const next = rectBrush(1, 'flat').paint(cells, COLS, 30, 30, (z) => z + 1.234);
    expect(cells).toEqual(flatCells());
    expect(next[6]).toEqual({ z: 1.23 });
    expect(next.filter((cell, i) => cell !== cells[i])).toHaveLength(1);
  });

  it('行の途中で終わるセル配列でも、存在するセルだけを塗る', () => {
    const next = rectBrush(3, 'flat').paint(flatCells(7), COLS, 60, 30, () => 9);
    expect(next.map((cell) => cell.z)).toEqual([0, 9, 9, 9, 0, 0, 9]);
  });

  it('大きさの増減は形状に応じて、セル数または 10m 単位の半径に働く', () => {
    const brush = rectBrush(2, 'flat');
    brush.adjustSize(1);
    expect([brush.getGridCells(), brush.getRadiusMeters()]).toEqual([3, 50]);
    brush.setShape('ellipse');
    brush.adjustSize(-1);
    expect([brush.getGridCells(), brush.getRadiusMeters()]).toEqual([3, 40]);
  });
});
