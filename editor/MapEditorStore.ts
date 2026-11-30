import {
  buildTerrainChunkMeshVertices,
  evaluateTerrainElevation,
  placeChunkBlocks,
  resolveWorldObjects,
} from '../domain/index';
import {
  type AssetManifest,
  type BlueprintSlot,
  CHUNK_METERS,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  type RoadProfileId,
} from '../domain/schema/mapSchema';
import { OBJECT_KIND_META } from './EditorLayerController';

export interface EditorCommand {
  execute(project: MapProject): MapProject;
  undo(project: MapProject): MapProject;
}

export interface Simple3DPreviewSceneData {
  chunks: Array<{ cx: number; cy: number; terrainVertices: Float32Array }>;
  boxes: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    color: string;
    kind?: 'building' | 'prop' | 'pickup';
  }>;
  roadRibbons: Array<{ points: Array<[number, number, number]>; width: number }>;
}

const ROAD_RIBBON_WIDTH: Record<RoadProfileId, number> = {
  R1_2L: 6.5,
  R2_4L: 13.0,
  R3_4L_MED: 16.0,
  R4_6L_MED: 22.5,
};

const DRAFT_STORE_NAME = 'drafts';
const DRAFT_KEY = 'current_project';

function openDraftDb(dbName: string): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB is not available in this environment');
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DRAFT_STORE_NAME)) {
        db.createObjectStore(DRAFT_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

/**
 * マップエディタの状態管理・Undo/Redo・3D簡易プレビュー・I/O・別タブプレビュー連携ストア
 */
export class MapEditorStore {
  private project: MapProject;
  private readonly undoStack: EditorCommand[] = [];
  private readonly redoStack: EditorCommand[] = [];
  private dragSnapshot: MapProject | null = null;

  constructor(initialProject: MapProject) {
    this.project = structuredClone(initialProject);
  }

  getProject(): MapProject {
    return this.project;
  }

  beginDragTransaction(): void {
    this.dragSnapshot = structuredClone(this.project);
  }

  applyTransient(updater: (project: MapProject) => MapProject): void {
    this.project = updater(this.project);
  }

  commitDragTransaction(): boolean {
    if (!this.dragSnapshot) return false;
    const before = this.dragSnapshot;
    const after = structuredClone(this.project);
    this.dragSnapshot = null;
    if (JSON.stringify(before) === JSON.stringify(after)) return false;
    this.undoStack.push({
      execute: () => structuredClone(after),
      undo: () => structuredClone(before),
    });
    this.redoStack.length = 0;
    return true;
  }

  isInDragTransaction(): boolean {
    return this.dragSnapshot !== null;
  }

  applyCommand(cmd: EditorCommand): void {
    this.project = cmd.execute(this.project);
    this.undoStack.push(cmd);
    this.redoStack.length = 0;
  }

  undo(): boolean {
    const cmd = this.undoStack.pop();
    if (!cmd) return false;
    this.project = cmd.undo(this.project);
    this.redoStack.push(cmd);
    return true;
  }

  redo(): boolean {
    const cmd = this.redoStack.pop();
    if (!cmd) return false;
    this.project = cmd.execute(this.project);
    this.undoStack.push(cmd);
    return true;
  }

  /**
   * カメラ周辺 3x3 チャンクの 3D 簡易プレビューデータ（カラーボックス＋簡易道路リボン）を生成する
   */
  buildSimple3DPreview(
    centerCx: number,
    centerCy: number,
    manifest: AssetManifest,
  ): Simple3DPreviewSceneData {
    const chunks: Simple3DPreviewSceneData['chunks'] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = centerCx + dx;
        const cy = centerCy + dy;
        if (cx >= 0 && cy >= 0 && cx < this.project.chunksX && cy < this.project.chunksY) {
          chunks.push({ cx, cy, terrainVertices: buildTerrainChunkMeshVertices(this.project, cx, cy) });
        }
      }
    }

    const minX = (centerCx - 1) * CHUNK_METERS;
    const maxX = (centerCx + 2) * CHUNK_METERS;
    const minY = (centerCy - 1) * CHUNK_METERS;
    const maxY = (centerCy + 2) * CHUNK_METERS;

    const getGroundZ = (x: number, y: number) =>
      this.project.terrainCells.length > 0
        ? evaluateTerrainElevation(this.project.terrainCells, this.project.chunksX, x, y).z
        : 0;

    const boxes: Simple3DPreviewSceneData['boxes'] = [];
    for (const stamp of this.project.manualStamps) {
      if (stamp.x < minX || stamp.x > maxX || stamp.y < minY || stamp.y > maxY) continue;
      const item = manifest.items[stamp.assetId];
      if (!item) {
        throw new Error(`Asset not found in manifest: ${stamp.assetId}`);
      }
      boxes.push({
        x: stamp.x,
        y: stamp.y,
        z: Math.max(stamp.z, getGroundZ(stamp.x, stamp.y)),
        w: item.boundsMeters[0],
        h: item.boundsMeters[1],
        d: item.boundsMeters[2],
        color: item.previewColor,
        kind: 'building',
      });
    }

    const nodeMap = new Map(this.project.nodes.map((n) => [n.id, n]));
    const roadRibbons: Simple3DPreviewSceneData['roadRibbons'] = [];
    for (const edge of this.project.edges) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;
      const inRange =
        (a.x >= minX && a.x <= maxX && a.y >= minY && a.y <= maxY) ||
        (b.x >= minX && b.x <= maxX && b.y >= minY && b.y <= maxY);
      if (!inRange) continue;

      const points: Array<[number, number, number]> = [];
      if (edge.geometryType === 'spline' && edge.controlPoints.length > 0) {
        const ctrl = edge.controlPoints[0];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          const inv = 1 - t;
          const px = inv * inv * a.x + 2 * inv * t * ctrl[0] + t * t * b.x;
          const py = inv * inv * a.y + 2 * inv * t * ctrl[1] + t * t * b.y;
          points.push([px, py, Math.max(a.z + (b.z - a.z) * t, getGroundZ(px, py))]);
        }
      } else {
        points.push([a.x, a.y, Math.max(a.z, getGroundZ(a.x, a.y))]);
        for (const pt of edge.controlPoints) {
          points.push([pt[0], pt[1], getGroundZ(pt[0], pt[1])]);
        }
        points.push([b.x, b.y, Math.max(b.z, getGroundZ(b.x, b.y))]);
      }
      roadRibbons.push({
        points,
        width: ROAD_RIBBON_WIDTH[edge.roadProfile],
      });
    }

    // 共通ドメイン resolveWorldObjects による統一オブジェクト出力
    for (const obj of resolveWorldObjects(this.project)) {
      if (obj.x < minX || obj.x > maxX || obj.y < minY || obj.y > maxY) continue;
      const meta = OBJECT_KIND_META[obj.kind];
      const isFacility = obj.kind === 'paint_shop' || obj.kind === 'crusher';
      boxes.push({
        x: obj.x,
        y: obj.y,
        z: Math.max(obj.z, getGroundZ(obj.x, obj.y)),
        w: isFacility ? 8.0 : 1.6,
        h: isFacility ? 5.0 : 2.4,
        d: isFacility ? 8.0 : 1.6,
        color: meta.color,
        kind: obj.kind.startsWith('pickup') ? 'pickup' : 'prop',
      });
    }

    // 周辺 3x3 チャンク内の自動配置ビル (placeChunkBlocks)
    const bldgPool: BlueprintSlot[] = Object.values(manifest.items)
      .filter((item) => item.assetId.startsWith('building'))
      .slice(0, 12)
      .map((item) => ({
        assetId: item.assetId,
        weight: 1,
        span: item.spanBlocks,
        alignToRoad: Boolean(item.alignToRoad),
      }));
    if (bldgPool.length > 0) {
      for (const c of chunks) {
        const placed = placeChunkBlocks(this.project, c.cx, c.cy, bldgPool);
        for (const b of placed) {
          const item = manifest.items[b.assetId];
          if (!item) continue;
          const bx = c.cx * CHUNK_METERS + (b.bx + 0.5) * PLACEMENT_BLOCK_METERS;
          const by = c.cy * CHUNK_METERS + (b.by + 0.5) * PLACEMENT_BLOCK_METERS;
          boxes.push({
            x: bx,
            y: by,
            z: getGroundZ(bx, by),
            w: item.boundsMeters[0],
            h: item.boundsMeters[1],
            d: item.boundsMeters[2],
            color: item.previewColor,
            kind: 'building',
          });
        }
      }
    }

    return { chunks, boxes, roadRibbons };
  }

  exportJson(): string {
    return JSON.stringify(this.project, null, 2);
  }

  static importJson(raw: string): MapProject {
    const parsed = JSON.parse(raw) as Partial<MapProject>;
    if (
      typeof parsed.version !== 'string' ||
      typeof parsed.chunksX !== 'number' ||
      typeof parsed.chunksY !== 'number' ||
      !Array.isArray(parsed.nodes) ||
      !Array.isArray(parsed.edges)
    ) {
      throw new Error('Invalid MapProject JSON format');
    }
    return parsed as MapProject;
  }

  async saveDraftToIndexedDb(dbName = 'map-editor-drafts'): Promise<void> {
    const db = await openDraftDb(dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(DRAFT_STORE_NAME, 'readwrite');
        const store = tx.objectStore(DRAFT_STORE_NAME);
        const req = store.put(structuredClone(this.project), DRAFT_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error ?? new Error('Failed to save draft'));
      });
    } finally {
      db.close();
    }
  }

  static async loadDraftFromIndexedDb(dbName = 'map-editor-drafts'): Promise<MapProject | null> {
    const db = await openDraftDb(dbName);
    try {
      return await new Promise<MapProject | null>((resolve, reject) => {
        const tx = db.transaction(DRAFT_STORE_NAME, 'readonly');
        const store = tx.objectStore(DRAFT_STORE_NAME);
        const req = store.get(DRAFT_KEY);
        req.onsuccess = () => resolve((req.result as MapProject | undefined) ?? null);
        req.onerror = () => reject(req.error ?? new Error('Failed to load draft'));
      });
    } finally {
      db.close();
    }
  }

  broadcastPreview(channelName: string, focusCx: number, focusCy: number): void {
    if (typeof BroadcastChannel === 'undefined') {
      throw new Error('BroadcastChannel is not available in this environment');
    }
    const channel = new BroadcastChannel(channelName);
    try {
      channel.postMessage({
        type: 'MAP_PREVIEW_UPDATE',
        project: this.project,
        focusCx,
        focusCy,
      });
    } finally {
      channel.close();
    }
  }
}
