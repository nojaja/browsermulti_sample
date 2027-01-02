import { afterEach, expect, it, vi } from 'vitest';
import { MatchAudioDirector } from '../../src/game-app/app/MatchAudioDirector';
import { AudioEngine } from '../../src/game-app/engine/audio/AudioEngine';
import { mixOtherVehicleSkids } from '../../src/game-app/engine/audio/OtherVehicleSkids';
import { mixRoadNoise } from '../../src/game-app/engine/audio/RoadNoiseMix';
import { RoadNoisePlayer } from '../../src/game-app/engine/audio/RoadNoisePlayer';
import { computeEnginePitchAndCutoff } from '../../src/game-app/engine/audio/SoundModel';
import {
  CruiseEngines,
  limitVehicleMix,
  mixOtherVehicleEngines,
} from '../../src/game-app/engine/audio/VehicleEngineMix';
import { WorldState } from '../../src/game-app/game/WorldState';
import { createRecordingAudioContext } from '../helpers/audio/recordingAudioGraph';
import { PERF_TEST_MAP } from '../helpers/map/testMaps';
import { testMatchConfig } from '../helpers/world/testMatchConfig';

afterEach(() => vi.restoreAllMocks());
const DT = 1 / 60;
const FRAMES = 360;
type Mode = 'near' | 'far' | 'parked' | 'horn';

/**
 * 同じマップの聞き手の周りに車両を配置する。
 * @param count 車両数
 * @param mode 車両の走行状態
 * @returns 試合と音の観測点
 */
function traffic(count: number, mode: Mode) {
  const start = performance.now();
  const world = new WorldState(testMatchConfig({ mapId: PERF_TEST_MAP }), { seed: 12345 });
  const local = world.addPlayer('local', 'Local', false);
  for (let i = 1; i < 6; i++) world.addPlayer('p' + i, 'Bot', true);
  world.vehicles.clear();
  for (let i = 0; i < count; i++) {
    const x = local.x + (i % 16) * 4 - 30 + (mode === 'far' ? 150 : 0);
    const y = local.y + Math.floor(i / 16) * 5 - 18;
    const car = world.spawnVehicle('taxi', x, y, 0);
    if (mode !== 'parked') {
      car.driverId = 'npc' + i;
      car.isNpc = true;
      car.vx = 5 + (i % 13);
      car.honking = mode === 'horn';
    }
  }
  const director = new MatchAudioDirector(new AudioEngine());
  return { world, local, director, init: performance.now() - start };
}

/**
 * ウォームアップ後の時間を測る。
 * @param run 1フレームの処理
 * @returns 所要時間の統計（ミリ秒）
 */
function measure(run: () => void) {
  for (let i = 0; i < 100; i++) run();
  const samples = new Float64Array(FRAMES);
  let total = 0;
  for (let i = 0; i < FRAMES; i++) {
    const start = performance.now();
    run();
    samples[i] = performance.now() - start;
    total += samples[i];
  }
  samples.sort();
  return { total, avg: total / FRAMES, p99: samples[Math.ceil(FRAMES * 0.99) - 1], max: samples[FRAMES - 1] };
}

/**
 * Web Audio の記録用グラフで再生中の路面音源とノードの数を得る。
 * @param voices 再生指定
 * @returns 音源数とノード数
 */
function nodesFor(voices: ReturnType<typeof mixRoadNoise>) {
  const graph = createRecordingAudioContext(48000);
  const player = new RoadNoisePlayer(graph.ctx, graph.ctx.createBuffer(1, 96000, 48000), graph.destination);
  player.update(voices);
  const nodes = graph.nodes.length;
  player.update(voices);
  expect(graph.nodes.length).toBe(nodes);
  player.stop();
  return { nodes, sources: graph.ofKind('source').length };
}

/**
 * 空間音響の全体と個別の車両音の計算を独立に測る。
 * @param count 台数
 * @param mode 測定条件
 */
function profile(count: number, mode: Mode) {
  const { world, local, director, init } = traffic(count, mode);
  const cruise = new CruiseEngines();
  const spatial = measure(() => director.updateSpatialAmbienceForPlayer(world, local, false, DT));
  const parts = {
    road: measure(() => mixRoadNoise(world, local, DT)),
    engine: measure(() => mixOtherVehicleEngines(world.vehicles.values(), local, null, cruise)),
    skid: measure(() => mixOtherVehicleSkids(world.vehicles.values(), local, null)),
    signals: measure(() => director['scanNearbyVehicleAudio'](world, local)),
  };
  const sum = Object.values(parts).reduce((s, t) => s + t.total, 0);
  const shares = Object.fromEntries(Object.entries(parts).map(([k, t]) => [k, (100 * t.total) / sum]));
  const ground = vi.spyOn(world, 'getGroundElevationAt');
  const voices = mixRoadNoise(world, local, DT);
  const queries = ground.mock.calls.length;
  ground.mockRestore();
  console.log('SFX', JSON.stringify({ count, mode, init, spatial, parts, shares, queries, ...nodesFor(voices) }));
  expect(spatial.avg).toBeLessThan(1000 / 60);
}

it('周囲の車両数・停車・可聴距離・警笛の有無ごとに空間音響の負荷を測る', () => {
  for (const count of [32, 128]) profile(count, 'near');
  for (const mode of ['far', 'parked', 'horn'] as const) profile(128, mode);
});

it('上位8台が接地していれば残りの車両の地面を検索しない', () => {
  const { world, local } = traffic(128, 'near');
  const ground = vi.spyOn(world, 'getGroundElevationAt');
  const voices = mixRoadNoise(world, local, DT);
  expect(voices).toHaveLength(8);
  expect(ground.mock.calls.length).toBe(8);
});

it('空中の車両を飛ばして同音量の先着順と全車を調べた場合の再生指定を保つ', () => {
  const { world, local } = traffic(32, 'near');
  const cars = [...world.vehicles.values()];
  const expected = cars.flatMap((car, i) => {
    world.vehicles.clear();
    world.vehicles.set(car.id, car);
    car.x = local.x + (i % 2 === 0 ? 1 : -1);
    car.y = local.y;
    car.vx = i < 2 ? 18 : 12;
    car.z = world.getGroundElevationAt(car.x, car.y) + (i < 2 ? 3 : 0);
    return mixRoadNoise(world, local, DT);
  });
  world.vehicles.clear();
  for (const car of cars) world.vehicles.set(car.id, car);
  const ground = vi.spyOn(world, 'getGroundElevationAt');
  const actual = mixRoadNoise(world, local, DT);
  expect(actual).toEqual(limitVehicleMix(expected, 8, 0.32));
  expect(ground.mock.calls.length).toBe(10);
});

it('サイレンと警笛が停止中のタクシーでは警告音の距離を計算しない', () => {
  const { world, local, director } = traffic(128, 'parked');
  const distance = vi.spyOn(Math, 'hypot');
  try {
    director['scanNearbyVehicleAudio'](world, local);
    expect(distance).not.toHaveBeenCalled();
  } finally {
    distance.mockRestore();
  }
});

it('転倒していないプレイヤーの悲鳴判定で地面を調べない', () => {
  const { world, local, director } = traffic(32, 'far');
  const ground = vi.spyOn(world, 'getGroundElevationAt');
  director['playBlownPlayerScreams'](world, local);
  expect(ground).not.toHaveBeenCalled();
});

it('他車の再生倍率は元の音色計算と一致し、車体の共鳴計算を省く', () => {
  const { world } = traffic(1, 'near');
  const [car] = world.vehicles.values();
  const cruise = new CruiseEngines();
  car.isNpc = false;
  for (const category of ['taxi', 'compact', 'bus', 'tank', 'proto_bike', 'ev_delivery_truck'] as const) {
    car.category = category;
    for (const speed of [0, 3, 14, 40, 90]) {
      const expected = computeEnginePitchAndCutoff(speed, car.gear, category).playbackRate;
      expect(cruise.playbackRateOf(car, speed)).toBe(expected);
    }
  }
  car.category = 'taxi';
  const power = vi.spyOn(Math, 'pow');
  try {
    cruise.playbackRateOf(car, 14);
    expect(power).not.toHaveBeenCalled();
  } finally {
    power.mockRestore();
  }
});
