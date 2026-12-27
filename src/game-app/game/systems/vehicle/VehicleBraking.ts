import type { VehicleSpec } from '../../GameTypes';

/**
 * フットブレーキの制動力（減速度）を車種の諸元から求める。
 * 実際の減速と Bot のカーブ前減速の見積もりで同じ値を使うため。
 * @param spec 車両諸元
 * @returns 減速度 [m/s²]
 */
export function footBrakePower(spec: Pick<VehicleSpec, 'accel' | 'brakeFriction'>): number {
  return spec.accel * (0.45 + spec.brakeFriction * 0.25);
}
