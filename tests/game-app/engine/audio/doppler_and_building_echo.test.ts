import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MatchAudioDirector } from '../../../../src/game-app/app/MatchAudioDirector';
import { AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';
import {
  BuildingEchoBus,
  BuildingEchoProbe,
  createBuildingImpulse,
  isOutdoorOneShot,
  measureBuildingEcho,
} from '../../../../src/game-app/engine/audio/BuildingEcho';
import { computeDopplerRatio } from '../../../../src/game-app/engine/audio/Doppler';
import {
  MAX_OTHER_SKIDS,
  mixOtherVehicleSkids,
  OTHER_SKID_MAX_DISTANCE,
  type VehicleSkidSource,
} from '../../../../src/game-app/engine/audio/OtherVehicleSkids';
import { computeBrakeSkidParams } from '../../../../src/game-app/engine/audio/SoundModel';
import { mixOtherVehicleEngines } from '../../../../src/game-app/engine/audio/VehicleEngineMix';
import { WorldState } from '../../../../src/game-app/game/WorldState';
import { flushPromises } from '../../../helpers/audio/fakeAudio';
import { createRecordingAudioContext, type RecordedNode } from '../../../helpers/audio/recordingAudioGraph';
import { createTestMapProject } from '../../../helpers/world/testMapProject';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';
import { installTracedAudio, nodeOf, type TracedAudio, type TracedNode } from '../../../helpers/audio/tracedAudio';

const STILL = { x: 0, y: 0 };

/**
 * ドリフト中の車両
 * @param patch 上書き
 * @returns 車両の状態
 */
function skidder(patch: Partial<VehicleSkidSource> = {}): VehicleSkidSource {
  return {
    id: 'a',
    category: 'taxi',
    x: 10,
    y: 0,
    vx: 0,
    vy: 15,
    angle: Math.PI / 2,
    exploded: false,
    skidding: true,
    drifting: true,
    skidIntensity: 0.6,
    towingTractorId: null,
    ...patch,
  };
}

describe('ドップラー効果', () => {
  it('遠くからまっすぐ近づく音は高く、遠ざかる音は低くなる（音速 340m/s）', () => {
    expect(computeDopplerRatio({ x: 5000, y: 0, vx: -34 }, STILL)).toBeCloseTo(340 / 306, 5);
    expect(computeDopplerRatio({ x: 5000, y: 0, vx: 34 }, STILL)).toBeCloseTo(340 / 374, 5);
    expect(computeDopplerRatio({ x: 0, y: -5000, vy: 34 }, STILL)).toBeCloseTo(340 / 306, 5);
  });

  it('止まった音源へ自分が近づいても高くなる', () => {
    expect(computeDopplerRatio({ x: 5000, y: 0 }, { x: 0, y: 0, vx: 34 })).toBeCloseTo(374 / 340, 5);
    expect(computeDopplerRatio({ x: 0, y: 5000 }, { x: 0, y: 0, vy: -34 })).toBeCloseTo(306 / 340, 5);
  });

  it('止まっている・真横を通る・同じ速度で並んで走るときは変わらない', () => {
    expect(computeDopplerRatio({ x: 10, y: 0 }, STILL)).toBe(1);
    expect(computeDopplerRatio({ x: 10, y: 0, vy: 30 }, STILL)).toBeCloseTo(1, 9);
    expect(computeDopplerRatio({ x: 10, y: 0, vx: 30 }, { x: 0, y: 0, vx: 30 })).toBeCloseTo(1, 9);
    expect(computeDopplerRatio({ x: 0, y: 0, vx: 30 }, STILL)).toBe(1);
  });

  it('すれ違う間は、段差なく下がり続ける', () => {
    const ratios = Array.from({ length: 41 }, (_, i) => computeDopplerRatio({ x: i - 20, y: 2, vx: 20 }, STILL));
    for (let i = 1; i < ratios.length; i++) {
      expect(ratios[i]).toBeLessThan(ratios[i - 1]);
      expect(ratios[i - 1] - ratios[i]).toBeLessThan(0.02);
    }
  });

  it('異常な速度でも有限の高さに収まる', () => {
    expect(computeDopplerRatio({ x: 5000, y: 0, vx: -1000 }, STILL)).toBeCloseTo(340 / 240, 5);
    expect(computeDopplerRatio({ x: 5000, y: 0 }, { x: 0, y: 0, vx: -1000 })).toBeCloseTo(240 / 340, 5);
  });

  it('他の車両のエンジンの高さに掛かる', () => {
    const base = { id: 'a', category: 'taxi', x: 30, y: 0, vy: 0, gear: 2, exploded: false } as const;
    const driven = { ...base, driverId: 'npc', towingTractorId: null };
    const [near] = mixOtherVehicleEngines([{ ...driven, vx: -20 }], STILL, null);
    const [away] = mixOtherVehicleEngines([{ ...driven, vx: 20 }], STILL, null);
    const expected = computeDopplerRatio({ x: 30, y: 0, vx: -20 }, STILL);
    expect(near.playbackRate / away.playbackRate).toBeCloseTo(
      expected / computeDopplerRatio({ x: 30, y: 0, vx: 20 }, STILL),
      9,
    );
    expect(near.playbackRate).toBeGreaterThan(away.playbackRate);
  });
});

describe('自車以外のスキッド音', () => {
  it('ドリフトの音を、距離で小さくし、ドップラー効果を掛けて鳴らす', () => {
    const v = skidder({ vx: -9, vy: 12 });
    const [e] = mixOtherVehicleSkids([v], STILL, null);
    const own = computeBrakeSkidParams(15, { skidIntensity: 0.6, drifting: true, latSpeed: 9 }, 'taxi');
    const gain = 0.8 * (1 - 10 / OTHER_SKID_MAX_DISTANCE) ** 2;
    const doppler = computeDopplerRatio(v, STILL);
    expect(doppler).toBeGreaterThan(1);
    expect(e).toMatchObject({ vehicleId: 'a', pan: 0.4 });
    expect(e.params.targetGain).toBeCloseTo(own.targetGain * gain, 9);
    expect(e.params.squealGain).toBeCloseTo(own.squealGain * gain, 9);
    for (const key of ['filterHz', 'squealHz', 'formantBHz', 'lfoHz'] as const) {
      expect(e.params[key]).toBeCloseTo(own[key] * doppler, 6);
    }
    expect(e.params.formantAQ).toBeCloseTo(own.formantAQ, 9);
  });

  it.each([
    ['自車', {}, 'a'],
    ['爆発した車両', { exploded: true }, null],
    ['牽引中のトレーラー', { towingTractorId: 't' }, null],
    ['聞こえない距離', { x: OTHER_SKID_MAX_DISTANCE }, null],
    ['滑っていない車両', { skidding: false, skidIntensity: 0 }, null],
    ['発進時の空転', { drifting: false, skidIntensity: 0 }, null],
  ] as const)('%sは鳴らさない', (_label, patch, own) => {
    expect(mixOtherVehicleSkids([skidder(patch)], STILL, own)).toEqual([]);
  });

  it('滑りが収まるにつれて音量を下げる', () => {
    const [strong] = mixOtherVehicleSkids([skidder({ skidIntensity: 0.15 })], STILL, null);
    const [faint] = mixOtherVehicleSkids([skidder({ skidIntensity: 0.015, skidding: false })], STILL, null);
    expect(faint.params.targetGain).toBeLessThan(strong.params.targetGain * 0.11);
  });

  it.each([
    // 横滑り [m/s], 速さ, 鳴るか
    ['ドリフト', 4, 12, true],
    ['急ブレーキ', 0, 12, true],
    ['通常のカーブ', 2, 12, false],
    ['発進時の空転', 0, 5, false],
  ])('ゲスト側では、届く速度と向きから%sかを推定する', (_label, lat, forward, heard) => {
    const guest = { drifting: undefined, skidIntensity: 0, angle: 0, vx: forward, vy: lat };
    expect(mixOtherVehicleSkids([skidder(guest)], STILL, null)).toHaveLength(heard ? 1 : 0);
  });

  it('近い車両から上限の台数まで鳴らす', () => {
    const cars = Array.from({ length: 7 }, (_, i) => skidder({ id: `c${i}`, x: 40 - i * 5 }));
    const ids = mixOtherVehicleSkids(cars, STILL, null).map((e) => e.vehicleId);
    expect(ids).toEqual(['c6', 'c5', 'c4', 'c3']);
    expect(ids).toHaveLength(MAX_OTHER_SKIDS);
  });
});

/**
 * 南北に延びる道の両側に建物が並ぶ街
 * @param half 道の中心から建物までの距離 [m]
 * @param height 建物の高さ [m]
 * @returns 屋上の高さ
 */
const street = (half: number, height: number) => (x: number) => (Math.abs(x) >= half ? height : null);

describe('ビルの反響の強さ', () => {
  const ear = { x: 0, y: 0, z: 0 };

  it('開けた場所では 0、高いビルに挟まれた道では大きい', () => {
    expect(measureBuildingEcho(ear, () => null)).toBe(0);
    expect(measureBuildingEcho(ear, street(8, 40))).toBeGreaterThan(0.8);
  });

  it('道が広いほど・建物が低いほど弱い', () => {
    const narrow = measureBuildingEcho(ear, street(8, 40));
    const wide = measureBuildingEcho(ear, street(30, 40));
    const houses = measureBuildingEcho(ear, street(8, 7));
    expect(wide).toBeLessThan(narrow * 0.7);
    expect(houses).toBeLessThan(narrow * 0.4);
    expect(houses).toBeGreaterThan(0);
  });

  it('低い塀・屋上より高い位置・遠い建物では反響しない', () => {
    expect(measureBuildingEcho(ear, street(8, 3))).toBe(0);
    expect(measureBuildingEcho({ ...ear, z: 40 }, street(8, 40))).toBe(0);
    expect(measureBuildingEcho(ear, street(60, 40))).toBe(0);
  });

  it('0.25 秒ごとに測り直し、リセットするとすぐに測る', () => {
    const topAt = vi.fn(() => null as number | null);
    const probe = new BuildingEchoProbe();
    expect(probe.update(ear, 0.1, topAt)).toBe(0);
    const once = topAt.mock.calls.length;
    topAt.mockReturnValue(40);
    expect(probe.update(ear, 0.1, topAt)).toBe(0);
    expect(topAt).toHaveBeenCalledTimes(once);
    expect(probe.update(ear, 0.2, topAt)).toBe(1);
    topAt.mockReturnValue(null);
    probe.reset();
    expect(probe.update(ear, 0.01, topAt)).toBe(0);
  });

  it.each([
    ['sfx/shot_smg', true],
    ['sfx/explosion', true],
    ['sfx/collision', true],
    ['sfx/pickup', false],
    ['sfx/ui_click', false],
    ['sfx/police_radio_squelch', false],
  ])('単発の効果音 %s に反響を付けるか: %s', (key, outdoor) => {
    expect(isOutdoorOneShot(key)).toBe(outdoor);
  });
});

describe('反響のバス', () => {
  it('反響しない場所では残響を作らず、必要になったら 1 度だけ作り、不要になったら計算を止める', () => {
    const audio = createRecordingAudioContext(48000);
    const bus = new BuildingEchoBus(audio.ctx, audio.destination);
    const input = bus.input as unknown as RecordedNode;
    bus.setAmount(0);
    expect(audio.nodes.filter((n) => n.kind === 'convolver')).toHaveLength(0);
    bus.setAmount(0.5);
    bus.setAmount(1);
    const convolvers = audio.nodes.filter((n) => n.kind === 'convolver');
    expect(convolvers).toHaveLength(1);
    expect(input.targets).toEqual([audio.destination, convolvers[0]]);
    const wet = convolvers[0].targets[0] as RecordedNode;
    expect(wet.targets).toEqual([audio.destination]);
    expect(wet.gain.calls.map((c) => c.value)).toEqual([0.6, 1.2]);
    Object.assign(audio.ctx, { currentTime: 2 });
    bus.setAmount(0);
    expect(wet.gain.calls.at(-1)?.value).toBe(0);
    expect(input.targets).not.toContain(convolvers[0]);
  });

  it('残響は、壁からの反射が届くまで無音で始まり、終わりに向けて消える', () => {
    const audio = createRecordingAudioContext(48000);
    const impulse = createBuildingImpulse(audio.ctx);
    /**
     * 区間の強さ（二乗平均の平方根）
     * @param from 始まり [s]
     * @param to 終わり [s]
     * @returns 強さ
     */
    const rms = (from: number, to: number) => {
      const part = impulse.getChannelData(0).slice(from * 48000, to * 48000);
      return Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length);
    };
    expect(impulse.numberOfChannels).toBe(2);
    expect(rms(0, 0.03)).toBe(0);
    expect(rms(0.034, 0.1)).toBeGreaterThan(rms(0.3, 0.4) * 2);
    expect(rms(0.3, 0.4)).toBeGreaterThan(rms(0.9, 1) * 5);
  });
});

describe('ドップラー効果と反響の再生', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;
  const quiet = { inGame: true, inVehicle: false, sirenType: 'none', sirenDistance: Infinity } as const;

  beforeEach(async () => {
    fake = installTracedAudio();
    audio = new AudioEngine();
    audio.unlock();
    await flushPromises();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    fake.restore();
  });

  it('サイレン・クラクションの再生速度をドップラー効果で変え、反響のバスへ流す', () => {
    const near = { ...quiet, sirenType: 'police', sirenDistance: 10, hornActive: true, hornDistance: 5 } as const;
    audio.updateSpatialAmbience({ ...near, sirenDoppler: 1.1, hornDoppler: 0.9 });
    const siren = audio['sirenLoop']!;
    expect(nodeOf(siren, 'source').playbackRate.value).toBe(1.1);
    expect(nodeOf(audio['hornLoop']!, 'source').playbackRate.value).toBe(0.9);
    expect(nodeOf(siren, 'gain').targets).toEqual([audio['outdoorBus']?.input]);
    audio.updateSpatialAmbience(near);
    expect(nodeOf(siren, 'source').playbackRate.value).toBe(1);
  });

  it('車両 BGM の再生速度をドップラー効果で変える', async () => {
    const track = 'bgm/catch_the_fire';
    const vehicleMusic = [{ track, gain: 0.3, pan: 0, doppler: 1.05 }];
    audio.updateSpatialAmbience({ ...quiet, vehicleMusic });
    await flushPromises();
    audio.updateSpatialAmbience({ ...quiet, vehicleMusic });
    audio.updateSpatialAmbience({ ...quiet, vehicleMusic });
    expect(nodeOf(audio['vehicleMusicLoops'].get(track)!, 'source').playbackRate.value).toBe(1.05);
  });

  it('他の車両のスキッド音は続く間同じノードで鳴らし、滑り終えたら消音してから解放する', () => {
    const [skid] = mixOtherVehicleSkids([skidder()], STILL, null);
    audio.updateSpatialAmbience({ ...quiet, otherSkids: [skid] });
    const active = audio['otherSkids']!['active'];
    const { voice, panner } = active.get('a')!;
    const noise = nodeOf(voice, 'skidNoiseSource');
    expect(nodeOf(voice, 'skidGain').gain.value).toBeCloseTo(skid.params.targetGain, 9);
    expect((panner as unknown as TracedNode).targets).toEqual([audio['outdoorBus']?.input]);
    audio.updateSpatialAmbience({ ...quiet, otherSkids: [skid] });
    expect(active.get('a')?.voice).toBe(voice);

    audio.updateSpatialAmbience(quiet);
    expect(nodeOf(voice, 'skidGain').gain.value).toBe(0);
    expect(noise.stopped).not.toBe(true);
    Object.assign(fake.contexts[0], { currentTime: 0.7 });
    audio.updateSpatialAmbience(quiet);
    expect(noise).toMatchObject({ stopped: true, disconnected: true });
    expect(active.size).toBe(0);
  });

  it('試合を終えると、他の車両のスキッド音も止める', () => {
    audio.updateSpatialAmbience({ ...quiet, otherSkids: mixOtherVehicleSkids([skidder()], STILL, null) });
    const noise = nodeOf(audio['otherSkids']!['active'].get('a')!.voice, 'skidNoiseSource');
    audio.stopAllGameLoops();
    expect(noise.stopped).toBe(true);
  });

  it('試合では、周りの車両の速度と建物から、ドップラー効果と反響を求めて渡す', () => {
    const world = new WorldState(testMatchConfig({ targetValue: 500, timeLimitSec: 60 }), {
      project: createTestMapProject(),
    });
    const local = world.addPlayer('local', 'Local', false);
    Object.assign(local, { x: 100, y: 200, z: 0 });
    world.vehicles.clear();
    const topAt = vi.spyOn(world.mapQuery.surface, 'getBuildingTopAt').mockReturnValue(null);
    const police = world.spawnVehicle('police', 130, 200, 0);
    Object.assign(police, { vx: -20, vy: 0, sirenActive: true, honking: true, skidIntensity: 0.5, drifting: true });
    const ambience = vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => {});
    const director = new MatchAudioDirector(audio);
    director.updateSpatialAmbienceForPlayer(world, local, false, 0.02);
    const doppler = computeDopplerRatio({ x: 30, y: 0, vx: -20 }, STILL);
    expect(ambience).toHaveBeenLastCalledWith(
      expect.objectContaining({ sirenDoppler: doppler, hornDoppler: doppler, buildingEcho: 0 }),
    );
    expect(ambience.mock.lastCall?.[0].otherSkids).toHaveLength(1);
    topAt.mockReturnValue(50);
    director.updateSpatialAmbienceForPlayer(world, local, false, 0.3);
    expect(ambience.mock.lastCall?.[0].buildingEcho).toBe(1);
  });
});
