import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { buildProceduralEnvironment, isWorldPointBlockedByGraph } from '../../src/domain/index';
import { PERF_TEST_MAP, readTestMapProject } from '../helpers/map/testMaps';

const SAMPLE_COUNT = 6000;
const BATCH_SIZE = 25;
// CPU 時間の揺らぎを避け、改修前の約887回/点に対して高コストな距離計算を70%以上減らす。
const MAX_EXACT_DISTANCES_PER_QUERY = 250;
// 道路占有クエリ結果の基準ダイジェスト（空間索引の最適化で結果が変わらないことを保証する）。
const BASELINE_ROAD_QUERY_DIGEST = '8cc8aba7d9bbc4fec9887197c9a6548b6e2207f2170da39b2f64ac6153f41aee';
// プロシージャル配置結果の基準ダイジェスト。配置仕様を意図的に変えたときだけ更新する。
// 更新履歴: 0f1833c（平面パーキング追加）、8bd3e89（道路クリアランスによる建物フットプリントの切り詰め・除去、
// 駅セットバック、曲線道路レイアウト基準の道路線分）、
// 9e8253c・bc3a8af（線路の分岐・駅のエッジ化・建物の多様化）、117a136（公園と広場の境・水辺のレンガ縁）で配置仕様が変わったため再取得した。
const BASELINE_ENVIRONMENT_DIGEST = '2d0471f62841dca05ba5f97086d4bf5b3301b5a689d45d1bfd8029eba53fc460';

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
    const environmentDigest = placementDigest(environment);
    const roadQueryDigest = placementDigest(results);
    const hypot = vi.spyOn(Math, 'hypot');
    let exactDistances: number;
    try {
      runRoadQueries(input);
      exactDistances = hypot.mock.calls.length;
    } finally {
      hypot.mockRestore();
    }
    console.log(
      `[ROAD_PLACEMENT] environment=${environmentDigest} | roadQuery=${roadQueryDigest} | hypot=${exactDistances}`,
    );
    expect(roadQueryDigest).toBe(BASELINE_ROAD_QUERY_DIGEST);
    expect(environmentDigest).toBe(BASELINE_ENVIRONMENT_DIGEST);
    expect(exactDistances / SAMPLE_COUNT).toBeLessThan(MAX_EXACT_DISTANCES_PER_QUERY);
  });
});
