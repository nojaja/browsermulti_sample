import { gunzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { packV4MapTarGz, unpackV4MapTarGz } from '../../../src/map/storage/v4TarGz';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** 圧縮していない tar */
const TAR = gunzipSync(packV4MapTarGz(createTestMapProject({ chunksX: 1, chunksY: 1 }), 1000));
/** tar の見出しにある "ustar" の位置 */
const MAGIC = 257;

/**
 * 展開したときのエラーの文
 * @param bytes バイト列
 * @returns エラーの文（エラーにならなければ undefined）
 */
function unpackError(bytes: Uint8Array): string | undefined {
  try {
    unpackV4MapTarGz(bytes);
    return undefined;
  } catch (e) {
    return (e as Error).message;
  }
}

/**
 * 形式が違うときのエラーの文
 * @param length 入力の長さ
 * @returns エラーの文
 */
function formatError(length: number): string {
  return `Invalid v4 map archive format (expected gzip or tar, got ${length} bytes)`;
}

describe('マップの書庫の形式の判定', () => {
  it('圧縮済みでも、ブラウザが先に解凍した後でも同じ内容になる', () => {
    const packed = packV4MapTarGz(createTestMapProject({ chunksX: 1, chunksY: 1 }), 1000);
    expect(unpackV4MapTarGz(TAR)).toEqual(unpackV4MapTarGz(packed));
  });

  it.each<[string, number[]]>([
    ['空', []],
    ['gzip の印の 1 文字目だけ', [0x1f]],
    ['gzip の印の 2 文字目が違う', [0x1f, 0x00, 1]],
    ['gzip の印の 1 文字目が違う', [0x00, 0x8b, 1]],
  ])('%s のデータは、長さを添えて形式違いのエラーにする', (_label, bytes) => {
    expect(unpackError(Uint8Array.from(bytes))).toBe(formatError(bytes.length));
  });

  it('gzip の印だけのデータは、形式違いではなく壊れた gzip として扱う', () => {
    const message = unpackError(Uint8Array.from([0x1f, 0x8b]));
    expect(message).toBeDefined();
    expect(message).not.toBe(formatError(2));
  });

  it.each([0, 1, 2, 3, 4])('tar の印 "ustar" の %d 文字目が違えば、形式違いのエラーにする', (i) => {
    const broken = TAR.slice();
    broken[MAGIC + i] ^= 1;
    expect(unpackError(broken)).toBe(formatError(TAR.length));
  });

  it('tar の見出し（512 バイト）に満たないデータは、印があっても形式違いのエラーにする', () => {
    expect(unpackError(TAR.slice(0, 511))).toBe(formatError(511));
    expect(unpackError(TAR.slice(0, 512))).not.toBe(formatError(512));
  });
});
