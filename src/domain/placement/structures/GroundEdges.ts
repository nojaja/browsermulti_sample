/**
 * 地表の種別が混ざるセルの地面と、岸のレンガの縁（env_water_grass_and_emergency_vfx_spec §3.5・§3.6）
 */
import { type MapProject, PLACEMENT_BLOCKS_PER_CHUNK, PLACEMENT_BLOCK_METERS } from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { GROUND_CELL_HALF, type GroundCell, parkEdgeField } from '../dualGridGround';
import { dualGridWaterSdf, resolveDualGridShoreSegments } from '../dualGridWater';
import { isForestTile } from '../forestCanopy';
import { WATER_SURFACE_OFFSET, parkGroundColor } from './OpenBlocks';
import type {
  BrickCurbDescriptor,
  EnvOutputAccumulator,
  GroundEdgePadDescriptor,
  ParkPadDescriptor,
  SurfaceKind,
} from './StructureTypes';
import { TILE_SURFACE_OFFSET, smoothPlazaColor, terrainMeshHeight } from './SurfacePads';
import { sampleSurfaceGrid } from './WaterCells';

/** レンガ 1 個の長さの目安 [m]（1 続きの岸線の長さが整数個になるように伸び縮みさせる） */
const BRICK_LENGTH = 0.4;
/** まっすぐな岸線を分ける数（公園と広場の境で縁を止める細かさ） */
const STRAIGHT_STEPS = 8;
/** 草・木を植える、水際からの最小の距離（セル内座標） */
const PLANT_SHORE_MARGIN = 0.25;
/** 草・木を植える、舗装との境からの最小の離れ（公園の割合） */
const PLANT_EDGE_MARGIN = 0.04;

/** 種別の混ざったセルと、4 隅のブロック */
interface MixedCell extends GroundCell {
  forest: boolean;
}

/** 種別の混ざるセルを引く（調べたセルは覚えておき、地面・縁・植物で使い回す） */
export class MixedCells {
  private readonly cells = new Map<number, MixedCell | null>();
  private readonly stride: number;

  /**
   * 引くマップを保持する
   * @param project マッププロジェクト
   * @param grid 地表の種別
   */
  constructor(
    private readonly project: MapProject,
    private readonly grid: SurfaceKind[][],
  ) {
    this.stride = grid[0].length + 2;
  }

  /**
   * 座標を含む表示格子のセル
   * @param x X 座標
   * @param y Y 座標
   * @returns 種別が 2 つ以上混ざるセル（混ざらなければ null）
   */
  at(x: number, y: number): MixedCell | null {
    const gx = Math.floor(x / PLACEMENT_BLOCK_METERS - 0.5);
    const gy = Math.floor(y / PLACEMENT_BLOCK_METERS - 0.5);
    const key = (gy + 1) * this.stride + gx + 1;
    const known = this.cells.get(key);
    if (known !== undefined) return known;
    const cell = this.resolve(gx, gy);
    this.cells.set(key, cell);
    return cell;
  }

  /**
   * ブロックの種別
   * @param x X 座標
   * @param y Y 座標
   * @returns 種別
   */
  kindAt(x: number, y: number): SurfaceKind {
    return sampleSurfaceGrid(this.grid, Math.floor(x / PLACEMENT_BLOCK_METERS), Math.floor(y / PLACEMENT_BLOCK_METERS));
  }

  /**
   * セルの 4 隅の種別を調べる
   * @param gx 北西の隅のブロック X
   * @param gy 北西の隅のブロック Y
   * @returns 種別が 2 つ以上混ざるセル（混ざらなければ null）
   */
  private resolve(gx: number, gy: number): MixedCell | null {
    const corners = [0, 1, 2, 3].map((i): [number, number] => [gx + (i & 1), gy + (i >> 1)]);
    const kinds = corners.map(([cx, cy]) => sampleSurfaceGrid(this.grid, cx, cy));
    if (kinds.every((kind) => kind === kinds[0])) return null;
    /**
     * 種別の隅のビット
     * @param kind 種別
     * @returns ビット
     */
    const maskOf = (kind: SurfaceKind): number => kinds.reduce((m, k, i) => m | (k === kind ? 1 << i : 0), 0);
    return {
      cellX: (gx + 1) * PLACEMENT_BLOCK_METERS,
      cellY: (gy + 1) * PLACEMENT_BLOCK_METERS,
      parkMask: maskOf('park'),
      waterMask: maskOf('water'),
      forest: corners.some(([cx, cy], i) => kinds[i] === 'park' && isForestTile(this.project, cx, cy)),
    };
  }

  /**
   * 地面が、混ざるセルに掛かるか
   * @param pad 地面
   * @returns 掛かるなら true
   */
  touches(pad: ParkPadDescriptor): boolean {
    const lastX = Math.floor((pad.x + pad.w / 2 - GROUND_CELL_HALF - 1e-6) / PLACEMENT_BLOCK_METERS);
    const lastY = Math.floor((pad.y + pad.d / 2 - GROUND_CELL_HALF - 1e-6) / PLACEMENT_BLOCK_METERS);
    const firstX = Math.floor((pad.x - pad.w / 2 - GROUND_CELL_HALF + 1e-6) / PLACEMENT_BLOCK_METERS);
    for (
      let gy = Math.floor((pad.y - pad.d / 2 - GROUND_CELL_HALF + 1e-6) / PLACEMENT_BLOCK_METERS);
      gy <= lastY;
      gy++
    ) {
      for (let gx = firstX; gx <= lastX; gx++) {
        if (this.at((gx + 1) * PLACEMENT_BLOCK_METERS, (gy + 1) * PLACEMENT_BLOCK_METERS) !== null) return true;
      }
    }
    return false;
  }
}

/**
 * 範囲を、セルの半分ごとの線で区切る
 * @param center 中心
 * @param size 長さ
 * @returns 区切りの位置（両端を含む）
 */
function cutsOf(center: number, size: number): number[] {
  const [start, end] = [center - size / 2, center + size / 2];
  const cuts = [start];
  for (let at = (Math.floor(start / GROUND_CELL_HALF + 1e-6) + 1) * GROUND_CELL_HALF; at < end - 1e-6;) {
    cuts.push(at);
    at += GROUND_CELL_HALF;
  }
  cuts.push(end);
  return cuts;
}

/**
 * 地面を、セルの四分区画ごとに分ける
 * @param pad 地面
 * @returns 分けた地面（高さは四隅から補間する）
 */
function splitPad(pad: ParkPadDescriptor): ParkPadDescriptor[] {
  const { zNW = pad.z, zNE = pad.z, zSW = pad.z, zSE = pad.z } = pad;
  /**
   * 地面の中の高さ
   * @param x X 座標
   * @param y Y 座標
   * @returns 高さ
   */
  const heightAt = (x: number, y: number): number => {
    const u = (x - pad.x) / pad.w + 0.5;
    const v = (y - pad.y) / pad.d + 0.5;
    return (zNW * (1 - u) + zNE * u) * (1 - v) + (zSW * (1 - u) + zSE * u) * v;
  };
  const xs = cutsOf(pad.x, pad.w);
  const ys = cutsOf(pad.y, pad.d);
  const parts: ParkPadDescriptor[] = [];
  for (let j = 1; j < ys.length; j++) {
    const y0 = ys[j - 1];
    const y1 = ys[j];
    for (let i = 1; i < xs.length; i++) {
      const x0 = xs[i - 1];
      const x1 = xs[i];
      const x = (x0 + x1) / 2;
      const y = (y0 + y1) / 2;
      parts.push({
        x,
        y,
        w: x1 - x0,
        d: y1 - y0,
        z: heightAt(x, y),
        zNW: heightAt(x0, y0),
        zNE: heightAt(x1, y0),
        zSW: heightAt(x0, y1),
        zSE: heightAt(x1, y1),
        colorHex: pad.colorHex,
      });
    }
  }
  return parts;
}

/** 種別ごとの地面の移し方 */
interface PadSource {
  kind: SurfaceKind;
  /** 境界の地面の高さへの差 [m] */
  lift: number;
}

/**
 * 混ざるセルに掛かる部分を境界の地面へ移し、残りを返す
 * @param seed マップのシード
 * @param cells 種別の混ざるセル
 * @param pads 地面
 * @param source 種別と高さの差
 * @param out 境界の地面の出力先
 * @returns 四角いまま描く地面
 */
function moveMixedPads(
  seed: number,
  cells: MixedCells,
  pads: ParkPadDescriptor[],
  source: PadSource,
  out: GroundEdgePadDescriptor[],
): ParkPadDescriptor[] {
  return pads.flatMap((pad) => {
    if (!cells.touches(pad)) return [pad];
    return splitPad(pad).flatMap((part) => {
      const cell = cells.at(part.x, part.y);
      if (!cell) return [part];
      const { colorHex, ...rect } = part;
      const { forest, ...ground } = cell;
      const { zNW = part.z, zNE = part.z, zSW = part.z, zSE = part.z } = rect;
      const { lift } = source;
      out.push({
        ...rect,
        ...ground,
        z: part.z + lift,
        zNW: zNW + lift,
        zNE: zNE + lift,
        zSW: zSW + lift,
        zSE: zSE + lift,
        parkColorHex: source.kind === 'park' ? colorHex : parkGroundColor(part.x, part.y, seed, forest),
        plazaColorHex: source.kind === 'plaza' ? colorHex : smoothPlazaColor(part.x, part.y, seed),
      });
      return [];
    });
  });
}

/**
 * 岸線の点での、水の側を向く単位ベクトル
 * @param mask 水の隅のビット
 * @param u セル内 X
 * @param v セル内 Y
 * @returns 向き
 */
function towardWater(mask: number, u: number, v: number): [number, number] {
  const e = 1e-3;
  const du = dualGridWaterSdf(mask, u - e, v) - dualGridWaterSdf(mask, u + e, v);
  const dv = dualGridWaterSdf(mask, u, v - e) - dualGridWaterSdf(mask, u, v + e);
  const length = Math.hypot(du, dv) || 1;
  return [du / length, dv / length];
}

/**
 * 1 セルの岸のうち、広場に面する所のレンガの縁
 * @param cell セル
 * @param surface 地形表面
 * @returns 縁
 */
function curbsOfCell(cell: GroundCell, surface: TerrainSurface | undefined): BrickCurbDescriptor[] {
  const { cellX, cellY, waterMask } = cell;
  const segments = resolveDualGridShoreSegments(waterMask);
  // まっすぐな岸は 1 本で返るので、曲線と同じくらいの長さに分ける
  const steps = segments.length === 1 ? STRAIGHT_STEPS : 1;
  const pieces = segments.flatMap((s) =>
    Array.from({ length: steps }, (_, i) => {
      const [a, b] = [i / steps, (i + 1) / steps];
      return [
        [s.x0 + (s.x1 - s.x0) * a, s.y0 + (s.y1 - s.y0) * a],
        [s.x0 + (s.x1 - s.x0) * b, s.y0 + (s.y1 - s.y0) * b],
      ];
    }),
  );
  const total = pieces.reduce((sum, [a, b]) => sum + Math.hypot(b[0] - a[0], b[1] - a[1]), 0) * GROUND_CELL_HALF;
  // 向かい合う 2 つの岸（サドル）でも、それぞれが整数個になるよう偶数にする
  const bricks = 2 * Math.round(total / BRICK_LENGTH / 2);
  return pieces.flatMap(([a, b], i): BrickCurbDescriptor[] => {
    const [x0, y0, x1, y1] = [
      cellX + a[0] * GROUND_CELL_HALF,
      cellY + a[1] * GROUND_CELL_HALF,
      cellX + b[0] * GROUND_CELL_HALF,
      cellY + b[1] * GROUND_CELL_HALF,
    ];
    if (parkEdgeField(cell, (x0 + x1) / 2, (y0 + y1) / 2) > 0) return [];
    const [n0, n1] = [towardWater(waterMask, a[0], a[1]), towardWater(waterMask, b[0], b[1])];
    return [
      {
        cx: cellX,
        cy: cellY,
        x0,
        y0,
        x1,
        y1,
        n0,
        n1,
        z0: terrainMeshHeight(surface, x0, y0),
        z1: terrainMeshHeight(surface, x1, y1),
        u0: (bricks * i) / pieces.length,
        u1: (bricks * (i + 1)) / pieces.length,
      },
    ];
  });
}

/**
 * チャンクの岸のレンガの縁を集める
 * @param surface 地形表面
 * @param cells 種別の混ざるセル
 * @param chunk チャンクの番号
 * @returns 縁
 */
function chunkCurbs(
  surface: TerrainSurface | undefined,
  cells: MixedCells,
  chunk: readonly [number, number],
): BrickCurbDescriptor[] {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  return Array.from({ length: N * N }, (_, i) => [chunk[0] * N + (i % N), chunk[1] * N + Math.floor(i / N)]).flatMap(
    ([gx, gy]) => {
      const cell = cells.at(gx * PLACEMENT_BLOCK_METERS, gy * PLACEMENT_BLOCK_METERS);
      return cell?.waterMask ? curbsOfCell(cell, surface) : [];
    },
  );
}

/**
 * 公園に植えた草・木のうち、芝の範囲にある物だけを残す（建物の庭の草など、公園でないタイルの物は触らない）
 * @param cells 種別の混ざるセル
 * @param plants 草・木
 * @returns 残す草・木
 */
function keepOnLawn<T extends { x: number; y: number }>(cells: MixedCells, plants: readonly T[]): T[] {
  return plants.filter(({ x, y }) => {
    const cell = cells.at(x, y);
    if (!cell || cells.kindAt(x, y) !== 'park') return true;
    const [u, v] = [(x - cell.cellX) / GROUND_CELL_HALF, (y - cell.cellY) / GROUND_CELL_HALF];
    return parkEdgeField(cell, x, y) > PLANT_EDGE_MARGIN && dualGridWaterSdf(cell.waterMask, u, v) > PLANT_SHORE_MARGIN;
  });
}

/**
 * 種別の混ざるセルの地面・植物・岸の縁を、なだらかな境界に合わせて作り直す
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param grid 地表の種別（作るチャンクと、その周りのチャンク）
 * @param chunks 作るチャンクの番号
 * @param out 出力先（書き換える）
 */
export function smoothGroundEdges(
  project: MapProject,
  surface: TerrainSurface | undefined,
  grid: SurfaceKind[][],
  chunks: ReadonlyArray<readonly [number, number]>,
  out: EnvOutputAccumulator,
): void {
  const cells = new MixedCells(project, grid);
  const { seed } = project.spec;
  const edges: GroundEdgePadDescriptor[] = [];
  out.parkPads = moveMixedPads(seed, cells, out.parkPads, { kind: 'park', lift: 0 }, edges);
  out.plazaPads = moveMixedPads(seed, cells, out.plazaPads, { kind: 'plaza', lift: 0 }, edges);
  // 水域のタイルにも、岸線の外側に陸がある。当たり判定に使う元の地面は変えない
  const lift = TILE_SURFACE_OFFSET - WATER_SURFACE_OFFSET;
  moveMixedPads(seed, cells, out.waterPads, { kind: 'water', lift }, edges);
  out.groundEdgePads = edges;
  out.brickCurbs = chunks.flatMap((chunk) => chunkCurbs(surface, cells, chunk));
  out.grassClumps = keepOnLawn(cells, out.grassClumps);
  out.parkTrees = keepOnLawn(cells, out.parkTrees);
  if (out.forestCrowns) out.forestCrowns = keepOnLawn(cells, out.forestCrowns);
}
