import { describe, expect, it } from 'vitest';
import { WorldState } from '../../src/game-app/game/WorldState';
import { PERF_TEST_MAP } from '../helpers/testMaps';

/** 計測対象（test:mutation:game:npc:traffic の範囲 = src/game/npc/traffic/**）のサブシステム名 */
type TrafficPart = 'avoidance' | 'driving' | 'spawner';

/** メソッド単位の計測値 */
interface MethodStat {
  /** 包含時間の合計（ms） */
  ms: number;
  /** 呼び出し回数 */
  calls: number;
}

/**
 * 交通シミュレーション負荷用のワールドを作る。
 * @param npcVehicles プレイヤー周囲に配置する NPC 交通車両の台数
 * @param peds 配置する歩行者数
 * @returns 構築したワールド
 */
function createTrafficWorld(npcVehicles: number, peds: number): WorldState {
  const world = new WorldState(
    {
      mode: 'points',
      mapId: PERF_TEST_MAP,
      targetValue: 100000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    },
    { seed: 4242 },
  );
  const p1 = world.addPlayer('p1', 'Human', false);
  const categories = ['sedan', 'sedan', 'compact', 'truck', 'taxi', 'bus'] as const;
  for (let i = 0; i < npcVehicles; i++) {
    const angle = (i / npcVehicles) * Math.PI * 2;
    const dist = 10 + (i % 8) * 7;
    world.npcManager.spawnNpcVehicle(
      categories[i % categories.length],
      p1.x + Math.cos(angle) * dist,
      p1.y + Math.sin(angle) * dist,
      angle,
      undefined,
      true,
    );
  }
  for (let i = 0; i < peds; i++) {
    const angle = (i / peds) * Math.PI * 2;
    const dist = 4 + (i % 6) * 5;
    world.npcManager.spawnPedestrian('civilian', p1.x + Math.cos(angle) * dist, p1.y + Math.sin(angle) * dist);
  }
  return world;
}

/**
 * 交通マネージャーの内部サブシステムを取り出す。
 * @param world 対象ワールド
 * @returns サブシステムと stepTraffic を持つマネージャー
 */
function trafficParts(world: WorldState) {
  const tm = world.npcManager.trafficManager as unknown as Record<TrafficPart, Record<string, unknown>> & {
    stepTraffic(dt: number): void;
  };
  return tm;
}

/**
 * サブシステムのプロトタイプメソッドをすべて包含時間計測でラップする。
 * @param world 対象ワールド
 * @param stats 計測結果の格納先（"part.method" → 計測値）
 */
function instrumentTraffic(world: WorldState, stats: Map<string, MethodStat>): void {
  const tm = trafficParts(world);
  for (const part of ['avoidance', 'driving', 'spawner'] as const) {
    const obj = tm[part];
    const proto = Object.getPrototypeOf(obj) as Record<string, unknown>;
    for (const key of Object.getOwnPropertyNames(proto)) {
      const orig = proto[key];
      if (key === 'constructor' || typeof orig !== 'function') continue;
      const stat: MethodStat = { ms: 0, calls: 0 };
      stats.set(`${part}.${key}`, stat);
      /**
       * 元のメソッドを呼び、包含時間と呼び出し回数を加算する計測ラッパー
       * @param args 元メソッドの引数
       * @returns 元メソッドの戻り値
       */
      obj[key] = function (this: unknown, ...args: unknown[]) {
        const t0 = performance.now();
        const res = (orig as (...a: unknown[]) => unknown).apply(this, args);
        stat.ms += performance.now() - t0;
        stat.calls++;
        return res;
      };
    }
  }
}

/**
 * stepTraffic を指定ティック数だけ実行し、ティックごとの所要時間を返す。
 * @param world 対象ワールド
 * @param ticks 実行ティック数
 * @returns ティックごとの所要時間（ms）
 */
function runTrafficTicks(world: WorldState, ticks: number): number[] {
  const tm = trafficParts(world);
  const samples: number[] = [];
  for (let i = 0; i < ticks; i++) {
    const t0 = performance.now();
    tm.stepTraffic(1 / 60);
    samples.push(performance.now() - t0);
  }
  return samples;
}

/**
 * 所要時間サンプルの要約を返す。
 * @param samples 所要時間サンプル（ms）
 * @returns 合計・平均・p99・最大
 */
function summarize(samples: number[]): { total: number; avg: number; p99: number; max: number } {
  const sorted = [...samples].sort((a, b) => a - b);
  const total = samples.reduce((s, v) => s + v, 0);
  return {
    total,
    avg: total / samples.length,
    p99: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))],
    max: sorted[sorted.length - 1],
  };
}

/**
 * 要約を1行の文字列にする。
 * @param s 要約
 * @returns 表示用文字列
 */
function fmt(s: ReturnType<typeof summarize>): string {
  return `total=${s.total.toFixed(2)}ms avg=${s.avg.toFixed(3)}ms p99=${s.p99.toFixed(3)}ms max=${s.max.toFixed(3)}ms`;
}

const VEHICLES = 120;
const PEDS = 120;
const WARMUP = 30;
const TICKS = 240;

/**
 * アブレーション用: 常に false を返す（判定を無効化する）
 * @returns false
 */
function stubFalse(): boolean {
  return false;
}

/**
 * アブレーション用: 何もしない（処理を無効化する）
 */
function stubNoop(): void {}

/** アブレーション: サブシステムの1メソッドを無効化したときの差分を測る */
const ABLATIONS: Array<{ label: string; part: TrafficPart; method: string; stub: (...a: unknown[]) => unknown }> = [
  { label: '前方歩行者検知 OFF', part: 'avoidance', method: 'hasActorAhead', stub: stubFalse },
  { label: '人口管理(スポーン/デスポーン) OFF', part: 'spawner', method: 'manageTrafficPopulation', stub: stubNoop },
  { label: '特殊車両ギミック OFF', part: 'driving', method: 'updateSpecialVehicleFeatures', stub: stubNoop },
  { label: 'サイレン譲り判定 OFF', part: 'driving', method: 'shouldYieldToNearbySiren', stub: stubFalse },
];

/**
 * 指定台数の NPC 交通車両で stepTraffic を 120 ティック回した合計時間を測る
 * @param n NPC 交通車両の台数
 * @returns 合計時間（ms）
 */
function measureTrafficTotal(n: number): number {
  const w = createTrafficWorld(n, 60);
  runTrafficTicks(w, WARMUP);
  return summarize(runTrafficTicks(w, 120)).total;
}

describe('Stretch / NPC 交通（src/game/npc/traffic）プロファイリング (tests/stretch)', () => {
  it('stepTraffic のメソッド別内訳・p99/max・アブレーションを出力し 60fps バジェット内に収まること', () => {
    const tInit0 = performance.now();
    const world = createTrafficWorld(VEHICLES, PEDS);
    const initMs = performance.now() - tInit0;
    runTrafficTicks(world, WARMUP);

    const stats = new Map<string, MethodStat>();
    instrumentTraffic(world, stats);
    const base = summarize(runTrafficTicks(world, TICKS));
    const npcCount = [...world.vehicles.values()].filter((v) => v.isNpc && v.aiDriver).length;
    console.log(
      `[TRAFFIC_PROFILE] init=${initMs.toFixed(1)}ms npcVehicles=${npcCount} peds=${world.npcManager.pedestrians.length} ticks=${TICKS}`,
    );
    console.log(`[TRAFFIC_PROFILE] stepTraffic(instrumented) ${fmt(base)}`);
    const ranked = [...stats.entries()].filter(([, s]) => s.calls > 0).sort((a, b) => b[1].ms - a[1].ms);
    for (const [k, s] of ranked.slice(0, 25)) {
      console.log(
        `  - ${k.padEnd(52)} ${s.ms.toFixed(2).padStart(8)}ms (${((s.ms / base.total) * 100).toFixed(1).padStart(5)}%) calls=${s.calls}`,
      );
    }

    // 計測ラッパーなしの素の値（アブレーションの基準）
    const plainWorld = createTrafficWorld(VEHICLES, PEDS);
    runTrafficTicks(plainWorld, WARMUP);
    const plain = summarize(runTrafficTicks(plainWorld, TICKS));
    console.log(`[TRAFFIC_ABLATION] baseline(plain)                 ${fmt(plain)}`);
    for (const a of ABLATIONS) {
      const w = createTrafficWorld(VEHICLES, PEDS);
      runTrafficTicks(w, WARMUP);
      trafficParts(w)[a.part][a.method] = a.stub;
      const s = summarize(runTrafficTicks(w, TICKS));
      console.log(`[TRAFFIC_ABLATION] ${a.label.padEnd(30)} ${fmt(s)} (Δavg=${(plain.avg - s.avg).toFixed(3)}ms)`);
    }

    expect(npcCount).toBeGreaterThan(VEHICLES * 0.5);
    // 交通シミュレーション単体で 1 ティック 60fps バジェットの 1/4（4ms）以内に収まること
    expect(plain.avg).toBeLessThan(4);
    expect(plain.p99).toBeLessThan(16.67);
  });

  it('NPC 交通車両 40→160 台で stepTraffic が O(N^2) にならないこと', () => {
    const small = Math.max(0.5, measureTrafficTotal(40));
    const large = measureTrafficTotal(160);
    console.log(
      `[TRAFFIC_SCALING] 40台=${small.toFixed(2)}ms 160台=${large.toFixed(2)}ms ratio=${(large / small).toFixed(2)}x`,
    );
    // 4 倍の台数で O(N^2)=16 倍 未満（最適化前の前方車両探索は 9.7〜11.6 倍だった）
    expect(large / small).toBeLessThan(9);
  });
});
