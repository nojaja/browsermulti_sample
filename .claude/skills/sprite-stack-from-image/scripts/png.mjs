// 依存パッケージなしの PNG 読み書き（node:zlib のみ）
// 読み込み: 8/16bit、グレー・RGB・パレット・グレー+α・RGBA、tRNS、インターレースなし/あり（Adam7）に対応。
// 書き出し: 8bit RGBA。キャンバスは { width, height, data: Uint8Array(RGBA) }。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** パエス予測 */
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/**
 * PNG の読み込み
 * @param {string} filePath パス
 * @returns {{ width: number, height: number, data: Uint8Array }}
 */
export function readPng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (!buf.subarray(0, 8).equals(SIG)) throw new Error(`PNG ではありません: ${filePath}（JPEG 等は PNG に変換してください）`);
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
  const { width, height, depth, ctype, interlace } = ihdr;
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ctype];
  const bpp = Math.max(1, (channels * depth) >> 3); // フィルタ用のバイト数
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const out = new Uint8Array(width * height * 4);
  const max = (1 << depth) - 1;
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
      const filter = raw[rp++];
      const line = new Uint8Array(raw.subarray(rp, rp + stride));
      rp += stride;
      for (let i = 0; i < stride; i++) {
        const a = i >= bpp ? line[i - bpp] : 0;
        const b = prev[i];
        const c = i >= bpp ? prev[i - bpp] : 0;
        if (filter === 1) line[i] = (line[i] + a) & 255;
        else if (filter === 2) line[i] = (line[i] + b) & 255;
        else if (filter === 3) line[i] = (line[i] + ((a + b) >> 1)) & 255;
        else if (filter === 4) line[i] = (line[i] + paeth(a, b, c)) & 255;
      }
      prev = line;
      const sample = (idx) => {
        if (depth === 8) return line[idx];
        if (depth === 16) return line[idx * 2];
        const bit = idx * depth;
        return (line[bit >> 3] >> (8 - depth - (bit & 7))) & max;
      };
      for (let col = 0; col < pw; col++) {
        const o = (((y0 + row * dy) * width) + x0 + col * dx) * 4;
        const s = col * channels;
        let r;
        let g;
        let b2;
        let al = 255;
        if (ctype === 3) {
          const p = sample(s);
          [r, g, b2] = [palette[p * 3], palette[p * 3 + 1], palette[p * 3 + 2]];
          if (trns && p < trns.length) al = trns[p];
        } else {
          const scale = depth === 16 || depth === 8 ? 1 : 255 / max;
          const v = (k) => Math.round(sample(s + k) * scale);
          if (ctype === 0 || ctype === 4) {
            r = g = b2 = v(0);
            if (ctype === 4) al = v(1);
            else if (trns && depth <= 8 && sample(s) === trns.readUInt16BE(0)) al = 0;
          } else {
            [r, g, b2] = [v(0), v(1), v(2)];
            if (ctype === 6) al = v(3);
            else if (trns && depth === 8 && r === trns.readUInt16BE(0) && g === trns.readUInt16BE(2) && b2 === trns.readUInt16BE(4)) al = 0;
          }
        }
        out.set([r, g, b2, al], o);
      }
    }
  }
  return { width, height, data: out };
}

/**
 * PNG の書き出し（8bit RGBA）
 * @param {string} filePath パス
 * @param {{ width: number, height: number, data: Uint8Array }} canvas キャンバス
 */
export function writePng(filePath, canvas) {
  const { width, height, data } = canvas;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  }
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
