import {
  PLAYER_VISIBILITY_RADIUS,
  VehicleCategory,
  WANTED_LEVELS,
  WeaponId,
} from '../constants';
import {
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../../map/MapData';
import { POLICE_DESPAWN_DISTANCE } from '../config/npcConfig';
import { KillCause } from '../rules/GameRules';
import type { PlayerEntity, VehicleEntity, WorldState } from '../WorldState';
import type { NpcDriverRole, NpcPedRole } from './NpcTypes';
import { angleDiff } from './RoadNavigation';
import type { NpcVehicleManager } from './NpcVehicleManager';

export function hasLineOfSightInMap(
  map: WorldState['map'],
  x1: number,
  y1: number,
  x2: number,
  y2: number
): boolean {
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

export function isRestrictedRoadArea(map: WorldState['map'], x: number, y: number): boolean {
  const tx = Math.floor(x / map.tileSize);
  const ty = Math.floor(y / map.tileSize);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
  const tile = map.tiles[ty * map.width + tx];
  return tile === TileType.BUILDING || tile === TileType.WATER || tile === TileType.RAIL;
}

/**
 * 手配度 Lv.1〜Lv.6 に応じた警察・SWAT・FBI・軍の派遣、追跡、ロードブロック配置、視認判定を担当するシステム。
 */
export class PoliceDispatchSystem {
  readonly policeSpottingPlayer = new Map<string, boolean>();
  private roadblockSpawnedForLevel = new Map<string, number>();

  constructor(
    private readonly world: WorldState,
    private readonly manager: NpcVehicleManager
  ) {}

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
          if (!this.world.isOutsideAllPlayersVisibility(sx, sy)) continue;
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
          const copCar = this.manager.spawnNpcVehicle(copCat, sx, sy, angle + Math.PI, role);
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
            const rb = this.manager.spawnNpcVehicle(rbCat, pos.x, pos.y, placement.rbAngle, rbRole);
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
              if (!this.world.isOutsideAllPlayersVisibility(px, py)) return;
              const weapon: WeaponId =
                pedRole === 'agent' ? (idx === 0 ? 'shotgun' : 'silenced_smg') : 'pistol';
              const ped = this.manager.spawnPedestrian(pedRole, px, py, undefined, weapon);
              ped.state = 'combat';
              ped.targetId = p.id;
            });
          }
        }
      }

      // Lv.6 軍隊フェーズ: 全プレイヤー可視範囲外から軍人歩兵を展開して包囲網を敷く
      if (p.wantedLevel >= 6) {
        const nearbySoldiers = this.manager.pedestrians.filter(
          (ped) => ped.alive && ped.role === 'soldier' && ped.targetId === p.id
        );
        if (nearbySoldiers.length < 6) {
          const sAngle = (this.world.elapsedSec * 2 + nearbySoldiers.length * 1.1) % (Math.PI * 2);
          const sx = Math.max(8, Math.min(this.world.map.width * this.world.map.tileSize - 8, p.x + Math.cos(sAngle) * (PLAYER_VISIBILITY_RADIUS + 2)));
          const sy = Math.max(8, Math.min(this.world.map.height * this.world.map.tileSize - 8, p.y + Math.sin(sAngle) * (PLAYER_VISIBILITY_RADIUS + 2)));
          if (this.world.isOutsideAllPlayersVisibility(sx, sy)) {
            const soldier = this.manager.spawnPedestrian('soldier', sx, sy, undefined, 'smg');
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
      if (dist < 40 && (dist < 14 || hasLineOfSightInMap(this.world.map, v.x, v.y, target.x, target.y))) {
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
      const targetInRestricted = isRestrictedRoadArea(this.world.map, target.x, target.y);
      if (targetInRestricted) {
        const aheadX = v.x + Math.cos(v.angle) * this.world.map.tileSize * 0.9;
        const aheadY = v.y + Math.sin(v.angle) * this.world.map.tileSize * 0.9;
        if (dist < 14 || isRestrictedRoadArea(this.world.map, aheadX, aheadY)) {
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
              const ped = this.manager.spawnPedestrian('cop', sx, sy, undefined, 'pistol');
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
              const ped = this.manager.spawnPedestrian('swat_trooper', sx, sy, undefined, 'smg');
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
              const ped = this.manager.spawnPedestrian(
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
      const policeMaxSpd = this.manager.getEffectiveMaxSpeed(v) * (target.wantedLevel >= 3 ? 0.95 : 0.85);
      const shouldCheckAvoid =
        !shouldBoxInFront &&
        dist > 10 &&
        ((v.aiDriver?.avoidanceMode ?? 'none') !== 'none' || Math.abs(diff) <= 0.45);
      if (
        shouldCheckAvoid &&
        this.manager.trafficManager.tryObstacleAvoidance(v, dt, policeMaxSpd, target.vehicleId, false)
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
    for (const ped of this.manager.pedestrians) {
      if (!ped.alive || !ped.targetId) continue;
      if (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent' || ped.role === 'soldier') {
        const target = this.world.players.get(ped.targetId);
        if (target && target.alive && target.wantedLevel > 0) {
          const d = Math.hypot(target.x - ped.x, target.y - ped.y);
          if (d < 28 && (d < 12 || hasLineOfSightInMap(this.world.map, ped.x, ped.y, target.x, target.y))) {
            spottedSet.add(target.id);
          }
        }
      }
    }

    for (const p of this.world.players.values()) {
      this.policeSpottingPlayer.set(p.id, spottedSet.has(p.id));
    }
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
          if (!this.world.isOutsideAllPlayersVisibility(cx, cy)) continue;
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
      this.world.isOutsideAllPlayersVisibility((t.tx + 0.5) * ts, (t.ty + 0.5) * ts)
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
