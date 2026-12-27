import { NpcPedestrianActor } from './CharacterActor';
import type { NpcDriverRole, NpcPedRole } from './npc/NpcTypes';
import type { VehicleActor } from './VehicleActor';

/** 車両の運転者の役割に対応する、車外での役割 */
const DRIVER_TO_PED_ROLE: Partial<Record<NpcDriverRole, NpcPedRole>> = {
  hansya: 'hansya_member',
  police: 'cop',
  swat: 'swat_trooper',
  agent: 'agent',
  military: 'soldier',
  paramedic: 'paramedic',
  firefighter: 'firefighter',
  civilian: 'civilian',
  car_thief: 'car_thief',
};

/** 車外に出たときの位置と向き */
export interface OutsidePlacement {
  x: number;
  y: number;
  z: number;
  angle: number;
}

/**
 * 運転者の役割に対応する、車外での役割を返す。
 * @param role 運転者の役割（省略時は一般市民）
 * @returns 車外での役割
 */
export function pedRoleOfDriver(role: NpcDriverRole | undefined): NpcPedRole {
  return DRIVER_TO_PED_ROLE[role ?? 'civilian'] ?? 'civilian';
}

/**
 * 運転者を除いて、車両に乗れる人数（乗客の定員）を返す。
 * @param v 車両
 * @returns 乗客の定員
 */
export function passengerCapacityOf(v: VehicleActor): number {
  return Math.max(0, v.spec.seats - 1);
}

/**
 * あと何人の乗客が乗れるかを返す。乗り込んでいる途中の人も、席を取っているものとして数える。
 * @param v 車両
 * @param pedestrians 車外の歩行者（乗り込んでいる途中の人を含む）
 * @param limit 定員より少なく抑えるときの上限
 * @returns 空いている席の数
 */
export function passengerRoomOf(
  v: VehicleActor,
  pedestrians: readonly NpcPedestrianActor[],
  limit = Number.POSITIVE_INFINITY,
): number {
  let taken = v.passengers.length;
  for (const { boarding } of pedestrians) {
    if (boarding?.kind === 'enter' && boarding.asPassenger && boarding.vehicleId === v.id) taken += 1;
  }
  return Math.max(0, Math.min(limit, passengerCapacityOf(v)) - taken);
}

/**
 * 人を歩行者の一覧から外す（別人にすり替えず、同じ人のまま車両へ移すために使う）。
 * @param pedestrians 歩行者の一覧
 * @param ped 外す人
 */
export function removePedestrian(pedestrians: NpcPedestrianActor[], ped: NpcPedestrianActor): void {
  const index = pedestrians.indexOf(ped);
  if (index >= 0) pedestrians.splice(index, 1);
}

/**
 * 席に着いた人の、車外での行動の状態を片付ける。体力・武器・役割・色違いを決める ID は変えない。
 * @param v 車両
 * @param ped 席に着いた人
 */
function settleIntoSeat(v: VehicleActor, ped: NpcPedestrianActor): void {
  ped.vehicleId = v.id;
  ped.boarding = null;
  ped.state = 'walk';
  ped.downed = false;
  ped.timer = 0;
  ped.vx = 0;
  ped.vy = 0;
  ped.vz = 0;
  ped.targetId = null;
  ped.sourceVehicleId = null;
  ped.missionOwnerId = null;
  ped.crossingAngle = null;
  ped.crowdSignalId = null;
  ped.crowdCrossing = null;
  ped.crowdRetired = undefined;
}

/**
 * NPC を運転席に座らせる（車両の運転者 ID と AI は呼び出し側で設定する）。
 * @param v 車両
 * @param ped 運転する NPC
 */
export function seatNpcDriver(v: VehicleActor, ped: NpcPedestrianActor): void {
  settleIntoSeat(v, ped);
  v.npcDriver = ped;
}

/**
 * NPC を乗客の席に座らせる。定員に達していれば乗せない。
 * @param v 車両
 * @param ped 乗る NPC
 * @returns 乗せたら true
 */
export function seatPassenger(v: VehicleActor, ped: NpcPedestrianActor): boolean {
  if (v.passengers.length >= passengerCapacityOf(v)) return false;
  settleIntoSeat(v, ped);
  v.passengers.push(ped);
  return true;
}

/**
 * 条件に合う乗客を、先に乗った人から順に席から外す。
 * @param v 車両
 * @param count 外す最大の人数
 * @param isTarget 対象にする乗客の条件
 * @returns 外した乗客
 */
export function takePassengers(
  v: VehicleActor,
  count = Number.POSITIVE_INFINITY,
  isTarget: (ped: NpcPedestrianActor) => boolean = () => true,
): NpcPedestrianActor[] {
  const taken: NpcPedestrianActor[] = [];
  v.passengers = v.passengers.filter((ped) => {
    if (taken.length >= count || !isTarget(ped)) return true;
    taken.push(ped);
    return false;
  });
  return taken;
}

/**
 * 車両に乗っていた人を車外に立たせる（歩行者の一覧へは呼び出し側で戻す）。
 * @param ped 降りる人
 * @param at 車外の位置と向き
 */
export function placeOutside(ped: NpcPedestrianActor, at: OutsidePlacement): void {
  ped.vehicleId = null;
  ped.x = at.x;
  ped.y = at.y;
  ped.z = at.z;
  ped.angle = at.angle;
}

/**
 * 歩行者 NPC の同期用の番号を連番から作る（通りの歩行者・乗員・ミッションの NPC で共通）。
 * @param seq NpcVehicleManager.allocateSeq() の連番
 * @returns 30000 番台からの番号
 */
export function pedNumericIdOf(seq: number): number {
  return 30000 + (seq % 29000);
}

/**
 * 初めから車両に乗っている NPC を作る（車外に出るまで歩行者の一覧には載せない）。
 * @param v 乗っている車両
 * @param seq 連番
 * @param kind 運転者か乗客か
 * @param role 車外での役割
 * @returns 作った NPC
 */
export function createOccupant(
  v: VehicleActor,
  seq: number,
  kind: 'driver' | 'passenger',
  role: NpcPedRole = 'civilian',
): NpcPedestrianActor {
  return new NpcPedestrianActor({
    id: `${kind}_${v.id}_${seq}`,
    numericId: pedNumericIdOf(seq),
    role,
    x: v.x,
    y: v.y,
    z: v.z,
    angle: v.angle,
    weaponId: role === 'hansya_member' ? 'pistol' : 'fist',
    hansyaId: v.hansyaId,
  });
}
