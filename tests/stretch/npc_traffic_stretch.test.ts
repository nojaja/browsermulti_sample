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
 * @param spread 車両配置半径の倍率（台数に応じて広げると車両密度を一定に保てる）
 * @returns 構築したワールド
 */
function createTrafficWorld(npcVehicles: number, peds: number, spread = 1): WorldState {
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
    const dist = (10 + (i % 8) * 7) * spread;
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

/** スケーリング計測の基準台数（この台数で配置倍率 1 = 半径 10〜59m） */
const SCALING_BASE_VEHICLES = 40;

/** スケーリング計測の反復回数（最小値を採用して CPU 負荷の揺らぎを除く） */
const SCALING_REPEATS = 3;
/**
 * 許容するスケーリング指数の上限（O(N^2) の指数 2 を十分下回ること）。
 * 密度一定での実測は 1.1 前後。車線追従など台数比例の処理が支配的なため、前方車両探索を全車両走査へ戻しても
 * 1.3 程度にしかならない。探索の正しさは lane_driver_* 単体テスト、負荷は 1 ティック予算の検証で担保する。
 */
const MAX_SCALING_EXPONENT = 1.5;

/**
 * 指定台数の NPC 交通車両で stepTraffic を 120 ティック回した合計時間と、実際に走行した車両数を測る。
 * 配置半径を台数の平方根に比例させて車両密度を一定に保ち、近傍車両数の増加（密度起因の N^2）ではなく
 * 台数そのものに対する計算量を測る。
 * @param n 配置を試みる NPC 交通車両の台数
 * @returns 合計時間（ms）と計測中の NPC 交通車両数（配置失敗・デスポーン分を除いた実数）
 */
function measureTrafficTotal(n: number): { ms: number; vehicles: number } {
  const w = createTrafficWorld(n, 60, Math.sqrt(n / SCALING_BASE_VEHICLES));
  runTrafficTicks(w, WARMUP);
  const vehicles = [...w.vehicles.values()].filter((v) => v.isNpc && v.aiDriver).length;
  return { ms: summarize(runTrafficTicks(w, 120)).total, vehicles };
}

/**
 * 2 つの台数を交互に複数回計測し、それぞれ最短の合計時間を返す。
 * @param small 小さい方の台数
 * @param large 大きい方の台数
 * @returns 台数ごとの最短計測結果
 */
function measureTrafficScaling(
  small: number,
  large: number,
): { small: { ms: number; vehicles: number }; large: { ms: number; vehicles: number } } {
  let bestSmall = { ms: Infinity, vehicles: 0 };
  let bestLarge = { ms: Infinity, vehicles: 0 };
  for (let i = 0; i < SCALING_REPEATS; i++) {
    const s = measureTrafficTotal(small);
    if (s.ms < bestSmall.ms) bestSmall = s;
    const l = measureTrafficTotal(large);
    if (l.ms < bestLarge.ms) bestLarge = l;
  }
  return { small: bestSmall, large: bestLarge };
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

  it('NPC 交通車両 40→160 台（車両密度一定）で stepTraffic が O(N^2) にならないこと', () => {
    const { small, large } = measureTrafficScaling(SCALING_BASE_VEHICLES, SCALING_BASE_VEHICLES * 4);
    const timeRatio = large.ms / Math.max(0.5, small.ms);
    const countRatio = large.vehicles / small.vehicles;
    const exponent = Math.log(timeRatio) / Math.log(countRatio);
    console.log(
      `[TRAFFIC_SCALING] ${small.vehicles}台=${small.ms.toFixed(2)}ms ${large.vehicles}台=${large.ms.toFixed(2)}ms ` +
        `timeRatio=${timeRatio.toFixed(2)}x countRatio=${countRatio.toFixed(2)}x exponent=${exponent.toFixed(2)}`,
    );
    expect(countRatio).toBeGreaterThan(2);
    // 台数に対する時間の増加指数が O(N^2) の 2 を十分下回ること
    expect(exponent).toBeLessThan(MAX_SCALING_EXPONENT);
  });
});
