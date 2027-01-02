import { describe, expect, it, vi } from 'vitest';
import { MatchAudioDirector } from '../../../../src/game-app/app/MatchAudioDirector';
import { AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';
import { BuildingEchoBus } from '../../../../src/game-app/engine/audio/BuildingEcho';
import { RailJointCounter, rightWheelOffsets } from '../../../../src/game-app/engine/audio/RailJointModel';
import { TrainRunSynth } from '../../../../src/game-app/engine/audio/TrainRunAudio';
import { createRecordingAudioContext } from '../../../helpers/audio/recordingAudioGraph';
import { gedge, gnode, makeRoadGraphWorld } from '../../../helpers/world/roadGraphWorld';

/** @returns 道路と高架線の交差、地上線、公園を含む試合と定点で聞いた音 */
function roadside() {
  const { world } = makeRoadGraphWorld({
    nodes: [
      gnode('a', 20, 100),
      gnode('b', 300, 100),
      gnode('c', 100, 30),
      gnode('d', 100, 180),
      gnode('e', 20, 125),
      gnode('f', 300, 125),
    ],
    edges: [
      gedge('road', 'a', 'b'),
      gedge('bridge', 'c', 'd', { kind: 'rail', elevationMode: 'viaduct' }),
      gedge('track', 'e', 'f', { kind: 'rail' }),
    ],
  });
  vi.spyOn(world, 'getRailVehicles').mockReturnValue([]);
  const audio = new AudioEngine();
  const ambience = vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => {});
  const director = new MatchAudioDirector(audio);
  return {
    world,
    /** @param vehicleId 乗車中の車両
     * @returns 聞こえる路面音 */
    listen(vehicleId?: string) {
      director.updateSpatialAmbienceForPlayer(world, { x: 105, y: 100, vehicleId }, !!vehicleId, 0.1);
      return ambience.mock.lastCall?.[0].roadNoise;
    },
  };
}

/** @returns 外部ファイルに依存せず環境音のノードを記録するエンジン */
function recordAmbience() {
  const graph = createRecordingAudioContext(48000);
  const { ctx, destination } = graph;
  const audio = new AudioEngine();
  Object.assign(audio, {
    ctx,
    masterGain: destination,
    noiseBuffer: ctx.createBuffer(1, 96000, 48000),
    outdoorBus: new BuildingEchoBus(ctx, destination),
  });
  const quiet = { inGame: true, inVehicle: false, sirenType: 'none' as const, sirenDistance: Infinity };
  return { audio, graph, quiet };
}

describe('線路の右側の車輪', () => {
  it.each([
    ['taxi', 2],
    ['apc', 4],
    ['tank', 5],
    ['truck_trailer', 3],
    ['train_middle', 4],
  ] as const)('%sの右側は%d輪', (category, count) => {
    expect(rightWheelOffsets(category)).toHaveLength(count);
  });
  it('4両が同じ継ぎ目を踏む位置を先頭車の第1軸からの距離で追う', () => {
    const counter = new RailJointCounter();
    const positions: number[] = [];
    for (let i = 0; i <= 800; i++) {
      const hits = counter.advance(36, 0.01, i / 10);
      for (const hit of hits) if (hit.jointMeters === 0) positions.push(hit.offset);
    }
    expect(positions).toEqual(
      [0, 2.1, 13.8, 15.9, 20.4, 22.5, 34.2, 36.3, 40.8, 42.9, 54.6, 56.7, 61.2, 63.3, 75, 77.1].map((v) =>
        expect.closeTo(v, 6),
      ),
    );
  });
  it('更新中に複数の継ぎ目を通過しても同じ車輪を二重に数えない', () => {
    const counter = new RailJointCounter([0, 3]);
    const hits = counter.advance(36, 5);
    expect(hits.map((h) => h.delaySec)).toEqual([2.5, 2.8, 5]);
    expect(counter.advance(36, 0.3).map((h) => h.offset)).toEqual([3]);
  });
  it('加速中は先に打音を予約せず、右後輪がホイールベース分進んでから鳴る', () => {
    const counter = new RailJointCounter(rightWheelOffsets('taxi'));
    expect(counter.advance(36, 2.5)).toHaveLength(1);
    expect(counter.advance(18, 0.4)).toHaveLength(0);
    const hits = counter.advance(36, 0.2);
    expect(hits).toHaveLength(1);
    expect(hits[0].delaySec).toBeCloseTo((4.7 * 0.66 - 2) / 10);
  });
});

describe('定点で聞くロードノイズ', () => {
  it('高架下の車道・歩道・公園・線路を車両の接地位置で区別する', () => {
    const { world, listen } = roadside();
    const car = world.spawnVehicle('taxi', 100, 100, 0);
    car.vx = 15;
    const sounds = [100, 108, 150, 125].map((y) => {
      car.x = y === 150 ? 135 : 100;
      car.y = y;
      car.z = world.getGroundElevationAt(car.x, y);
      return listen()?.[0];
    });
    expect(sounds.map((s) => s?.surface)).toEqual(['road', 'sidewalk', 'park', 'rail']);
    expect(new Set(sounds.map((s) => s?.grainHz)).size).toBe(4);
  });

  it('速度とタイヤの大きさ、接近と離反、左右と距離に追従する', () => {
    const { world, listen } = roadside();
    const car = world.spawnVehicle('compact', 101, 100, 0);
    car.vx = 8;
    const slow = listen()![0];
    car.vx = 16;
    const fast = listen()![0];
    expect(fast.gain).toBeGreaterThan(slow.gain);
    expect(fast.treadHz).toBeGreaterThan(slow.treadHz);
    expect(fast.pan).toBeLessThan(0);
    car.x = 109;
    const away = listen()![0];
    expect(away.pan).toBeGreaterThan(0);
    expect(away.grainHz).toBeLessThan(fast.grainHz);
    car.x = 150;
    expect(listen()![0].gain).toBeLessThan(away.gain);
    car.vx = 0;
    world.spawnVehicle('bus', 109, 100, 0).vx = 16;
    expect(listen()![0].grainHz).toBeLessThan(away.grainHz);
  });

  it('無音エンジンでも転がれば鳴り、自車・停止・空中・爆発・範囲外では鳴らない', () => {
    const { world, listen } = roadside();
    const car = world.spawnVehicle('kickboard', 115, 100, 0);
    expect(listen()).toEqual([]);
    car.vx = 8;
    expect(listen()).toHaveLength(1);
    expect(listen(car.id)).toEqual([]);
    car.z += 2;
    expect(listen()).toEqual([]);
    car.z -= 2;
    car.exploded = true;
    expect(listen()).toEqual([]);
    car.exploded = false;
    car.x = 180;
    expect(listen()).toEqual([]);
  });

  it('混雑しても大きく聞こえる8台までに絞り、合計音量を制限する', () => {
    const { world, listen } = roadside();
    const cars = Array.from({ length: 12 }, (_, i) => world.spawnVehicle('bus', 110 + i, 100, 0));
    for (const car of cars) car.vx = 25;
    const sounds = listen()!;
    expect(sounds.map((s) => s.vehicleId)).toEqual(cars.slice(0, 8).map((car) => car.id));
    expect(Math.hypot(...sounds.map((s) => s.gain))).toBeCloseTo(0.32);
  });

  it('音源を再利用し、線路に入ってから25mで前輪、ホイールベース分進むと後輪の打音を加え、離脱と試合終了で止める', () => {
    const { world, listen } = roadside();
    world.spawnVehicle('taxi', 105, 100, 0).vx = 25;
    const sound = listen()![0];
    const { audio, graph, quiet } = recordAmbience();
    const track = { ...sound, surface: 'rail' as const, dtSec: 0.5 };
    audio.updateSpatialAmbience({ ...quiet, roadNoise: [{ ...sound, dtSec: 1 }] });
    const [noise] = graph.ofKind('source');
    expect(graph.ofKind('filter').map((n) => n.frequency.calls.at(-1)?.value)).toEqual([
      sound.rumbleHz,
      sound.grainHz,
      sound.hissHz,
    ]);
    expect(graph.ofKind('panner')[0].pan.calls.at(-1)?.value).toBe(sound.pan);
    audio.updateSpatialAmbience({ ...quiet, roadNoise: [track] });
    expect(graph.ofKind('source')).toHaveLength(1);
    audio.updateSpatialAmbience({ ...quiet, roadNoise: [track] });
    expect(graph.ofKind('source')).toHaveLength(3);
    audio.updateSpatialAmbience({ ...quiet, roadNoise: [{ ...track, dtSec: 0.125 }] });
    expect(graph.ofKind('source')).toHaveLength(5);
    audio.updateSpatialAmbience({ ...quiet, roadNoise: [sound] });
    expect(
      graph
        .ofKind('source')
        .slice(1)
        .every((n) => n.stopTime === 0),
    ).toBe(true);
    expect(noise.stopTime).toBeNull();
    audio.stopAllGameLoops();
    expect(noise.stopTime).toBe(0);
  });

  it('通り過ぎた車両の音と打音は、鳴り終わったら出力から切り離す', () => {
    const { world, listen } = roadside();
    world.spawnVehicle('taxi', 105, 100, 0).vx = 25;
    const sound = { ...listen()![0], surface: 'rail' as const, dtSec: 1 };
    const { audio, graph, quiet } = recordAmbience();
    /** 止める予約のある音源を鳴り終わらせる */
    const finish = () => {
      for (const n of graph.nodes) if (n.stopTime !== null) (n as { onended?: () => void }).onended?.();
    };
    audio.updateSpatialAmbience({ ...quiet, roadNoise: [sound] });
    const before = graph.nodes.length;
    audio.updateSpatialAmbience({ ...quiet, roadNoise: [sound] });
    const envelopes = graph.nodes.slice(before).filter((n) => n.kind === 'gain');
    expect(envelopes.length).toBeGreaterThan(0);
    finish();
    expect(envelopes.every((n) => n.disconnected)).toBe(true);

    const [pan] = graph.ofKind('panner');
    expect(pan.disconnected).toBe(false);
    audio.updateSpatialAmbience({ ...quiet, roadNoise: [] });
    // 余韻が消えるまでは切らない
    expect(pan.disconnected).toBe(false);
    finish();
    expect(pan.disconnected).toBe(true);
  });

  it('モーター音がなくても線路の打音は独立して鳴り、90mで止まる', () => {
    const { audio, graph, quiet } = recordAmbience();
    const railNoise = {
      id: 'r',
      speed: 25,
      dtSec: 1,
      distance: 4,
      pan: -0.7,
      drive: 'coast' as const,
      structure: { viaduct: false, tunnel: false },
    };
    audio.updateSpatialAmbience({ ...quiet, railNoise });
    expect(graph.ofKind('oscillator')).toHaveLength(16);
    expect(graph.ofKind('panner')[0].pan.calls.at(-1)?.value).toBe(-0.7);
    audio.updateSpatialAmbience({ ...quiet, railNoise: { ...railNoise, distance: 90 } });
    expect(graph.ofKind('oscillator').every((n) => n.stopTime === 0)).toBe(true);
  });

  it('同じ編成の音を車両音と合流させても、継ぎ目までの残り距離を保持する', () => {
    const { audio, graph, quiet } = recordAmbience();
    const railNoise = {
      id: 'rail',
      speed: 20,
      dtSec: 0.06,
      distance: 10,
      pan: 0,
      drive: 'coast' as const,
      structure: { viaduct: false, tunnel: false },
    };
    audio.updateSpatialAmbience({ ...quiet, railNoise });
    expect(graph.ofKind('oscillator')).toHaveLength(0);
    audio.updateSpatialAmbience({ ...quiet, train: railNoise, railNoise: { ...railNoise, dtSec: 0.05 } });
    expect(graph.ofKind('oscillator').filter((n) => n.stopTime !== null)).toHaveLength(2);
  });

  it('車両音だけでは25m進んでも継ぎ目を鳴らさない', () => {
    const { ctx, destination, nodes } = createRecordingAudioContext(8000);
    const synth = new TrainRunSynth(ctx, destination, ctx.createBuffer(1, 16000, 8000));
    synth.update({
      id: 'motor',
      speed: 25,
      drive: 'coast',
      pan: 0,
      distance: 1,
      structure: { viaduct: false, tunnel: false },
      dtSec: 1,
    });
    expect(nodes.filter((n) => n.stopTime !== null)).toHaveLength(0);
  });
});
