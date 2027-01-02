/**
 * v4 マップの読み込みと、メモリ・OPFS のキャッシュ
 */
import type { MapProject } from '../../domain/schema/mapSchema';
import { getCatalogMapHash } from '../MapSpecs';
import {
  type OpfsMapScope,
  extractTarGzToOpfs,
  loadFullProjectFromOpfs,
  loadV4MetaFromOpfs,
} from '../storage/opfsMapStorage';

const v3ProjectCache = new Map<string, MapProject>();

/** 読み込んだマップの出どころ（OPFS スコープと、配布版ならコンテンツハッシュ） */
const v4MapOriginCache = new Map<string, { scope: OpfsMapScope; hash?: string }>();

/** マップ取得時に HTTP 404 かつフォールバック不可だった場合に送出されるエラー */
export class MapNotFoundError extends Error {
  /** HTTP ステータスコード (404) */
  readonly status = 404;
  /** 要求されたマップ ID */
  readonly mapId: string;

  /**
   * MapNotFoundError を生成する
   * @param mapId 見つからなかったマップ ID
   */
  constructor(mapId: string) {
    super(`Map "${mapId}" was not found (404)`);
    this.name = 'MapNotFoundError';
    this.mapId = mapId;
  }
}

/** v4 マップロード時のオプション */
export interface LoadV4MapOptions {
  /** 静的配信が 404 だった際に tar.gz バイト列を代替取得するコールバック（P2P ホスト配布など） */
  onNotFound?: (mapId: string) => Promise<Uint8Array | null>;
  /** キャッシュを無視して OPFS やネットワークから再読込するか */
  forceReload?: boolean;
  /** 配布カタログの期待コンテンツハッシュ（不一致時は cache スコープを更新する） */
  expectedHash?: string;
  /** 読み込み進捗を通知するコールバック */
  onProgress?: (statusText: string, percent?: number) => void;
}

/**
 * 指定マップがどの OPFS スコープ (`custom` / `cache`) に展開・保存されているか返す
 * @param mapId マップ ID
 * @returns OPFS スコープ（既定 `'cache'`）
 */
export function getV4MapOpfsScope(mapId: string): OpfsMapScope {
  return v4MapOriginCache.get(mapId)?.scope ?? 'cache';
}

/**
 * v3/v4 マップのメモリキャッシュを無効化する（OPFS 上書き保存後などに使用）
 * @param mapId マップ ID（省略時は全キャッシュをクリア）
 */
export function invalidateV3MapProjectCache(mapId?: string): void {
  if (mapId) {
    v3ProjectCache.delete(mapId);
    v4MapOriginCache.delete(mapId);
  } else {
    v3ProjectCache.clear();
    v4MapOriginCache.clear();
  }
}

/**
 * これから使うマップ以外の、読み込み済みのマップをメモリから手放す
 * 路面・道路網などの派生データはマップを鍵に控えているため、マップを手放すと一緒に消える（1 マップで 100MB を超えることがある）。
 * OPFS から読み直せるマップだけを対象にし、登録しただけのマップ（編集中の版など）は残す。
 * @param mapId これから使うマップ ID
 */
export function releaseOtherLoadedMaps(mapId: string): void {
  for (const id of v4MapOriginCache.keys()) {
    if (id !== mapId) v3ProjectCache.delete(id);
  }
}

/**
 * v3 マップをキャッシュへ登録する（物理・接地判定が参照する）
 * @param mapId マップ ID
 * @param project マッププロジェクト
 */
export function registerV3MapProject(mapId: string, project: MapProject): void {
  v3ProjectCache.set(mapId, project);
}

/**
 * @param mapId マップ ID
 * @returns 登録済みの v3 マップ（未登録なら undefined。テスト時は遅延ローダーがあれば読み込む）
 */
export function getCachedV3MapProject(mapId: string): MapProject | undefined {
  const cached = v3ProjectCache.get(mapId);
  if (cached) return cached;
  const loader = (globalThis as { __v3TestMapLoader?: (id: string) => MapProject | undefined }).__v3TestMapLoader;
  if (loader) {
    const loaded = loader(mapId);
    if (loaded) {
      v3ProjectCache.set(mapId, loaded);
      return loaded;
    }
  }
  return undefined;
}

/**
 * OPFS の cache スコープから鮮度確認済みのマップを読み込む
 * @param mapId マップ ID
 * @param expectedHash 配布カタログの期待ハッシュ
 * @returns 読み込んだプロジェクト（未存在・ハッシュ不一致時は null）
 */
async function tryLoadCachedOpfsMap(mapId: string, expectedHash?: string): Promise<MapProject | null> {
  const meta = await loadV4MetaFromOpfs(mapId, 'cache');
  if (expectedHash && meta?.hash !== expectedHash) return null;
  const cachedOpfs = await loadFullProjectFromOpfs(mapId, 'cache');
  if (!cachedOpfs) return null;
  v4MapOriginCache.set(mapId, { scope: 'cache', hash: meta?.hash });
  v3ProjectCache.set(mapId, cachedOpfs);
  return cachedOpfs;
}

/**
 * 指定マップが OPFS 上に既に存在する場合は読み込む
 * @param mapId マップ ID
 * @param forceReload キャッシュスコープを強制再取得するか
 * @param expectedHash 配布カタログの期待ハッシュ（不一致の cache は再取得させる）
 * @returns 読み込んだプロジェクト（未存在・ハッシュ不一致時は null）
 */
async function tryLoadExistingOpfsMap(
  mapId: string,
  forceReload: boolean,
  expectedHash?: string,
): Promise<MapProject | null> {
  const customProject = await loadFullProjectFromOpfs(mapId, 'custom');
  if (customProject) {
    v4MapOriginCache.set(mapId, { scope: 'custom' });
    v3ProjectCache.set(mapId, customProject);
    return customProject;
  }
  return forceReload ? null : tryLoadCachedOpfsMap(mapId, expectedHash);
}

/**
 * メモリキャッシュが最新なら返し、古い場合は無効化して undefined を返す
 * @param mapId マップ ID
 * @param expectedHash 配布カタログの期待ハッシュ
 * @returns 有効なキャッシュプロジェクト（無効・未登録時は undefined）
 */
function tryGetFreshMemoryCache(mapId: string, expectedHash?: string): MapProject | undefined {
  const origin = v4MapOriginCache.get(mapId);
  const isFresh = origin?.scope === 'custom' || !expectedHash || origin?.hash === expectedHash;
  if (isFresh) return v3ProjectCache.get(mapId);
  invalidateV3MapProjectCache(mapId);
  return undefined;
}

/**
 * ネットワークから v4 tar.gz を取得する（404 時は onNotFound フォールバックを使用）
 * @param mapId マップ ID
 * @param onNotFound 404 時フォールバック
 * @param expectedHash 配布カタログの期待ハッシュ（HTTP キャッシュ回避クエリに使用）
 * @returns tar.gz バイト列
 */
async function fetchV4MapTarGz(
  mapId: string,
  onNotFound?: (mapId: string) => Promise<Uint8Array | null>,
  expectedHash?: string,
): Promise<Uint8Array> {
  if (typeof fetch === 'undefined') {
    throw new Error(`loadV4MapProject: fetch is unavailable for ${mapId}`);
  }
  const url = expectedHash
    ? `./maps/v4/${mapId}.tar.gz?v=${encodeURIComponent(expectedHash)}`
    : `./maps/v4/${mapId}.tar.gz`;
  const res = await fetch(url);
  if (res.status === 404 || res.headers?.get('content-type')?.includes('text/html')) {
    const fallbackBytes = onNotFound ? await onNotFound(mapId) : null;
    if (!fallbackBytes) throw new MapNotFoundError(mapId);
    return fallbackBytes;
  }
  if (!res.ok) {
    throw new Error(`Failed to load v4 map ${mapId}: HTTP ${res.status}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

/**
 * public/maps/v4/<mapId>.tar.gz または OPFS からマップを非同期ロードし、OPFS へ解凍配置する
 * @param mapId マップ ID
 * @param options ロードオプション（404 時の P2P 配布コールバック等）
 * @returns マッププロジェクト
 */
export async function loadV4MapProject(mapId: string, options: LoadV4MapOptions = {}): Promise<MapProject> {
  const expectedHash = options.expectedHash ?? getCatalogMapHash(mapId);
  if (!options.forceReload) {
    const cached = tryGetFreshMemoryCache(mapId, expectedHash);
    if (cached) {
      options.onProgress?.('マップデータをキャッシュから準備しました', 100);
      return cached;
    }
  }
  options.onProgress?.('OPFS のマップデータを確認しています...', 10);
  const existing = await tryLoadExistingOpfsMap(mapId, Boolean(options.forceReload), expectedHash);
  if (existing) {
    options.onProgress?.('OPFS からマップデータを読み込みました', 100);
    return existing;
  }

  options.onProgress?.('マップデータをダウンロードしています...', 20);
  const tarGzBytes = await fetchV4MapTarGz(mapId, options.onNotFound, expectedHash);
  options.onProgress?.('マップデータを OPFS へ展開しています...', 40);
  const extractedMeta = await extractTarGzToOpfs(
    mapId,
    tarGzBytes,
    'cache',
    (done, total) => {
      const pct = 40 + Math.round((done / Math.max(1, total)) * 45);
      options.onProgress?.(`マップデータを OPFS へ展開しています... (${done}/${total} チャンク)`, pct);
    },
    expectedHash,
  );
  v4MapOriginCache.set(mapId, { scope: 'cache', hash: extractedMeta.hash });
  options.onProgress?.('OPFS からマップデータを読み込んでいます...', 90);
  const project = await loadFullProjectFromOpfs(mapId, 'cache');
  if (!project) {
    throw new Error(`Failed to load extracted v4 map ${mapId} from OPFS`);
  }
  v3ProjectCache.set(mapId, project);
  options.onProgress?.('マップデータの読み込みが完了しました', 100);
  return project;
}

/**
 * 外部配信ファイル (./maps/v4/<mapId>.tar.gz) から MapProject を非同期ロードする（v4 OPFS 対応ラッパー）
 * @param mapId マップ ID
 * @param options ロードオプション
 * @returns マッププロジェクト
 */
export async function loadV3MapProject(mapId: string, options?: LoadV4MapOptions): Promise<MapProject> {
  return loadV4MapProject(mapId, options);
}
