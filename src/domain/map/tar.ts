import { evenPositions } from '../math/cellGrid';

/** tar アーカイブ内の1エントリを表す型 */
export interface TarEntry {
  /** アーカイブ内相対パス（例: `meta.json`, `chunks/0_0.json`） */
  name: string;
  /** ファイル本体のバイト列 */
  data: Uint8Array;
}

const TAR_BLOCK_SIZE = 512;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/**
 * 固定長バッファへ ASCII 文字列を書き込む
 * @param buf 書き込み先バッファ
 * @param offset 開始オフセット
 * @param length 領域長
 * @param value 書き込む文字列
 */
function writeAscii(buf: Uint8Array, offset: number, length: number, value: string): void {
  const bytes = textEncoder.encode(value);
  const count = Math.min(bytes.length, length);
  buf.set(bytes.subarray(0, count), offset);
}

/**
 * 8進数文字列をゼロ埋めして書き込む
 * @param buf 書き込み先バッファ
 * @param offset 開始オフセット
 * @param length 領域長
 * @param value 数値
 */
function writeOctal(buf: Uint8Array, offset: number, length: number, value: number): void {
  const str = value.toString(8).padStart(length - 1, '0');
  writeAscii(buf, offset, length - 1, str);
  buf[offset + length - 1] = 0;
}

/**
 * 固定長領域から NUL 終端の文字列を読み取る
 * @param buf バッファ
 * @param offset 開始オフセット
 * @param length 領域長
 * @returns 読み取った文字列
 */
function readAscii(buf: Uint8Array, offset: number, length: number): string {
  const field = buf.subarray(offset, offset + length);
  const end = field.indexOf(0);
  return textDecoder.decode(end < 0 ? field : field.subarray(0, end));
}

/**
 * 1エントリ分の USTAR 512バイトヘッダを生成する
 * @param name エントリ名
 * @param size データサイズ（バイト）
 * @returns 512バイトのヘッダ
 */
function createTarHeader(name: string, size: number): Uint8Array {
  const header = new Uint8Array(TAR_BLOCK_SIZE);
  const nameBytes = textEncoder.encode(name);
  if (nameBytes.length > 100) {
    throw new Error(`tar entry name exceeds 100 bytes: ${name}`);
  }
  header.set(nameBytes, 0);
  writeOctal(header, 100, 8, 0o644);
  writeOctal(header, 108, 8, 0);
  writeOctal(header, 116, 8, 0);
  writeOctal(header, 124, 12, size);
  writeOctal(header, 136, 12, 0);
  // チェックサム欄（148..155）は計算前にスペース（0x20）で埋める
  header.fill(0x20, 148, 156);
  // typeflag: '0' (通常ファイル)
  header[156] = 0x30;
  writeAscii(header, 257, 6, 'ustar\0');
  writeAscii(header, 263, 2, '00');

  const checksum = header.reduce((sum, byte) => sum + byte, 0);
  const chkStr = checksum.toString(8).padStart(6, '0');
  writeAscii(header, 148, 6, chkStr);
  header[154] = 0;
  header[155] = 0x20;
  return header;
}

/**
 * 指定サイズの512バイト境界切り上げ長を返す
 * @param size バイト長
 * @returns 512の倍数サイズ
 */
function alignTarBlock(size: number): number {
  return Math.ceil(size / TAR_BLOCK_SIZE) * TAR_BLOCK_SIZE;
}

/**
 * エントリ配列を USTAR 形式の tar バイナリへパックする
 * @param entries パックするエントリ一覧
 * @returns tar 形式のバイト列（末尾1024バイトのゼロブロックを含む）
 */
export function packTar(entries: readonly TarEntry[]): Uint8Array {
  let totalSize = TAR_BLOCK_SIZE * 2;
  for (const entry of entries) {
    totalSize += TAR_BLOCK_SIZE + alignTarBlock(entry.data.byteLength);
  }
  const out = new Uint8Array(totalSize);
  let cursor = 0;
  for (const entry of entries) {
    const header = createTarHeader(entry.name, entry.data.byteLength);
    out.set(header, cursor);
    cursor += TAR_BLOCK_SIZE;
    out.set(entry.data, cursor);
    cursor += alignTarBlock(entry.data.byteLength);
  }
  return out;
}

/**
 * 512バイトブロックがすべてゼロか判定する
 * @param buf バッファ
 * @param offset 開始位置
 * @returns すべて0なら true
 */
function isZeroBlock(buf: Uint8Array, offset: number): boolean {
  return buf.subarray(offset, offset + TAR_BLOCK_SIZE).every((byte) => byte === 0);
}

/**
 * エントリのヘッダを読む
 * @param buf tar バイト列
 * @param offset ヘッダの位置
 * @returns 名前・本体の大きさ・通常のファイルか
 */
function readTarHeader(buf: Uint8Array, offset: number): { name: string; size: number; isFile: boolean } {
  const rawName = readAscii(buf, offset, 100);
  const prefix = readAscii(buf, offset + 345, 155);
  const sizeText = readAscii(buf, offset + 124, 12).trim();
  const typeFlag = buf[offset + 156];
  return {
    name: prefix ? `${prefix}/${rawName}` : rawName,
    size: Number.parseInt(sizeText || '0', 8),
    // 通常のファイルの種別は '0'（古い形式では 0）
    isFile: typeFlag === 0x30 || typeFlag === 0,
  };
}

/**
 * USTAR 形式の tar バイナリをアンパックする
 * @param tarBytes tar バイト列
 * @returns 展開されたエントリ一覧
 */
export function unpackTar(tarBytes: Uint8Array): TarEntry[] {
  const entries: TarEntry[] = [];
  // 次のヘッダの位置。ブロックを先頭から順に見て、エントリの本体は読み飛ばす
  let next = 0;
  for (const cursor of evenPositions(0, tarBytes.byteLength - TAR_BLOCK_SIZE, TAR_BLOCK_SIZE)) {
    if (cursor !== next) continue;
    if (isZeroBlock(tarBytes, cursor)) break;
    const { name, size, isFile } = readTarHeader(tarBytes, cursor);
    const dataStart = cursor + TAR_BLOCK_SIZE;
    const dataEnd = dataStart + size;
    if (dataEnd > tarBytes.byteLength) {
      throw new Error(`Unexpected EOF while reading tar entry "${name}"`);
    }
    if (isFile) {
      entries.push({
        name,
        data: tarBytes.slice(dataStart, dataEnd),
      });
    }
    next = dataStart + alignTarBlock(size);
  }
  return entries;
}
