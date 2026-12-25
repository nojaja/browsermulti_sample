/**
 * マップエディタとゲームプレビューの受け渡し（BroadcastChannel・IndexedDB の下書き）
 */
import type { MapProject } from '../../domain/schema/mapSchema';

/**
 * 別タブのマップエディタから BroadcastChannel 経由でプレビュー更新を受信する
 * @param channelName チャンネル名
 * @param onUpdate 更新を受け取ったときの処理
 * @returns 受信を止める関数
 */
export function receiveEditorPreviewSync(
  channelName: string,
  onUpdate: (payload: {
    project: MapProject;
    focusCx: number;
    focusCy: number;
    focusX?: number;
    focusY?: number;
  }) => void,
): () => void {
  if (typeof BroadcastChannel === 'undefined') {
    throw new Error('BroadcastChannel is not available in this environment');
  }
  const channel = new BroadcastChannel(channelName);
  /**
   * エディタからのメッセージのうち MAP_PREVIEW_UPDATE だけを通知する
   * @param event メッセージ
   */
  channel.onmessage = (event: MessageEvent) => {
    const data = event.data as
      | { type?: string; project?: MapProject; focusCx?: number; focusCy?: number; focusX?: number; focusY?: number }
      | undefined;
    if (data?.type === 'MAP_PREVIEW_UPDATE' && data.project) {
      // focusX / focusY はワールド座標の注目点（撮影スクリプト用。エディタはチャンク座標だけを送る）
      onUpdate({
        project: data.project,
        focusCx: data.focusCx ?? 0,
        focusCy: data.focusCy ?? 0,
        focusX: data.focusX,
        focusY: data.focusY,
      });
    }
  };
  return () => {
    channel.close();
  };
}

const DRAFT_STORE_NAME = 'drafts';

const DRAFT_KEY = 'current_project';

/**
 * IndexedDB リクエストの Promise 化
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
 * ドラフト保存用 IndexedDB を開き、ストアが無ければ作成する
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
 * 編集中プロジェクトを IndexedDB のドラフトとして保存する
 * @param project 保存するマッププロジェクト
 * @param dbName データベース名
 */
export async function saveEditorDraftToIndexedDb(project: MapProject, dbName = 'map-editor-drafts'): Promise<void> {
  const db = await openDraftDb(dbName);
  try {
    const store = db.transaction(DRAFT_STORE_NAME, 'readwrite').objectStore(DRAFT_STORE_NAME);
    await requestToPromise(store.put(structuredClone(project), DRAFT_KEY), 'Failed to save draft');
  } finally {
    db.close();
  }
}

/**
 * IndexedDB に保存したエディタドラフトを読み込む
 * @param dbName データベース名
 * @returns 保存済みプロジェクト（無い場合は null）
 */
export async function loadEditorDraftFromIndexedDb(dbName = 'map-editor-drafts'): Promise<MapProject | null> {
  const db = await openDraftDb(dbName);
  try {
    const store = db.transaction(DRAFT_STORE_NAME, 'readonly').objectStore(DRAFT_STORE_NAME);
    const result = await requestToPromise(store.get(DRAFT_KEY), 'Failed to load draft');
    return (result as MapProject | undefined) ?? null;
  } finally {
    db.close();
  }
}
