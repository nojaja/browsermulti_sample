import { describe, expect, it } from 'vitest';
import { computeVehicleInertia } from '../../../../../src/game-app/game/config/vehicleDrivetrainConfig';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import type { PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction, type PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import {
  createDriveFixture,
  type DriveFixtureOptions,
  driveInput,
  makeDrivePlayer,
  makeDriveVehicle,
} from '../../../../helpers/game/vehicleDriveFixture';

const DT = 0.1;
const SEDAN = VEHICLES.taxi;
/** sedan（AT 内燃機関）が 1 速・非シフト中・全開で DT 秒に得る速度 */
const SEDAN_GEAR1_DV = SEDAN.accel * 1.35 * DT;
/** sedan の慣性係数に応じたハンドブレーキ減衰係数 */
const SEDAN_HB_SCALE = 1 / Math.pow(computeVehicleInertia(SEDAN), 0.45);
/** sedan のフットブレーキ減速力 */
const SEDAN_BRAKE = SEDAN.accel * (0.45 + SEDAN.brakeFriction * 0.25);
const DIRECT = InputAction.TOUCH_DIRECT_STEER;

/**
 * 車両を 1 ティック運転する。
 * @param over 車両の上書き
 * @param input 入力
 * @param opts フィクスチャ初期条件
 * @param player プレイヤーの上書き
 * @returns 運転後の車両・プレイヤー・フィクスチャ
 */
function drive(
  over: Partial<VehicleActor>,
  input: PlayerInputState,
  opts: DriveFixtureOptions = {},
  player: Partial<PlayerEntity> = {},
) {
  const f = createDriveFixture(opts);
  const v = makeDriveVehicle(over);
  const p = makeDrivePlayer({ vehicleId: v.id, ...player });
  f.ctrl.driveVehicle(p, v, input, DT);
  return { v, p, ...f };
}

/**
 * ステアリング量から 1 ティックの旋回角を求める（低速はホイールベースと最大舵角 45°、高速は turnRate で決まる）。
 * @param steer 平滑化後ステア
 * @param turnMult 旋回倍率
 * @param speed 加減速後の速さ
 * @param dirSign 進行方向符号
 * @param category 車種
 * @returns 旋回角
 */
function turnOf(
  steer: number,
  turnMult: number,
  speed: number,
  dirSign = 1,
  category: VehicleActor['category'] = 'taxi',
): number {
  const { turnRate, lengthMeters } = VEHICLES[category];
  const wheelbase = lengthMeters * 0.66;
  return steer * turnMult * Math.min(turnRate, speed / wheelbase) * dirSign * DT;
}

/**
 * 車両の速さ（旋回で進行方向が曲がっても変わらない）。
 * @param v 車両
 * @returns 速さ [m/s]
 */
function speedOf(v: VehicleActor): number {
  return Math.hypot(v.vx, v.vy);
}

/**
 * 高さ 1m の平らな接地面。
 * @returns 接地高さ
 */
function groundAtOneMeter(): number {
  return 1;
}

describe('VehicleDriveController.driveVehicle: 操作無効の条件', () => {
  it('カメラパン中はクラクションを止めるだけで運転しない', () => {
    const { v, log } = drive({ honking: true }, driveInput(1, -1, InputAction.CAMERA_PAN | InputAction.SPECIAL));
    expect(v).toMatchObject({ honking: false, vx: 0, angle: 0, throttleActive: false });
    expect(log.groundQueries).toEqual([]);
  });

  it('耐久度 0 の炎上中は操作を受け付けない', () => {
    const { v } = drive(
      { hp: 0, throttleActive: true, braking: true, honking: true },
      driveInput(1, -1, InputAction.SPECIAL),
    );
    expect(v).toMatchObject({ throttleActive: false, braking: false, honking: false, vx: 0, angle: 0 });
  });

  it('接地面から 0.1m を超えて浮いていれば操作を受け付けず、0.1m 以内なら運転できる', () => {
    const ground = { ground: groundAtOneMeter };
    const airborne = drive({ z: 1.2, x: 3, y: 4, throttleActive: true }, driveInput(0, -1), ground);
    expect(airborne.v).toMatchObject({ vx: 0, throttleActive: false, braking: false });
    expect(airborne.log.groundQueries).toEqual([{ x: 3, y: 4, z: 1.2 }]);
    expect(drive({ z: 1.1 }, driveInput(0, -1), ground).v.vx).toBeCloseTo(SEDAN_GEAR1_DV, 10);
    expect(drive({ z: 0.95 }, driveInput(0, -1), ground).v.vx).toBeCloseTo(SEDAN_GEAR1_DV, 10);
  });
});

describe('VehicleDriveController.driveVehicle: ギアと最高速度', () => {
  it.each([
    // taxi（sedan 5速 AT, ratios=[0, 3.4, 2.21, 1.6, 1.22, 0.97], maxSpeed=34）
    [0, 1, 1, 1.35],
    [9, 1, 1, 1.35],
    // 10m/s: 10/34 * 3.4 = 1.0 > 0.91 → 2速へシフトアップ＋AT トルク抜け (0.58)
    [10, 1, 2, 1.35 * 0.58],
    [13, 2, 2, 1.07],
    // 25m/s・3速: 25/34 * 1.6 = 1.176 > 0.91 → 4速へシフトアップ＋AT トルク抜け
    [25, 3, 4, 0.87 * 0.58],
  ] as const)('速度 %d m/s・現在ギア %d では次ギア %d・加速倍率 %d', (speed, startGear, expectedGear, mult) => {
    const { v } = drive({ vx: speed, gear: startGear }, driveInput(0, -1));
    expect(v.gear).toBe(expectedGear);
    expect(v.vx).toBeCloseTo(speed + SEDAN.accel * mult * DT, 10);
    expect(v.vy).toBe(0);
  });

  it('車両の向きへ加速する', () => {
    const { v } = drive({ angle: Math.PI / 2 }, driveInput(0, -1));
    expect(v.vx).toBeCloseTo(0, 10);
    expect(v.vy).toBeCloseTo(SEDAN_GEAR1_DV, 10);
  });

  it.each([
    [{ hp: 100 }, 1.0],
    [{ hp: 60 }, 1.0],
    [{ hp: 40 }, 0.9],
    [{ hp: 15 }, 0.78],
    [{ hp: 50, burnGraceTimer: 1 }, 0.78],
  ])('損傷状態 %o では最高速度が %d 倍に制限される', (over, mult) => {
    const { v } = drive({ vx: 30, vy: 40, gear: 5, ...over }, driveInput());
    const max = SEDAN.maxSpeed * mult;
    expect(v.vx).toBeCloseTo(max * 0.6, 10);
    expect(v.vy).toBeCloseTo(max * 0.8, 10);
    expect(v.gear).toBe(5);
  });
});

describe('VehicleDriveController.driveVehicle: アクセル・ブレーキ', () => {
  it('前進中に後退入力するとフットブレーキで減速する', () => {
    const { v } = drive({ vx: 10 }, driveInput(0, 1));
    expect(v.vx).toBeCloseTo(10 - SEDAN_BRAKE * DT, 10);
    expect(v).toMatchObject({ braking: true, throttleActive: false, handbraking: false });
  });

  it('前進速度 0.5m/s 以下では後退入力が後退加速になる', () => {
    const { v } = drive({ vx: 0.5 }, driveInput(0, 1));
    expect(v.vx).toBeCloseTo(0.5 - SEDAN_GEAR1_DV, 10);
    expect(v.braking).toBe(false);
    expect(drive({}, driveInput(0, 1)).v.vx).toBeCloseTo(-SEDAN_GEAR1_DV, 10);
  });

  it('前向きの車両は前進方向の速度成分でブレーキ判定する', () => {
    const { v } = drive({ angle: Math.PI / 2, vy: 10 }, driveInput(0, 1));
    expect(v.vy).toBeCloseTo(10 - SEDAN_BRAKE * DT, 10);
    expect(v.braking).toBe(true);
  });

  it('入力 0.05 以下は無視し、それを超えると加減速する', () => {
    const idleBrake = drive({ vx: 1 }, driveInput(0, 0.05));
    expect(idleBrake.v).toMatchObject({ vx: 1, braking: false });
    const brake = drive({ vx: 1 }, driveInput(0, 0.06));
    expect(brake.v.vx).toBeCloseTo(1 - 0.06 * SEDAN_BRAKE * DT, 10);
    expect(brake.v.braking).toBe(true);
    const idleGas = drive({}, driveInput(0, -0.05));
    expect(idleGas.v).toMatchObject({ vx: 0, throttleActive: false });
    const gas = drive({}, driveInput(0, -0.06));
    expect(gas.v.vx).toBeCloseTo(0.06 * SEDAN_GEAR1_DV, 10);
    expect(gas.v.throttleActive).toBe(true);
  });

  it('ハンドブレーキはアクセルを無視して速度を減衰させる', () => {
    const { v } = drive({ vx: 6, vy: 8 }, driveInput(0, -1, InputAction.JUMP_HANDBRAKE));
    const decay = 1.1 * SEDAN_HB_SCALE;
    expect(v.vx).toBeCloseTo(6 * (1 - decay * DT), 10);
    expect(v.vy).toBeCloseTo(8 * (1 - decay * DT), 10);
    expect(v).toMatchObject({ handbraking: true, braking: true, throttleActive: true });
    const stopped = createDriveFixture();
    const car = makeDriveVehicle({ vx: 6, vy: 8 });
    stopped.ctrl.driveVehicle(makeDrivePlayer(), car, driveInput(0, 0, InputAction.JUMP_HANDBRAKE), 2);
    expect(car.vx).toBe(0);
    expect(car.vy).toBe(0);
  });
});

describe('VehicleDriveController.driveVehicle: ドリフト', () => {
  /**
   * 運転後のドリフト残時間を返す。
   * @param over 車両の上書き
   * @param input 入力
   * @param prev 運転前のドリフト残時間
   * @returns ドリフト残時間
   */
  function driftAfter(over: Partial<VehicleActor>, input: PlayerInputState, prev = 0): number {
    const f = createDriveFixture();
    if (prev > 0) f.internals.driftTimers.set('car', prev);
    f.ctrl.driveVehicle(makeDrivePlayer(), makeDriveVehicle(over), input, DT);
    return f.ctrl.stepDriftTimer('car', 0);
  }

  it('ブレーキ中に 0.15 を超えて操舵し 5m/s を超えていればドリフトを始める', () => {
    expect(driftAfter({ vx: 10 }, driveInput(1, 1))).toBeCloseTo(0.4, 10);
    expect(driftAfter({ vx: 10 }, driveInput(-1, 1))).toBeCloseTo(0.4, 10);
    expect(driftAfter({ vx: 10 }, driveInput(0.34, 1))).toBeCloseTo(0.4, 10);
    expect(driftAfter({ vx: 10 }, driveInput(0.33, 1))).toBe(0);
    expect(driftAfter({ vx: 5 }, driveInput(1, 0, InputAction.JUMP_HANDBRAKE))).toBe(0);
    expect(driftAfter({ vx: 10 }, driveInput(1, 0))).toBe(0);
  });

  it('FR 車両はアクセル中に横滑りしていれば既存のドリフトを 0.25 秒以上へ延長し、FF 車両は延長しない', () => {
    // ae86 は FR（後輪駆動）
    expect(driftAfter({ category: 'ae86', vx: 6, vy: 3 }, driveInput(0, -1), 0.1)).toBeCloseTo(0.25, 10);
    expect(driftAfter({ category: 'ae86', vx: 6, vy: 3 }, driveInput(0, -1), 0.3)).toBeCloseTo(0.3, 10);
    expect(driftAfter({ category: 'ae86', vx: 6, vy: 3 }, driveInput(0, -1))).toBe(0);
    expect(driftAfter({ category: 'ae86', vx: 6, vy: 2.2 }, driveInput(0, -1), 0.1)).toBeCloseTo(0.1, 10);
    expect(driftAfter({ category: 'ae86', vx: 5, vy: 3 }, driveInput(0, -1), 0.1)).toBeCloseTo(0.1, 10);
    expect(driftAfter({ category: 'ae86', vx: 6, vy: 3 }, driveInput(), 0.1)).toBeCloseTo(0.1, 10);
    // taxi は FF（前輪駆動）のためアクセルによるパワースライド延長を行わない
    expect(driftAfter({ category: 'taxi', vx: 6, vy: 3 }, driveInput(0, -1), 0.1)).toBeCloseTo(0.1, 10);
  });

  it('横滑り速度は車両の向きに垂直な成分で測る', () => {
    const angle = Math.PI / 4;
    expect(driftAfter({ category: 'ae86', angle, vx: 4, vy: 6 }, driveInput(0, -1), 0.1)).toBeCloseTo(0.1, 10);
    expect(driftAfter({ category: 'ae86', angle, vx: -2, vy: 6 }, driveInput(0, -1), 0.1)).toBeCloseTo(0.25, 10);
  });

  it('ハンドブレーキ・ドリフトは減衰が弱く旋回倍率が上がる', () => {
    const { v } = drive({ vx: 10 }, driveInput(1, 0, InputAction.JUMP_HANDBRAKE));
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(10 * (1 - 0.48 * SEDAN_HB_SCALE * DT), 10);
    expect(v.angle).toBeCloseTo(turnOf(0.45, 1.25, 10), 10);
    const sports = drive({ category: 'sports', vx: 10 }, driveInput(1, 0, InputAction.JUMP_HANDBRAKE));
    const sportsHbScale = 1 / Math.pow(computeVehicleInertia(VEHICLES.sports), 0.45);
    const slide = VEHICLES.sports.handbrakeSlide * 0.45;
    expect(sports.v.angle).toBeCloseTo(turnOf(0.45, 1 + slide, 10 * (1 - 0.48 * sportsHbScale * DT), 1, 'sports'), 10);
  });

  it('ドリフト中のフットブレーキは効きが弱まる', () => {
    const { v } = drive({ vx: 10 }, driveInput(1, 1));
    expect(v.vx).toBeCloseTo(10 - SEDAN_BRAKE * 0.45 * DT, 10);
    expect(v.vy).toBe(0);
    expect(v.angle).toBeCloseTo(turnOf(0.45, 1.25, 10), 10);
  });

  it('ドリフトしていないハンドブレーキ旋回は滑り係数に応じて旋回倍率が上がる', () => {
    const { v } = drive({ vx: 4 }, driveInput(1, 0, InputAction.JUMP_HANDBRAKE));
    const speed = 4 * (1 - 1.1 * SEDAN_HB_SCALE * DT);
    expect(v.vx).toBeCloseTo(speed, 10);
    expect(v.angle).toBeCloseTo(turnOf(0.45, 1 + SEDAN.handbrakeSlide * 0.55, speed), 10);
  });
});

describe('VehicleDriveController.driveVehicle: ステアリング', () => {
  it('旋回角は低速では速度に比例し、高速では turnRate で頭打ちになり、後退中は向きが反転する', () => {
    expect(drive({ vx: 12 }, driveInput(1)).v.angle).toBeCloseTo(turnOf(0.45, 1, 12), 10);
    expect(drive({ vx: 3 }, driveInput(1)).v.angle).toBeCloseTo(turnOf(0.45, 1, 3), 10);
    expect(drive({ vx: -3 }, driveInput(1)).v.angle).toBeCloseTo(-turnOf(0.45, 1, 3), 10);
    expect(drive({ vx: -0.5 }, driveInput(1)).v.angle).toBeCloseTo(-turnOf(0.45, 1, 0.5), 10);
    const cruising = drive({ vx: 12 }, driveInput(1)).v;
    expect(Math.hypot(cruising.vx, cruising.vy)).toBeCloseTo(12, 10);
  });

  it('ステアは 0.45 倍から立ち上がり、毎秒 4.5 の速さで目標へ近づく', () => {
    const { internals } = createDriveFixture();
    expect(internals.smoothPlayerSteer('car', 1, DT)).toBeCloseTo(0.45, 10);
    expect(internals.smoothPlayerSteer('car', 1, DT)).toBeCloseTo(0.9, 10);
    expect(internals.smoothPlayerSteer('car', 1, DT)).toBeCloseTo(1, 10);
    expect(internals.smoothPlayerSteer('car', -1, DT)).toBeCloseTo(-0.45, 10);
    expect(internals.smoothPlayerSteer('car', -0.2, DT)).toBeCloseTo(-0.2, 10);
    expect(internals.smoothPlayerSteer('car', -0.9, DT)).toBeCloseTo(-0.65, 10);
  });

  it('0.05 未満の入力で前輪が毎秒 9 の速さで直進へ戻り、次の入力は 0.45 倍から立ち上がる', () => {
    const { internals } = createDriveFixture();
    internals.smoothPlayerSteer('car', 1, DT);
    internals.smoothPlayerSteer('car', 1, DT);
    internals.smoothPlayerSteer('car', 1, DT);
    expect(internals.smoothPlayerSteer('car', 0.04, DT)).toBeCloseTo(0.1, 10);
    expect(internals.smoothPlayerSteer('car', -0.04, DT)).toBe(0);
    internals.smoothPlayerSteer('left', -1, DT);
    expect(internals.smoothPlayerSteer('left', 0, DT / 2)).toBeCloseTo(0, 10);
    expect(internals.smoothPlayerSteer('car', 1, DT)).toBeCloseTo(0.45, 10);
    expect(internals.smoothPlayerSteer('other', 0.05, DT)).toBeCloseTo(0.0225, 10);
  });
});

describe('VehicleDriveController.driveVehicle: タッチ直接操舵', () => {
  it('スティックの倒し量が 0.05 未満なら何もしない', () => {
    const { v } = drive({}, driveInput(0.03, 0.03, DIRECT));
    expect(v).toMatchObject({ vx: 0, vy: 0, angle: 0, throttleActive: false });
    // 走行中でも、触れただけの入力では曲がらない（ちょうど 0.05 からは曲がる）
    expect(drive({ vx: 8 }, driveInput(0, 0.03, DIRECT)).v.angle).toBe(0);
    expect(drive({ vx: 8 }, driveInput(0, 0.05, DIRECT)).v.angle).toBeGreaterThan(0);
  });

  it('ハンドブレーキで滑りながら後退すると、前進時と逆向きに車体が回る', () => {
    const front = drive({ vx: 4 }, driveInput(1, 0, InputAction.JUMP_HANDBRAKE)).v;
    const back = drive({ vx: -4 }, driveInput(1, 0, InputAction.JUMP_HANDBRAKE)).v;
    expect(front.angle).toBeGreaterThan(0.01);
    expect(back.angle).toBeCloseTo(-front.angle, 10);
  });

  it('目標方向との角度差に応じて操舵し、大きく曲がるほどアクセルを緩める', () => {
    const right = drive({}, driveInput(0, 1, DIRECT)).v;
    const gas = Math.cos(Math.PI / 4) * SEDAN_GEAR1_DV;
    expect(speedOf(right)).toBeCloseTo(gas, 10);
    expect(right.angle).toBeCloseTo(turnOf(0.45, 1, gas), 10);
    const left = drive({}, driveInput(0, -1, DIRECT)).v;
    expect(left.angle).toBeCloseTo(-turnOf(0.45, 1, gas), 10);

    const slight = drive({}, driveInput(Math.cos(0.3), Math.sin(0.3), DIRECT)).v;
    const slightGas = Math.cos(0.15) * SEDAN_GEAR1_DV;
    expect(speedOf(slight)).toBeCloseTo(slightGas, 10);
    expect(slight.angle).toBeCloseTo(turnOf(0.45 * (0.3 / (Math.PI / 4)), 1, slightGas), 10);
  });

  it('真後ろを指すとアクセルは 0.55 倍までしか緩めない', () => {
    const { v } = drive({}, driveInput(-1, 0.001, DIRECT));
    expect(speedOf(v)).toBeCloseTo(0.55 * SEDAN_GEAR1_DV, 6);
  });

  it('倒し量は 1 で頭打ちになる', () => {
    const { v } = drive({}, driveInput(1.2, 0, DIRECT));
    expect(v.vx).toBeCloseTo(SEDAN_GEAR1_DV, 10);
  });

  it('後退指定では車両の後方を基準に操舵して後退する', () => {
    const straight = drive({}, driveInput(-1, 0, DIRECT | InputAction.TOUCH_REVERSE)).v;
    expect(straight.vx).toBeCloseTo(-SEDAN_GEAR1_DV, 10);
    expect(straight.angle).toBe(0);
    const turning = drive({}, driveInput(0, 1, DIRECT | InputAction.TOUCH_REVERSE)).v;
    const gas = Math.cos(Math.PI / 4) * SEDAN_GEAR1_DV;
    expect(speedOf(turning)).toBeCloseTo(gas, 10);
    expect(turning.vx).toBeLessThan(0);
    expect(turning.angle).toBeCloseTo(-turnOf(0.45, 1, gas), 10);
  });

  it('後退中（前進速度 -0.5m/s 未満）は操舵の向きを反転する', () => {
    const gas = Math.cos(Math.PI / 4) * SEDAN_GEAR1_DV;
    const back = drive({ vx: -3 }, driveInput(0, 1, DIRECT)).v;
    expect(speedOf(back)).toBeCloseTo(3 - gas, 10);
    expect(back.angle).toBeCloseTo(turnOf(-0.45, 1, 3 - gas, -1), 10);
    const edge = drive({ vx: -0.5 }, driveInput(0, 1, DIRECT)).v;
    expect(edge.angle).toBeCloseTo(turnOf(0.45, 1, gas - 0.5), 10);
  });

  it('放水中の消防車はステアせず倒し量をそのままアクセルにする', () => {
    const { v } = drive({ category: 'firetruck' }, driveInput(0.6, 0.8, DIRECT | InputAction.SPECIAL));
    expect(v.vx).toBeCloseTo(VEHICLES.firetruck.accel * 1.35 * DT, 10);
    expect(v.angle).toBe(0);
    expect(v.turretAngle).toBeCloseTo(0.6 * 2.5 * DT, 10);
  });
});

describe('VehicleDriveController.driveVehicle: 特殊アクション', () => {
  it('放水中の消防車はステアの代わりに砲塔を回す', () => {
    const special = drive({ category: 'firetruck', vx: 12 }, driveInput(1, 0, InputAction.SPECIAL)).v;
    expect(special.angle).toBe(0);
    expect(special.turretAngle).toBeCloseTo(2.5 * DT, 10);
    expect(special.honking).toBe(false);
    const normal = drive({ category: 'firetruck', vx: 12 }, driveInput(1)).v;
    expect(normal.angle).toBeCloseTo(turnOf(0.45, 1, 12, 1, 'firetruck'), 10);
    expect(normal.turretAngle).toBe(0);
  });

  it('一般車の特殊ボタンはクラクションで、ステアも砲塔も変えない', () => {
    const { v, p } = drive({ vx: 12 }, driveInput(1, 0, InputAction.SPECIAL));
    expect(v.honking).toBe(true);
    expect(v.turretAngle).toBe(0);
    expect(v.angle).toBeCloseTo(turnOf(0.45, 1, 12), 10);
    expect(v.sirenActive).toBe(false);
    expect(p.lastSpecialPressed).toBe(true);
    const released = drive({ honking: true }, driveInput(), {}, { lastSpecialPressed: true });
    expect(released.v.honking).toBe(false);
    expect(released.p.lastSpecialPressed).toBe(false);
  });

  it.each(['police', 'ambulance'] as const)('%s の特殊ボタンは押した瞬間だけサイレンを切り替える', (category) => {
    const pressed = drive({ category, honking: true }, driveInput(0, 0, InputAction.SPECIAL));
    expect(pressed.v).toMatchObject({ sirenActive: true, honking: false });
    const off = drive({ category, sirenActive: true }, driveInput(0, 0, InputAction.SPECIAL));
    expect(off.v.sirenActive).toBe(false);
    const held = drive({ category }, driveInput(0, 0, InputAction.SPECIAL), {}, { lastSpecialPressed: true });
    expect(held.v.sirenActive).toBe(false);
  });

  it('消防車の特殊ボタンはサイレンを切り替えない', () => {
    const { v } = drive({ category: 'firetruck' }, driveInput(0, 0, InputAction.SPECIAL));
    expect(v).toMatchObject({ sirenActive: false, honking: false });
  });
});

describe('VehicleDriveController.driveVehicle: 車載武装', () => {
  const FIRE = driveInput(0, 0, InputAction.FIRE);
  const at = { x: 10, y: 20, angle: 0.5, vx: 3, vy: 4 };

  it('クールダウンを経過時間だけ減らし 0 で止める', () => {
    expect(drive({ vehicleFireCooldown: 0.25 }, driveInput()).v.vehicleFireCooldown).toBeCloseTo(0.15, 10);
    expect(drive({ vehicleFireCooldown: 0.05 }, driveInput()).v.vehicleFireCooldown).toBe(0);
    expect(drive({ vehicleFireCooldown: 0 }, driveInput()).v.vehicleFireCooldown).toBe(0);
  });

  it('カーボムは弾数を消費して起爆タイマーを設定し、弾切れで外れる', () => {
    const first = drive({ vehicleWeapon: 'car_bomb', vehicleWeaponAmmo: 2 }, FIRE).v;
    expect(first).toMatchObject({
      vehicleWeapon: 'car_bomb',
      vehicleWeaponAmmo: 1,
      bombTimer: 5,
      vehicleFireCooldown: 1,
    });
    const last = drive({ vehicleWeapon: 'car_bomb', vehicleWeaponAmmo: 1 }, FIRE).v;
    expect(last).toMatchObject({ vehicleWeapon: null, vehicleWeaponAmmo: 0 });
  });

  it('マシンガンは車両前方から車速を乗せた弾を撃つ', () => {
    const { v, world } = drive({ ...at, vehicleWeapon: 'machine_gun', vehicleWeaponAmmo: 5 }, FIRE);
    expect(v.vehicleFireCooldown).toBeCloseTo(0.1, 10);
    expect(v.vehicleWeaponAmmo).toBe(4);
    expect(world.projectiles).toHaveLength(1);
    const shot = world.projectiles[0];
    expect(shot).toMatchObject({
      id: 'prj-1',
      ownerId: 'p1',
      weaponId: 'smg',
      ttl: 0.6,
      damage: 18,
      explosionRadius: 0,
    });
    expect(shot.x).toBeCloseTo(10 + Math.cos(0.5) * 2.4, 10);
    expect(shot.y).toBeCloseTo(20 + Math.sin(0.5) * 2.4, 10);
    expect(shot.vx).toBeCloseTo(Math.cos(0.5) * 48 + 3, 10);
    expect(shot.vy).toBeCloseTo(Math.sin(0.5) * 48 + 4, 10);
  });

  it.each([
    ['oil_slick', 'oil', 0.5, 0.3, 20],
    ['mine', 'mine', 0.6, 1.0, 40],
  ] as const)('%s は車両後方に %s を設置する', (weapon, kind, cooldown, armTimer, ttl) => {
    const { v, world } = drive({ ...at, vehicleWeapon: weapon, vehicleWeaponAmmo: 3 }, FIRE);
    expect(v.vehicleFireCooldown).toBe(cooldown);
    expect(world.hazards).toHaveLength(1);
    const hazard = world.hazards[0];
    expect(hazard).toMatchObject({ id: 'haz-1', kind, ownerId: 'p1', armTimer, ttl });
    expect(hazard.x).toBeCloseTo(10 - Math.cos(0.5) * 2.6, 10);
    expect(hazard.y).toBeCloseTo(20 - Math.sin(0.5) * 2.6, 10);
  });

  it('クールダウン中・弾切れ・未装備・未入力では撃たない', () => {
    const cooling = drive({ vehicleWeapon: 'car_bomb', vehicleWeaponAmmo: 2, vehicleFireCooldown: 0.2 }, FIRE).v;
    expect(cooling).toMatchObject({ vehicleWeaponAmmo: 2, bombTimer: 0 });
    expect(cooling.vehicleFireCooldown).toBeCloseTo(0.1, 10);
    expect(drive({ vehicleWeapon: 'car_bomb', vehicleWeaponAmmo: 0 }, FIRE).v.bombTimer).toBe(0);
    expect(drive({ vehicleWeapon: null, vehicleWeaponAmmo: 3 }, FIRE).v.vehicleWeaponAmmo).toBe(3);
    expect(drive({ vehicleWeapon: 'car_bomb', vehicleWeaponAmmo: 2 }, driveInput()).v.bombTimer).toBe(0);
  });

  it('このティックでクールダウンが明ければ撃てる', () => {
    const { v } = drive({ vehicleWeapon: 'car_bomb', vehicleWeaponAmmo: 2, vehicleFireCooldown: 0.05 }, FIRE);
    expect(v).toMatchObject({ vehicleWeaponAmmo: 1, bombTimer: 5 });
  });
});

describe('VehicleDriveController.driveVehicle: 放水', () => {
  /**
   * 放水車の周囲に徒歩プレイヤーを並べて 1 ティック放水する。
   * @param category 車両種別
   * @returns 各プレイヤーと呼び出し記録
   */
  function spray(category: VehicleActor['category'] = 'firetruck') {
    const f = createDriveFixture();
    const v = makeDriveVehicle({ category, x: 50, y: 60 });
    const p = makeDrivePlayer({ x: 51, y: 60 });
    const others = {
      near: makeDrivePlayer({ id: 'near', x: 53, y: 64 }),
      back: makeDrivePlayer({ id: 'back', x: 47, y: 56 }),
      edge: makeDrivePlayer({ id: 'edge', x: 59.9, y: 60 }),
      far: makeDrivePlayer({ id: 'far', x: 56, y: 68 }),
      center: makeDrivePlayer({ id: 'center', x: 50.05, y: 60 }),
      riding: makeDrivePlayer({ id: 'riding', x: 53, y: 64, vehicleId: 'x' }),
      dead: makeDrivePlayer({ id: 'dead', x: 53, y: 64, alive: false }),
    };
    f.world.players.set(p.id, p);
    for (const o of Object.values(others)) f.world.players.set(o.id, o);
    f.ctrl.driveVehicle(p, v, driveInput(0, 0, InputAction.FIRE), DT);
    return { p, others, log: f.log };
  }

  it('放水しつつ 10m 以内の徒歩プレイヤーを放射方向へ押し出す', () => {
    const { p, others, log } = spray();
    expect(log.waterCannons).toEqual([{ vehicleId: 'car', dt: DT }]);
    expect(others.near.x).toBeCloseTo(53 + 0.6 * 12 * DT, 10);
    expect(others.near.y).toBeCloseTo(64 + 0.8 * 12 * DT, 10);
    expect(others.back.x).toBeCloseTo(47 - 0.6 * 12 * DT, 10);
    expect(others.back.y).toBeCloseTo(56 - 0.8 * 12 * DT, 10);
    expect(others.edge.x).toBeCloseTo(59.9 + 12 * DT, 10);
    expect(p).toMatchObject({ x: 51, y: 60 });
    expect(others.far).toMatchObject({ x: 56, y: 68 });
    expect(others.center).toMatchObject({ x: 50.05, y: 60 });
    expect(others.riding).toMatchObject({ x: 53, y: 64 });
    expect(others.dead).toMatchObject({ x: 53, y: 64 });
  });

  it('放水装備のない車両は放水しない', () => {
    const { others, log } = spray('taxi');
    expect(log.waterCannons).toEqual([]);
    expect(others.near).toMatchObject({ x: 53, y: 64 });
  });
});
