import { describe, expect, it } from 'vitest';
import { getProjectTerrainSurface } from '../../src/domain/road/roadCorridor';
import { getProjectRoadSurfaces, getProjectWalkSurface } from '../../src/domain/road/walkSurface';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { WorldState } from '../../src/game-app/game/WorldState';
import type { MapId } from '../../src/map/MapSpecs';
import { PERF_TEST_MAP, readTestMapProject, TERRAIN_TEST_MAP } from '../helpers/testMaps';

/**
 * 接地高さ・遮蔽判定クエリ（地面標高・路面・擁壁・高架・建物）の単価計測と等価性検証。
 * world_stretch の CPU プロファイルで WorldState.step() の 25〜30% を占めた
 * getGroundElevationAt / isPointBlocked の末端処理を対象とする。
 * 等価性は「全サンプル点の戻り値のビット列ハッシュ」が基準値と一致することで確認する。
 */

/** 1 マップあたりのサンプル点数 */
const SAMPLE_COUNT = 60000;

/** 計測するクエリ（ラベル）の一覧 */
const QUERY_LABELS = [
  'terrain.meshHeightAt',
  'walk.heightAt',
  'walk.heightAtForZ',
  'walk.isRetainingWallBlocked',
  'walk.isViaductBlocked',
  'walk.contains',
  'road.isRoad',
  'road.isSidewalk',
  'road.sidewalkHeightAt',
  'world.getGroundElevationAt',
  'world.getGroundElevationAt(z)',
  'world.isPointBlocked(0.5)',
  'world.isPointBlocked(0.5,z)',
  'world.isPointBlocked(1.2,z)',
] as const;

/** 計測するクエリのラベル */
type QueryLabel = (typeof QUERY_LABELS)[number];

/** クエリの対象（ワールドと地形・路面） */
interface QueryTargets {
  world: WorldState;
  terrain: ReturnType<typeof getProjectTerrainSurface>;
  walk: ReturnType<typeof getProjectWalkSurface>;
  road: ReturnType<typeof getProjectRoadSurfaces>;
}

/** 1 クエリの計測結果 */
interface QueryResult {
  /** 1 回あたりの所要時間 [ns] */
  nsPerCall: number;
  /** 戻り値のビット列ハッシュ */
  hash: string;
}

/**
 * テスト用のシード付き乱数（Mulberry32）
 * @param seed シード
 * @returns [0, 1) の乱数を返す関数
 */
function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** サンプル点（x, y, アクター高さ） */
interface SamplePoints {
  xs: Float64Array;
  ys: Float64Array;
  zs: Float64Array;
}

/**
 * マップ全体の一様サンプルに、擁壁・高架壁高欄の近傍サンプルを混ぜた点群を作る
 * （一様サンプルだけでは擁壁・高架の判定分岐をほとんど通らないため）
 * @param project マッププロジェクト
 * @param seed 乱数シード
 * @returns サンプル点
 */
function buildSamplePoints(project: MapProject, seed: number): SamplePoints {
  const ws = getProjectWalkSurface(project);
  const rand = mulberry32(seed);
  const width = project.spec.chunksX * 200;
  const height = (project.spec.chunksY ?? project.spec.chunksX) * 200;
  const segs = [...(ws.retainingWalls ?? []), ...(ws.viaductBarriers ?? [])];
  const pts: SamplePoints = {
    xs: new Float64Array(SAMPLE_COUNT),
    ys: new Float64Array(SAMPLE_COUNT),
    zs: new Float64Array(SAMPLE_COUNT),
  };
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const seg = segs.length > 0 && i % 3 === 0 ? segs[Math.floor(rand() * segs.length)] : null;
    if (seg) {
      const t = rand();
      pts.xs[i] = seg.x0 + (seg.x1 - seg.x0) * t + (rand() - 0.5) * 3;
      pts.ys[i] = seg.y0 + (seg.y1 - seg.y0) * t + (rand() - 0.5) * 3;
    } else {
      pts.xs[i] = rand() * width;
      pts.ys[i] = rand() * height;
    }
    pts.zs[i] = rand() * 14 - 1;
  }
  return pts;
}

/**
 * 数値列のビット列から FNV-1a 風の 32bit ハッシュを積み上げる
 * @param h 現在のハッシュ
 * @param view 変換用 DataView
 * @param value 追加する値
 * @returns 更新後のハッシュ
 */
function mixHash(h: number, view: DataView, value: number): number {
  view.setFloat64(0, value);
  let out = h;
  for (let k = 0; k < 8; k++) {
    out = Math.imul(out ^ view.getUint8(k), 16777619) >>> 0;
  }
  return out;
}

/** 計測の繰り返し回数（最小値を採用して GC・他プロセスの割り込みによるブレを除く） */
const MEASURE_REPEATS = 5;

/**
 * ラベルのクエリを 1 点で実行し、結果を数値で返す
 * @param t クエリの対象
 * @param label クエリのラベル
 * @param x ワールド X
 * @param y ワールド Y
 * @param z アクター高さ
 * @returns 結果（null / boolean は数値へ変換）
 */
function runQuery(t: QueryTargets, label: QueryLabel, x: number, y: number, z: number): number {
  switch (label) {
    case 'terrain.meshHeightAt':
      return t.terrain.meshHeightAt(x, y);
    case 'walk.heightAt':
      return toNum(t.walk.heightAt(x, y));
    case 'walk.heightAtForZ':
      return toNum(t.walk.heightAtForZ?.(x, y, z));
    case 'walk.isRetainingWallBlocked':
      return toNum(t.walk.isRetainingWallBlocked?.(x, y, z, 0.5));
    case 'walk.isViaductBlocked':
      return toNum(t.walk.isViaductBlocked?.(x, y, z, 0.5));
    case 'walk.contains':
      return toNum(t.walk.contains?.(x, y));
    case 'road.isRoad':
      return toNum(t.road.isRoad(x, y));
    case 'road.isSidewalk':
      return toNum(t.road.isSidewalk(x, y));
    case 'road.sidewalkHeightAt':
      return toNum(t.road.sidewalkHeightAt?.(x, y));
    case 'world.getGroundElevationAt':
      return t.world.getGroundElevationAt(x, y);
    case 'world.getGroundElevationAt(z)':
      return t.world.getGroundElevationAt(x, y, z);
    case 'world.isPointBlocked(0.5)':
      return toNum(t.world.isPointBlocked(x, y, 0.5));
    case 'world.isPointBlocked(0.5,z)':
      return toNum(t.world.isPointBlocked(x, y, 0.5, z));
    case 'world.isPointBlocked(1.2,z)':
      return toNum(t.world.isPointBlocked(x, y, 1.2, z));
  }
}

/**
 * クエリを全サンプルで実行し、単価と戻り値ハッシュを返す（ウォームアップ後、MEASURE_REPEATS 回の最小値）
 * @param t クエリの対象
 * @param label クエリのラベル
 * @param pts サンプル点
 * @returns 計測結果
 */
function measureQuery(t: QueryTargets, label: QueryLabel, pts: SamplePoints): QueryResult {
  const { xs, ys, zs } = pts;
  for (let i = 0; i < SAMPLE_COUNT; i++) runQuery(t, label, xs[i], ys[i], zs[i]);
  const view = new DataView(new ArrayBuffer(8));
  let hash = 2166136261;
  const results = new Float64Array(SAMPLE_COUNT);
  let best = Infinity;
  for (let rep = 0; rep < MEASURE_REPEATS; rep++) {
    const t0 = performance.now();
    for (let i = 0; i < SAMPLE_COUNT; i++) results[i] = runQuery(t, label, xs[i], ys[i], zs[i]);
    best = Math.min(best, performance.now() - t0);
  }
  for (let i = 0; i < SAMPLE_COUNT; i++) hash = mixHash(hash, view, results[i]);
  return { nsPerCall: (best * 1e6) / SAMPLE_COUNT, hash: hash.toString(16).padStart(8, '0') };
}

/**
 * null を -1e9 へ、boolean を 0/1 へ変換する
 * @param v 値
 * @returns 数値
 */
function toNum(v: number | boolean | null | undefined): number {
  if (v === null || v === undefined) return -1e9;
  if (typeof v === 'boolean') return v ? 1 : 0;
  return v;
}

/**
 * マップ 1 枚分のクエリ対象を作る
 * @param project マッププロジェクト
 * @param mapId マップ ID
 * @returns クエリの対象
 */
function buildQueryTargets(project: MapProject, mapId: MapId): QueryTargets {
  const world = new WorldState(
    { mode: 'points', mapId, targetValue: 1, timeLimitSec: 300, copsEnabled: false, maxWantedLevel: 4 },
    { seed: 1, project },
  );
  return {
    world,
    terrain: getProjectTerrainSurface(project),
    walk: getProjectWalkSurface(project),
    road: getProjectRoadSurfaces(project),
  };
}

/**
 * 基準の戻り値ハッシュ（マップ → クエリ名 → ハッシュ）。地形・道路の仕様を意図的に変えたときだけ更新する。
 * 最適化で 1 ビットでも結果が変わればここで検出する。
 * 更新履歴: 8e88278（鉄道の接続部）、1b656f4（高架の当たり判定）、57c09e7（路面の地形への潜り防止）、
 * 9773a80（道路脇の斜面・地面の切り下げ）で仕様が変わったため再取得した。
 */
const GOLDEN_HASHES: Record<string, Record<string, string>> = {
  [PERF_TEST_MAP]: {
    'terrain.meshHeightAt': '47828ac5',
    'walk.heightAt': '634030c9',
    'walk.heightAtForZ': 'd2c9cfe2',
    'walk.isRetainingWallBlocked': 'ba2879c5',
    'walk.isViaductBlocked': '485c8085',
    'walk.contains': '39c88905',
    'road.isRoad': 'f0b67245',
    'road.isSidewalk': 'dde88b85',
    'road.sidewalkHeightAt': '4538bd9a',
    'world.getGroundElevationAt': '6a883719',
    'world.getGroundElevationAt(z)': 'd711d559',
    'world.isPointBlocked(0.5)': '51dd1e65',
    'world.isPointBlocked(0.5,z)': 'dddc8ea5',
    'world.isPointBlocked(1.2,z)': 'e719960a',
  },
  [TERRAIN_TEST_MAP]: {
    'terrain.meshHeightAt': 'ca51923c',
    'walk.heightAt': 'eafc42d8',
    'walk.heightAtForZ': '784c04ab',
    'walk.isRetainingWallBlocked': '8858c12a',
    'walk.isViaductBlocked': 'd6b07c4a',
    'walk.contains': 'df1e730a',
    'road.isRoad': 'dd398c65',
    'road.isSidewalk': '3a20c105',
    'road.sidewalkHeightAt': 'b2809f18',
    'world.getGroundElevationAt': 'eafc42d8',
    'world.getGroundElevationAt(z)': '784c04ab',
    'world.isPointBlocked(0.5)': '09bccae5',
    'world.isPointBlocked(0.5,z)': '0643fcca',
    'world.isPointBlocked(1.2,z)': 'f47673ca',
  },
};

/**
 * 1 回あたりの上限 [ns]（60fps 予算から導いた値）。
 * 重い Bot の経路探索（A* 900 反復 × 8 方向）は 1 ティックで遮蔽判定・接地高さを最大約 1 万回呼ぶため、
 * 1 万回 × 1500ns = 15ms がフレーム予算 16.67ms に収まることを求める。
 * 単独実行時の実測（perf_test, 5 回の最小値）は最適化前 332 / 498 / 660ns → 最適化後 180〜230 / 315〜400 / 465〜560ns。
 * ns 単位の計測は全 stretch 並列実行時に 2 倍以上ぶれるため、改善幅の比較はログで行い、結果の一致はハッシュで厳密に確かめる。
 */
const QUERY_BUDGET_NS: Readonly<Record<string, number>> = {
  'world.getGroundElevationAt': 1500,
  'world.getGroundElevationAt(z)': 1500,
  'world.isPointBlocked(0.5,z)': 1500,
};

/** ワールド等価性検証で進めるティック数 */
const WORLD_TICKS = 600;
/** 60fps の 1 ティック予算 [ms] */
const FRAME_BUDGET_MS = 1000 / 60;

/**
 * 高負荷な検証用ワールドを作る（world_stretch と同じ構成: プレイヤー 6 人・追加車両 30 台・歩行者 80 人・警察あり）
 * @returns ワールド
 */
function createHeavyWorld(): WorldState {
  const world = new WorldState(
    {
      mode: 'points',
      mapId: PERF_TEST_MAP,
      targetValue: 100000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    },
    { seed: 12345 },
  );
  const p1 = world.addPlayer('p1', 'Human', false);
  for (let i = 1; i < 6; i++) world.addPlayer(`bot_${i}`, `Bot-${i}`, true);
  p1.wantedLevel = 3;
  for (let i = 0; i < 30; i++) {
    const angle = (i / 30) * Math.PI * 2;
    const dist = 12 + (i % 5) * 8;
    world.spawnVehicle(
      i % 4 === 0 ? 'police' : 'taxi',
      p1.x + Math.cos(angle) * dist,
      p1.y + Math.sin(angle) * dist,
      angle,
      i % 4 === 0,
    );
  }
  for (let i = 0; i < 80; i++) {
    const angle = (i / 80) * Math.PI * 2;
    const dist = 5 + (i % 6) * 4;
    world.npcManager.spawnPedestrian(
      i % 5 === 0 ? 'cop' : 'civilian',
      p1.x + Math.cos(angle) * dist,
      p1.y + Math.sin(angle) * dist,
    );
  }
  return world;
}

/**
 * アクターの位置・向き・体力をハッシュへ積む
 * @param h 現在のハッシュ
 * @param view 変換用 DataView
 * @param actor アクター
 * @returns 更新後のハッシュ
 */
function mixActor(h: number, view: DataView, actor: object): number {
  const a = actor as Record<string, unknown>;
  let out = h;
  for (const key of ['x', 'y', 'z', 'angle', 'hp', 'vx', 'vy']) {
    const v = a[key];
    if (typeof v === 'number') out = mixHash(out, view, v);
  }
  return out;
}

/**
 * ワールド全体の状態（全プレイヤー・車両・歩行者と乱数の消費位置）のハッシュ
 * @param world ワールド
 * @returns ハッシュ
 */
function hashWorldState(world: WorldState): string {
  const view = new DataView(new ArrayBuffer(8));
  let h = 2166136261;
  for (const p of world.players.values()) h = mixActor(h, view, p);
  for (const v of world.vehicles.values()) h = mixActor(h, view, v);
  for (const ped of world.npcManager.pedestrians) h = mixActor(h, view, ped);
  h = mixHash(h, view, world.random.next());
  return h.toString(16).padStart(8, '0');
}

/**
 * WORLD_TICKS ティック後の基準ワールド状態ハッシュ。車両・NPC・地形の仕様を意図的に変えたときだけ更新する。
 * 更新履歴: 58afbaf〜010919f の車両・Bot・NPC・列車・地形の仕様変更を反映して再取得した。
 */
const GOLDEN_WORLD_HASH = 'cccacd82';

describe('Stretch / 接地高さ・遮蔽判定クエリの単価と等価性 (tests/stretch)', () => {
  for (const mapId of [PERF_TEST_MAP, TERRAIN_TEST_MAP]) {
    it(`${mapId}: 全クエリの戻り値が基準値と一致し、接地高さ・遮蔽判定が60fps 予算から導いた単価内に収まること`, () => {
      const project = readTestMapProject(mapId);
      const targets = buildQueryTargets(project, mapId);
      const pts = buildSamplePoints(project, 20261221);
      const results = new Map<string, QueryResult>();
      const lines: string[] = [];
      for (const label of QUERY_LABELS) {
        const r = measureQuery(targets, label, pts);
        results.set(label, r);
        lines.push(`  - ${label.padEnd(32)}: ${r.nsPerCall.toFixed(1).padStart(7)} ns/call  hash=${r.hash}`);
      }
      console.log(`[GROUND_QUERY_STRETCH] ${mapId} (${SAMPLE_COUNT} samples)\n${lines.join('\n')}`);

      const golden = GOLDEN_HASHES[mapId];
      for (const label of QUERY_LABELS) {
        expect(results.get(label)?.hash, label).toBe(golden[label]);
      }
      for (const [label, budget] of Object.entries(QUERY_BUDGET_NS)) {
        expect(results.get(label)?.nsPerCall, label).toBeLessThan(budget);
      }
    }, 120000);
  }

  it(`高負荷ワールドを ${WORLD_TICKS} ティック進めた状態が基準値と一致し、平均・p99 が 60fps 予算内に収まること`, () => {
    const world = createHeavyWorld();
    const ticks = new Float64Array(WORLD_TICKS);
    for (let seq = 0; seq < WORLD_TICKS; seq++) {
      world.applyInput('p1', {
        seq,
        moveX: Math.sin(seq * 0.1),
        moveY: -1,
        aimAngle: seq * 0.1,
        actions: seq % 10 === 0 ? 1 : 0,
      });
      const t0 = performance.now();
      world.step(1 / 60);
      ticks[seq] = performance.now() - t0;
    }
    const sorted = Float64Array.from(ticks).sort();
    const avg = ticks.reduce((sum, t) => sum + t, 0) / WORLD_TICKS;
    const p99 = sorted[Math.floor(WORLD_TICKS * 0.99)];
    const hash = hashWorldState(world);
    console.log(
      `[GROUND_QUERY_WORLD] ${WORLD_TICKS} ticks avg=${avg.toFixed(3)}ms p99=${p99.toFixed(3)}ms max=${sorted[WORLD_TICKS - 1].toFixed(3)}ms hash=${hash}`,
    );
    expect(hash).toBe(GOLDEN_WORLD_HASH);
    expect(avg).toBeLessThan(FRAME_BUDGET_MS);
    expect(p99).toBeLessThan(FRAME_BUDGET_MS);
  }, 120000);
});
