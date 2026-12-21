import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { buildProceduralEnvironment, isWorldPointBlockedByGraph } from '../../src/domain/index';
import { PERF_TEST_MAP, readTestMapProject } from '../helpers/testMaps';

const SAMPLE_COUNT = 6000;
const BATCH_SIZE = 25;
// CPU 時間の揺らぎを避け、改修前の約887回/点に対して高コストな距離計算を70%以上減らす。
const MAX_EXACT_DISTANCES_PER_QUERY = 250;
const BASELINE_PLACEMENT_DIGEST = '6267da71f9b46f49d747964e8cf2c21225cb1a4a0dc8de98929ea13712c5a2e1';

/**
 * マップを読み込み、道路占有クエリに必要なノード索引を作成する。
 * @returns 固定マップとノード索引
 */
function prepareRoadQueries() {
  const project = readTestMapProject(PERF_TEST_MAP);
  const nodes = new Map(project.nodes.map((node) => [node.id, node]));
  return { project, nodes };
}

/**
 * 地図全体を走査し、道路の占有・距離・法線を照合用に記録する。
 * @param input 固定マップとノード索引
 * @returns 各座標の判定結果とバッチ単位の CPU 側経過時間
 */
function runRoadQueries(input: ReturnType<typeof prepareRoadQueries>) {
  const { project, nodes } = input;
  const results = [];
  const batchTimes = [];
  for (let start = 0; start < SAMPLE_COUNT; start += BATCH_SIZE) {
    const begin = performance.now();
    for (let i = start; i < start + BATCH_SIZE; i++) {
      const x = ((i % 100) + 0.5) * (project.spec.chunksX * 2);
      const y = (Math.floor(i / 100) + 0.5) * ((project.spec.chunksY * 200) / 60);
      results.push(isWorldPointBlockedByGraph(project, nodes, x, y));
    }
    batchTimes.push(performance.now() - begin);
  }
  return { results, batchTimes };
}

/**
 * CPU 側経過時間と配置結果を、計測用のスパイを介さず取得する。
 * @returns 入力、環境の配置結果、各座標の判定結果
 */
function measurePlacement() {
  const init = performance.now();
  const input = prepareRoadQueries();
  const environment = buildProceduralEnvironment(input.project);
  const initMs = performance.now() - init;
  const { results, batchTimes } = runRoadQueries(input);
  const totalMs = batchTimes.reduce((sum, ms) => sum + ms, 0);
  batchTimes.sort((a, b) => a - b);
  const p99Ms = batchTimes[Math.ceil(batchTimes.length * 0.99) - 1];
  const maxMs = batchTimes[batchTimes.length - 1];
  console.log(
    `[ROAD_PLACEMENT] init=${initMs.toFixed(2)}ms | queries=${SAMPLE_COUNT} total=${totalMs.toFixed(2)}ms | ` +
      `batch(${BATCH_SIZE}) avg=${(totalMs / batchTimes.length).toFixed(3)}ms p99=${p99Ms.toFixed(3)}ms max=${maxMs.toFixed(3)}ms`,
  );
  return { input, environment, results };
}

/**
 * エンジン間の丸め誤差を吸収して同じ配置と道路占有の結果を照合する。
 * @param value 照合する値
 * @returns 小数点以下8桁に丸めた結果の SHA-256
 */
function placementDigest(value: unknown): string {
  const json = JSON.stringify(value, (_, item: unknown) =>
    typeof item === 'number' && Number.isFinite(item) ? Number(item.toFixed(8)) : item,
  );
  return createHash('sha256').update(json).digest('hex');
}

describe('道路占有とプロシージャル配置の負荷', () => {
  it('固定マップの配置結果を維持し、候補線分の距離計算を絞り込む', () => {
    const { input, environment, results } = measurePlacement();
    const digest = placementDigest([environment, results]);
    const hypot = vi.spyOn(Math, 'hypot');
    let exactDistances: number;
    try {
      runRoadQueries(input);
      exactDistances = hypot.mock.calls.length;
    } finally {
      hypot.mockRestore();
    }
    console.log(`[ROAD_PLACEMENT] digest=${digest} | hypot=${exactDistances}`);
    expect(digest).toBe(BASELINE_PLACEMENT_DIGEST);
    expect(exactDistances / SAMPLE_COUNT).toBeLessThan(MAX_EXACT_DISTANCES_PER_QUERY);
  });
});
