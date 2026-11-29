import { TileType } from '../../map/MapData';
import {
  AMBULANCE_DUPLICATE_SUPPRESS_RADIUS,
  AMBULANCE_SPAWN_DIST,
  EMERGENCY_SPAWN_DIST_DEFAULT,
  EMERGENCY_SPAWN_DIST_NEAR_FACILITY,
} from '../config/npcConfig';
import type { VehicleEntity, WorldState } from '../WorldState';
import type { NpcPedestrian } from './NpcTypes';
import type { NpcVehicleManager } from './NpcVehicleManager';

/**
 * 救急車・消防車の緊急出動判定、重複出動抑止、最寄り負傷者検索を担当するマネージャー。
 */
export class EmergencyServiceManager {
  emergencyCooldown = 0;

  constructor(
    private readonly world: WorldState,
    private readonly manager: NpcVehicleManager
  ) {}

  tickCooldown(dt: number): void {
    if (this.emergencyCooldown > 0) {
      this.emergencyCooldown = Math.max(0, this.emergencyCooldown - dt);
    }
  }

  tryDispatchFiretruck(x: number, y: number): void {
    if (this.emergencyCooldown > 0) return;
    this.dispatchEmergencyVehicle('firetruck', x, y);
    this.emergencyCooldown = 4.0;
  }

  tryDispatchAmbulance(x: number, y: number): void {
    if (this.emergencyCooldown > 0 || this.hasActiveAmbulanceResponseAt(x, y)) return;
    this.dispatchEmergencyVehicle('ambulance', x, y);
    this.emergencyCooldown = 4.0;
  }

  /**
   * 指定座標から半径 maxDist 以内にいる蘇生可能な患者（気絶中または死体残存中のNPC）を最寄りで検索する。
   */
  findNearestRevivablePatient(x: number, y: number, maxDist: number): NpcPedestrian | undefined {
    let best: NpcPedestrian | undefined;
    let bestDist = maxDist;
    for (const other of this.manager.pedestrians) {
      if (!other.downed || !other.canBeRevived) continue;
      if (!other.alive && other.state !== 'dead') continue;
      const d = Math.hypot(other.x - x, other.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = other;
      }
    }
    return best;
  }

  hasActiveAmbulanceResponseAt(x: number, y: number): boolean {
    const hasParamedicNearby = this.manager.pedestrians.some(
      (ped) =>
        ped.alive &&
        ped.role === 'paramedic' &&
        Math.hypot(ped.x - x, ped.y - y) <= AMBULANCE_DUPLICATE_SUPPRESS_RADIUS
    );
    if (hasParamedicNearby) return true;

    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || v.category !== 'ambulance' || !v.aiDriver) continue;
      if (v.aiDriver.state === 'responding_emergency') {
        if (Math.hypot(v.x - x, v.y - y) <= AMBULANCE_DUPLICATE_SUPPRESS_RADIUS) {
          return true;
        }
      }
    }
    return false;
  }

  dispatchEmergencyVehicle(kind: 'ambulance' | 'firetruck', targetX: number, targetY: number): VehicleEntity {
    const map = this.world.map;
    const facKind = kind === 'ambulance' ? 'hospital' : 'fire_station';
    const nearFacility = map.facilityZones.some(
      (f) => f.kind === facKind && Math.hypot(f.x - targetX, f.y - targetY) <= f.radius * 1.5
    );
    const spawnDist =
      kind === 'ambulance'
        ? AMBULANCE_SPAWN_DIST
        : nearFacility
        ? EMERGENCY_SPAWN_DIST_NEAR_FACILITY
        : EMERGENCY_SPAWN_DIST_DEFAULT;

    // 道路上かつ全プレイヤーの可視範囲外から目標距離に最も近い道路タイルを探索
    let bestOutside: { x: number; y: number; err: number } | null = null;
    let bestAnyRoad: { x: number; y: number; err: number } | null = null;

    for (let ty = 1; ty < map.height - 1; ty++) {
      for (let tx = 1; tx < map.width - 1; tx++) {
        const idx = ty * map.width + tx;
        if (map.tiles[idx] !== TileType.ROAD || map.tunnelBlockers[idx] > 0) continue;
        const rx = (tx + 0.5) * map.tileSize;
        const ry = (ty + 0.5) * map.tileSize;
        const err = Math.abs(Math.hypot(rx - targetX, ry - targetY) - spawnDist);
        if (!bestAnyRoad || err < bestAnyRoad.err) {
          bestAnyRoad = { x: rx, y: ry, err };
        }
        if (this.world.isOutsideAllPlayersVisibility(rx, ry)) {
          if (!bestOutside || err < bestOutside.err) {
            bestOutside = { x: rx, y: ry, err };
          }
        }
      }
    }

    const chosen = bestOutside ?? bestAnyRoad;
    const sx = chosen ? chosen.x : Math.max(8, Math.min(map.width * map.tileSize - 8, targetX - spawnDist));
    const sy = chosen ? chosen.y : Math.max(8, Math.min(map.height * map.tileSize - 8, targetY));
    const spawnAngle = Math.atan2(targetY - sy, targetX - sx);
    const veh = this.manager.spawnNpcVehicle(kind, sx, sy, spawnAngle, kind === 'ambulance' ? 'paramedic' : 'firefighter');
    veh.aiDriver!.state = 'responding_emergency';
    veh.aiDriver!.missionOrder = 'goto_area';
    veh.aiDriver!.targetX = targetX;
    veh.aiDriver!.targetY = targetY;
    veh.sirenActive = true;
    return veh;
  }
}
