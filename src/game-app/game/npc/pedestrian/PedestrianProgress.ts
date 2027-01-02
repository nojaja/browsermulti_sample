import { vectorLength } from '../../../../domain/math/scalar';
import type { NpcPedestrian } from '../../WorldTypes';
/** 平常歩行の停滞判定距離 [m] */
const PED_STUCK_RADIUS_METERS = 0.5;

/** 平常歩行の停滞判定時間 [s] */
const PED_STUCK_INTERVAL_SEC = 1.5;

/** 往復したままの停滞を調べる間隔 [s] */
const PED_NO_PROGRESS_INTERVAL_SEC = 6;

/** 上の間隔で、進んでいるとみなす正味の移動距離 [m] */
const PED_NO_PROGRESS_METERS = 1.5;

/** 停滞の見張り（基準点からの移動距離と、続けて停滞とみなした回数） */
interface StuckWatch {
  x: number;
  y: number;
  timer: number;
  retries: number;
}

/** 歩行者の停滞の状態 */
export interface PedStuckState {
  /** ほとんど動けない停滞 */
  still: StuckWatch;
  /** 小刻みに動くが、往復して正味では進まない停滞 */
  progress: StuckWatch;
}

/**
 * 今の位置を基準に、停滞の見張りを始める
 * @param ped - 歩行NPC
 * @returns 停滞の見張り
 */
export function startStuckWatch(ped: Pick<NpcPedestrian, 'x' | 'y'>): StuckWatch {
  return { x: ped.x, y: ped.y, timer: 0, retries: 0 };
}

/**
 * ほとんど動けない停滞を見張る（0.5m 動けばその場で数え直す）
 * @param watch - 停滞の見張り
 * @param ped - 歩行NPC
 * @param dt - 経過時間（秒）
 * @returns 停滞とみなしたら true
 */
export function watchStandstill(watch: StuckWatch, ped: Pick<NpcPedestrian, 'x' | 'y'>, dt: number): boolean {
  if (vectorLength(ped.x - watch.x, ped.y - watch.y) >= PED_STUCK_RADIUS_METERS) {
    Object.assign(watch, startStuckWatch(ped));
    return false;
  }
  watch.timer += dt;
  if (watch.timer < PED_STUCK_INTERVAL_SEC) return false;
  watch.timer = 0;
  watch.retries += 1;
  return true;
}

/**
 * 往復したまま進まない停滞を見張る（決まった間隔ごとに、正味の移動距離で調べる）
 * @param watch - 停滞の見張り
 * @param ped - 歩行NPC
 * @param dt - 経過時間（秒）
 * @returns 停滞とみなしたら true
 */
export function watchNoProgress(watch: StuckWatch, ped: Pick<NpcPedestrian, 'x' | 'y'>, dt: number): boolean {
  watch.timer += dt;
  if (watch.timer < PED_NO_PROGRESS_INTERVAL_SEC) return false;
  const stuck = vectorLength(ped.x - watch.x, ped.y - watch.y) < PED_NO_PROGRESS_METERS;
  const retries = stuck ? watch.retries + 1 : 0;
  Object.assign(watch, startStuckWatch(ped), { retries });
  return stuck;
}
