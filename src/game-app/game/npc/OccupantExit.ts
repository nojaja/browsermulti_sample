import type { NpcPedestrianActor } from '../CharacterActor';
import type { WeaponId } from '../constants';
import { type BoardingOptions, type BoardingWorld, beginExit } from '../systems/vehicle/VehicleBoarding';
import { isAboveStreet } from '../systems/vehicle/VehicleLevels';
import type { VehicleActor } from '../VehicleActor';
import { placeOutside, takePassengers } from '../VehicleOccupants';
import type { NpcPedRole } from './NpcTypes';

/** 扉の前に立てないときに降ろす、車体中心からの横方向の距離 [m] */
const FALLBACK_EXIT_OFFSET_METERS = 2.0;

/** 隊員を車両から出すときに使う機能 */
export interface CrewSource {
  readonly pedestrians: NpcPedestrianActor[];
  spawnPedestrian(role: NpcPedRole, x: number, y: number, hansyaId?: string, weaponId?: WeaponId): NpcPedestrianActor;
}

/**
 * 席から外した乗客本人を、扉から車外へ降ろして歩行者の一覧へ戻す。
 * @param world ワールド
 * @param pedestrians 歩行者の一覧
 * @param v 車両
 * @param ped 降りる乗客
 * @param opts 降り方（側の指定が無ければ、乗ったときの扉）
 */
export function letPassengerOut(
  world: BoardingWorld,
  pedestrians: NpcPedestrianActor[],
  v: VehicleActor,
  ped: NpcPedestrianActor,
  opts: BoardingOptions = {},
): void {
  const angle = v.angle + (opts.side ?? -1) * (Math.PI / 2);
  const x = v.x + Math.cos(angle) * FALLBACK_EXIT_OFFSET_METERS;
  const y = v.y + Math.sin(angle) * FALLBACK_EXIT_OFFSET_METERS;
  placeOutside(ped, { x, y, z: world.getGroundElevationAt(x, y, v.z), angle });
  ped.onDeck = isAboveStreet(world, ped);
  ped.sourceVehicleId = v.id;
  pedestrians.push(ped);
  beginExit(world, ped, v, { asPassenger: true, hurried: true, ...opts });
}

/**
 * 警察・救急などの隊員を 1 人、車両の外に出す。前に戻ってきて乗っている隊員がいれば、その本人を出す。
 * @param world ワールド
 * @param source 歩行者の一覧と、乗っていないときの生成
 * @param v 車両
 * @param role 隊員の役割
 * @param at 車外の位置
 * @param at.x X座標
 * @param at.y Y座標
 * @param weaponId 持たせる武器（省略時は素手）
 * @returns 車外に出た隊員
 */
export function deployCrewMember(
  world: BoardingWorld,
  source: CrewSource,
  v: VehicleActor,
  role: NpcPedRole,
  at: { x: number; y: number },
  weaponId?: WeaponId,
): NpcPedestrianActor {
  const [seated] = takePassengers(v, 1, (ped) => ped.role === role);
  if (!seated) {
    const spawned = source.spawnPedestrian(role, at.x, at.y, undefined, weaponId);
    spawned.sourceVehicleId = v.id;
    return spawned;
  }
  placeOutside(seated, { ...at, z: world.getGroundElevationAt(at.x, at.y, v.z), angle: v.angle });
  seated.onDeck = isAboveStreet(world, seated);
  seated.sourceVehicleId = v.id;
  if (weaponId) seated.weaponId = weaponId;
  source.pedestrians.push(seated);
  return seated;
}
