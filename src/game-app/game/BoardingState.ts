import {
  type BoardingKind,
  type BoardingPhase,
  type BoardingPose,
  type DoorLayout,
  type DoorPath,
  DRAG_LAND_RATIO,
  PULL_DRAG_SEC,
} from '../../domain/vfx/vehicleBoardingMotion';
import type { DoorSide } from '../../domain/vfx/vehicleDoors';

/** 乗り降りに使った扉 */
export interface UsedDoor {
  vehicleId: string;
  /** 扉の番号（VehicleSpec.doors の並び） */
  door: number;
}

/** 乗り降りの動作中のアクターが持つ進行状態（player_controls.md §5.5） */
export interface BoardingState {
  kind: BoardingKind;
  vehicleId: string;
  /** 使う扉の番号（VehicleSpec.doors の並び） */
  door: number;
  /** 使う扉の側 */
  side: DoorSide;
  phase: BoardingPhase;
  /** 今の段階の経過時間 [s]（負の間は待つ） */
  time: number;
  /** 動作を始めてから進めた時間 [s]（更新が止まったことの検知に使う） */
  clock: number;
  layout: DoorLayout;
  /** 扉前までの経路（乗るときだけ） */
  path: DoorPath | null;
  /** 始めの向き（車両ローカル） */
  startAngle: number;
  /** 乗客として乗る（運転者を引きずり出さない） */
  asPassenger: boolean;
  /** 運転者を引きずり出すだけで、乗り込まない（警察による引きずり下ろし） */
  pullOnly: boolean;
  /** 乗車できる範囲に入ったことがあるか（範囲の外から歩いてくる乗客は、入るまで取りやめない） */
  enteredRange: boolean;
  /** 乗車できる範囲に入ってから経過した時間 [s] */
  inRangeSec: number;
  /** 動く車に置いていかれて、本来の位置から遅れている距離 [m] */
  lag: number;
  /** 運転者を引きずり出した */
  pulled: boolean;
  /** 扉を閉めずに離れる */
  hurried: boolean;
  /** 扉が開くまで運転席に座ったままの運転者か */
  driving: boolean;
  /** 歩行者 AI の状態によらず、歩行者マネージャーが最後まで進める乗車か */
  autonomous: boolean;
  pose: BoardingPose;
}

/**
 * 乗り降りしている車両か（連結中の荷台も含む）。乗り降りの途中の人は、その車両にはねられない。
 * @param b 乗り降りの進行状態
 * @param v 調べる車両
 * @param v.id 車両 ID
 * @param v.towingTractorId 荷台を牽引しているトラクタの ID
 * @returns 乗り降りしている車両なら true
 */
export function isBoardingVehicle(
  b: BoardingState | null | undefined,
  v: { id: string; towingTractorId: string | null },
): boolean {
  if (!b) return false;
  return b.vehicleId === v.id || b.vehicleId === v.towingTractorId;
}

/**
 * 引きずり出されている途中で、まだ地面に倒れていないか。
 * @param b 乗り降りの進行状態
 * @returns まだ倒れていなければ true
 */
export function isBeingDraggedOut(b: BoardingState | null | undefined): boolean {
  return b?.phase === 'dragged' && b.time < DRAG_LAND_RATIO * PULL_DRAG_SEC;
}
