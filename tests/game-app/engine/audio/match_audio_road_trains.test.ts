import { afterEach, describe, expect, it, vi } from 'vitest';
import { MatchAudioDirector } from '../../../../src/game-app/app/MatchAudioDirector';
import { AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';
import type { TrainRunPlayback } from '../../../../src/game-app/engine/audio/TrainRunModel';
import { WorldState } from '../../../../src/game-app/game/WorldState';
import { createTestMapProject } from '../../../helpers/world/testMapProject';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

/**
 * 音の呼び出しを記録する試合（車両・列車は空。聞く位置は (100, 200)）
 * @returns ワールド・ディレクタ・進める関数・排気音の記録
 */
function createHarness() {
  const world = new WorldState(
    testMatchConfig({ targetValue: 500, timeLimitSec: 60 }),
    { project: createTestMapProject() },
  );
  world.vehicles.clear();
  vi.spyOn(world, 'getRailVehicles').mockReturnValue([]);
  const audio = new AudioEngine();
  const ambience = vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => {});
  const air = vi.spyOn(audio, 'playVehicleAirBrake').mockImplementation(() => {});
  const director = new MatchAudioDirector(audio);
  return {
    world,
    director,
    air,
    /**
     * 1 フレーム進め、鳴らす電車の走行音を返す
     * @param vehicleId 自分が乗っている車両
     * @returns 走行音（無ければ null）
     */
    listen(vehicleId: string | null = null): TrainRunPlayback | null {
      director.updateSpatialAmbienceForPlayer(world, { x: 100, y: 200, vehicleId }, vehicleId !== null, 0.02);
      return ambience.mock.lastCall?.[0].train ?? null;
    },
  };
}

afterEach(() => vi.restoreAllMocks());

describe('線路の外にある電車の走行音', () => {
  it('誰も乗っていなければ、動いているときだけ鳴らす', () => {
    const { world, listen } = createHarness();
    const car = world.spawnVehicle('train_middle', 103, 204, 0);
    Object.assign(car, { driverId: null, lightsOccupied: false, vx: 0.15, vy: 0 });
    expect(listen()).toBeNull();
    car.vx = 0.16;
    expect(listen()).toMatchObject({ id: car.id, distance: 5, drive: 'coast', pan: 3 / 25 });
  });

  it.each([
    ['運転者がいる', { driverId: 'npc_1' }],
    ['灯火で乗車が分かる', { lightsOccupied: true }],
  ])('%s車両は、止まっていても対象にする', (_label, state) => {
    const { world, listen } = createHarness();
    const car = world.spawnVehicle('train_middle', 103, 204, 0);
    Object.assign(car, { driverId: null, lightsOccupied: false, vx: 0, vy: 0 }, state);
    expect(listen()).toMatchObject({ id: car.id, speed: 0, drive: 'stopped' });
  });

  it('爆発した車両・牽引されている車両・電車の音でない車両は対象にしない', () => {
    const { world, listen } = createHarness();
    const car = world.spawnVehicle('train_middle', 103, 204, 0);
    Object.assign(car, { vx: 8 });
    expect(listen()?.id).toBe(car.id);
    car.exploded = true;
    expect(listen()).toBeNull();
    Object.assign(car, { exploded: false, towingTractorId: 'tractor' });
    expect(listen()).toBeNull();
    world.vehicles.clear();
    world.spawnVehicle('taxi', 103, 204, 0).vx = 8;
    expect(listen()).toBeNull();
  });

  it('最も近い車両を選び、同じ距離なら先の車両を使う', () => {
    const { world, listen } = createHarness();
    const [, near] = [130, 110, 90, 140].map((x) => {
      const car = world.spawnVehicle('train_middle', x, 200, 0);
      car.vx = 8;
      return car;
    });
    expect(listen()).toMatchObject({ id: near.id, distance: 10, pan: 0.4 });
  });

  it('操作の状態が届かない車両は、灯火で乗車が分かり運転者が不明のときだけ、走行中を加速とみなす', () => {
    const { world, listen } = createHarness();
    const car = world.spawnVehicle('train_middle', 103, 204, 0);
    /**
     * 走行中の運転状態
     * @param driverId 運転者
     * @param lightsOccupied 灯火で乗車が分かるか
     * @param own 自分が乗っているか
     * @returns 運転状態
     */
    const driveOf = (driverId: string | null, lightsOccupied: boolean, own = false): string | undefined => {
      Object.assign(car, { driverId, lightsOccupied, vx: 8 });
      return listen(own ? car.id : null)?.drive;
    };
    expect(driveOf(null, true)).toBe('power');
    expect(driveOf(null, false)).toBe('coast');
    expect(driveOf('npc_1', true)).toBe('coast');
    expect(driveOf(null, true, true)).toBe('coast');
  });

  it('自分が乗っている車両は、離れていても距離 0・左右なしで、止まっていても鳴らす', () => {
    const { world, listen } = createHarness();
    const car = world.spawnVehicle('train_middle', 110, 200, 0);
    Object.assign(car, { driverId: null, lightsOccupied: false, vx: 0, vy: 0 });
    expect(listen(car.id)).toMatchObject({ id: car.id, distance: 0, pan: 0 });
    expect(listen('other')).toBeNull();
  });
});

describe('線路の列車までの距離', () => {
  it('編成は進行方向の反対へ 61.2m 続くものとして、縦向きでも最も近い所から測る', () => {
    const { world, listen } = createHarness();
    const rail = { id: 'r', active: true, angle: Math.PI / 2, x: 110, y: 240, speed: 5 };
    vi.spyOn(world, 'getRailVehicles').mockReturnValue([rail] as never);
    expect(listen()?.distance).toBeCloseTo(10, 9);
    rail.y = 200 + 61.2 + 24;
    expect(listen()?.distance).toBeCloseTo(26, 9);
    rail.y = 176;
    expect(listen()?.distance).toBeCloseTo(26, 9);
  });

  it('止めてある列車では、接近チャイムも発車メロディも鳴らさない', () => {
    const { world, director, listen } = createHarness();
    const audio = (director as unknown as { audio: AudioEngine }).audio;
    const chime = vi.spyOn(audio, 'playTrainApproachChime').mockReturnValue(null);
    const rail = { id: 'r', active: false, angle: 0, x: 110, y: 200, speed: 5, approachChimeSeq: 1 };
    vi.spyOn(world, 'getRailVehicles').mockReturnValue([rail] as never);
    listen();
    expect(chime).not.toHaveBeenCalled();
    rail.active = true;
    listen();
    expect(chime).toHaveBeenCalledTimes(1);
  });
});

describe('空気ブレーキの記録', () => {
  /**
   * ブレーキ中のバスがいる試合
   * @returns 試合とバス
   */
  function brakingBus() {
    const harness = createHarness();
    const bus = harness.world.spawnVehicle('bus', 103, 204, 0);
    Object.assign(bus, { braking: true, vx: 10 });
    harness.listen();
    bus.vx = 0;
    return { ...harness, bus };
  }

  it('走っていたバスが止まれば鳴らす', () => {
    const { listen, air } = brakingBus();
    listen();
    expect(air).toHaveBeenCalledTimes(1);
  });

  it('試合をやり直したら、前の試合のブレーキを引き継がない', () => {
    const { director, listen, air } = brakingBus();
    director.reset();
    listen();
    expect(air).not.toHaveBeenCalled();
  });

  it('一度いなくなった車両の記録は消し、同じ ID で戻っても前のブレーキを引き継がない', () => {
    const { world, bus, listen, air } = brakingBus();
    world.vehicles.delete(bus.id);
    listen();
    world.vehicles.set(bus.id, bus);
    listen();
    expect(air).not.toHaveBeenCalled();
  });
});
