import {
  type AssetManifest,
  CHUNK_METERS,
  type MapProject,
  type RoadProfileId,
} from '../domain/schema/mapSchema';

export interface EditorCommand {
  execute(project: MapProject): MapProject;
  undo(project: MapProject): MapProject;
}

export interface Simple3DPreviewSceneData {
  chunks: Array<{ cx: number; cy: number }>;
  boxes: Array<{ x: number; y: number; z: number; w: number; h: number; d: number; color: string }>;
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

  constructor(initialProject: MapProject) {
    this.project = structuredClone(initialProject);
  }

  getProject(): MapProject {
    return this.project;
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
    const chunks: Array<{ cx: number; cy: number }> = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = centerCx + dx;
        const cy = centerCy + dy;
        if (cx >= 0 && cy >= 0 && cx < this.project.chunksX && cy < this.project.chunksY) {
          chunks.push({ cx, cy });
        }
      }
    }

    const minX = (centerCx - 1) * CHUNK_METERS;
    const maxX = (centerCx + 2) * CHUNK_METERS;
    const minY = (centerCy - 1) * CHUNK_METERS;
    const maxY = (centerCy + 2) * CHUNK_METERS;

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
        z: stamp.z,
        w: item.boundsMeters[0],
        h: item.boundsMeters[1],
        d: item.boundsMeters[2],
        color: item.previewColor,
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

      const points: Array<[number, number, number]> = [
        [a.x, a.y, a.z],
        ...edge.controlPoints.map((pt): [number, number, number] => [pt[0], pt[1], (a.z + b.z) * 0.5]),
        [b.x, b.y, b.z],
      ];
      roadRibbons.push({
        points,
        width: ROAD_RIBBON_WIDTH[edge.roadProfile],
      });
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
