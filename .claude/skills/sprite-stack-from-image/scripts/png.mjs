// 依存パッケージなしの PNG 読み書き（node:zlib のみ）
// 読み込み: 8/16bit、グレー・RGB・パレット・グレー+α・RGBA、tRNS、インターレースなし/あり（Adam7）に対応。
// 書き出し: 8bit RGBA。キャンバスは { width, height, data: Uint8Array(RGBA) }。
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

/**
 * バイト列の CRC32 を計算する。
 * @param buf 入力バッファ
 * @returns CRC32 値
 */
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * パエス予測
 * @param a 左画素値
 * @param b 上画素値
 * @param c 左上画素値
 * @returns 予測値
 */
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * PNG スキャンラインのフィルタを復元する。
 * @param raw 展開済みバイト列
 * @param rp 読み込み開始位置
 * @param stride 1行のバイト数
 * @param bpp フィルタ用バイト幅
 * @param prev 前行の復元済みバイト列
 * @returns 復元済み行と次の読み込み位置
 */
function unfilterRow(raw, rp, stride, bpp, prev) {
  const filter = raw[rp];
  const line = new Uint8Array(raw.subarray(rp + 1, rp + 1 + stride));
  for (let i = 0; i < stride; i++) {
    const a = i >= bpp ? line[i - bpp] : 0;
    const b = prev[i];
    const c = i >= bpp ? prev[i - bpp] : 0;
    if (filter === 1) line[i] = (line[i] + a) & 255;
    else if (filter === 2) line[i] = (line[i] + b) & 255;
    else if (filter === 3) line[i] = (line[i] + ((a + b) >> 1)) & 255;
    else if (filter === 4) line[i] = (line[i] + paeth(a, b, c)) & 255;
  }
  return { line, nextRp: rp + 1 + stride };
}

/**
 * 1 行分の画素値をデコードして RGBA 出力バッファへ書き込む。
 * @param line フィルタ復元済み行
 * @param meta PNG メタ情報
 * @param pass インターレースパス情報
 * @param row パス内行番号
 * @param out RGBA 出力バッファ
 */
function decodeRowPixels(line, meta, pass, row, out) {
  const { width, depth, ctype, channels, max, palette, trns } = meta;
  const [x0, y0, dx, dy, pw] = pass;
  const scale = depth === 16 || depth === 8 ? 1 : 255 / max;
  /**
   * チャンネルサンプル値を読み取る。
   * @param idx サンプルインデックス
   * @returns 生サンプル値
   */
  const sample = (idx) => {
    if (depth === 8) return line[idx];
    if (depth === 16) return line[idx * 2];
    const bit = idx * depth;
    return (line[bit >> 3] >> (8 - depth - (bit & 7))) & max;
  };
  for (let col = 0; col < pw; col++) {
    const o = (((y0 + row * dy) * width) + x0 + col * dx) * 4;
    const s = col * channels;
    const rgba = resolvePixelRgba(sample, s, ctype, depth, scale, palette, trns);
    out.set(rgba, o);
  }
}

/**
 * 透過色指定（tRNS）に一致するか判定してアルファ値を返す。
 * @param trns tRNS バッファ
 * @param depth ビット深度
 * @param r 赤
 * @param g 緑
 * @param b2 青
 * @returns アルファ値（0 または 255）
 */
function resolveRgbTrnsAlpha(trns, depth, r, g, b2) {
  if (!trns || depth !== 8) return 255;
  const hit = r === trns.readUInt16BE(0) && g === trns.readUInt16BE(2) && b2 === trns.readUInt16BE(4);
  return hit ? 0 : 255;
}

/**
 * グレースケール画像の透過色指定（tRNS）からアルファ値を決定する。
 * @param trns tRNS バッファ
 * @param depth ビット深度
 * @param rawSample サンプル値
 * @returns アルファ値（0 または 255）
 */
function resolveGrayTrnsAlpha(trns, depth, rawSample) {
  if (!trns || depth > 8) return 255;
  return rawSample === trns.readUInt16BE(0) ? 0 : 255;
}

/**
 * サンプル値列から RGBA 4 要素を決定する。
 * @param sample サンプル読み取り関数
 * @param s 先頭サンプル位置
 * @param ctype カラータイプ
 * @param depth ビット深度
 * @param scale 8bit 変換スケール
 * @param palette パレットバッファ
 * @param trns 透過情報バッファ
 * @returns RGBA 配列
 */
function resolvePixelRgba(sample, s, ctype, depth, scale, palette, trns) {
  if (ctype === 3) {
    const p = sample(s);
    const al = trns && p < trns.length ? trns[p] : 255;
    return [palette[p * 3], palette[p * 3 + 1], palette[p * 3 + 2], al];
  }
  if (ctype === 0 || ctype === 4) {
    const gray = Math.round(sample(s) * scale);
    const al = ctype === 4 ? Math.round(sample(s + 1) * scale) : resolveGrayTrnsAlpha(trns, depth, sample(s));
    return [gray, gray, gray, al];
  }
  const r = Math.round(sample(s) * scale);
  const g = Math.round(sample(s + 1) * scale);
  const b2 = Math.round(sample(s + 2) * scale);
  const al = ctype === 6 ? Math.round(sample(s + 3) * scale) : resolveRgbTrnsAlpha(trns, depth, r, g, b2);
  return [r, g, b2, al];
}

/**
 * PNG チャンク群をパースしてヘッダ・パレット・IDAT を抽出する。
 * @param buf PNG ファイルバッファ
 * @returns パース結果
 */
function parsePngChunks(buf) {
  let pos = 8;
  let ihdr = null;
  let palette = null;
  let trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const body = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      ihdr = { width: body.readUInt32BE(0), height: body.readUInt32BE(4), depth: body[8], ctype: body[9], interlace: body[12] };
    } else if (type === 'PLTE') palette = body;
    else if (type === 'tRNS') trns = body;
    else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  return { ihdr, palette, trns, idat };
}

/**
 * PNG の読み込み
 * @param filePath パス
 * @returns キャンバスオブジェクト
 */
export function readPng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (!buf.subarray(0, 8).equals(SIG)) throw new Error(`PNG ではありません: ${filePath}（JPEG 等は PNG に変換してください）`);
  const { ihdr, palette, trns, idat } = parsePngChunks(buf);
  const { width, height, depth, ctype, interlace } = ihdr;
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ctype];
  const bpp = Math.max(1, (channels * depth) >> 3);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const out = new Uint8Array(width * height * 4);
  const meta = { width, depth, ctype, channels, max: (1 << depth) - 1, palette, trns };
  let rp = 0;

  const passes = interlace
    ? [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]]
    : [[0, 0, 1, 1]];
  for (const [x0, y0, dx, dy] of passes) {
    const pw = Math.ceil((width - x0) / dx);
    const ph = Math.ceil((height - y0) / dy);
    if (pw <= 0 || ph <= 0) continue;
    const stride = Math.ceil((pw * channels * depth) / 8);
    let prev = new Uint8Array(stride);
    for (let row = 0; row < ph; row++) {
      const res = unfilterRow(raw, rp, stride, bpp, prev);
      prev = res.line;
      rp = res.nextRp;
      decodeRowPixels(res.line, meta, [x0, y0, dx, dy, pw], row, out);
    }
  }
  return { width, height, data: out };
}

/**
 * PNG の書き出し（8bit RGBA）
 * @param filePath パス
 * @param canvas キャンバス
 */
export function writePng(filePath, canvas) {
  const { width, height, data } = canvas;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  }
  /**
   * PNG チャンクバイナリを生成する。
   * @param type チャンク種別
   * @param body チャンク本体
   * @returns チャンク全体バッファ
   */
  const chunk = (type, body) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(body.length);
    const tb = Buffer.concat([Buffer.from(type, 'ascii'), body]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(tb));
    return Buffer.concat([len, tb, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, Buffer.concat([SIG, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
