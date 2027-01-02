import { describe, expect, it } from 'vitest';
import { packTar, unpackTar } from '../../../src/domain/map/tar';

/**
 * バイト列の一部を 1 バイト 1 文字の文字列にする
 * @param bytes バイト列
 * @param from 先頭
 * @param length 長さ
 * @returns 文字列
 */
function ascii(bytes: Uint8Array, from: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(from, from + length));
}

/**
 * 値が連番のデータ
 * @param length 長さ
 * @returns 1, 2, 3 … のバイト列
 */
function data(length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => (i % 250) + 1);
}

describe('tar の書き出し', () => {
  it('USTAR のヘッダを決められた位置に書く', () => {
    const tar = packTar([{ name: 'a.json', data: data(9) }]);
    expect(ascii(tar, 0, 8)).toBe('a.json\0\0');
    expect(ascii(tar, 100, 8)).toBe('0000644\0');
    expect(ascii(tar, 108, 16)).toBe('0000000\x000000000\0');
    // 9 バイト = 8 進数の 11
    expect(ascii(tar, 124, 12)).toBe('00000000011\0');
    expect(ascii(tar, 136, 12)).toBe('00000000000\0');
    expect(ascii(tar, 156, 1)).toBe('0');
    expect(ascii(tar, 257, 8)).toBe('ustar\x0000');
  });

  it('検査値は、検査値の欄を空白とみなしたヘッダ全体の合計を 6 桁の 8 進数で書く', () => {
    const header = packTar([{ name: 'a.json', data: data(9) }]).slice(0, 512);
    const written = ascii(header, 148, 8);
    header.fill(0x20, 148, 156);
    let sum = 0;
    for (const byte of header) sum += byte;
    expect(written).toBe(`${sum.toString(8).padStart(6, '0')}\0 `);
  });

  it('本体は 512 バイト単位に切り上げ、末尾に空のブロックを 2 つ付ける', () => {
    expect(packTar([])).toHaveLength(1024);
    expect([0, 1, 512, 513].map((n) => packTar([{ name: 'a', data: data(n) }]).length)).toEqual([
      1536, 2048, 2048, 2560,
    ]);
  });

  it('名前は 100 バイトまで', () => {
    const longest = 'n'.repeat(100);
    expect(unpackTar(packTar([{ name: longest, data: data(3) }]))[0].name).toBe(longest);
    expect(() => packTar([{ name: 'n'.repeat(101), data: data(3) }])).toThrow('exceeds 100 bytes');
  });
});

describe('tar の読み取り', () => {
  const entries = [
    { name: 'empty', data: data(0) },
    { name: 'exact', data: data(512) },
    { name: 'long', data: data(1300) },
    { name: 'last', data: data(1) },
  ];

  it('大きさの違うファイルを順に読み戻す', () => {
    expect(unpackTar(packTar(entries))).toEqual(entries);
  });

  it('末尾の空のブロックが無くても、最後のファイルまで読む', () => {
    const tar = packTar(entries);
    expect(unpackTar(tar.subarray(0, tar.length - 1024))).toEqual(entries);
  });

  it('空のブロックより後ろは読まない', () => {
    const tar = new Uint8Array([...packTar([entries[3]]), ...packTar([entries[1]])]);
    expect(unpackTar(tar).map((e) => e.name)).toEqual(['last']);
  });

  it('先頭が空でも途中に値のあるブロックは、終わりとみなさない', () => {
    const tar = packTar([{ name: '', data: data(2) }]);
    expect(unpackTar(tar)).toEqual([{ name: '', data: data(2) }]);
  });

  it('前置きのパスがあれば名前の前に付ける', () => {
    const tar = packTar([entries[3]]);
    tar.set(new TextEncoder().encode('maps/v4'), 345);
    expect(unpackTar(tar)[0].name).toBe('maps/v4/last');
  });

  it('通常のファイル以外（フォルダなど）は飛ばして、次を読む', () => {
    const tar = packTar([entries[2], entries[3]]);
    tar[156] = 0x35;
    expect(unpackTar(tar).map((e) => e.name)).toEqual(['last']);
    // 古い形式の通常ファイルは種別が 0
    tar[156] = 0;
    expect(unpackTar(tar).map((e) => e.name)).toEqual(['long', 'last']);
  });

  it('本体が途中で切れていたら失敗する', () => {
    const tar = packTar([entries[2]]);
    expect(() => unpackTar(tar.subarray(0, 512 + 1299))).toThrow('"long"');
    expect(unpackTar(tar.subarray(0, 512 + 1300))).toHaveLength(1);
  });

  it('大きさの欄が空白なら、本体は空とみなす', () => {
    const tar = packTar([entries[0], entries[3]]);
    tar.fill(0x20, 124, 135);
    expect(unpackTar(tar).map((e) => e.data.length)).toEqual([0, 1]);
  });
});
