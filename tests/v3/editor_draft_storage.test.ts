import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import {
  loadEditorDraftFromIndexedDb,
  receiveEditorPreviewSync,
  saveEditorDraftToIndexedDb,
} from '../../src/map/V3RuntimeBridge';

/** 偽 IndexedDB のリクエスト */
interface FakeRequest {
  result?: unknown;
  error?: unknown;
  onsuccess?: () => void;
  onerror?: () => void;
  onupgradeneeded?: () => void;
}

/** 失敗させる操作と、そのとき返すエラー（null は error 無しの失敗） */
type Failure = { op: 'open' | 'put' | 'get'; error: Error | null };

/**
 * 呼び出しを記録する偽 IndexedDB を作り、グローバルへ差し込む
 * @param failure 失敗させる操作
 * @returns 記録内容
 */
function installFakeIndexedDb(failure?: Failure) {
  const stores = new Set<string>();
  const data = new Map<string, unknown>();
  const log = { opened: [] as unknown[], created: [] as string[], transactions: [] as unknown[], keys: [] as string[] };
  let closed = 0;

  /**
   * リクエストを非同期に成功・失敗させる
   * @param op 操作名
   * @param result 成功時の結果
   * @param before 成功・失敗の前に呼ぶ処理
   * @returns リクエスト
   */
  const respond = (op: Failure['op'], result: unknown, before?: (req: FakeRequest) => void): FakeRequest => {
    const req: FakeRequest = { result };
    queueMicrotask(() => {
      before?.(req);
      if (failure?.op === op) {
        req.error = failure.error;
        req.onerror?.();
      } else {
        req.onsuccess?.();
      }
    });
    return req;
  };

  const db = {
    objectStoreNames: {
      /**
       * @param name ストア名
       * @returns 作成済みなら true
       */
      contains: (name: string) => stores.has(name),
    },
    /**
     * ストアを作る
     * @param name ストア名
     */
    createObjectStore(name: string) {
      stores.add(name);
      log.created.push(name);
    },
    /**
     * トランザクションを開く
     * @param name ストア名
     * @param mode モード
     * @returns objectStore を持つトランザクション
     */
    transaction(name: string, mode: string) {
      log.transactions.push([name, mode]);
      return {
        /**
         * @param storeName ストア名
         * @returns put / get を持つストア
         */
        objectStore: (storeName: string) => {
          log.transactions.push(storeName);
          return {
            /**
             * @param value 保存値
             * @param key キー
             * @returns リクエスト
             */
            put: (value: unknown, key: string) => {
              log.keys.push(key);
              data.set(key, value);
              return respond('put', undefined);
            },
            /**
             * @param key キー
             * @returns リクエスト
             */
            get: (key: string) => {
              log.keys.push(key);
              return respond('get', data.get(key));
            },
          };
        },
      };
    },
    /** 閉じた回数を数える */
    close() {
      closed++;
    },
  };

  vi.stubGlobal('indexedDB', {
    /**
     * @param name DB 名
     * @param version バージョン
     * @returns 開くリクエスト
     */
    open(name: string, version: number) {
      log.opened.push([name, version]);
      return respond('open', db, (req) => req.onupgradeneeded?.());
    },
  });
  /** @returns DB を閉じた回数 */
  const closedCount = (): number => closed;
  return { log, data, closedCount };
}

/**
 * 最小のプロジェクト
 * @param name 表示名
 * @returns MapProject
 */
function draft(name: string): MapProject {
  return { version: '3.0.0', spec: { name }, nodes: [], edges: [] } as unknown as MapProject;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('エディタドラフトの IndexedDB 保存・読込', () => {
  it('既定 DB の drafts ストアへ複製を保存し、読み戻す（ストアは初回だけ作り、毎回閉じる）', async () => {
    const fake = installFakeIndexedDb();
    const project = draft('v1');
    await saveEditorDraftToIndexedDb(project);
    project.spec.name = 'edited-after-save';
    const loaded = await loadEditorDraftFromIndexedDb();

    expect(loaded?.spec.name).toBe('v1');
    expect(fake.log.opened).toEqual([
      ['map-editor-drafts', 1],
      ['map-editor-drafts', 1],
    ]);
    expect(fake.log.created).toEqual(['drafts']);
    expect(fake.log.transactions).toEqual([['drafts', 'readwrite'], 'drafts', ['drafts', 'readonly'], 'drafts']);
    expect(fake.log.keys).toEqual(['current_project', 'current_project']);
    expect(fake.closedCount()).toBe(2);
  });

  it('保存が無ければ null を返す', async () => {
    installFakeIndexedDb();
    await expect(loadEditorDraftFromIndexedDb('other-db')).resolves.toBeNull();
  });

  it('保存失敗はリクエストのエラーで棄却し、DB を閉じる', async () => {
    const quota = new Error('quota exceeded');
    const fake = installFakeIndexedDb({ op: 'put', error: quota });
    await expect(saveEditorDraftToIndexedDb(draft('x'), 'db')).rejects.toBe(quota);
    expect(fake.closedCount()).toBe(1);
  });

  it.each([
    ['put', () => saveEditorDraftToIndexedDb(draft('x'), 'db'), 'Failed to save draft'],
    ['get', () => loadEditorDraftFromIndexedDb('db'), 'Failed to load draft'],
    ['open', () => loadEditorDraftFromIndexedDb('db'), 'Failed to open IndexedDB'],
  ] as const)('%s がエラー無しで失敗したら既定メッセージで棄却する', async (op, run, message) => {
    const fake = installFakeIndexedDb({ op, error: null });
    await expect(run()).rejects.toThrow(message);
    expect(fake.closedCount()).toBe(op === 'open' ? 0 : 1);
  });

  it('IndexedDB が無い環境では明示的なエラーにする', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(loadEditorDraftFromIndexedDb()).rejects.toThrow('IndexedDB is not available in this environment');
  });
});

describe('エディタプレビュー同期の受信', () => {
  it('BroadcastChannel が無い環境では明示的なエラーにする', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    expect(() => receiveEditorPreviewSync('ch', () => {})).toThrow(
      'BroadcastChannel is not available in this environment',
    );
  });

  it('返した停止関数でチャンネルを閉じる', () => {
    const closed: string[] = [];
    /** 閉じたチャンネル名を記録する BroadcastChannel スタブ */
    class RecordingChannel {
      onmessage: ((ev: MessageEvent) => void) | null = null;
      /** @param name チャンネル名 */
      constructor(readonly name: string) {}
      /** 閉じたことを記録する */
      close() {
        closed.push(this.name);
      }
    }
    vi.stubGlobal('BroadcastChannel', RecordingChannel);
    const stop = receiveEditorPreviewSync('preview-ch', () => {});
    expect(closed).toEqual([]);
    stop();
    expect(closed).toEqual(['preview-ch']);
  });
});
