import { CRIME_SCORE_WEIGHTS, PLAYER_CONFIG, PLAYER_VISIBILITY_RADIUS, VEHICLES, VehicleCategory, WANTED_LEVELS, WeaponId } from '../constants';
import {
  BiomeSpawnConfig,
  GangZone,
  MapZone,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../../map/MapData';
import {
  computeVehicleObbContact,
  computeVehiclePedestrianImpactDamage,
  type PlayerEntity,
  type VehicleEntity,
  type WorldState,
} from '../WorldState';
import { KillCause } from '../rules/GameRules';
import { NpcPedestrianActor } from '../CharacterActor';
import { NpcDriverRole, NpcPedestrian, NpcPedRole, ThreatReactionMode, ThreatSearchMode } from './NpcTypes';
import {
  angleDiff,
  chooseNextDirectionAngle,
  findTrafficLightAt,
  getSameDirectionLaneInfo,
  getTrafficLightState,
  isTunnelBlockedForVehicle,
  shouldAvoidSidewalk,
  shouldStopAtSignalOrStopLine,
} from './RoadNavigation';

import {
  AMBULANCE_APPROACH_SLOW_DISTANCE,
  AMBULANCE_DUPLICATE_SUPPRESS_RADIUS,
  AMBULANCE_SPAWN_DIST,
  AMBULANCE_STOP_DISTANCE,
  DESPAWN_DISTANCE,
  EMERGENCY_OFFSCREEN_DESPAWN_DIST,
  EMERGENCY_SPAWN_DIST_DEFAULT,
  EMERGENCY_SPAWN_DIST_NEAR_FACILITY,
  FIREFIGHTER_SCENE_STAY_SEC,
  MAX_AMBIENT_PEDS,
  MAX_TRAFFIC_NPCS,
  PARAMEDIC_REVIVE_INTERVAL_SEC,
  PARAMEDIC_REVIVE_SUCCESS_RATE,
  PED_DESPAWN_DISTANCE,
  PED_SPAWN_MAX_DIST,
  PED_WALK_SPEED,
  PEDESTRIAN_CORPSE_DURATION_SEC,
  POLICE_DESPAWN_DISTANCE,
  POLICE_RETURN_VEHICLE_MAX_DIST,
  SPAWN_MAX_DIST,
  SPAWN_MIN_DIST,
} from '../config/npcConfig';

export { PEDESTRIAN_CORPSE_DURATION_SEC };

export class NpcVehicleManager {
  readonly pedestrians: NpcPedestrian[] = [];
  policeSpottingPlayer = new Map<string, boolean>();
  private gangRespect = new Map<string, number>(); // key: `${playerId}:${gangId}` -> -100..100
  private seq = 1;
  private spawnTimer = 0;
  private spawnCycleCount = 0;
  private busSpawnTimer = 0;
  private emergencyCooldown = 0;
  private roadblockSpawnedForLevel = new Map<string, number>();

  constructor(private readonly world: WorldState) {}

  spawnPedestrian(
    role: NpcPedRole,
    x: number,
    y: number,
    gangId?: string,
    weaponId: WeaponId = 'fist'
  ): NpcPedestrian {
    const seqNum = this.seq++;
    const ped = new NpcPedestrianActor({
      id: `ped_${seqNum}`,
      numericId: 30000 + (seqNum % 29000),
      role,
      state: 'walk',
      x,
      y,
      z: this.world.getGroundElevationAt(x, y),
      angle: ((seqNum * 0.7) % (Math.PI * 2)),
      weaponId,
      gangId,
    });
    this.pedestrians.push(ped);
    return ped;
  }

  /**
   * NPC歩行者にダメージを与え、HPが0以下になったら倒れた状態(dead)にする。
   */
  damagePedestrian(ped: NpcPedestrian, amount: number, attackerId: string | null = null): void {
    if (!ped.alive || ped.state === 'dead') return;
    if (ped.applyDamage(amount, attackerId) === 0) return;
    if (ped.hp <= 0) {
      this.killPedestrian(ped);
      if (attackerId && this.world.players.has(attackerId) && this.world.rules.config.copsEnabled) {
        let score: number = CRIME_SCORE_WEIGHTS.civilianKill;
        if (ped.role === 'cop') score = CRIME_SCORE_WEIGHTS.copKill;
        else if (ped.role === 'swat_trooper') score = CRIME_SCORE_WEIGHTS.swatKill;
        else if (ped.role === 'agent') score = CRIME_SCORE_WEIGHTS.agentKill;
        else if (ped.role === 'soldier') score = CRIME_SCORE_WEIGHTS.militaryKill;
        this.world.addCrimeScore(attackerId, score);
      }
    } else if (
      attackerId &&
      ped.state !== 'combat' &&
      (ped.role === 'cop' ||
        ped.role === 'swat_trooper' ||
        ped.role === 'agent' ||
        ped.role === 'soldier' ||
        ped.role === 'gang_member')
    ) {
      ped.state = 'retaliate';
      ped.targetId = attackerId;
    }
  }

  /**
   * NPC歩行者を倒れた状態(dead)にし、一定時間後に消滅させるタイマーを設定する。
   */
  killPedestrian(ped: NpcPedestrian, corpseDurationSec = PEDESTRIAN_CORPSE_DURATION_SEC): void {
    if (ped.state === 'dead') return;
    ped.hp = 0;
    ped.alive = false;
    ped.downed = true;
    ped.state = 'dead';
    ped.vx = 0;
    ped.vy = 0;
    ped.timer = corpseDurationSec;
  }

  getRespect(playerId: string, gangId: string): number {
    return this.gangRespect.get(`${playerId}:${gangId}`) ?? 0;
  }

  setRespect(playerId: string, gangId: string, value: number): void {
    this.gangRespect.set(`${playerId}:${gangId}`, Math.max(-100, Math.min(100, value)));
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

  /**
   * 座標が属する MAP_ZONE を取得する。
   */
  getMapZoneAt(x: number, y: number): MapZone | null {
    for (const z of this.world.map.mapZones) {
      if (x >= z.rect.x && x < z.rect.x + z.rect.w && y >= z.rect.y && y < z.rect.y + z.rect.h) {
        return z;
      }
    }
    return this.world.map.mapZones[0] ?? null;
  }

  getGangZoneAt(x: number, y: number): GangZone | null {
    for (const gz of this.world.map.gangZones) {
      if (x >= gz.rect.x && x < gz.rect.x + gz.rect.w && y >= gz.rect.y && y < gz.rect.y + gz.rect.h) {
        return gz;
      }
    }
    return null;
  }

  /**
   * MAP_ZONE の車種比率からスポーンする車両カテゴリを抽選する。
   */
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

  /**
   * MAP_ZONE の密度パラメータ (0〜1000) に応じた1サイクルあたりの生成試行回数を返す。
   * 0なら0回、1000なら maxPerCycle 回（車両2台 / NPC3人）、500なら車両1台 / NPC約1〜2人となる。
   */
  getSpawnAttemptsForCycle(density: number, maxPerCycle: number, cycleIndex: number): number {
    const clamped = Math.max(0, Math.min(1000, density));
    if (clamped === 0) return 0;
    const exact = (clamped * maxPerCycle) / 1000;
    return Math.floor((cycleIndex + 1) * exact) - Math.floor(cycleIndex * exact);
  }

  /**
   * MAP_ZONE の1000分率指定から歩行者NPCのロールを抽選する。
   * 特殊ロール合計を1000から引いた残余が一般市民（civilian / ダミーペッド）に割り当てられる。
   */
  pickPedRoleForZone(zone: MapZone | null, roll: number): NpcPedRole {
    if (!zone) return 'civilian';
    const muggers = Math.max(0, zone.mugger_ratio);
    const carthiefs = Math.max(0, zone.carthief_ratio);
    const elvis = Math.max(0, zone.elvis_ratio);
    const gangChars = Math.max(0, zone.gang_char_ratio);
    const policePeds = Math.max(0, zone.police_ped_ratio);
    const specialSum = muggers + carthiefs + elvis + gangChars + policePeds;
    const total = Math.max(1000, specialSum);

    const normalizedRoll = ((roll % 1) + 1) % 1;
    let r = normalizedRoll * total;

    if (r < muggers) return 'mugger';
    r -= muggers;
    if (r < carthiefs) return 'car_thief';
    r -= carthiefs;
    if (r < elvis) return 'elvis';
    r -= elvis;
    if (r < gangChars) return 'gang_member';
    r -= gangChars;
    if (r < policePeds) return 'cop';
    return 'civilian';
  }

  /**
   * NPC車両をスポーンさせ、デフォルトの AI ドライバーを設定する。
   */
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

    const gz = category === 'gang_car' ? this.getGangZoneAt(x, y) : null;
    v.gangId = gz?.id;

    v.aiDriver = {
      role,
      state: isPoliceRole ? 'pursuing' : 'patrol',
      aggression: isPoliceRole,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: (this.seq % 5) === 0,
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

    this.seq++;
    return v;
  }

  /**
   * 車両に適用される実効最高速度（AI補正・ドライバー上限速度を考慮）。
   */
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

  /**
   * 発砲音・爆発などの危険イベントを周囲のNPC車両・歩行者へ通知する。
   */
  notifyDangerEvent(x: number, y: number, kind: 'gunshot' | 'explosion' | 'fire', sourceId?: string | null): void {
    const radius = kind === 'explosion' ? 32 : 22;
    for (const v of this.world.vehicles.values()) {
      if (!v.isNpc || v.exploded || !v.aiDriver || !v.driverId) continue;
      if (v.aiDriver.stayInCar) continue;
      const dist = Math.hypot(v.x - x, v.y - y);
      if (dist > radius) continue;

      if (v.aiDriver.role === 'gang') {
        v.aiControlMode = 'physics';
        this.ejectDriverAsPedestrian(v, 'combat', sourceId ?? null);
      } else if (
        v.aiDriver.role === 'civilian' ||
        v.aiDriver.role === 'taxi_driver' ||
        v.aiDriver.role === 'tv_crew' ||
        v.aiDriver.role === 'bus_driver'
      ) {
        v.aiControlMode = 'physics';
        v.aiDriver.aggression = true;
        // 半数は暴走逃走、半数は降車して徒歩逃走
        if ((this.seq++ % 2) === 0) {
          v.aiDriver.state = 'panic_drive';
          v.aiDriver.stateTimer = 5.0;
        } else {
          this.ejectDriverAsPedestrian(v, 'flee', sourceId ?? null);
        }
      }
    }

    // 火災・爆発なら消防車をディスパッチ
    if ((kind === 'explosion' || kind === 'fire') && this.emergencyCooldown <= 0) {
      this.dispatchEmergencyVehicle('firetruck', x, y);
      this.emergencyCooldown = 4.0;
    }
  }

  /**
   * 車両強奪時のドライバー排出処理。警察車両を含め2秒間気絶(knockdown)状態にする。
   */
  private ejectDriverForCarjack(
    v: VehicleEntity,
    _thiefId: string,
    retaliateTargetId: string | null
  ): NpcPedestrian | null {
    const ped = this.ejectDriverAsPedestrian(v, 'knockdown', retaliateTargetId);
    if (ped) {
      ped.downed = true;
      ped.timer = 2.0; // 2秒間気絶後に起き上がって行動開始
      ped.state = 'knockdown';
      ped.targetId = retaliateTargetId;
      ped.fleeOriginX = v.x;
      ped.fleeOriginY = v.y;
    }
    return ped;
  }

  /**
   * プレイヤー等によるカージャック（強奪）時の元のドライバー排出処理。
   * 警察車両を含め2秒間気絶した後、元の役割に応じた行動へ移行する。
   */
  handleCarjack(v: VehicleEntity, thiefId: string): void {
    if (!v.aiDriver) return;
    this.ejectDriverForCarjack(v, thiefId, thiefId);
    v.isNpc = false;
    v.aiDriver = undefined;
    v.aiControlMode = 'physics';
    v.honking = false;
  }

  /**
   * 車両が爆発して黒焦げになる際、乗車していたNPC（運転手・乗客）を死亡状態にする。
   */
  handleVehicleExploded(v: VehicleEntity): void {
    if (v.driverId && !this.world.players.has(v.driverId)) {
      const ped = this.ejectDriverAsPedestrian(v, 'walk', null);
      if (ped) {
        ped.x = v.x;
        ped.y = v.y;
        ped.isCharred = true;
        this.killPedestrian(ped);
      }
    }
    if (v.passengersCount && v.passengersCount > 0) {
      const count = Math.min(v.passengersCount, 8);
      for (let i = 0; i < count; i++) {
        const ped = this.spawnPedestrian('civilian', v.x, v.y);
        ped.sourceVehicleId = v.id;
        ped.isCharred = true;
        this.killPedestrian(ped);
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

  private ejectDriverAsPedestrian(
    v: VehicleEntity,
    state: NpcPedestrian['state'],
    targetId: string | null
  ): NpcPedestrian | null {
    if (!v.driverId) return null;
    const role = v.aiDriver?.role ?? 'civilian';
    const pedRole =
      role === 'gang'
        ? 'gang_member'
        : role === 'police'
        ? 'cop'
        : role === 'swat'
        ? 'swat_trooper'
        : role === 'agent'
        ? 'agent'
        : role === 'military'
        ? 'soldier'
        : role === 'paramedic'
        ? 'paramedic'
        : role === 'firefighter'
        ? 'firefighter'
        : 'civilian';

    const sideX = v.x + Math.cos(v.angle + Math.PI / 2) * 2.0;
    const sideY = v.y + Math.sin(v.angle + Math.PI / 2) * 2.0;
    const seqNum = this.seq++;
    const ped = new NpcPedestrianActor({
      id: `driver_${v.id}_${seqNum}`,
      numericId: 30000 + (seqNum % 29000),
      role: pedRole,
      state,
      x: sideX,
      y: sideY,
      z: this.world.getGroundElevationAt(sideX, sideY),
      angle: v.angle + Math.PI / 2,
      timer: state === 'flee' ? 6.0 : 4.0,
      weaponId: pedRole === 'gang_member' ? 'pistol' : 'fist',
      gangId: v.gangId,
      sourceVehicleId: v.id,
      targetId,
      fleeOriginX: v.x,
      fleeOriginY: v.y,
    });
    this.pedestrians.push(ped);
    v.driverId = null;
    v.isNpc = false;
    return ped;
  }

  step(dt: number): void {
    this.spawnTimer -= dt;
    this.busSpawnTimer -= dt;
    if (this.emergencyCooldown > 0) this.emergencyCooldown -= dt;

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

    // 5. 歩行者・降車隊員・カーシーフの更新 & 車両との衝突判定
    this.updatePedestrians(dt);
    this.checkVehiclePedestrianCollisions();
  }

  private checkVehiclePedestrianCollisions(): void {
    for (const ped of this.pedestrians) {
      if (!ped.alive) continue;
      for (const v of this.world.vehicles.values()) {
        if (v.category === 'train') continue;
        if (ped.sourceVehicleId === v.id) continue;
        const contact = computeVehicleObbContact(ped.x, ped.y, 0.4, v);
        if (!contact.hit) continue;

        // 停止中を含む車両の車体内へすり抜けないよう外周へ押し出す
        const pushX = ped.x + contact.nx * contact.penetration;
        const pushY = ped.y + contact.ny * contact.penetration;
        if (!this.world.isPointBlocked(pushX, pushY, 0.4)) {
          ped.x = pushX;
          ped.y = pushY;
        }

        if ((ped.vehicleRamCooldown ?? 0) > 0) continue;
        const dmg = computeVehiclePedestrianImpactDamage(v, contact.damageNx, contact.damageNy, ped.downed);
        if (dmg <= 0) continue;

        ped.vehicleRamCooldown = 0.45;
        const kbX = ped.x + contact.nx * 0.5;
        const kbY = ped.y + contact.ny * 0.5;
        if (!this.world.isPointBlocked(kbX, kbY, 0.4)) {
          ped.x = kbX;
          ped.y = kbY;
        }
        v.tireCoat = 2; // 血痕付着
        this.damagePedestrian(ped, dmg, v.driverId);
        this.world.recentVehicleRunOvers.push({ x: ped.x, y: ped.y, speed: Math.hypot(v.vx, v.vy) });

        if (ped.hp <= 0 && this.emergencyCooldown <= 0 && !this.hasActiveAmbulanceResponseAt(ped.x, ped.y)) {
          this.dispatchEmergencyVehicle('ambulance', ped.x, ped.y);
          this.emergencyCooldown = 4.0;
        }
      }
    }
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
        if (minDist >= POLICE_DESPAWN_DISTANCE && this.isOutsideAllPlayersVisibility(v.x, v.y)) {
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
    const anchor = players[this.seq % players.length];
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
        const seed = this.seq + vIdx * 17 + attempt;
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
        if (!this.isOutsideAllPlayersVisibility(sx, sy)) continue;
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
    let currentPeds = this.pedestrians.filter((p) => p.alive).length;

    for (let pIdx = 0; pIdx < pedAttempts && currentPeds < MAX_AMBIENT_PEDS && currentPeds < maxZonePeds; pIdx++) {
      for (let attempt = 0; attempt < 16; attempt++) {
        const seed = this.seq + pIdx * 23 + attempt + 5;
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
        if (!this.isOutsideAllPlayersVisibility(sx, sy)) continue;
        const role = this.pickPedRoleForZone(effectiveZone, ((seed * 0.29) % 1));
        const gz = role === 'gang_member' ? this.getGangZoneAt(sx, sy) : null;
        const weapon: WeaponId = role === 'cop' || role === 'gang_member' ? 'pistol' : 'fist';
        const ped = this.spawnPedestrian(role, sx, sy, gz?.id ?? effectiveZone?.gangId, weapon);
        ped.angle = this.pickSidewalkWalkAngle(tx, ty, seed);
        currentPeds++;
        break;
      }
    }
  }

  private isOutsideAllPlayersVisibility(x: number, y: number): boolean {
    return this.world.isOutsideAllPlayersVisibility(x, y);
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
              if (!this.isOutsideAllPlayersVisibility(sx, sy)) continue;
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
      this.ejectDriverAsPedestrian(v, 'flee', null);
      return;
    }

    // 衝突直後の反作用中は物理慣性による押し出し移動を優先する
    if ((v.collisionRecoilTimer ?? 0) > 0 && ai.avoidanceMode !== 'reverse') {
      v.throttleActive = false;
      v.braking = false;
      return;
    }

    // 追跡・ロードブロック中の警察車両は updatePoliceAndMilitary() が一元制御する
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
        // 減速圏内で進路が塞がれている、または現場付近で一定時間以上近づけない場合は周囲を往復せずその場で停車・展開する
        if ((distToTarget < AMBULANCE_APPROACH_SLOW_DISTANCE && blockedToTarget) || ai.emergencyApproachTimer >= 1.8) {
          shouldDeployHere = true;
        } else if (distToTarget < AMBULANCE_APPROACH_SLOW_DISTANCE) {
          // 負傷者へ突っ込まないよう手前から減速する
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
              const med = this.spawnPedestrian(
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
              const fm = this.spawnPedestrian(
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
          const deployedCrew = this.pedestrians.filter(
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
          const respect = this.getRespect(p.id, gz.id);
          if (respect < -20 && Math.hypot(p.x - v.x, p.y - v.y) < 18) {
            const weaponId: WeaponId =
              respect <= -75 ? gz.weapons.hate : respect <= -45 ? gz.weapons.angry : gz.weapons.basic;
            v.braking = true;
            v.vx = 0;
            v.vy = 0;
            const gm = this.ejectDriverAsPedestrian(v, 'combat', p.id);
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
        const remainingDeployed = this.pedestrians.some(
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

      // 左側通行維持・一番左レーン優先利用:
      // 対向車線にいる場合、または通常NPC車両で単一方向道路区間の左隣に空いた同方向レーンがある場合は左レーンへ寄せる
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
          const nextAngle = chooseNextDirectionAngle(arrow, v.angle, tl !== null, ((this.seq * 37 + tx * 13 + ty * 7) % 100) / 100);
          const isTurn = Math.abs(angleDiff(nextAngle, v.angle)) > 0.25;
          const fwdDotCenter = (v.x - tileCenterX) * Math.cos(v.angle) + (v.y - tileCenterY) * Math.sin(v.angle);
          if (!isTurn || fwdDotCenter >= -0.15) {
            ai.lastTileKey = tileKey;
            if (isTurn) {
              if (v.aiControlMode === 'dummy') {
                v.angle = nextAngle; // ダミーモードは交差点中心付近で鋭角旋回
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

  /**
   * 手配度 Lv.1〜Lv.6 に応じた法執行・軍隊車両 AI の更新。
   */
  updatePoliceAndMilitary(dt: number): void {
    if (!this.world.rules.config.copsEnabled) return;

    for (const p of this.world.players.values()) {
      if (!p.alive || p.wantedLevel <= 0) {
        this.policeSpottingPlayer.set(p.id, false);
        this.roadblockSpawnedForLevel.delete(p.id);
        continue;
      }
      const wlSpec = WANTED_LEVELS[Math.min(WANTED_LEVELS.length - 1, p.wantedLevel - 1)];

      // Lv.5 以上 (replacesPolice=true) なら旧パトカー・SWAT を置換のため撤去（巡回・ロードブロックも含む）
      if (wlSpec.replacesPolice) {
        for (const [vid, v] of this.world.vehicles.entries()) {
          if (v.isPoliceNpc && (!v.policeTargetId || v.policeTargetId === p.id)) {
            const allowed = wlSpec.deployVehicles.includes(v.category);
            if (!allowed) {
              this.world.vehicles.delete(vid);
            }
          }
        }
      }

      const activeForPlayer = Array.from(this.world.vehicles.values()).filter(
        (v) => v.isPoliceNpc && !v.isRoadblock && !v.exploded && v.policeTargetId === p.id
      );

      // 付近に未割り当て・未降車の適合巡回パトカーがいれば新規スポーンせず追跡へ転用する
      if (activeForPlayer.length < wlSpec.maxPoliceCars) {
        for (const v of this.world.vehicles.values()) {
          if (activeForPlayer.length >= wlSpec.maxPoliceCars) break;
          if (
            v.isPoliceNpc &&
            !v.isRoadblock &&
            !v.exploded &&
            !v.policeTargetId &&
            !v.aiDriver?.crewDeployed &&
            wlSpec.deployVehicles.includes(v.category) &&
            Math.hypot(v.x - p.x, v.y - p.y) < POLICE_DESPAWN_DISTANCE
          ) {
            v.policeTargetId = p.id;
            v.sirenActive = v.category !== 'tank';
            if (v.aiDriver) {
              v.aiDriver.targetEntityId = p.id;
              v.aiDriver.state = 'pursuing';
            }
            activeForPlayer.push(v);
          }
        }
      }

      // プレイヤー周囲の非ロードブロック警察車両総数（降車済みで近くに残っている車両も含む）が上限未満か確認
      const nearbyPoliceCount = Array.from(this.world.vehicles.values()).filter(
        (v) =>
          v.isPoliceNpc &&
          !v.isRoadblock &&
          !v.exploded &&
          (!v.policeTargetId || v.policeTargetId === p.id) &&
          Math.hypot(v.x - p.x, v.y - p.y) < POLICE_DESPAWN_DISTANCE
      ).length;

      // Police Station Zone 付近では出現距離を短縮しつつ全プレイヤー可視範囲外にスポーン
      const nearStation = this.world.map.facilityZones.some(
        (f) => f.kind === 'police_station' && Math.hypot(f.x - p.x, f.y - p.y) <= f.radius
      );
      const spawnRadius = nearStation ? PLAYER_VISIBILITY_RADIUS + 2 : PLAYER_VISIBILITY_RADIUS + 6;

      if (activeForPlayer.length < wlSpec.maxPoliceCars && nearbyPoliceCount < wlSpec.maxPoliceCars) {
        const pSpd = Math.hypot(p.vx, p.vy);
        // 2台目以降や高速逃走時はプレイヤーの進行方向前方からの迎撃スポーンを優先
        const baseAngle =
          activeForPlayer.length >= 1 && pSpd > 2.0
            ? Math.atan2(p.vy, p.vx)
            : (this.world.elapsedSec + activeForPlayer.length) % (Math.PI * 2);
        for (let aStep = 0; aStep < 8; aStep++) {
          const offset = aStep === 0 ? 0 : (aStep % 2 === 1 ? 1 : -1) * Math.ceil(aStep / 2) * (Math.PI / 4);
          const angle = baseAngle + offset;
          const sx = Math.max(8, Math.min(this.world.map.width * this.world.map.tileSize - 8, p.x + Math.cos(angle) * spawnRadius));
          const sy = Math.max(8, Math.min(this.world.map.height * this.world.map.tileSize - 8, p.y + Math.sin(angle) * spawnRadius));
          if (!this.isOutsideAllPlayersVisibility(sx, sy)) continue;
          const pool = wlSpec.deployVehicles;
          let copCat: VehicleCategory;
          if (pool.includes('police') && pool.includes('swat')) {
            const currentPolice = activeForPlayer.filter((v) => v.category === 'police').length;
            const currentSwat = activeForPlayer.filter((v) => v.category === 'swat').length;
            copCat = currentPolice < 2 ? 'police' : currentSwat < 1 ? 'swat' : 'police';
          } else {
            copCat = pool[activeForPlayer.length % pool.length];
          }
          const role: NpcDriverRole =
            p.wantedLevel >= 6
              ? 'military'
              : p.wantedLevel === 5
              ? 'agent'
              : copCat === 'swat'
              ? 'swat'
              : 'police';
          const copCar = this.spawnNpcVehicle(copCat, sx, sy, angle + Math.PI, role);
          copCar.isPoliceNpc = true;
          copCar.policeTargetId = p.id;
          copCar.sirenActive = copCat !== 'tank';
          copCar.aiDriver!.targetEntityId = p.id;
          copCar.aiDriver!.state = 'pursuing';
          break;
        }
      }

      // Lv.3+ でロードブロック展開（道路上限定・車線数に応じた台数配置 + 警官/エージェント配置）
      if (wlSpec.hasRoadblock && this.roadblockSpawnedForLevel.get(p.id) !== p.wantedLevel) {
        const rbCat: VehicleCategory =
          p.wantedLevel >= 6 ? 'tank' : p.wantedLevel === 5 ? 'agent_car' : 'police';
        const rbRole: NpcDriverRole =
          p.wantedLevel >= 6 ? 'military' : p.wantedLevel === 5 ? 'agent' : 'police';
        const pSpd = Math.hypot(p.vx, p.vy);
        const dirAngle = pSpd > 1.0 ? Math.atan2(p.vy, p.vx) : p.angle;
        const placement = this.resolveRoadblockPlacement(p, dirAngle);

        if (placement) {
          this.roadblockSpawnedForLevel.set(p.id, p.wantedLevel);
          for (const pos of placement.vehiclePositions) {
            const rb = this.spawnNpcVehicle(rbCat, pos.x, pos.y, placement.rbAngle, rbRole);
            rb.isPoliceNpc = true;
            rb.isRoadblock = true;
            rb.policeTargetId = p.id;
            rb.aiDriver!.state = 'braking_stop';
            rb.aiDriver!.useCarWeapon = rbCat === 'tank';
            rb.aiDriver!.stayInCar = true;
          }

          // ロードブロック防衛人員（警官 / エージェント）を道路・歩道上のみに配置
          if (p.wantedLevel >= 3 && p.wantedLevel <= 5) {
            const pedRole: NpcPedRole = p.wantedLevel === 5 ? 'agent' : 'cop';
            const pedOffsets = placement.vehiclePositions.slice(0, 2);
            const fwdX = Math.cos(dirAngle);
            const fwdY = Math.sin(dirAngle);
            pedOffsets.forEach((vPos, idx) => {
              const px = vPos.x + fwdX * 2.4;
              const py = vPos.y + fwdY * 2.4;
              const ptx = Math.floor(px / this.world.map.tileSize);
              const pty = Math.floor(py / this.world.map.tileSize);
              if (!this.isRoadblockPedTile(ptx, pty)) return;
              if (!this.isOutsideAllPlayersVisibility(px, py)) return;
              const weapon: WeaponId =
                pedRole === 'agent' ? (idx === 0 ? 'shotgun' : 'silenced_smg') : 'pistol';
              const ped = this.spawnPedestrian(pedRole, px, py, undefined, weapon);
              ped.state = 'combat';
              ped.targetId = p.id;
            });
          }
        }
      }

      // Lv.6 軍隊フェーズ: 全プレイヤー可視範囲外から軍人歩兵を展開して包囲網を敷く
      if (p.wantedLevel >= 6) {
        const nearbySoldiers = this.pedestrians.filter(
          (ped) => ped.alive && ped.role === 'soldier' && ped.targetId === p.id
        );
        if (nearbySoldiers.length < 6) {
          const sAngle = (this.world.elapsedSec * 2 + nearbySoldiers.length * 1.1) % (Math.PI * 2);
          const sx = Math.max(8, Math.min(this.world.map.width * this.world.map.tileSize - 8, p.x + Math.cos(sAngle) * (PLAYER_VISIBILITY_RADIUS + 2)));
          const sy = Math.max(8, Math.min(this.world.map.height * this.world.map.tileSize - 8, p.y + Math.sin(sAngle) * (PLAYER_VISIBILITY_RADIUS + 2)));
          if (this.isOutsideAllPlayersVisibility(sx, sy)) {
            const soldier = this.spawnPedestrian('soldier', sx, sy, undefined, 'smg');
            soldier.state = 'combat';
            soldier.targetId = p.id;
          }
        }
      }
    }

    // プレイヤーごとの追跡車両一覧（戦術役割分担用）
    const pursuersByTarget = new Map<string, VehicleEntity[]>();
    for (const v of this.world.vehicles.values()) {
      if (!v.isPoliceNpc || v.exploded || v.isRoadblock || !v.policeTargetId) continue;
      const list = pursuersByTarget.get(v.policeTargetId) ?? [];
      list.push(v);
      pursuersByTarget.set(v.policeTargetId, list);
    }

    // 警察・軍隊車両の追跡・展開処理
    const spottedSet = new Set<string>();
    for (const v of this.world.vehicles.values()) {
      if (!v.isPoliceNpc || v.exploded || !v.policeTargetId) continue;
      const target = this.world.players.get(v.policeTargetId);
      if (!target || !target.alive || target.wantedLevel <= 0) {
        v.policeTargetId = null;
        if (v.aiDriver && !v.aiDriver.crewDeployed && !v.isRoadblock) {
          v.aiDriver.state = 'patrol';
          v.aiDriver.targetEntityId = null;
          v.sirenActive = false;
        }
        continue;
      }

      const dx = target.x - v.x;
      const dy = target.y - v.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 40 && (dist < 14 || this.hasLineOfSight(v.x, v.y, target.x, target.y))) {
        spottedSet.add(target.id);
      }

      // ロードブロック戦車の主砲攻撃
      if (v.isRoadblock) {
        v.vx = 0;
        v.vy = 0;
        if (v.category === 'tank' && dist < 32 && v.vehicleFireCooldown <= 0) {
          v.turretAngle = Math.atan2(dy, dx);
          v.vehicleFireCooldown = 2.5;
          this.world.damagePlayer(target.id, 35, null, KillCause.SUICIDE_OR_COP);
        }
        v.vehicleFireCooldown = Math.max(0, v.vehicleFireCooldown - dt);
        continue;
      }

      // 進入不可エリア（建物・水・線路等）にプレイヤーがいる場合、無理に突っ込まず公道上で待機監視
      const targetInRestricted = this.isRestrictedArea(target.x, target.y);
      if (targetInRestricted) {
        const aheadX = v.x + Math.cos(v.angle) * this.world.map.tileSize * 0.9;
        const aheadY = v.y + Math.sin(v.angle) * this.world.map.tileSize * 0.9;
        if (dist < 14 || this.isRestrictedArea(aheadX, aheadY)) {
          v.vx = 0;
          v.vy = 0;
          v.braking = true;
          v.skidding = false;
          if (v.aiDriver) v.aiDriver.state = 'braking_stop';
          continue;
        }
      } else if (v.aiDriver && v.aiDriver.state === 'braking_stop' && !v.aiDriver.crewDeployed) {
        // プレイヤーが公道へ戻ったら即座に追撃再開
        v.aiDriver.state = 'pursuing';
      }

      const targetSpeed = Math.hypot(target.vx, target.vy);

      // 既に降車済みの車両は無人で追跡せず停止し、振り切られたらターゲットを解放する
      if (v.aiDriver?.crewDeployed) {
        v.vx = 0;
        v.vy = 0;
        v.braking = true;
        v.skidding = false;
        v.aiDriver.state = 'braking_stop';
        if (dist > 16 && targetSpeed >= 2.5) {
          v.policeTargetId = null;
        }
        continue;
      }

      // プレイヤー停止・低速時または徒歩で至近距離に詰めたら急制動して部隊降車
      if (dist < 7.5 && (targetSpeed < 2.5 || target.vehicleId === null)) {
        v.vx = 0;
        v.vy = 0;
        v.braking = true;
        v.skidding = false;
        if (v.aiDriver && !v.aiDriver.crewDeployed) {
          v.aiDriver.crewDeployed = true;
          v.aiDriver.state = 'braking_stop';
          if (v.category === 'police') {
            // 左右両側のドアから警官2名（Lv.1は1〜2名）降車
            const count = target.wantedLevel === 1 ? 1 : 2;
            const sides = [1, -1];
            for (let k = 0; k < count; k++) {
              const side = sides[k % 2];
              const sx = v.x + Math.cos(v.angle + (Math.PI / 2) * side) * 1.8;
              const sy = v.y + Math.sin(v.angle + (Math.PI / 2) * side) * 1.8;
              const ped = this.spawnPedestrian('cop', sx, sy, undefined, 'pistol');
              ped.sourceVehicleId = v.id;
              ped.state = target.vehicleId ? 'arrest' : 'combat';
              ped.targetId = target.id;
            }
          } else if (v.category === 'swat') {
            // 4名が車両向きに応じた車外側面から一列縦隊を形成しながら一斉降車（1名引きずり降ろし + 3名一斉射撃）
            const sideAngle = v.angle + Math.PI / 2;
            const sideOffsetX = Math.cos(sideAngle) * 1.8;
            const sideOffsetY = Math.sin(sideAngle) * 1.8;
            for (let k = 0; k < 4; k++) {
              const sx = v.x + sideOffsetX - Math.cos(v.angle) * (k * 1.1);
              const sy = v.y + sideOffsetY - Math.sin(v.angle) * (k * 1.1);
              const ped = this.spawnPedestrian('swat_trooper', sx, sy, undefined, 'smg');
              ped.sourceVehicleId = v.id;
              ped.state = k === 0 ? 'arrest' : 'combat';
              ped.targetId = target.id;
            }
          } else if (v.category === 'agent_car') {
            // ショットガン1名 + 消音SMG1名が降車
            for (let k = 0; k < 2; k++) {
              const side = k === 0 ? 1 : -1;
              const sx = v.x + Math.cos(v.angle + (Math.PI / 2) * side) * 1.8;
              const sy = v.y + Math.sin(v.angle + (Math.PI / 2) * side) * 1.8;
              const ped = this.spawnPedestrian(
                'agent',
                sx,
                sy,
                undefined,
                k === 0 ? 'shotgun' : 'silenced_smg'
              );
              ped.sourceVehicleId = v.id;
              ped.state = 'combat';
              ped.targetId = target.id;
            }
          }
        }
        continue;
      }

      if (v.aiDriver && v.aiDriver.state !== 'pursuing') {
        v.aiDriver.state = 'pursuing';
      }

      // 複数台による追撃戦術の役割分担（プレイヤー進行方向に対する相対位置で前方迎撃役を決定）
      const squad = pursuersByTarget.get(target.id) ?? [v];
      const pHeading = targetSpeed > 2.5 ? Math.atan2(target.vy, target.vx) : target.angle;
      const pDirX = Math.cos(pHeading);
      const pDirY = Math.sin(pHeading);
      let interceptorId: string | null = null;
      if (squad.length >= 2) {
        let bestProj = -Infinity;
        for (const member of squad) {
          if (member.aiDriver?.crewDeployed) continue;
          const proj = (member.x - target.x) * pDirX + (member.y - target.y) * pDirY;
          if (proj > bestProj) {
            bestProj = proj;
            interceptorId = member.id;
          }
        }
      }
      const isInterceptor = interceptorId === v.id;
      const forwardProj = (v.x - target.x) * pDirX + (v.y - target.y) * pDirY;
      const lateralDist = Math.abs((v.x - target.x) * -pDirY + (v.y - target.y) * pDirX);
      const shouldBoxInFront =
        isInterceptor && targetSpeed > 2.5 && forwardProj > -1.0 && forwardProj < 7.5 && lateralDist < 3.8;

      let aimX = target.x;
      let aimY = target.y;
      if (targetSpeed > 2.5) {
        if (isInterceptor) {
          // 前方迎撃（ヘッドオン・ブロック）: プレイヤー進行方向前方の進路線上を狙う
          const lookAhead = dist < 10 ? 0.35 : 0.9;
          aimX = target.x + target.vx * lookAhead;
          aimY = target.y + target.vy * lookAhead;
        } else if (squad.length >= 2) {
          // 後方追尾（挟み撃ち）: リア側へ突っ込んで押し止める
          aimX = target.x - pDirX * 1.2 + target.vx * 0.15;
          aimY = target.y - pDirY * 1.2 + target.vy * 0.15;
        }
      }

      const desiredAngle = Math.atan2(aimY - v.y, aimX - v.x);
      const diff = angleDiff(desiredAngle, v.angle);

      // 進行方向が建物や他車両等で塞がれている場合は迂回/バック切り返し（ただし至近距離での体当たり・ボックスイン時は突入）
      const policeMaxSpd = this.getEffectiveMaxSpeed(v) * (target.wantedLevel >= 3 ? 0.95 : 0.85);
      const shouldCheckAvoid =
        !shouldBoxInFront &&
        dist > 10 &&
        ((v.aiDriver?.avoidanceMode ?? 'none') !== 'none' || Math.abs(diff) <= 0.45);
      if (
        shouldCheckAvoid &&
        this.tryObstacleAvoidance(v, dt, policeMaxSpd, target.vehicleId, false)
      ) {
        continue;
      }

      const turnLimit = target.wantedLevel >= 3 ? 4.2 : 3.2;
      v.angle += Math.max(-turnLimit * dt, Math.min(turnLimit * dt, diff * 3.5));

      const currentSpeed = Math.hypot(v.vx, v.vy);
      v.skidding = Math.abs(diff) > 0.45 && (currentSpeed > 8.0 || (policeMaxSpd > 10.0 && currentSpeed > 3.0));
      v.braking = false;
      v.throttleActive = true;

      // ボックスイン: 前方迎撃車がプレイヤー正面進路上に回り込んだら車体を横向き〜斜めにして急制動
      if (shouldBoxInFront) {
        const candA = pHeading + Math.PI / 2;
        const candB = pHeading - Math.PI / 2;
        const blockAngle = Math.abs(angleDiff(candA, v.angle)) <= Math.abs(angleDiff(candB, v.angle)) ? candA : candB;
        const blockDiff = angleDiff(blockAngle, v.angle);
        v.angle += Math.max(-6.5 * dt, Math.min(6.5 * dt, blockDiff * 5.0));
        v.braking = true;
        v.skidding = true;
        v.vx *= Math.max(0, 1 - 6 * dt);
        v.vy *= Math.max(0, 1 - 6 * dt);
      } else if (v.skidding) {
        // 急旋回ドリフト時は前フレームの速度ベクトルを一部残して横滑り慣性を出す
        const targetVx = Math.cos(v.angle) * policeMaxSpd;
        const targetVy = Math.sin(v.angle) * policeMaxSpd;
        const blend = Math.min(1, 5.5 * dt);
        v.vx = v.vx * (1 - blend) + targetVx * blend;
        v.vy = v.vy * (1 - blend) + targetVy * blend;
      } else {
        v.vx = Math.cos(v.angle) * policeMaxSpd;
        v.vy = Math.sin(v.angle) * policeMaxSpd;
      }

      // 近距離体当たりダメージ
      if (dist < 2.2) {
        this.world.damagePlayer(target.id, 25 * dt, null, KillCause.SUICIDE_OR_COP);
      }
    }

    // 徒歩の警官系NPCがプレイヤーを視認している場合もインジケーターに反映
    for (const ped of this.pedestrians) {
      if (!ped.alive || !ped.targetId) continue;
      if (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier') {
        const target = this.world.players.get(ped.targetId);
        if (target && target.alive && target.wantedLevel > 0) {
          const d = Math.hypot(target.x - ped.x, target.y - ped.y);
          if (d < 28 && (d < 12 || this.hasLineOfSight(ped.x, ped.y, target.x, target.y))) {
            spottedSet.add(target.id);
          }
        }
      }
    }

    for (const p of this.world.players.values()) {
      this.policeSpottingPlayer.set(p.id, spottedSet.has(p.id));
    }
  }

  private isRestrictedArea(x: number, y: number): boolean {
    const map = this.world.map;
    const tx = Math.floor(x / map.tileSize);
    const ty = Math.floor(y / map.tileSize);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
    const tile = map.tiles[ty * map.width + tx];
    return tile === TileType.BUILDING || tile === TileType.WATER || tile === TileType.RAIL;
  }

  private fireNpcWeapon(
    ped: NpcPedestrian,
    tx: number,
    ty: number,
    weaponId: WeaponId,
    damage: number,
    rangeMeters: number
  ): void {
    const angle = Math.atan2(ty - ped.y, tx - ped.x);
    ped.angle = angle;
    const isLawEnforcement =
      ped.role === 'cop' ||
      ped.role === 'swat_trooper' ||
      ped.role === 'agent' ||
      ped.role === 'soldier';
    const killCause = isLawEnforcement ? KillCause.SUICIDE_OR_COP : KillCause.WEAPON;
    const pellets = weaponId === 'shotgun' ? 3 : 1;
    const perPelletDamage = damage / pellets;
    const speed = 45;
    for (let i = 0; i < pellets; i++) {
      const spread = pellets > 1 ? (i - (pellets - 1) / 2) * 0.1 : 0;
      const a = angle + spread;
      this.world.spawnNpcProjectile(
        ped.id,
        weaponId,
        ped.x + Math.cos(a) * 0.6,
        ped.y + Math.sin(a) * 0.6,
        Math.cos(a) * speed,
        Math.sin(a) * speed,
        rangeMeters / speed,
        perPelletDamage,
        killCause
      );
    }
    this.world.recentShots.push({
      playerId: ped.id,
      weaponId,
      x: ped.x,
      y: ped.y,
      angle,
      isSilenced: weaponId === 'silenced_smg',
    });
  }

  private performNpcMeleeHit(
    ped: NpcPedestrian,
    dx: number,
    dy: number,
    dist: number,
    targetPlayer: PlayerEntity | undefined,
    targetPed: NpcPedestrian | null | undefined,
    targetCar: VehicleEntity | null | undefined
  ): void {
    const invD = dist > 1e-4 ? 1 / dist : 1;
    const dirX = dist > 1e-4 ? dx * invD : Math.cos(ped.angle);
    const dirY = dist > 1e-4 ? dy * invD : Math.sin(ped.angle);
    const killCause = ped.role === 'cop' ? KillCause.SUICIDE_OR_COP : KillCause.WEAPON;
    if (targetPlayer) {
      this.world.damagePlayer(targetPlayer.id, 15, ped.id, killCause);
      this.world.recordMeleeHit(
        ped.id,
        targetPlayer.x,
        targetPlayer.y,
        dirX,
        dirY,
        true,
        !targetPlayer.alive,
        Boolean(targetPlayer.isCharred)
      );
    } else if (targetPed) {
      this.damagePedestrian(targetPed, 15, ped.id);
      this.world.recordMeleeHit(
        ped.id,
        targetPed.x,
        targetPed.y,
        dirX,
        dirY,
        true,
        !targetPed.alive,
        Boolean(targetPed.isCharred)
      );
    } else if (targetCar) {
      targetCar.hp = Math.max(0, targetCar.hp - 12);
      this.world.recordMeleeHit(ped.id, targetCar.x, targetCar.y, dirX, dirY, false, false, false);
    }
  }

  private hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    const map = this.world.map;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(dist / (map.tileSize * 0.5)));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      const tx = Math.floor(sx / map.tileSize);
      const ty = Math.floor(sy / map.tileSize);
      if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
      if (map.tiles[ty * map.width + tx] === TileType.BUILDING) return false;
    }
    return true;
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

  /**
   * 進行方向の目の前に徒歩プレイヤーまたは歩行者NPCが居るか判定する。
   */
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

    for (const ped of this.pedestrians) {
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

  /**
   * 隣接レーン中心から進行方向前方に障害物や他車両がないか判定する。
   */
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
        this.isRestrictedArea(px, py) ||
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

  /**
   * 指定角度方向の前方が地形・トンネルブロッカー・他車両で塞がれているか判定する。
   */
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
        this.isRestrictedArea(px, py) ||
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

  /**
   * 左右で開いている迂回方向 (-1: 左, +1: 右) を探索する。どちらも塞がれている場合は null。
   * restrictToSameDirectionLanes=true の場合、道路の車線数から反対車線に出ない同方向レーンのみを選択する。
   */
  private findOpenDetourSide(
    v: VehicleEntity,
    excludeVehicleId?: string | null,
    restrictToSameDirectionLanes = false
  ): { side: -1 | 1; offsetAngle: number; laneCenter?: { x: number; y: number } } | null {
    if (restrictToSameDirectionLanes) {
      const laneInfo = getSameDirectionLaneInfo(this.world.map, v.x, v.y, v.angle);
      if (laneInfo.onSameDirectionLane) {
        // 一番左レーン優先のため、左側の同方向レーンを先に確認し、次に1つ右の同方向レーンを確認する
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
        // 両方開いている場合は決定論的に交互または目標側を選択
        const side: -1 | 1 = (v.aiDriver?.avoidanceDir ?? 1) === -1 ? -1 : 1;
        return { side, offsetAngle: off };
      }
    }
    return null;
  }

  /**
   * バック（後退）しながら進行方向を切り替える動作を実行する。
   */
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

  /**
   * NPC乗車車両の進行方向閉塞時の回避（クラクション待機 → 左右迂回 → バック切り返し）。
   */
  private tryObstacleAvoidance(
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

      // 後半で元の進行方向が開けていれば早めに戻す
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
      // 迂回中に行き詰まったら再度開いている側を探すかバックへ切替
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

    // 通常NPC車両で進行方向が同じ（または非逆向きの）NPC/プレイヤー乗車車両に塞がれている場合は、
    // 渋滞や信号待ちと判断して迂回・追い越しは行わず後ろで待機する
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

    // 進行方向が逆のNPC/プレイヤー乗車車両に塞がれている場合は待機せず右側から回避を行う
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

    // 通常運転で無人車両等に塞がれた直後はまずクラクションを鳴らして待機
    if (waitHonkBeforeAvoid && !check.staticOnly && ai.blockedTime < 0.85) {
      ai.state = 'blocked_honking';
      v.honking = true;
      v.braking = true;
      v.vx *= Math.max(0, 1 - 7 * dt);
      v.vy *= Math.max(0, 1 - 7 * dt);
      return true;
    }

    // 左右（通常NPC車両は反対車線に出ない同方向レーン限定）で開いている側を探して迂回・追い越し、
    // どちらも塞がれていればバックで切り返す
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

  /**
   * 迂回やバック後に近くの道路へ復帰し、道路の緑矢印方向へ進行方向を調整する。
   */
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

    // 道路外にいる場合は最も近い道路タイル中心を探す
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
          for (const ped of this.pedestrians) {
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
            for (const ped of this.pedestrians) {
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

  private steerPedAroundObstacles(
    ped: NpcPedestrian,
    goalX: number,
    goalY: number,
    excludeVehicleId?: string | null,
    excludeActorId?: string | null
  ): number {
    const baseAngle = Math.atan2(goalY - ped.y, goalX - ped.x);
    const goalDist = Math.hypot(goalX - ped.x, goalY - ped.y);
    if (goalDist < 0.5) return baseAngle;

    let closestVeh: VehicleEntity | null = null;
    let closestDist = Math.min(goalDist, 3.2);
    const lookX = ped.x + Math.cos(baseAngle) * 1.4;
    const lookY = ped.y + Math.sin(baseAngle) * 1.4;

    for (const veh of this.world.vehicles.values()) {
      if (veh.id === excludeVehicleId) continue;
      const contact = computeVehicleObbContact(lookX, lookY, 0.55, veh);
      const curContact = computeVehicleObbContact(ped.x, ped.y, 0.55, veh);
      if (contact.surfaceDist <= 0.35 || curContact.surfaceDist <= 0.25) {
        const d = Math.hypot(veh.x - ped.x, veh.y - ped.y);
        if (d < closestDist) {
          closestDist = d;
          closestVeh = veh;
        }
      }
    }

    if (closestVeh) {
      // 車両中心から見て左右の接線〜外側方向のうち、目標に近い側へ迂回
      const toVehAngle = Math.atan2(closestVeh.y - ped.y, closestVeh.x - ped.x);
      const curDistToVeh = computeVehicleObbContact(ped.x, ped.y, 0.55, closestVeh).surfaceDist;
      const dodgeOffset = curDistToVeh <= 0.3 ? Math.PI * 0.62 : Math.PI * 0.52;
      const leftAngle = toVehAngle - dodgeOffset;
      const rightAngle = toVehAngle + dodgeOffset;
      return Math.abs(angleDiff(baseAngle, leftAngle)) <= Math.abs(angleDiff(baseAngle, rightAngle))
        ? leftAngle
        : rightAngle;
    }

    // 前方の他NPC・プレイヤー・ガードを検知して左右によける
    let closestActorDist = Math.min(goalDist + 0.6, 2.8);
    let closestRelAngle = 0;
    let hasBlockingActor = false;

    const checkActor = (id: string, ax: number, ay: number, radius: number) => {
      if (id === ped.id || id === excludeActorId) return;
      const dx = ax - ped.x;
      const dy = ay - ped.y;
      const d = Math.hypot(dx, dy);
      if (d <= 1e-4 || d >= closestActorDist) return;
      const rel = angleDiff(baseAngle, Math.atan2(dy, dx));
      if (Math.abs(rel) > Math.PI * 0.42) return;
      const lateral = Math.abs(Math.sin(rel) * d);
      if (lateral < 0.4 + radius + 0.15) {
        closestActorDist = d;
        closestRelAngle = rel;
        hasBlockingActor = true;
      }
    };

    for (const p of this.world.players.values()) {
      if (!p.alive || p.vehicleId !== null || p.z - this.world.getGroundElevationAt(p.x, p.y) >= 1.0) continue;
      checkActor(p.id, p.x, p.y, 0.45);
    }
    for (const other of this.pedestrians) {
      if (!other.alive) continue;
      checkActor(other.id, other.x, other.y, 0.4);
    }
    for (const g of this.world.guards) {
      if (g.hp <= 0) continue;
      checkActor(g.id, g.x, g.y, 0.4);
    }

    if (!hasBlockingActor) return baseAngle;

    let preferredSide: -1 | 1;
    if ((ped.avoidTimer ?? 0) > 0 && ped.avoidSide) {
      preferredSide = ped.avoidSide;
    } else if (Math.abs(closestRelAngle) < 0.08) {
      // 正面衝突時は進行方向に対して右側(+1)を優先（向かい合う双方がすれ違える）
      preferredSide = 1;
    } else {
      // 相手が左(rel < 0)なら右(+1)、右(rel > 0)なら左(-1)へよける
      preferredSide = closestRelAngle < 0 ? 1 : -1;
    }

    const steerOffset = closestActorDist < 1.3 ? Math.PI * 0.48 : Math.PI * 0.36;
    const candPrimary = baseAngle + preferredSide * steerOffset;
    const candAlt = baseAngle - preferredSide * steerOffset;

    const primaryBlocked = this.world.isPointBlocked(
      ped.x + Math.cos(candPrimary) * 0.9,
      ped.y + Math.sin(candPrimary) * 0.9,
      0.35
    );
    const altBlocked = this.world.isPointBlocked(
      ped.x + Math.cos(candAlt) * 0.9,
      ped.y + Math.sin(candAlt) * 0.9,
      0.35
    );

    const chosenSide: -1 | 1 = primaryBlocked && !altBlocked ? (-preferredSide as -1 | 1) : preferredSide;
    ped.avoidSide = chosenSide;
    ped.avoidTimer = 0.45;
    return baseAngle + chosenSide * steerOffset;
  }

  private tryReturnPoliceToVehicle(ped: NpcPedestrian): void {
    ped.targetId = null;
    if (ped.sourceVehicleId) {
      const veh = this.world.vehicles.get(ped.sourceVehicleId);
      if (
        veh &&
        !veh.exploded &&
        veh.isNpc &&
        Math.hypot(veh.x - ped.x, veh.y - ped.y) <= POLICE_RETURN_VEHICLE_MAX_DIST
      ) {
        ped.state = 'returning_to_vehicle';
        return;
      }
    }
    ped.state = 'walk';
    ped.sourceVehicleId = undefined;
  }

  private isWalkablePedTile(tx: number, ty: number): boolean {
    const map = this.world.map;
    if (tx < 1 || ty < 1 || tx >= map.width - 1 || ty >= map.height - 1) return false;
    const t = map.tiles[ty * map.width + tx];
    return t === TileType.SIDEWALK || t === TileType.PARK;
  }

  private pickSidewalkWalkAngle(tx: number, ty: number, seed: number): number {
    const dirs: Array<{ dx: number; dy: number; angle: number }> = [
      { dx: 1, dy: 0, angle: 0 },
      { dx: 0, dy: 1, angle: Math.PI / 2 },
      { dx: -1, dy: 0, angle: Math.PI },
      { dx: 0, dy: -1, angle: -Math.PI / 2 },
    ];
    const open = dirs.filter((d) => this.isWalkablePedTile(tx + d.dx, ty + d.dy));
    if (open.length > 0) {
      return open[Math.abs(Math.floor(seed)) % open.length].angle;
    }
    return ((seed * 0.7) % (Math.PI * 2));
  }

  private updatePedestrians(dt: number): void {
    const map = this.world.map;
    const tileSize = map.tileSize;
    const alivePlayers = Array.from(this.world.players.values()).filter((p) => p.alive);
    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const ped = this.pedestrians[i];
      if (alivePlayers.length > 0) {
        const isPolicePed =
          ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier';
        const isBusyEmergency =
          ped.state === 'reviving' || ped.state === 'firefighting' || ped.state === 'returning_to_vehicle';
        const minDist = Math.min(...alivePlayers.map((p) => Math.hypot(p.x - ped.x, p.y - ped.y)));
        if (isPolicePed) {
          if (minDist >= POLICE_DESPAWN_DISTANCE && this.isOutsideAllPlayersVisibility(ped.x, ped.y)) {
            this.pedestrians.splice(i, 1);
            continue;
          }
        } else if (
          !isBusyEmergency &&
          minDist >= PED_DESPAWN_DISTANCE &&
          this.isOutsideAllPlayersVisibility(ped.x, ped.y)
        ) {
          this.pedestrians.splice(i, 1);
          continue;
        }
      }
      if (!ped.alive) {
        if (ped.state === 'dead') {
          ped.timer -= dt;
          if (ped.timer <= 0) {
            this.pedestrians.splice(i, 1);
          }
        }
        continue;
      }
      const prevTimer = ped.timer;
      ped.timer = Math.max(0, ped.timer - dt);
      ped.tickTimers(dt);
      if ((ped.avoidTimer ?? 0) > 0) ped.avoidTimer = Math.max(0, (ped.avoidTimer ?? 0) - dt);

      // Z軸物理・地形追従および水没判定（プレイヤーと共通）
      const pedGroundZ = ped.updateZPhysics(
        dt,
        (x, y) => this.world.getGroundElevationAt(x, y),
        (x, y, r) => this.world.getVehicleTopAtPoint(x, y, r)
      );
      if (ped.isWaterSubmerged(pedGroundZ, this.world.getTileAtWorld(ped.x, ped.y) === TileType.WATER)) {
        this.killPedestrian(ped);
        continue;
      }

      // 感電照射中 (ElectroGun) はプレイヤーに合わせて大幅減速する
      if ((ped.shockProgress ?? 0) > 0) {
        ped.vx *= 0.2;
        ped.vy *= 0.2;
        continue;
      }

      if (ped.state === 'wait_crosswalk') {
        ped.vx = 0;
        ped.vy = 0;
        const tl = findTrafficLightAt(map, ped.x, ped.y);
        if (!tl || getTrafficLightState(tl, this.world.elapsedSec, ped.angle) === 'red') {
          // 車両側が赤信号になった（または信号から離れた）ので横断開始
          ped.state = 'walk';
        }
        continue;
      }

      if (ped.state === 'steal_car' && ped.role === 'car_thief') {
        const targetCar = ped.targetId ? this.world.vehicles.get(ped.targetId) : null;
        if (targetCar && !targetCar.exploded && !VEHICLES[targetCar.category].isLawEnforcement) {
          const dx = targetCar.x - ped.x;
          const dy = targetCar.y - ped.y;
          const dist = Math.hypot(dx, dy);
          const surfaceDist = computeVehicleObbContact(ped.x, ped.y, 0.4, targetCar).surfaceDist;
          ped.angle = Math.atan2(dy, dx);
          if (dist > 2.2 && surfaceDist > 0.9) {
            const moveAngle = this.steerPedAroundObstacles(ped, targetCar.x, targetCar.y, targetCar.id);
            ped.angle = moveAngle;
            ped.x += Math.cos(moveAngle) * 6.0 * dt;
            ped.y += Math.sin(moveAngle) * 6.0 * dt;
          } else {
            // 元のドライバーを引きずり降ろして強奪
            if (targetCar.isNpc && targetCar.driverId) {
              this.ejectDriverForCarjack(targetCar, ped.id, null);
            } else if (targetCar.driverId) {
              this.world.forceExitVehicle(targetCar.driverId, 2.0);
            }
            targetCar.driverId = ped.id;
            targetCar.isNpc = true;
            targetCar.aiControlMode = 'physics';
            targetCar.aiDriver = {
              role: 'car_thief',
              state: 'panic_drive',
              aggression: true,
              maxDriveSpeed: null,
              stayInCar: false,
              useCarWeapon: false,
              isAggressivePersonality: true,
              isDummyTraffic: false,
              stateTimer: 8.0,
              stopLineCooldown: 0,
              lastTileKey: '',
              threatSearch: 'none',
              threatReaction: 'none',
              crewDeployed: false,
              missionOrder: null,
            };
            ped.alive = false; // 車内へ乗り込んだため徒歩エンティティは終了

            // 勢力専用車を強奪した場合、周囲の同勢力メンバーが即座に反応して交戦
            if (targetCar.gangId) {
              for (const other of this.pedestrians) {
                if (
                  other.alive &&
                  other.role === 'gang_member' &&
                  other.gangId === targetCar.gangId &&
                  Math.hypot(other.x - targetCar.x, other.y - targetCar.y) < 25
                ) {
                  other.state = 'combat';
                  other.targetId = ped.id;
                }
              }
            }
          }
        }
        continue;
      }

      // 勢力メンバー同士の敵対遭遇判定
      if (ped.role === 'gang_member' && ped.gangId && ped.state === 'walk') {
        const gz = this.world.map.gangZones.find((g) => g.id === ped.gangId);
        if (gz) {
          const enemy = this.pedestrians.find(
            (other) =>
              other.id !== ped.id &&
              other.alive &&
              !other.downed &&
              other.role === 'gang_member' &&
              other.gangId &&
              gz.hostileGangIds.includes(other.gangId) &&
              Math.hypot(other.x - ped.x, other.y - ped.y) < 20
          );
          if (enemy) {
            ped.state = 'combat';
            ped.targetId = enemy.id;
          }
        }
      }

      if (ped.state === 'knockdown') {
        if (ped.timer <= 0) {
          if (ped.hp <= 0) {
            // 轢かれた等（タイマーが正から0へ遷移した場合）は蘇生されずに時間切れで消滅
            if (prevTimer > 0) {
              this.pedestrians.splice(i, 1);
            }
          } else {
            ped.downed = false;
            const isLawEnforcement =
              ped.role === 'cop' ||
              ped.role === 'swat_trooper' ||
              ped.role === 'agent' ||
              ped.role === 'soldier';
            if (isLawEnforcement) {
              if (ped.role === 'cop') {
                ped.state = ped.targetId ? 'arrest' : 'walk';
              } else {
                ped.state = ped.targetId ? 'combat' : 'walk';
              }
              ped.timer = 5.0;
            } else if (ped.targetId && ped.sourceVehicleId) {
              // 銃を持っている場合は発砲、ない場合は車を奪う行動をとる
              if (ped.weaponId !== 'fist') {
                ped.state = 'retaliate';
                ped.timer = 8.0;
              } else {
                ped.state = 'reclaim_car';
                ped.timer = 10.0;
              }
            } else {
              ped.state = ped.targetId ? 'retaliate' : 'flee';
              ped.timer = 5.0;
            }
          }
        }
        continue;
      }

      if (ped.state === 'reclaim_car') {
        const targetCar = ped.sourceVehicleId ? this.world.vehicles.get(ped.sourceVehicleId) : null;
        if (!targetCar || targetCar.exploded) {
          ped.state = 'flee';
          ped.timer = 5.0;
          continue;
        }
        const dx = targetCar.x - ped.x;
        const dy = targetCar.y - ped.y;
        const dist = Math.hypot(dx, dy);
        const surfaceDist = computeVehicleObbContact(ped.x, ped.y, 0.4, targetCar).surfaceDist;
        ped.angle = Math.atan2(dy, dx);
        if (dist > 2.2 && surfaceDist > 0.9) {
          const moveAngle = this.steerPedAroundObstacles(ped, targetCar.x, targetCar.y, targetCar.id);
          ped.angle = moveAngle;
          ped.x += Math.cos(moveAngle) * 6.0 * dt;
          ped.y += Math.sin(moveAngle) * 6.0 * dt;
        } else {
          if (targetCar.driverId) {
            if (this.world.players.has(targetCar.driverId)) {
              this.world.forceExitVehicle(targetCar.driverId, 2.0);
            } else if (targetCar.isNpc) {
              this.ejectDriverForCarjack(targetCar, ped.id, null);
            }
          }
          targetCar.doorTimer = Math.max(targetCar.doorTimer, 0.4);
          const driverRole: NpcDriverRole =
            ped.role === 'gang_member'
              ? 'gang'
              : ped.role === 'paramedic'
              ? 'paramedic'
              : ped.role === 'firefighter'
              ? 'firefighter'
              : 'civilian';
          targetCar.driverId = ped.id;
          targetCar.isNpc = true;
          targetCar.aiControlMode = 'physics';
          targetCar.aiDriver = {
            role: driverRole,
            state: 'patrol',
            aggression: false,
            maxDriveSpeed: null,
            stayInCar: false,
            useCarWeapon: false,
            isAggressivePersonality: false,
            isDummyTraffic: false,
            gangId: ped.gangId,
            stateTimer: 5.0,
            stopLineCooldown: 0,
            lastTileKey: '',
            threatSearch: 'none',
            threatReaction: 'none',
            crewDeployed: false,
            missionOrder: null,
          };
          this.pedestrians.splice(i, 1);
        }
        continue;
      }

      if (ped.state === 'flee') {
        const originX = ped.fleeOriginX ?? ped.x;
        const originY = ped.fleeOriginY ?? ped.y;
        const fleeDist = Math.hypot(ped.x - originX, ped.y - originY);
        // 約6ブロック先まで退避
        if (fleeDist < tileSize * 6) {
          const spd = 6.5;
          const fleeAngle = this.steerPedAroundObstacles(
            ped,
            ped.x + Math.cos(ped.angle) * 3.0,
            ped.y + Math.sin(ped.angle) * 3.0
          );
          ped.vx = Math.cos(fleeAngle) * spd;
          ped.vy = Math.sin(fleeAngle) * spd;
          ped.x += ped.vx * dt;
          ped.y += ped.vy * dt;
        } else {
          ped.vx = 0;
          ped.vy = 0;
        }
        continue;
      }

      if (ped.state === 'reviving' && ped.role === 'paramedic') {
        // 負傷者・死亡者を探して蘇生処置（5秒ごとに判定し、失敗したら次の判定まで待機）
        const target = this.findNearestRevivablePatient(ped.x, ped.y, 24);
        if (target) {
          const dx = target.x - ped.x;
          const dy = target.y - ped.y;
          const dist = Math.hypot(dx, dy);
          ped.angle = Math.atan2(dy, dx);
          if (dist > 1.5) {
            const moveAngle = this.steerPedAroundObstacles(ped, target.x, target.y, null, target.id);
            ped.angle = moveAngle;
            ped.x += Math.cos(moveAngle) * 5.0 * dt;
            ped.y += Math.sin(moveAngle) * 5.0 * dt;
            ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
          } else if (ped.timer <= 0) {
            const revived = Math.random() < PARAMEDIC_REVIVE_SUCCESS_RATE;
            if (revived) {
              target.alive = true;
              target.downed = false;
              target.hp = target.maxHp;
              target.state = 'walk';
              const nextInjured = this.findNearestRevivablePatient(ped.x, ped.y, 24);
              if (nextInjured) {
                ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
              } else {
                ped.state = 'returning_to_vehicle';
              }
            } else {
              // 失敗時は次の5秒判定まで処置を継続して待機
              ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
            }
          }
        } else {
          ped.state = 'returning_to_vehicle';
        }
        continue;
      }

      if (ped.state === 'firefighting' && ped.role === 'firefighter') {
        ped.timer = Math.max(0, ped.timer - dt);
        if (ped.timer <= 0) {
          ped.state = 'returning_to_vehicle';
        }
        continue;
      }

      if (ped.state === 'returning_to_vehicle') {
        if (ped.role === 'paramedic') {
          const nextInjured = this.findNearestRevivablePatient(ped.x, ped.y, 24);
          if (nextInjured) {
            ped.state = 'reviving';
            ped.timer = PARAMEDIC_REVIVE_INTERVAL_SEC;
            continue;
          }
        }
        const veh = ped.sourceVehicleId ? this.world.vehicles.get(ped.sourceVehicleId) : undefined;
        if (!veh || veh.exploded || !veh.isNpc) {
          ped.state = 'walk';
          ped.sourceVehicleId = undefined;
          continue;
        }
        const dx = veh.x - ped.x;
        const dy = veh.y - ped.y;
        const dist = Math.hypot(dx, dy);
        const surfaceDist = computeVehicleObbContact(ped.x, ped.y, 0.4, veh).surfaceDist;
        ped.angle = Math.atan2(dy, dx);
        if (dist > 2.5 && surfaceDist > 1.0) {
          const moveAngle = this.steerPedAroundObstacles(ped, veh.x, veh.y, veh.id);
          ped.angle = moveAngle;
          ped.x += Math.cos(moveAngle) * 5.5 * dt;
          ped.y += Math.sin(moveAngle) * 5.5 * dt;
        } else {
          // 車両に乗り込んだため歩行者リストから削除
          this.pedestrians.splice(i, 1);
        }
        continue;
      }

      if ((ped.state === 'retaliate' || ped.state === 'combat' || ped.state === 'arrest') && ped.targetId) {
        const targetPlayer = this.world.players.get(ped.targetId);
        const targetPed = !targetPlayer
          ? this.pedestrians.find((other) => other.id === ped.targetId && other.alive && !other.downed)
          : null;
        const targetCar = !targetPlayer && !targetPed
          ? Array.from(this.world.vehicles.values()).find((veh) => veh.driverId === ped.targetId && !veh.exploded)
          : null;

        const tx = targetPlayer?.alive ? targetPlayer.x : targetPed ? targetPed.x : targetCar?.x;
        const ty = targetPlayer?.alive ? targetPlayer.y : targetPed ? targetPed.y : targetCar?.y;

        if (tx !== undefined && ty !== undefined) {
          const dx = tx - ped.x;
          const dy = ty - ped.y;
          const dist = Math.hypot(dx, dy);
          ped.angle = Math.atan2(dy, dx);

          // 役割と警戒レベルに応じた移動速度
          let moveSpeed = 5.0;
          if (ped.role === 'cop') {
            const wl = targetPlayer?.wantedLevel ?? 1;
            moveSpeed = wl <= 2 ? 3.6 : PLAYER_CONFIG.sprintSpeed;
          } else if (ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier') {
            moveSpeed = 6.5;
          }

          if (targetPlayer && (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent')) {
            const playerVeh = targetPlayer.vehicleId ? this.world.vehicles.get(targetPlayer.vehicleId) : null;
            const vehSpeed = playerVeh ? Math.hypot(playerVeh.vx, playerVeh.vy) : 0;
            const carSurfaceDist = playerVeh ? computeVehicleObbContact(ped.x, ped.y, 0.4, playerVeh).surfaceDist : dist;

            if (ped.role === 'cop') {
              const hasLos = this.hasLineOfSight(ped.x, ped.y, tx, ty);
              const canArrest = targetPlayer.wantedLevel > 0 && hasLos;
              // 停止車両内なら発砲せず運転席ドア付近へ駆け寄り、車体に接触して引きずり降ろし逮捕(BUSTED)
              if (playerVeh && vehSpeed < 2.5) {
                if (canArrest && carSurfaceDist <= 0.48) {
                  playerVeh.doorTimer = Math.max(playerVeh.doorTimer, 0.6);
                  this.world.bustPlayer(targetPlayer.id);
                  this.tryReturnPoliceToVehicle(ped);
                  continue;
                }
                const doorX = playerVeh.x + Math.cos(playerVeh.angle - Math.PI / 2) * 1.1;
                const doorY = playerVeh.y + Math.sin(playerVeh.angle - Math.PI / 2) * 1.1;
                ped.angle = this.steerPedAroundObstacles(ped, doorX, doorY, playerVeh.id, targetPlayer.id);
                ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                ped.y += Math.sin(ped.angle) * moveSpeed * dt;
                continue;
              }
              // 徒歩逃走時は実際に接触した場合のみ逮捕(BUSTED)（半径合計 0.45 + 0.4 = 0.85m + 接触許容）
              const footArrestDist = 0.95;
              const isGroundedTarget =
                targetPlayer.z - this.world.getGroundElevationAt(targetPlayer.x, targetPlayer.y) < 1.0;
              if (!playerVeh && canArrest && isGroundedTarget && dist <= footArrestDist) {
                this.world.bustPlayer(targetPlayer.id);
                this.tryReturnPoliceToVehicle(ped);
                continue;
              }
              if (dist > footArrestDist) {
                ped.angle = this.steerPedAroundObstacles(ped, tx, ty, null, targetPlayer.id);
                ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                ped.y += Math.sin(ped.angle) * moveSpeed * dt;
              }
              // 警官は 35m 以上離れた場合のみ銃を使用し、35m 未満は近距離でパンチ攻撃を行う
              if (dist >= 35.0) {
                if (ped.fireCooldown <= 0 && hasLos) {
                  this.fireNpcWeapon(ped, tx, ty, 'pistol', 10, Math.max(50, dist + 10));
                  ped.fireCooldown = 0.6;
                }
              } else if (!playerVeh && isGroundedTarget && dist <= 1.8 && ped.fireCooldown <= 0 && hasLos) {
                this.performNpcMeleeHit(ped, dx, dy, dist, targetPlayer, null, null);
                ped.fireCooldown = 0.6;
              }
              continue;
            }

            if (ped.role === 'swat_trooper') {
              if (ped.state === 'arrest' && playerVeh && vehSpeed < 2.5) {
                if (dist > 2.4 && carSurfaceDist > 1.1) {
                  const doorX = playerVeh.x + Math.cos(playerVeh.angle - Math.PI / 2) * 1.1;
                  const doorY = playerVeh.y + Math.sin(playerVeh.angle - Math.PI / 2) * 1.1;
                  ped.angle = this.steerPedAroundObstacles(ped, doorX, doorY, playerVeh.id, targetPlayer.id);
                  ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                  ped.y += Math.sin(ped.angle) * moveSpeed * dt;
                } else {
                  playerVeh.doorTimer = Math.max(playerVeh.doorTimer, 0.6);
                  this.world.forceExitVehicle(targetPlayer.id);
                  ped.state = 'combat';
                }
              } else {
                // 徒歩逃走時・戦闘時は同じ車両出身のSWAT隊員同士で一列縦隊の隊列を維持して追尾
                const squad = ped.sourceVehicleId
                  ? this.pedestrians.filter(
                      (other) =>
                        other.alive &&
                        other.role === 'swat_trooper' &&
                        other.sourceVehicleId === ped.sourceVehicleId &&
                        other.state === 'combat' &&
                        other.targetId === ped.targetId
                    )
                  : [ped];
                const squadIdx = squad.indexOf(ped);
                if (squadIdx > 0) {
                  const leader = squad[squadIdx - 1];
                  const followX = leader.x - Math.cos(leader.angle) * 1.25;
                  const followY = leader.y - Math.sin(leader.angle) * 1.25;
                  const followDist = Math.hypot(followX - ped.x, followY - ped.y);
                  if (followDist > 0.35) {
                    ped.angle = this.steerPedAroundObstacles(ped, followX, followY, null, leader.id);
                    const stepSpd = Math.min(moveSpeed, followDist / Math.max(dt, 1 / 60));
                    ped.x += Math.cos(ped.angle) * stepSpd * dt;
                    ped.y += Math.sin(ped.angle) * stepSpd * dt;
                  }
                  ped.angle = Math.atan2(dy, dx);
                } else if (dist > 5.0) {
                  ped.angle = this.steerPedAroundObstacles(ped, tx, ty, null, targetPlayer.id);
                  ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                  ped.y += Math.sin(ped.angle) * moveSpeed * dt;
                }
                if (dist <= 16.0 && ped.fireCooldown <= 0 && this.hasLineOfSight(ped.x, ped.y, tx, ty)) {
                  this.fireNpcWeapon(ped, tx, ty, 'smg', 14, 16.0);
                  ped.fireCooldown = 0.25;
                }
              }
              continue;
            }

            if (ped.role === 'agent') {
              if (playerVeh && vehSpeed < 2.5) {
                if (dist <= 2.4 || carSurfaceDist <= 1.1) {
                  playerVeh.doorTimer = Math.max(playerVeh.doorTimer, 0.6);
                  this.world.forceExitVehicle(targetPlayer.id);
                } else {
                  const doorX = playerVeh.x + Math.cos(playerVeh.angle - Math.PI / 2) * 1.1;
                  const doorY = playerVeh.y + Math.sin(playerVeh.angle - Math.PI / 2) * 1.1;
                  ped.angle = this.steerPedAroundObstacles(ped, doorX, doorY, playerVeh.id, targetPlayer.id);
                  ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                  ped.y += Math.sin(ped.angle) * moveSpeed * dt;
                }
                continue;
              }
              if (dist > 2.2) {
                ped.angle = this.steerPedAroundObstacles(ped, tx, ty, null, targetPlayer.id);
                ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                ped.y += Math.sin(ped.angle) * moveSpeed * dt;
              }
              if (dist <= 14.0 && ped.fireCooldown <= 0 && this.hasLineOfSight(ped.x, ped.y, tx, ty)) {
                const dmg = ped.weaponId === 'shotgun' ? 28 : 16;
                this.fireNpcWeapon(ped, tx, ty, ped.weaponId, dmg, 14.0);
                ped.fireCooldown = ped.weaponId === 'shotgun' ? 0.7 : 0.22;
              }
              continue;
            }
          }

          const isMelee = ped.weaponId === 'fist' || (ped.role === 'cop' && dist < 35.0);
          const range = ped.role === 'cop' && dist >= 35.0 ? Math.max(50, dist + 10) : isMelee ? 1.8 : 14.0;
          if (dist > range) {
            const moveAngle = this.steerPedAroundObstacles(ped, tx, ty, null, ped.targetId);
            ped.angle = moveAngle;
            ped.x += Math.cos(moveAngle) * moveSpeed * dt;
            ped.y += Math.sin(moveAngle) * moveSpeed * dt;
          } else if (ped.fireCooldown <= 0 && this.hasLineOfSight(ped.x, ped.y, tx, ty)) {
            if (isMelee) {
              this.performNpcMeleeHit(ped, dx, dy, dist, targetPlayer, targetPed, targetCar);
            } else {
              this.fireNpcWeapon(ped, tx, ty, ped.weaponId, 10, range);
            }
            ped.fireCooldown = 0.6;
          }
        } else if (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier') {
          this.tryReturnPoliceToVehicle(ped);
        }
        continue;
      }

      if (ped.state === 'walk') {
        this.updateWalkingPedestrian(ped, dt, alivePlayers);
      }
    }
  }

  private updateWalkingPedestrian(
    ped: NpcPedestrian,
    dt: number,
    alivePlayers: Array<{ id: string; x: number; y: number; wantedLevel: number; invisTimer: number; vehicleId: string | null }>
  ): void {
    const map = this.world.map;
    const tileSize = map.tileSize;

    // 役割別の周囲反応（巡回中の状態遷移）
    if (ped.role === 'car_thief') {
      let bestVeh: VehicleEntity | null = null;
      let bestDist = 16;
      for (const v of this.world.vehicles.values()) {
        if (v.exploded || v.category === 'train' || VEHICLES[v.category].isLawEnforcement) continue;
        if (Math.hypot(v.vx, v.vy) > 18) continue;
        const d = Math.hypot(v.x - ped.x, v.y - ped.y);
        if (d < bestDist) {
          bestDist = d;
          bestVeh = v;
        }
      }
      if (bestVeh) {
        ped.state = 'steal_car';
        ped.targetId = bestVeh.id;
        return;
      }
    } else if (ped.role === 'cop') {
      const target = alivePlayers.find(
        (p) =>
          p.wantedLevel > 0 &&
          p.invisTimer <= 0 &&
          Math.hypot(p.x - ped.x, p.y - ped.y) < 20 &&
          this.hasLineOfSight(ped.x, ped.y, p.x, p.y)
      );
      if (target) {
        ped.state = 'arrest';
        ped.targetId = target.id;
        return;
      }
    } else if (ped.role === 'gang_member' && ped.gangId) {
      const hostilePlayer = alivePlayers.find(
        (p) =>
          p.invisTimer <= 0 &&
          this.getRespect(p.id, ped.gangId!) < 0 &&
          Math.hypot(p.x - ped.x, p.y - ped.y) < 18 &&
          this.hasLineOfSight(ped.x, ped.y, p.x, p.y)
      );
      if (hostilePlayer) {
        ped.state = 'combat';
        ped.targetId = hostilePlayer.id;
        return;
      }
    } else if (ped.role === 'mugger') {
      const victim = alivePlayers.find(
        (p) =>
          !p.vehicleId &&
          p.invisTimer <= 0 &&
          Math.hypot(p.x - ped.x, p.y - ped.y) < 9 &&
          this.hasLineOfSight(ped.x, ped.y, p.x, p.y)
      );
      if (victim) {
        ped.state = 'retaliate';
        ped.targetId = victim.id;
        return;
      }
    } else if (ped.role === 'elvis') {
      const leader = this.pedestrians.find(
        (other) =>
          other.id !== ped.id &&
          other.alive &&
          other.role === 'elvis' &&
          other.state === 'walk' &&
          Math.hypot(other.x - ped.x, other.y - ped.y) < 8
      );
      if (leader && leader.id < ped.id) {
        const diff = angleDiff(leader.angle, ped.angle);
        ped.angle += Math.max(-2.5 * dt, Math.min(2.5 * dt, diff * 3.0));
      }
    }

    // 歩道優先の移動・障害物回避・信号機横断待ち
    const curTx = Math.floor(ped.x / tileSize);
    const curTy = Math.floor(ped.y / tileSize);
    const curIdx = curTy >= 0 && curTx >= 0 && curTx < map.width && curTy < map.height ? curTy * map.width + curTx : -1;
    const curTile = curIdx >= 0 ? map.tiles[curIdx] : TileType.SIDEWALK;
    const onWalkableTile = curTile === TileType.SIDEWALK || curTile === TileType.PARK;

    const lookDist = 1.1;
    const nextX = ped.x + Math.cos(ped.angle) * lookDist;
    const nextY = ped.y + Math.sin(ped.angle) * lookDist;
    const nextTx = Math.floor(nextX / tileSize);
    const nextTy = Math.floor(nextY / tileSize);
    const nextValid = nextTx >= 1 && nextTy >= 1 && nextTx < map.width - 1 && nextTy < map.height - 1;
    const nextTile = nextValid ? map.tiles[nextTy * map.width + nextTx] : TileType.BUILDING;
    const blockedAhead =
      !nextValid ||
      this.world.isPointBlocked(nextX, nextY, 0.35) ||
      nextTile === TileType.BUILDING ||
      nextTile === TileType.WATER ||
      nextTile === TileType.RAIL;

    if (blockedAhead) {
      const turnCandidates = [Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, Math.PI];
      let chosenAngle: number | null = null;
      for (const offset of turnCandidates) {
        const candAngle = ped.angle + offset;
        const cx = ped.x + Math.cos(candAngle) * lookDist;
        const cy = ped.y + Math.sin(candAngle) * lookDist;
        const ctx = Math.floor(cx / tileSize);
        const cty = Math.floor(cy / tileSize);
        if (ctx < 1 || cty < 1 || ctx >= map.width - 1 || cty >= map.height - 1) continue;
        const ct = map.tiles[cty * map.width + ctx];
        if (!this.world.isPointBlocked(cx, cy, 0.35) && ct !== TileType.BUILDING && ct !== TileType.WATER && ct !== TileType.RAIL) {
          chosenAngle = candAngle;
          break;
        }
      }
      ped.angle = chosenAngle ?? ped.angle + Math.PI;
    } else if (onWalkableTile && nextTile === TileType.ROAD) {
      // 歩道から車道へ踏み出す手前の処理
      const tl = findTrafficLightAt(map, nextX, nextY);
      if (tl) {
        if (getTrafficLightState(tl, this.world.elapsedSec, ped.angle) !== 'red') {
          ped.state = 'wait_crosswalk';
          ped.vx = 0;
          ped.vy = 0;
          return;
        }
      } else {
        // 信号機がない道路手前では、歩道が続く方向（±90度）があれば原則そちらへ曲がる
        const sideTurn = ((this.seq + Math.floor(this.world.elapsedSec * 10)) % 2 === 0 ? 1 : -1) * (Math.PI / 2);
        const sideCandidates = [sideTurn, -sideTurn];
        for (const offset of sideCandidates) {
          const candAngle = ped.angle + offset;
          const cx = ped.x + Math.cos(candAngle) * tileSize * 0.55;
          const cy = ped.y + Math.sin(candAngle) * tileSize * 0.55;
          const ctx = Math.floor(cx / tileSize);
          const cty = Math.floor(cy / tileSize);
          if (this.isWalkablePedTile(ctx, cty) && !this.world.isPointBlocked(cx, cy, 0.35)) {
            ped.angle = candAngle;
            break;
          }
        }
      }
    }

    const walkGoalX = ped.x + Math.cos(ped.angle) * 3.0;
    const walkGoalY = ped.y + Math.sin(ped.angle) * 3.0;
    const moveAngle = this.steerPedAroundObstacles(ped, walkGoalX, walkGoalY, null, null);
    const moveX = ped.x + Math.cos(moveAngle) * PED_WALK_SPEED * dt;
    const moveY = ped.y + Math.sin(moveAngle) * PED_WALK_SPEED * dt;
    if (!this.world.isPointBlocked(moveX, moveY, 0.35)) {
      ped.vx = Math.cos(moveAngle) * PED_WALK_SPEED;
      ped.vy = Math.sin(moveAngle) * PED_WALK_SPEED;
      ped.x = moveX;
      ped.y = moveY;
    } else {
      ped.vx = 0;
      ped.vy = 0;
      ped.angle += Math.PI / 2;
    }
  }

  /**
   * 指定座標から半径 maxDist 以内にいる蘇生可能な患者（気絶中または死体残存中のNPC）を最寄りで検索する。
   */
  private findNearestRevivablePatient(x: number, y: number, maxDist: number): NpcPedestrian | undefined {
    let best: NpcPedestrian | undefined;
    let bestDist = maxDist;
    for (const other of this.pedestrians) {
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

  private hasActiveAmbulanceResponseAt(x: number, y: number): boolean {
    const hasParamedicNearby = this.pedestrians.some(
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
        if (this.isOutsideAllPlayersVisibility(rx, ry)) {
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
    const veh = this.spawnNpcVehicle(kind, sx, sy, spawnAngle, kind === 'ambulance' ? 'paramedic' : 'firefighter');
    veh.aiDriver!.state = 'responding_emergency';
    veh.aiDriver!.missionOrder = 'goto_area';
    veh.aiDriver!.targetX = targetX;
    veh.aiDriver!.targetY = targetY;
    veh.sirenActive = true;
    return veh;
  }

  // =========================================================================
  // §6. エンジン側のNPC運転・行動AI制御コマンド群
  // =========================================================================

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

  private isDrivableRoadTile(tx: number, ty: number): boolean {
    const { map } = this.world;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
    const idx = ty * map.width + tx;
    if (map.tiles[idx] !== TileType.ROAD) return false;
    if (map.medianTiles && map.medianTiles[idx] > 0) return false;
    if (map.tunnelBlockers && map.tunnelBlockers[idx] > 0) return false;
    return true;
  }

  private isRoadblockPedTile(tx: number, ty: number): boolean {
    const { map } = this.world;
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
    const idx = ty * map.width + tx;
    const tile = map.tiles[idx];
    if (tile !== TileType.ROAD && tile !== TileType.SIDEWALK) return false;
    if (map.medianTiles && map.medianTiles[idx] > 0) return false;
    if (map.tunnelBlockers && map.tunnelBlockers[idx] > 0) return false;
    return true;
  }

  /**
   * プレイヤー進行方向前方の道路タイルを探索し、車線数に応じたロードブロック車両の配置座標と角度を算出する。
   */
  private resolveRoadblockPlacement(
    p: PlayerEntity,
    dirAngle: number
  ): { rbAngle: number; vehiclePositions: Array<{ x: number; y: number }> } | null {
    const { map } = this.world;
    const ts = map.tileSize;
    const rbDist = PLAYER_VISIBILITY_RADIUS + 4;
    const targetX = Math.max(ts * 2, Math.min(map.width * ts - ts * 2, p.x + Math.cos(dirAngle) * rbDist));
    const targetY = Math.max(ts * 2, Math.min(map.height * ts - ts * 2, p.y + Math.sin(dirAngle) * rbDist));
    const targetTx = Math.floor(targetX / ts);
    const targetTy = Math.floor(targetY / ts);

    // 基準タイル周辺から最も近い「視界外かつ走行可能道路タイル」を探索
    let bestTile: { tx: number; ty: number; score: number } | null = null;
    for (let r = 0; r <= 10; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const tx = targetTx + dx;
          const ty = targetTy + dy;
          if (!this.isDrivableRoadTile(tx, ty)) continue;
          const cx = (tx + 0.5) * ts;
          const cy = (ty + 0.5) * ts;
          if (!this.isOutsideAllPlayersVisibility(cx, cy)) continue;
          const distToTarget = Math.hypot(cx - targetX, cy - targetY);
          const forwardDot =
            (cx - p.x) * Math.cos(dirAngle) + (cy - p.y) * Math.sin(dirAngle);
          const penalty = forwardDot > 0 ? 0 : 20;
          const score = distToTarget + penalty;
          if (!bestTile || score < bestTile.score) {
            bestTile = { tx, ty, score };
          }
        }
      }
      if (bestTile) break;
    }

    const chosenTile = bestTile as { tx: number; ty: number; score: number } | null;
    if (!chosenTile) return null;

    // 道路の進行軸（東西か南北か）を判定して横断方向を決定
    const arrowMask = map.roadArrows[chosenTile.ty * map.width + chosenTile.tx] ?? 0;
    const hasEW = (arrowMask & (ROAD_ARROW_LEFT | ROAD_ARROW_RIGHT)) !== 0;
    const hasNS = (arrowMask & (ROAD_ARROW_UP | ROAD_ARROW_DOWN)) !== 0;
    const isEastWestRoad =
      hasEW && !hasNS
        ? true
        : !hasEW && hasNS
          ? false
          : Math.abs(Math.cos(dirAngle)) >= Math.abs(Math.sin(dirAngle));

    const perpDx = isEastWestRoad ? 0 : 1;
    const perpDy = isEastWestRoad ? 1 : 0;
    const rbAngle = isEastWestRoad ? Math.PI / 2 : 0;

    // 基準タイルから横断方向に連続する道路車線タイルを収集
    const laneTiles: Array<{ tx: number; ty: number }> = [{ tx: chosenTile.tx, ty: chosenTile.ty }];
    for (const sign of [-1, 1]) {
      for (let step = 1; step <= 3; step++) {
        const ntx = chosenTile.tx + perpDx * step * sign;
        const nty = chosenTile.ty + perpDy * step * sign;
        if (!this.isDrivableRoadTile(ntx, nty)) break;
        laneTiles.push({ tx: ntx, ty: nty });
      }
    }
    laneTiles.sort((a, b) => (isEastWestRoad ? a.ty - b.ty : a.tx - b.tx));

    // 全車線タイルが視界外であることを確認
    const allLanesVisibleOut = laneTiles.every((t) =>
      this.isOutsideAllPlayersVisibility((t.tx + 0.5) * ts, (t.ty + 0.5) * ts)
    );
    if (!allLanesVisibleOut) return null;

    // 車線数に応じたロードブロック台数と配置位置を決定
    let vehiclePositions: Array<{ x: number; y: number }>;
    if (laneTiles.length <= 3) {
      vehiclePositions = laneTiles.map((t) => ({
        x: (t.tx + 0.5) * ts,
        y: (t.ty + 0.5) * ts,
      }));
    } else {
      const first = laneTiles[0];
      const last = laneTiles[laneTiles.length - 1];
      const x0 = (first.tx + 0.5) * ts;
      const y0 = (first.ty + 0.5) * ts;
      const x1 = (last.tx + 0.5) * ts;
      const y1 = (last.ty + 0.5) * ts;
      vehiclePositions = [0, 0.5, 1].map((t) => ({
        x: x0 + (x1 - x0) * t,
        y: y0 + (y1 - y0) * t,
      }));
    }

    return { rbAngle, vehiclePositions };
  }
}
