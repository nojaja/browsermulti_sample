// 連戦での資源の増減の判定（監査 C）。基準値は docs/specs/performance_audit.md を正とする。
import { BYTES_PER_MB, judgeLimit, judgeNone } from './audit_report.mjs';

const MB = 'MB';
const HEAP_LIMIT = { pass: 200, warn: 250, unit: MB };
const TOTAL_LIMIT = { pass: 300, warn: 500, unit: MB };
const TRANSFER_LIMIT = { pass: 0.1, warn: 0.5, unit: MB };
const DOM_GROWTH_LIMIT = { pass: 20, warn: 100 };
const LISTENER_GROWTH_LIMIT = { pass: 2, warn: 10 };

/**
 * バイト数を MB に直す
 * @param {number} bytes バイト数
 * @returns {number} MB
 */
const toMb = (bytes) => bytes / BYTES_PER_MB;

/**
 * 1 試合あたりの増加を求める（初回だけ作る共有の資源を除くため、1 試合目の退出後からの増加を見る）
 * @param {number[]} values 試合ごとの退出後の値
 * @returns {number} 1 試合あたりの増加（減っていれば 0）
 */
export function growthPerMatch(values) {
  if (values.length < 2) return Number.NaN;
  return Math.max(0, values[values.length - 1] - values[0]) / (values.length - 1);
}

/**
 * 連戦の計測結果を基準と照らし合わせる
 * @param {Array<{ playing: object; left: object }>} cycles 試合ごとの、試合中と退出後の使用量
 * @param {string[]} errors 捕捉されなかったエラー
 * @returns {Array<{ level: string; name: string; detail: string }>} 判定の一覧
 */
export function judgeResources(cycles, errors) {
  const playing = cycles.map((cycle) => cycle.playing);
  const left = cycles.map((cycle) => cycle.left);
  const last = left[left.length - 1];
  const peak = (read) => Math.max(...playing.map(read));
  const remaining = (read) => Math.max(...left.map((sample) => read(sample.webgl)));
  const retransferred = Math.max(
    ...left.slice(1).map((sample, i) => toMb(sample.transferredBytes - left[i].transferredBytes)),
  );
  return [
    judgeNone('捕捉されないエラー', errors),
    judgeLimit('シェーダーのリンク失敗', last.webgl.linkErrors, { pass: 0 }),
    judgeLimit('想定外のコンテキスト喪失', last.webgl.unexpectedLost, { pass: 0 }),
    judgeLimit('退出後に残るテクスチャ', remaining((webgl) => webgl.textures), { pass: 0 }),
    judgeLimit('退出後に残るバッファ', remaining((webgl) => webgl.buffers), { pass: 0 }),
    judgeLimit('退出後に残るレンダーバッファ', remaining((webgl) => webgl.renderbuffers), { pass: 0 }),
    judgeLimit('DOM の増加（1 試合あたり）', growthPerMatch(left.map((s) => s.nodes)), DOM_GROWTH_LIMIT),
    judgeLimit('リスナーの増加（1 試合あたり）', growthPerMatch(left.map((s) => s.listeners)), LISTENER_GROWTH_LIMIT),
    judgeLimit('試合中の JS ヒープ', toMb(peak((s) => s.heapBytes)), HEAP_LIMIT),
    judgeLimit(
      '試合中の総メモリ（ヒープ＋CPU 側の配列＋GPU 資源の推定）',
      toMb(peak((s) => s.heapBytes + s.arrayBytes + s.webgl.bytes)),
      TOTAL_LIMIT,
    ),
    judgeLimit('再試合の転送量', retransferred, TRANSFER_LIMIT),
  ];
}

/**
 * 試合ごとの計測値を 1 行ずつに整える
 * @param {Array<{ playing: object; left: object }>} cycles 試合ごとの使用量
 * @returns {string} 表示
 */
export function formatCycles(cycles) {
  const mb = (bytes) => `${toMb(bytes).toFixed(1)}MB`;
  const line = ({ heapBytes, arrayBytes, nodes, listeners, webgl, transferredBytes }) =>
    [
      `ヒープ ${mb(heapBytes)}`,
      `配列 ${mb(arrayBytes)}`,
      `GPU ${mb(webgl.bytes)}`,
      `DOM ${nodes}`,
      `リスナー ${listeners}`,
      `累計転送 ${mb(transferredBytes)}`,
    ].join('・');
  return cycles
    .map(({ playing, left }, i) => `${i + 1} 試合目  試合中: ${line(playing)}\n           退出後: ${line(left)}`)
    .join('\n');
}
