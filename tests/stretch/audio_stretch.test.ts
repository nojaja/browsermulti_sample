import { describe, expect, it, vi } from 'vitest';
import { MatchAudioDirector } from '../../src/game-app/app/MatchAudioDirector';
import { AudioEngine } from '../../src/game-app/engine/audio/AudioEngine';
import { TrainChimeSynth } from '../../src/game-app/engine/audio/TrainChimeAudio';
import { TrainRunSynth } from '../../src/game-app/engine/audio/TrainRunAudio';
import { computeE231Vvvf, type TrainRunPlayback } from '../../src/game-app/engine/audio/TrainRunModel';
import { VvvfPwmCore } from '../../src/game-app/engine/audio/VvvfPwmCore';
import { WorldState } from '../../src/game-app/game/WorldState';
import { createRecordingAudioContext, type RecordedNode, type RecordingAudio } from '../helpers/recordingAudioGraph';
import { PERF_TEST_MAP, readTestMapProject } from '../helpers/testMaps';

/** 60fps の 1 フレームの長さ [ms] */
const FRAME_BUDGET_MS = 1000 / 60;
const RATE = 48000;

/**
 * 処理時間の統計を出力する
 * @param label 名前
 * @param samples 時間の列 [ms]
 * @returns 平均・p99・最大
 */
function report(label: string, samples: number[]): { avg: number; p99: number; max: number } {
  const sorted = [...samples].sort((a, b) => a - b);
  const avg = samples.reduce((s, v) => s + v, 0) / samples.length;
  const stats = { avg, p99: sorted[Math.floor(sorted.length * 0.99)], max: sorted[sorted.length - 1] };
  console.log(`[audio] ${label}: avg ${avg.toFixed(4)} / p99 ${stats.p99.toFixed(3)} / max ${stats.max.toFixed(3)} ms`);
  return stats;
}

/**
 * 繰り返し実行して 1 回ごとの時間を測る
 * @param count 回数
 * @param run 処理
 * @returns 時間の列 [ms]
 */
function sample(count: number, run: (i: number) => void): number[] {
  return Array.from({ length: count }, (_, i) => {
    const start = performance.now();
    run(i);
    return performance.now() - start;
  });
}

const TRAIN: TrainRunPlayback = {
  id: 'train',
  speed: 28,
  drive: 'coast',
  distance: 10,
  pan: 0,
  structure: { viaduct: true, tunnel: false },
  dtSec: 1 / 60,
};

/**
 * 出力までつながっていて、鳴らすための計算が続く音源の数
 * @param audio 記録付きの音声
 * @returns 音源の数
 */
function countLiveLoops(audio: RecordingAudio): number {
  /**
   * 切り離されずに出力へ届くか
   * @param node ノード
   * @returns 届けば true
   */
  const reaches = (node: unknown): boolean =>
    node === audio.destination || ((node as RecordedNode).targets ?? []).some(reaches);
  return audio.nodes.filter((n) => n.startTime !== null && n.stopTime === null && reaches(n)).length;
}

describe('音の処理の負荷', () => {
  it('毎フレームの走査は、車両 120 台・プレイヤー 6 人でもフレームの予算に収まる', () => {
    const world = new WorldState(
      {
        mode: 'points',
        mapId: PERF_TEST_MAP,
        targetValue: 500,
        timeLimitSec: 60,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project: readTestMapProject(PERF_TEST_MAP) },
    );
    const local = world.addPlayer('local', 'Local', false);
    for (let i = 0; i < 5; i++) world.addPlayer(`p${i}`, `P${i}`, true);
    const [seed] = world.vehicles.values();
    for (let i = world.vehicles.size; i < 120; i++) {
      const copy = Object.assign(Object.create(Object.getPrototypeOf(seed)), seed, {
        id: `extra${i}`,
        driverId: 'npc',
      });
      copy.x = local.x + (i % 12) * 8 - 48;
      copy.y = local.y + Math.floor(i / 12) * 8 - 40;
      world.vehicles.set(copy.id, copy);
    }
    const audio = new AudioEngine();
    vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => {});
    const director = new MatchAudioDirector(audio);
    const { avg } = report(
      `走査（車両 ${world.vehicles.size} 台・信号 ${world.map.trafficLightZones.length} 基）`,
      sample(600, () => director.updatePlayerAudio(world, local, null, 1 / 60, null)).slice(100),
    );
    expect(avg).toBeLessThan(FRAME_BUDGET_MS * 0.05);
  });

  it('インバーター音の合成は、音の長さの 5% 未満の時間で終わる', () => {
    const block = new Float32Array(128);
    for (const kmh of [5, 30, 60]) {
      const core = new VvvfPwmCore(RATE, () => 0.5);
      core.params = computeE231Vvvf(kmh, 'power');
      const { avg } = report(
        `インバーター 1 秒分（${kmh}km/h）`,
        sample(6, () => {
          for (let i = 0; i < RATE / 128; i++) core.process(block);
        }).slice(2),
      );
      expect(avg).toBeLessThan(50);
    }
  });

  it('発車メロディは、1 フレームに 150 個を超える音声ノードを作らない', () => {
    const audio = createRecordingAudioContext(RATE);
    const synth = new TrainChimeSynth(audio.ctx, audio.destination);
    const perFrame: number[] = [];
    let playback = null as ReturnType<TrainChimeSynth['playDepartureMelody']>;
    for (let frame = 0; frame < 60 * 60; frame++) {
      Object.assign(audio.ctx, { currentTime: frame / 60 });
      const before = audio.nodes.length;
      if (frame === 0) playback = synth.playDepartureMelody(0.2, 0);
      else playback?.setDistance(10);
      perFrame.push(audio.nodes.length - before);
    }
    console.log(`[audio] 発車メロディのノード: 合計 ${audio.nodes.length} / 1 フレームの最大 ${Math.max(...perFrame)}`);
    expect(audio.nodes.length).toBeGreaterThan(1000);
    expect(Math.max(...perFrame)).toBeLessThanOrEqual(150);
  });

  it('駅の音は、2 回目以降に残響の波形を作り直さない', () => {
    const audio = createRecordingAudioContext(RATE);
    const synth = new TrainChimeSynth(audio.ctx, audio.destination);
    /** 接近チャイムと発車メロディを 1 回ずつ鳴らす */
    const run = () => {
      synth.playApproachChime(0.2, performance.now() * 1e6);
      synth.playDepartureMelody(0.2, performance.now() * 1e6);
    };
    run();
    const before = audio.buffers.length;
    report('駅の音の再生（2 回目以降）', sample(10, run));
    expect(audio.buffers.length).toBe(before);
  });

  it('停車中の電車は、聞こえない音の計算を止める', () => {
    const audio = createRecordingAudioContext(RATE);
    const synth = new TrainRunSynth(audio.ctx, audio.destination, audio.ctx.createBuffer(1, RATE * 2, RATE));
    const live = { coast: 0, stopped: 0 };
    for (let i = 0; i < 180; i++) {
      Object.assign(audio.ctx, { currentTime: i / 60 });
      const isStopped = i >= 90;
      synth.update(isStopped ? { ...TRAIN, speed: 0, drive: 'stopped' } : TRAIN);
      live[isStopped ? 'stopped' : 'coast'] = countLiveLoops(audio);
    }
    console.log(`[audio] 計算が続く音源: 惰行 ${live.coast} / 停車 ${live.stopped}`);
    expect(live.stopped).toBe(0);
  });
});
