import { describe, expect, it, vi } from 'vitest';
import { computeVehicleInertia } from '../../../../../src/game-app/game/config/vehicleDrivetrainConfig';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { attachTrailerPair, computeInitialTrailerPose } from '../../../../../src/game-app/game/systems/vehicle/TrailerArticulation';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapTypes';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

describe('車両物理の単一ティック更新', () => {
  it.each([
    { mode: '誘爆', timer: 'chainExplosionTimer', explosionClass: 'EXPLODE_NORMAL', detail: 'vehicle_explosion' },
    { mode: 'カーボム', timer: 'bombTimer', explosionClass: 'EXPLODE_LARGE', detail: 'car_bomb' },
  ] as const)('$mode は残り時間がちょうどゼロのティックで一度だけ起爆する', ({ timer, explosionClass, detail }) => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car[timer] = 0.5;

    world.vehiclePhysics.updateVehicle(car, 0.25);
    expect(car[timer]).toBe(0.25);
    expect(car.exploded).toBe(false);
    expect(world.recentExplosions).toHaveLength(0);

    world.vehiclePhysics.updateVehicle(car, 0.25);
    expect(car[timer]).toBe(0);
    expect(car.exploded).toBe(true);
    expect(world.recentExplosions).toEqual([expect.objectContaining({ explosionClass, detail })]);

    world.vehiclePhysics.updateVehicle(car, 0.25);
    expect(world.recentExplosions).toHaveLength(1);
  });

  it('爆発した車は、残骸の残り時間を減らし、サイレンと煙を止める', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('police', 50, 50, 0);
    Object.assign(car, { exploded: true, wreckTimer: 3, sirenActive: true, isSmoking: true });

    world.vehiclePhysics.updateVehicle(car, 0.25);

    expect([car.wreckTimer, car.sirenActive, car.isSmoking]).toEqual([2.75, false, false]);
  });

  it('誘爆とカーボムのタイマーが同時に満了すると誘爆を先に処理する', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.chainExplosionTimer = 0.25;
    car.bombTimer = 0.25;

    world.vehiclePhysics.updateVehicle(car, 0.25);

    expect(world.recentExplosions).toEqual([
      expect.objectContaining({ explosionClass: 'EXPLODE_NORMAL', detail: 'vehicle_explosion' }),
    ]);
    expect(car.bombTimer).toBe(0);
  });

  it('前進速度より横滑りを強く減衰させ、角速度の符号を保って減速する', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.vx = 6;
    car.vy = 6;
    car.omega = -2;

    world.vehiclePhysics.updateVehicle(car, 0.1);

    expect(car.vx).toBeCloseTo(6 * Math.exp(-0.25));
    expect(car.vy).toBeGreaterThan(0);
    expect(car.vy).toBeLessThan(car.vx);
    expect(car.angle).toBeCloseTo(-0.2);
    expect(car.omega).toBeCloseTo(-2 * Math.exp(-0.42));
    expect(car.skidding).toBe(true);
  });

  it('上り坂を高速で越えると進入速度と勾配に応じた上向き速度が付く', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.z = 4;
    car.vx = 12;
    vi.spyOn(world, 'getGroundElevationAt').mockImplementation((x) => (x > 50 ? 3.9 : 4 + (x - 50) * 0.5));

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.x).toBeGreaterThan(50);
    expect(car.z).toBe(4);
    expect(car.vz).toBeCloseTo(car.vx * 0.425);
  });

  it.each([
    { speed: 3, skidding: false },
    { speed: 5, skidding: true },
  ])('ハンドブレーキ中の速度 $speed m/s ではスキッド判定が $skidding になる', ({ speed, skidding }) => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.vx = speed;
    car.handbraking = true;

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.drifting).toBe(true);
    expect(car.skidding).toBe(skidding);
    expect(car.handbraking).toBe(false);
  });

  it('ハンドブレーキを解除した直後は、ドリフト中の横滑りと前進抵抗を適用する', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const driver = world.addPlayer('driver', 'Driver', false);
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    driver.vehicleId = car.id;
    car.driverId = driver.id;
    car.vx = 10;
    world.vehiclePhysics.driveVehicle(
      driver,
      car,
      { seq: 1, moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.JUMP_HANDBRAKE },
      0.1,
    );
    car.handbraking = false;
    car.braking = false;
    car.angle = 0;
    car.vx = 6;
    car.vy = 1;

    world.vehiclePhysics.updateVehicle(car, 0.1);

    const lateralDamping = Math.max(2.4, (1 - VEHICLES.taxi.handbrakeSlide * 0.5) * 4.5);
    expect(car.vx).toBeCloseTo(6 * Math.exp(-0.045));
    expect(car.vy).toBeCloseTo(Math.exp(-lateralDamping * 0.1));
    expect(car.drifting).toBe(true);
    expect(car.skidding).toBe(true);
  });
});

describe('車両物理の状態遷移', () => {
  it.each([
    { label: '無人の一般車', isNpc: false, driven: false, honking: false },
    { label: 'NPC 車', isNpc: true, driven: false, honking: true },
    { label: '運転中の車', isNpc: false, driven: true, honking: true },
  ])('$label のクラクションは更新後 $honking になる', ({ isNpc, driven, honking }) => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.isNpc = isNpc;
    car.honking = true;
    if (driven) car.driverId = world.addPlayer('driver', 'Driver', false).id;

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.honking).toBe(honking);
  });

  it.each([
    { tile: TileType.PARK, before: 0, after: 1 },
    { tile: TileType.WATER, before: 0, after: 3 },
    { tile: TileType.ROAD, before: 1, after: 0 },
    { tile: TileType.ROAD, before: 3, after: 0 },
    { tile: TileType.ROAD, before: 2, after: 2 },
  ] as const)('路面 $tile ではタイヤ汚れ $before を $after にする', ({ tile, before, after }) => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.tireCoat = before;
    vi.spyOn(world, 'getTileAtWorld').mockReturnValue(tile);

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.tireCoat).toBe(after);
  });

  it('無人車のブレーキとハンドブレーキは解除し、運転中は保持する', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const empty = world.spawnVehicle('taxi', 50, 50, 0);
    const driven = world.spawnVehicle('taxi', 80, 80, 0);
    driven.driverId = world.addPlayer('driver', 'Driver', false).id;
    for (const car of [empty, driven]) {
      car.braking = true;
      car.handbraking = true;
      world.vehiclePhysics.updateVehicle(car, 1 / 60);
    }

    expect([empty.braking, empty.handbraking]).toEqual([false, false]);
    expect([driven.braking, driven.handbraking]).toEqual([true, true]);
  });

  it.each([
    { label: '横滑り 1.5 m/s', vx: 0, vy: 1.5, braking: false, throttle: false, category: 'taxi', skidding: true },
    { label: '横滑り 0.8 m/s', vx: 0, vy: 0.8, braking: false, throttle: false, category: 'taxi', skidding: false },
    { label: '7 m/s で制動', vx: 7, vy: 0, braking: true, throttle: false, category: 'taxi', skidding: true },
    { label: '5 m/s で制動', vx: 5, vy: 0, braking: true, throttle: false, category: 'taxi', skidding: false },
    { label: '停止からの空転', vx: 0, vy: 0, braking: false, throttle: true, category: 'taxi', skidding: true },
    { label: '5 m/s で加速', vx: 5, vy: 0, braking: false, throttle: true, category: 'taxi', skidding: true },
    { label: '7 m/s で加速', vx: 7, vy: 0, braking: false, throttle: true, category: 'taxi', skidding: false },
    {
      label: 'グリップの強い車の加速',
      vx: 0,
      vy: 0,
      braking: false,
      throttle: true,
      category: 'swat',
      skidding: false,
    },
  ] as const)('$label ではスキッド判定が $skidding になる', ({ vx, vy, braking, throttle, category, skidding }) => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle(category, 50, 50, 0);
    car.vx = vx;
    car.vy = vy;
    car.braking = braking;
    car.throttleActive = throttle;

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.skidding).toBe(skidding);
    expect(car.drifting).toBe(false);
  });

  it('空中ではハンドブレーキ中でもドリフト・スキッドにならない', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.z = 3;
    car.vx = 10;
    car.handbraking = true;

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.drifting).toBe(false);
    expect(car.skidding).toBe(false);
  });

  it('角速度が十分小さくなったら 0 に丸め、まだ大きければ残す', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const small = world.spawnVehicle('taxi', 50, 50, 0);
    const large = world.spawnVehicle('taxi', 80, 80, 0);
    small.omega = 1.5e-4;
    large.omega = 2e-4;

    world.vehiclePhysics.updateVehicle(small, 0.1);
    world.vehiclePhysics.updateVehicle(large, 0.1);

    expect(small.omega).toBe(0);
    expect(large.omega).toBeCloseTo(2e-4 * Math.exp(-0.42), 9);
  });
});

describe('車両の坂道追従と飛び出し', () => {
  /**
   * x=50 までは高さ 4m の平地、その先は 45 度で下る地形
   * @param x 東西座標 [m]
   * @returns 地面高さ [m]
   */
  function flatThenDownhill(x: number): number {
    return x > 50 ? 4 - (x - 50) : 4;
  }

  /**
   * 全域で 45 度に下り続ける地形（x=50 で高さ 4m）
   * @param x 東西座標 [m]
   * @returns 地面高さ [m]
   */
  function steadyDownhill(x: number): number {
    return 4 - (x - 50);
  }

  /**
   * x=50 までは緩い上り、その先は頂上をわずかに越えて下がる地形
   * @param x 東西座標 [m]
   * @returns 地面高さ [m]
   */
  function gentleClimbCrest(x: number): number {
    return x > 50 ? 3.9 : 4 + (x - 50) * 0.5;
  }
  /**
   * x=50 を境に地面高さを切り替えた車両を用意する
   * @param speed 東向きの速度 [m/s]
   * @param groundAt x 座標から地面高さを返す関数
   * @returns world と車両
   */
  function setup(speed: number, groundAt: (x: number) => number) {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.z = groundAt(50);
    car.vx = speed;
    vi.spyOn(world, 'getGroundElevationAt').mockImplementation((x) => groundAt(x));
    return { world, car };
  }

  it('平地から急な下りへ高速で進むと地面に吸着せず空中へ出る', () => {
    const { world, car } = setup(20, flatThenDownhill);

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.z).toBe(4);
    expect(car.vz).toBe(0);
  });

  it('平地から急な下りへ低速で進むと地面に沿って下る', () => {
    const { world, car } = setup(10, flatThenDownhill);

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.z).toBeCloseTo(flatThenDownhill(car.x));
    expect(car.z).toBeLessThan(4);
  });

  it('平地から緩い下りへ高速で進んでも、地面に沿って下る', () => {
    const { world, car } = setup(20, (x) => (x > 50 ? 4 - (x - 50) * 0.3 : 4));

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.x).toBeGreaterThan(50.2);
    expect(car.z).toBeCloseTo(4 - (car.x - 50) * 0.3);
  });

  it('すでに下っている坂を高速で進むと地面に沿って下る', () => {
    const { world, car } = setup(20, steadyDownhill);

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.z).toBeCloseTo(steadyDownhill(car.x));
    expect(car.z).toBeLessThan(4);
  });

  it('連続走行で下れない段差では地面へ吸着しない', () => {
    const { world, car } = setup(10, (x) => (x > 50 ? 0 : 4));

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.z).toBe(4);
    expect(car.vz).toBe(0);
  });

  it('緩い上りは低速なら跳ばずに地面へ沿う', () => {
    const { world, car } = setup(5, gentleClimbCrest);

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.vz).toBe(0);
    expect(car.z).toBeCloseTo(3.9, 9);
  });

  it('上昇中の車は高い地面の上へ移動しても地面へ吸着しない', () => {
    const { world, car } = setup(10, (x) => (x > 50 ? 12 : 0));
    car.z = 10;
    car.vz = 2;

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.z).toBeLessThan(11);
    expect(car.vz).not.toBe(0);
  });
});

describe('車両の炎上ライフサイクル', () => {
  it.each([
    { hp: 30, smoking: false },
    { hp: 25, smoking: false },
    { hp: 20, smoking: true },
  ])('耐久度 $hp/100 では発煙が $smoking になる', ({ hp, smoking }) => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.maxHp = 100;
    car.hp = hp;

    world.vehiclePhysics.updateVehicle(car, 0.1);

    expect(car.isSmoking).toBe(smoking);
    expect(car.isBurning).toBe(false);
  });

  it('耐久度が残る車に火が付くと毎秒 5 減り、導火線は止めたままにする', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.maxHp = 100;
    car.hp = 50;
    car.onFire = true;
    car.burnGraceTimer = 3;

    world.vehiclePhysics.updateVehicle(car, 0.5);

    expect(car.hp).toBeCloseTo(47.5);
    expect(car.isBurning).toBe(true);
    expect(car.burnGraceTimer).toBe(0);
  });

  it('耐久度 0 で炎上し、導火線の秒数ちょうどで大爆発する', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.hp = 0;

    world.vehiclePhysics.updateVehicle(car, 0.25);
    expect(car.onFire).toBe(true);
    expect(car.isBurning).toBe(true);
    expect(car.burnGraceTimer).toBe(5);

    car.burnGraceTimer = 0.5;
    world.vehiclePhysics.updateVehicle(car, 0.25);
    expect(car.burnGraceTimer).toBe(0.25);
    expect(car.exploded).toBe(false);

    world.vehiclePhysics.updateVehicle(car, 0.25);
    expect(car.exploded).toBe(true);
    expect(world.recentExplosions).toEqual([
      expect.objectContaining({ explosionClass: 'EXPLODE_LARGE', detail: 'vehicle_explosion' }),
    ]);
  });

  it.each(['chainExplosionTimer', 'bombTimer'] as const)('%s が進行中なら炎上の導火線を始めない', (timer) => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.hp = 0;
    car[timer] = 10;

    world.vehiclePhysics.updateVehicle(car, 0.25);

    expect(car.onFire).toBe(true);
    expect(car.burnGraceTimer).toBe(0);
  });
});

describe('車両物理の減衰係数と対象外の車両', () => {
  it.each([
    { category: 'taxi', handbraking: false, kLat: 2.2 * 2.2 },
    { category: 'compact', handbraking: false, kLat: 4.5 },
    {
      category: 'taxi',
      handbraking: true,
      kLat: ((1 - 0.55) * 2.2) / Math.pow(computeVehicleInertia(VEHICLES.taxi), 0.35),
    },
    {
      category: 'sports',
      handbraking: true,
      kLat: ((1 - 0.7) * 2.2) / Math.pow(computeVehicleInertia(VEHICLES.sports), 0.35),
    },
  ] as const)(
    '$category（ハンドブレーキ $handbraking）の横速度は係数 $kLat で減衰する',
    ({ category, handbraking, kLat }) => {
      const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
      const car = world.spawnVehicle(category, 50, 50, 0);
      car.vy = 1;
      car.handbraking = handbraking;

      world.vehiclePhysics.updateVehicle(car, 0.1);

      expect(car.vy).toBeCloseTo(Math.exp(-kLat * 0.1), 9);
    },
  );

  it('ドリフト中でなければ大きな横速度も上限で切り詰めない', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.vy = 20;

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.vy).toBeCloseTo(20 * Math.exp(-(2.2 * 2.2) / 60), 6);
  });

  it('ハンドブレーキ解除直後のドリフトでも 4 m/s 未満ならスキッドしない', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const driver = world.addPlayer('driver', 'Driver', false);
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    driver.vehicleId = car.id;
    car.driverId = driver.id;
    car.vx = 10;
    world.vehiclePhysics.driveVehicle(
      driver,
      car,
      { seq: 1, moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.JUMP_HANDBRAKE },
      0.1,
    );
    car.handbraking = false;
    car.braking = false;
    car.throttleActive = false;
    car.angle = 0;
    car.vx = 3;
    car.vy = 0;

    world.vehiclePhysics.updateVehicle(car, 0.1);

    expect(car.drifting).toBe(true);
    expect(car.skidding).toBe(false);
  });

  it('爆発済みの車は誘爆タイマーが残っていても再爆発しない', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.exploded = true;
    car.chainExplosionTimer = 0.1;

    world.vehiclePhysics.updateVehicle(car, 0.25);

    expect(world.recentExplosions).toHaveLength(0);
    expect(car.chainExplosionTimer).toBeCloseTo(0.1, 9);
  });

  it('爆発済みで耐久度 0 の車は炎上状態にも導火線にも戻らない', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.exploded = true;
    car.hp = 0;

    world.vehiclePhysics.updateVehicle(car, 0.25);

    expect([car.onFire, car.isBurning, car.isSmoking]).toEqual([false, false, false]);
    expect(car.burnGraceTimer).toBe(0);
  });

  it('列車は車両物理で動かさない', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const train = world.spawnVehicle('train', 50, 50, 0);
    train.vx = 10;
    train.hp = 0;

    world.vehiclePhysics.updateVehicle(train, 0.1);

    expect([train.x, train.vx, train.onFire]).toEqual([50, 10, false]);
  });
});

describe('南北方向の坂道追従と飛び出し', () => {
  /**
   * y 座標に応じて地面高さを返す車両を用意する（南向きに走る）
   * @param speed 南向きの速度 [m/s]
   * @param groundAt y 座標から地面高さを返す関数
   * @returns world と車両
   */
  function setupSouth(speed: number, groundAt: (y: number) => number) {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, Math.PI / 2);
    car.z = groundAt(50);
    car.vy = speed;
    vi.spyOn(world, 'getGroundElevationAt').mockImplementation((_x, y) => groundAt(y));
    return { world, car };
  }

  /**
   * y=50 までは緩い上り、その先は頂上をわずかに越えて下がる地形
   * @param y 南北座標 [m]
   * @returns 地面高さ [m]
   */
  function climbCrestSouth(y: number): number {
    return y > 50 ? 3.9 : 4 + (y - 50) * 0.5;
  }

  /**
   * y=50 までは高さ 4m の平地、その先は 45 度で下る地形
   * @param y 南北座標 [m]
   * @returns 地面高さ [m]
   */
  function flatThenDownhillSouth(y: number): number {
    return y > 50 ? 4 - (y - 50) : 4;
  }

  it('南向きに上り坂を高速で越えると勾配に応じた上向き速度が付く', () => {
    const { world, car } = setupSouth(12, climbCrestSouth);

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.y).toBeGreaterThan(50);
    expect(car.vz).toBeCloseTo(car.vy * 0.425);
  });

  it('南向きに平地から急な下りへ高速で進むと空中へ出る', () => {
    const { world, car } = setupSouth(20, flatThenDownhillSouth);

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.z).toBe(4);
  });

  it('ごく低速で動いた分の小さな段差では地面へ吸着しない', () => {
    const { world, car } = setupSouth(0.003, (y) => (y > 50 ? 3.95 : 4));

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.y).toBeGreaterThan(50);
    expect(car.z).toBe(4);
  });
});

describe('車両の向きとサブステップ分割', () => {
  it('斜め向きの車でも車体の横方向の速度だけを強く減衰させる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const angle = Math.PI / 3;
    const car = world.spawnVehicle('taxi', 50, 50, angle);
    car.vx = -Math.sin(angle);
    car.vy = Math.cos(angle);

    world.vehiclePhysics.updateVehicle(car, 0.1);

    const lat = Math.exp(-(2.2 * 2.2) * 0.1);
    expect(car.vx).toBeCloseTo(-Math.sin(angle) * lat, 9);
    expect(car.vy).toBeCloseTo(Math.cos(angle) * lat, 9);
  });

  /**
   * x=50 を越えると指定量だけ低くなる段差を持つ車両を用意する
   * @param speed 東向きの速度 [m/s]
   * @param step 段差の高さ [m]
   * @returns world と車両
   */
  function setupStep(speed: number, step: number) {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);
    car.z = 4;
    car.vx = speed;
    vi.spyOn(world, 'getGroundElevationAt').mockImplementation((x) => (x > 50 ? 4 - step : 4));
    return { world, car };
  }

  it('1 ステップで進む距離に応じた高さまでの段差は下って追従する', () => {
    const { world, car } = setupStep(10, 0.2);

    world.vehiclePhysics.updateVehicle(car, 1 / 60);

    expect(car.z).toBeCloseTo(3.8, 9);
  });

  it('移動距離 0.5m ごとに分割し、分割後の 1 ステップでは越えられない段差では吸着しない', () => {
    const { world, car } = setupStep(10, 1);

    world.vehiclePhysics.updateVehicle(car, 0.1);

    expect(car.x).toBeGreaterThan(50.5);
    expect(car.z).toBe(4);
  });
});

describe('車両の上面と、車体に付いて動く部分', () => {
  it('重なる車両がなければ上面は無し（null）とする', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 50, 50, 0);

    expect(world.vehiclePhysics.getVehicleTopAtPoint(car.x, car.y)).toBeGreaterThan(car.z);
    expect(world.vehiclePhysics.getVehicleTopAtPoint(car.x + 30, car.y)).toBeNull();
  });

  it('戦車の車体が回ると、砲塔も同じ角度だけ回る', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const tank = world.spawnVehicle('tank', 50, 50, 0);
    const before = tank.turretAngle;
    tank.omega = 1;

    world.vehiclePhysics.updateVehicle(tank, 0.1);

    expect(tank.angle).toBeGreaterThan(0.05);
    expect(tank.turretAngle - before).toBeCloseTo(tank.angle, 9);
  });

  it('牽引しているトレーラも、動かした後に建物との衝突を調べる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const tractor = world.spawnVehicle('truck', 50, 50, 0);
    const pose = computeInitialTrailerPose(tractor, 'truck_trailer')!;
    const trailer = world.spawnVehicle('truck_trailer', pose.x, pose.y, pose.angle);
    attachTrailerPair(tractor, trailer);
    const resolve = vi.spyOn(world.vehiclePhysics, 'resolveVehicleBuildingCollisions');

    world.vehiclePhysics.updateVehicle(tractor, 1 / 60);

    expect(resolve).toHaveBeenCalledWith(trailer);
  });
});
