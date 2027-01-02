import { gunzipSync, gzipSync } from 'fflate';
import { packTar, unpackTar } from '../../domain/map/tar';
import {
  splitMapProjectToV4,
  tarEntriesToV4Parts,
  type V4MapChunkData,
  type V4MapMeta,
  v4PartsToTarEntries,
} from '../../domain/map/v4ChunkArchive';
import type { MapProject } from '../../domain/schema/mapSchema';

/**
 * v4 のメタデータとチャンク群を tar.gz バイナリへ圧縮する
 * @param meta v4 メタデータ
 * @param chunks チャンク配列
 * @returns gzip 圧縮された tar バイナリ
 */
export function packV4PartsTarGz(meta: V4MapMeta, chunks: readonly V4MapChunkData[]): Uint8Array {
  const entries = v4PartsToTarEntries(meta, chunks);
  const tarBytes = packTar(entries);
  return gzipSync(tarBytes, { level: 6 });
}

/**
 * MapProject をチャンク分割して tar.gz バイナリへ圧縮する
 * @param project マッププロジェクト
 * @param updatedAt 更新タイムスタンプ（省略時は現在時刻）
 * @returns gzip 圧縮された tar バイナリ
 */
export function packV4MapTarGz(project: MapProject, updatedAt?: number): Uint8Array {
  const { meta, chunks } = splitMapProjectToV4(project, updatedAt);
  return packV4PartsTarGz(meta, chunks);
}

/**
 * gzip ヘッダ (0x1f, 0x8b) を持つか判定する
 * @param bytes 入力バイト列
 * @returns gzip 形式なら true
 */
function isGzipBytes(bytes: Uint8Array): boolean {
  return bytes.byteLength >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

/**
 * USTAR tar ヘッダ ("ustar") を持つか判定する
 * @param bytes 入力バイト列
 * @returns USTAR tar 形式なら true
 */
function isUstarTarBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 512) return false;
  return (
    bytes[257] === 0x75 && // 'u'
    bytes[258] === 0x73 && // 's'
    bytes[259] === 0x74 && // 't'
    bytes[260] === 0x61 && // 'a'
    bytes[261] === 0x72 // 'r'
  );
}

/**
 * tar.gz バイナリ（または HTTP 自動解凍済みの生 tar バイナリ）を展開して v4 メタデータとチャンク配列を復元する
 * @param tarGzBytes tar.gz または生 tar バイト列
 * @returns メタデータとチャンク配列
 */
export function unpackV4MapTarGz(tarGzBytes: Uint8Array): {
  meta: V4MapMeta;
  chunks: V4MapChunkData[];
} {
  let tarBytes: Uint8Array;
  if (isGzipBytes(tarGzBytes)) {
    tarBytes = gunzipSync(tarGzBytes);
  } else if (isUstarTarBytes(tarGzBytes)) {
    tarBytes = tarGzBytes;
  } else {
    throw new Error(`Invalid v4 map archive format (expected gzip or tar, got ${tarGzBytes.byteLength} bytes)`);
  }
  const entries = unpackTar(tarBytes);
  return tarEntriesToV4Parts(entries);
}
