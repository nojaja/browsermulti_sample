import { describe, expect, it, vi } from 'vitest';
import { MatchAudioDirector } from '../../../src/game-app/app/MatchAudioDirector';
import { AudioEngine } from '../../../src/game-app/engine/audio/AudioEngine';
import type { CameraController } from '../../../src/game-app/engine/camera/CameraController';
import { VEHICLES } from '../../../src/game-app/game/constants';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { createTestMapProject } from '../../helpers/world/testMapProject';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

/**
 * 小規模マップで試合の音響境界を検証する。
 * @returns 試合状態と音響ディレクタ
 */
function createMatchAudio() {
  const world = new WorldState(
    testMatchConfig({ targetValue: 500, timeLimitSec: 60 }),
    { project: createTestMapProject() },
  );
  const local = world.addPlayer('local', 'Local', false);
  local.x = 100;
  local.y = 200;
  const audio = new AudioEngine();
  return { world, local, audio, director: new MatchAudioDirector(audio) };
}

describe('MatchAudioDirector', () => {
  it('ローカル発生または可聴範囲内の効果音を再生し、爆発位置をカメラと描画に渡す', () => {
    const { world, local, audio, director } = createMatchAudio();
    const shots = vi.spyOn(audio, 'playShot').mockImplementation(() => {});
    const punches = vi.spyOn(audio, 'playPunchHit').mockImplementation(() => {});
    const explosion = vi.spyOn(audio, 'playExplosion').mockImplementation(() => {});
    const collision = vi.spyOn(audio, 'playCollision').mockImplementation(() => {});
    const runOver = vi.spyOn(audio, 'playVehicleRunOver').mockImplementation(() => {});
    const pickup = vi.spyOn(audio, 'playPickup').mockImplementation(() => {});
    const radio = vi.spyOn(audio, 'playPoliceRadio').mockImplementation(() => {});
    const shake = vi.fn();
    const shock = vi.fn();
    world.recentShots.push(
      { playerId: 'local', weaponId: 'pistol', x: 150, y: 200 },
      { playerId: 'remote', weaponId: 'shotgun', x: 100, y: 234 },
      { playerId: 'remote', weaponId: 'rocket', x: 100, y: 235 },
    );
    world.recentMeleeHits.push(
      { attackerId: 'local', x: 150, y: 200 },
      { attackerId: 'remote', x: 100, y: 234 },
      { attackerId: 'remote', x: 100, y: 235 },
    );
    world.recentExplosions.push({
      eventId: 1,
      x: 106,
      y: 208,
      z: 2,
      radius: 5,
      explosionClass: 'EXPLODE_NORMAL',
      attackerId: 'remote',
    });
    world.recentMolotovImpacts.push({ x: 112, y: 205 });
    world.recentCollisions.push({ x: 100, y: 239, speed: 12 }, { x: 140, y: 200, speed: 15 });
    world.recentVehicleRunOvers.push({ x: 100, y: 244, speed: 13 }, { x: 145, y: 200, speed: 18 });
    world.recentPickups.push({ playerId: 'remote', x: 100, y: 200 }, { playerId: 'local', x: 100, y: 200 });
    world.recentWantedIncreases.push('remote');
    const camera = { triggerExplosionShake: shake } as unknown as CameraController;

    director.processHostAudioEvents(world, local.id, local.x, local.y, camera, shock);

    expect(shots.mock.calls).toEqual([['pistol'], ['shotgun']]);
    expect(punches).toHaveBeenCalledTimes(2);
    expect(explosion.mock.calls).toEqual([[10], [13]]);
    expect(shake.mock.calls).toEqual([
      [106, 208, 'EXPLODE_NORMAL'],
      [112, 205, 'EXPLODE_SMALL'],
    ]);
    expect(shock.mock.calls).toEqual([
      [106, 208, 2, 'EXPLODE_NORMAL', 100, 200],
      [112, 205, 0, 'EXPLODE_SMALL', 100, 200],
    ]);
    expect(collision.mock.calls).toEqual([[12]]);
    expect(runOver.mock.calls).toEqual([[44, 13]]);
    expect(pickup).toHaveBeenCalledTimes(1);
    expect(radio).not.toHaveBeenCalled();

    world.recentWantedIncreases.push('local');
    director.processHostAudioEvents(world, local.id, local.x, local.y, null, shock);
    expect(radio).toHaveBeenCalledTimes(1);
  });

  it('乗降と入力の押下時にラジオを切り替え、空中と徒歩のエンジン状態を伝える', () => {
    const { world, local, audio, director } = createMatchAudio();
    const station = audio.getCurrentStation();
    const enter = vi.spyOn(audio, 'enterVehicleRadio').mockReturnValue(station);
    const exit = vi.spyOn(audio, 'exitVehicleRadio').mockImplementation(() => {});
    const select = vi.spyOn(audio, 'selectRadioStation').mockReturnValue(station);
    const cycle = vi.spyOn(audio, 'cycleRadioStation').mockReturnValue(station);
    const engine = vi.spyOn(audio, 'updateEngine').mockImplementation(() => {});
    vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => {});
    const firstCar = world.spawnVehicle('taxi', local.x, local.y, 0);
    const secondCar = world.spawnVehicle('taxi', local.x, local.y, 0);
    vi.spyOn(world, 'getGroundElevationAt').mockReturnValue(5);
    Object.assign(firstCar, { z: 5.25, vx: 3, vy: 4, gear: 2, braking: true, drifting: true });
    Object.assign(local, { vx: 5, vy: 12 });
    const input = { seq: 1, moveX: 0, moveY: -0.5, aimAngle: 0, actions: InputAction.RADIO, weaponSlot: 3 };

    director.updatePlayerAudio(world, local, firstCar, 0.02, input);
    expect(engine).toHaveBeenLastCalledWith(true, 5, 2, 0.02, 'taxi', {
      airborne: true,
      throttleActive: true,
      braking: true,
      handbraking: false,
      drifting: true,
      skidding: false,
      latSpeed: 4,
      maxSpeed: VEHICLES.taxi.maxSpeed,
      shiftTimer: 0,
      shiftDown: false,
      skidIntensity: 0,
    });
    director.updatePlayerAudio(world, local, firstCar, 0.02, input);
    director.updatePlayerAudio(world, local, secondCar, 0.02, { ...input, weaponSlot: 4, actions: 0 });
    director.updatePlayerAudio(world, local, secondCar, 0.02, { ...input, weaponSlot: 1 });
    director.updatePlayerAudio(world, local, null, 0.02, null);

    expect(enter.mock.calls).toEqual([[firstCar.id], [secondCar.id]]);
    expect(exit.mock.calls).toEqual([[firstCar.id], [secondCar.id]]);
    expect(select.mock.calls).toEqual([[3], [1]]);
    expect(cycle).toHaveBeenCalledTimes(2);
    expect(engine).toHaveBeenLastCalledWith(false, 13, 1, 0.02, undefined, undefined);
  });

  it('最寄りのサイレンとクラクションを選び、着地とリセット後は悲鳴を再生できる', () => {
    const { world, local, audio, director } = createMatchAudio();
    const ambience = vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => {});
    const scream = vi.spyOn(audio, 'playPlayerBlownScream').mockImplementation(() => {});
    vi.spyOn(audio, 'updateEngine').mockImplementation(() => {});
    vi.spyOn(world, 'getGroundElevationAt').mockReturnValue(0);
    const police = world.spawnVehicle('police', 115, 200, 0);
    const ambulance = world.spawnVehicle('ambulance', 103, 204, 0);
    const truck = world.spawnVehicle('swat', 94, 208, 0);
    Object.assign(police, { sirenActive: true, honking: true });
    ambulance.sirenActive = true;
    truck.honking = true;
    const remote = world.addPlayer('remote', 'Remote', false);
    Object.assign(remote, { x: 103, y: 204, downed: true, z: 3 });

    director.updatePlayerAudio(world, local, null, 0.02, null);
    expect(ambience).toHaveBeenLastCalledWith({
      inGame: true,
      inVehicle: false,
      sirenType: 'ambulance',
      sirenDistance: 5,
      sirenDoppler: 1,
      hornActive: true,
      hornProfile: 'truck',
      hornDistance: 10,
      hornPan: -0.24,
      hornDoppler: 1,
      vehicleMusic: [],
      otherEngines: [],
      otherSkids: [],
      buildingEcho: expect.any(Number),
      rocketDistance: Infinity,
      rocketPan: 0,
      train: null,
      roadNoise: [],
      railNoise: null,
      pedSignal: {
        signalId: null,
        mode: 'none',
        distance: Infinity,
        dtSec: 0.02,
      },
    });

    ambulance.exploded = true;
    director.updatePlayerAudio(world, local, null, 0.02, null);
    expect(ambience).toHaveBeenLastCalledWith(expect.objectContaining({ sirenType: 'police', sirenDistance: 15 }));
    expect(scream.mock.calls).toEqual([[5]]);

    remote.z = 0;
    director.updatePlayerAudio(world, local, null, 0.02, null);
    remote.z = 3;
    director.updatePlayerAudio(world, local, null, 0.02, null);
    director.reset();
    director.updatePlayerAudio(world, local, null, 0.02, null);
    expect(scream.mock.calls).toEqual([[5], [5], [5]]);
  });

  it('高架の上で倒れているだけなら悲鳴を鳴らさず、床版から吹き飛んだときに鳴らす', () => {
    const { world, local, audio, director } = createMatchAudio();
    const scream = vi.spyOn(audio, 'playPlayerBlownScream').mockImplementation(() => {});
    vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => {});
    vi.spyOn(audio, 'updateEngine').mockImplementation(() => {});
    vi.spyOn(world, 'getGroundElevationAt').mockImplementation((_x, _y, z) => (z !== undefined && z >= 18.5 ? 20 : 0));
    const remote = world.addPlayer('remote', 'Remote', false);
    Object.assign(remote, { x: 103, y: 204, downed: true, z: 20 });

    director.updatePlayerAudio(world, local, null, 0.02, null);
    expect(scream).not.toHaveBeenCalled();

    remote.z = 23;
    director.updatePlayerAudio(world, local, null, 0.02, null);
    expect(scream.mock.calls).toEqual([[5]]);
  });
});
