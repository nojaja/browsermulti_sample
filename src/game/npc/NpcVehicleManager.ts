import { CRIME_SCORE_WEIGHTS, PLAYER_CONFIG, VEHICLES, VehicleCategory, WANTED_LEVELS, WeaponId } from '../constants';
import { MapZone, TileType, GangZone } from '../../map/MapData';
import type { VehicleEntity, WorldState } from '../WorldState';
import { KillCause } from '../rules/GameRules';
import { NpcDriverRole, NpcPedestrian, NpcPedRole, ThreatReactionMode, ThreatSearchMode } from './NpcTypes';
import {
  angleDiff,
  chooseNextDirectionAngle,
  findTrafficLightAt,
  getTrafficLightState,
  isTunnelBlockedForVehicle,
  shouldAvoidSidewalk,
  shouldStopAtSignalOrStopLine,
} from './RoadNavigation';

const MAX_TRAFFIC_NPCS = 18;
const DESPAWN_DISTANCE = 140;
const SPAWN_MIN_DIST = 26;
const SPAWN_MAX_DIST = 72;
export const PEDESTRIAN_CORPSE_DURATION_SEC = 3.5;

export class NpcVehicleManager {
  readonly pedestrians: NpcPedestrian[] = [];
  policeSpottingPlayer = new Map<string, boolean>();
  private gangRespect = new Map<string, number>(); // key: `${playerId}:${gangId}` -> -100..100
  private seq = 1;
  private spawnTimer = 0;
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
    const ped: NpcPedestrian = {
      id: `ped_${this.seq++}`,
      role,
      state: 'walk',
      x,
      y,
      vx: 0,
      vy: 0,
      angle: ((this.seq * 0.7) % (Math.PI * 2)),
      hp: role === 'swat_trooper' || role === 'soldier' ? 120 : 60,
      maxHp: role === 'swat_trooper' || role === 'soldier' ? 120 : 60,
      alive: true,
      downed: false,
      timer: 0,
      weaponId,
      fireCooldown: 0,
      gangId,
    };
    this.pedestrians.push(ped);
    return ped;
  }

  /**
   * NPC歩行者にダメージを与え、HPが0以下になったら倒れた状態(dead)にする。
   */
  damagePedestrian(ped: NpcPedestrian, amount: number, attackerId: string | null = null): void {
    if (!ped.alive || ped.state === 'dead') return;
    ped.hp = Math.max(0, ped.hp - amount);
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
   * プレイヤー等によるカージャック（強奪）時の元のドライバー排出処理。
   */
  handleCarjack(v: VehicleEntity, thiefId: string): void {
    if (!v.aiDriver) return;
    const aggressive = v.aiDriver.isAggressivePersonality || v.aiDriver.role === 'gang';
    const ped = this.ejectDriverAsPedestrian(v, 'knockdown', thiefId);
    if (ped) {
      ped.timer = 0.8; // 転倒時間後に起き上がって逃走または反撃
      ped.state = 'knockdown';
      ped.targetId = aggressive ? thiefId : null;
      // 一旦 knockdown 状態にし、timer終了後に flee / retaliate へ遷移させる
      ped.fleeOriginX = v.x;
      ped.fleeOriginY = v.y;
    }
    v.isNpc = false;
    v.aiDriver = undefined;
    v.aiControlMode = 'physics';
    v.honking = false;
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
    const ped: NpcPedestrian = {
      id: `driver_${v.id}_${this.seq++}`,
      role: pedRole,
      state,
      x: sideX,
      y: sideY,
      vx: 0,
      vy: 0,
      angle: v.angle + Math.PI / 2,
      hp: 60,
      maxHp: 60,
      alive: true,
      downed: false,
      timer: state === 'flee' ? 6.0 : 4.0,
      weaponId: pedRole === 'gang_member' ? 'pistol' : 'fist',
      fireCooldown: 0,
      gangId: v.gangId,
      sourceVehicleId: v.id,
      targetId,
      fleeOriginX: v.x,
      fleeOriginY: v.y,
    };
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
    for (const v of this.world.vehicles.values()) {
      if (v.exploded) continue;
      const speed = Math.hypot(v.vx, v.vy);
      if (speed < 6.0) continue;

      for (const ped of this.pedestrians) {
        if (!ped.alive || ped.downed) continue;
        if (Math.hypot(ped.x - v.x, ped.y - v.y) < 1.8) {
          ped.downed = true;
          ped.hp = 0;
          ped.state = 'knockdown';
          ped.timer = PEDESTRIAN_CORPSE_DURATION_SEC;
          ped.vx = 0;
          ped.vy = 0;
          v.tireCoat = 2; // 血痕付着
          if (this.emergencyCooldown <= 0) {
            this.dispatchEmergencyVehicle('ambulance', ped.x, ped.y);
            this.emergencyCooldown = 4.0;
          }
        }
      }
    }
  }

  private manageTrafficPopulation(): void {
    const players = Array.from(this.world.players.values()).filter((p) => p.alive);
    if (players.length === 0) return;

    // デスポーン: 全プレイヤーから DESPAWN_DISTANCE 以上離れた通常NPC車両を削除
    for (const [id, v] of this.world.vehicles.entries()) {
      if (!v.isNpc || v.isPoliceNpc || v.isRoadblock) continue;
      const minDist = Math.min(...players.map((p) => Math.hypot(p.x - v.x, p.y - v.y)));
      if (minDist > DESPAWN_DISTANCE) {
        this.world.vehicles.delete(id);
      }
    }

    // スポーン: 交通量が上限未満ならプレイヤー周囲の道路タイルへスポーン
    if (this.spawnTimer > 0) return;
    this.spawnTimer = 0.6;

    const currentNpcs = Array.from(this.world.vehicles.values()).filter(
      (v) => v.isNpc && !v.exploded && !v.isPoliceNpc
    ).length;
    if (currentNpcs >= MAX_TRAFFIC_NPCS) return;

    const anchor = players[this.seq % players.length];
    const zone = this.getMapZoneAt(anchor.x, anchor.y);
    const densityFactor = zone ? zone.car_density / 1000 : 0.5;
    if (currentNpcs >= Math.max(4, Math.round(MAX_TRAFFIC_NPCS * densityFactor))) return;

    const map = this.world.map;
    for (let attempt = 0; attempt < 8; attempt++) {
      const a = ((this.seq * 1.618 + attempt * 0.785) % (Math.PI * 2));
      const dist = SPAWN_MIN_DIST + ((this.seq * 13 + attempt * 7) % (SPAWN_MAX_DIST - SPAWN_MIN_DIST));
      const wx = anchor.x + Math.cos(a) * dist;
      const wy = anchor.y + Math.sin(a) * dist;
      const tx = Math.floor(wx / map.tileSize);
      const ty = Math.floor(wy / map.tileSize);
      if (tx < 3 || ty < 3 || tx >= map.width - 3 || ty >= map.height - 3) continue;
      const idx = ty * map.width + tx;
      if (map.tiles[idx] !== TileType.ROAD || map.tunnelBlockers[idx] > 0) continue;

      const arrow = map.roadArrows[idx];
      const spawnAngle = chooseNextDirectionAngle(arrow, 0, false, 0.2);
      const cat = this.pickCategoryForZone(zone, ((this.seq * 0.37) % 1));
      this.spawnNpcVehicle(cat, (tx + 0.5) * map.tileSize, (ty + 0.5) * map.tileSize, spawnAngle);
      break;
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
      const nearPlayer = players.some((p) => Math.hypot(p.x - fac.x, p.y - fac.y) < 35);
      if (!nearPlayer) continue;

      // バス停付近の道路タイルを探す
      const tx = Math.floor(fac.x / this.world.map.tileSize);
      const ty = Math.floor(fac.y / this.world.map.tileSize);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const rx = tx + dx;
          const ry = ty + dy;
          if (rx <= 2 || ry <= 2 || rx >= this.world.map.width - 2 || ry >= this.world.map.height - 2) continue;
          const i = ry * this.world.map.width + rx;
          if (this.world.map.tiles[i] === TileType.ROAD) {
            const angle = chooseNextDirectionAngle(this.world.map.roadArrows[i], 0, false, 0.2);
            this.spawnNpcVehicle(
              'bus',
              (rx + 0.5) * this.world.map.tileSize,
              (ry + 0.5) * this.world.map.tileSize,
              angle,
              'bus_driver'
            );
            return;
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

    // 1.5 緊急車両現場到着・降車展開 (救急車・消防車)
    if (ai.state === 'responding_emergency' && ai.targetX !== undefined && ai.targetY !== undefined) {
      const distToTarget = Math.hypot(ai.targetX - v.x, ai.targetY - v.y);
      if (distToTarget < 5.5) {
        v.braking = true;
        v.vx *= Math.max(0, 1 - 8 * dt);
        v.vy *= Math.max(0, 1 - 8 * dt);
        if (!ai.crewDeployed) {
          ai.crewDeployed = true;
          if (v.category === 'ambulance') {
            for (let k = 0; k < 2; k++) {
              const med = this.spawnPedestrian('paramedic', v.x + (k === 0 ? -1.2 : 1.2), v.y + 1.5);
              med.state = 'reviving';
              med.sourceVehicleId = v.id;
              med.targetX = ai.targetX;
              med.targetY = ai.targetY;
            }
          } else if (v.category === 'firetruck') {
            for (let k = 0; k < 2; k++) {
              const fm = this.spawnPedestrian('firefighter', v.x + (k === 0 ? -1.2 : 1.2), v.y + 1.5);
              fm.state = 'walk';
              fm.sourceVehicleId = v.id;
            }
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
      v.braking = true;
      v.vx *= Math.max(0, 1 - 12 * dt);
      v.vy *= Math.max(0, 1 - 12 * dt);
      if (Math.hypot(v.vx, v.vy) < 0.3) {
        v.vx = 0;
        v.vy = 0;
      }
      return;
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

    // 5. 前方車両・障害物検知（通常運転時）
    v.honking = false;
    if (!ai.aggression) {
      const fwdX = Math.cos(v.angle);
      const fwdY = Math.sin(v.angle);
      let blockedAhead = false;
      for (const other of this.world.vehicles.values()) {
        if (other.id === v.id || other.exploded) continue;
        const dx = other.x - v.x;
        const dy = other.y - v.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 6.5 && dist > 0.1) {
          const dot = (dx * fwdX + dy * fwdY) / dist;
          if (dot > 0.75) {
            blockedAhead = true;
            break;
          }
        }
      }
      if (blockedAhead) {
        ai.state = 'blocked_honking';
        v.honking = true;
        v.braking = true;
        v.vx *= Math.max(0, 1 - 7 * dt);
        v.vy *= Math.max(0, 1 - 7 * dt);
        return;
      } else if (ai.state === 'blocked_honking') {
        ai.state = 'patrol';
      }
    }

    // 6. 目標追尾 / 道路緑矢印追従
    const map = this.world.map;
    const maxSpd = this.getEffectiveMaxSpeed(v);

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

      if (ai.lastTileKey !== tileKey) {
        ai.lastTileKey = tileKey;
        const arrow = map.roadArrows[idx];
        if (arrow > 0) {
          const tl = findTrafficLightAt(map, v.x, v.y);
          const nextAngle = chooseNextDirectionAngle(arrow, v.angle, tl !== null, ((this.seq * 37 + tx * 13 + ty * 7) % 100) / 100);
          if (v.aiControlMode === 'dummy') {
            v.angle = nextAngle; // ダミーモードは交差点で鋭角旋回可能
          } else {
            this.steerTowards(v, nextAngle, maxSpd, dt);
            return;
          }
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

      // Lv.5 以上 (replacesPolice=true) なら旧パトカー・SWAT を置換のため撤去
      if (wlSpec.replacesPolice) {
        for (const [vid, v] of this.world.vehicles.entries()) {
          if (v.isPoliceNpc && !v.isRoadblock && v.policeTargetId === p.id) {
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

      // Police Station Zone 付近では出現距離を短縮して迅速急行
      const nearStation = this.world.map.facilityZones.some(
        (f) => f.kind === 'police_station' && Math.hypot(f.x - p.x, f.y - p.y) <= f.radius
      );
      const spawnRadius = nearStation ? 18 : 28;

      if (activeForPlayer.length < wlSpec.maxPoliceCars) {
        const angle = (this.world.elapsedSec + activeForPlayer.length) % (Math.PI * 2);
        const sx = Math.max(8, Math.min(this.world.map.width * this.world.map.tileSize - 8, p.x + Math.cos(angle) * spawnRadius));
        const sy = Math.max(8, Math.min(this.world.map.height * this.world.map.tileSize - 8, p.y + Math.sin(angle) * spawnRadius));
        const pool = wlSpec.deployVehicles;
        const copCat = pool[activeForPlayer.length % pool.length];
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
      }

      // Lv.3+ でロードブロック展開（進行方向前方に3台横並び + 警官/エージェント配置）
      if (wlSpec.hasRoadblock && this.roadblockSpawnedForLevel.get(p.id) !== p.wantedLevel) {
        this.roadblockSpawnedForLevel.set(p.id, p.wantedLevel);
        const rbCat: VehicleCategory =
          p.wantedLevel >= 6 ? 'tank' : p.wantedLevel === 5 ? 'agent_car' : 'police';
        const rbRole: NpcDriverRole =
          p.wantedLevel >= 6 ? 'military' : p.wantedLevel === 5 ? 'agent' : 'police';
        const pSpd = Math.hypot(p.vx, p.vy);
        const dirAngle = pSpd > 1.0 ? Math.atan2(p.vy, p.vx) : p.angle;
        const centerX = Math.max(12, Math.min(this.world.map.width * this.world.map.tileSize - 12, p.x + Math.cos(dirAngle) * 22));
        const centerY = Math.max(12, Math.min(this.world.map.height * this.world.map.tileSize - 12, p.y + Math.sin(dirAngle) * 22));
        const perpAngle = dirAngle + Math.PI / 2;

        for (const offset of [-3.2, 0, 3.2]) {
          const rbX = Math.max(8, Math.min(this.world.map.width * this.world.map.tileSize - 8, centerX + Math.cos(perpAngle) * offset));
          const rbY = Math.max(8, Math.min(this.world.map.height * this.world.map.tileSize - 8, centerY + Math.sin(perpAngle) * offset));
          const rb = this.spawnNpcVehicle(rbCat, rbX, rbY, perpAngle, rbRole);
          rb.isPoliceNpc = true;
          rb.isRoadblock = true;
          rb.policeTargetId = p.id;
          rb.aiDriver!.state = 'braking_stop';
          rb.aiDriver!.useCarWeapon = rbCat === 'tank';
          rb.aiDriver!.stayInCar = true;
        }

        // ロードブロック防衛人員（警官 / エージェント）を配置
        if (p.wantedLevel >= 3 && p.wantedLevel <= 4) {
          for (const offset of [-2.0, 2.0]) {
            const ped = this.spawnPedestrian('cop', centerX + Math.cos(perpAngle) * offset, centerY + Math.sin(perpAngle) * offset, undefined, 'pistol');
            ped.state = 'combat';
            ped.targetId = p.id;
          }
        } else if (p.wantedLevel === 5) {
          for (const offset of [-2.0, 2.0]) {
            const ped = this.spawnPedestrian('agent', centerX + Math.cos(perpAngle) * offset, centerY + Math.sin(perpAngle) * offset, undefined, offset < 0 ? 'shotgun' : 'silenced_smg');
            ped.state = 'combat';
            ped.targetId = p.id;
          }
        }
      }

      // Lv.6 軍隊フェーズ: 画面内へ軍人歩兵を展開して包囲網を敷く
      if (p.wantedLevel >= 6) {
        const nearbySoldiers = this.pedestrians.filter(
          (ped) => ped.alive && ped.role === 'soldier' && ped.targetId === p.id
        );
        if (nearbySoldiers.length < 6) {
          const sAngle = (this.world.elapsedSec * 2 + nearbySoldiers.length * 1.1) % (Math.PI * 2);
          const sx = Math.max(8, Math.min(this.world.map.width * this.world.map.tileSize - 8, p.x + Math.cos(sAngle) * 20));
          const sy = Math.max(8, Math.min(this.world.map.height * this.world.map.tileSize - 8, p.y + Math.sin(sAngle) * 20));
          const soldier = this.spawnPedestrian('soldier', sx, sy, undefined, 'smg');
          soldier.state = 'combat';
          soldier.targetId = p.id;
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
      }

      const targetSpeed = Math.hypot(target.vx, target.vy);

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
            // 4名が一列縦隊を形成しながら一斉降車（1名引きずり降ろし + 3名一斉射撃）
            for (let k = 0; k < 4; k++) {
              const sx = v.x - Math.cos(v.angle) * (k * 1.1);
              const sy = v.y - Math.sin(v.angle) * (k * 1.1) + 1.8;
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

      // 複数台による追撃戦術の役割分担（前方迎撃・ボックスイン vs リア追尾・急旋回ドリフト）
      const squad = pursuersByTarget.get(target.id) ?? [v];
      const squadIdx = squad.indexOf(v);
      const isInterceptor = squad.length >= 2 && squadIdx % 2 === 1;

      let aimX = target.x;
      let aimY = target.y;
      if (isInterceptor && targetSpeed > 3.0) {
        // 前方迎撃（ヘッドオン・ブロック）＆ ボックスイン
        const lookAhead = dist < 10 ? 0.45 : 1.1;
        aimX = target.x + target.vx * lookAhead;
        aimY = target.y + target.vy * lookAhead;
      }

      const desiredAngle = Math.atan2(aimY - v.y, aimX - v.x);
      const diff = angleDiff(desiredAngle, v.angle);
      const turnLimit = target.wantedLevel >= 3 ? 3.8 : 3.0;
      v.angle += Math.max(-turnLimit * dt, Math.min(turnLimit * dt, diff * 3.5));

      // 急旋回ドリフト追尾時はスキッドを有効化
      const currentSpeed = Math.hypot(v.vx, v.vy);
      v.skidding = Math.abs(diff) > 0.45 && currentSpeed > 8.0;
      v.braking = false;
      v.throttleActive = true;

      // ボックスイン: 前方迎撃車がプレイヤー正面至近に回り込んだら車体を横向きにして急制動
      if (isInterceptor && dist < 5.5 && targetSpeed > 2.5) {
        const pHeading = Math.atan2(target.vy, target.vx);
        const blockAngle = pHeading + Math.PI / 2;
        const blockDiff = angleDiff(blockAngle, v.angle);
        v.angle += Math.max(-4.5 * dt, Math.min(4.5 * dt, blockDiff * 4.0));
        v.braking = true;
        v.skidding = true;
        v.vx *= Math.max(0, 1 - 4 * dt);
        v.vy *= Math.max(0, 1 - 4 * dt);
      } else {
        const speed = this.getEffectiveMaxSpeed(v) * 0.85;
        v.vx = Math.cos(v.angle) * speed;
        v.vy = Math.sin(v.angle) * speed;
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

  private steerTowards(v: VehicleEntity, desiredAngle: number, speed: number, dt: number): void {
    const diff = angleDiff(desiredAngle, v.angle);
    const maxTurn = VEHICLES[v.category].turnRate * 1.4 * dt;
    v.angle += Math.max(-maxTurn, Math.min(maxTurn, diff * 3.0));
    v.braking = false;
    v.throttleActive = true;
    v.vx = Math.cos(v.angle) * speed;
    v.vy = Math.sin(v.angle) * speed;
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

  private updatePedestrians(dt: number): void {
    const tileSize = this.world.map.tileSize;
    for (let i = this.pedestrians.length - 1; i >= 0; i--) {
      const ped = this.pedestrians[i];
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
      if (ped.fireCooldown > 0) ped.fireCooldown = Math.max(0, ped.fireCooldown - dt);

      // 感電硬直中 (ElectroGun 照射中) は移動不能・痙攣
      if ((ped.shockProgress ?? 0) > 0) {
        continue;
      }

      if (ped.state === 'wait_crosswalk') {
        const tl = findTrafficLightAt(this.world.map, ped.x, ped.y);
        if (tl && getTrafficLightState(tl, this.world.elapsedSec, ped.angle) === 'red') {
          // 車両側が赤信号になったので横断開始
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
          ped.angle = Math.atan2(dy, dx);
          if (dist > 2.2) {
            ped.x += Math.cos(ped.angle) * 6.0 * dt;
            ped.y += Math.sin(ped.angle) * 6.0 * dt;
          } else {
            // 元のドライバーを引きずり降ろして強奪
            if (targetCar.isNpc && targetCar.driverId) {
              this.ejectDriverAsPedestrian(targetCar, 'flee', ped.id);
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
            ped.state = ped.targetId ? 'retaliate' : 'flee';
            ped.timer = 5.0;
          }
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
          ped.vx = Math.cos(ped.angle) * spd;
          ped.vy = Math.sin(ped.angle) * spd;
          ped.x += ped.vx * dt;
          ped.y += ped.vy * dt;
        } else {
          ped.vx = 0;
          ped.vy = 0;
        }
        continue;
      }

      if (ped.state === 'reviving' && ped.role === 'paramedic') {
        // 負傷者を探して蘇生処置
        const target = this.pedestrians.find(
          (other) => other.alive && other.downed && Math.hypot(other.x - ped.x, other.y - ped.y) < 16
        );
        if (target) {
          const dx = target.x - ped.x;
          const dy = target.y - ped.y;
          const dist = Math.hypot(dx, dy);
          ped.angle = Math.atan2(dy, dx);
          if (dist > 1.5) {
            ped.x += Math.cos(ped.angle) * 5.0 * dt;
            ped.y += Math.sin(ped.angle) * 5.0 * dt;
          } else {
            target.downed = false;
            target.hp = target.maxHp;
            target.state = 'walk';
            ped.state = 'walk';
          }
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

            if (ped.role === 'cop') {
              // 停止車両内ならドア付近で逮捕(BUSTED)、徒歩なら接触で逮捕(BUSTED)、射程内なら移動しながら射撃
              if (playerVeh && vehSpeed < 2.5 && dist <= 2.2) {
                this.world.bustPlayer(targetPlayer.id);
                continue;
              }
              if (!playerVeh && dist <= 1.6) {
                this.world.bustPlayer(targetPlayer.id);
                continue;
              }
              if (dist > 1.6) {
                ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                ped.y += Math.sin(ped.angle) * moveSpeed * dt;
              }
              if (dist <= 14.0 && ped.fireCooldown <= 0) {
                this.world.damagePlayer(targetPlayer.id, 10, null, KillCause.SUICIDE_OR_COP);
                ped.fireCooldown = 0.6;
              }
              continue;
            }

            if (ped.role === 'swat_trooper') {
              if (ped.state === 'arrest' && playerVeh && vehSpeed < 2.5) {
                if (dist > 2.2) {
                  ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                  ped.y += Math.sin(ped.angle) * moveSpeed * dt;
                } else {
                  this.world.forceExitVehicle(targetPlayer.id);
                  ped.state = 'combat';
                }
              } else {
                if (dist > 6.0) {
                  ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                  ped.y += Math.sin(ped.angle) * moveSpeed * dt;
                }
                if (dist <= 16.0 && ped.fireCooldown <= 0) {
                  this.world.damagePlayer(targetPlayer.id, 14, null, KillCause.SUICIDE_OR_COP);
                  ped.fireCooldown = 0.25;
                }
              }
              continue;
            }

            if (ped.role === 'agent') {
              if (playerVeh && vehSpeed < 2.5 && dist <= 2.4) {
                this.world.forceExitVehicle(targetPlayer.id);
              }
              if (dist > 2.2) {
                ped.x += Math.cos(ped.angle) * moveSpeed * dt;
                ped.y += Math.sin(ped.angle) * moveSpeed * dt;
              }
              if (dist <= 14.0 && ped.fireCooldown <= 0) {
                const dmg = ped.weaponId === 'shotgun' ? 28 : 16;
                this.world.damagePlayer(targetPlayer.id, dmg, null, KillCause.SUICIDE_OR_COP);
                ped.fireCooldown = ped.weaponId === 'shotgun' ? 0.7 : 0.22;
              }
              continue;
            }
          }

          const range = ped.state === 'arrest' ? 1.8 : 14.0;
          if (dist > range) {
            ped.x += Math.cos(ped.angle) * moveSpeed * dt;
            ped.y += Math.sin(ped.angle) * moveSpeed * dt;
          } else if (ped.fireCooldown <= 0) {
            if (targetPlayer) {
              this.world.damagePlayer(targetPlayer.id, ped.state === 'arrest' ? 15 : 10, null, KillCause.WEAPON);
            } else if (targetPed) {
              this.damagePedestrian(targetPed, 15);
            } else if (targetCar) {
              targetCar.hp = Math.max(0, targetCar.hp - 12);
            }
            ped.fireCooldown = 0.6;
          }
        }
      }
    }
  }

  dispatchEmergencyVehicle(kind: 'ambulance' | 'firetruck', targetX: number, targetY: number): VehicleEntity {
    const map = this.world.map;
    const facKind = kind === 'ambulance' ? 'hospital' : 'fire_station';
    const nearFacility = map.facilityZones.some(
      (f) => f.kind === facKind && Math.hypot(f.x - targetX, f.y - targetY) <= f.radius * 1.5
    );
    const spawnDist = nearFacility ? 18 : 34;
    const sx = Math.max(8, Math.min(map.width * map.tileSize - 8, targetX - spawnDist));
    const sy = Math.max(8, Math.min(map.height * map.tileSize - 8, targetY));
    const veh = this.spawnNpcVehicle(kind, sx, sy, 0, kind === 'ambulance' ? 'paramedic' : 'firefighter');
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
}
