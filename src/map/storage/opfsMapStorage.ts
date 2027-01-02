import {
  assembleMapProjectFromV4,
  formatV4ChunkKey,
  splitMapProjectToV4,
  type V4MapChunkData,
  type V4MapMeta,
} from '../../domain/map/v4ChunkArchive';
import { CHUNK_METERS, type MapProject } from '../../domain/schema/mapSchema';
import { packV4PartsTarGz, unpackV4MapTarGz } from './v4TarGz';

/** OPFS 内のマップ保存スコープ（`cache`: 配信・P2P展開用 / `custom`: エディタ保存用） */
export type OpfsMapScope = 'cache' | 'custom';

/** OPFS に保存されたマップの概要情報 */
export interface OpfsMapSummary {
  id: string;
  name: string;
  description: string;
  chunksX: number;
  chunksY: number;
  seed: number;
  hasCircularTrain: boolean;
  updatedAt: number;
  scope: OpfsMapScope;
}

/** OPFS およびテスト用メモリ FS を統一的に扱うアダプタインターフェース */
export interface V4MapFsAdapter {
  readFile(relPath: string): Promise<Uint8Array | null>;
  writeFile(relPath: string, data: Uint8Array): Promise<void>;
  listSubDirs(relDir: string): Promise<string[]>;
  deleteDir(relDir: string): Promise<void>;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/** 同時に書き込むチャンクの数 */
const WRITE_BATCH_SIZE = 16;

/**
 * フォルダの中のパスに付く接頭辞
 * @param relDir フォルダ
 * @returns 末尾が / のパス
 */
function dirPrefix(relDir: string): string {
  return relDir.endsWith('/') ? relDir : `${relDir}/`;
}

/**
 * テスト環境および OPFS 非対応環境向けのインメモリ FS アダプタ
 */
export class InMemoryMapFsAdapter implements V4MapFsAdapter {
  private readonly files = new Map<string, Uint8Array>();

  /** @inheritdoc */
  async readFile(relPath: string): Promise<Uint8Array | null> {
    const buf = this.files.get(relPath);
    return buf ? new Uint8Array(buf) : null;
  }

  /** @inheritdoc */
  async writeFile(relPath: string, data: Uint8Array): Promise<void> {
    this.files.set(relPath, new Uint8Array(data));
  }

  /** @inheritdoc */
  async listSubDirs(relDir: string): Promise<string[]> {
    const prefix = dirPrefix(relDir);
    const inside = [...this.files.keys()].filter((key) => key.startsWith(prefix));
    // 直下のファイル（区切りが無いもの）は含めない
    const dirs = inside.map((key) => key.slice(prefix.length).split('/')).filter((parts) => parts.length > 1);
    return [...new Set(dirs.map(([name]) => name))].sort();
  }

  /** @inheritdoc */
  async deleteDir(relDir: string): Promise<void> {
    const prefix = dirPrefix(relDir);
    for (const key of [...this.files.keys()].filter((path) => path.startsWith(prefix))) this.files.delete(key);
  }
}

interface OpfsHandleLike {
  kind: 'file' | 'directory';
  name: string;
}

interface OpfsFileHandleLike extends OpfsHandleLike {
  getFile(): Promise<{ arrayBuffer(): Promise<ArrayBuffer> }>;
  createWritable(): Promise<{ write(data: Uint8Array): Promise<void>; close(): Promise<void> }>;
}

interface OpfsDirectoryHandleLike extends OpfsHandleLike {
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<OpfsDirectoryHandleLike>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<OpfsFileHandleLike>;
  removeEntry(name: string, options?: { recursive?: boolean }): Promise<void>;
  values(): AsyncIterableIterator<OpfsHandleLike>;
}

/**
 * ブラウザの保存領域を返す
 * @returns 保存領域（無い環境では undefined）
 */
function browserStorage(): { getDirectory?: () => Promise<OpfsDirectoryHandleLike> } | undefined {
  const nav = globalThis.navigator as unknown as { storage?: ReturnType<typeof browserStorage> } | undefined;
  return nav?.storage;
}

/**
 * ブラウザ標準の OPFS (`navigator.storage.getDirectory()`) を利用するアダプタ
 */
class BrowserOpfsMapFsAdapter implements V4MapFsAdapter {
  private rootPromise: Promise<OpfsDirectoryHandleLike> | null = null;

  /**
   * OPFS ルートディレクトリハンドルを取得する
   * @returns ルートディレクトリハンドル
   */
  private getRoot(): Promise<OpfsDirectoryHandleLike> {
    this.rootPromise ??= browserStorage()?.getDirectory?.() ?? null;
    return this.rootPromise ?? Promise.reject(new Error('OPFS is not supported in this environment'));
  }

  /**
   * パス配列からディレクトリハンドルを解決する
   * @param segments パス要素配列
   * @param create 未存在時に作成するか
   * @returns ディレクトリハンドル（失敗時 null）
   */
  private async resolveDir(segments: readonly string[], create: boolean): Promise<OpfsDirectoryHandleLike | null> {
    let dir = await this.getRoot();
    for (const seg of segments) {
      try {
        dir = await dir.getDirectoryHandle(seg, { create });
      } catch {
        return null;
      }
    }
    return dir;
  }

  /** @inheritdoc */
  async readFile(relPath: string): Promise<Uint8Array | null> {
    const parts = relPath.split('/').filter(Boolean);
    const fileName = parts.pop();
    if (!fileName) return null;
    const dir = await this.resolveDir(parts, false);
    if (!dir) return null;
    try {
      const fh = await dir.getFileHandle(fileName, { create: false });
      const file = await fh.getFile();
      return new Uint8Array(await file.arrayBuffer());
    } catch {
      return null;
    }
  }

  /** @inheritdoc */
  async writeFile(relPath: string, data: Uint8Array): Promise<void> {
    const parts = relPath.split('/').filter(Boolean);
    const fileName = parts.pop();
    if (!fileName) throw new Error(`Invalid OPFS file path: ${relPath}`);
    const dir = await this.resolveDir(parts, true);
    if (!dir) throw new Error(`Failed to resolve OPFS directory for ${relPath}`);
    const fh = await dir.getFileHandle(fileName, { create: true });
    const writable = await fh.createWritable();
    await writable.write(data);
    await writable.close();
  }

  /** @inheritdoc */
  async listSubDirs(relDir: string): Promise<string[]> {
    const parts = relDir.split('/').filter(Boolean);
    const dir = await this.resolveDir(parts, false);
    if (!dir) return [];
    const names: string[] = [];
    for await (const entry of dir.values()) {
      if (entry.kind === 'directory') {
        names.push(entry.name);
      }
    }
    return names.sort();
  }

  /** @inheritdoc */
  async deleteDir(relDir: string): Promise<void> {
    const parts = relDir.split('/').filter(Boolean);
    const targetName = parts.pop();
    if (!targetName) return;
    const parent = await this.resolveDir(parts, false);
    if (!parent) return;
    try {
      await parent.removeEntry(targetName, { recursive: true });
    } catch {
      // 未存在時は無視
    }
  }
}

let customAdapter: V4MapFsAdapter | null = null;
const fallbackMemoryAdapter = new InMemoryMapFsAdapter();
const browserAdapter = new BrowserOpfsMapFsAdapter();

/**
 * 現在の実行環境に応じた OPFS ストレージアダプタを返す
 * @returns V4MapFsAdapter インスタンス
 */
export function getV4MapStorageAdapter(): V4MapFsAdapter {
  if (customAdapter) return customAdapter;
  return browserStorage()?.getDirectory ? browserAdapter : fallbackMemoryAdapter;
}

/**
 * テスト用にストレージアダプタを差し替える
 * @param adapter 差し替えるアダプタ
 */
export function setV4MapStorageAdapter(adapter: V4MapFsAdapter): void {
  customAdapter = adapter;
}

/**
 * ストレージアダプタの差し替えを解除して既定へ戻す
 */
export function resetV4MapStorageAdapter(): void {
  customAdapter = null;
}

/**
 * スコープに対応するベースディレクトリ名を返す
 * @param scope 保存スコープ
 * @returns ディレクトリ名
 */
function scopeBaseDir(scope: OpfsMapScope): string {
  return scope === 'custom' ? 'maps_custom' : 'maps_cache';
}

/**
 * マップ ID に対応する OPFS ディレクトリパスを返す
 * @param mapId マップ ID
 * @param scope 保存スコープ
 * @returns ディレクトリパス
 */
function mapBaseDir(mapId: string, scope: OpfsMapScope): string {
  return `${scopeBaseDir(scope)}/${mapId}`;
}

/**
 * メタデータとチャンク配列を OPFS へ書き込む
 * @param mapId マップ ID
 * @param meta v4 メタデータ
 * @param chunks チャンクデータ配列
 * @param scope 保存スコープ
 * @param onProgress 進捗コールバック
 * @returns 書き込んだメタデータ
 */
async function writeV4PartsToOpfs(
  mapId: string,
  meta: V4MapMeta,
  chunks: readonly V4MapChunkData[],
  scope: OpfsMapScope,
  onProgress?: (done: number, total: number) => void,
): Promise<V4MapMeta> {
  const fs = getV4MapStorageAdapter();
  const base = mapBaseDir(mapId, scope);
  await fs.writeFile(`${base}/meta.json`, textEncoder.encode(JSON.stringify(meta)));
  const batches = Array.from({ length: Math.ceil(chunks.length / WRITE_BATCH_SIZE) }, (_, i) =>
    chunks.slice(i * WRITE_BATCH_SIZE, (i + 1) * WRITE_BATCH_SIZE),
  );
  let done = 0;
  for (const batch of batches) {
    await Promise.all(
      batch.map((chunk) =>
        fs.writeFile(
          `${base}/chunks/${formatV4ChunkKey(chunk.cx, chunk.cy)}.json`,
          textEncoder.encode(JSON.stringify(chunk)),
        ),
      ),
    );
    done += batch.length;
    onProgress?.(done, chunks.length);
  }
  return meta;
}

/**
 * tar.gz バイナリを解凍し、OPFS へチャンク単位のファイルとして配置する
 * @param mapId マップ ID
 * @param tarGzBytes tar.gz バイト列
 * @param scope 保存先スコープ（既定 `'cache'`）
 * @param onProgress 進捗コールバック (完了チャンク数, 全チャンク数)
 * @param fallbackHash meta.json に hash が無い場合に付与するコンテンツハッシュ
 * @returns 解凍・配置されたメタデータ
 */
export async function extractTarGzToOpfs(
  mapId: string,
  tarGzBytes: Uint8Array,
  scope: OpfsMapScope = 'cache',
  onProgress?: (done: number, total: number) => void,
  fallbackHash?: string,
): Promise<V4MapMeta> {
  const { meta, chunks } = unpackV4MapTarGz(tarGzBytes);
  const hash = meta.hash ?? fallbackHash;
  const normalizedMeta: V4MapMeta = {
    ...meta,
    ...(hash ? { hash } : {}),
    id: mapId,
    spec: { ...meta.spec, id: mapId },
  };
  return writeV4PartsToOpfs(mapId, normalizedMeta, chunks, scope, onProgress);
}

/**
 * MapProject をチャンク単位へ分割して OPFS に保存する
 * @param project 保存するマッププロジェクト
 * @param scope 保存先スコープ（既定 `'custom'`）
 * @returns 保存されたメタデータ
 */
export async function saveProjectToOpfs(project: MapProject, scope: OpfsMapScope = 'custom'): Promise<V4MapMeta> {
  const { meta, chunks } = splitMapProjectToV4(project);
  return writeV4PartsToOpfs(meta.id, meta, chunks, scope);
}

/**
 * 保存した JSON を読み込む
 * @param path ファイルのパス
 * @returns 内容（ファイルが無ければ null）
 */
async function readJson<T>(path: string): Promise<T | null> {
  const bytes = await getV4MapStorageAdapter().readFile(path);
  return bytes ? (JSON.parse(textDecoder.decode(bytes)) as T) : null;
}

/**
 * OPFS からマップのメタデータ (`meta.json`) のみを読み込む
 * @param mapId マップ ID
 * @param scope 参照先スコープ
 * @returns メタデータ（存在しない場合は null）
 */
export async function loadV4MetaFromOpfs(mapId: string, scope: OpfsMapScope = 'cache'): Promise<V4MapMeta | null> {
  return readJson<V4MapMeta>(`${mapBaseDir(mapId, scope)}/meta.json`);
}

/**
 * OPFS から指定チャンク1件を読み込む
 * @param mapId マップ ID
 * @param cx チャンク X 座標
 * @param cy チャンク Y 座標
 * @param scope 参照先スコープ
 * @returns チャンクデータ（存在しない場合は null）
 */
export async function loadV4ChunkFromOpfs(
  mapId: string,
  cx: number,
  cy: number,
  scope: OpfsMapScope = 'cache',
): Promise<V4MapChunkData | null> {
  return readJson<V4MapChunkData>(`${mapBaseDir(mapId, scope)}/chunks/${formatV4ChunkKey(cx, cy)}.json`);
}

/**
 * マップの 1 軸で、中心から半径までに掛かるチャンクの番号
 * @param count その軸のチャンク数
 * @param center 中心 [m]
 * @param radius 半径 [m]
 * @returns チャンクの番号
 */
function chunkIndicesInRange(count: number, center: number, radius: number): number[] {
  const first = Math.floor((center - radius) / CHUNK_METERS);
  const last = Math.floor((center + radius) / CHUNK_METERS);
  return Array.from({ length: count }, (_, i) => i).filter((i) => i >= first && i <= last);
}

/**
 * 列と行の組み合わせのチャンクを OPFS から読み込む（行ごと。保存されていないチャンクは除く）
 * @param mapId マップ ID
 * @param columns チャンク X の番号
 * @param rows チャンク Y の番号
 * @param scope 参照先スコープ
 * @returns チャンクデータ配列
 */
async function loadChunkGrid(
  mapId: string,
  columns: readonly number[],
  rows: readonly number[],
  scope: OpfsMapScope,
): Promise<V4MapChunkData[]> {
  const loaded = await Promise.all(
    rows.flatMap((cy) => columns.map((cx) => loadV4ChunkFromOpfs(mapId, cx, cy, scope))),
  );
  return loaded.filter((chunk): chunk is V4MapChunkData => chunk !== null);
}

/**
 * 指定座標と半径の規定範囲に含まれるチャンクのみを OPFS から読み込む
 * @param mapId マップ ID
 * @param centerX 中心 X 座標 (m)
 * @param centerY 中心 Y 座標 (m)
 * @param radiusMeters ロード半径 (m)
 * @param scope 参照先スコープ
 * @returns メタデータと範囲内チャンク配列（未存在時は null）
 */
export async function loadV4ChunksInRangeFromOpfs(
  mapId: string,
  centerX: number,
  centerY: number,
  radiusMeters: number,
  scope: OpfsMapScope = 'cache',
): Promise<{ meta: V4MapMeta; chunks: V4MapChunkData[] } | null> {
  const meta = await loadV4MetaFromOpfs(mapId, scope);
  if (!meta) return null;

  const { chunksX, chunksY } = meta.spec;
  const columns = chunkIndicesInRange(chunksX, centerX, radiusMeters);
  const rows = chunkIndicesInRange(chunksY, centerY, radiusMeters);
  return { meta, chunks: await loadChunkGrid(mapId, columns, rows, scope) };
}

/**
 * 指定メタデータの全チャンクを OPFS から読み込む
 * @param mapId マップ ID
 * @param meta v4 メタデータ
 * @param scope 参照先スコープ
 * @returns チャンクデータ配列
 */
function loadAllChunksFromOpfs(mapId: string, meta: V4MapMeta, scope: OpfsMapScope): Promise<V4MapChunkData[]> {
  const [columns, rows] = [meta.spec.chunksX, meta.spec.chunksY].map((n) => Array.from({ length: n }, (_, i) => i));
  return loadChunkGrid(mapId, columns, rows, scope);
}

/**
 * OPFS から全チャンクを読み込み、単一の MapProject として復元する
 * @param mapId マップ ID
 * @param scope 参照先スコープ
 * @returns 復元された MapProject（未存在時は null）
 */
export async function loadFullProjectFromOpfs(
  mapId: string,
  scope: OpfsMapScope = 'custom',
): Promise<MapProject | null> {
  const meta = await loadV4MetaFromOpfs(mapId, scope);
  if (!meta) return null;
  const chunks = await loadAllChunksFromOpfs(mapId, meta, scope);
  return assembleMapProjectFromV4(meta, chunks);
}

/**
 * OPFS に保存されたマップを tar.gz バイナリへパックする（P2P 配布用）
 * @param mapId マップ ID
 * @param scope 参照先スコープ（省略時は custom -> cache の順に探索）
 * @returns tar.gz バイト列（未存在時は null）
 */
export async function packOpfsMapAsTarGz(mapId: string, scope?: OpfsMapScope): Promise<Uint8Array | null> {
  const scopes: OpfsMapScope[] = scope ? [scope] : ['custom', 'cache'];
  for (const s of scopes) {
    const meta = await loadV4MetaFromOpfs(mapId, s);
    if (!meta) continue;
    const chunks = await loadAllChunksFromOpfs(mapId, meta, s);
    return packV4PartsTarGz(meta, chunks);
  }
  return null;
}

/**
 * OPFS に保存されているマップの一覧を取得する
 * @param scope 参照先スコープ（既定 `'custom'`）
 * @returns マップ概要配列（更新日時降順）
 */
export async function listOpfsMaps(scope: OpfsMapScope = 'custom'): Promise<OpfsMapSummary[]> {
  const fs = getV4MapStorageAdapter();
  const ids = await fs.listSubDirs(scopeBaseDir(scope));
  const metas = await Promise.all(ids.map((id) => loadV4MetaFromOpfs(id, scope)));
  const summaries: OpfsMapSummary[] = [];
  for (const meta of metas) {
    if (!meta) continue;
    summaries.push({
      id: meta.id,
      name: meta.spec.name,
      description: meta.spec.description,
      chunksX: meta.spec.chunksX,
      chunksY: meta.spec.chunksY,
      seed: meta.spec.seed,
      hasCircularTrain: Boolean(meta.spec.hasCircularTrain),
      updatedAt: meta.updatedAt ?? 0,
      scope,
    });
  }
  return summaries.sort((a, b) => b.updatedAt - a.updatedAt);
}

/**
 * OPFS から指定マップを削除する
 * @param mapId マップ ID
 * @param scope 対象スコープ（既定 `'custom'`）
 */
export async function deleteOpfsMap(mapId: string, scope: OpfsMapScope = 'custom'): Promise<void> {
  await getV4MapStorageAdapter().deleteDir(mapBaseDir(mapId, scope));
}

/**
 * OPFS に指定マップが存在するか確認する
 * @param mapId マップ ID
 * @param scope 参照先スコープ
 * @returns 存在する場合 true
 */
export async function hasOpfsMap(mapId: string, scope: OpfsMapScope = 'custom'): Promise<boolean> {
  const meta = await loadV4MetaFromOpfs(mapId, scope);
  return meta !== null;
}
