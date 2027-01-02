import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeVehicleInertia } from '../../../../../src/game-app/game/config/vehicleDrivetrainConfig';
import { VEHICLES, WEAPONS } from '../../../../../src/game-app/game/constants';
import { followHullWithTurret } from '../../../../../src/game-app/game/systems/vehicle/TankTurret';
import type { VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { createDriveFixture, driveInput, makeDrivePlayer, makeDriveVehicle } from '../../../../helpers/game/vehicleDriveFixture';

const DT = 0.1;

/**
 * 発射記録つきの偽ワールドで車両を 1 ティック運転する
 * @param over 車両の上書き
 * @param actions 入力ビット
 * @param aimAngle 照準角
 * @param ground 標高
 * @returns 車両・弾・発射記録
 */
function driveArmed(over: Partial<VehicleActor>, actions: number, aimAngle = 0, ground = () => 0) {
  const f = createDriveFixture({ ground });
  const shots: Array<Record<string, unknown>> = [];
  Object.assign(f.world, { recentShots: shots });
  const v = makeDriveVehicle({ category: 'tank', ...over });
  f.world.vehicles.set(v.id, v);
  const p = makeDrivePlayer({ vehicleId: v.id });
  f.ctrl.driveVehicle(p, v, { ...driveInput(0, 0, actions), aimAngle }, DT);
  return { v, shots, projectiles: f.world.projectiles };
}

describe('戦車の主砲: 砲口の位置と弾', () => {
  const original = VEHICLES.tank.turret;

  beforeEach(() => {
    // 実データは左右のずれが 0 なので、向きの計算を確かめるためにずれを持たせる
    VEHICLES.tank.turret = {
      ...original!,
      pivotFromHullCenter: { forward: -0.5, right: 0.3 },
      muzzleFromPivot: { forward: 6, right: 0.2, up: 1.75 },
    };
  });

  afterEach(() => {
    VEHICLES.tank.turret = original;
  });

  it('車体の向きで砲塔の軸を、砲塔の向きで砲口を求めて弾を出す', () => {
    const hull = 0.6;
    const turret = 2.1;
    const { v, shots, projectiles } = driveArmed(
      { x: 30, y: 40, z: 0.05, angle: hull, turretAngle: turret },
      InputAction.FIRE,
    );
    const x = 30 - 0.5 * Math.cos(hull) - 0.3 * Math.sin(hull) + 6 * Math.cos(turret) - 0.2 * Math.sin(turret);
    const y = 40 - 0.5 * Math.sin(hull) + 0.3 * Math.cos(hull) + 6 * Math.sin(turret) + 0.2 * Math.cos(turret);
    expect(projectiles).toHaveLength(1);
    const shell = projectiles[0] as Record<string, number>;
    expect(shell.x).toBeCloseTo(x, 8);
    expect(shell.y).toBeCloseTo(y, 8);
    expect(shell.z).toBeCloseTo(1.8, 8);
    expect(shell.vx).toBeCloseTo(38 * Math.cos(turret), 8);
    expect(shell.vy).toBeCloseTo(38 * Math.sin(turret), 8);
    expect(shell.ttl).toBeCloseTo(WEAPONS.rocket.rangeMeters / 38, 8);
    expect(projectiles[0]).toMatchObject({
      id: 'prj-1',
      ownerId: 'p1',
      weaponId: 'rocket',
      vz: 0,
      damage: WEAPONS.rocket.damage,
      explosionRadius: WEAPONS.rocket.explosionRadius,
    });
    expect(shots).toEqual([
      {
        playerId: 'p1',
        weaponId: 'rocket',
        x: shell.x,
        y: shell.y,
        angle: turret,
        isSilenced: false,
        muzzleHeight: shell.z,
      },
    ]);
    expect(v.vehicleFireCooldown).toBe(1);
  });

  it('標高のある場所でも、弾の高さは地面から測った砲口の高さになる', () => {
    const { projectiles } = driveArmed({ z: 12 }, InputAction.FIRE, 0, () => 12);
    expect((projectiles[0] as { z: number }).z).toBeCloseTo(1.75, 8);
  });

  it.each([
    ['特殊キー', { vehicleFireCooldown: 0 }, InputAction.SPECIAL, 1],
    ['このティックで冷却が明けた', { vehicleFireCooldown: DT }, InputAction.FIRE, 1],
    ['冷却中', { vehicleFireCooldown: DT + 0.01 }, InputAction.FIRE, 0],
    ['入力なし', { vehicleFireCooldown: 0 }, 0, 0],
    ['主砲のない車両', { category: 'taxi' as const }, InputAction.FIRE, 0],
  ])('%sの発射数を決める', (_label, vehicle, actions, count) => {
    expect(driveArmed(vehicle, actions).projectiles).toHaveLength(count);
  });
});

describe('戦車の砲塔: 旋回入力', () => {
  const { TURRET_LEFT, TURRET_RIGHT, MOUSE_AIM } = InputAction;

  it.each([
    ['左キー', TURRET_LEFT, 0, 0.8],
    ['右キー', TURRET_RIGHT, 0, 1.2],
    ['左右同時', TURRET_LEFT | TURRET_RIGHT, 0, 1],
    ['照準は旋回の速さで近づく', MOUSE_AIM, 2.5, 1.2],
    ['照準まで 1 ティックで届くなら行き過ぎない', MOUSE_AIM, 1.05, 1.05],
    ['照準は近い回り方（±π をまたぐ向き）で旋回する', MOUSE_AIM, -3, 1.2],
    ['照準角が不正', MOUSE_AIM, Number.NaN, 1],
    ['旋回キーと照準の同時は旋回キー優先', TURRET_LEFT | MOUSE_AIM, 2.5, 0.8],
  ])('%s', (_label, actions, aimAngle, expected) => {
    expect(driveArmed({ turretAngle: 1 }, actions, aimAngle).v.turretAngle).toBeCloseTo(expected, 10);
  });

  it('戦車以外は旋回キーで砲塔が動かない', () => {
    expect(driveArmed({ category: 'taxi', turretAngle: 1 }, TURRET_LEFT).v.turretAngle).toBe(1);
  });

  it('車体が旋回した分だけ砲塔も回る', () => {
    const f = createDriveFixture();
    const v = makeDriveVehicle({ category: 'tank', angle: 0.4, turretAngle: 1, vx: 3 });
    f.ctrl.driveVehicle(makeDrivePlayer(), v, driveInput(1, 0), DT);
    const yaw = v.angle - 0.4;
    expect(yaw).toBeCloseTo(0.45 * VEHICLES.tank.turnRate * 0.5 * DT, 10);
    expect(v.turretAngle - 1).toBeCloseTo(yaw, 10);
  });

  it('曲がろうとした車体が障害物に押し戻されたら、砲塔だけが残らず一緒に戻る', () => {
    const v = makeDriveVehicle({ category: 'tank', angle: 0.4, turretAngle: 1, vx: 3 });
    const { ctrl } = createDriveFixture();
    for (let i = 0; i < 20; i++) {
      ctrl.driveVehicle(makeDrivePlayer(), v, driveInput(1, 0), DT);
      v.angle = 0.4;
      followHullWithTurret(v);
    }
    expect(v.turretAngle).toBeCloseTo(1, 9);
  });

  it('戦車以外の砲塔は車体の向きに追従させない', () => {
    const v = makeDriveVehicle({ category: 'firetruck', turretAngle: 1 });
    v.angle = 0.5;
    followHullWithTurret(v);
    expect(v.turretAngle).toBe(1);
  });

  it('ハンドブレーキ中は旋回倍率を掛けて回る', () => {
    const f = createDriveFixture();
    const v = makeDriveVehicle({ category: 'tank', vx: 3 });
    f.ctrl.driveVehicle(makeDrivePlayer(), v, driveInput(1, 0, InputAction.JUMP_HANDBRAKE), DT);
    const mult = 1 + VEHICLES.tank.handbrakeSlide * 0.55;
    const hbDecay = 1.1 / Math.pow(computeVehicleInertia(VEHICLES.tank), 0.45);
    const speedFactor = (3 * (1 - hbDecay * DT)) / 6;
    expect(v.angle).toBeCloseTo(0.45 * mult * VEHICLES.tank.turnRate * speedFactor * DT, 10);
  });

  it('後退中は旋回の向きが逆になる', () => {
    const f = createDriveFixture();
    const v = makeDriveVehicle({ category: 'tank', vx: -3 });
    f.ctrl.driveVehicle(makeDrivePlayer(), v, driveInput(1, 0), DT);
    expect(v.angle).toBeCloseTo(-0.45 * VEHICLES.tank.turnRate * 0.5 * DT, 10);
  });
});

describe('運転の入力と乗降の細部', () => {
  it('トラクタの特殊キーは切り離し専用で、クラクションを鳴らさない', () => {
    expect(driveArmed({ category: 'truck' }, InputAction.SPECIAL).v.honking).toBe(false);
  });

  it('トラクタ以外の特殊キーは切り離し入力を記録しない', () => {
    expect(driveArmed({ category: 'taxi' }, InputAction.SPECIAL).v.detachTrailerHeld).toBeFalsy();
  });

  it('斜め向きの車両に半分だけ倒したスティックは倒し量に比例して加速する', () => {
    const f = createDriveFixture();
    const angle = 0.7;
    const v = makeDriveVehicle({ angle });
    const input = driveInput(0.5 * Math.cos(angle), 0.5 * Math.sin(angle), InputAction.TOUCH_DIRECT_STEER);
    f.ctrl.driveVehicle(makeDrivePlayer(), v, input, DT);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(0.5 * VEHICLES[v.category].accel * 1.35 * DT, 8);
    expect(Math.atan2(v.vy, v.vx)).toBeCloseTo(angle, 8);
  });

  it('消防車も放水していなければスティックの向きへ操舵する', () => {
    const f = createDriveFixture();
    const v = makeDriveVehicle({ category: 'firetruck', vx: 5 });
    f.ctrl.driveVehicle(makeDrivePlayer(), v, driveInput(0, 1, InputAction.TOUCH_DIRECT_STEER), DT);
    expect(v.angle).toBeGreaterThan(0);
  });

  it('乗り降りを車両ミッションへ通知し、降りると操舵の平滑化を捨てる', () => {
    const f = createDriveFixture();
    const missions = { onPlayerEnterVehicle: vi.fn(), onPlayerExitVehicle: vi.fn() };
    Object.assign(f.world, { vehicleMissions: missions });
    const v = makeDriveVehicle();
    f.world.vehicles.set(v.id, v);
    const p = makeDrivePlayer();
    f.ctrl.tryEnterNearestVehicle(p);
    expect(missions.onPlayerEnterVehicle).toHaveBeenCalledWith(p, v);
    f.internals.smoothPlayerSteer(v.id, 1, DT);
    f.ctrl.exitVehicle(p);
    expect(missions.onPlayerExitVehicle).toHaveBeenCalledWith(p, v);
    expect(f.internals.smoothPlayerSteer(v.id, 1, DT)).toBeCloseTo(0.45, 10);
  });

  it('乗っていた車両が消えていれば降車を通知しない', () => {
    const f = createDriveFixture();
    const missions = { onPlayerExitVehicle: vi.fn() };
    Object.assign(f.world, { vehicleMissions: missions });
    f.ctrl.exitVehicle(makeDrivePlayer({ vehicleId: 'gone' }));
    expect(missions.onPlayerExitVehicle).not.toHaveBeenCalled();
  });
});
