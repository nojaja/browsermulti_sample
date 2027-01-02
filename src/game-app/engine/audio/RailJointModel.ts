import { TRAIN_CONSIST, TRAIN_CAR_SPACING } from '../../../domain/rail/trainTracks';
import { VEHICLES } from '../../game/constants';
import type { VehicleCategory } from '../../game/GameTypes';
import { wheelbaseOf } from '../../game/systems/vehicle/FrontWheelSteering';

/** レールの継ぎ目の間隔 [m] */
export const RAIL_JOINT_SPACING = 25;
/** 継ぎ目の音を鳴らす速度の下限 [km/h] */
const JOINT_MIN_KMH = 3;
/** 先頭の車輪から後ろへの距離 [m]。台車間 13.8m、台車内 2.1m。 */
const RAIL_WHEELS = [0, 2.1, 13.8, 15.9] as const;
export const FRONT_WHEEL_FROM_CENTER = RAIL_WHEELS[3] / 2;
const CONSIST_WHEELS = TRAIN_CONSIST.flatMap((_, i) => RAIL_WHEELS.map((at) => i * TRAIN_CAR_SPACING + at));
const LEVELS = [1, 0.95, 0.9, 0.84];
const PITCHES = [1.03, 0.95, 0.99, 0.91];

/**
 * 右側の車輪を前から順に並べる。多軸車は側面図の車輪中心の間隔を全長から換算する。
 * @param category 車種
 * @returns 最前輪からの距離 [m]
 */
export function rightWheelOffsets(category: VehicleCategory): readonly number[] {
  const spec = VEHICLES[category];
  if (spec.classKey === 'rail') return RAIL_WHEELS;
  const length = spec.lengthMeters;
  if (category === 'apc') return [0, 14, 28, 42].map((x) => (x * length) / 68);
  if (category === 'tank') return [0, 11, 22, 33, 44].map((x) => (x * length) / 72);
  if (category === 'truck_trailer') return [0, 13, 26].map((x) => (x * length) / 125);
  return [0, wheelbaseOf(length)];
}

/** 車軸 1 本が継ぎ目を通る音 */
export interface AxleClack {
  /** 今フレームの開始から通過するまでの時間 [s] */
  delaySec: number;
  /** 最前輪からの距離と、通過した継ぎ目の位置 [m] */
  offset: number;
  jointMeters: number;
  intensity: number;
  pitch: number;
  /** 台車の先頭の車輪か */
  bogieStart: boolean;
}

/** 車輪ごとに通過した継ぎ目を調べる。先の車輪の速度から後輪の時刻を予測しない。 */
export class RailJointCounter {
  private last: number | null = null;

  /** @param wheels 右側の各車輪の位置。省略時は線路上の編成全体 */
  constructor(private readonly wheels?: readonly number[]) {}

  /** 車両変更や線路からの離脱で距離を初期化する。 */
  reset(): void {
    this.last = null;
  }

  /**
   * @param kmh 現在の速度 [km/h]
   * @param dtSec 経過時間 [s]
   * @param frontMeters 線路の起点から進行方向に測った最前輪の位置。一般車は線路に乗ってからの距離を積算する。
   * @returns 前回から今回までに継ぎ目を通った車輪の打音
   */
  advance(kmh: number, dtSec: number, frontMeters?: number): AxleClack[] {
    const step = (kmh / 3.6) * dtSec;
    const end = frontMeters ?? (this.last ?? 0) + step;
    let start = this.last ?? end - step;
    this.last = end;
    if (kmh <= JOINT_MIN_KMH || dtSec <= 0) return [];
    // 折り返し・環状線の境界・再配置で飛んだ距離を音にしない。
    if (end < start || end - start > step * 2 + 1) start = end - step;
    if (end <= start) return [];
    const speed = (end - start) / dtSec;
    const hits: AxleClack[] = [];
    const strength = Math.min(1.15, 0.48 + (kmh / 80) * 0.67);
    const wheels = this.wheels ?? CONSIST_WHEELS;
    for (const [i, offset] of wheels.entries()) {
      const j = i % RAIL_WHEELS.length;
      const next = Math.floor((start - offset + 1e-8) / RAIL_JOINT_SPACING) + 1;
      // 一般車は線路に乗ってから最初の 25m で前輪が継ぎ目を踏む。
      const first = this.wheels ? Math.max(1, next) : next;
      for (
        let jointMeters = first * RAIL_JOINT_SPACING;
        jointMeters <= end - offset + 1e-8;
        jointMeters += RAIL_JOINT_SPACING
      ) {
        const distance = jointMeters + offset - start;
        hits.push({
          offset,
          jointMeters,
          delaySec: distance / speed,
          intensity: strength * LEVELS[j],
          pitch: PITCHES[j],
          bogieStart: j % 2 === 0,
        });
      }
    }
    return hits.sort((a, b) => a.delaySec - b.delaySec);
  }
}
