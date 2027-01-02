import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildRailLineTracks } from '../../../../src/domain/rail/railLines';
import { type RailStructure, railStructureAt, type RailTrack } from '../../../../src/domain/rail/trainTracks';
import type { MapEdge, MapProject } from '../../../../src/domain/schema/mapSchema';
import { computeAirBrakeGain, VehicleAirBrakeTracker } from '../../../../src/game-app/engine/audio/AirBrakeAudio';
import { RailJointCounter, rightWheelOffsets } from '../../../../src/game-app/engine/audio/RailJointModel';
import { RailJointNoise } from '../../../../src/game-app/engine/audio/RailRoadNoise';
import { createTunnelImpulse, createViaductImpulse } from '../../../../src/game-app/engine/audio/TrainEnvironmentBus';
import { TrainRunSynth } from '../../../../src/game-app/engine/audio/TrainRunAudio';
import {
  computeE231Vvvf,
  computeTractionLevels,
  computeTrainRunGain,
  computeTrainRunLevels,
  resolveTrainDrive,
  TractionSoundTracker,
  type TractionState,
  TRAIN_RUN_MAX_DISTANCE,
  type TrainRunPlayback,
} from '../../../../src/game-app/engine/audio/TrainRunModel';
import { VVVF_GATE_OFF, VvvfPwmCore } from '../../../../src/game-app/engine/audio/VvvfPwmCore';
import { VEHICLES } from '../../../../src/game-app/game/constants';
import { advanceTrainSpeed } from '../../../../src/game-app/game/systems/vehicle/TrainRailController';
import { buildRailEdgeTracks } from '../../../../src/map/V3RuntimeBridge';
import { createRecordingAudioContext, type RecordingAudio } from '../../../helpers/audio/recordingAudioGraph';

const GROUND: RailStructure = { viaduct: false, tunnel: false };
const VIADUCT: RailStructure = { viaduct: true, tunnel: false };
const TUNNEL: RailStructure = { viaduct: false, tunnel: true };

describe('線路の構造', () => {
  const sections = [
    { points: [0, 50, 100].map((x) => ({ x, y: 0 })), trackCount: 2, structure: VIADUCT },
    { points: [100, 200].map((x) => ({ x, y: 0 })), trackCount: 2, structure: TUNNEL },
  ];

  it('上り・下りとも、走っている区間の構造を返す', () => {
    const [up, down] = buildRailLineTracks('t', sections, false);
    expect(up.segmentStructures).toEqual([VIADUCT, VIADUCT, TUNNEL]);
    expect(down.segmentStructures).toEqual([TUNNEL, VIADUCT, VIADUCT]);
    expect([1, 2, 3].map((i) => railStructureAt(up, i, 1))).toEqual([VIADUCT, VIADUCT, TUNNEL]);
    expect(railStructureAt(up, 2, -1)).toEqual(TUNNEL);
  });

  it('環状線を逆に走る線路でも、線分と構造の対応を保つ', () => {
    const corners = [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
    ].map(([x, y]) => ({ x, y }));
    const structures = [VIADUCT, TUNNEL, GROUND, GROUND];
    const loop = corners.map((p, i) => ({
      points: [p, corners[(i + 1) % 4]],
      trackCount: 2,
      structure: structures[i],
    }));
    const [up, down] = buildRailLineTracks('loop', loop, true);
    /**
     * 構造が一致する線分の中点（隣の線路でも同じ辺にあることを確かめる）
     * @param track 線路
     * @param s 構造
     * @returns 中点（10m 単位）
     */
    const middleOf = (track: RailTrack, s: RailStructure) => {
      const i = track.segmentStructures?.indexOf(s) ?? -1;
      const [a, b] = [track.points[i], track.points[(i + 1) % track.points.length]];
      return [a.x + b.x, a.y + b.y].map((v) => Math.round(Math.abs(v) / 20) * 10);
    };
    for (const s of [VIADUCT, TUNNEL]) expect(middleOf(down, s)).toEqual(middleOf(up, s));
    expect(middleOf(up, TUNNEL)).toEqual([100, 50]);
  });

  it('構造の無い路線・見つからない路線は地上とみなす', () => {
    const [plain] = buildRailLineTracks('t', [{ points: sections[0].points, trackCount: 1 }], false);
    expect(plain.segmentStructures).toBeUndefined();
    expect(railStructureAt(plain, 1, 1)).toEqual(GROUND);
    expect(railStructureAt(null, 1, 1)).toEqual(GROUND);
  });

  it.each<[string, Partial<MapEdge>, RailStructure | undefined]>([
    ['高架橋', { elevationMode: 'viaduct' }, VIADUCT],
    ['地面より 2m 以上低い線路', { elevationMode: 'custom', customHeightMeters: -6 }, TUNNEL],
    ['地上の線路', { elevationMode: 'ground' }, undefined],
    [
      '人工地盤の下の高架駅',
      { kind: 'station', stationForm: 'overtrack', elevationMode: 'viaduct' },
      { viaduct: true, tunnel: true },
    ],
  ])('マップの%sから構造を決める', (_label, patch, expected) => {
    const project = {
      nodes: [
        { id: 'a', x: 0, y: 0, z: 0 },
        { id: 'b', x: 100, y: 0, z: 0 },
      ],
      edges: [{ id: 'e', kind: 'rail', from: 'a', to: 'b', controlPoints: [], roadProfile: 'R1_1L', ...patch }],
      terrainCells: [],
    } as unknown as MapProject;
    expect(buildRailEdgeTracks(project)[0].segmentStructures?.[0]).toEqual(expected);
  });
});

describe('電車の走行音の計算', () => {
  it('列車の動きから、停車・減速・加速・惰行を決める', () => {
    expect(resolveTrainDrive({ speed: 0, stationPhase: 'platform' }, 28)).toBe('stopped');
    expect(resolveTrainDrive({ speed: 10, stationPhase: 'entry' }, 28)).toBe('brake');
    expect(resolveTrainDrive({ speed: 10, stationPhase: 'exit' }, 28)).toBe('power');
    expect(resolveTrainDrive({ speed: 28, stationPhase: 'cruise' }, 28)).toBe('coast');
  });

  it('音量は距離の 2 乗で下がり、聞こえる距離の端で 0 になる', () => {
    expect(computeTrainRunGain(TRAIN_RUN_MAX_DISTANCE / 2)).toBeCloseTo(computeTrainRunGain(0) / 4);
    expect(computeTrainRunGain(TRAIN_RUN_MAX_DISTANCE)).toBe(0);
    expect(computeTrainRunGain(500)).toBe(0);
  });

  it('E231系500番台のインバーターは、非同期 → 同期 3 パルス → 1 パルスと切り替わる', () => {
    expect([5, 20, 30, 60].map((v) => computeE231Vvvf(v, 'power').syncPulse)).toEqual([0, 0, 3, 1]);
    const sweep = [0, 2, 4, 8].map((v) => computeE231Vvvf(v, 'power').fcHz);
    expect(sweep).toEqual([...sweep].sort((a, b) => a - b));
    expect(sweep[0]).toBeLessThan(400);
    expect(computeE231Vvvf(15, 'power').fcHz).toBeCloseTo(1000, -2);
    expect(computeE231Vvvf(2, 'brake')).toMatchObject({ active: true, dipolar: true });
    expect(computeE231Vvvf(2, 'brake').fcHz).toBeLessThan(200);
  });

  it('惰行・停車中・停車の間際はインバーターを止める', () => {
    expect(computeE231Vvvf(60, 'coast')).toBe(VVVF_GATE_OFF);
    expect(computeE231Vvvf(0, 'stopped')).toBe(VVVF_GATE_OFF);
    expect(computeE231Vvvf(0.4, 'brake')).toBe(VVVF_GATE_OFF);
  });

  it('停車中は無音で、高架橋の響きとブレーキ音はそれぞれの条件だけで鳴る', () => {
    const { rumble, roar, wind, viaduct, brakeNoise, squeal } = computeTrainRunLevels(0, 'stopped', true, 1);
    const { gear } = computeTractionLevels({ kmh: 0, drive: 'stopped' });
    for (const { gain } of [rumble, roar, wind, viaduct, gear, brakeNoise, squeal]) expect(gain).toBeCloseTo(0);
    const ground = computeTrainRunLevels(80, 'coast', false, 1);
    const elevated = computeTrainRunLevels(80, 'coast', true, 1);
    expect(ground.viaduct.gain).toBe(0);
    expect(elevated.viaduct.gain).toBeGreaterThan(0.2);
    expect(elevated.roar.gain).toBeGreaterThan(ground.roar.gain);
    expect(ground.brakeNoise.gain).toBe(0);
    const braking = computeTrainRunLevels(11, 'brake', false, 1);
    expect(braking.brakeNoise.gain).toBeGreaterThan(0);
    expect(braking.squeal.gain).toBeGreaterThan(computeTrainRunLevels(20, 'brake', false, 1).squeal.gain);
  });

  it('継ぎ目は 25m ごとに数え、3km/h 以下では鳴らさない', () => {
    const counter = new RailJointCounter([0]);
    const hits = Array.from({ length: 100 }, () => counter.advance(36, 0.1)).filter((hits) => hits.length > 0);
    expect(hits).toHaveLength(4);
    counter.reset();
    expect(counter.advance(36, 2.4)).toHaveLength(0);
    expect(counter.advance(3, 10)).toHaveLength(0);
  });

  it('4 本の車軸の音は、車軸と台車の間隔を速度で割った時間だけ遅れる', () => {
    const counter = new RailJointCounter(rightWheelOffsets('train'));
    counter.advance(36, 2.4);
    const delays = counter.advance(36, 1.7).map((c) => c.delaySec);
    for (const [i, sec] of [0.1, 0.31, 1.48, 1.69].entries()) expect(delays[i]).toBeCloseTo(sec);
  });
});

describe('モーターの音に使う速度', () => {
  const DT = 1 / 60;

  /**
   * ゲームの電車と同じ動き（発車後に加速度を上げ、減速は 14m/s²）を進め、音に使う速度の列を返す
   * @param tracker 対象
   * @param phase 駅での状態
   * @param from 最初の速度 [m/s]
   * @param seconds 進める時間 [s]
   * @returns フレームごとの状態
   */
  function drive(tracker: TractionSoundTracker, phase: string, from: number, seconds: number): TractionState[] {
    let speed = from;
    return Array.from({ length: Math.round(seconds / DT) }, () => {
      if (phase === 'exit') speed = advanceTrainSpeed(speed, DT);
      if (phase === 'entry') speed = Math.max(4, speed - 14 * DT);
      return tracker.advance({
        id: 'a',
        speed,
        drive: resolveTrainDrive({ speed, stationPhase: phase }, 28),
        dtSec: DT,
      });
    });
  }

  /**
   * フレームごとの搬送波の周波数（スイッチングを止めている間を除く）
   * @param states 状態の列
   * @returns 周波数 [Hz]
   */
  const carriers = (states: TractionState[]) =>
    states
      .map((s) => computeE231Vvvf(s.kmh, s.drive))
      .filter((p) => p.active)
      .map((p) => p.fcHz);

  it('発車の音程は、出だしを緩やかにして約 2.9 秒かけて滑らかに上がる', () => {
    const tracker = new TractionSoundTracker();
    drive(tracker, 'platform', 0, 0.1);
    const states = drive(tracker, 'exit', 0, 6);
    const fc = carriers(states);
    const sweepSec = fc.filter((hz) => hz < 990).length * DT;
    expect(sweepSec).toBeGreaterThan(2.8);
    expect(sweepSec).toBeLessThan(3.0);
    expect(Math.max(...fc.slice(1).map((hz, i) => Math.abs(hz - fc[i])))).toBeLessThan(10);
    expect(states.every((s) => s.drive === 'power')).toBe(true);
  });

  it('音が電車の速度に追いついたら、惰行になる', () => {
    const tracker = new TractionSoundTracker();
    drive(tracker, 'platform', 0, 0.1);
    expect(drive(tracker, 'exit', 0, 60).at(-1)).toEqual({ kmh: 28 * 3.6, drive: 'coast' });
  });

  it('停車の音程は、停まるまでの約 3 秒で滑らかに下がり、停まると止む', () => {
    const tracker = new TractionSoundTracker();
    drive(tracker, 'exit', 28, 0.1);
    const states = drive(tracker, 'entry', 28, 2.8);
    const fc = carriers(states);
    expect(fc[0]).toBeGreaterThan(600);
    expect(fc).toEqual([...fc].sort((a, b) => b - a));
    expect(fc.at(-1)).toBeLessThan(200);
    expect(drive(tracker, 'platform', 0, DT)).toEqual([{ kmh: 0, drive: 'stopped' }]);
  });

  it('走行中の電車が近づいたとき・別の電車へ替わったときは、その電車の速度から始める', () => {
    const tracker = new TractionSoundTracker();
    const cruising = { speed: 28, drive: 'coast', dtSec: DT } as const;
    drive(tracker, 'platform', 0, DT);
    expect(tracker.advance({ ...cruising, id: 'b' })).toEqual({ kmh: 28 * 3.6, drive: 'coast' });
    tracker.advance({ id: 'b', speed: 0, drive: 'stopped', dtSec: DT });
    tracker.reset();
    expect(tracker.advance({ ...cruising, id: 'b' }).drive).toBe('coast');
  });
});

describe('インバーターの波形', () => {
  const RATE = 48000;

  /**
   * 指定の状態で 0.5 秒鳴らした後の 0.5 秒の波形
   * @param core 合成器
   * @returns 波形
   */
  function settle(core: VvvfPwmCore): Float32Array {
    core.process(new Float32Array(RATE / 2));
    const out = new Float32Array(RATE / 2);
    core.process(out);
    return out;
  }

  /**
   * 指定の周波数の成分の大きさ
   * @param wave 波形
   * @param hz 周波数 [Hz]
   * @returns 振幅
   */
  function amplitudeAt(wave: Float32Array, hz: number): number {
    let [re, im] = [0, 0];
    for (const [i, v] of wave.entries()) {
      re += v * Math.cos((2 * Math.PI * hz * i) / RATE);
      im += v * Math.sin((2 * Math.PI * hz * i) / RATE);
    }
    return (2 * Math.hypot(re, im)) / wave.length;
  }

  it('交流の周波数の音を、音割れせずに出す', () => {
    const core = new VvvfPwmCore(RATE, () => 0.5);
    core.params = { ...computeE231Vvvf(60, 'power'), feHz: 80, gain: 0.2 };
    const wave = settle(core);
    expect(Math.max(...wave.map(Math.abs))).toBeLessThan(0.4);
    expect(amplitudeAt(wave, 80)).toBeGreaterThan(0.05);
    expect(amplitudeAt(wave, 100)).toBeLessThan(0.01);
  });

  it('非同期モードでは、搬送波の周りの音が出る', () => {
    const core = new VvvfPwmCore(RATE, () => 0.5);
    core.params = { ...VVVF_GATE_OFF, active: true, feHz: 20, fcHz: 1000, modIndex: 0.4, gain: 0.2 };
    const wave = settle(core);
    const sideband = Math.max(amplitudeAt(wave, 1040), amplitudeAt(wave, 960), amplitudeAt(wave, 1020));
    expect(sideband).toBeGreaterThan(5 * amplitudeAt(wave, 1500));
  });

  it('スイッチングを止めると無音になる', () => {
    const core = new VvvfPwmCore(RATE);
    core.params = computeE231Vvvf(20, 'power');
    settle(core);
    core.params = VVVF_GATE_OFF;
    expect(settle(core).every((v) => v === 0)).toBe(true);
  });
});

describe('響きのインパルス応答', () => {
  it('トンネルは長く、高架橋は短い。どちらも終わりに向けて消える', () => {
    const { ctx } = createRecordingAudioContext(8000);
    const tunnel = createTunnelImpulse(ctx);
    const viaduct = createViaductImpulse(ctx);
    expect(tunnel.length).toBeGreaterThan(viaduct.length * 3);
    for (const ir of [tunnel, viaduct]) {
      const data = ir.getChannelData(0);
      const tenth = Math.floor(data.length / 10);
      const energy = [data.slice(0, tenth), data.slice(-tenth)].map((d) => d.reduce((s, v) => s + v * v, 0));
      expect(energy[1]).toBeLessThan(energy[0] * 0.01);
    }
  });
});

describe('空気ブレーキの排気', () => {
  /**
   * 速度とブレーキの列を 0.1 秒ずつ進め、鳴った排気の種類を返す
   * @param frames ブレーキを踏んでいるかと速度
   * @returns 排気の種類
   */
  function run(frames: ReadonlyArray<readonly [boolean, number]>): string[] {
    const tracker = new VehicleAirBrakeTracker();
    return frames.flatMap(([braking, speed]) => {
      const kind = tracker.step('bus', braking, speed, 0.1);
      tracker.endFrame();
      return kind ?? [];
    });
  }

  it('止まったときと、その後ブレーキを緩めたときに 1 回ずつ鳴らす', () => {
    const stop = [
      [true, 12],
      [true, 6],
      [true, 0],
      [true, 0],
    ] as const;
    expect(run(stop)).toEqual(['stop']);
    expect(run([...stop, [false, 0], [false, 1], [false, 3], [false, 5]])).toEqual(['stop', 'release']);
  });

  it('走りながら十分に減速してブレーキを離すと鳴らし、軽いブレーキでは鳴らさない', () => {
    expect(
      run([
        [true, 12],
        [true, 8],
        [false, 8],
        [false, 8],
        [false, 8],
      ]),
    ).toEqual(['release']);
    expect(
      run([
        [true, 12],
        [true, 10],
        [false, 10],
        [false, 10],
        [false, 10],
      ]),
    ).toEqual([]);
    expect(
      run([
        [true, 5],
        [true, 1],
        [false, 0],
        [false, 0],
        [false, 0],
      ]),
    ).toEqual(['stop']);
  });

  it('細かい踏み直しは 1 回のブレーキとして扱い、停車したままの車両では鳴らさない', () => {
    expect(
      run([
        [true, 12],
        [false, 10],
        [true, 9],
        [false, 8],
        [true, 7],
      ]),
    ).toEqual([]);
    expect(
      run([
        [true, 0],
        [true, 0],
        [false, 0],
        [false, 0],
        [false, 0],
      ]),
    ).toEqual([]);
  });

  it('リセット後は、前のブレーキを引き継がない', () => {
    const tracker = new VehicleAirBrakeTracker();
    tracker.step('bus', true, 12, 0.1);
    tracker.reset();
    expect(tracker.step('bus', true, 0, 0.1)).toBeNull();
  });

  it('一覧から外れた車両の記録は消し、他の車両の記録は残す', () => {
    const tracker = new VehicleAirBrakeTracker();
    tracker.step('bus', true, 12, 0.1);
    tracker.step('truck', true, 12, 0.1);
    tracker.endFrame();
    tracker.step('truck', true, 6, 0.1);
    tracker.endFrame();
    expect(tracker.step('bus', true, 0, 0.1)).toBeNull();
    expect(tracker.step('truck', true, 0, 0.1)).toBe('stop');
  });

  it('止まったとみなす速度・減速の幅・離したとみなす時間の境目', () => {
    const tracker = new VehicleAirBrakeTracker();
    tracker.step('slow', true, 2.9, 0.1);
    expect(tracker.step('slow', true, 0, 0.1)).toBeNull();
    tracker.step('fast', true, 3, 0.1);
    expect(tracker.step('fast', true, 0.6, 0.1)).toBeNull();
    expect(tracker.step('fast', true, 0.59, 0.1)).toBe('stop');
    expect(tracker.step('fast', true, 0, 0.1)).toBeNull();
    expect(tracker.step('fast', false, 0, 0.19)).toBeNull();
    expect(tracker.step('fast', false, 0, 0.02)).toBe('release');
    expect(tracker.step('fast', false, 0, 1)).toBeNull();
  });

  it('踏み直すと離した時間を数え直し、踏んでいる間の最高速度と最低速度の差で決める', () => {
    const tracker = new VehicleAirBrakeTracker();
    tracker.step('bus', true, 8, 0.1);
    tracker.step('bus', false, 8, 0.15);
    tracker.step('bus', true, 10, 0.1);
    tracker.step('bus', true, 7, 0.1);
    tracker.step('bus', true, 9, 0.1);
    expect(tracker.step('bus', false, 9, 0.15)).toBeNull();
    expect(tracker.step('bus', false, 0.6, 0.1)).toBe('release');
  });

  it('音量は距離で下がり、バス・トラックだけを対象にする', () => {
    expect(computeAirBrakeGain(0)).toBeGreaterThan(computeAirBrakeGain(20));
    expect(computeAirBrakeGain(45)).toBe(0);
    const ids = Object.entries(VEHICLES).filter(([, v]) => v.airBrake);
    expect(ids.map(([id]) => id).sort()).toEqual(['adtruck', 'bus', 'firetruck', 'truck']);
  });
});

describe('電車の走行音の再生', () => {
  const RUNNING: TrainRunPlayback = {
    id: 'train-1',
    speed: 25,
    drive: 'coast',
    distance: 10,
    pan: 0.3,
    structure: GROUND,
    dtSec: 0.1,
  };

  /**
   * シンセを作る
   * @returns 記録付きの音声とシンセ
   */
  function createSynth(): { audio: RecordingAudio; synth: TrainRunSynth; joints: RailJointNoise } {
    const audio = createRecordingAudioContext(8000);
    const noise = audio.ctx.createBuffer(1, 16000, 8000);
    const synth = new TrainRunSynth(audio.ctx, audio.destination, noise);
    const joints = new RailJointNoise(audio.ctx, noise);
    return { audio, synth, joints };
  }

  /**
   * 指定の状態で更新したときに増えた、一度だけ鳴る音源の数
   * @param target 記録付きの音声とシンセ
   * @param patch 状態の上書き
   * @returns 音源の数
   */
  function hitsOn(target: ReturnType<typeof createSynth>, patch: Partial<TrainRunPlayback>): number {
    const before = target.audio.nodes.length;
    const train = { ...RUNNING, ...patch };
    target.joints.update(train, target.synth.update(train)!);
    return target.audio.nodes.slice(before).filter((n) => n.stopTime !== null).length;
  }

  afterEach(() => vi.unstubAllGlobals());

  it('25m 進むごとに 4 両 16 軸分の打音を鳴らし、高架橋では床の響きを足す', () => {
    const target = createSynth();
    expect(hitsOn(target, { dtSec: 0 })).toBe(0);
    expect(hitsOn(target, { dtSec: 1 })).toBe(16 * 3);
    expect(hitsOn(target, { dtSec: 1, structure: VIADUCT })).toBe(16 * 5);
  });

  it('モーターが鳴る加速・減速・停車の間は、転動音を下げて埋もれないようにし、惰行で戻す', () => {
    const { audio, synth } = createSynth();
    for (const drive of ['coast', 'brake', 'stopped', 'power', 'coast'] as const) {
      synth.update({ ...RUNNING, drive, speed: drive === 'stopped' ? 0 : 28, dtSec: drive === 'coast' ? 90 : 0.01 });
    }
    const rolling = audio.ofKind('gain').map((n) => n.gain.calls.map((c) => c.value).join());
    expect(rolling).toContain('1,0.4,0.4,0.4,1');
  });

  it.each([18, 100])('高架橋の響きは、%i km/h で継ぎ目を通る前後の台車の打音と同じ時刻に高まる', (kmh) => {
    const { audio, synth, joints } = createSynth();
    const train = { ...RUNNING, speed: kmh / 3.6, structure: VIADUCT };
    synth.update({ ...train, dtSec: 0 });
    /** @returns 強弱を時刻つきで予約したノード */
    const swells = () => audio.ofKind('gain').filter((n) => n.gain.calls.some((c) => c.value === 1.5));
    expect(swells()).toHaveLength(0);
    const before = audio.nodes.length;
    joints.update({ ...train, dtSec: 25 / train.speed }, synth.update(train)!);
    const hits = audio.nodes.slice(before).flatMap((n) => (n.kind === 'oscillator' ? [n.startTime] : []));
    const peaks = swells()[0]
      .gain.calls.filter((c) => c.value === 1.5)
      .map((c) => c.time);
    expect(peaks).toHaveLength(8);
    for (const time of peaks) expect(hits).toContain(time);
  });

  it('停車した瞬間と発車した瞬間にエアを排気し、別の電車へ切り替わっただけでは鳴らさない', () => {
    const target = createSynth();
    expect(hitsOn(target, { drive: 'brake', speed: 4 })).toBe(0);
    expect(hitsOn(target, { drive: 'stopped', speed: 0 })).toBe(2);
    expect(hitsOn(target, { drive: 'stopped', speed: 0 })).toBe(0);
    expect(hitsOn(target, { id: 'train-2', drive: 'power', speed: 4 })).toBe(0);
    expect(hitsOn(target, { drive: 'stopped', speed: 0 })).toBe(0);
    expect(hitsOn(target, { drive: 'power', speed: 1 })).toBe(2);
  });

  it('高架橋・トンネルの響きは、その区間に入ったときに作って送り、出たら送るのをやめる', () => {
    const { audio, synth } = createSynth();
    synth.update(RUNNING);
    expect(audio.ofKind('convolver')).toHaveLength(0);
    synth.update({ ...RUNNING, structure: TUNNEL });
    synth.update({ ...RUNNING, structure: VIADUCT });
    synth.update({ ...RUNNING, structure: TUNNEL });
    const convolvers = audio.ofKind('convolver');
    expect(convolvers).toHaveLength(2);
    const sends = convolvers.map((c) => audio.nodes.find((n) => n.kind === 'gain' && n.targets.includes(c)));
    expect(sends.map((s) => s?.gain.calls.map((c) => c.value))).toEqual([
      [0.52, 0, 0.52],
      [0.82, 0],
    ]);
  });

  it('聞こえない距離へ離れると、すべての音源を止めて切り離し、近づくと作り直す', () => {
    const { audio, synth } = createSynth();
    synth.update(RUNNING);
    const playing = audio.nodes.filter((n) => n.startTime !== null);
    expect(playing.length).toBeGreaterThan(8);
    synth.update({ ...RUNNING, distance: TRAIN_RUN_MAX_DISTANCE });
    // stop() は時刻を省いて呼ぶ（すぐに止まる）
    expect(playing.every((n) => n.stopTime === undefined)).toBe(true);
    expect(audio.ofKind('panner')[0].disconnected).toBe(true);
    synth.update(null);
    synth.update(RUNNING);
    expect(audio.ofKind('panner')).toHaveLength(2);
  });

  it('音量が 0 の音は、しばらくして切り離し、鳴るときにつなぎ直す', () => {
    const { audio, synth } = createSynth();
    /**
     * 指定の状態で 1 秒進め、出力側へつながっているループ音源の数を返す
     * @param patch 状態の上書き
     * @returns 音源の数
     */
    const liveAfter = (patch: Partial<TrainRunPlayback>) => {
      for (let i = 0; i < 20; i++) {
        Object.assign(audio.ctx, { currentTime: audio.ctx.currentTime + 0.05 });
        synth.update({ ...RUNNING, dtSec: 1, ...patch });
      }
      /**
       * @param n ノード
       * @returns 出力へ届くか
       */
      const reaches = (n: unknown): boolean =>
        n === audio.destination || ((n as { targets?: unknown[] }).targets ?? []).some(reaches);
      return audio.nodes.filter((n) => n.startTime !== null && n.stopTime === null && reaches(n)).length;
    };
    const coasting = liveAfter({});
    expect(coasting).toBeGreaterThan(3);
    expect(liveAfter({ structure: VIADUCT })).toBe(coasting + 1);
    expect(liveAfter({ drive: 'brake', speed: 4, dtSec: 0 })).toBeGreaterThan(coasting);
    expect(liveAfter({ drive: 'stopped', speed: 0 })).toBe(0);
    expect(liveAfter({})).toBe(coasting);
  });

  it('AudioWorklet が読めたらインバーターの状態を伝え、止めるときに終了を伝える', async () => {
    const postMessage = vi.fn();
    const connect = vi.fn();
    vi.stubGlobal(
      'AudioWorkletNode',
      vi.fn(function AudioWorkletNodeMock() {
        return { port: { postMessage }, connect, disconnect: vi.fn() };
      }),
    );
    const audio = createRecordingAudioContext(8000);
    const addModule = vi.fn().mockResolvedValue(undefined);
    Object.assign(audio.ctx, { audioWorklet: { addModule } });
    const synth = new TrainRunSynth(audio.ctx, audio.destination, audio.ctx.createBuffer(1, 16000, 8000));
    synth.update({ ...RUNNING, drive: 'power', speed: 5 });
    expect(postMessage).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      synth.update({ ...RUNNING, drive: 'power', speed: 5 });
      expect(postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ active: true, syncPulse: 0 }));
    });
    expect(connect).toHaveBeenCalledTimes(1);
    // 止まっている間は、同じ状態を毎フレーム伝えない
    postMessage.mockClear();
    for (let i = 0; i < 3; i++) synth.update({ ...RUNNING, drive: 'stopped', speed: 0 });
    expect(postMessage.mock.calls).toEqual([[VVVF_GATE_OFF]]);
    synth.stop();
    expect(postMessage).toHaveBeenLastCalledWith(null);
  });
});
