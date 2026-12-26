/**
 * 区画（zoningAreas）の選択・配置・移動・大きさの変更（roppongi_plateau_map §7）
 */
import { pointsBounds } from '../../domain/math/bounds';
import type { GridCell } from '../../domain/math/gridClusters';
import { findTopPriorityArea } from '../../domain/placement/placement';
import { isLandmarkArea, planLandmarks } from '../../domain/placement/structures/LandmarkSites';
import { cellsPolygon, polygonCells } from '../../domain/placement/zoneTiles';
import { uniqueId } from '../../domain/road/graphNormalize';
import {
  CHUNK_METERS,
  PLACEMENT_BLOCK_METERS,
  PLACEMENT_BLOCKS_PER_CHUNK,
  type ZoningArea,
} from '../../domain/schema/mapSchema';
import type { MapEditorStore } from '../MapEditorStore';
import { replaceFieldsCommand } from './EditCommands';

/** 区画を描く道具（新しい区画・目印の建物・タイルの追加・タイルの削除） */
export type ZoneTool = 'area' | 'landmark' | 'add' | 'remove';

/** タイルの矩形（両端を含む） */
export interface TileRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** できあがる目印の建物（`outline` が無ければ、敷地が狭くて建たない） */
export interface LandmarkOutline {
  id: string;
  outline?: Array<[number, number]>;
}

/** 選択中の区画の内容 */
export interface ZoneDetail {
  kind: 'zone';
  id: string;
  area: ZoningArea;
  tiles: number;
  /** 目印の建物の敷地か（結合の密度が 1） */
  isLandmark: boolean;
  /** 建つ範囲の面積 [m²]（目印の建物だけ。建たないなら 0、移動中は無し） */
  footprint?: number;
}

/** 区画の設定のうち、詳細パネルで変えられるもの（省略可の項目は undefined で消す） */
export type ZonePatch = Partial<Omit<ZoningArea, 'id' | 'polygon' | 'density' | 'seed'>>;

type ZoneDrag =
  | { type: 'move'; startX: number; startY: number; origin: ZoningArea }
  | { type: 'resize'; anchor: readonly [number, number]; origin: ZoningArea };

const B = PLACEMENT_BLOCK_METERS;
/** 重なる区画が無いときの優先度と建ぺい率 */
const BASE_PRIORITY = 10;
const DEFAULT_DENSITY = 0.6;

/** 描けなかった理由 */
const NOTICES = {
  unselected: '先に「選択・移動」で区画を選んでください',
  broken: '離れた形や穴のある形にはできません',
  empty: '区画のタイルをすべて消すことはできません（削除は Delete キー）',
} as const;

/**
 * 長方形の区画の四隅
 * @param area 区画
 * @returns 四隅（長方形でなければ空）
 */
export function zoneCorners(area: ZoningArea): Array<[number, number]> {
  const { minX, minY, maxX, maxY } = pointsBounds(area.polygon);
  const isCorner = area.polygon.every(([x, y]) => (x === minX || x === maxX) && (y === minY || y === maxY));
  if (area.polygon.length !== 4 || !isCorner) return [];
  return [
    [minX, minY],
    [maxX, minY],
    [maxX, maxY],
    [minX, maxY],
  ];
}

/**
 * 値の無い項目を取り除く（省略時の動作に戻し、保存する JSON にも残さない）
 * @param area 区画
 * @returns 取り除いた区画
 */
function withoutBlanks(area: ZoningArea): ZoningArea {
  return Object.fromEntries(Object.entries(area).filter(([, value]) => value !== undefined)) as unknown as ZoningArea;
}

/**
 * 値を範囲に収める
 * @param value 値
 * @param min 下限
 * @param max 上限
 * @returns 収めた値
 */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** 区画レイヤーの編集。変更はすべて元に戻せる */
export class ZoneEditor {
  private selectedId: string | null = null;
  private tool: ZoneTool = 'area';
  private drag: ZoneDrag | null = null;

  /**
   * @param store 編集対象ストア
   */
  constructor(private readonly store: MapEditorStore) {}

  /**
   * 描く道具
   * @returns 道具
   */
  getTool(): ZoneTool {
    return this.tool;
  }

  /**
   * 描く道具を切り替える
   * @param tool 道具
   */
  setTool(tool: ZoneTool): void {
    this.tool = tool;
  }

  /**
   * 選択中の区画（取り消しなどで無くなっていれば null）
   * @returns 内容
   */
  getDetail(): ZoneDetail | null {
    const area = this.selectedArea();
    if (!area) return null;
    const isLandmark = isLandmarkArea(area);
    const detail: ZoneDetail = {
      kind: 'zone',
      id: area.id,
      area,
      tiles: polygonCells(area.polygon).length,
      isLandmark,
    };
    if (!isLandmark || this.store.isInDragTransaction()) return detail;
    const built = this.plan()?.built.filter((b) => b.id === area.id) ?? [];
    return { ...detail, footprint: built.reduce((sum, b) => sum + b.footprint, 0) };
  }

  /**
   * 目印の建物の、できあがる外形
   * @returns 外形と、建たない区画（移動・大きさの変更の途中は、計算が重いので空）
   */
  landmarkOutlines(): LandmarkOutline[] {
    if (this.store.isInDragTransaction()) return [];
    const plan = this.plan();
    return plan ? [...plan.built, ...plan.unbuilt.map((id) => ({ id }))] : [];
  }

  /**
   * 指定した位置の区画を選ぶ（重なっていれば、生成に使われる優先度の高いもの）
   * @param wx ワールド X
   * @param wy ワールド Y
   * @returns 選べたか
   */
  selectAt(wx: number, wy: number): boolean {
    this.selectedId = findTopPriorityArea(this.store.getProject().zoningAreas, wx, wy)?.id ?? null;
    return this.selectedId !== null;
  }

  /**
   * 選択中の区画の四隅か、押した位置の区画をつかむ
   * @param wx ワールド X
   * @param wy ワールド Y
   * @param hitRadius 四隅をつかめる距離 [m]
   * @returns つかめたか
   */
  beginDrag(wx: number, wy: number, hitRadius: number): boolean {
    const selected = this.selectedArea();
    const corners = selected ? zoneCorners(selected) : [];
    const grabbed = corners.findIndex(([x, y]) => Math.hypot(x - wx, y - wy) <= hitRadius);
    if (selected && grabbed >= 0) {
      this.drag = { type: 'resize', anchor: corners[(grabbed + 2) % 4], origin: selected };
      return true;
    }
    if (!this.selectAt(wx, wy)) return false;
    const origin = this.selectedArea();
    this.drag = origin ? { type: 'move', startX: wx, startY: wy, origin } : null;
    return this.drag !== null;
  }

  /**
   * つかんだ区画を、タイル単位で動かすか大きさを変える
   * @param wx カーソル X
   * @param wy カーソル Y
   * @returns つかんでいるか
   */
  updateDrag(wx: number, wy: number): boolean {
    const { drag } = this;
    if (!drag) return false;
    const polygon = drag.type === 'move' ? this.movedPolygon(drag, wx, wy) : this.resizedPolygon(drag.anchor, wx, wy);
    this.replaceArea({ ...drag.origin, polygon });
    return true;
  }

  /** つかんだ区画を離す */
  endDrag(): void {
    this.drag = null;
  }

  /**
   * 描いた矩形を、選んでいる道具で反映する
   * @param ax 始点 X
   * @param ay 始点 Y
   * @param bx 終点 X
   * @param by 終点 Y
   * @returns 反映できなかった理由（できたら null）
   */
  applyRect(ax: number, ay: number, bx: number, by: number): string | null {
    const rect = this.tileRect(ax, ay, bx, by);
    if (this.tool === 'area' || this.tool === 'landmark') {
      this.create(rect, this.tool === 'landmark');
      return null;
    }
    return this.reshape(rect, this.tool === 'add');
  }

  /**
   * 2 点を角とするタイルの矩形（マップの外は含めない）
   * @param ax 始点 X
   * @param ay 始点 Y
   * @param bx 終点 X
   * @param by 終点 Y
   * @returns 矩形
   */
  tileRect(ax: number, ay: number, bx: number, by: number): TileRect {
    const [cols, rows] = this.mapTiles();
    const [xs, ys] = [
      [ax, bx].map((x) => clamp(Math.floor(x / B), 0, cols - 1)),
      [ay, by].map((y) => clamp(Math.floor(y / B), 0, rows - 1)),
    ];
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  }

  /**
   * 選択中の区画の設定を変える
   * @param patch 変える項目
   * @returns 変えたか
   */
  update(patch: ZonePatch): boolean {
    const area = this.selectedArea();
    if (!area) return false;
    this.replaceArea(withoutBlanks({ ...area, ...patch }));
    return true;
  }

  /**
   * 選択中の区画を削除する
   * @returns 削除したか
   */
  remove(): boolean {
    const area = this.selectedArea();
    if (!area) return false;
    // 選択は残し、削除を取り消したらそのまま編集を続けられるようにする
    this.replaceAll(this.store.getProject().zoningAreas.filter((z) => z.id !== area.id));
    return true;
  }

  /**
   * 選択中の区画
   * @returns 区画
   */
  private selectedArea(): ZoningArea | undefined {
    return this.store.getProject().zoningAreas.find((z) => z.id === this.selectedId);
  }

  /**
   * マップ全体の目印の建物
   * @returns 計画（2D 表示に地面の高さは要らない）
   */
  private plan(): ReturnType<typeof planLandmarks> {
    return planLandmarks(this.store.getProject(), undefined);
  }

  /**
   * マップの大きさ
   * @returns タイルの列数と行数
   */
  private mapTiles(): [number, number] {
    const { chunksX, chunksY } = this.store.getProject().spec;
    return [chunksX * PLACEMENT_BLOCKS_PER_CHUNK, chunksY * PLACEMENT_BLOCKS_PER_CHUNK];
  }

  /**
   * 区画の一覧を差し替える
   * @param next 新しい一覧
   */
  private replaceAll(next: ZoningArea[]): void {
    const { zoningAreas } = this.store.getProject();
    this.store.applyOrTransient(replaceFieldsCommand({ zoningAreas }, { zoningAreas: next }));
  }

  /**
   * ID が同じ区画を差し替える
   * @param next 新しい区画
   */
  private replaceArea(next: ZoningArea): void {
    this.replaceAll(this.store.getProject().zoningAreas.map((z) => (z.id === next.id ? next : z)));
  }

  /**
   * 新しい区画を作って選ぶ。設定は下にある区画から引き継ぐ
   * @param rect タイルの矩形
   * @param isLandmark 目印の建物の敷地にするか
   */
  private create(rect: TileRect, isLandmark: boolean): void {
    const { zoningAreas, spec, chunkBiomes } = this.store.getProject();
    const [x0, y0, x1, y1] = [rect.x0 * B, rect.y0 * B, (rect.x1 + 1) * B, (rect.y1 + 1) * B];
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const under = findTopPriorityArea(zoningAreas, cx, cy);
    const biome = chunkBiomes?.[`${Math.floor(cx / CHUNK_METERS)},${Math.floor(cy / CHUNK_METERS)}`];
    const area: ZoningArea = {
      id: uniqueId('zone_', new Set(zoningAreas.map((z) => z.id)), false),
      priority: Math.max(BASE_PRIORITY, ...zoningAreas.map((z) => z.priority + 1)),
      biome: under?.biome ?? biome ?? spec.biomes[0]?.id ?? '',
      archetype: isLandmark ? 'office' : (under?.archetype ?? 'commercial'),
      heightMultiplier: under?.heightMultiplier ?? 1,
      density: under?.density ?? DEFAULT_DENSITY,
      seed: under?.seed ?? spec.seed,
      polygon: [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      streetscape: under?.streetscape,
      ...(isLandmark && { mergeDensity: 1, buildingDesign: 'mega_tower' as const }),
    };
    this.replaceAll([...zoningAreas, withoutBlanks(area)]);
    this.selectedId = area.id;
  }

  /**
   * 選択中の区画に、矩形のタイルを加えるか取り除く
   * @param rect タイルの矩形
   * @param isAdding 加えるか
   * @returns できなかった理由（できたら null）
   */
  private reshape(rect: TileRect, isAdding: boolean): string | null {
    const area = this.selectedArea();
    if (!area) return NOTICES.unselected;
    const kept = polygonCells(area.polygon).filter(
      ([x, y]) => x < rect.x0 || x > rect.x1 || y < rect.y0 || y > rect.y1,
    );
    const added: GridCell[] = [];
    if (isAdding) {
      for (let y = rect.y0; y <= rect.y1; y++) for (let x = rect.x0; x <= rect.x1; x++) added.push([x, y]);
    }
    const cells = [...kept, ...added];
    if (cells.length === 0) return NOTICES.empty;
    const polygon = cellsPolygon(cells);
    if (!polygon) return NOTICES.broken;
    this.replaceArea({ ...area, polygon });
    return null;
  }

  /**
   * 動かした後の外形（マップからはみ出さない）
   * @param drag つかんだときの状態
   * @param wx カーソル X
   * @param wy カーソル Y
   * @returns 外形
   */
  private movedPolygon(drag: Extract<ZoneDrag, { type: 'move' }>, wx: number, wy: number): Array<[number, number]> {
    const { minX, minY, maxX, maxY } = pointsBounds(drag.origin.polygon);
    const [cols, rows] = this.mapTiles();
    const dx = clamp(Math.round((wx - drag.startX) / B) * B, Math.min(0, -minX), Math.max(0, cols * B - maxX));
    const dy = clamp(Math.round((wy - drag.startY) / B) * B, Math.min(0, -minY), Math.max(0, rows * B - maxY));
    return drag.origin.polygon.map(([x, y]) => [x + dx, y + dy]);
  }

  /**
   * 大きさを変えた後の外形（1 タイルより小さくならない）
   * @param anchor 動かさない角
   * @param wx カーソル X
   * @param wy カーソル Y
   * @returns 外形
   */
  private resizedPolygon(anchor: readonly [number, number], wx: number, wy: number): Array<[number, number]> {
    const [ax, ay] = anchor;
    const [cols, rows] = this.mapTiles();
    const [x, y] = [clamp(Math.round(wx / B), 0, cols) * B, clamp(Math.round(wy / B), 0, rows) * B];
    const far = [x === ax ? ax + (ax < cols * B ? B : -B) : x, y === ay ? ay + (ay < rows * B ? B : -B) : y];
    const [x0, x1] = [Math.min(ax, far[0]), Math.max(ax, far[0])];
    const [y0, y1] = [Math.min(ay, far[1]), Math.max(ay, far[1])];
    return [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
  }
}
