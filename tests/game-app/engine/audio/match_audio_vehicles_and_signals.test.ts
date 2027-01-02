import { afterEach, describe, expect, it, vi } from 'vitest';
import { pedestrianSignalAudioModeAt } from '../../../../src/domain/road/signalTiming';
import { MatchAudioDirector } from '../../../../src/game-app/app/MatchAudioDirector';
import { AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';
import { computeVehicleMusicGain } from '../../../../src/game-app/engine/audio/VehicleMusic';
import { VEHICLES } from '../../../../src/game-app/game/constants';
import type { VehicleMusicSpec } from '../../../../src/game-app/game/GameTypes';
import { WorldState } from '../../../../src/game-app/game/WorldState';
import type { ProjectileEntity } from '../../../../src/game-app/game/WorldTypes';
import { InputAction, type PlayerInputState } from '../../../../src/game-app/input/InputManager';
import { createTestMapProject } from '../../../helpers/world/testMapProject';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

/** 空間音響へ渡す値 */
type SpatialAmbienceParams = Parameters<AudioEngine['updateSpatialAmbience']>[0];

/** 地面の高さ（空中判定の基準） */
const GROUND_Z = 5;
/** 街宣車（専用 BGM を持つ車両） */
const MUSIC_CAR = 'adtruck';

/**
 * 音の呼び出しを記録する試合
 * @returns ワールド・ローカルプレイヤー・ディレクタ・記録
 */
function createHarness() {
  const world = new WorldState(
    testMatchConfig({ targetValue: 500, timeLimitSec: 60 }),
    { project: createTestMapProject() },
  );
  const local = world.addPlayer('local', 'Local', false);
  Object.assign(local, { x: 100, y: 200, z: GROUND_Z });
  world.vehicles.clear();
  vi.spyOn(world, 'getGroundElevationAt').mockReturnValue(GROUND_Z);
  const audio = new AudioEngine();
  const station = audio.getCurrentStation();
  const calls = {
    ambience: vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => {}),
    engine: vi.spyOn(audio, 'updateEngine').mockImplementation(() => {}),
    approach: vi.spyOn(audio, 'playTrainApproachChime').mockReturnValue(null),
    departure: vi.spyOn(audio, 'playTrainDepartureMelody').mockReturnValue(null),
    select: vi.spyOn(audio, 'selectRadioStation').mockReturnValue(station),
    cycle: vi.spyOn(audio, 'cycleRadioStation').mockReturnValue(station),
    enter: vi.spyOn(audio, 'enterVehicleRadio').mockReturnValue(station),
    punch: vi.spyOn(audio, 'playPunchHit').mockImplementation(() => {}),
    pickup: vi.spyOn(audio, 'playPickup').mockImplementation(() => {}),
  };
  const director = new MatchAudioDirector(audio);
  return {
    world,
    local,
    director,
    calls,
    /**
     * 徒歩で 1 フレーム進め、空間音響へ渡した値を返す
     * @returns 空間音響の値
     */
    walk(): SpatialAmbienceParams {
      director.updatePlayerAudio(world, local, null, 0.02, null);
      return calls.ambience.mock.lastCall?.[0] as SpatialAmbienceParams;
    },
  };
}

/**
 * 入力
 * @param patch 上書き
 * @returns 入力の状態
 */
function input(patch: Partial<PlayerInputState>): PlayerInputState {
  return { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0, weaponSlot: 0, ...patch };
}

afterEach(() => vi.restoreAllMocks());

describe('列車の音', () => {
  it('動いている列車のうち、編成のどこかが最も近い列車の状態を渡す', () => {
    const { world, walk } = createHarness();
    // 東向きに走る（後ろの車両は西に 61.2m 続く）
    const base = { active: true, angle: 0, stationPhase: 'exit', approachChimeSeq: 0, departureMelodySeq: 0 };
    const rails = [
      { ...base, id: 'off', active: false, x: 100, y: 201, speed: 99 },
      { ...base, id: 'far', x: 130, y: 240, speed: 7 },
      { ...base, id: 'near', x: 140, y: 210, speed: 12 },
      { ...base, id: 'same', x: 100, y: 190, speed: 20 },
      { ...base, id: 'last', x: 100, y: 230, speed: 30 },
    ];
    vi.spyOn(world, 'getRailVehicles').mockReturnValue(rails as never);
    expect(walk().train).toEqual({
      id: 'near',
      speed: 12,
      drive: 'power',
      distance: 10,
      pan: 0,
      structure: { viaduct: false, tunnel: false },
      dtSec: 0.02,
    });
    for (const r of rails) r.active = false;
    expect(walk().train).toBeNull();
  });

  it('走っている区間の構造（高架・トンネル）と、近い車両の左右の位置を渡す', () => {
    const { world, walk } = createHarness();
    const viaduct = { viaduct: true, tunnel: false };
    const tunnel = { viaduct: false, tunnel: true };
    world.map.railTracks = [
      {
        id: 't',
        closed: false,
        points: [0, 200, 400].map((x) => ({ x, y: 200 })),
        segmentStructures: [viaduct, tunnel],
      },
    ];
    const rail = { id: 'r', active: true, trackId: 't', direction: 1, waypointIndex: 1, angle: Math.PI };
    Object.assign(rail, {
      x: 105,
      y: 200,
      speed: 5,
      stationPhase: 'entry',
      approachChimeSeq: 0,
      departureMelodySeq: 0,
    });
    vi.spyOn(world, 'getRailVehicles').mockReturnValue([rail] as never);
    const train = walk().train;
    expect(train).toMatchObject({ distance: 5, drive: 'brake', structure: viaduct });
    expect(train?.pan).toBeCloseTo(0.2);
    rail.waypointIndex = 2;
    expect(walk().train?.structure).toEqual(tunnel);
  });

  it('道路車両の engineSound を e231_500 にした場合も、自車・周辺車両ともに電車走行音として渡す', () => {
    const { world, local, walk } = createHarness();
    const prev = VEHICLES.kickboard.engineSound;
    VEHICLES.kickboard.engineSound = 'e231_500';
    try {
      vi.spyOn(world, 'getRailVehicles').mockReturnValue([]);
      // 無人停止中の車両は鳴らさない
      const parked = world.spawnVehicle('kickboard', 102, 200, 0);
      expect(walk().train).toBeNull();

      // 周辺を走行中の e231_500 道路車両は距離減衰・パン付きで鳴る
      parked.driverId = 'npc_1';
      parked.vx = 8;
      parked.throttleActive = true;
      expect(walk().train).toMatchObject({
        id: parked.id,
        speed: 8,
        drive: 'power',
        distance: 2,
        structure: { viaduct: false, tunnel: false },
      });

      // 自車として乗車すれば距離 0・パン 0 で優先され、アクセル・ブレーキ・停車に追従する
      const own = world.spawnVehicle('kickboard', local.x, local.y, 0);
      own.driverId = local.id;
      local.vehicleId = own.id;
      own.vx = 6;
      own.braking = true;
      expect(walk().train).toMatchObject({ id: own.id, speed: 6, drive: 'brake', distance: 0, pan: 0 });
    } finally {
      VEHICLES.kickboard.engineSound = prev;
    }
  });

  it('バス・トラックがブレーキで止まるとエア排気音を鳴らし、乗用車・爆発した車両では鳴らさない', () => {
    const { world, walk } = createHarness();
    const air = vi.spyOn(AudioEngine.prototype, 'playVehicleAirBrake').mockImplementation(() => {});
    const [bus, taxi, wreck] = (['bus', 'taxi', 'truck'] as const).map((c) => world.spawnVehicle(c, 103, 204, 0));
    for (const v of [bus, taxi, wreck]) Object.assign(v, { braking: true, vx: 10 });
    wreck.exploded = true;
    walk();
    for (const v of [bus, taxi, wreck]) v.vx = 0;
    walk();
    walk();
    expect(air.mock.calls).toEqual([['stop', 5, 3 / 25]]);
  });

  it('接近チャイムと発車メロディは番号が進んだときに 1 回だけ鳴らし、リセット後は同じ番号でも鳴らす', () => {
    const { world, walk, director, calls } = createHarness();
    const rail = { id: 'r', active: true, x: 103, y: 204, speed: 1, approachChimeSeq: 0, departureMelodySeq: 0 };
    vi.spyOn(world, 'getRailVehicles').mockReturnValue([rail] as never);
    walk();
    expect(calls.approach).not.toHaveBeenCalled();
    expect(calls.departure).not.toHaveBeenCalled();
    rail.approachChimeSeq = 1;
    walk();
    walk();
    expect(calls.approach.mock.calls).toEqual([[5]]);
    expect(calls.departure).not.toHaveBeenCalled();
    rail.departureMelodySeq = 1;
    walk();
    walk();
    expect(calls.departure.mock.calls).toEqual([[5]]);
    director.reset();
    walk();
    expect(calls.approach).toHaveBeenCalledTimes(2);
    expect(calls.departure).toHaveBeenCalledTimes(2);
  });

  it('鳴っている間は、鳴り始めた駅の位置からの距離を毎フレーム伝え、鳴り終わったらやめる', () => {
    const { world, local, walk, calls } = createHarness();
    const rail = { id: 'r', active: true, x: 103, y: 204, speed: 1, approachChimeSeq: 0, departureMelodySeq: 1 };
    vi.spyOn(world, 'getRailVehicles').mockReturnValue([rail] as never);
    const setDistance = vi.fn().mockReturnValue(true);
    calls.departure.mockReturnValue({ setDistance });
    walk();
    // 列車が走り去っても、音は駅から聞こえる
    rail.x = 900;
    local.x = 97;
    local.y = 196;
    walk();
    expect(setDistance).toHaveBeenLastCalledWith(10);
    setDistance.mockReturnValue(false);
    walk();
    setDistance.mockClear();
    walk();
    expect(setDistance).not.toHaveBeenCalled();
  });
});

describe('歩行者信号とロケットの音', () => {
  it('最も近い交差点の ID・鳴り方・距離を渡し、同じ距離なら先の交差点を使う', () => {
    const { world, walk } = createHarness();
    const zone = { radius: 10, cycleSec: 40 };
    world.map.trafficLightZones = [
      { ...zone, id: 'far', x: 160, y: 200, phaseOffsetSec: 0 },
      { ...zone, id: 'near', x: 103, y: 196, phaseOffsetSec: 0 },
      { ...zone, id: 'same', x: 97, y: 204, phaseOffsetSec: 20 },
      { ...zone, id: 'last', x: 100, y: 230, phaseOffsetSec: 20 },
    ];
    const modes = new Set<string>();
    for (let t = 0; t < 40; t += 4) {
      world.elapsedSec = t;
      const mode = pedestrianSignalAudioModeAt(world.map.trafficLightZones[1], t);
      modes.add(mode);
      expect(walk().pedSignal).toEqual({ signalId: 'near', mode, distance: 5, dtSec: 0.02 });
    }
    expect(modes.size).toBeGreaterThan(1);
  });

  it('ロケット弾だけを対象に、最も近い弾の距離と左右の位置を渡す', () => {
    const { world, walk } = createHarness();
    const projectiles = [
      { weaponId: 'pistol', x: 100, y: 200 },
      { weaponId: 'rocket', x: 130, y: 240 },
      { weaponId: 'rocket', x: 106, y: 208 },
      { weaponId: 'rocket', x: 94, y: 192 },
      { weaponId: 'rocket', x: 100, y: 250 },
    ] as ProjectileEntity[];
    world.projectiles.push(...projectiles);
    expect(walk()).toMatchObject({ rocketDistance: 10, rocketPan: 6 / 25 });
  });
});

describe('周囲の車両の音', () => {
  it('鳴らしていない車両は対象にせず、同じ距離なら先の車両を使う', () => {
    const { world, walk } = createHarness();
    world.spawnVehicle('taxi', 101, 200, 0);
    expect(walk()).toMatchObject({ sirenType: 'none', sirenDistance: Infinity, hornActive: false, hornPan: 0 });
    const police = world.spawnVehicle('police', 110, 200, 0);
    const ambulance = world.spawnVehicle('ambulance', 90, 200, 0);
    const far = world.spawnVehicle('swat', 100, 240, 0);
    for (const v of [police, ambulance, far]) Object.assign(v, { sirenActive: true, honking: true });
    expect(walk()).toMatchObject({ sirenType: 'police', sirenDistance: 10, hornDistance: 10, hornPan: 0.4 });
  });

  it('車両 BGM は曲ごとに最も大きく聞こえる 1 台だけを流し、聞こえない距離では流さない', () => {
    const { world, walk } = createHarness();
    const music = VEHICLES[MUSIC_CAR].music as VehicleMusicSpec;
    const track = { track: music.track, randomStart: true, doppler: 1 };
    const far = world.spawnVehicle(MUSIC_CAR, 100, 200 + music.maxDistance, 0);
    expect(walk().vehicleMusic).toEqual([]);
    far.y = 240;
    far.x = 105;
    expect(walk().vehicleMusic).toEqual([
      { ...track, gain: computeVehicleMusicGain(music, Math.hypot(5, 40)), pan: 0.2 },
    ]);
    const near = world.spawnVehicle(MUSIC_CAR, 110, 220, 0);
    const gain = computeVehicleMusicGain(music, Math.hypot(10, 20));
    expect(walk().vehicleMusic).toEqual([{ ...track, gain, pan: 0.4 }]);
    world.spawnVehicle(MUSIC_CAR, 90, 220, 0);
    world.spawnVehicle(MUSIC_CAR, 100, 250, 0);
    expect(walk().vehicleMusic).toEqual([{ ...track, gain, pan: 0.4 }]);
    near.exploded = true;
    expect(walk().vehicleMusic).toEqual([{ ...track, gain, pan: -0.4 }]);
  });

  it('曲が違えば別々に流し、先頭から流す曲には randomStart を付けない', () => {
    const { world, walk } = createHarness();
    const original = VEHICLES.taxi;
    const music: VehicleMusicSpec = {
      ...(VEHICLES[MUSIC_CAR].music as VehicleMusicSpec),
      track: 'bgm/x',
      when: 'driven',
    };
    delete music.randomStart;
    try {
      VEHICLES.taxi = { ...original, music };
      world.spawnVehicle(MUSIC_CAR, 100, 205, 0);
      const taxi = world.spawnVehicle('taxi', 100, 210, 0);
      expect(walk().vehicleMusic).toHaveLength(1);
      taxi.driverId = 'someone';
      expect(walk().vehicleMusic?.[1]).toStrictEqual({ track: 'bgm/x', gain: music.volume, pan: 0, doppler: 1 });
    } finally {
      VEHICLES.taxi = original;
    }
  });
});

describe('車載ラジオとエンジン音', () => {
  it('局の選択と切り替えはラジオのある車両でだけ、押した瞬間に効く', () => {
    const { world, local, director, calls } = createHarness();
    const taxi = world.spawnVehicle('taxi', 100, 200, 0);
    const adtruck = world.spawnVehicle(MUSIC_CAR, 100, 200, 0);
    const pressed = input({ weaponSlot: 2, actions: InputAction.RADIO });
    director.updatePlayerAudio(world, local, null, 0.02, pressed);
    director.updatePlayerAudio(world, local, null, 0.02, null);
    director.updatePlayerAudio(world, local, adtruck, 0.02, pressed);
    expect(calls.select).not.toHaveBeenCalled();
    expect(calls.cycle).not.toHaveBeenCalled();
    expect(calls.enter).not.toHaveBeenCalled();
    director.reset();
    director.updatePlayerAudio(world, local, taxi, 0.02, pressed);
    director.updatePlayerAudio(world, local, taxi, 0.02, pressed);
    director.updatePlayerAudio(world, local, taxi, 0.02, input({}));
    expect(calls.select.mock.calls).toEqual([[2]]);
    expect(calls.cycle).toHaveBeenCalledTimes(1);
  });

  it.each([
    // 地面からの高さ, アクセル, 前後入力 → 空中, エンジンを吹かす
    [0, false, -1, false, false],
    [0, true, 0, false, true],
    [0.15, false, -1, false, false],
    [0.16, false, -1, true, true],
    [0.16, false, -0.1, true, false],
    [0.16, false, 0, true, false],
    [0.16, false, null, true, false],
  ])('高さ %s・アクセル %s・入力 %s', (height, throttleActive, moveY, airborne, throttle) => {
    const { world, local, director, calls } = createHarness();
    const taxi = world.spawnVehicle('taxi', 100, 200, 0);
    Object.assign(taxi, { z: GROUND_Z + height, throttleActive, vx: 3, vy: 1, angle: Math.PI / 6 });
    director.updatePlayerAudio(world, local, taxi, 0.02, moveY === null ? null : input({ moveY }));
    const extras = calls.engine.mock.lastCall?.[5];
    expect(extras).toMatchObject({ airborne, throttleActive: throttle });
    expect(extras?.latSpeed).toBeCloseTo(1.5 - Math.sqrt(3) / 2, 10);
  });
});

describe('効果音の対象', () => {
  it('打撃は自分か 35m 未満、アイテム取得は自分の分だけ鳴らす', () => {
    const { world, local, director, calls } = createHarness();
    const far = { x: 200, y: 200 };
    world.recentMeleeHits.push({ attackerId: 'a', ...far }, { attackerId: 'b', ...far });
    world.recentPickups.push({ playerId: 'a', ...far }, { playerId: 'b', ...far });
    /** 効果音を処理する */
    const run = () => {
      director.processHostAudioEvents(world, local.id, local.x, local.y, null, () => {});
    };
    run();
    expect(calls.punch).not.toHaveBeenCalled();
    expect(calls.pickup).not.toHaveBeenCalled();
    world.recentMeleeHits.push({ attackerId: 'local', ...far });
    world.recentPickups.push({ playerId: 'local', ...far });
    run();
    expect(calls.punch).toHaveBeenCalledTimes(1);
    expect(calls.pickup).toHaveBeenCalledTimes(1);
  });
});
