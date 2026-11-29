import { VEHICLES, VehicleCategory, WeaponId } from '../constants';
import { BiomeSpawnConfig, MapZone, TileType } from '../../map/MapData';
import {
  AMBULANCE_APPROACH_SLOW_DISTANCE,
  AMBULANCE_STOP_DISTANCE,
  DESPAWN_DISTANCE,
  EMERGENCY_OFFSCREEN_DESPAWN_DIST,
  FIREFIGHTER_SCENE_STAY_SEC,
  MAX_AMBIENT_PEDS,
  MAX_TRAFFIC_NPCS,
  PARAMEDIC_REVIVE_INTERVAL_SEC,
  PED_SPAWN_MAX_DIST,
  POLICE_DESPAWN_DISTANCE,
  SPAWN_MAX_DIST,
  SPAWN_MIN_DIST,
} from '../config/npcConfig';
import type { VehicleEntity, WorldState } from '../WorldState';
import { NpcDriverRole, ThreatReactionMode, ThreatSearchMode } from './NpcTypes';
import {
  angleDiff,
  chooseNextDirectionAngle,
  findTrafficLightAt,
  getSameDirectionLaneInfo,
  isTunnelBlockedForVehicle,
  shouldAvoidSidewalk,
  shouldStopAtSignalOrStopLine,
} from './RoadNavigation';
import { isRestrictedRoadArea } from './PoliceDispatchSystem';
import type { NpcVehicleManager } from './NpcVehicleManager';

/**
 * 通常交通車両の動的スポーン/デスポーン、道路ナビゲーション操舵・障害物回避、
 * バス・タクシー・TVバンの特殊動作および AI 制御コマンドを担当するマネージャー。
 */
export class NpcTrafficManager {
  private spawnTimer = 0;
  private spawnCycleCount = 0;
  private busSpawnTimer = 0;

  constructor(
    private readonly world: WorldState,
    private readonly manager: NpcVehicleManager
  ) {}

  stepTraffic(dt: number): void {
    this.spawnTimer -= dt;
    this.busSpawnTimer -= dt;

    // 1. 動的スポーン・デスポーン
    this.manageTrafficPopulation();

    // 2. バス停近接時の動的バススポーン
    if (this.busSpawnTimer <= 0) {
      this.busSpawnTimer = 3.0;
      this.trySpawnBusNearBusStop();
    }

    // 3. 各NPC車両のAI操縦
    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || !v.aiDriver) continue;
      this.updateNpcVehicle(v, dt);
    }

    // 4. タクシー・TVバン等の特殊動作（プレイヤー乗車中含む）
    this.updateSpecialVehicleFeatures(dt);
  }

  /**
   * ゾーン設定にバイオーム別出現設定をマージした実効ゾーン設定を返す。
   */
  private resolveEffectiveZone(zone: MapZone | null, biomeSpawn?: BiomeSpawnConfig): MapZone | null {
    if (!biomeSpawn) return zone;
    const base: MapZone = zone ?? {
      id: 'biome_default',
      name: 'biome_default',
      rect: { x: 0, y: 0, w: 0, h: 0 },
      car_density: biomeSpawn.car_density,
      good_car_ratio: 350,
      bad_car_ratio: 400,
      police_car_ratio: 100,
      gang_car_ratio: 100,
      carthief_ratio: 50,
      ped_density: biomeSpawn.ped_density,
      mugger_ratio: 50,
      elvis_ratio: 20,
      gang_char_ratio: 100,
      police_ped_ratio: 80,
    };
    return {
      ...base,
      car_density: base.car_density === 0 ? 0 : biomeSpawn.car_density,
      ped_density: base.ped_density === 0 ? 0 : biomeSpawn.ped_density,
      good_car_ratio: biomeSpawn.good_car_ratio ?? base.good_car_ratio,
      bad_car_ratio: biomeSpawn.bad_car_ratio ?? base.bad_car_ratio,
      police_car_ratio: biomeSpawn.police_car_ratio ?? base.police_car_ratio,
      gang_car_ratio: biomeSpawn.gang_car_ratio ?? base.gang_car_ratio,
      carthief_ratio: biomeSpawn.carthief_ratio ?? base.carthief_ratio,
      mugger_ratio: biomeSpawn.mugger_ratio ?? base.mugger_ratio,
      elvis_ratio: biomeSpawn.elvis_ratio ?? base.elvis_ratio,
      gang_char_ratio: biomeSpawn.gang_char_ratio ?? base.gang_char_ratio,
      police_ped_ratio: biomeSpawn.police_ped_ratio ?? base.police_ped_ratio,
    };
  }

  getMapZoneAt(x: number, y: number): MapZone | null {
    for (const z of this.world.map.mapZones) {
      if (x >= z.rect.x && x < z.rect.x + z.rect.w && y >= z.rect.y && y < z.rect.y + z.rect.h) {
        return z;
      }
    }
    return this.world.map.mapZones[0] ?? null;
  }

  pickCategoryForZone(zone: MapZone | null, roll: number): VehicleCategory {
    if (!zone) return 'sedan';
    const total =
      zone.good_car_ratio + zone.bad_car_ratio + zone.police_car_ratio + zone.gang_car_ratio;
    if (total <= 0) return 'sedan';
    let r = (roll % 1) * total;
    if (r < zone.good_car_ratio) {
      return roll * 10 % 2 < 1 ? 'sports' : 'taxi';
    }
    r -= zone.good_car_ratio;
    if (r < zone.bad_car_ratio) {
      const badPool: VehicleCategory[] = ['compact', 'sedan', 'truck', 'tv_van'];
      return badPool[Math.floor((roll * 100) % badPool.length)];
    }
    r -= zone.bad_car_ratio;
    if (r < zone.police_car_ratio) {
      return 'police';
    }
    return 'gang_car';
  }

  getSpawnAttemptsForCycle(density: number, maxPerCycle: number, cycleIndex: number): number {
    const clamped = Math.max(0, Math.min(1000, density));
    if (clamped === 0) return 0;
    const exact = (clamped * maxPerCycle) / 1000;
    return Math.floor((cycleIndex + 1) * exact) - Math.floor(cycleIndex * exact);
  }

  spawnNpcVehicle(
    category: VehicleCategory,
    x: number,
    y: number,
    angle: number,
    roleOverride?: NpcDriverRole
  ): VehicleEntity {
    const isPoliceRole =
      roleOverride === 'police' ||
      roleOverride === 'swat' ||
      roleOverride === 'agent' ||
      roleOverride === 'military' ||
      category === 'police' ||
      category === 'swat' ||
      category === 'agent_car';

    const v = this.world.spawnVehicle(category, x, y, angle, isPoliceRole);
    v.isNpc = true;
    v.aiControlMode = isPoliceRole ? 'physics' : 'dummy';
    v.driverId = `npc_${v.id}`;

    let role: NpcDriverRole = roleOverride ?? 'civilian';
    if (!roleOverride) {
      if (category === 'police') role = 'police';
      else if (category === 'swat') role = 'swat';
      else if (category === 'agent_car') role = 'agent';
      else if (category === 'ambulance') role = 'paramedic';
      else if (category === 'firetruck') role = 'firefighter';
      else if (category === 'bus') role = 'bus_driver';
      else if (category === 'taxi') role = 'taxi_driver';
      else if (category === 'tv_van') role = 'tv_crew';
      else if (category === 'gang_car') role = 'gang';
      // Lv.6 巡回軍用車は仕様通り一般NPCドライバー扱い（自発攻撃しない）
      else if (category === 'tank' || category === 'apc' || category === 'land_roamer' || category === 'armed_land_roamer') {
        role = 'civilian';
      }
    }

    const gz = category === 'gang_car' ? this.manager.getGangZoneAt(x, y) : null;
    v.gangId = gz?.id;

    const seq = this.manager.allocateSeq();
    v.aiDriver = {
      role,
      state: isPoliceRole ? 'pursuing' : 'patrol',
      aggression: isPoliceRole,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: (seq % 5) === 0,
      isDummyTraffic: !isPoliceRole,
      gangId: gz?.id,
      targetEntityId: null,
      stateTimer: 0,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: category === 'gang_car' ? 'line_of_sight' : 'none',
      threatReaction: category === 'gang_car' ? 'attack' : 'none',
      crewDeployed: false,
      missionOrder: null,
      blockedTime: 0,
      avoidanceMode: 'none',
      avoidanceTimer: 0,
      avoidanceDir: 1,
    };

    if (category === 'ambulance' || category === 'firetruck') {
      v.sirenActive = true;
      v.aiDriver.aggression = true;
      v.aiControlMode = 'physics';
    }

    return v;
  }

  getEffectiveMaxSpeed(v: VehicleEntity): number {
    const spec = VEHICLES[v.category];
    let maxSpd = spec.maxSpeed;
    if (v.isNpc && v.aiDriver) {
      if (spec.aiMaxSpeed !== undefined) {
        maxSpd = spec.aiMaxSpeed;
      }
      if (v.aiDriver.maxDriveSpeed !== null) {
        maxSpd = Math.min(maxSpd, v.aiDriver.maxDriveSpeed);
      }
      if (!v.aiDriver.aggression && v.aiDriver.state === 'patrol') {
        maxSpd = Math.min(maxSpd, 14);
      }
    }
    return maxSpd;
  }

  notifyDangerEvent(x: number, y: number, kind: 'gunshot' | 'explosion' | 'fire', sourceId?: string | null): void {
    const radius = kind === 'explosion' ? 32 : 22;
    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || !v.aiDriver || !v.driverId) continue;
      if (v.aiDriver.stayInCar) continue;
      const dist = Math.hypot(v.x - x, v.y - y);
      if (dist > radius) continue;

      if (v.aiDriver.role === 'gang') {
        v.aiControlMode = 'physics';
        this.manager.pedManager.ejectDriverAsPedestrian(v, 'combat', sourceId ?? null);
      } else if (
        v.aiDriver.role === 'civilian' ||
        v.aiDriver.role === 'taxi_driver' ||
        v.aiDriver.role === 'tv_crew' ||
        v.aiDriver.role === 'bus_driver'
      ) {
        v.aiControlMode = 'physics';
        v.aiDriver.aggression = true;
        // 半数は暴走逃走、半数は降車して徒歩逃走
        if ((this.manager.allocateSeq() % 2) === 0) {
          v.aiDriver.state = 'panic_drive';
          v.aiDriver.stateTimer = 5.0;
        } else {
          this.manager.pedManager.ejectDriverAsPedestrian(v, 'flee', sourceId ?? null);
        }
      }
    }

    // 火災・爆発なら消防車をディスパッチ
    if (kind === 'explosion' || kind === 'fire') {
      this.manager.emergencyManager.tryDispatchFiretruck(x, y);
    }
  }

  handleCarjack(v: VehicleEntity, thiefId: string): void {
    if (!v.aiDriver) return;
    this.manager.pedManager.ejectDriverForCarjack(v, thiefId, thiefId);
    v.isNpc = false;
    v.aiDriver = undefined;
    v.aiControlMode = 'physics';
    v.honking = false;
  }

  handleVehicleExploded(v: VehicleEntity): void {
    if (v.driverId && !this.world.players.has(v.driverId)) {
      const ped = this.manager.pedManager.ejectDriverAsPedestrian(v, 'walk', null);
      if (ped) {
        ped.x = v.x;
        ped.y = v.y;
        ped.isCharred = true;
        this.manager.killPedestrian(ped);
      }
    }
    if (v.passengersCount && v.passengersCount > 0) {
      const count = Math.min(v.passengersCount, 8);
      for (let i = 0; i < count; i++) {
        const ped = this.manager.spawnPedestrian('civilian', v.x, v.y);
        ped.sourceVehicleId = v.id;
        ped.isCharred = true;
        this.manager.killPedestrian(ped);
      }
      v.passengersCount = 0;
    }
    v.driverId = null;
    v.isNpc = false;
    v.aiDriver = undefined;
    v.aiControlMode = 'physics';
    v.honking = false;
    v.sirenActive = false;
  }

  private manageTrafficPopulation(): void {
    const players = Array.from(this.world.players.values()).filter((p) => p.alive);
    if (players.length === 0) return;

    // デスポーン: 全プレイヤーから一定距離以上離れたNPC車両を削除（出動・対応中の緊急車両は除外）
    for (const [id, v] of this.world.vehicles.entries()) {
      if (!v.isNpc || v.aiDriver?.state === 'responding_emergency') continue;
      const minDist = Math.min(...players.map((p) => Math.hypot(p.x - v.x, p.y - v.y)));
      const isPoliceUnit =
        v.isPoliceNpc ||
        v.aiDriver?.role === 'police' ||
        v.aiDriver?.role === 'swat' ||
        v.aiDriver?.role === 'agent' ||
        v.aiDriver?.role === 'military';
      if (isPoliceUnit) {
        if (minDist >= POLICE_DESPAWN_DISTANCE && this.world.isOutsideAllPlayersVisibility(v.x, v.y)) {
          this.world.vehicles.delete(id);
        }
      } else if (!v.isRoadblock && minDist > DESPAWN_DISTANCE) {
        this.world.vehicles.delete(id);
      }
    }

    // スポーン: 交通量・歩行者密度が上限未満ならプレイヤー周囲の道路・歩道タイルへスポーン
    if (this.spawnTimer > 0) return;
    this.spawnTimer = 0.6;

    const cycleIdx = this.spawnCycleCount++;
    const seqBase = this.manager.peekSeq();
    const anchor = players[seqBase % players.length];
    const zone = this.getMapZoneAt(anchor.x, anchor.y);
    const biome = this.world.getBiomeAtWorld(anchor.x, anchor.y);
    const map = this.world.map;
    const biomeSpawn = map.biomeSpawns?.[biome];
    const effectiveZone = this.resolveEffectiveZone(zone, biomeSpawn);

    // 1) 通常NPC車両スポーン（car_density: 0〜1000、最大で1サイクル6台試行）
    const maxWanted = Math.max(0, ...players.map((p) => p.wantedLevel));
    const carMultiplier = Math.max(0, biomeSpawn?.car_multiplier ?? 1);
    const rawCarDensity = effectiveZone ? effectiveZone.car_density : 500;
    const carDensity = rawCarDensity <= 0 ? 0 : Math.round(rawCarDensity * carMultiplier);
    const vehicleAttempts = this.getSpawnAttemptsForCycle(Math.min(1000, carDensity), 6, cycleIdx);
    const maxZoneCars =
      carDensity <= 0 ? 0 : Math.min(MAX_TRAFFIC_NPCS, Math.max(1, Math.round(MAX_TRAFFIC_NPCS * (carDensity / 1000))));
    let currentNpcs = Array.from(this.world.vehicles.values()).filter(
      (v) => v.isNpc && !v.exploded && !v.isRoadblock && !v.policeTargetId
    ).length;
    let ambientPoliceCount = Array.from(this.world.vehicles.values()).filter(
      (v) => v.isNpc && !v.exploded && !v.isRoadblock && v.isPoliceNpc
    ).length;

    for (let vIdx = 0; vIdx < vehicleAttempts && currentNpcs < MAX_TRAFFIC_NPCS && currentNpcs < maxZoneCars; vIdx++) {
      for (let attempt = 0; attempt < 8; attempt++) {
        const seed = this.manager.peekSeq() + vIdx * 17 + attempt;
        const a = ((seed * 1.618) % (Math.PI * 2));
        const dist = SPAWN_MIN_DIST + ((seed * 13 + attempt * 7) % (SPAWN_MAX_DIST - SPAWN_MIN_DIST));
        const wx = anchor.x + Math.cos(a) * dist;
        const wy = anchor.y + Math.sin(a) * dist;
        const tx = Math.floor(wx / map.tileSize);
        const ty = Math.floor(wy / map.tileSize);
        if (tx < 3 || ty < 3 || tx >= map.width - 3 || ty >= map.height - 3) continue;
        const idx = ty * map.width + tx;
        if (map.tiles[idx] !== TileType.ROAD || map.tunnelBlockers[idx] > 0) continue;

        const arrow = map.roadArrows[idx];
        const spawnAngle = chooseNextDirectionAngle(arrow, 0, false, 0.2);
        const sx = (tx + 0.5) * map.tileSize;
        const sy = (ty + 0.5) * map.tileSize;
        if (!this.world.isOutsideAllPlayersVisibility(sx, sy)) continue;
        let cat = this.pickCategoryForZone(effectiveZone, (((seed + 1) * 0.37) % 1));
        if (cat === 'police') {
          if (maxWanted >= 1 || ambientPoliceCount >= 2) {
            cat = 'sedan';
          } else {
            ambientPoliceCount++;
          }
        }
        this.spawnNpcVehicle(cat, sx, sy, spawnAngle);
        currentNpcs++;
        break;
      }
    }

    // 2) 歩行者NPCスポーン（ped_density: 0〜1000、最大で1サイクル9人試行）
    const pedMultiplier = Math.max(0, biomeSpawn?.ped_multiplier ?? 1);
    const rawPedDensity = effectiveZone ? effectiveZone.ped_density : 500;
    const pedDensity = rawPedDensity <= 0 ? 0 : Math.round(rawPedDensity * pedMultiplier);
    const pedAttempts = this.getSpawnAttemptsForCycle(Math.min(1000, pedDensity), 9, cycleIdx);
    const maxZonePeds =
      pedDensity <= 0 ? 0 : Math.min(MAX_AMBIENT_PEDS, Math.max(1, Math.round(MAX_AMBIENT_PEDS * (pedDensity / 1000))));
    let currentPeds = this.manager.pedestrians.filter((p) => p.alive).length;

    for (let pIdx = 0; pIdx < pedAttempts && currentPeds < MAX_AMBIENT_PEDS && currentPeds < maxZonePeds; pIdx++) {
      for (let attempt = 0; attempt < 16; attempt++) {
        const seed = this.manager.peekSeq() + pIdx * 23 + attempt + 5;
        const a = ((seed * 2.399) % (Math.PI * 2));
        const dist = SPAWN_MIN_DIST + ((seed * 11 + attempt * 5) % (PED_SPAWN_MAX_DIST - SPAWN_MIN_DIST));
        const wx = anchor.x + Math.cos(a) * dist;
        const wy = anchor.y + Math.sin(a) * dist;
        const tx = Math.floor(wx / map.tileSize);
        const ty = Math.floor(wy / map.tileSize);
        if (tx < 3 || ty < 3 || tx >= map.width - 3 || ty >= map.height - 3) continue;
        const idx = ty * map.width + tx;
        if (map.tiles[idx] !== TileType.SIDEWALK && map.tiles[idx] !== TileType.PARK) continue;

        const sx = (tx + 0.5) * map.tileSize;
        const sy = (ty + 0.5) * map.tileSize;
        if (!this.world.isOutsideAllPlayersVisibility(sx, sy)) continue;
        const role = this.manager.pedManager.pickPedRoleForZone(effectiveZone, ((seed * 0.29) % 1));
        const gz = role === 'gang_member' ? this.manager.getGangZoneAt(sx, sy) : null;
        const weapon: WeaponId = role === 'cop' || role === 'gang_member' ? 'pistol' : 'fist';
        const ped = this.manager.spawnPedestrian(role, sx, sy, gz?.id ?? effectiveZone?.gangId, weapon);
        ped.angle = this.manager.pedManager.pickSidewalkWalkAngle(tx, ty, seed);
        currentPeds++;
        break;
      }
    }
  }

  private trySpawnBusNearBusStop(): void {
    const players = Array.from(this.world.players.values()).filter((p) => p.alive);
    const activeBuses = Array.from(this.world.vehicles.values()).filter(
      (v) => v.category === 'bus' && !v.exploded
    ).length;
    if (activeBuses >= 2) return;

    for (const fac of this.world.map.facilityZones) {
      if (fac.kind !== 'bus_stop') continue;
      const nearPlayer = players.some((p) => Math.hypot(p.x - fac.x, p.y - fac.y) < 55);
      if (!nearPlayer) continue;

      // バス停付近で全プレイヤーの可視範囲外にある道路タイルを探す
      const tx = Math.floor(fac.x / this.world.map.tileSize);
      const ty = Math.floor(fac.y / this.world.map.tileSize);
      for (let radius = 1; radius <= 10; radius++) {
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
            const rx = tx + dx;
            const ry = ty + dy;
            if (rx <= 2 || ry <= 2 || rx >= this.world.map.width - 2 || ry >= this.world.map.height - 2) continue;
            const i = ry * this.world.map.width + rx;
            if (this.world.map.tiles[i] === TileType.ROAD && this.world.map.tunnelBlockers[i] === 0) {
              const sx = (rx + 0.5) * this.world.map.tileSize;
              const sy = (ry + 0.5) * this.world.map.tileSize;
              if (!this.world.isOutsideAllPlayersVisibility(sx, sy)) continue;
              const angle = chooseNextDirectionAngle(this.world.map.roadArrows[i], 0, false, 0.2);
              this.spawnNpcVehicle('bus', sx, sy, angle, 'bus_driver');
              return;
            }
          }
        }
      }
    }
  }

  private updateNpcVehicle(v: VehicleEntity, dt: number): void {
    const ai = v.aiDriver!;
    ai.stateTimer = Math.max(0, ai.stateTimer - dt);
    if (ai.stopLineCooldown > 0) ai.stopLineCooldown = Math.max(0, ai.stopLineCooldown - dt);

    // 1. 車両炎上時は即座に降車して避難（stayInCar フラグがない限り）
    if (v.isBurning && !ai.stayInCar) {
      this.manager.pedManager.ejectDriverAsPedestrian(v, 'flee', null);
      return;
    }

    // 衝突直後の反作用中は物理慣性による押し出し移動を優先する
    if ((v.collisionRecoilTimer ?? 0) > 0 && ai.avoidanceMode !== 'reverse') {
      v.throttleActive = false;
      v.braking = false;
      return;
    }

    // 追跡・ロードブロック中の警察車両は PoliceDispatchSystem が一元制御する
    if (v.isPoliceNpc && v.policeTargetId) {
      return;
    }

    // 1.5 緊急車両現場到着・降車展開・撤収 (救急車・消防車)
    if (ai.state === 'leaving_scene') {
      v.sirenActive = false;
      v.braking = false;
      const alivePlayers = Array.from(this.world.players.values()).filter((p) => p.alive);
      if (alivePlayers.length === 0) {
        this.world.vehicles.delete(v.id);
        return;
      }
      let nearestPlayer = alivePlayers[0];
      let minDist = Math.hypot(nearestPlayer.x - v.x, nearestPlayer.y - v.y);
      for (let k = 1; k < alivePlayers.length; k++) {
        const d = Math.hypot(alivePlayers[k].x - v.x, alivePlayers[k].y - v.y);
        if (d < minDist) {
          minDist = d;
          nearestPlayer = alivePlayers[k];
        }
      }
      const mapMaxX = this.world.map.width * this.world.map.tileSize;
      const mapMaxY = this.world.map.height * this.world.map.tileSize;
      const nearMapEdge = v.x < 4 || v.y < 4 || v.x > mapMaxX - 4 || v.y > mapMaxY - 4;
      if (minDist > EMERGENCY_OFFSCREEN_DESPAWN_DIST || nearMapEdge) {
        this.world.vehicles.delete(v.id);
        return;
      }
      const awayAngle = Math.atan2(v.y - nearestPlayer.y, v.x - nearestPlayer.x);
      const leaveSpeed = VEHICLES[v.category].maxSpeed * 0.85;
      if (!this.tryObstacleAvoidance(v, dt, leaveSpeed, null, false)) {
        this.steerTowards(v, awayAngle, leaveSpeed, dt);
      }
      return;
    }

    if (ai.state === 'responding_emergency' && ai.targetX !== undefined && ai.targetY !== undefined) {
      const distToTarget = Math.hypot(ai.targetX - v.x, ai.targetY - v.y);
      const stopDist = v.category === 'ambulance' ? AMBULANCE_STOP_DISTANCE : 5.5;
      let shouldDeployHere = distToTarget < stopDist || ai.crewDeployed;

      if (!shouldDeployHere && v.category === 'ambulance' && (distToTarget < AMBULANCE_APPROACH_SLOW_DISTANCE + 3.5 || (ai.emergencyApproachTimer ?? 0) > 0)) {
        ai.emergencyApproachTimer = (ai.emergencyApproachTimer ?? 0) + dt;
        const targetAngle = Math.atan2(ai.targetY - v.y, ai.targetX - v.x);
        const blockedToTarget = this.isPathBlocked(v, targetAngle, 3.6, null).blocked;
        if ((distToTarget < AMBULANCE_APPROACH_SLOW_DISTANCE && blockedToTarget) || ai.emergencyApproachTimer >= 1.8) {
          shouldDeployHere = true;
        } else if (distToTarget < AMBULANCE_APPROACH_SLOW_DISTANCE) {
          const slowSpeed = Math.max(2.0, Math.min(8.0, (distToTarget - stopDist) * 1.5 + 2.0));
          this.steerTowards(v, targetAngle, slowSpeed, dt);
          v.braking = true;
          return;
        }
      }

      if (shouldDeployHere) {
        v.braking = true;
        v.vx *= Math.max(0, 1 - 12 * dt);
        v.vy *= Math.max(0, 1 - 12 * dt);
        if (!ai.crewDeployed) {
          ai.crewDeployed = true;
          if (v.category === 'ambulance') {
            for (let k = 0; k < 2; k++) {
              const sideAngle = v.angle + (k === 0 ? Math.PI / 2 : -Math.PI / 2);
              const med = this.manager.spawnPedestrian(
                'paramedic',
                v.x + Math.cos(sideAngle) * 2.0,
                v.y + Math.sin(sideAngle) * 2.0
              );
              med.state = 'reviving';
              med.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
              med.sourceVehicleId = v.id;
              med.targetX = ai.targetX;
              med.targetY = ai.targetY;
            }
          } else if (v.category === 'firetruck') {
            for (let k = 0; k < 2; k++) {
              const sideAngle = v.angle + (k === 0 ? Math.PI / 2 : -Math.PI / 2);
              const fm = this.manager.spawnPedestrian(
                'firefighter',
                v.x + Math.cos(sideAngle) * 2.0,
                v.y + Math.sin(sideAngle) * 2.0
              );
              fm.state = 'firefighting';
              fm.timer = FIREFIGHTER_SCENE_STAY_SEC;
              fm.sourceVehicleId = v.id;
            }
          }
        } else {
          // 展開した救命士・消防士が全員車両へ戻り終えたら画面外へ撤収する
          const deployedCrew = this.manager.pedestrians.filter(
            (ped) =>
              ped.alive &&
              ped.sourceVehicleId === v.id &&
              (ped.role === 'paramedic' || ped.role === 'firefighter')
          );
          if (deployedCrew.length === 0) {
            ai.state = 'leaving_scene';
            v.sirenActive = false;
            v.braking = false;
          }
        }
        return;
      }
    }

    // 1.6 勢力車両の敵対検知 -> 停車・降車交戦
    if (ai.role === 'gang' && ai.gangId) {
      const gz = this.world.map.gangZones.find((g) => g.id === ai.gangId);
      if (gz) {
        for (const p of this.world.players.values()) {
          if (!p.alive) continue;
          const respect = this.manager.getRespect(p.id, gz.id);
          if (respect < -20 && Math.hypot(p.x - v.x, p.y - v.y) < 18) {
            const weaponId: WeaponId =
              respect <= -75 ? gz.weapons.hate : respect <= -45 ? gz.weapons.angry : gz.weapons.basic;
            v.braking = true;
            v.vx = 0;
            v.vy = 0;
            const gm = this.manager.pedManager.ejectDriverAsPedestrian(v, 'combat', p.id);
            if (gm) {
              gm.weaponId = weaponId;
              gm.gangId = gz.id;
            }
            return;
          }
        }
      }
    }

    // 2. アクセル全開固定 (SET_CAR_JAMMED_ACCELERATOR)
    if (v.jammedAccelerator) {
      const spd = this.getEffectiveMaxSpeed(v);
      v.vx = Math.cos(v.angle) * spd;
      v.vy = Math.sin(v.angle) * spd;
      v.braking = false;
      v.throttleActive = true;
      return;
    }

    // 3. 緊急停止命令 (GIVE_DRIVER_AND_BRAKE)
    if (ai.state === 'braking_stop') {
      if (v.isPoliceNpc && !v.isRoadblock && ai.crewDeployed && !v.policeTargetId) {
        const remainingDeployed = this.manager.pedestrians.some(
          (ped) =>
            ped.alive &&
            ped.sourceVehicleId === v.id &&
            (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent')
        );
        if (!remainingDeployed) {
          ai.crewDeployed = false;
          ai.state = 'patrol';
          ai.targetEntityId = null;
          v.sirenActive = false;
          v.braking = false;
        }
      }
      if (ai.state === 'braking_stop') {
        v.braking = true;
        v.vx *= Math.max(0, 1 - 12 * dt);
        v.vy *= Math.max(0, 1 - 12 * dt);
        if (Math.hypot(v.vx, v.vy) < 0.3) {
          v.vx = 0;
          v.vy = 0;
        }
        return;
      }
    }

    // 4. サイレン接近検知（通常NPCのみ）
    if (!ai.aggression && v.category !== 'ambulance' && v.category !== 'firetruck' && !v.isPoliceNpc) {
      let sirenNear = false;
      for (const other of this.world.vehicles.values()) {
        if (other.id === v.id || other.exploded || !other.sirenActive) continue;
        if (Math.hypot(other.x - v.x, other.y - v.y) < 18) {
          sirenNear = true;
          break;
        }
      }
      if (sirenNear) {
        ai.state = 'yielding_to_siren';
        v.braking = true;
        v.vx *= Math.max(0, 1 - 5 * dt);
        v.vy *= Math.max(0, 1 - 5 * dt);
        return;
      } else if (ai.state === 'yielding_to_siren') {
        ai.state = 'patrol';
      }
    }

    // 5. 前方車両・障害物検知（通常運転・攻撃的運転共通で迂回/バック切り返しに対応）
    v.honking = false;
    const map = this.world.map;
    const maxSpd = this.getEffectiveMaxSpeed(v);

    // 通常運転中は進行方向の目の前にプレイヤーやNPCが居る場合ブレーキをかけて停止し、居なくなったら再び進行する
    if (!ai.aggression && !(v.isPoliceNpc && v.policeTargetId) && this.hasActorAhead(v)) {
      v.braking = true;
      v.throttleActive = false;
      v.vx *= Math.max(0, 1 - 10 * dt);
      v.vy *= Math.max(0, 1 - 10 * dt);
      if (Math.hypot(v.vx, v.vy) < 0.25) {
        v.vx = 0;
        v.vy = 0;
      }
      return;
    }
    const excludeVehicleId =
      ai.targetEntityId && this.world.vehicles.has(ai.targetEntityId)
        ? ai.targetEntityId
        : ai.targetEntityId
        ? this.world.players.get(ai.targetEntityId)?.vehicleId ?? null
        : null;
    if (
      !(v.isPoliceNpc && v.policeTargetId) &&
      this.tryObstacleAvoidance(v, dt, maxSpd, excludeVehicleId, !ai.aggression)
    ) {
      return;
    }
    if (ai.state === 'blocked_honking') {
      ai.state = 'patrol';
    }

    // 5.5 迂回・バック後の道路復帰・方向調整
    if ((ai.roadAlignTimer ?? 0) > 0) {
      ai.roadAlignTimer = Math.max(0, (ai.roadAlignTimer ?? 0) - dt);
      if (this.alignVehicleToNearestRoad(v, dt, maxSpd)) {
        return;
      }
    }

    // 6. 目標追尾 / 道路緑矢印追従
    if (ai.missionOrder === 'goto_area' && ai.targetX !== undefined && ai.targetY !== undefined) {
      const dx = ai.targetX - v.x;
      const dy = ai.targetY - v.y;
      if (Math.hypot(dx, dy) < 4.0) {
        v.braking = true;
        v.vx *= 0.5;
        v.vy *= 0.5;
        return;
      }
      const desired = Math.atan2(dy, dx);
      this.steerTowards(v, desired, maxSpd, dt);
      return;
    }

    if ((ai.missionOrder === 'follow_car' || ai.state === 'pursuing') && ai.targetEntityId) {
      const targetCar = this.world.vehicles.get(ai.targetEntityId);
      const targetPlayer = this.world.players.get(ai.targetEntityId);
      const tx = targetCar?.x ?? targetPlayer?.x;
      const ty = targetCar?.y ?? targetPlayer?.y;
      if (tx !== undefined && ty !== undefined) {
        const desired = Math.atan2(ty - v.y, tx - v.x);
        this.steerTowards(v, desired, maxSpd, dt);
        return;
      }
    }

    // 通常緑矢印巡回
    const tx = Math.floor(v.x / map.tileSize);
    const ty = Math.floor(v.y / map.tileSize);
    const tileKey = `${tx},${ty}`;
    if (tx >= 0 && ty >= 0 && tx < map.width && ty < map.height) {
      const idx = ty * map.width + tx;
      const stopHandled = ai.stopLineCooldown > 0 || ai.lastTileKey === tileKey;

      if (shouldStopAtSignalOrStopLine(map, v.x, v.y, v.angle, this.world.elapsedSec, ai.aggression, stopHandled)) {
        if (map.stopLines[idx] > 0 && ai.stopLineCooldown <= 0 && ai.lastTileKey !== tileKey) {
          ai.stopLineCooldown = 0.8;
          ai.lastTileKey = tileKey;
        }
        v.braking = true;
        v.vx *= Math.max(0, 1 - 6 * dt);
        v.vy *= Math.max(0, 1 - 6 * dt);
        return;
      }

      const arrow = map.roadArrows[idx];
      const isSingleArrowTile = arrow > 0 && (arrow & (arrow - 1)) === 0;
      const tileCenterX = (tx + 0.5) * map.tileSize;
      const tileCenterY = (ty + 0.5) * map.tileSize;

      // 左側通行維持・一番左レーン優先利用
      const laneInfo = getSameDirectionLaneInfo(map, v.x, v.y, v.angle);
      if (laneInfo.hasLeftLane && laneInfo.leftLaneCenter) {
        const isNormalTraffic = !ai.aggression && !(v.isPoliceNpc && v.policeTargetId);
        const shouldPreferLeftmost =
          isNormalTraffic &&
          isSingleArrowTile &&
          map.crosswalks[idx] === 0 &&
          (ai.avoidanceMode ?? 'none') === 'none' &&
          laneInfo.laneIndexFromLeft > 0 &&
          this.isLaneClearForMerge(v, laneInfo.leftLaneCenter, v.angle);
        if (!laneInfo.onSameDirectionLane || shouldPreferLeftmost) {
          const fwdX = -laneInfo.leftDy;
          const fwdY = laneInfo.leftDx;
          const targetX = laneInfo.leftLaneCenter.x + fwdX * map.tileSize * 1.2;
          const targetY = laneInfo.leftLaneCenter.y + fwdY * map.tileSize * 1.2;
          const mergeAngle = Math.atan2(targetY - v.y, targetX - v.x);
          this.steerTowards(v, mergeAngle, maxSpd, dt, 1.8);
          return;
        }
      }

      if (ai.lastTileKey !== tileKey) {
        if (arrow > 0) {
          const tl = findTrafficLightAt(map, v.x, v.y);
          const nextAngle = chooseNextDirectionAngle(arrow, v.angle, tl !== null, ((this.manager.peekSeq() * 37 + tx * 13 + ty * 7) % 100) / 100);
          const isTurn = Math.abs(angleDiff(nextAngle, v.angle)) > 0.25;
          const fwdDotCenter = (v.x - tileCenterX) * Math.cos(v.angle) + (v.y - tileCenterY) * Math.sin(v.angle);
          if (!isTurn || fwdDotCenter >= -0.15) {
            ai.lastTileKey = tileKey;
            if (isTurn) {
              if (v.aiControlMode === 'dummy') {
                v.angle = nextAngle;
              } else {
                this.steerTowards(v, nextAngle, maxSpd, dt);
                return;
              }
            }
          }
        } else {
          ai.lastTileKey = tileKey;
        }
      }

      // 前方タイルが歩道やトンネルブロッカーなら回避
      const lookX = v.x + Math.cos(v.angle) * map.tileSize * 0.8;
      const lookY = v.y + Math.sin(v.angle) * map.tileSize * 0.8;
      if (
        shouldAvoidSidewalk(map, lookX, lookY, ai.aggression) ||
        isTunnelBlockedForVehicle(map, lookX, lookY, v.category)
      ) {
        v.angle += Math.PI * 0.5 * dt * 2;
      } else if (laneInfo.onSameDirectionLane && (ai.avoidanceMode ?? 'none') === 'none') {
        // 現在の車線中心に沿って走行するよう横ズレを補正
        const fwdX = -laneInfo.leftDy;
        const fwdY = laneInfo.leftDx;
        const latOffset = (v.x - tileCenterX) * laneInfo.leftDx + (v.y - tileCenterY) * laneInfo.leftDy;
        const cardinalAngle = Math.atan2(fwdY, fwdX);
        if (Math.abs(angleDiff(cardinalAngle, v.angle)) < 0.35) {
          if (Math.abs(latOffset) > 0.06) {
            const aimX = tileCenterX + fwdX * map.tileSize * 1.2;
            const aimY = tileCenterY + fwdY * map.tileSize * 1.2;
            const laneAngle = Math.atan2(aimY - v.y, aimX - v.x);
            this.steerTowards(v, laneAngle, maxSpd, dt, 2.0);
            return;
          } else if (Math.abs(angleDiff(cardinalAngle, v.angle)) > 0.02) {
            this.steerTowards(v, cardinalAngle, maxSpd, dt, 2.0);
            return;
          }
        }
      }
    }

    v.braking = false;
    v.throttleActive = true;
    v.vx = Math.cos(v.angle) * maxSpd;
    v.vy = Math.sin(v.angle) * maxSpd;
  }

  private steerTowards(v: VehicleEntity, desiredAngle: number, speed: number, dt: number, turnBoost = 1.4): void {
    const diff = angleDiff(desiredAngle, v.angle);
    const maxTurn = VEHICLES[v.category].turnRate * turnBoost * dt;
    v.angle += Math.max(-maxTurn, Math.min(maxTurn, diff * 3.0));
    v.braking = false;
    v.throttleActive = true;
    v.vx = Math.cos(v.angle) * speed;
    v.vy = Math.sin(v.angle) * speed;
  }

  private hasActorAhead(v: VehicleEntity): boolean {
    const cos = Math.cos(v.angle);
    const sin = Math.sin(v.angle);
    const maxAheadDist = 6.0;
    const halfWidth = 1.5;

    for (const p of this.world.players.values()) {
      if (!p.alive || p.vehicleId) continue;
      if (Math.abs(p.z - v.z) > 1.5) continue;
      const dx = p.x - v.x;
      const dy = p.y - v.y;
      const forward = dx * cos + dy * sin;
      const lateral = -dx * sin + dy * cos;
      if (forward > 0.5 && forward < maxAheadDist && Math.abs(lateral) < halfWidth) {
        return true;
      }
    }

    for (const ped of this.manager.pedestrians) {
      if (!ped.alive || ped.downed) continue;
      const dx = ped.x - v.x;
      const dy = ped.y - v.y;
      const forward = dx * cos + dy * sin;
      const lateral = -dx * sin + dy * cos;
      if (forward > 0.5 && forward < maxAheadDist && Math.abs(lateral) < halfWidth) {
        return true;
      }
    }

    return false;
  }

  private isLaneClearForMerge(
    v: VehicleEntity,
    laneCenter: { x: number; y: number },
    headingAngle: number,
    excludeVehicleId?: string | null
  ): boolean {
    const cos = Math.cos(headingAngle);
    const sin = Math.sin(headingAngle);
    for (const d of [0, 2.5, 5.5]) {
      const px = laneCenter.x + cos * d;
      const py = laneCenter.y + sin * d;
      if (
        this.world.isPointBlocked(px, py, 0.9) ||
        isRestrictedRoadArea(this.world.map, px, py) ||
        isTunnelBlockedForVehicle(this.world.map, px, py, v.category)
      ) {
        return false;
      }
      for (const other of this.world.vehicles.values()) {
        if (other.id === v.id || other.id === excludeVehicleId) continue;
        if (Math.hypot(other.x - px, other.y - py) < 2.2) {
          return false;
        }
      }
    }
    return true;
  }

  private isPathBlocked(
    v: VehicleEntity,
    angle: number,
    maxDist: number,
    excludeVehicleId?: string | null
  ): {
    blocked: boolean;
    staticOnly: boolean;
    occupiedVehicleAhead: boolean;
    oppositeOccupiedVehicleAhead: boolean;
  } {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const steps = [2.4, 4.0, maxDist].filter((d) => d <= maxDist + 0.01);
    for (const d of steps) {
      const px = v.x + cos * d;
      const py = v.y + sin * d;
      if (
        this.world.isPointBlocked(px, py, 0.9) ||
        isRestrictedRoadArea(this.world.map, px, py) ||
        isTunnelBlockedForVehicle(this.world.map, px, py, v.category)
      ) {
        return {
          blocked: true,
          staticOnly: true,
          occupiedVehicleAhead: false,
          oppositeOccupiedVehicleAhead: false,
        };
      }
      for (const other of this.world.vehicles.values()) {
        if (other.id === v.id || other.id === excludeVehicleId) continue;
        if (Math.hypot(other.x - px, other.y - py) < 2.0) {
          const occupied = other.driverId !== null;
          const opposite = occupied && Math.abs(angleDiff(other.angle, v.angle)) > Math.PI * 0.6;
          return {
            blocked: true,
            staticOnly: false,
            occupiedVehicleAhead: occupied,
            oppositeOccupiedVehicleAhead: opposite,
          };
        }
      }
    }
    return {
      blocked: false,
      staticOnly: false,
      occupiedVehicleAhead: false,
      oppositeOccupiedVehicleAhead: false,
    };
  }

  private findOpenDetourSide(
    v: VehicleEntity,
    excludeVehicleId?: string | null,
    restrictToSameDirectionLanes = false
  ): { side: -1 | 1; offsetAngle: number; laneCenter?: { x: number; y: number } } | null {
    if (restrictToSameDirectionLanes) {
      const laneInfo = getSameDirectionLaneInfo(this.world.map, v.x, v.y, v.angle);
      if (laneInfo.onSameDirectionLane) {
        if (
          laneInfo.hasLeftLane &&
          laneInfo.leftLaneCenter &&
          this.isLaneClearForMerge(v, laneInfo.leftLaneCenter, v.angle, excludeVehicleId)
        ) {
          return { side: -1, offsetAngle: 0.55, laneCenter: laneInfo.leftLaneCenter };
        }
        if (
          laneInfo.hasRightLane &&
          laneInfo.rightLaneCenter &&
          this.isLaneClearForMerge(v, laneInfo.rightLaneCenter, v.angle, excludeVehicleId)
        ) {
          return { side: 1, offsetAngle: 0.55, laneCenter: laneInfo.rightLaneCenter };
        }
        return null;
      }
      if (
        laneInfo.hasLeftLane &&
        laneInfo.leftLaneCenter &&
        this.isLaneClearForMerge(v, laneInfo.leftLaneCenter, v.angle, excludeVehicleId)
      ) {
        return { side: -1, offsetAngle: 0.55, laneCenter: laneInfo.leftLaneCenter };
      }
    }

    const offsets = [0.55, 0.95, 1.3];
    for (const off of offsets) {
      const leftClear = !this.isPathBlocked(v, v.angle - off, 4.8, excludeVehicleId).blocked;
      const rightClear = !this.isPathBlocked(v, v.angle + off, 4.8, excludeVehicleId).blocked;
      if (leftClear && !rightClear) return { side: -1, offsetAngle: off };
      if (rightClear && !leftClear) return { side: 1, offsetAngle: off };
      if (leftClear && rightClear) {
        const side: -1 | 1 = (v.aiDriver?.avoidanceDir ?? 1) === -1 ? -1 : 1;
        return { side, offsetAngle: off };
      }
    }
    return null;
  }

  private applyReverseTurn(
    v: VehicleEntity,
    dt: number,
    maxSpd: number,
    dir: -1 | 1,
    excludeVehicleId?: string | null
  ): void {
    const backBlocked = this.isPathBlocked(v, v.angle + Math.PI, 2.5, excludeVehicleId).blocked;
    const revSpeed = backBlocked ? 0 : Math.min(maxSpd * 0.55, 7.5);
    const turnRate = VEHICLES[v.category].turnRate * 1.4;
    v.angle += dir * turnRate * dt;
    v.braking = false;
    v.throttleActive = false;
    v.vx = -Math.cos(v.angle) * revSpeed;
    v.vy = -Math.sin(v.angle) * revSpeed;
  }

  tryObstacleAvoidance(
    v: VehicleEntity,
    dt: number,
    maxSpd: number,
    excludeVehicleId: string | null | undefined,
    waitHonkBeforeAvoid: boolean
  ): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;

    if (ai.avoidanceMode === 'reverse' && (ai.avoidanceTimer ?? 0) > 0) {
      ai.avoidanceTimer = Math.max(0, (ai.avoidanceTimer ?? 0) - dt);
      const dir: -1 | 1 = ai.avoidanceDir ?? 1;
      this.applyReverseTurn(v, dt, maxSpd, dir, excludeVehicleId);
      if (ai.avoidanceTimer <= 0) {
        ai.avoidanceMode = 'none';
        ai.blockedTime = 0;
        ai.roadAlignTimer = 2.0;
      }
      return true;
    }

    if (ai.avoidanceMode === 'detour' && (ai.avoidanceTimer ?? 0) > 0) {
      ai.avoidanceTimer = Math.max(0, (ai.avoidanceTimer ?? 0) - dt);
      const dir: -1 | 1 = ai.avoidanceDir ?? 1;
      const baseAngle = ai.avoidanceBaseAngle ?? v.angle;
      let detourAngle = ai.avoidanceTargetAngle ?? v.angle + dir * 0.65;

      if (waitHonkBeforeAvoid && ai.avoidanceLaneX !== undefined && ai.avoidanceLaneY !== undefined) {
        const fx = Math.cos(baseAngle);
        const fy = Math.sin(baseAngle);
        const proj = (v.x - ai.avoidanceLaneX) * fx + (v.y - ai.avoidanceLaneY) * fy;
        const targetX = ai.avoidanceLaneX + fx * (proj + 4.5);
        const targetY = ai.avoidanceLaneY + fy * (proj + 4.5);
        detourAngle = Math.atan2(targetY - v.y, targetX - v.x);
      }

      if (
        ai.avoidanceTimer < 0.35 &&
        !this.isPathBlocked(v, baseAngle, 4.8, excludeVehicleId).blocked
      ) {
        this.steerTowards(v, baseAngle, Math.min(maxSpd, 10), dt);
        if (ai.avoidanceTimer <= 0) {
          ai.avoidanceMode = 'none';
          ai.avoidanceLaneX = undefined;
          ai.avoidanceLaneY = undefined;
          ai.blockedTime = 0;
          ai.roadAlignTimer = 2.0;
        }
        return true;
      }

      if (!this.isPathBlocked(v, detourAngle, 2.8, excludeVehicleId).blocked) {
        this.steerTowards(v, detourAngle, Math.min(maxSpd, 10), dt, 2.2);
        if (ai.avoidanceTimer <= 0) {
          ai.avoidanceMode = 'none';
          ai.avoidanceLaneX = undefined;
          ai.avoidanceLaneY = undefined;
          ai.blockedTime = 0;
          ai.roadAlignTimer = 2.0;
        }
        return true;
      }

      const nextDetour = this.findOpenDetourSide(v, excludeVehicleId, waitHonkBeforeAvoid);
      if (nextDetour) {
        ai.avoidanceDir = nextDetour.side;
        ai.avoidanceTargetAngle = v.angle + nextDetour.side * nextDetour.offsetAngle;
        ai.avoidanceLaneX = nextDetour.laneCenter?.x;
        ai.avoidanceLaneY = nextDetour.laneCenter?.y;
        this.steerTowards(v, ai.avoidanceTargetAngle, Math.min(maxSpd, 9), dt, 2.2);
      } else {
        ai.avoidanceMode = 'reverse';
        ai.avoidanceTimer = 0.9;
        ai.avoidanceDir = dir;
        ai.avoidanceLaneX = undefined;
        ai.avoidanceLaneY = undefined;
        this.applyReverseTurn(v, dt, maxSpd, dir, excludeVehicleId);
      }
      return true;
    }

    const check = this.isPathBlocked(v, v.angle, 5.5, excludeVehicleId);
    if (!check.blocked) {
      ai.blockedTime = 0;
      ai.avoidanceMode = 'none';
      ai.avoidanceLaneX = undefined;
      ai.avoidanceLaneY = undefined;
      return false;
    }

    ai.blockedTime = (ai.blockedTime ?? 0) + dt;

    if (waitHonkBeforeAvoid && check.occupiedVehicleAhead && !check.oppositeOccupiedVehicleAhead) {
      ai.state = 'blocked_honking';
      v.honking = ai.blockedTime < 1.2;
      v.braking = true;
      v.throttleActive = false;
      v.vx *= Math.max(0, 1 - 10 * dt);
      v.vy *= Math.max(0, 1 - 10 * dt);
      if (Math.hypot(v.vx, v.vy) < 0.25) {
        v.vx = 0;
        v.vy = 0;
      }
      return true;
    }

    if (waitHonkBeforeAvoid && check.oppositeOccupiedVehicleAhead) {
      const laneInfo = getSameDirectionLaneInfo(this.world.map, v.x, v.y, v.angle);
      let rightDetour: { side: 1; offsetAngle: number; laneCenter?: { x: number; y: number } } | null = null;
      if (
        laneInfo.hasRightLane &&
        laneInfo.rightLaneCenter &&
        this.isLaneClearForMerge(v, laneInfo.rightLaneCenter, v.angle, excludeVehicleId)
      ) {
        rightDetour = { side: 1, offsetAngle: 0.55, laneCenter: laneInfo.rightLaneCenter };
      } else {
        for (const off of [0.55, 0.95, 1.3]) {
          if (!this.isPathBlocked(v, v.angle + off, 4.8, excludeVehicleId).blocked) {
            rightDetour = { side: 1, offsetAngle: off };
            break;
          }
        }
      }
      if (rightDetour) {
        ai.avoidanceMode = 'detour';
        ai.avoidanceDir = 1;
        ai.avoidanceBaseAngle = v.angle;
        ai.avoidanceTargetAngle = v.angle + rightDetour.offsetAngle;
        ai.avoidanceLaneX = rightDetour.laneCenter?.x;
        ai.avoidanceLaneY = rightDetour.laneCenter?.y;
        ai.avoidanceTimer = 1.15;
        if (ai.state === 'blocked_honking') ai.state = 'patrol';
        this.steerTowards(v, ai.avoidanceTargetAngle, Math.min(maxSpd, 10), dt, 2.2);
        return true;
      }
    }

    if (waitHonkBeforeAvoid && !check.staticOnly && ai.blockedTime < 0.85) {
      ai.state = 'blocked_honking';
      v.honking = true;
      v.braking = true;
      v.vx *= Math.max(0, 1 - 7 * dt);
      v.vy *= Math.max(0, 1 - 7 * dt);
      return true;
    }

    const detour = this.findOpenDetourSide(v, excludeVehicleId, waitHonkBeforeAvoid);
    if (detour) {
      ai.avoidanceMode = 'detour';
      ai.avoidanceDir = detour.side;
      ai.avoidanceBaseAngle = v.angle;
      ai.avoidanceTargetAngle = v.angle + detour.side * detour.offsetAngle;
      ai.avoidanceLaneX = detour.laneCenter?.x;
      ai.avoidanceLaneY = detour.laneCenter?.y;
      ai.avoidanceTimer = 1.15;
      if (ai.state === 'blocked_honking') ai.state = 'patrol';
      this.steerTowards(v, ai.avoidanceTargetAngle, Math.min(maxSpd, 10), dt, 2.2);
    } else {
      const backLeftClear = !this.isPathBlocked(v, v.angle + Math.PI - 0.6, 3.5, excludeVehicleId).blocked;
      const backRightClear = !this.isPathBlocked(v, v.angle + Math.PI + 0.6, 3.5, excludeVehicleId).blocked;
      const dir: -1 | 1 = backLeftClear && !backRightClear ? -1 : 1;
      ai.avoidanceMode = 'reverse';
      ai.avoidanceDir = dir;
      ai.avoidanceLaneX = undefined;
      ai.avoidanceLaneY = undefined;
      ai.avoidanceTimer = 0.9;
      if (ai.state === 'blocked_honking') ai.state = 'patrol';
      this.applyReverseTurn(v, dt, maxSpd, dir, excludeVehicleId);
    }
    return true;
  }

  private alignVehicleToNearestRoad(v: VehicleEntity, dt: number, maxSpd: number): boolean {
    const ai = v.aiDriver;
    if (!ai) return false;
    const map = this.world.map;
    const tx = Math.floor(v.x / map.tileSize);
    const ty = Math.floor(v.y / map.tileSize);

    if (tx >= 0 && ty >= 0 && tx < map.width && ty < map.height) {
      const idx = ty * map.width + tx;
      if (map.tiles[idx] === TileType.ROAD && map.tunnelBlockers[idx] === 0) {
        const arrow = map.roadArrows[idx];
        if (arrow > 0) {
          const roadAngle = chooseNextDirectionAngle(arrow, v.angle, false, 0);
          if (Math.abs(angleDiff(roadAngle, v.angle)) > 0.12) {
            this.steerTowards(v, roadAngle, Math.min(maxSpd, 11), dt, 2.0);
            return true;
          }
        }
        ai.roadAlignTimer = 0;
        return false;
      }
    }

    let bestDist = Infinity;
    let bestRx = -1;
    let bestRy = -1;
    for (let r = 1; r <= 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const rx = tx + dx;
          const ry = ty + dy;
          if (rx < 1 || ry < 1 || rx >= map.width - 1 || ry >= map.height - 1) continue;
          const i = ry * map.width + rx;
          if (map.tiles[i] === TileType.ROAD && map.tunnelBlockers[i] === 0) {
            const cx = (rx + 0.5) * map.tileSize;
            const cy = (ry + 0.5) * map.tileSize;
            const d = Math.hypot(cx - v.x, cy - v.y);
            if (d < bestDist) {
              bestDist = d;
              bestRx = cx;
              bestRy = cy;
            }
          }
        }
      }
      if (bestRx >= 0) break;
    }

    if (bestRx >= 0) {
      const toRoadAngle = Math.atan2(bestRy - v.y, bestRx - v.x);
      this.steerTowards(v, toRoadAngle, Math.min(maxSpd, 11), dt, 2.2);
      return true;
    }

    ai.roadAlignTimer = 0;
    return false;
  }

  private updateSpecialVehicleFeatures(dt: number): void {
    const church = this.world.map.facilityZones.find((f) => f.kind === 'church');
    for (const v of this.world.vehicles.values()) {
      if (v.exploded) continue;
      // TVバン: 屋根上のパラボラアンテナが常に教会方向を指す
      if (v.category === 'tv_van' && church) {
        v.antennaAngle = Math.atan2(church.y - v.y, church.x - v.x);
      }

      const speed = Math.hypot(v.vx, v.vy);

      // バス: バス停ゾーン付近で停車/徐行中に待機歩行者が乗車
      if (v.category === 'bus' && speed < 2.5) {
        const atBusStop = this.world.map.facilityZones.some(
          (f) => f.kind === 'bus_stop' && Math.hypot(f.x - v.x, f.y - v.y) <= f.radius
        );
        if (atBusStop) {
          for (const ped of this.manager.pedestrians) {
            if (!ped.alive || ped.role !== 'civilian' || ped.downed) continue;
            if (Math.hypot(ped.x - v.x, ped.y - v.y) < 6.0) {
              v.passengersCount = (v.passengersCount ?? 0) + 1;
              ped.alive = false;
              break;
            }
          }
        }
      }

      // タクシー: プレイヤー運転で停車中 -> 一般NPC乗車、5秒停車で自動降車＆運賃加算
      if (v.category === 'taxi' && !v.isNpc && v.driverId) {
        if (speed < 1.5) {
          if ((v.passengersCount ?? 0) === 0) {
            for (const ped of this.manager.pedestrians) {
              if (!ped.alive || ped.role !== 'civilian' || ped.downed) continue;
              if (Math.hypot(ped.x - v.x, ped.y - v.y) < 5.0) {
                v.passengersCount = 1;
                v.taxiFareTimer = 5.0;
                ped.alive = false;
                break;
              }
            }
          } else {
            v.taxiFareTimer = (v.taxiFareTimer ?? 5.0) - dt;
            if (v.taxiFareTimer <= 0) {
              v.passengersCount = 0;
              v.taxiFareTimer = 0;
              this.world.rules.addActionPoints(v.driverId, 150);
            }
          }
        }
      }
    }
  }

  // --- エンジン側のNPC運転・行動AI制御コマンド群 ---

  private ensureAiDriver(vehicleId: string): VehicleEntity | null {
    const v = this.world.vehicles.get(vehicleId);
    if (!v || v.exploded) return null;
    if (!v.aiDriver) {
      v.isNpc = true;
      v.driverId = v.driverId ?? `npc_${v.id}`;
      v.aiDriver = {
        role: 'civilian',
        state: 'patrol',
        aggression: false,
        maxDriveSpeed: null,
        stayInCar: false,
        useCarWeapon: false,
        isAggressivePersonality: false,
        isDummyTraffic: true,
        stateTimer: 0,
        stopLineCooldown: 0,
        lastTileKey: '',
        threatSearch: 'none',
        threatReaction: 'none',
        crewDeployed: false,
        missionOrder: null,
      };
    }
    return v;
  }

  gotoAreaInCar(vehicleId: string, x: number, y: number): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.aiControlMode = 'physics';
    v.aiDriver.state = 'goto_area';
    v.aiDriver.missionOrder = 'goto_area';
    v.aiDriver.targetX = x;
    v.aiDriver.targetY = y;
  }

  followCarInCar(vehicleId: string, targetVehicleId: string): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.aiControlMode = 'physics';
    v.aiDriver.state = 'follow_car';
    v.aiDriver.missionOrder = 'follow_car';
    v.aiDriver.targetEntityId = targetVehicleId;
  }

  setCharToStayInCar(vehicleId: string, stay: boolean): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.aiDriver.stayInCar = stay;
  }

  setCharDriveAggression(vehicleId: string, aggression: boolean): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.aiDriver.aggression = aggression;
  }

  setCharMaxDriveSpeed(vehicleId: string, maxSpeed: number | null): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.aiDriver.maxDriveSpeed = maxSpeed;
  }

  setCharToUseCarWeapon(vehicleId: string, enable: boolean): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.aiDriver.useCarWeapon = enable;
  }

  makeCarADummy(vehicleId: string): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.isNpc = true;
    v.aiControlMode = 'dummy';
    v.aiDriver.state = 'patrol';
    v.aiDriver.missionOrder = null;
    v.aiDriver.aggression = false;
    v.aiDriver.isDummyTraffic = true;
  }

  makeCarDriveAway(vehicleId: string): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.aiDriver.state = 'panic_drive';
    v.aiDriver.missionOrder = 'drive_away';
    v.aiDriver.aggression = true;
  }

  giveDriverAndBrake(vehicleId: string): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.aiDriver.state = 'braking_stop';
    v.aiDriver.missionOrder = null;
  }

  setCarJammedAccelerator(vehicleId: string, jammed: boolean): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v) return;
    v.jammedAccelerator = jammed;
  }

  setCharThreatSearch(
    vehicleId: string,
    searchMode: ThreatSearchMode,
    reactionMode: ThreatReactionMode
  ): void {
    const v = this.ensureAiDriver(vehicleId);
    if (!v || !v.aiDriver) return;
    v.aiDriver.threatSearch = searchMode;
    v.aiDriver.threatReaction = reactionMode;
  }
}
