/**
 * 車両の扉の配置と、乗り降りに使う扉の選び方（player_controls.md §5.5）
 *
 * 扉の位置は車両ごとに灯火マスク（assets_src/vehicles/<id>/<id>_lights.png）へ塗り、ゲームパラメータの doors に入る。
 */

/** 扉のある側（1 = 右の運転席側、-1 = 左の助手席側） */
export type DoorSide = 1 | -1;

/** 扉 1 枚 */
export interface VehicleDoor {
  side: DoorSide;
  /** ヒンジ（扉の前端）の前後位置（車体の中心から前方が正）[m] */
  hingeX: number;
  /** 扉の長さ [m] */
  length: number;
  /** 下端の高さ（接地面から）[m] */
  bottom: number;
  /** 上端の高さ（接地面から）[m] */
  top: number;
  /** crew = 運転席・助手席などの乗員用、passenger = バスなどの乗客専用 */
  use: 'crew' | 'passenger';
}

/** 扉の配置を持つ車両の寸法 */
export interface VehicleDoorSpec {
  lengthMeters: number;
  widthMeters: number;
  /** 扉（先頭が運転席の扉）。省略時は寸法から決める左右 1 枚ずつ */
  doors?: readonly VehicleDoor[];
}

/** 扉の選び方の条件 */
export interface DoorPreference {
  /** 乗客として乗り降りするか */
  asPassenger: boolean;
  /** 優先する側（省略時は、前に使った扉の側。それも無ければ乗員は右・乗客は左） */
  side?: DoorSide;
  /** 前に使った扉の番号。同じ側ならこの扉を優先する */
  last?: number | null;
}

/** 高さの指定が無い扉の下端と上端 [m] */
export const DEFAULT_DOOR_HEIGHTS = { bottom: 0.25, top: 0.67 };
/** 自動で決める扉の長さの上限（大型車で扉が巨大にならないようにする）[m] */
const MAX_DOOR_LEN = 1.4;
/** 自動で決めるとき、前端から扉のヒンジまでの最大距離（大型車の運転席は前端の近くにある）[m] */
const MAX_HINGE_FROM_FRONT = 1.9;

/**
 * 車両の扉。先頭が運転席の扉になる。
 * @param spec 車両の寸法と扉の配置
 * @returns 扉（配置の指定が無ければ、寸法から決めた左右 1 枚ずつ）
 */
export function resolveVehicleDoors(spec: VehicleDoorSpec): readonly VehicleDoor[] {
  if (spec.doors) return spec.doors;
  const length = Math.min(spec.lengthMeters * 0.28, MAX_DOOR_LEN);
  const hingeX = Math.max(spec.lengthMeters * 0.15, spec.lengthMeters / 2 - MAX_HINGE_FROM_FRONT);
  return [
    { side: 1, hingeX, length, ...DEFAULT_DOOR_HEIGHTS, use: 'crew' },
    { side: -1, hingeX, length, ...DEFAULT_DOOR_HEIGHTS, use: 'crew' },
  ];
}

/**
 * 運転席に出入りできる扉か。左右それぞれで、いちばん前の乗員用の扉（無ければいちばん前の扉）だけが使える。
 * @param doors 扉
 * @param index 調べる扉の番号
 * @returns 使えるなら true
 */
function isDriverUsable(doors: readonly VehicleDoor[], index: number): boolean {
  const door = doors[index];
  const sameSide = doors.filter((d) => d.side === door.side);
  const crew = sameSide.filter((d) => d.use === 'crew');
  const pool = crew.length > 0 ? crew : sameSide;
  return pool.every((d) => d.hingeX <= door.hingeX);
}

/**
 * 乗り降りに使う扉の番号を、使いたい順に並べる。
 * 乗員は前の扉だけを使う。乗客は、乗客専用の扉があればそれだけ、無ければ後ろの扉から使い、運転席の扉は最後にする。
 * @param doors 扉（先頭が運転席の扉）
 * @param want 条件
 * @returns 扉の番号
 */
export function orderVehicleDoors(doors: readonly VehicleDoor[], want: DoorPreference): number[] {
  const last = want.last ?? -1;
  const side = want.side ?? doors[last]?.side ?? (want.asPassenger ? -1 : 1);
  const hasPassengerDoor = doors.some((d) => d.use === 'passenger');
  /**
   * 使える扉か
   * @param i 扉の番号
   * @returns 使えるなら true
   */
  const isUsable = (i: number): boolean => {
    if (!want.asPassenger) return isDriverUsable(doors, i);
    return !hasPassengerDoor || doors[i].use === 'passenger';
  };
  /**
   * 使いたい順の重み（小さいほど先）
   * @param i 扉の番号
   * @returns 重み
   */
  const rank = (i: number): number => (doors[i].side === side ? 0 : 4) + (i === 0 ? 2 : 0) + (i === last ? -3 : 0);
  // 乗客専用の扉は前から、それ以外は後ろから
  const direction = hasPassengerDoor ? -1 : 1;
  return doors
    .map((_, i) => i)
    .filter(isUsable)
    .sort((a, b) => rank(a) - rank(b) || (doors[a].hingeX - doors[b].hingeX) * direction);
}

/**
 * 開いている扉の側。右の扉が 1 枚でも開いていれば右とする。
 * @param doors 扉
 * @param openDoors 開いている扉のビット（0 = 指定なし。運転席の扉とみなす）
 * @returns 側
 */
export function openDoorSide(doors: readonly VehicleDoor[], openDoors: number): DoorSide {
  if (openDoors === 0) return 1;
  return doors.some((d, i) => d.side === 1 && (openDoors & (1 << i)) !== 0) ? 1 : -1;
}
