import { resolveWorldObjects, splitEdgesAtCrossings } from '../domain/index';
import {
  type AssetManifestItem,
  type EdgeElevationMode,
  type MapEdge,
  type MapObjectKind,
  type MapObjectPlacement,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  PLACEMENT_BLOCKS_PER_CHUNK,
  type RoadProfileId,
  type SidewalkPatternId,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../domain/schema/mapSchema';
import type { MapEditorStore } from './MapEditorStore';

export type EditorLayer = 'graph' | 'tile' | 'elevation' | 'object';
export type EdgeKind = 'road' | 'sidewalk' | 'railway' | 'river';
export type TileRole = 'residential' | 'commercial' | 'office' | 'park' | 'water' | 'industrial';
export type TileBrushMode = 'pen' | 'rect' | 'fill';
export type ElevationBrushShape = 'ellipse' | 'rect';
export type ElevationBrushFillMode = 'gradient' | 'flat';
export const MAX_ELEVATION_METERS = 64;

export const EDGE_KIND_COLORS: Record<EdgeKind, string> = {
  road: '#06b6d4',
  sidewalk: '#10b981',
  railway: '#f59e0b',
  river: '#3b82f6',
};

export const TILE_ROLE_COLORS: Record<TileRole, string> = {
  residential: '#64748b',
  commercial: '#ec4899',
  office: '#38bdf8',
  park: '#22c55e',
  water: '#2563eb',
  industrial: '#a855f7',
};

/**
 * 標高値を絶対値ベースのグレースケール CSS (0m=黒, 256m=白) へ変換する
 */
export function elevationToGrayscaleCss(z: number, _minZ = 0, _maxZ = MAX_ELEVATION_METERS): string {
  const t = Math.max(0, Math.min(1, z / MAX_ELEVATION_METERS));
  const v = Math.round(t * 255);
  return `rgb(${v}, ${v}, ${v})`;
}

function toSchemaEdgeKind(kind: EdgeKind): MapEdge['kind'] {
  return kind === 'railway' ? 'rail' : kind;
}

export function fromSchemaEdgeKind(kind: MapEdge['kind']): EdgeKind {
  return kind === 'rail' ? 'railway' : kind;
}

export type SelectedItemDetail =
  | { kind: 'node'; id: string; x: number; y: number; z: number }
  | { kind: 'stamp'; id: string; assetId: string; x: number; y: number; z: number }
  | { kind: 'object'; id: string; objectKind: MapObjectKind; x: number; y: number; z: number }
  | { kind: 'tile_cell'; bx: number; by: number; role: TileRole }
  | { kind: 'tile_range'; minBx: number; maxBx: number; minBy: number; maxBy: number; commonRole: TileRole | null }
  | { kind: 'elevation_cell'; rx: number; ry: number; z: number; slopeEast: boolean; slopeSouth: boolean }
  | {
      kind: 'elevation_range';
      minRx: number;
      maxRx: number;
      minRy: number;
      maxRy: number;
      commonZ: number | null;
      commonSlopeEast: boolean | null;
      commonSlopeSouth: boolean | null;
    }
  | {
      kind: 'edge';
      id: string;
      edgeKind: EdgeKind;
      roadProfile: RoadProfileId;
      from: string;
      to: string;
      elevationMode: EdgeElevationMode;
      customHeightMeters?: number;
      sidewalkLeft: SidewalkPatternId;
      sidewalkRight: SidewalkPatternId;
    };

export const OBJECT_KIND_META: Record<MapObjectKind, { label: string; color: string }> = {
  pickup_weapon: { label: '武器アイテム', color: '#ef4444' },
  pickup_health: { label: '回復アイテム', color: '#22c55e' },
  pickup_armor: { label: 'アーマー', color: '#38bdf8' },
  pickup_powerup: { label: '特殊パワーアップ', color: '#a855f7' },
  lamp: { label: '街灯', color: '#facc15' },
  vending: { label: '自販機', color: '#0ea5e9' },
  traffic_light: { label: '信号機', color: '#f97316' },
  paint_shop: { label: '塗装修理ショップ', color: '#eab308' },
  crusher: { label: 'カークラッシャー', color: '#dc2626' },
};

export interface AssetDescription {
  category: string;
  description: string;
  label: string;
}

/**
 * 論理アセット ID から日本語カテゴリ・用途・表示ラベルを生成する
 */
export function describeAssetItem(item: AssetManifestItem): AssetDescription {
  const id = item.assetId;
  let category = 'その他プロップ';
  let description = '都市配置用 3D プロップ';

  if (id === 'vending_machine') {
    category = '自販機';
    description = '歩道沿いに配置する自動販売機';
  } else if (id === 'traffic_light_standard') {
    category = '信号機';
    description = '交差点用の交通信号機';
  } else if (id === 'paint_shop_gate') {
    category = '塗装修理施設';
    description = '手配度解除・車両修理ドライブスルー';
  } else if (id === 'car_crusher_unit') {
    category = 'クラッシャー';
    description = '車両破砕ボーナス施設';
  } else if (id.includes('skyscraper')) {
    category = '高層ビル';
    description = '都心・オフィス街向けの高層建築';
  } else if (id.startsWith('building') || id.startsWith('low-detail-building')) {
    category = '商業ビル';
    description = '市街地・商業区画向けの中低層建築';
  } else if (id.startsWith('light-')) {
    category = '街灯';
    description = '道路・歩道沿いの照明街灯';
  } else if (id.startsWith('bridge-pillar')) {
    category = '高架橋脚';
    description = '高架道路・高架鉄道を支える橋脚';
  } else if (id.startsWith('construction-')) {
    category = '工事プロップ';
    description = 'バリケード・コーン等の路上障害物';
  } else if (id.startsWith('sign-')) {
    category = '道路標識';
    description = '交通規制・案内標識';
  } else if (id.startsWith('detail-')) {
    category = '建物装飾';
    description = '日よけ・看板等のディテールパーツ';
  }

  const sizeText = `${item.boundsMeters[0]}x${item.boundsMeters[1]}x${item.boundsMeters[2]}m`;
  return {
    category,
    description,
    label: `[${category}] ${id} (${sizeText})`,
  };
}

function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq)) : 0;
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

/**
 * 2D 編集モードの 3 レイヤー分離 (graph / tile / elevation) と各種ブラシ・選択移動操作を制御する
 */
export class EditorLayerController {
  private activeLayer: EditorLayer = 'graph';
  private graphEdgeKind: EdgeKind = 'road';
  private graphRoadProfile: RoadProfileId = 'R2_4L';
  private graphElevationMode: EdgeElevationMode = 'ground';
  private graphCustomHeightMeters = 0;
  private tileBrushRadius = 1;
  private tileBrushMode: TileBrushMode = 'pen';
  private tileRole: TileRole = 'park';
  private elevationBrushShape: ElevationBrushShape = 'ellipse';
  private elevationBrushFillMode: ElevationBrushFillMode = 'gradient';
  private elevationBrushRadiusMeters = 50;
  private elevationBrushGridCells = 2;
  private elevationPeakDelta = 6;
  private activeObjectKind: MapObjectKind = 'pickup_weapon';
  private selectedItem: SelectedItemDetail | null = null;

  constructor(private readonly store: MapEditorStore) {
    const p = store.getProject();
    if (!p.tileRoles) {
      this.store.applyTransient((proj) => ({ ...proj, tileRoles: {} }));
    }
  }

  beginDrag(): void {
    this.store.beginDragTransaction();
  }

  commitDrag(): boolean {
    return this.store.commitDragTransaction();
  }

  private applyOrTransient(cmd: {
    execute(p: MapProject): MapProject;
    undo(p: MapProject): MapProject;
  }): void {
    if (this.store.isInDragTransaction()) {
      this.store.applyTransient(cmd.execute);
    } else {
      this.store.applyCommand(cmd);
    }
  }

  getActiveLayer(): EditorLayer {
    return this.activeLayer;
  }

  setActiveLayer(layer: EditorLayer): void {
    this.activeLayer = layer;
  }

  getGraphEdgeKind(): EdgeKind {
    return this.graphEdgeKind;
  }

  setGraphEdgeKind(kind: EdgeKind): void {
    this.graphEdgeKind = kind;
  }

  getGraphRoadProfile(): RoadProfileId {
    return this.graphRoadProfile;
  }

  setGraphRoadProfile(profile: RoadProfileId): void {
    this.graphRoadProfile = profile;
  }

  getGraphElevationMode(): EdgeElevationMode {
    return this.graphElevationMode;
  }

  setGraphElevationMode(mode: EdgeElevationMode): void {
    this.graphElevationMode = mode;
  }

  getGraphCustomHeightMeters(): number {
    return this.graphCustomHeightMeters;
  }

  setGraphCustomHeightMeters(heightMeters: number): void {
    this.graphCustomHeightMeters = Math.max(-64, Math.min(MAX_ELEVATION_METERS, heightMeters));
  }

  updateSelectedEdge(patch: {
    roadProfile?: RoadProfileId;
    elevationMode?: EdgeElevationMode;
    customHeightMeters?: number;
  }): boolean {
    if (this.activeLayer !== 'graph' || this.selectedItem?.kind !== 'edge') return false;
    const edgeId = this.selectedItem.id;
    const prevEdge = this.store.getProject().edges.find((e) => e.id === edgeId);
    if (!prevEdge) return false;
    const snapshot = structuredClone(prevEdge);
    const nextEdge: MapEdge = {
      ...prevEdge,
      roadProfile: patch.roadProfile ?? prevEdge.roadProfile,
      elevationMode: patch.elevationMode ?? prevEdge.elevationMode,
      customHeightMeters: patch.customHeightMeters ?? prevEdge.customHeightMeters,
    };

    this.store.applyCommand({
      execute: (p) => ({
        ...p,
        edges: p.edges.map((e) => (e.id === edgeId ? nextEdge : e)),
      }),
      undo: (p) => ({
        ...p,
        edges: p.edges.map((e) => (e.id === edgeId ? snapshot : e)),
      }),
    });

    this.selectedItem = {
      ...this.selectedItem,
      roadProfile: nextEdge.roadProfile,
      elevationMode: nextEdge.elevationMode,
      customHeightMeters: nextEdge.customHeightMeters,
    };
    return true;
  }

  /**
   * グラフ層: 始点から終点へ線をドラッグして既存ノードスナップまたは新規ノード生成＋エッジ接続を行う
   */
  dragCreateEdge(startX: number, startY: number, endX: number, endY: number): MapEdge | null {
    if (this.activeLayer !== 'graph') return null;

    const snapRadius = 16;
    const proj = this.store.getProject();
    const findSnapNode = (x: number, y: number) => {
      let bestId: string | null = null;
      let bestDist = snapRadius;
      for (const n of proj.nodes) {
        const d = Math.hypot(n.x - x, n.y - y);
        if (d <= bestDist) {
          bestDist = d;
          bestId = n.id;
        }
      }
      return bestId;
    };

    const existingFrom = findSnapNode(startX, startY);
    const existingTo = findSnapNode(endX, endY);
    const createdNodes: MapProject['nodes'] = [];

    const fromId = existingFrom ?? `n_${Date.now().toString(36)}_a`;
    if (!existingFrom) {
      createdNodes.push({ id: fromId, x: Math.round(startX), y: Math.round(startY), z: 0 });
    }

    const toId = existingTo ?? `n_${Date.now().toString(36)}_b`;
    if (!existingTo) {
      createdNodes.push({ id: toId, x: Math.round(endX), y: Math.round(endY), z: 0 });
    }

    if (fromId === toId) return null;

    const newEdge: MapEdge = {
      id: `e_${Date.now().toString(36)}`,
      kind: toSchemaEdgeKind(this.graphEdgeKind),
      from: fromId,
      to: toId,
      geometryType: 'line',
      controlPoints: [],
      elevationMode: this.graphElevationMode,
      customHeightMeters: this.graphElevationMode === 'custom' ? this.graphCustomHeightMeters : undefined,
      roadProfile: this.graphRoadProfile,
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
    };

    // 既存エッジとノード無しで同一平面交差する箇所には交点ノードを挿入して分割する
    // (road_geometry_and_junction_spec §7)。Undo では追加前のノード・エッジへ完全に戻す
    let previous: Pick<MapProject, 'nodes' | 'edges'> | null = null;
    this.store.applyCommand({
      execute(p) {
        previous = { nodes: p.nodes, edges: p.edges };
        const normalized = splitEdgesAtCrossings(
          { nodes: [...p.nodes, ...createdNodes], edges: [...p.edges, newEdge] },
          { edgeIds: [newEdge.id] },
        );
        return { ...p, nodes: normalized.nodes, edges: normalized.edges };
      },
      undo(p) {
        return previous ? { ...p, nodes: previous.nodes, edges: previous.edges } : p;
      },
    });

    // テストや呼び出し側が期待する EdgeKind 表記で返却しつつスキーマにも保存
    return { ...newEdge, kind: this.graphEdgeKind as MapEdge['kind'] };
  }

  /**
   * グラフ層: エッジの制御点ハンドルをドラッグして spline へ変換・曲率編集する
   */
  dragSplineControlPoint(edgeId: string, ctrlX: number, ctrlY: number): boolean {
    if (this.activeLayer !== 'graph') return false;
    const prevEdge = this.store.getProject().edges.find((e) => e.id === edgeId);
    if (!prevEdge) return false;
    const snapshot = structuredClone(prevEdge);

    this.applyOrTransient({
      execute(p) {
        return {
          ...p,
          edges: p.edges.map((e) =>
            e.id === edgeId
              ? { ...e, geometryType: 'spline', controlPoints: [[Math.round(ctrlX), Math.round(ctrlY)]] }
              : e,
          ),
        };
      },
      undo(p) {
        return {
          ...p,
          edges: p.edges.map((e) => (e.id === edgeId ? snapshot : e)),
        };
      },
    });
    return true;
  }

  getTileBrushRadius(): number {
    return this.tileBrushRadius;
  }

  adjustTileBrushRadius(delta: number): void {
    this.tileBrushRadius = Math.max(1, Math.min(8, this.tileBrushRadius + delta));
  }

  getTileBrushMode(): TileBrushMode {
    return this.tileBrushMode;
  }

  setTileBrushMode(mode: TileBrushMode): void {
    this.tileBrushMode = mode;
  }

  getTileRole(): TileRole {
    return this.tileRole;
  }

  setTileRole(role: TileRole): void {
    this.tileRole = role;
  }

  getTileCols(): number {
    return this.store.getProject().chunksX * PLACEMENT_BLOCKS_PER_CHUNK;
  }

  getTileRows(): number {
    return this.store.getProject().chunksY * PLACEMENT_BLOCKS_PER_CHUNK;
  }

  getTileRoleAt(bx: number, by: number): TileRole {
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    if (bx < 0 || by < 0 || bx >= cols || by >= rows) return 'park';
    const role = this.store.getProject().tileRoles?.[`${bx},${by}`] as TileRole | undefined;
    return role ?? 'park';
  }

  paintTileCell(bx: number, by: number, role?: TileRole): boolean {
    if (this.activeLayer !== 'tile') return false;
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    const targetRole = role ?? this.tileRole;
    const r = this.tileBrushRadius - 1;
    const prevRoles = { ...(this.store.getProject().tileRoles ?? {}) };
    const nextRoles = { ...prevRoles };
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = bx + dx;
        const ny = by + dy;
        if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) {
          nextRoles[`${nx},${ny}`] = targetRole;
        }
      }
    }
    this.applyOrTransient({
      execute: (p) => ({ ...p, tileRoles: nextRoles }),
      undo: (p) => ({ ...p, tileRoles: prevRoles }),
    });
    return true;
  }

  paintTileRect(bx0: number, by0: number, bx1: number, by1: number): boolean {
    if (this.activeLayer !== 'tile') return false;
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    const minX = Math.max(0, Math.min(bx0, bx1));
    const maxX = Math.min(cols - 1, Math.max(bx0, bx1));
    const minY = Math.max(0, Math.min(by0, by1));
    const maxY = Math.min(rows - 1, Math.max(by0, by1));
    const prevRoles = { ...(this.store.getProject().tileRoles ?? {}) };
    const nextRoles = { ...prevRoles };
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        nextRoles[`${x},${y}`] = this.tileRole;
      }
    }
    this.applyOrTransient({
      execute: (p) => ({ ...p, tileRoles: nextRoles }),
      undo: (p) => ({ ...p, tileRoles: prevRoles }),
    });
    return true;
  }

  floodFillTile(bx: number, by: number): number {
    if (this.activeLayer !== 'tile') return 0;
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    if (bx < 0 || by < 0 || bx >= cols || by >= rows) return 0;
    const srcRole = this.getTileRoleAt(bx, by);
    if (srcRole === this.tileRole) return 0;

    const prevRoles = { ...(this.store.getProject().tileRoles ?? {}) };
    const nextRoles = { ...prevRoles };
    const queue: Array<[number, number]> = [[bx, by]];
    const visited = new Set<number>();
    let count = 0;

    while (queue.length > 0) {
      const [x, y] = queue.shift()!;
      const idx = y * cols + x;
      const curRole = (nextRoles[`${x},${y}`] as TileRole | undefined) ?? 'park';
      if (visited.has(idx) || curRole !== srcRole) continue;
      visited.add(idx);
      nextRoles[`${x},${y}`] = this.tileRole;
      count++;
      if (x > 0) queue.push([x - 1, y]);
      if (x + 1 < cols) queue.push([x + 1, y]);
      if (y > 0) queue.push([x, y - 1]);
      if (y + 1 < rows) queue.push([x, y + 1]);
    }
    this.applyOrTransient({
      execute: (p) => ({ ...p, tileRoles: nextRoles }),
      undo: (p) => ({ ...p, tileRoles: prevRoles }),
    });
    return count;
  }

  getElevationBrushShape(): ElevationBrushShape {
    return this.elevationBrushShape;
  }

  setElevationBrushShape(shape: ElevationBrushShape): void {
    this.elevationBrushShape = shape;
  }

  getElevationBrushFillMode(): ElevationBrushFillMode {
    return this.elevationBrushFillMode;
  }

  setElevationBrushFillMode(fillMode: ElevationBrushFillMode): void {
    this.elevationBrushFillMode = fillMode;
  }

  getElevationBrushGridCells(): number {
    return this.elevationBrushGridCells;
  }

  setElevationBrushGridCells(cells: number): void {
    this.elevationBrushGridCells = Math.max(1, Math.min(12, Math.round(cells)));
  }

  getElevationBrushRadiusMeters(): number {
    return this.elevationBrushRadiusMeters;
  }

  setElevationBrushRadiusMeters(radius: number): void {
    this.elevationBrushRadiusMeters = Math.max(TERRAIN_CELL_METERS, Math.min(300, radius));
  }

  adjustElevationBrushRadiusMeters(delta: number): void {
    this.setElevationBrushRadiusMeters(this.elevationBrushRadiusMeters + delta);
  }

  adjustElevationBrushSize(stepDelta: number): void {
    if (this.elevationBrushShape === 'rect') {
      this.setElevationBrushGridCells(this.elevationBrushGridCells + stepDelta);
    } else {
      this.adjustElevationBrushRadiusMeters(stepDelta * 10);
    }
  }

  getElevationRectGridBounds(wx: number, wy: number): { minRx: number; maxRx: number; minRy: number; maxRy: number } {
    const cx = Math.floor(wx / TERRAIN_CELL_METERS);
    const cy = Math.floor(wy / TERRAIN_CELL_METERS);
    const halfLow = Math.floor((this.elevationBrushGridCells - 1) / 2);
    const halfHigh = this.elevationBrushGridCells - 1 - halfLow;
    return {
      minRx: cx - halfLow,
      maxRx: cx + halfHigh,
      minRy: cy - halfLow,
      maxRy: cy + halfHigh,
    };
  }

  selectTileRange(wx0: number, wy0: number, wx1: number, wy1: number): SelectedItemDetail | null {
    if (this.activeLayer !== 'tile') return null;
    const cols = this.getTileCols();
    const rows = this.getTileRows();
    const bx0 = Math.floor(wx0 / PLACEMENT_BLOCK_METERS);
    const by0 = Math.floor(wy0 / PLACEMENT_BLOCK_METERS);
    const bx1 = Math.floor(wx1 / PLACEMENT_BLOCK_METERS);
    const by1 = Math.floor(wy1 / PLACEMENT_BLOCK_METERS);
    const minBx = Math.max(0, Math.min(bx0, bx1));
    const maxBx = Math.min(cols - 1, Math.max(bx0, bx1));
    const minBy = Math.max(0, Math.min(by0, by1));
    const maxBy = Math.min(rows - 1, Math.max(by0, by1));
    if (minBx > maxBx || minBy > maxBy) {
      this.selectedItem = null;
      return null;
    }
    const firstRole = this.getTileRoleAt(minBx, minBy);
    let commonRole: TileRole | null = firstRole;
    for (let y = minBy; y <= maxBy && commonRole !== null; y++) {
      for (let x = minBx; x <= maxBx; x++) {
        if (this.getTileRoleAt(x, y) !== firstRole) {
          commonRole = null;
          break;
        }
      }
    }
    this.selectedItem = { kind: 'tile_range', minBx, maxBx, minBy, maxBy, commonRole };
    return this.selectedItem;
  }

  selectElevationRange(wx0: number, wy0: number, wx1: number, wy1: number): SelectedItemDetail | null {
    if (this.activeLayer !== 'elevation') return null;
    const p = this.store.getProject();
    const cols = p.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const rows = p.chunksY * TERRAIN_CELLS_PER_CHUNK;
    const rx0 = Math.floor(wx0 / TERRAIN_CELL_METERS);
    const ry0 = Math.floor(wy0 / TERRAIN_CELL_METERS);
    const rx1 = Math.floor(wx1 / TERRAIN_CELL_METERS);
    const ry1 = Math.floor(wy1 / TERRAIN_CELL_METERS);
    const minRx = Math.max(0, Math.min(rx0, rx1));
    const maxRx = Math.min(cols - 1, Math.max(rx0, rx1));
    const minRy = Math.max(0, Math.min(ry0, ry1));
    const maxRy = Math.min(rows - 1, Math.max(ry0, ry1));
    if (minRx > maxRx || minRy > maxRy) {
      this.selectedItem = null;
      return null;
    }
    const first = p.terrainCells[minRy * cols + minRx];
    let commonZ: number | null = first?.z ?? 0;
    let commonSlopeEast: boolean | null = first?.slopeEast ?? true;
    let commonSlopeSouth: boolean | null = first?.slopeSouth ?? true;
    for (let y = minRy; y <= maxRy; y++) {
      for (let x = minRx; x <= maxRx; x++) {
        const c = p.terrainCells[y * cols + x];
        if (!c) continue;
        if (commonZ !== null && c.z !== commonZ) commonZ = null;
        if (commonSlopeEast !== null && c.slopeEast !== commonSlopeEast) commonSlopeEast = null;
        if (commonSlopeSouth !== null && c.slopeSouth !== commonSlopeSouth) commonSlopeSouth = null;
      }
    }
    this.selectedItem = {
      kind: 'elevation_range',
      minRx,
      maxRx,
      minRy,
      maxRy,
      commonZ,
      commonSlopeEast,
      commonSlopeSouth,
    };
    return this.selectedItem;
  }

  updateSelectedTileRole(role: TileRole): boolean {
    if (this.activeLayer !== 'tile' || !this.selectedItem) return false;
    if (this.selectedItem.kind !== 'tile_cell' && this.selectedItem.kind !== 'tile_range') return false;
    const minBx = this.selectedItem.kind === 'tile_cell' ? this.selectedItem.bx : this.selectedItem.minBx;
    const maxBx = this.selectedItem.kind === 'tile_cell' ? this.selectedItem.bx : this.selectedItem.maxBx;
    const minBy = this.selectedItem.kind === 'tile_cell' ? this.selectedItem.by : this.selectedItem.minBy;
    const maxBy = this.selectedItem.kind === 'tile_cell' ? this.selectedItem.by : this.selectedItem.maxBy;
    const prevRoles = { ...(this.store.getProject().tileRoles ?? {}) };
    const nextRoles = { ...prevRoles };
    for (let y = minBy; y <= maxBy; y++) {
      for (let x = minBx; x <= maxBx; x++) {
        nextRoles[`${x},${y}`] = role;
      }
    }
    this.store.applyCommand({
      execute: (p) => ({ ...p, tileRoles: nextRoles }),
      undo: (p) => ({ ...p, tileRoles: prevRoles }),
    });
    if (this.selectedItem.kind === 'tile_cell') {
      this.selectedItem = { ...this.selectedItem, role };
    } else {
      this.selectedItem = { ...this.selectedItem, commonRole: role };
    }
    return true;
  }

  updateSelectedElevation(patch: { z?: number; slopeEast?: boolean; slopeSouth?: boolean }): boolean {
    if (this.activeLayer !== 'elevation' || !this.selectedItem) return false;
    if (this.selectedItem.kind !== 'elevation_cell' && this.selectedItem.kind !== 'elevation_range') return false;
    const proj = this.store.getProject();
    const cols = proj.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const minRx = this.selectedItem.kind === 'elevation_cell' ? this.selectedItem.rx : this.selectedItem.minRx;
    const maxRx = this.selectedItem.kind === 'elevation_cell' ? this.selectedItem.rx : this.selectedItem.maxRx;
    const minRy = this.selectedItem.kind === 'elevation_cell' ? this.selectedItem.ry : this.selectedItem.minRy;
    const maxRy = this.selectedItem.kind === 'elevation_cell' ? this.selectedItem.ry : this.selectedItem.maxRy;
    const prevCells = proj.terrainCells.map((c) => ({ ...c }));
    const clampedZ =
      patch.z !== undefined ? Math.max(-MAX_ELEVATION_METERS, Math.min(MAX_ELEVATION_METERS, patch.z)) : undefined;
    const nextCells = proj.terrainCells.map((c, idx) => {
      const rx = idx % cols;
      const ry = Math.floor(idx / cols);
      if (rx < minRx || rx > maxRx || ry < minRy || ry > maxRy) return c;
      return {
        z: clampedZ !== undefined ? clampedZ : c.z,
        slopeEast: patch.slopeEast !== undefined ? patch.slopeEast : c.slopeEast,
        slopeSouth: patch.slopeSouth !== undefined ? patch.slopeSouth : c.slopeSouth,
      };
    });
    this.store.applyCommand({
      execute: (p) => ({ ...p, terrainCells: nextCells }),
      undo: (p) => ({ ...p, terrainCells: prevCells }),
    });
    if (this.selectedItem.kind === 'elevation_cell') {
      this.selectedItem = {
        ...this.selectedItem,
        z: clampedZ !== undefined ? clampedZ : this.selectedItem.z,
        slopeEast: patch.slopeEast !== undefined ? patch.slopeEast : this.selectedItem.slopeEast,
        slopeSouth: patch.slopeSouth !== undefined ? patch.slopeSouth : this.selectedItem.slopeSouth,
      };
    } else {
      this.selectedItem = {
        ...this.selectedItem,
        commonZ: clampedZ !== undefined ? clampedZ : this.selectedItem.commonZ,
        commonSlopeEast: patch.slopeEast !== undefined ? patch.slopeEast : this.selectedItem.commonSlopeEast,
        commonSlopeSouth: patch.slopeSouth !== undefined ? patch.slopeSouth : this.selectedItem.commonSlopeSouth,
      };
    }
    return true;
  }

  getSelectedItem(): SelectedItemDetail | null {
    return this.selectedItem;
  }

  setObjectKind(kind: MapObjectKind): void {
    this.activeObjectKind = kind;
  }

  getObjectKind(): MapObjectKind {
    return this.activeObjectKind;
  }

  placeObject(wx: number, wy: number, kind?: MapObjectKind): MapObjectPlacement | null {
    if (this.activeLayer !== 'object') return null;
    const targetKind = kind ?? this.activeObjectKind;
    const placement: MapObjectPlacement = {
      id: `obj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: targetKind,
      x: Math.round(wx),
      y: Math.round(wy),
      z: 0,
    };
    this.store.applyCommand({
      execute: (p) => ({ ...p, objects: [...(p.objects ?? []), placement] }),
      undo: (p) => ({ ...p, objects: (p.objects ?? []).filter((o) => o.id !== placement.id) }),
    });
    return placement;
  }

  selectAtWorld(wx: number, wy: number, hitRadius = 18): SelectedItemDetail | null {
    const p = this.store.getProject();

    if (this.activeLayer === 'tile') {
      const bx = Math.floor(wx / PLACEMENT_BLOCK_METERS);
      const by = Math.floor(wy / PLACEMENT_BLOCK_METERS);
      if (bx >= 0 && by >= 0 && bx < this.getTileCols() && by < this.getTileRows()) {
        this.selectedItem = { kind: 'tile_cell', bx, by, role: this.getTileRoleAt(bx, by) };
        return this.selectedItem;
      }
      this.selectedItem = null;
      return null;
    }

    if (this.activeLayer === 'elevation') {
      const cols = p.chunksX * TERRAIN_CELLS_PER_CHUNK;
      const rows = p.chunksY * TERRAIN_CELLS_PER_CHUNK;
      const rx = Math.floor(wx / TERRAIN_CELL_METERS);
      const ry = Math.floor(wy / TERRAIN_CELL_METERS);
      if (rx >= 0 && ry >= 0 && rx < cols && ry < rows) {
        const cell = p.terrainCells[ry * cols + rx];
        this.selectedItem = {
          kind: 'elevation_cell',
          rx,
          ry,
          z: cell?.z ?? 0,
          slopeEast: cell?.slopeEast ?? true,
          slopeSouth: cell?.slopeSouth ?? true,
        };
        return this.selectedItem;
      }
      this.selectedItem = null;
      return null;
    }

    if (this.activeLayer === 'object') {
      for (const obj of resolveWorldObjects(p)) {
        if (Math.hypot(obj.x - wx, obj.y - wy) <= hitRadius) {
          this.selectedItem = {
            kind: 'object',
            id: obj.id,
            objectKind: obj.kind,
            x: obj.x,
            y: obj.y,
            z: obj.z,
          };
          return this.selectedItem;
        }
      }
      for (const st of p.manualStamps) {
        if (Math.hypot(st.x - wx, st.y - wy) <= hitRadius) {
          this.selectedItem = { kind: 'stamp', id: st.id, assetId: st.assetId, x: st.x, y: st.y, z: st.z };
          return this.selectedItem;
        }
      }
      this.selectedItem = null;
      return null;
    }

    // graph レイヤーのみノード・エッジを選択可能
    for (const n of p.nodes) {
      if (Math.hypot(n.x - wx, n.y - wy) <= hitRadius) {
        this.selectedItem = { kind: 'node', id: n.id, x: n.x, y: n.y, z: n.z };
        return this.selectedItem;
      }
    }
    const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
    for (const edge of p.edges) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;
      let hit = false;
      if (edge.geometryType === 'spline' && edge.controlPoints.length > 0) {
        const ctrl = edge.controlPoints[0];
        let prevX = a.x;
        let prevY = a.y;
        for (let i = 1; i <= 8; i++) {
          const t = i / 8;
          const inv = 1 - t;
          const sx = inv * inv * a.x + 2 * inv * t * ctrl[0] + t * t * b.x;
          const sy = inv * inv * a.y + 2 * inv * t * ctrl[1] + t * t * b.y;
          if (distanceToSegment(wx, wy, prevX, prevY, sx, sy) <= hitRadius) {
            hit = true;
            break;
          }
          prevX = sx;
          prevY = sy;
        }
      } else {
        hit = distanceToSegment(wx, wy, a.x, a.y, b.x, b.y) <= hitRadius;
      }
      if (hit) {
        this.selectedItem = {
          kind: 'edge',
          id: edge.id,
          edgeKind: fromSchemaEdgeKind(edge.kind),
          roadProfile: edge.roadProfile,
          from: edge.from,
          to: edge.to,
          elevationMode: edge.elevationMode,
          customHeightMeters: edge.customHeightMeters,
          sidewalkLeft: edge.sidewalkLeft,
          sidewalkRight: edge.sidewalkRight,
        };
        return this.selectedItem;
      }
    }
    this.selectedItem = null;
    return null;
  }

  moveSelectedTo(wx: number, wy: number): boolean {
    if (!this.selectedItem) return false;
    const nx = Math.round(wx);
    const ny = Math.round(wy);
    const sel = this.selectedItem;

    if (sel.kind === 'node') {
      const prevNode = this.store.getProject().nodes.find((n) => n.id === sel.id);
      if (!prevNode) return false;
      const oldPos = { x: prevNode.x, y: prevNode.y };
      this.applyOrTransient({
        execute: (p) => ({
          ...p,
          nodes: p.nodes.map((n) => (n.id === sel.id ? { ...n, x: nx, y: ny } : n)),
        }),
        undo: (p) => ({
          ...p,
          nodes: p.nodes.map((n) => (n.id === sel.id ? { ...n, x: oldPos.x, y: oldPos.y } : n)),
        }),
      });
      this.selectedItem = { ...sel, x: nx, y: ny };
      return true;
    }

    if (sel.kind === 'stamp') {
      const prevStamp = this.store.getProject().manualStamps.find((s) => s.id === sel.id);
      if (!prevStamp) return false;
      const oldPos = { x: prevStamp.x, y: prevStamp.y };
      this.applyOrTransient({
        execute: (p) => ({
          ...p,
          manualStamps: p.manualStamps.map((s) => (s.id === sel.id ? { ...s, x: nx, y: ny } : s)),
        }),
        undo: (p) => ({
          ...p,
          manualStamps: p.manualStamps.map((s) =>
            s.id === sel.id ? { ...s, x: oldPos.x, y: oldPos.y } : s,
          ),
        }),
      });
      this.selectedItem = { ...sel, x: nx, y: ny };
      return true;
    }

    if (sel.kind === 'object') {
      const prevObj = (this.store.getProject().objects ?? []).find((o) => o.id === sel.id);
      if (!prevObj) {
        // 自動配置オブジェクトを移動した場合は元 ID を suppressedObjectIds に追加し、新規オブジェクトとして移動先へ実体化する
        const newId = sel.id.startsWith('auto_') ? `moved_${sel.id}` : sel.id;
        const materialized: MapObjectPlacement = {
          id: newId,
          kind: sel.objectKind,
          x: nx,
          y: ny,
          z: sel.z,
        };
        const origId = sel.id;
        this.applyOrTransient({
          execute: (p) => ({
            ...p,
            suppressedObjectIds: [...(p.suppressedObjectIds ?? []), origId],
            objects: [...(p.objects ?? []), materialized],
          }),
          undo: (p) => ({
            ...p,
            suppressedObjectIds: (p.suppressedObjectIds ?? []).filter((id) => id !== origId),
            objects: (p.objects ?? []).filter((o) => o.id !== newId),
          }),
        });
        this.selectedItem = { ...sel, id: newId, x: nx, y: ny };
        return true;
      }
      const oldPos = { x: prevObj.x, y: prevObj.y };
      this.applyOrTransient({
        execute: (p) => ({
          ...p,
          objects: (p.objects ?? []).map((o) => (o.id === sel.id ? { ...o, x: nx, y: ny } : o)),
        }),
        undo: (p) => ({
          ...p,
          objects: (p.objects ?? []).map((o) =>
            o.id === sel.id ? { ...o, x: oldPos.x, y: oldPos.y } : o,
          ),
        }),
      });
      this.selectedItem = { ...sel, x: nx, y: ny };
      return true;
    }

    return false;
  }

  setElevationPeakDelta(delta: number): void {
    this.elevationPeakDelta = delta;
  }

  private computeBrushFactor(cellCenterX: number, cellCenterY: number, wx: number, wy: number): number {
    if (this.elevationBrushShape === 'rect') {
      const bounds = this.getElevationRectGridBounds(wx, wy);
      const rx = Math.floor(cellCenterX / TERRAIN_CELL_METERS);
      const ry = Math.floor(cellCenterY / TERRAIN_CELL_METERS);
      if (rx < bounds.minRx || rx > bounds.maxRx || ry < bounds.minRy || ry > bounds.maxRy) return 0;
      if (this.elevationBrushFillMode === 'flat') return 1.0;
      const centerRx = (bounds.minRx + bounds.maxRx) * 0.5;
      const centerRy = (bounds.minRy + bounds.maxRy) * 0.5;
      const halfSpan = Math.max(0.5, this.elevationBrushGridCells * 0.5);
      const normDist = Math.max(Math.abs(rx - centerRx), Math.abs(ry - centerRy)) / halfSpan;
      return Math.max(0.15, Math.min(1.0, 1.0 - normDist));
    }
    const r = this.elevationBrushRadiusMeters;
    const dx = Math.abs(cellCenterX - wx);
    const dy = Math.abs(cellCenterY - wy);
    const normDist = Math.hypot(dx, dy) / r;
    if (normDist > 1.0) return 0;
    return this.elevationBrushFillMode === 'flat' ? 1.0 : 1.0 - normDist;
  }

  applyElevationBrush(wx: number, wy: number, button: 'left' | 'right'): boolean {
    if (this.activeLayer !== 'elevation') return false;
    const proj = this.store.getProject();
    const cols = proj.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const rows = proj.chunksY * TERRAIN_CELLS_PER_CHUNK;
    const sign = button === 'left' ? 1 : -1;
    const prevCells = proj.terrainCells.map((c) => ({ ...c }));
    const nextCells = proj.terrainCells.map((c, idx) => {
      const rx = idx % cols;
      const ry = Math.floor(idx / cols);
      if (ry >= rows) return c;
      const cx = (rx + 0.5) * TERRAIN_CELL_METERS;
      const cy = (ry + 0.5) * TERRAIN_CELL_METERS;
      const factor = this.computeBrushFactor(cx, cy, wx, wy);
      if (factor <= 0) return c;
      return { ...c, z: Number((c.z + sign * this.elevationPeakDelta * factor).toFixed(2)) };
    });

    this.applyOrTransient({
      execute: (p) => ({ ...p, terrainCells: nextCells }),
      undo: (p) => ({ ...p, terrainCells: prevCells }),
    });
    return true;
  }

  adjustElevationInBrush(wx: number, wy: number, deltaZ: number): boolean {
    if (this.activeLayer !== 'elevation') return false;
    const proj = this.store.getProject();
    const cols = proj.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const prevCells = proj.terrainCells.map((c) => ({ ...c }));
    const nextCells = proj.terrainCells.map((c, idx) => {
      const rx = idx % cols;
      const ry = Math.floor(idx / cols);
      const cx = (rx + 0.5) * TERRAIN_CELL_METERS;
      const cy = (ry + 0.5) * TERRAIN_CELL_METERS;
      if (this.computeBrushFactor(cx, cy, wx, wy) <= 0) return c;
      return { ...c, z: Number((c.z + deltaZ).toFixed(2)) };
    });

    this.applyOrTransient({
      execute: (p) => ({ ...p, terrainCells: nextCells }),
      undo: (p) => ({ ...p, terrainCells: prevCells }),
    });
    return true;
  }

  getTerrainCellZAtWorld(wx: number, wy: number): number {
    const p = this.store.getProject();
    const cols = p.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const rx = Math.max(0, Math.min(cols - 1, Math.floor(wx / TERRAIN_CELL_METERS)));
    const ry = Math.max(
      0,
      Math.min(p.chunksY * TERRAIN_CELLS_PER_CHUNK - 1, Math.floor(wy / TERRAIN_CELL_METERS)),
    );
    return p.terrainCells[ry * cols + rx]?.z ?? 0;
  }

  resizeMap(nextChunksX: number, nextChunksY: number): void {
    const cx = Math.max(1, Math.min(16, Math.round(nextChunksX)));
    const cy = Math.max(1, Math.min(16, Math.round(nextChunksY)));
    const proj = this.store.getProject();
    if (proj.chunksX === cx && proj.chunksY === cy) return;

    const oldCols = proj.chunksX * TERRAIN_CELLS_PER_CHUNK;
    const oldRows = proj.chunksY * TERRAIN_CELLS_PER_CHUNK;
    const newCols = cx * TERRAIN_CELLS_PER_CHUNK;
    const newRows = cy * TERRAIN_CELLS_PER_CHUNK;

    const nextCells = Array.from({ length: newCols * newRows }, (_, idx) => {
      const rx = idx % newCols;
      const ry = Math.floor(idx / newCols);
      if (rx < oldCols && ry < oldRows) {
        const prev = proj.terrainCells[ry * oldCols + rx];
        if (prev) return { ...prev };
      }
      return { z: 0, slopeEast: true, slopeSouth: true };
    });

    const prevChunksX = proj.chunksX;
    const prevChunksY = proj.chunksY;
    const prevCells = proj.terrainCells.map((c) => ({ ...c }));

    this.store.applyCommand({
      execute: (p) => ({
        ...p,
        chunksX: cx,
        chunksY: cy,
        terrainCells: nextCells,
      }),
      undo: (p) => ({
        ...p,
        chunksX: prevChunksX,
        chunksY: prevChunksY,
        terrainCells: prevCells,
      }),
    });
  }
}
