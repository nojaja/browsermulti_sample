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
  let end = offset;
  const limit = offset + length;
  while (end < limit && buf[end] !== 0) {
    end++;
  }
  return textDecoder.decode(buf.subarray(offset, end));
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

  let checksum = 0;
  for (let i = 0; i < TAR_BLOCK_SIZE; i++) {
    checksum += header[i];
  }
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
  for (let i = 0; i < TAR_BLOCK_SIZE; i++) {
    if (buf[offset + i] !== 0) return false;
  }
  return true;
}

/**
 * USTAR 形式の tar バイナリをアンパックする
 * @param tarBytes tar バイト列
 * @returns 展開されたエントリ一覧
 */
export function unpackTar(tarBytes: Uint8Array): TarEntry[] {
  const entries: TarEntry[] = [];
  let cursor = 0;
  while (cursor + TAR_BLOCK_SIZE <= tarBytes.byteLength) {
    if (isZeroBlock(tarBytes, cursor)) {
      break;
    }
    const rawName = readAscii(tarBytes, cursor, 100);
    const prefix = readAscii(tarBytes, cursor + 345, 155);
    const name = prefix ? `${prefix}/${rawName}` : rawName;
    const sizeText = readAscii(tarBytes, cursor + 124, 12).trim();
    const size = Number.parseInt(sizeText || '0', 8);
    const typeFlag = tarBytes[cursor + 156];
    cursor += TAR_BLOCK_SIZE;
    const dataEnd = cursor + size;
    if (dataEnd > tarBytes.byteLength) {
      throw new Error(`Unexpected EOF while reading tar entry "${name}"`);
    }
    // 通常ファイル ('0' または '\0') のみ抽出する
    if (typeFlag === 0x30 || typeFlag === 0) {
      entries.push({
        name,
        data: tarBytes.slice(cursor, dataEnd),
      });
    }
    cursor += alignTarBlock(size);
  }
  return entries;
}
