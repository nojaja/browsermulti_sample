import type { ProceduralRoadMeshData } from '../../src/domain/road/roadNetwork';
import { TERRAIN_CELL_METERS, TERRAIN_CELLS_PER_CHUNK, type TerrainCell } from '../../src/domain/schema/mapSchema';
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
/** 三角形の辺の上とみなす重心座標の誤差（切り分けた頂点は float32 の丸めで 0.1mm ほどずれる） */
const EDGE_EPS = 1e-4;
/** 地形が路面と同じ高さ以上なら「地形が出ている」（Z ファイティング含む）とみなす余裕（m） */
const POKE_EPS = 0.02;
/** 路面が地形から浮いているとみなす高さ（m）。路面オフセット 0.05m + 0.5m */
const FLOAT_LIMIT = 0.55;
/** 1 セル（0.25m）での路面の段差とみなす高さ差（m）。勾配 80% 相当で、正常な坂では起きない */
const STEP_LIMIT = 0.2;
/** 同一セルに重なる路面三角形の高さの食い違い（m） */
const SEAM_LIMIT = 0.05;
/** 地形メッシュと理想地表の差・路面と理想路面の差の許容（m） */
const SPEC_TOL = 0.1;
const ROAD_SPEC_TOL = 0.2;
/** 仕様上の路面オフセット（road_geometry_and_junction_spec §3） */
const ROAD_OFFSET = 0.05;
/** 横断歩道の縞・停止線の寸法と高さ（V3SceneBuilder の描画と同じ） */
const DECAL_LIFT = 0.16;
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
  /** 路面が地形から 0.55m 以上浮いている面積 */
  roadFloatM2: number;
  /** 同じ位置に重なる車道三角形の高さが食い違う面積（継ぎ目の段差・Z ファイティング） */
  roadSeamM2: number;
  /** 隣接セル間で路面が 0.2m 以上跳ぶ面積（段差・裂け目） */
  roadStepM2: number;
  /** 車道の高さが理想路面（理想地表 + 0.05m）から 0.2m 以上ずれる面積 */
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

/** 三角形 1 枚（[x, 高さ, y] × 3） */
interface Tri3 {
  ax: number;
  az: number;
  ay: number;
  bx: number;
  bz: number;
  by: number;
  cx: number;
  cz: number;
  cy: number;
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
  /**
   * @param i 列
   * @returns セル中心の X
   */
  cx(i: number): number {
    return this.b.x0 + (i + 0.5) * CELL;
  }
  /**
   * @param j 行
   * @returns セル中心の Y
   */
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
      this.addTriangle({
        ax: verts[t],
        az: verts[t + 1],
        ay: verts[t + 2],
        bx: verts[t + 3],
        bz: verts[t + 4],
        by: verts[t + 5],
        cx: verts[t + 6],
        cz: verts[t + 7],
        cy: verts[t + 8],
      });
    }
  }
  /**
   * 三角形 1 枚を、重なるセルの中心で重心座標補間してラスタへ書き込む
   * @param t 三角形
   */
  private addTriangle(t: Tri3): void {
    const minX = Math.min(t.ax, t.bx, t.cx),
      maxX = Math.max(t.ax, t.bx, t.cx);
    const minY = Math.min(t.ay, t.by, t.cy),
      maxY = Math.max(t.ay, t.by, t.cy);
    if (maxX < this.b.x0 || minX > this.b.x1 || maxY < this.b.y0 || minY > this.b.y1) return;
    const det = (t.by - t.cy) * (t.ax - t.cx) + (t.cx - t.bx) * (t.ay - t.cy);
    if (Math.abs(det) < 1e-6) return;
    const i0 = Math.max(0, Math.floor((minX - this.b.x0) / CELL)),
      i1 = Math.min(this.cols - 1, Math.floor((maxX - this.b.x0) / CELL));
    const j0 = Math.max(0, Math.floor((minY - this.b.y0) / CELL)),
      j1 = Math.min(this.rows - 1, Math.floor((maxY - this.b.y0) / CELL));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) this.sampleCell(t, det, i, j);
    }
  }
  /**
   * セル中心が三角形の内側なら、その高さで最上面・最下面・被覆数を更新する
   * @param t 三角形
   * @param det 重心座標の行列式
   * @param i 列
   * @param j 行
   */
  private sampleCell(t: Tri3, det: number, i: number, j: number): void {
    const px = this.cx(i);
    const py = this.cy(j);
    const l1 = ((t.by - t.cy) * (px - t.cx) + (t.cx - t.bx) * (py - t.cy)) / det;
    const l2 = ((t.cy - t.ay) * (px - t.cx) + (t.ax - t.cx) * (py - t.cy)) / det;
    const l3 = 1 - l1 - l2;
    if (l1 < -EDGE_EPS || l2 < -EDGE_EPS || l3 < -EDGE_EPS) return;
    const z = l1 * t.az + l2 * t.bz + l3 * t.cz;
    const k = j * this.cols + i;
    if (z > this.top[k]) this.top[k] = z;
    if (z < this.bottom[k]) this.bottom[k] = z;
    if (this.count[k] < 255) this.count[k]++;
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
  /**
   * セルの最上面（被覆が無ければ -Infinity）
   * @param k セル番号
   * @returns 高さ
   */
  topOrNone(k: number): number {
    return this.count[k] > 0 ? this.top[k] : -Infinity;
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
   * 範囲外は端へ寄せたセル参照
   * @param rx セル列
   * @param ry セル行
   * @returns 地形セル
   */
  const at = (rx: number, ry: number) =>
    cells[Math.max(0, Math.min(rows - 1, ry)) * cols + Math.max(0, Math.min(cols - 1, rx))];
  return (x, y) => {
    const gx = Math.max(0, Math.min(cols - 1e-6, x / TERRAIN_CELL_METERS));
    const gy = Math.max(0, Math.min(rows - 1e-6, y / TERRAIN_CELL_METERS));
    const rx = Math.floor(gx),
      ry = Math.floor(gy);
    const u = gx - rx,
      v = gy - ry;
    const c = at(rx, ry);
    const ne = c.slopeEast ? at(rx + 1, ry).z : c.z;
    const sw = c.slopeSouth ? at(rx, ry + 1).z : c.z;
    const se = c.slopeEast && c.slopeSouth ? at(rx + 1, ry + 1).z : c.z;
    return (c.z * (1 - u) + ne * u) * (1 - v) + (sw * (1 - u) + se * u) * v;
  };
}

type DecalPlacement = ProceduralRoadMeshData['layer3DecalPlacements'][number];
/** 路面標示の矩形 1 枚（4 頂点と、配置情報から求めた上面高さ） */
interface DecalRect {
  pts: Array<[number, number]>;
  top: number;
}

/**
 * 配置の中心・角度に置いた矩形
 * @param decal 配置
 * @param along angle 方向の長さ
 * @param across 法線方向の幅
 * @param off 法線方向のずらし
 * @returns 矩形
 */
function placedRect(decal: DecalPlacement, along: number, across: number, off: number): DecalRect {
  const c = Math.cos(decal.angle),
    s = Math.sin(decal.angle);
  const local: Array<[number, number]> = [
    [-along / 2, off - across / 2],
    [along / 2, off - across / 2],
    [along / 2, off + across / 2],
    [-along / 2, off + across / 2],
  ];
  return {
    top: decal.z + DECAL_LIFT + DECAL_HALF_THICK,
    pts: local.map(([u, v]): [number, number] => [decal.x + u * c - v * s, decal.y + u * s + v * c]),
  };
}

/**
 * 横断歩道の縞・停止線を、描画と同じ寸法の矩形（上面高さ付き）へ展開する
 * @param decal デカール
 * @returns 矩形（4 頂点）と上面高さ
 */
function decalRects(decal: DecalPlacement): DecalRect[] {
  if (decal.kind === 'stop_line') return [placedRect(decal, 0.45, decal.width ?? 4, 0)];
  if (decal.kind !== 'crosswalk') return [];
  const count = Math.max(3, Math.floor((decal.width ?? 6) / 1.05));
  const out: DecalRect[] = [];
  for (let i = 0; i < count; i++) out.push(placedRect(decal, 2.4, 0.48, (i - (count - 1) / 2) * 1.05));
  return out;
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
  /** 描画する地形（路面より上に出る所を下げたもの。§6.5） */
  terrainVertices: Float32Array;
  /** 下げる前の地形（理想地表との比較用） */
  uncutTerrainVertices: Float32Array;
  cells: TerrainCell[];
  chunksX: number;
  bounds: Bounds;
}

/** 計測ラスタ一式 */
export interface SlopeRasters {
  terrain: HeightRaster;
  road: HeightRaster;
  sidewalk: HeightRaster;
  ideal: (x: number, y: number) => number;
}

/** 計測中のセル数・最大値 */
interface Counters {
  pokeRoad: number;
  pokeSidewalk: number;
  float: number;
  seam: number;
  step: number;
  roadSpec: number;
  terrainSpec: number;
  crack: number;
  buried: number;
  maxPoke: number;
  maxTerrainSpec: number;
}

/**
 * セル数（0.25m 四方）を面積 m²（0.1 単位）へ
 * @param n セル数
 * @returns 面積
 */
function toM2(n: number): number {
  return Math.round(n * CELL * CELL * 10) / 10;
}

/**
 * 0.01 単位へ丸める
 * @param v 値
 * @returns 丸めた値
 */
function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/** 1 ケース分の計測（ラスタとマスクを持ち、セル単位・路面標示単位で判定する） */
class SlopeMeasurement {
  readonly rasters: SlopeRasters;
  readonly masks: SlopePatternMasks;
  private readonly decalRaster: HeightRaster | null;
  private readonly uncut: HeightRaster;
  private readonly c: Counters = {
    pokeRoad: 0,
    pokeSidewalk: 0,
    float: 0,
    seam: 0,
    step: 0,
    roadSpec: 0,
    terrainSpec: 0,
    crack: 0,
    buried: 0,
    maxPoke: 0,
    maxTerrainSpec: 0,
  };
  private buriedDecals = 0;
  private decalTotal = 0;

  /**
   * @param input 道路メッシュ・地形メッシュ・地形セル・計測範囲
   */
  constructor(private readonly input: SlopeMeasureInput) {
    const { bounds } = input;
    const terrain = new HeightRaster(bounds);
    const road = new HeightRaster(bounds);
    const sidewalk = new HeightRaster(bounds);
    terrain.addTriangles(input.terrainVertices);
    this.uncut = new HeightRaster(bounds);
    this.uncut.addTriangles(input.uncutTerrainVertices);
    road.addTriangles(input.road.layer1RoadVertices);
    sidewalk.addTriangles(input.road.layer1SidewalkVertices);
    // 路面標示メッシュがあれば、配置情報から作る水平な箱ではなく実際の描画面の高さで埋没を判定する
    const decalMesh = input.road.layer3DecalVertices;
    this.decalRaster = decalMesh && decalMesh.length > 0 ? new HeightRaster(bounds) : null;
    if (decalMesh && this.decalRaster) this.decalRaster.addTriangles(decalMesh);
    this.rasters = { terrain, road, sidewalk, ideal: idealGround(input.cells, input.chunksX) };
    const size = road.cols * road.rows;
    this.masks = {
      bounds,
      cols: road.cols,
      rows: road.rows,
      cell: CELL,
      terrainOverRoad: new Uint8Array(size),
      terrainOverSidewalk: new Uint8Array(size),
      decalBuried: new Uint8Array(size),
      roadSeam: new Uint8Array(size),
      roadFloat: new Uint8Array(size),
      terrainCracks: new Uint8Array(size),
    };
  }

  /**
   * 全セルと全路面標示を計測する
   * @returns 指標
   */
  run(): SlopePatternMetrics {
    const { road } = this.rasters;
    for (let j = 0; j < road.rows; j++) {
      for (let i = 0; i < road.cols; i++) this.measureCell(i, j);
    }
    for (const d of this.input.road.layer3DecalPlacements) this.measureDecal(d);
    const c = this.c;
    return {
      terrainOverRoadM2: toM2(c.pokeRoad),
      terrainOverSidewalkM2: toM2(c.pokeSidewalk),
      maxTerrainOverRoadM: round2(c.maxPoke),
      decalBuriedM2: toM2(c.buried),
      buriedDecals: this.buriedDecals,
      decalTotal: this.decalTotal,
      roadFloatM2: toM2(c.float),
      roadSeamM2: toM2(c.seam),
      roadStepM2: toM2(c.step),
      roadOffSpecM2: toM2(c.roadSpec),
      terrainOffSpecM2: toM2(c.terrainSpec),
      maxTerrainOffSpecM: round2(c.maxTerrainSpec),
      terrainCracksM2: toM2(c.crack),
    };
  }

  /**
   * 1 セル分の地形・車道・歩道を判定する
   * @param i 列
   * @param j 行
   */
  private measureCell(i: number, j: number): void {
    const { road, sidewalk, terrain, ideal } = this.rasters;
    const k = j * road.cols + i;
    const g = ideal(road.cx(i), road.cy(j));
    this.measureTerrainCell(k, g);
    if (road.count[k] > 0) this.measureRoadCell(i, j, k, g);
    else if (sidewalk.count[k] > 0 && terrain.count[k] > 0 && terrain.top[k] - sidewalk.top[k] >= -POKE_EPS) {
      this.masks.terrainOverSidewalk[k] = 1;
      this.c.pokeSidewalk++;
    }
  }

  /**
   * 地形の裂け目と、地形メッシュと理想地表の差
   * @param k セル番号
   * @param g 理想地表の高さ
   */
  private measureTerrainCell(k: number, g: number): void {
    const { terrain } = this.rasters;
    if (terrain.count[k] === 0) {
      this.masks.terrainCracks[k] = 1;
      this.c.crack++;
      return;
    }
    const d = Math.abs(this.uncut.top[k] - g);
    if (d > SPEC_TOL) this.c.terrainSpec++;
    if (d > this.c.maxTerrainSpec) this.c.maxTerrainSpec = d;
  }

  /**
   * 車道のあるセル: 地形の突き抜け・浮き・重なりの食い違い・隣接段差・理想との差
   * @param i 列
   * @param j 行
   * @param k セル番号
   * @param g 理想地表の高さ
   */
  private measureRoadCell(i: number, j: number, k: number, g: number): void {
    const { road, terrain } = this.rasters;
    const rt = road.top[k];
    if (terrain.count[k] > 0) this.measureRoadOverTerrain(k, rt);
    if (road.top[k] - road.bottom[k] > SEAM_LIMIT) {
      this.masks.roadSeam[k] = 1;
      this.c.seam++;
    }
    // 右・下の隣接セルとの段差
    const right = i + 1 < road.cols ? k + 1 : -1;
    const below = j + 1 < road.rows ? k + road.cols : -1;
    for (const n of [right, below]) {
      if (n >= 0 && road.count[n] > 0 && Math.abs(road.top[n] - rt) > STEP_LIMIT) {
        this.masks.roadSeam[k] = 1;
        this.c.step++;
      }
    }
    if (Math.abs(rt - (g + ROAD_OFFSET)) > ROAD_SPEC_TOL) this.c.roadSpec++;
  }

  /**
   * 車道と地形の上下関係（突き抜け・浮き）
   * @param k セル番号
   * @param rt 車道の上面
   */
  private measureRoadOverTerrain(k: number, rt: number): void {
    const over = this.rasters.terrain.top[k] - rt;
    if (over > this.c.maxPoke) this.c.maxPoke = over;
    if (over >= -POKE_EPS) {
      this.masks.terrainOverRoad[k] = 1;
      this.c.pokeRoad++;
    }
    if (-over > FLOAT_LIMIT) {
      this.masks.roadFloat[k] = 1;
      this.c.float++;
    }
  }

  /**
   * 横断歩道・停止線 1 件: 上面が路面・地形の上面より下なら埋没
   * @param d 配置
   */
  private measureDecal(d: DecalPlacement): void {
    const { bounds } = this.input;
    if (d.x < bounds.x0 || d.x > bounds.x1 || d.y < bounds.y0 || d.y > bounds.y1) return;
    const rects = decalRects(d);
    if (rects.length === 0) return;
    this.decalTotal++;
    let buriedHere = 0;
    for (const r of rects) buriedHere += this.measureRect(r);
    if (buriedHere > 0) this.buriedDecals++;
  }

  /**
   * 矩形 1 枚の埋没セルを数える
   * @param r 矩形
   * @returns 新たに埋没と判定したセル数
   */
  private measureRect(r: DecalRect): number {
    const xs = r.pts.map((p) => p[0]),
      ys = r.pts.map((p) => p[1]);
    let n = 0;
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += CELL) {
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += CELL) n += this.measureRectSample(r, x, y);
    }
    return n;
  }

  /**
   * 矩形内の 1 サンプル点のセルが埋没なら記録する
   * @param r 矩形
   * @param x サンプル X
   * @param y サンプル Y
   * @returns 新たに埋没と判定したら 1
   */
  private measureRectSample(r: DecalRect, x: number, y: number): number {
    const { road, terrain } = this.rasters;
    const k = road.index(x, y);
    if (k < 0) return 0;
    // 描画メッシュで測るときは、ラスタと同じくセル中心で内外を判定する（縁のセルの誤検知を防ぐ）
    const qx = this.decalRaster ? road.cx(k % road.cols) : x;
    const qy = this.decalRaster ? road.cy(Math.floor(k / road.cols)) : y;
    if (!insideQuad(r.pts, qx, qy)) return 0;
    const surface = Math.max(road.topOrNone(k), terrain.topOrNone(k));
    const top = this.decalRaster ? this.decalRaster.topOrNone(k) : r.top;
    if (top >= surface + 0.005 || this.masks.decalBuried[k]) return 0;
    this.masks.decalBuried[k] = 1;
    this.c.buried++;
    return 1;
  }
}

/**
 * 1 ケース分を計測する
 * @param input 道路メッシュ・地形メッシュ・地形セル・計測範囲
 * @returns 指標・マスク・断面取得用のラスタ
 */
export function measureSlopePattern(input: SlopeMeasureInput): {
  metrics: SlopePatternMetrics;
  masks: SlopePatternMasks;
  rasters: SlopeRasters;
} {
  const m = new SlopeMeasurement(input);
  const metrics = m.run();
  return { metrics, masks: m.masks, rasters: m.rasters };
}

/**
 * 折れ線に沿った断面プロファイル（0.5m 間隔）
 * @param name 表示名
 * @param pts 折れ線
 * @param r 計測ラスタ
 * @param r.terrain 地形高さラスタ
 * @param r.road 車道高さラスタ
 * @param r.sidewalk 歩道高さラスタ
 * @param r.ideal 理想高さ関数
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
      const x = ax + ((bx - ax) * q) / n,
        y = ay + ((by - ay) * q) / n;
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
