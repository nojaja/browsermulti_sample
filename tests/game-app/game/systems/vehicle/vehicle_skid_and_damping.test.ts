import { beforeEach, describe, expect, it, vi } from 'vitest';
import { computeVehicleInertia } from '../../../../../src/game-app/game/config/vehicleDrivetrainConfig';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import type { VehicleSpec } from '../../../../../src/game-app/game/GameTypes';
import type { VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

/** テストから直接呼ぶ非公開の処理 */
interface Internals {
  computeTargetSkidIntensity(
    v: VehicleActor,
    spec: VehicleSpec,
    curSpeed: number,
    latVel: number,
    isDrifting: boolean,
    grounded: boolean,
  ): number;
  updateVehicleSkidState(
    v: VehicleActor,
    spec: VehicleSpec,
    vehGroundZ: number,
    curSpeed: number,
    latVel: number,
    isDrifting: boolean,
    dt: number,
  ): void;
  computeLateralDamping(v: VehicleActor, spec: VehicleSpec, isDrifting: boolean): number;
  pairAndExplosionResolver: { resolveVehiclePlayerRamming(v: VehicleActor): void };
}

/** 滑り始めの閾値（値が 0.21 引かれる） */
const SKID_SPEC = { ...VEHICLES.taxi, skidThreshold: 0.5 };

let car: VehicleActor;
let inner: Internals;
let world: ReturnType<typeof createMinimalTestWorld>;

beforeEach(() => {
  world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  car = world.spawnVehicle('taxi', 50, 50, 0);
  inner = world.vehiclePhysics as unknown as Internals;
});

/** スリップ強度の条件 */
interface SkidCase {
  speed: number;
  lat?: number;
  drift?: boolean;
  handbrake?: boolean;
  brake?: boolean;
  grounded?: boolean;
}

/**
 * 条件を車に設定し、目標のスリップ強度を求める。
 * @param c 条件
 * @returns スリップ強度
 */
function skidOf(c: SkidCase): number {
  car.handbraking = c.handbrake ?? false;
  car.braking = c.brake ?? false;
  return inner.computeTargetSkidIntensity(car, SKID_SPEC, c.speed, c.lat ?? 0, c.drift ?? false, c.grounded ?? true);
}

describe('目標のスリップ強度', () => {
  it.each<[string, SkidCase, number]>([
    ['空中', { speed: 10, handbrake: true, grounded: false }, 0],
    ['ほぼ停止', { speed: 0.5, handbrake: true }, 0],
    ['ごく低速は車速に比例して弱める', { speed: 0.6, handbrake: true }, 0.89 * 0.92 * 0.12],
    ['まっすぐ走行', { speed: 20 }, 0],
    ['ハンドブレーキ', { speed: 10, handbrake: true }, 0.89 * 0.92],
    ['ドリフト', { speed: 10, drift: true }, 0.44 * 0.92],
    ['ドリフト中のハンドブレーキは二重に足さない', { speed: 10, drift: true, handbrake: true }, 0.89 * 0.92],
    ['フットブレーキ', { speed: 10, brake: true }, 0.21 * 0.92],
    ['ハンドブレーキとの併用は二重に足さない', { speed: 10, brake: true, handbrake: true }, 0.89 * 0.92],
    ['4 m/s ちょうどのブレーキは滑らない', { speed: 4, brake: true }, 0],
    ['4 m/s を超えたブレーキは滑る', { speed: 4.5, brake: true }, 0.21 * 0.92 * 0.9],
    ['横滑りが 5.5 m/s 以上', { speed: 10, lat: -5.5 }, (0.5775 - 0.21) * 0.92],
    ['横滑りが 5.5 m/s 未満', { speed: 10, lat: 5.4 }, 0],
    ['横滑りしても 6 m/s 以下', { speed: 6, lat: 5.6 }, 0],
    ['横滑りの角度は車速 4 m/s を下限に割る', { speed: 2, lat: 2, handbrake: true }, (0.105 + 0.89) * 0.92 * 0.4],
    ['横滑りの角度は 1.5 で頭打ち', { speed: 4, lat: 40, drift: true }, (0.63 + 0.44) * 0.92 * 0.8],
    ['強度は 1 で頭打ち', { speed: 20, lat: 20, handbrake: true }, 1],
  ])('%s', (_name, c, expected) => {
    expect(skidOf(c)).toBeCloseTo(expected, 9);
  });

  it('閾値に届かない滑りは負にせず 0 にする', () => {
    car.braking = true;
    const spec = { ...SKID_SPEC, skidThreshold: 2 };
    expect(inner.computeTargetSkidIntensity(car, spec, 10, 0, false, true)).toBe(0);
  });
});

describe('スリップ強度の追従', () => {
  /**
   * 現在の強度から 0.1 秒進める。
   * @param current 現在の強度
   * @param handbrake ハンドブレーキ中か
   * @returns 進めた後の強度
   */
  function follow(current: number, handbrake: boolean): number {
    car.handbraking = handbrake;
    car.skidIntensity = current;
    inner.updateVehicleSkidState(car, SKID_SPEC, car.z, 10, 0, false, 0.1);
    return car.skidIntensity;
  }

  it('強まるときは速く、弱まるときはゆっくり目標へ近づく', () => {
    const target = 0.89 * 0.92;
    expect(follow(0.1, true)).toBeCloseTo(target + (0.1 - target) * Math.exp(-1.4), 9);
    expect(follow(1, true)).toBeCloseTo(target + (1 - target) * Math.exp(-0.6), 9);
    expect(follow(0.5, false)).toBeCloseTo(0.5 * Math.exp(-0.6), 9);
  });

  it('滑り終えてごく弱くなったら 0 にし、滑り始めの弱い値は消さない', () => {
    expect(follow(0.0015, false)).toBe(0);
    expect(follow(0.01, false)).toBeGreaterThan(0.001);
    car.skidIntensity = 0;
    car.handbraking = true;
    inner.updateVehicleSkidState(car, SKID_SPEC, car.z, 10, 0, false, 1e-5);
    expect(car.skidIntensity).toBeGreaterThan(0);
    expect(car.skidIntensity).toBeLessThan(0.001);
  });
});

describe('横方向の減衰係数', () => {
  /**
   * 駆動方式だけが違う諸元を作る（重さの補正が 1 にならないよう重くする）。
   * @param isFf 前輪駆動か
   * @returns 諸元
   */
  function specOf(isFf: boolean): VehicleSpec {
    const driveType = isFf ? 'FF' : 'FR';
    return { ...VEHICLES.taxi, driveType, weightKg: 3000, handbrakeSlide: 0.2, rearEndStability: 3 };
  }

  /**
   * 重さによる補正を返す。
   * @param spec 車種の諸元
   * @returns 補正
   */
  function scaleOf(spec: VehicleSpec): number {
    return computeVehicleInertia(spec) ** 0.35;
  }

  it('ドリフト中は、前輪駆動でアクセルを踏んだときだけ立て直しやすい', () => {
    const ff = specOf(true);
    const other = specOf(false);
    car.throttleActive = true;
    const boosted = inner.computeLateralDamping(car, ff, true);
    const rear = inner.computeLateralDamping(car, other, true);
    car.throttleActive = false;
    const normal = inner.computeLateralDamping(car, ff, true);
    expect(normal).toBeCloseTo(Math.max(2, 4.05 / scaleOf(ff)), 9);
    expect(boosted).toBeCloseTo(Math.max(2, 4.5 / scaleOf(ff)), 9);
    expect(boosted).toBeGreaterThan(normal);
    expect(rear).toBeCloseTo(Math.max(2, 4.05 / scaleOf(other)), 9);
  });

  it('5 m/s を超えてブレーキしながら曲がるときだけ、後輪の踏ん張りが弱まる', () => {
    const spec = specOf(true);
    const base = 6.6;
    const loosened = Math.max(2.8, (base * 0.78) / scaleOf(spec));
    expect(loosened).toBeGreaterThan(2.8);
    expect(loosened).not.toBeCloseTo(base, 2);
    const cases: Array<[boolean, number, number, number]> = [
      [true, 0.5, 6, loosened],
      [true, -0.5, 6, loosened],
      [false, 0.5, 6, base],
      [true, 0.1, 6, base],
      [true, 0.15, 6, base],
      [true, 0.5, 5, base],
      [true, 0.5, 4, base],
    ];
    for (const [braking, lean, speed, expected] of cases) {
      Object.assign(car, { braking, leanSteerInput: lean, vx: 0, vy: speed });
      expect(inner.computeLateralDamping(car, spec, false)).toBeCloseTo(expected, 9);
    }
  });
});

describe('牽引中のトレーラー', () => {
  it('自力では動かさず、轢き判定と炎上だけを進める', () => {
    const ram = vi.spyOn(inner.pairAndExplosionResolver, 'resolveVehiclePlayerRamming');
    Object.assign(car, { towingTractorId: 'tractor', vx: 8, vy: 3, onFire: true });
    const hp = car.hp;
    world.vehiclePhysics.updateVehicle(car, 0.1);
    expect(car).toMatchObject({ x: 50, y: 50, vx: 8, vy: 3 });
    expect(ram).toHaveBeenCalledExactlyOnceWith(car);
    expect(car.hp).toBeCloseTo(hp - 0.5, 9);
  });
});

describe('爆発済みの車', () => {
  it('残骸の時間を減らし、警笛・サイレン・煙の表示を止める', () => {
    Object.assign(car, { exploded: true, wreckTimer: 5, honking: true, sirenActive: true, isSmoking: true });
    world.vehiclePhysics.updateVehicle(car, 0.25);
    expect(car).toMatchObject({ wreckTimer: 4.75, honking: false, sirenActive: false, isSmoking: false });
  });
});
