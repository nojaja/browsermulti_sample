import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import { REPLAY_FORMAT, REPLAY_VERSION, type ReplayData, type ReplayFrame } from './ReplayRecorder';

/** リプレイファイルの拡張子 */
export const REPLAY_FILE_EXTENSION = '.tctreplay';

/** リプレイファイルを読み込めないときの例外 */
export class ReplayFileError extends Error {
  /**
   * @param message 理由
   */
  constructor(message: string) {
    super(message);
    this.name = 'ReplayFileError';
  }
}

/** btoa / atob へ一度に渡すバイト数（引数の展開数の上限を避ける） */
const BASE64_CHUNK = 0x8000;

/**
 * バイナリの base64 化
 * @param data バイナリ
 * @returns base64 文字列
 */
function toBase64(data: ArrayBuffer): string {
  const bytes = new Uint8Array(data);
  let bin = '';
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + BASE64_CHUNK));
  }
  return btoa(bin);
}

/**
 * base64 からバイナリへ
 * @param text base64 文字列
 * @returns バイナリ
 */
function fromBase64(text: string): ArrayBuffer {
  const bin = atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

/**
 * リプレイファイルの書き出し（JSON を UTF-8 にして gzip。replay_and_free_camera_spec §2.4）
 * @param data リプレイデータ
 * @returns ファイルの中身
 */
export function encodeReplayFile(data: ReplayData): Uint8Array {
  const json = {
    ...data,
    frames: data.frames.map((f) => (f.kind === 'e' ? [f.t, 'e', f.data] : [f.t, 's', toBase64(f.data)])),
  };
  return gzipSync(strToU8(JSON.stringify(json)));
}

/**
 * 記録フレーム 1 件の解析
 * @param raw ファイル上のフレーム（[時刻, 種別, 中身]）
 * @returns 記録フレーム
 */
function parseFrame(raw: unknown): ReplayFrame {
  if (!Array.isArray(raw) || raw.length !== 3) throw new ReplayFileError('フレームの形が不正です');
  const [t, kind, data] = raw as [unknown, unknown, unknown];
  if (typeof t !== 'number' || !Number.isFinite(t) || typeof data !== 'string') {
    throw new ReplayFileError('フレームの形が不正です');
  }
  if (kind === 'e') return { t, kind, data };
  if (kind === 's') return { t, kind, data: fromBase64(data) };
  throw new ReplayFileError('フレームの種別が不正です');
}

/**
 * gzip の展開と JSON の解析
 * @param bytes ファイルの中身
 * @returns 解析した JSON
 */
function parseJson(bytes: Uint8Array): Record<string, unknown> {
  try {
    const json = JSON.parse(strFromU8(gunzipSync(bytes))) as unknown;
    if (json && typeof json === 'object') return json as Record<string, unknown>;
  } catch {
    // 下で投げる
  }
  throw new ReplayFileError('リプレイファイルではありません');
}

/**
 * リプレイファイルの読み込みと検証
 * @param bytes ファイルの中身
 * @returns リプレイデータ
 * @throws {ReplayFileError} 形式・版・フレームが不正なとき
 */
export function decodeReplayFile(bytes: Uint8Array): ReplayData {
  const json = parseJson(bytes);
  if (json.format !== REPLAY_FORMAT) throw new ReplayFileError('リプレイファイルではありません');
  if (json.version !== REPLAY_VERSION) throw new ReplayFileError('対応していない版のリプレイです');
  if (!Array.isArray(json.frames)) throw new ReplayFileError('フレームがありません');
  return {
    format: REPLAY_FORMAT,
    version: REPLAY_VERSION,
    recordedAt: String(json.recordedAt ?? ''),
    mapId: String(json.mapId ?? ''),
    durationMs: Number(json.durationMs) || 0,
    truncated: Boolean(json.truncated),
    frames: json.frames.map(parseFrame),
  };
}

/**
 * 2 桁の 0 埋め
 * @param n 数
 * @returns 文字列
 */
function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * リプレイのファイル名（tct-replay-YYYYMMDD-HHMMSS.tctreplay、ローカル時刻）
 * @param date 記録を終えた日時
 * @returns ファイル名
 */
export function buildReplayFileName(date: Date): string {
  const ymd = `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
  const hms = `${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`;
  return `tct-replay-${ymd}-${hms}${REPLAY_FILE_EXTENSION}`;
}
