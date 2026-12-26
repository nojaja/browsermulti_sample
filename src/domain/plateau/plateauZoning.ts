/**
 * PLATEAU の建物データを、街区の役割・高さ倍率・バイオームへ集計する
 */
import { type Bounds, pointsBounds, signedArea } from '../math/bounds';
import { rectPolygon } from '../math/scalar';
import { clipPolygonHalfPlane } from '../placement/structures/PolygonOps';
import {
  BORDER_CHUNKS,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  PLACEMENT_BLOCKS_PER_CHUNK,
  type Streetscape,
  TERRAIN_CELLS_PER_CHUNK,
  type ZoningArea,
} from '../schema/mapSchema';

type Point = [number, number];

/** 集計で使う建物の役割（同点のときに優先する順） */
const BUILDING_ROLES = ['commercial', 'office', 'residential', 'industrial'] as const;
export type PlateauRole = (typeof BUILDING_ROLES)[number];

/** ワールド座標へ投影済みの建物 1 棟 */
export interface PlateauBuilding {
  /** 外形（ワールド座標） */
  footprint: Point[];
  /** 計測高さ [m] */
  height?: number;
  /** 地上階数 */
  storeys?: number;
  /** 主たる用途のコード */
  usage?: string;
}

/** 集計の設定 */
export interface PlateauZoningOptions {
  /** 台地とみなす平均標高 [m]（ワールドの標高） */
  hillElevation: number;
  /** 台地のバイオーム ID */
  hillBiome: string;
  /** 低地のバイオーム ID */
  lowlandBiome: string;
  /** バイオームごとの街並み（building_variety §6） */
  streetscapes?: Readonly<Record<string, Streetscape>>;
  /** 既存の役割・バイオームも置き換えるか */
  overwrite?: boolean;
}

/** 集計の報告 */
export interface PlateauZoningReport {
  buildings: number;
  /** 高さも階数もなく、高さの集計から除いた棟数 */
  withoutHeight: number;
  /** 用途コード表にないコードと棟数 */
  unknownUsages: Record<string, number>;
  /** 高さの再現範囲から外れた区画数 */
  clampedZones: number;
}

/** 高さと、その高さの建物の面積 */
interface HeightSample {
  height: number;
  area: number;
}

/** 10m ブロック・100m 区画ごとの集計値 */
interface PlateauGrid {
  cols: number;
  rows: number;
  /** ブロックごとの建物面積 */
  area: Float64Array;
  /** 役割ごとの、ブロックの面積×高さ */
  volume: Record<PlateauRole, Float64Array>;
  /** 区画ごとの高さの標本 */
  heights: Map<number, HeightSample[]>;
}

/** 同じ属性でまとめる前の区画 */
interface ZoneCell {
  role: PlateauRole | 'plaza';
  biome: string;
  multiplier: number;
  density: number;
}

const ZONE_ID_PREFIX = 'plateau_';
const ZONE_PRIORITY = 10;
/** 区画の一辺（ブロック数）。100m */
const ZONE_BLOCKS = 10;
const STOREY_HEIGHT = 3.2;
/** 併用・共同住宅を中高層とみなす高さ [m] */
const MIDRISE_HEIGHT = 12;
/** これ未満の建ぺい率は空き地とみなす */
const MIN_COVERAGE = 0.15;
const COVERAGE_EPSILON = 1e-9;
const MULTIPLIER_STEP = 0.25;
const MIN_MULTIPLIER = 0.5;
const MAX_MULTIPLIER = 2.5;

/** 用途コードと役割（midrise は高さで分ける。null は判定に使わないコード） */
const USAGE_ROLES: Readonly<Record<string, PlateauRole | 'midrise' | null>> = {
  '401': 'office',
  '402': 'commercial',
  '403': 'commercial',
  '404': 'commercial',
  '411': 'residential',
  '412': 'midrise',
  '413': 'midrise',
  '414': 'midrise',
  '415': 'midrise',
  '421': 'office',
  '422': 'office',
  '431': 'industrial',
  '441': 'industrial',
  '451': null,
  '452': null,
  '453': null,
  '454': null,
  '461': null,
};

/** 生成される建物の平均高さの近似式（高さ = base + slope × 倍率）。正は StructureCatalog の階数計算 */
const HEIGHT_MODELS: Partial<Record<PlateauRole | 'plaza', { base: number; slope: number }>> = {
  commercial: { base: 9.7, slope: 12.9 },
  office: { base: 11.6, slope: 17.0 },
};

/**
 * 用途コードを街区の役割へ変換する
 * @param usage 用途コード
 * @param height 建物の高さ [m]
 * @returns 役割（判定に使わない用途は undefined）
 */
export function resolveUsageRole(usage: string | undefined, height: number): PlateauRole | undefined {
  const role = usage === undefined ? null : USAGE_ROLES[usage];
  if (role === 'midrise') return height >= MIDRISE_HEIGHT ? 'commercial' : 'residential';
  return role ?? undefined;
}

/**
 * 目標の高さを再現する倍率を、丸める前の値で求める
 * @param role 区画の主な役割
 * @param height 目標の高さ [m]
 * @returns 倍率（倍率が効かない役割・高さ不明は 1）
 */
function rawHeightMultiplier(role: PlateauRole | 'plaza', height: number | undefined): number {
  const model = HEIGHT_MODELS[role];
  return model && height !== undefined ? (height - model.base) / model.slope : 1;
}

/**
 * 目標の高さを再現する高さ倍率を求める
 * @param role 区画の主な役割
 * @param height 目標の高さ [m]
 * @returns 0.25 刻み・0.5〜2.5 の倍率
 */
export function solveHeightMultiplier(role: PlateauRole | 'plaza', height: number | undefined): number {
  const stepped = Math.round(rawHeightMultiplier(role, height) / MULTIPLIER_STEP) * MULTIPLIER_STEP;
  return Math.max(MIN_MULTIPLIER, Math.min(MAX_MULTIPLIER, stepped));
}

/**
 * 建物の高さを求める（計測高さがなければ階数から補う）
 * @param building 建物
 * @returns 高さ [m]（不明なら undefined）
 */
function buildingHeight(building: PlateauBuilding): number | undefined {
  if (building.height !== undefined && building.height > 0) return building.height;
  return building.storeys !== undefined && building.storeys > 0 ? building.storeys * STOREY_HEIGHT : undefined;
}

/**
 * 多角形を帯（min 以上 max 以下）で切り取る
 * @param points 多角形
 * @param nx 帯に垂直な向き X（単位ベクトル）
 * @param ny 帯に垂直な向き Y（単位ベクトル）
 * @param min 帯の下限
 * @param max 帯の上限
 * @returns 切り取った多角形
 */
function clipBand(points: readonly Point[], nx: number, ny: number, min: number, max: number): Point[] {
  return clipPolygonHalfPlane(clipPolygonHalfPlane(points, 0, 0, nx, ny, max), 0, 0, -nx, -ny, -min);
}

/**
 * 建物の外形が重なる 10m ブロックと、重なる面積を順に返す
 * @param footprint 外形
 * @param cols 横ブロック数
 * @param rows 縦ブロック数
 * @yields ブロックの列・行と重なる面積
 */
function* footprintBlocks(
  footprint: readonly Point[],
  cols: number,
  rows: number,
): Generator<[number, number, number]> {
  const box = pointsBounds(footprint);
  const size = PLACEMENT_BLOCK_METERS;
  const lastRow = Math.min(rows - 1, Math.floor(box.maxY / size));
  const lastCol = Math.min(cols - 1, Math.floor(box.maxX / size));
  for (let row = Math.max(0, Math.floor(box.minY / size)); row <= lastRow; row++) {
    const strip = clipBand(footprint, 0, 1, row * size, (row + 1) * size);
    for (let col = Math.max(0, Math.floor(box.minX / size)); col <= lastCol; col++) {
      const area = Math.abs(signedArea(clipBand(strip, 1, 0, col * size, (col + 1) * size)));
      if (area > 0) yield [col, row, area];
    }
  }
}

/**
 * 区画の番号を求める
 * @param col ブロック列
 * @param row ブロック行
 * @param cols 横ブロック数
 * @returns 区画の番号
 */
function zoneIndex(col: number, row: number, cols: number): number {
  return Math.floor(row / ZONE_BLOCKS) * (cols / ZONE_BLOCKS) + Math.floor(col / ZONE_BLOCKS);
}

/**
 * 建物 1 棟を集計値へ加える
 * @param grid 集計値
 * @param building 建物
 */
function accumulateBuilding(grid: PlateauGrid, building: PlateauBuilding): void {
  const height = buildingHeight(building);
  const role = resolveUsageRole(building.usage, height ?? 0);
  for (const [col, row, area] of footprintBlocks(building.footprint, grid.cols, grid.rows)) {
    const index = row * grid.cols + col;
    grid.area[index] += area;
    if (role) grid.volume[role][index] += area * (height ?? STOREY_HEIGHT);
    if (height === undefined) continue;
    const zone = zoneIndex(col, row, grid.cols);
    const samples = grid.heights.get(zone);
    if (samples) samples.push({ height, area });
    else grid.heights.set(zone, [{ height, area }]);
  }
}

/**
 * 入力順に結果が左右されないよう、建物を並べるための文字列を作る
 * @param building 建物
 * @returns 並べ替え用の文字列
 */
function buildingSortKey(building: PlateauBuilding): string {
  return JSON.stringify([building.footprint, building.height, building.storeys, building.usage]);
}

/**
 * 全建物をブロック・区画ごとに集計する
 * @param buildings 建物
 * @param cols 横ブロック数
 * @param rows 縦ブロック数
 * @returns 集計値
 */
function buildGrid(buildings: readonly PlateauBuilding[], cols: number, rows: number): PlateauGrid {
  const size = cols * rows;
  const grid: PlateauGrid = {
    cols,
    rows,
    area: new Float64Array(size),
    volume: {
      commercial: new Float64Array(size),
      office: new Float64Array(size),
      residential: new Float64Array(size),
      industrial: new Float64Array(size),
    },
    heights: new Map(),
  };
  const keyed = buildings.map((building) => ({ building, key: buildingSortKey(building) }));
  keyed.sort((a, b) => (a.key < b.key ? -1 : Number(a.key > b.key)));
  for (const { building } of keyed) accumulateBuilding(grid, building);
  return grid;
}

/**
 * ブロックを中心とする 3×3 ブロックの合計を求める
 * @param values ブロックごとの値
 * @param grid 集計値
 * @param col 列
 * @param row 行
 * @returns 合計
 */
function sumAround(values: Float64Array, grid: PlateauGrid, col: number, row: number): number {
  let sum = 0;
  for (let y = Math.max(0, row - 1); y <= Math.min(grid.rows - 1, row + 1); y++) {
    for (let x = Math.max(0, col - 1); x <= Math.min(grid.cols - 1, col + 1); x++) sum += values[y * grid.cols + x];
  }
  return sum;
}

/**
 * ブロックの役割を、周囲 30m 四方の建ぺい率と用途から決める
 * @param grid 集計値
 * @param col 列
 * @param row 行
 * @returns 役割
 */
function resolveBlockRole(grid: PlateauGrid, col: number, row: number): PlateauRole | 'plaza' {
  const coverage = sumAround(grid.area, grid, col, row) / (9 * PLACEMENT_BLOCK_METERS ** 2);
  if (coverage < MIN_COVERAGE - COVERAGE_EPSILON) return 'plaza';
  let best: PlateauRole = 'commercial';
  let bestVolume = 0;
  for (const role of BUILDING_ROLES) {
    const volume = sumAround(grid.volume[role], grid, col, row);
    if (volume > bestVolume + COVERAGE_EPSILON) {
      best = role;
      bestVolume = volume;
    }
  }
  return best;
}

/**
 * 値を範囲に収める
 * @param value 値
 * @param min 下限
 * @param max 上限
 * @returns 範囲内の値
 */
function clampTo(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * 境界チャンクの位置を、最も近いプレイ可能エリアの位置へ寄せる
 * @param index 列または行
 * @param count 全体の数
 * @param perChunk 1 チャンクあたりの数
 * @returns プレイ可能エリア内の列または行
 */
function clampToPlayable(index: number, count: number, perChunk: number): number {
  const margin = BORDER_CHUNKS * perChunk;
  return count > margin * 2 ? clampTo(index, margin, count - margin - 1) : index;
}

/**
 * 面積で重み付けした高さの中央値を求める
 * @param samples 高さの標本
 * @returns 中央値 [m]（標本がなければ undefined）
 */
function weightedMedianHeight(samples: readonly HeightSample[] | undefined): number | undefined {
  if (!samples?.length) return undefined;
  const sorted = [...samples].sort((a, b) => a.height - b.height || a.area - b.area);
  const half = sorted.reduce((sum, s) => sum + s.area, 0) / 2;
  let sum = 0;
  for (const s of sorted) {
    sum += s.area;
    if (sum >= half) return s.height;
  }
  return sorted[sorted.length - 1].height;
}

/**
 * 全ブロックの役割を求める（境界チャンクで建物データがない所は、最も近いプレイ可能ブロックに合わせる）
 * @param grid 集計値
 * @returns ブロックごとの役割（キーは "列,行"）
 */
function buildTileRoles(grid: PlateauGrid): Record<string, PlateauRole | 'plaza'> {
  const roles: Record<string, PlateauRole | 'plaza'> = {};
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const hasData = sumAround(grid.area, grid, col, row) > 0;
      const srcCol = hasData ? col : clampToPlayable(col, grid.cols, PLACEMENT_BLOCKS_PER_CHUNK);
      const srcRow = hasData ? row : clampToPlayable(row, grid.rows, PLACEMENT_BLOCKS_PER_CHUNK);
      roles[`${col},${row}`] = resolveBlockRole(grid, srcCol, srcRow);
    }
  }
  return roles;
}

/**
 * チャンクの平均標高を求める
 * @param project マップ
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns 平均標高 [m]（地形がなければ 0）
 */
function chunkElevation(project: MapProject, cx: number, cy: number): number {
  const n = TERRAIN_CELLS_PER_CHUNK;
  let sum = 0;
  for (let y = cy * n; y < (cy + 1) * n; y++) {
    for (let x = cx * n; x < (cx + 1) * n; x++) sum += project.terrainCells[y * project.spec.chunksX * n + x]?.z ?? 0;
  }
  return sum / (n * n);
}

/**
 * 全チャンクのバイオームを標高から決める
 * @param project マップ
 * @param options 集計の設定
 * @returns チャンクごとのバイオーム（キーは "cx,cy"）
 */
function buildChunkBiomes(project: MapProject, options: PlateauZoningOptions): Record<string, string> {
  const { chunksX, chunksY } = project.spec;
  const biomes: Record<string, string> = {};
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      const z = chunkElevation(project, clampToPlayable(cx, chunksX, 1), clampToPlayable(cy, chunksY, 1));
      biomes[`${cx},${cy}`] = z >= options.hillElevation ? options.hillBiome : options.lowlandBiome;
    }
  }
  return biomes;
}

/**
 * 区画内で最も多い建物の役割を求める
 * @param grid 集計値
 * @param zx 区画の列
 * @param zy 区画の行
 * @returns 役割（建物用地がなければ plaza）
 */
function dominantRole(grid: PlateauGrid, zx: number, zy: number): PlateauRole | 'plaza' {
  const counts: Record<PlateauRole | 'plaza', number> = {
    commercial: 0,
    office: 0,
    residential: 0,
    industrial: 0,
    plaza: 0,
  };
  for (let i = 0; i < ZONE_BLOCKS * ZONE_BLOCKS; i++) {
    counts[
      resolveBlockRole(grid, zx * ZONE_BLOCKS + (i % ZONE_BLOCKS), zy * ZONE_BLOCKS + Math.floor(i / ZONE_BLOCKS))
    ]++;
  }
  let best: PlateauRole | 'plaza' = 'plaza';
  for (const role of BUILDING_ROLES) {
    if (counts[role] > (best === 'plaza' ? 0 : counts[best])) best = role;
  }
  return best;
}

/**
 * 区画の建ぺい率を求める
 * @param grid 集計値
 * @param zx 区画の列
 * @param zy 区画の行
 * @returns 建ぺい率（0〜1）
 */
function zoneCoverage(grid: PlateauGrid, zx: number, zy: number): number {
  let sum = 0;
  for (let row = zy * ZONE_BLOCKS; row < (zy + 1) * ZONE_BLOCKS; row++) {
    const start = row * grid.cols + zx * ZONE_BLOCKS;
    for (let index = start; index < start + ZONE_BLOCKS; index++) sum += grid.area[index];
  }
  return Math.min(1, sum / (ZONE_BLOCKS * PLACEMENT_BLOCK_METERS) ** 2);
}

/**
 * 100m 区画ごとの属性を求める
 * @param grid 集計値
 * @param chunkBiomes チャンクごとのバイオーム
 * @returns 区画の属性（行優先）と、再現範囲から外れた区画数
 */
function buildZoneCells(
  grid: PlateauGrid,
  chunkBiomes: Record<string, string>,
): { cells: ZoneCell[]; clampedZones: number } {
  const zonesX = grid.cols / ZONE_BLOCKS;
  const zonesY = grid.rows / ZONE_BLOCKS;
  const perChunk = PLACEMENT_BLOCKS_PER_CHUNK / ZONE_BLOCKS;
  const clamped = new Set<number>();
  const cells = Array.from({ length: zonesX * zonesY }, (_, i): ZoneCell => {
    const hasData = grid.heights.has(i);
    const zx = hasData ? i % zonesX : clampToPlayable(i % zonesX, zonesX, perChunk);
    const zy = hasData ? Math.floor(i / zonesX) : clampToPlayable(Math.floor(i / zonesX), zonesY, perChunk);
    const role = dominantRole(grid, zx, zy);
    const height = weightedMedianHeight(grid.heights.get(zy * zonesX + zx));
    const raw = rawHeightMultiplier(role, height);
    if (raw < MIN_MULTIPLIER || raw > MAX_MULTIPLIER) clamped.add(zy * zonesX + zx);
    return {
      role,
      biome: chunkBiomes[`${Math.floor((i % zonesX) / perChunk)},${Math.floor(i / zonesX / perChunk)}`],
      multiplier: solveHeightMultiplier(role, height),
      density: zoneCoverage(grid, zx, zy),
    };
  });
  return { cells, clampedZones: clamped.size };
}

/**
 * 横に並ぶ区画がすべて同じ属性か
 * @param keys 区画ごとの属性（使用済みは空文字）
 * @param from 左端の区画番号
 * @param width 横の区画数
 * @param key 属性
 * @returns すべて同じ属性なら true
 */
function isUniformRun(keys: readonly string[], from: number, width: number, key: string): boolean {
  for (let i = 0; i < width; i++) {
    if (keys[from + i] !== key) return false;
  }
  return true;
}

/**
 * 左上の区画から、同じ属性の区画だけで作れる矩形の大きさを求める
 * @param keys 区画ごとの属性（使用済みは空文字）
 * @param zonesX 横の区画数
 * @param start 左上の区画番号
 * @returns 横・縦の区画数
 */
function growZoneRect(keys: readonly string[], zonesX: number, start: number): [number, number] {
  const key = keys[start];
  const maxWidth = zonesX - (start % zonesX);
  let width = 1;
  while (width < maxWidth && keys[start + width] === key) width++;
  const maxHeight = keys.length / zonesX - Math.floor(start / zonesX);
  let height = 1;
  while (height < maxHeight && isUniformRun(keys, start + height * zonesX, width, key)) height++;
  return [width, height];
}

/**
 * 同じ属性の隣り合う区画を矩形にまとめ、ゾーンを作る
 * @param cells 区画の属性（行優先）
 * @param zonesX 横の区画数
 * @param seed 乱数シード
 * @param streetscapes バイオームごとの街並み
 * @returns ゾーン
 */
function mergeZones(
  cells: readonly ZoneCell[],
  zonesX: number,
  seed: number,
  streetscapes: PlateauZoningOptions['streetscapes'] = {},
): ZoningArea[] {
  const keys = cells.map((c) => `${c.role}|${c.biome}|${c.multiplier}`);
  const areas: ZoningArea[] = [];
  const size = ZONE_BLOCKS * PLACEMENT_BLOCK_METERS;
  for (let start = 0; start < cells.length; start++) {
    if (keys[start] === '') continue;
    const [width, height] = growZoneRect(keys, zonesX, start);
    const zx = start % zonesX;
    const zy = Math.floor(start / zonesX);
    let density = 0;
    for (let i = 0; i < width * height; i++) {
      const index = start + Math.floor(i / width) * zonesX + (i % width);
      density += cells[index].density;
      keys[index] = '';
    }
    const streetscape = streetscapes[cells[start].biome];
    areas.push({
      id: `${ZONE_ID_PREFIX}${zx}_${zy}`,
      priority: ZONE_PRIORITY,
      biome: cells[start].biome,
      archetype: cells[start].role,
      heightMultiplier: cells[start].multiplier,
      density: Math.round((density / (width * height)) * 100) / 100,
      seed,
      polygon: rectPolygon(zx * size, zy * size, (zx + width) * size, (zy + height) * size),
      ...(streetscape ? { streetscape } : {}),
    });
  }
  return areas;
}

/**
 * 建物の範囲がマップに重なるか
 * @param box 建物の外接矩形
 * @param cols 横ブロック数
 * @param rows 縦ブロック数
 * @returns 重なるなら true
 */
function overlapsMap(box: Bounds, cols: number, rows: number): boolean {
  const size = PLACEMENT_BLOCK_METERS;
  return box.maxX > 0 && box.maxY > 0 && box.minX < cols * size && box.minY < rows * size;
}

/**
 * 集計した建物の内訳を報告にまとめる
 * @param buildings 建物
 * @param clampedZones 再現範囲から外れた区画数
 * @returns 報告
 */
function buildReport(buildings: readonly PlateauBuilding[], clampedZones: number): PlateauZoningReport {
  const unknownUsages: Record<string, number> = {};
  for (const { usage } of buildings) {
    if (usage !== undefined && USAGE_ROLES[usage] === undefined) unknownUsages[usage] = (unknownUsages[usage] ?? 0) + 1;
  }
  return {
    buildings: buildings.length,
    withoutHeight: buildings.filter((b) => buildingHeight(b) === undefined).length,
    unknownUsages,
    clampedZones,
  };
}

/**
 * PLATEAU の建物を集計し、役割・ゾーン・バイオームをマップへ反映する
 *
 * 道路・地形・配置物は変えない。手作業のゾーンは残し、`plateau_` で始まるゾーンだけを作り直す。
 * @param project 対象マップ
 * @param buildings ワールド座標へ投影済みの建物
 * @param options 集計の設定
 * @returns 反映後のマップと報告
 */
export function applyPlateauZoning(
  project: MapProject,
  buildings: readonly PlateauBuilding[],
  options: PlateauZoningOptions,
): { project: MapProject; report: PlateauZoningReport } {
  const cols = project.spec.chunksX * PLACEMENT_BLOCKS_PER_CHUNK;
  const rows = project.spec.chunksY * PLACEMENT_BLOCKS_PER_CHUNK;
  const inMap = buildings.filter((b) => overlapsMap(pointsBounds(b.footprint), cols, rows));
  const grid = buildGrid(inMap, cols, rows);
  const generatedRoles = buildTileRoles(grid);
  const generatedBiomes = buildChunkBiomes(project, options);
  const chunkBiomes = options.overwrite ? generatedBiomes : { ...generatedBiomes, ...project.chunkBiomes };
  const { cells, clampedZones } = buildZoneCells(grid, chunkBiomes);
  const manualZones = project.zoningAreas.filter((z) => !z.id.startsWith(ZONE_ID_PREFIX));
  return {
    project: {
      ...project,
      tileRoles: options.overwrite ? generatedRoles : { ...generatedRoles, ...project.tileRoles },
      chunkBiomes,
      zoningAreas: [...manualZones, ...mergeZones(cells, cols / ZONE_BLOCKS, project.spec.seed, options.streetscapes)],
    },
    report: buildReport(inMap, clampedZones),
  };
}
