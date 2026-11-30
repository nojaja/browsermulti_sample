import {
  type MapEdge,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  type RoadProfileId,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../domain/schema/mapSchema';
import type { MapEditorStore } from './MapEditorStore';

export type EditorLayer = 'graph' | 'tile' | 'elevation';
export type EdgeKind = 'road' | 'sidewalk' | 'railway' | 'river';
export type TileRole = 'residential' | 'commercial' | 'office' | 'park' | 'water' | 'industrial';
export type TileBrushMode = 'pen' | 'rect' | 'fill';
export type ElevationBrushShape = 'ellipse' | 'rect';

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
 * 標高値をグレースケール CSS (低い=黒, 高い=白) へ変換する
 */
export function elevationToGrayscaleCss(z: number, minZ: number, maxZ: number): string {
  const span = Math.max(1e-6, maxZ - minZ);
  const t = Math.max(0, Math.min(1, (z - minZ) / span));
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
  | { kind: 'edge'; id: string; edgeKind: EdgeKind; roadProfile: RoadProfileId };

/**
 * 2D 編集モードの 3 レイヤー分離 (graph / tile / elevation) と各種ブラシ・選択移動操作を制御する
 */
export class EditorLayerController {
  private activeLayer: EditorLayer = 'graph';
  private graphEdgeKind: EdgeKind = 'road';
  private graphRoadProfile: RoadProfileId = 'R2_4L';
  private tileBrushRadius = 1;
  private tileBrushMode: TileBrushMode = 'pen';
  private tileRole: TileRole = 'residential';
  private elevationBrushShape: ElevationBrushShape = 'ellipse';
  private elevationBrushRadiusMeters = 50;
  private elevationPeakDelta = 6;
  private selectedItem: SelectedItemDetail | null = null;
  private readonly tileRoles: TileRole[];
  private readonly tileCols: number;
  private readonly tileRows: number;

  constructor(private readonly store: MapEditorStore) {
    const p = store.getProject();
    this.tileCols = p.chunksX * PLACEMENT_BLOCKS_PER_CHUNK;
    this.tileRows = p.chunksY * PLACEMENT_BLOCKS_PER_CHUNK;
    this.tileRoles = Array.from({ length: this.tileCols * this.tileRows }, () => 'residential');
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
      elevationMode: 'ground',
      roadProfile: this.graphRoadProfile,
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
    };

    const createdNodeIds = new Set(createdNodes.map((n) => n.id));
    this.store.applyCommand({
      execute(p) {
        return {
          ...p,
          nodes: [...p.nodes, ...createdNodes],
          edges: [...p.edges, newEdge],
        };
      },
      undo(p) {
        return {
          ...p,
          nodes: p.nodes.filter((n) => !createdNodeIds.has(n.id)),
          edges: p.edges.filter((e) => e.id !== newEdge.id),
        };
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

    this.store.applyCommand({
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
    return this.tileCols;
  }

  getTileRows(): number {
    return this.tileRows;
  }

  getTileRoleAt(bx: number, by: number): TileRole {
    if (bx < 0 || by < 0 || bx >= this.tileCols || by >= this.tileRows) return 'residential';
    return this.tileRoles[by * this.tileCols + bx];
  }

  paintTileCell(bx: number, by: number, role?: TileRole): boolean {
    if (this.activeLayer !== 'tile') return false;
    const targetRole = role ?? this.tileRole;
    const r = this.tileBrushRadius - 1;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = bx + dx;
        const ny = by + dy;
        if (nx >= 0 && ny >= 0 && nx < this.tileCols && ny < this.tileRows) {
          this.tileRoles[ny * this.tileCols + nx] = targetRole;
        }
      }
    }
    return true;
  }

  paintTileRect(bx0: number, by0: number, bx1: number, by1: number): boolean {
    if (this.activeLayer !== 'tile') return false;
    const minX = Math.max(0, Math.min(bx0, bx1));
    const maxX = Math.min(this.tileCols - 1, Math.max(bx0, bx1));
    const minY = Math.max(0, Math.min(by0, by1));
    const maxY = Math.min(this.tileRows - 1, Math.max(by0, by1));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        this.tileRoles[y * this.tileCols + x] = this.tileRole;
      }
    }
    return true;
  }

  floodFillTile(bx: number, by: number): number {
    if (this.activeLayer !== 'tile') return 0;
    if (bx < 0 || by < 0 || bx >= this.tileCols || by >= this.tileRows) return 0;
    const srcRole = this.getTileRoleAt(bx, by);
    if (srcRole === this.tileRole) return 0;

    const queue: Array<[number, number]> = [[bx, by]];
    const visited = new Set<number>();
    let count = 0;

    while (queue.length > 0) {
      const [x, y] = queue.shift()!;
      const idx = y * this.tileCols + x;
      if (visited.has(idx) || this.tileRoles[idx] !== srcRole) continue;
      visited.add(idx);
      this.tileRoles[idx] = this.tileRole;
      count++;
      if (x > 0) queue.push([x - 1, y]);
      if (x + 1 < this.tileCols) queue.push([x + 1, y]);
      if (y > 0) queue.push([x, y - 1]);
      if (y + 1 < this.tileRows) queue.push([x, y + 1]);
    }
    return count;
  }

  getElevationBrushShape(): ElevationBrushShape {
    return this.elevationBrushShape;
  }

  setElevationBrushShape(shape: ElevationBrushShape): void {
    this.elevationBrushShape = shape;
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

  getSelectedItem(): SelectedItemDetail | null {
    return this.selectedItem;
  }

  selectAtWorld(wx: number, wy: number, hitRadius = 18): SelectedItemDetail | null {
    const p = this.store.getProject();
    for (const n of p.nodes) {
      if (Math.hypot(n.x - wx, n.y - wy) <= hitRadius) {
        this.selectedItem = { kind: 'node', id: n.id, x: n.x, y: n.y, z: n.z };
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

  moveSelectedTo(wx: number, wy: number): boolean {
    if (!this.selectedItem) return false;
    const nx = Math.round(wx);
    const ny = Math.round(wy);
    const sel = this.selectedItem;

    if (sel.kind === 'node') {
      const prevNode = this.store.getProject().nodes.find((n) => n.id === sel.id);
      if (!prevNode) return false;
      const oldPos = { x: prevNode.x, y: prevNode.y };
      this.store.applyCommand({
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
      this.store.applyCommand({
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

    return false;
  }

  setElevationPeakDelta(delta: number): void {
    this.elevationPeakDelta = delta;
  }

  private computeBrushFactor(cellCenterX: number, cellCenterY: number, wx: number, wy: number): number {
    const r = this.elevationBrushRadiusMeters;
    const dx = Math.abs(cellCenterX - wx);
    const dy = Math.abs(cellCenterY - wy);
    const normDist =
      this.elevationBrushShape === 'ellipse' ? Math.hypot(dx, dy) / r : Math.max(dx, dy) / r;
    if (normDist > 1.0) return 0;
    return 1.0 - normDist;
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

    this.store.applyCommand({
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

    this.store.applyCommand({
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
}
