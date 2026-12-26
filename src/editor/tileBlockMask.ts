import { isWorldPointBlockedByGraph } from '../domain/index';
import { type MapNode, type MapProject, PLACEMENT_BLOCK_METERS } from '../domain/schema/mapSchema';

/** 未判定・空き・道路と重なる */
const UNKNOWN = 0;
const FREE = 1;
const BLOCKED = 2;

/** 区画ごとの、道路・川との重なり（問い合わせた区画だけを判定して覚える） */
class TileBlockMask {
  private readonly cells: Uint8Array;
  private readonly nodeMap: Map<string, MapNode>;

  /**
   * 判定するマップを保持する
   * @param project 判定するマップ
   * @param cols 区画の列数
   * @param rows 区画の行数
   */
  constructor(
    private readonly project: MapProject,
    private readonly cols: number,
    private readonly rows: number,
  ) {
    this.cells = new Uint8Array(cols * rows);
    this.nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  }

  /**
   * 重なりが変わらないマップか（編集のたびに変わった配列だけが作り直されるので、参照で比べる）
   * @param project 比べるマップ
   * @param cols 区画の列数
   * @param rows 区画の行数
   * @returns 道路・標高・大きさが同じなら true
   */
  matches(project: MapProject, cols: number, rows: number): boolean {
    const own = this.project;
    return (
      own.nodes === project.nodes &&
      own.edges === project.edges &&
      own.terrainCells === project.terrainCells &&
      this.cols === cols &&
      this.rows === rows
    );
  }

  /**
   * 区画の中心が道路・川の範囲に入るか
   * @param bx 区画の列
   * @param by 区画の行
   * @returns 入るなら true
   */
  isBlocked(bx: number, by: number): boolean {
    const i = by * this.cols + bx;
    if (this.cells[i] === UNKNOWN) {
      const x = (bx + 0.5) * PLACEMENT_BLOCK_METERS;
      const y = (by + 0.5) * PLACEMENT_BLOCK_METERS;
      this.cells[i] = isWorldPointBlockedByGraph(this.project, this.nodeMap, x, y, 0).blocked ? BLOCKED : FREE;
    }
    return this.cells[i] === BLOCKED;
  }
}

let latest: TileBlockMask | null = null;

/**
 * 処理名: 道路と重なる区画の取得
 *
 * 処理概要:
 * 道路・標高・マップの大きさが直前と同じなら、直前の判定結果をそのまま返す
 *
 * 実装理由:
 * 区画の判定は全区画 × 全道路の計算になり、描くたびに行うと視点移動や塗りが重くなるため
 * @param project マップ
 * @param cols 区画の列数
 * @param rows 区画の行数
 * @returns 区画ごとの重なり
 */
export function tileBlockMaskOf(project: MapProject, cols: number, rows: number): TileBlockMask {
  if (!latest?.matches(project, cols, rows)) latest = new TileBlockMask(project, cols, rows);
  return latest;
}
