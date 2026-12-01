import type { ProceduralRoadMeshData } from '../../domain/road/roadNetwork';
import { TERRAIN_CELL_METERS, TERRAIN_CELLS_PER_CHUNK, type TerrainCell } from '../../domain/schema/mapSchema';
import type { Bounds } from '../road_patterns/roadPatternMetrics';

/**
 * 標高（スロープ・崖）上の道路メッシュの破綻計測
 *
 * 生成実装を呼ばず、出力メッシュ（地形・道路・歩道・区画線の三角形、デカール配置）と
 * 入力の地形セルから仕様どおりに求めた理想地表（四隅標高の双線形補間）だけで評価する。
 * 「上から見て道路の上に地形が出ていないか」「横断歩道が路面に埋まっていないか」を高さで数える。
 */

/** 計測グリッド解像度（m） */
const CELL = 0.25;
/** 地形が路面と同じ高さ以上なら「地形が出ている」（Z ファイティング含む）とみなす余裕（m） */
const POKE_EPS = 0.02;
/** 路面が地形から浮いているとみなす高さ（m）。路面オフセット 0.25m + 0.5m */
const FLOAT_LIMIT = 0.75;
/** 1 セル（0.25m）での路面の段差とみなす高さ差（m）。勾配 80% 相当で、正常な坂では起きない */
const STEP_LIMIT = 0.2;
/** 同一セルに重なる路面三角形の高さの食い違い（m） */
const SEAM_LIMIT = 0.05;
/** 地形メッシュと理想地表の差・路面と理想路面の差の許容（m） */
const SPEC_TOL = 0.1;
const ROAD_SPEC_TOL = 0.2;
/** 仕様上の路面オフセット（road_geometry_and_junction_spec §3） */
const ROAD_OFFSET = 0.25;
/** 横断歩道の縞・停止線の寸法と高さ（V3SceneBuilder の描画と同じ） */
const DECAL_LIFT = 0.36;
const DECAL_HALF_THICK = 0.02;

export interface SlopePatternMetrics {
  /** 車道の上に地形が出ている（または同じ高さで Z ファイティングする）面積 */
  terrainOverRoadM2: number;
  /** 歩道の上に地形が出ている面積 */
  terrainOverSidewalkM2: number;
  /** 車道上での地形の突き出し量の最大（m、0 = 突き出し無し） */
  maxTerrainOverRoadM: number;
  /** 横断歩道・停止線の上面が路面（または地形）より下にある面積 */
  decalBuriedM2: number;
  /** 一部でも埋没している横断歩道・停止線の個数 / 総数 */
  buriedDecals: number;
  decalTotal: number;
  /** 路面が地形から 0.75m 以上浮いている面積 */
  roadFloatM2: number;
  /** 同じ位置に重なる車道三角形の高さが食い違う面積（継ぎ目の段差・Z ファイティング） */
  roadSeamM2: number;
  /** 隣接セル間で路面が 0.2m 以上跳ぶ面積（段差・裂け目） */
  roadStepM2: number;
  /** 車道の高さが理想路面（理想地表 + 0.25m）から 0.2m 以上ずれる面積 */
  roadOffSpecM2: number;
  /** 地形メッシュが理想地表（双線形補間）から 0.1m 以上ずれる面積と最大差 */
  terrainOffSpecM2: number;
  maxTerrainOffSpecM: number;
  /** 上から見て地形が無い面積（地形の裂け目） */
  terrainCracksM2: number;
}

export interface SlopePatternMasks {
  bounds: Bounds;
  cols: number;
  rows: number;
  cell: number;
  terrainOverRoad: Uint8Array;
  terrainOverSidewalk: Uint8Array;
  decalBuried: Uint8Array;
  roadSeam: Uint8Array;
  roadFloat: Uint8Array;
  terrainCracks: Uint8Array;
}

/** 断面プロファイル（距離 s ごとの高さ。NaN = 該当なし） */
export interface SlopeProfile {
  name: string;
  s: number[];
  terrain: number[];
  ideal: number[];
  road: number[];
  sidewalk: number[];
}

/** 高さ付きラスタ（セルごとの最上面・最下面・被覆数） */
export class HeightRaster {
  readonly cols: number;
  readonly rows: number;
  readonly top: Float32Array;
  readonly bottom: Float32Array;
  readonly count: Uint8Array;
  /**
   * @param b 計測範囲
   */
  constructor(readonly b: Bounds) {
    this.cols = Math.ceil((b.x1 - b.x0) / CELL);
    this.rows = Math.ceil((b.y1 - b.y0) / CELL);
    this.top = new Float32Array(this.cols * this.rows).fill(-Infinity);
    this.bottom = new Float32Array(this.cols * this.rows).fill(Infinity);
    this.count = new Uint8Array(this.cols * this.rows);
  }
  /** @param i 列 */
  cx(i: number): number {
    return this.b.x0 + (i + 0.5) * CELL;
  }
  /** @param j 行 */
  cy(j: number): number {
    return this.b.y0 + (j + 0.5) * CELL;
  }
  /**
   * 位置のセル番号（範囲外は -1）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns セル番号
   */
  index(x: number, y: number): number {
    const i = Math.floor((x - this.b.x0) / CELL);
    const j = Math.floor((y - this.b.y0) / CELL);
    return i < 0 || j < 0 || i >= this.cols || j >= this.rows ? -1 : j * this.cols + i;
  }
  /**
   * 三角形 [x, 高さ, y] 配列を高さ付きでラスタライズする（上から見て面積 0 の三角形＝崖スカート等は無視）
   * @param verts 三角形頂点配列
   */
  addTriangles(verts: Float32Array): void {
    for (let t = 0; t + 8 < verts.length; t += 9) {
      const ax = verts[t], az = verts[t + 1], ay = verts[t + 2];
      const bx = verts[t + 3], bz = verts[t + 4], by = verts[t + 5];
      const cx = verts[t + 6], cz = verts[t + 7], cy = verts[t + 8];
      const minX = Math.min(ax, bx, cx), maxX = Math.max(ax, bx, cx), minY = Math.min(ay, by, cy), maxY = Math.max(ay, by, cy);
      if (maxX < this.b.x0 || minX > this.b.x1 || maxY < this.b.y0 || minY > this.b.y1) continue;
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(det) < 1e-6) continue;
      const i0 = Math.max(0, Math.floor((minX - this.b.x0) / CELL)), i1 = Math.min(this.cols - 1, Math.floor((maxX - this.b.x0) / CELL));
      const j0 = Math.max(0, Math.floor((minY - this.b.y0) / CELL)), j1 = Math.min(this.rows - 1, Math.floor((maxY - this.b.y0) / CELL));
      for (let j = j0; j <= j1; j++) {
        const py = this.cy(j);
        for (let i = i0; i <= i1; i++) {
          const px = this.cx(i);
          const l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / det;
          const l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / det;
          const l3 = 1 - l1 - l2;
          if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
          const z = l1 * az + l2 * bz + l3 * cz;
          const k = j * this.cols + i;
          if (z > this.top[k]) this.top[k] = z;
          if (z < this.bottom[k]) this.bottom[k] = z;
          if (this.count[k] < 255) this.count[k]++;
        }
      }
    }
  }
  /**
   * 位置の最上面高さ（無ければ NaN）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 高さ
   */
  topAt(x: number, y: number): number {
    const k = this.index(x, y);
    return k >= 0 && this.count[k] > 0 ? this.top[k] : NaN;
  }
}

/**
 * 仕様（map_architecture_and_editor_spec §2.1）どおりの理想地表: セルの四隅標高の双線形補間。
 * 四隅は北西 = 自セル z、東・南・南東は境界が補間（slopeEast / slopeSouth）なら隣接セルの z、崖なら自セル z。
 * @param cells 地形セル
 * @param chunksX 横チャンク数
 * @returns 位置 → 理想地表高さ
 */
export function idealGround(cells: TerrainCell[], chunksX: number): (x: number, y: number) => number {
  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = Math.floor(cells.length / cols);
  /**
   *
   * @param rx
   * @param ry
   */
  const at = (rx: number, ry: number) =>
    cells[Math.max(0, Math.min(rows - 1, ry)) * cols + Math.max(0, Math.min(cols - 1, rx))];
  return (x, y) => {
    const gx = Math.max(0, Math.min(cols - 1e-6, x / TERRAIN_CELL_METERS));
    const gy = Math.max(0, Math.min(rows - 1e-6, y / TERRAIN_CELL_METERS));
    const rx = Math.floor(gx), ry = Math.floor(gy);
    const u = gx - rx, v = gy - ry;
    const c = at(rx, ry);
    const ne = c.slopeEast ? at(rx + 1, ry).z : c.z;
    const sw = c.slopeSouth ? at(rx, ry + 1).z : c.z;
    const se = c.slopeEast && c.slopeSouth ? at(rx + 1, ry + 1).z : c.z;
    return (c.z * (1 - u) + ne * u) * (1 - v) + (sw * (1 - u) + se * u) * v;
  };
}

/**
 * 横断歩道の縞・停止線を、描画と同じ寸法の矩形（上面高さ付き）へ展開する
 * @param decal デカール
 * @returns 矩形（4 頂点）と上面高さ
 */
function decalRects(decal: ProceduralRoadMeshData['layer3DecalPlacements'][number]): Array<{ pts: Array<[number, number]>; top: number }> {
  const top = decal.z + DECAL_LIFT + DECAL_HALF_THICK;
  const c = Math.cos(decal.angle), s = Math.sin(decal.angle);
  /**
   *
   * @param along
   * @param across
   * @param off
   */
  const rect = (along: number, across: number, off: number) => ({
    top,
    pts: [
      [-along / 2, off - across / 2],
      [along / 2, off - across / 2],
      [along / 2, off + across / 2],
      [-along / 2, off + across / 2],
    ].map(([u, v]): [number, number] => [decal.x + u * c - v * s, decal.y + u * s + v * c]),
  });
  if (decal.kind === 'stop_line') return [rect(0.45, decal.width ?? 4, 0)];
  if (decal.kind !== 'crosswalk') return [];
  const count = Math.max(3, Math.floor((decal.width ?? 6) / 1.05));
  return Array.from({ length: count }, (_, i) => rect(2.4, 0.48, (i - (count - 1) / 2) * 1.05));
}

/**
 * 点が凸四角形の内側か
 * @param pts 四角形
 * @param x X
 * @param y Y
 * @returns 内側なら true
 */
function insideQuad(pts: Array<[number, number]>, x: number, y: number): boolean {
  let sign = 0;
  for (let k = 0; k < 4; k++) {
    const [ax, ay] = pts[k];
    const [bx, by] = pts[(k + 1) % 4];
    const cr = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (Math.abs(cr) < 1e-9) continue;
    const sg = Math.sign(cr);
    if (sign === 0) sign = sg;
    else if (sg !== sign) return false;
  }
  return true;
}

export interface SlopeMeasureInput {
  /** 道路メッシュ。路面標示の描画メッシュ（layer3DecalVertices）があればデカールはそれで計測する */
  road: ProceduralRoadMeshData & { layer3DecalVertices?: Float32Array };
  terrainVertices: Float32Array;
  cells: TerrainCell[];
  chunksX: number;
  bounds: Bounds;
}

/**
 * 1 ケース分を計測する
 * @param input 道路メッシュ・地形メッシュ・地形セル・計測範囲
 * @returns 指標・マスク・断面取得用のラスタ
 */
export function measureSlopePattern(input: SlopeMeasureInput): {
  metrics: SlopePatternMetrics;
  masks: SlopePatternMasks;
  rasters: { terrain: HeightRaster; road: HeightRaster; sidewalk: HeightRaster; ideal: (x: number, y: number) => number };
} {
  const { bounds } = input;
  const terrain = new HeightRaster(bounds);
  const road = new HeightRaster(bounds);
  const sidewalk = new HeightRaster(bounds);
  terrain.addTriangles(input.terrainVertices);
  road.addTriangles(input.road.layer1RoadVertices);
  sidewalk.addTriangles(input.road.layer1SidewalkVertices);
  // 路面標示メッシュがあれば、配置情報から作る水平な箱ではなく実際の描画面の高さで埋没を判定する
  const decalMesh = input.road.layer3DecalVertices;
  const decalRaster = decalMesh && decalMesh.length > 0 ? new HeightRaster(bounds) : null;
  decalRaster?.addTriangles(decalMesh as Float32Array);
  const ideal = idealGround(input.cells, input.chunksX);
  const size = road.cols * road.rows;
  const { cols } = road;

  const terrainOverRoad = new Uint8Array(size);
  const terrainOverSidewalk = new Uint8Array(size);
  const decalBuried = new Uint8Array(size);
  const roadSeam = new Uint8Array(size);
  const roadFloat = new Uint8Array(size);
  const terrainCracks = new Uint8Array(size);
  let nPokeRoad = 0, nPokeSw = 0, nFloat = 0, nSeam = 0, nStep = 0, nRoadSpec = 0, nTerrSpec = 0, nCrack = 0;
  let maxPoke = 0, maxTerrSpec = 0;

  for (let j = 0; j < road.rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      const px = road.cx(i), py = road.cy(j);
      const g = ideal(px, py);
      const hasT = terrain.count[k] > 0;
      if (!hasT) {
        terrainCracks[k] = 1;
        nCrack++;
      } else {
        const d = Math.abs(terrain.top[k] - g);
        if (d > SPEC_TOL) nTerrSpec++;
        if (d > maxTerrSpec) maxTerrSpec = d;
      }
      if (road.count[k] > 0) {
        const rt = road.top[k];
        if (hasT) {
          const over = terrain.top[k] - rt;
          if (over > maxPoke) maxPoke = over;
          if (over >= -POKE_EPS) {
            terrainOverRoad[k] = 1;
            nPokeRoad++;
          }
          if (rt - terrain.top[k] > FLOAT_LIMIT) {
            roadFloat[k] = 1;
            nFloat++;
          }
        }
        if (road.top[k] - road.bottom[k] > SEAM_LIMIT) {
          roadSeam[k] = 1;
          nSeam++;
        }
        // 右・下の隣接セルとの段差
        for (const n of [i + 1 < cols ? k + 1 : -1, j + 1 < road.rows ? k + cols : -1]) {
          if (n >= 0 && road.count[n] > 0 && Math.abs(road.top[n] - rt) > STEP_LIMIT) {
            roadSeam[k] = 1;
            nStep++;
          }
        }
        if (Math.abs(rt - (g + ROAD_OFFSET)) > ROAD_SPEC_TOL) nRoadSpec++;
      } else if (sidewalk.count[k] > 0 && hasT && terrain.top[k] - sidewalk.top[k] >= -POKE_EPS) {
        terrainOverSidewalk[k] = 1;
        nPokeSw++;
      }
    }
  }

  // 横断歩道・停止線: 上面が路面・地形の上面より下なら埋没
  let nBuried = 0, buriedDecals = 0, decalTotal = 0;
  for (const d of input.road.layer3DecalPlacements) {
    if (d.x < bounds.x0 || d.x > bounds.x1 || d.y < bounds.y0 || d.y > bounds.y1) continue;
    const rects = decalRects(d);
    if (rects.length === 0) continue;
    decalTotal++;
    let buriedHere = 0;
    for (const r of rects) {
      const xs = r.pts.map((p) => p[0]), ys = r.pts.map((p) => p[1]);
      for (let y = Math.min(...ys); y <= Math.max(...ys); y += CELL) {
        for (let x = Math.min(...xs); x <= Math.max(...xs); x += CELL) {
          const k = road.index(x, y);
          if (k < 0) continue;
          // 描画メッシュで測るときは、ラスタと同じくセル中心で内外を判定する（縁のセルの誤検知を防ぐ）
          const qx = decalRaster ? road.cx(k % cols) : x;
          const qy = decalRaster ? road.cy(Math.floor(k / cols)) : y;
          if (!insideQuad(r.pts, qx, qy)) continue;
          const surface = Math.max(road.count[k] ? road.top[k] : -Infinity, terrain.count[k] ? terrain.top[k] : -Infinity);
          const top = decalRaster ? (decalRaster.count[k] > 0 ? decalRaster.top[k] : -Infinity) : r.top;
          if (top < surface + 0.005 && !decalBuried[k]) {
            decalBuried[k] = 1;
            nBuried++;
            buriedHere++;
          }
        }
      }
    }
    if (buriedHere > 0) buriedDecals++;
  }

  const a = CELL * CELL;
  /**
   *
   * @param n
   */
  const m2 = (n: number) => Math.round(n * a * 10) / 10;
  /**
   *
   * @param v
   */
  const r2 = (v: number) => Math.round(v * 100) / 100;
  return {
    metrics: {
      terrainOverRoadM2: m2(nPokeRoad),
      terrainOverSidewalkM2: m2(nPokeSw),
      maxTerrainOverRoadM: r2(maxPoke),
      decalBuriedM2: m2(nBuried),
      buriedDecals,
      decalTotal,
      roadFloatM2: m2(nFloat),
      roadSeamM2: m2(nSeam),
      roadStepM2: m2(nStep),
      roadOffSpecM2: m2(nRoadSpec),
      terrainOffSpecM2: m2(nTerrSpec),
      maxTerrainOffSpecM: r2(maxTerrSpec),
      terrainCracksM2: m2(nCrack),
    },
    masks: { bounds, cols, rows: road.rows, cell: CELL, terrainOverRoad, terrainOverSidewalk, decalBuried, roadSeam, roadFloat, terrainCracks },
    rasters: { terrain, road, sidewalk, ideal },
  };
}

/**
 * 折れ線に沿った断面プロファイル（0.5m 間隔）
 * @param name 表示名
 * @param pts 折れ線
 * @param r 計測ラスタ
 * @param r.terrain
 * @param r.road
 * @param r.sidewalk
 * @param r.ideal
 * @returns プロファイル
 */
export function sampleProfile(
  name: string,
  pts: Array<[number, number]>,
  r: { terrain: HeightRaster; road: HeightRaster; sidewalk: HeightRaster; ideal: (x: number, y: number) => number },
): SlopeProfile {
  const out: SlopeProfile = { name, s: [], terrain: [], ideal: [], road: [], sidewalk: [] };
  let s = 0;
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, ay] = pts[k];
    const [bx, by] = pts[k + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.ceil(len / 0.5));
    for (let q = k === 0 ? 0 : 1; q <= n; q++) {
      const x = ax + ((bx - ax) * q) / n, y = ay + ((by - ay) * q) / n;
      out.s.push(s + (len * q) / n);
      out.terrain.push(r.terrain.topAt(x, y));
      out.ideal.push(r.ideal(x, y));
      out.road.push(r.road.topAt(x, y));
      out.sidewalk.push(r.sidewalk.topAt(x, y));
    }
    s += len;
  }
  return out;
}
