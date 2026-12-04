import {
  buildTerrainChunkMeshVertices,
  evaluateEdgeCenterline,
  getProjectTerrainSurface,
  placeChunkBlocks,
  precomputeMapProject,
  resolveWorldObjects,
} from '../domain/index';
import { ROAD_WIDTH_METERS } from '../domain/road/profiles';
import {
  type AssetManifest,
  type BlueprintSlot,
  CHUNK_METERS,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
} from '../domain/schema/mapSchema';
import { OBJECT_KIND_META } from './objectKindMeta';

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

type PreviewBox = Simple3DPreviewSceneData['boxes'][number];

/** 3D 簡易プレビューの対象範囲（ワールド座標の矩形） */
interface PreviewBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const DRAFT_STORE_NAME = 'drafts';
const DRAFT_KEY = 'current_project';

/**
 * 処理名: IndexedDB リクエストの Promise 化
 *
 * 処理概要:
 * リクエストの成功で結果を、失敗でエラーを返す Promise に変換する
 *
 * 実装理由:
 * ドラフト DB のオープン・保存・読み込みで同じコールバック配線を繰り返さないため
 * @param req IndexedDB リクエスト
 * @param errorMessage 失敗時に error が無い場合のメッセージ
 * @returns リクエスト結果で解決する Promise
 */
function requestToPromise<T>(req: IDBRequest<T>, errorMessage: string): Promise<T> {
  return new Promise((resolve, reject) => {
    /** 成功時に結果で解決する */
    req.onsuccess = () => {
      resolve(req.result);
    };
    /** 失敗時にエラーで棄却する */
    req.onerror = () => {
      reject(req.error ?? new Error(errorMessage));
    };
  });
}

/**
 * 処理名: ドラフト DB オープン
 *
 * 処理概要:
 * ドラフト保存用 IndexedDB を開き、ストアが無ければ作成する
 *
 * 実装理由:
 * 編集中プロジェクトをブラウザ再読み込み後も復元できるようにするため
 * @param dbName データベース名
 * @returns 開いたデータベース
 */
function openDraftDb(dbName: string): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB is not available in this environment');
  }
  const req = indexedDB.open(dbName, 1);
  /** 初回作成時にドラフトストアを用意する */
  req.onupgradeneeded = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains(DRAFT_STORE_NAME)) {
      db.createObjectStore(DRAFT_STORE_NAME);
    }
  };
  return requestToPromise(req, 'Failed to open IndexedDB');
}

/**
 * 処理名: 範囲内判定
 * @param b プレビュー範囲
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 範囲内（境界を含む）の場合は true
 */
function inBounds(b: PreviewBounds, x: number, y: number): boolean {
  return x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY;
}

/**
 * マップエディタの状態管理・Undo/Redo・3D簡易プレビュー・I/O・別タブプレビュー連携ストア
 */
export class MapEditorStore {
  private project: MapProject;
  private readonly undoStack: EditorCommand[] = [];
  private readonly redoStack: EditorCommand[] = [];
  private dragSnapshot: MapProject | null = null;

  /**
   * 初期プロジェクトを複製して保持する
   * @param initialProject 編集開始時のプロジェクト
   */
  constructor(initialProject: MapProject) {
    this.project = structuredClone(initialProject);
  }

  /**
   * 現在のプロジェクトを返す
   * @returns 編集中プロジェクト
   */
  getProject(): MapProject {
    return this.project;
  }

  /**
   * ドラッグ操作の開始時点を記録し、以降の一時更新を 1 回の Undo 単位にまとめる
   */
  beginDragTransaction(): void {
    this.dragSnapshot = structuredClone(this.project);
  }

  /**
   * Undo 履歴に積まずにプロジェクトを更新する（ドラッグ中のプレビュー用）
   * @param updater 現在のプロジェクトから更新後を返す関数
   */
  applyTransient(updater: (project: MapProject) => MapProject): void {
    this.project = updater(this.project);
  }

  /**
   * ドラッグ開始時点との差分を 1 件の Undo コマンドとして確定する
   * @returns 変更があり履歴に積んだ場合は true
   */
  commitDragTransaction(): boolean {
    if (!this.dragSnapshot) return false;
    const before = this.dragSnapshot;
    const after = structuredClone(this.project);
    this.dragSnapshot = null;
    if (JSON.stringify(before) === JSON.stringify(after)) return false;
    this.undoStack.push({
      /**
       * ドラッグ後の状態へ進める
       * @returns ドラッグ後のプロジェクト
       */
      execute: () => structuredClone(after),
      /**
       * ドラッグ前の状態へ戻す
       * @returns ドラッグ前のプロジェクト
       */
      undo: () => structuredClone(before),
    });
    this.redoStack.length = 0;
    return true;
  }

  /**
   * ドラッグ操作中かを返す
   * @returns ドラッグトランザクション中の場合は true
   */
  isInDragTransaction(): boolean {
    return this.dragSnapshot !== null;
  }

  /**
   * コマンドを適用して Undo 履歴に積み、Redo 履歴を破棄する
   * @param cmd 適用する編集コマンド
   */
  applyCommand(cmd: EditorCommand): void {
    this.project = cmd.execute(this.project);
    this.undoStack.push(cmd);
    this.redoStack.length = 0;
  }

  /**
   * 直前のコマンドを取り消す
   * @returns 取り消した場合は true
   */
  undo(): boolean {
    const cmd = this.undoStack.pop();
    if (!cmd) return false;
    this.project = cmd.undo(this.project);
    this.redoStack.push(cmd);
    return true;
  }

  /**
   * 取り消したコマンドをやり直す
   * @returns やり直した場合は true
   */
  redo(): boolean {
    const cmd = this.redoStack.pop();
    if (!cmd) return false;
    this.project = cmd.execute(this.project);
    this.undoStack.push(cmd);
    return true;
  }

  /**
   * カメラ周辺 3x3 チャンクの 3D 簡易プレビューデータ（カラーボックス＋簡易道路リボン）を生成する
   * @param centerCx 中心チャンク X
   * @param centerCy 中心チャンク Y
   * @param manifest アセットマニフェスト（寸法・色の参照元）
   * @returns 地形頂点・ボックス・道路リボン
   */
  buildSimple3DPreview(centerCx: number, centerCy: number, manifest: AssetManifest): Simple3DPreviewSceneData {
    const chunks = this.buildPreviewChunks(centerCx, centerCy);
    const bounds: PreviewBounds = {
      minX: (centerCx - 1) * CHUNK_METERS,
      maxX: (centerCx + 2) * CHUNK_METERS,
      minY: (centerCy - 1) * CHUNK_METERS,
      maxY: (centerCy + 2) * CHUNK_METERS,
    };
    const boxes = [
      // 共通ドメイン resolveWorldObjects による統一オブジェクト出力
      ...this.buildObjectBoxes(bounds, manifest),
      // 周辺 3x3 チャンク内の自動配置ビル (placeChunkBlocks)
      ...this.buildAutoBuildingBoxes(chunks, manifest),
    ];
    return { chunks, boxes, roadRibbons: this.buildRoadRibbons(bounds) };
  }

  /**
   * 処理名: 地面標高取得
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 地形セルがあればその標高、無ければ 0
   */
  private groundZ(x: number, y: number): number {
    return this.project.terrainCells.length > 0
      ? getProjectTerrainSurface(this.project).evaluate(x, y).z
      : 0;
  }

  /**
   * 処理名: プレビュー対象チャンクの地形メッシュ生成
   * @param centerCx 中心チャンク X
   * @param centerCy 中心チャンク Y
   * @returns マップ内に収まる周辺 3x3 チャンクの地形頂点
   */
  private buildPreviewChunks(centerCx: number, centerCy: number): Simple3DPreviewSceneData['chunks'] {
    const chunks: Simple3DPreviewSceneData['chunks'] = [];
    const { chunksX, chunksY } = this.project.spec;
    for (let cy = Math.max(0, centerCy - 1); cy <= Math.min(chunksY - 1, centerCy + 1); cy++) {
      for (let cx = Math.max(0, centerCx - 1); cx <= Math.min(chunksX - 1, centerCx + 1); cx++) {
        chunks.push({ cx, cy, terrainVertices: buildTerrainChunkMeshVertices(
            this.project,
            cx,
            cy,
            this.project.terrainCells.length > 0 ? getProjectTerrainSurface(this.project) : undefined,
          ) });
      }
    }
    return chunks;
  }

  /**
   * 処理名: 道路リボン生成
   *
   * 処理概要:
   * 端点のどちらかが範囲内にあるエッジの中心線を、ノード高と地面の高い方へ沿わせたリボンにする
   *
   * 実装理由:
   * 中心線は道路メッシュと同じ共通ドメイン関数で評価し、プレビューと実ゲームの形状を一致させるため
   * @param bounds プレビュー範囲
   * @returns 道路リボン
   */
  private buildRoadRibbons(bounds: PreviewBounds): Simple3DPreviewSceneData['roadRibbons'] {
    const nodeMap = new Map(this.project.nodes.map((n) => [n.id, n]));
    const ribbons: Simple3DPreviewSceneData['roadRibbons'] = [];
    for (const edge of this.project.edges) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b || !(inBounds(bounds, a.x, a.y) || inBounds(bounds, b.x, b.y))) continue;
      const centerline = evaluateEdgeCenterline(edge, a, b);
      const points = centerline.map(([px, py], i): [number, number, number] => {
        const t = centerline.length > 1 ? i / (centerline.length - 1) : 0;
        return [px, py, Math.max(a.z + (b.z - a.z) * t, this.groundZ(px, py))];
      });
      ribbons.push({ points, width: ROAD_WIDTH_METERS[edge.roadProfile] });
    }
    return ribbons;
  }

  /**
   * 処理名: 配置オブジェクトのボックス化
   * @param bounds プレビュー範囲
   * @param manifest アセットマニフェスト
   * @returns 範囲内オブジェクトの小物・施設・アイテム・その他アセットボックス
   */
  private buildObjectBoxes(bounds: PreviewBounds, manifest: AssetManifest): PreviewBox[] {
    return resolveWorldObjects(this.project)
      .filter((obj) => inBounds(bounds, obj.x, obj.y))
      .map((obj) => {
        const z = obj.heightMode === 'manual' ? obj.z : this.groundZ(obj.x, obj.y);
        if (obj.kind === 'other_asset' && obj.assetId) {
          const item = manifest.items[obj.assetId];
          if (!item) {
            throw new Error(`Asset not found in manifest: ${obj.assetId}`);
          }
          return {
            x: obj.x,
            y: obj.y,
            z,
            w: item.boundsMeters[0],
            h: item.boundsMeters[1],
            d: item.boundsMeters[2],
            color: item.previewColor,
            kind: 'building' as const,
          };
        }
        const isFacility = obj.kind === 'paint_shop' || obj.kind === 'crusher';
        return {
          x: obj.x,
          y: obj.y,
          z,
          w: isFacility ? 8.0 : 1.6,
          h: isFacility ? 5.0 : 2.4,
          d: isFacility ? 8.0 : 1.6,
          color: OBJECT_KIND_META[obj.kind].color,
          kind: obj.kind.startsWith('pickup') ? ('pickup' as const) : ('prop' as const),
        };
      });
  }

  /**
   * 処理名: 自動配置ビルのボックス化
   * @param chunks プレビュー対象チャンク
   * @param manifest アセットマニフェスト（building* を最大 12 件まで候補にする）
   * @returns 自動配置された建物ボックス
   */
  private buildAutoBuildingBoxes(chunks: Simple3DPreviewSceneData['chunks'], manifest: AssetManifest): PreviewBox[] {
    const bldgPool: BlueprintSlot[] = Object.values(manifest.items)
      .filter((item) => item.assetId.startsWith('building'))
      .slice(0, 12)
      .map((item) => ({
        assetId: item.assetId,
        weight: 1,
        span: item.spanBlocks,
        alignToRoad: Boolean(item.alignToRoad),
      }));
    if (bldgPool.length === 0) return [];
    const boxes: PreviewBox[] = [];
    for (const c of chunks) {
      for (const b of placeChunkBlocks(this.project, c.cx, c.cy, bldgPool)) {
        const item = manifest.items[b.assetId];
        if (!item) continue;
        const bx = c.cx * CHUNK_METERS + (b.bx + 0.5) * PLACEMENT_BLOCK_METERS;
        const by = c.cy * CHUNK_METERS + (b.by + 0.5) * PLACEMENT_BLOCK_METERS;
        boxes.push({
          x: bx,
          y: by,
          z: this.groundZ(bx, by),
          w: item.boundsMeters[0],
          h: item.boundsMeters[1],
          d: item.boundsMeters[2],
          color: item.previewColor,
          kind: 'building',
        });
      }
    }
    return boxes;
  }

  /**
   * プロジェクトを整形 JSON にする
   * @returns JSON 文字列
   */
  exportJson(): string {
    return JSON.stringify(this.project, null, 2);
  }

  /**
   * 事前計算メタデータ（オブジェクト標高・道路線分・水域セル）を付与して整形 JSON にする
   * @returns 事前計算済み JSON 文字列
   */
  exportPrecompiledJson(): string {
    return JSON.stringify(precomputeMapProject(this.project), null, 2);
  }

  /**
   * JSON を MapProject として読み込み、必須フィールドの型を検証する
   * @param raw JSON 文字列
   * @returns 読み込んだプロジェクト（形式が不正な場合は例外）
   */
  static importJson(raw: string): MapProject {
    const parsed = JSON.parse(raw) as Partial<MapProject>;
    if (
      typeof parsed.version !== 'string' ||
      !parsed.spec ||
      typeof parsed.spec.chunksX !== 'number' ||
      typeof parsed.spec.chunksY !== 'number' ||
      typeof parsed.spec.seed !== 'number' ||
      !Array.isArray(parsed.nodes) ||
      !Array.isArray(parsed.edges)
    ) {
      throw new Error('Invalid MapProject JSON format');
    }
    return parsed as MapProject;
  }

  /**
   * 編集中プロジェクトを IndexedDB のドラフトとして保存する
   * @param dbName データベース名
   */
  async saveDraftToIndexedDb(dbName = 'map-editor-drafts'): Promise<void> {
    const db = await openDraftDb(dbName);
    try {
      const store = db.transaction(DRAFT_STORE_NAME, 'readwrite').objectStore(DRAFT_STORE_NAME);
      await requestToPromise(store.put(structuredClone(this.project), DRAFT_KEY), 'Failed to save draft');
    } finally {
      db.close();
    }
  }

  /**
   * IndexedDB に保存したドラフトを読み込む
   * @param dbName データベース名
   * @returns 保存済みプロジェクト（無い場合は null）
   */
  static async loadDraftFromIndexedDb(dbName = 'map-editor-drafts'): Promise<MapProject | null> {
    const db = await openDraftDb(dbName);
    try {
      const store = db.transaction(DRAFT_STORE_NAME, 'readonly').objectStore(DRAFT_STORE_NAME);
      const result = await requestToPromise(store.get(DRAFT_KEY), 'Failed to load draft');
      return (result as MapProject | undefined) ?? null;
    } finally {
      db.close();
    }
  }

  /**
   * 別タブの実ゲームプレビューへ現在のプロジェクトと注視チャンクを送信する
   * @param channelName BroadcastChannel 名
   * @param focusCx 注視チャンク X
   * @param focusCy 注視チャンク Y
   */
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
