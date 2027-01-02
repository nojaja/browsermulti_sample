import { vi } from 'vitest';
import { NpcPedestrianActor, PlayerActor } from '../../../src/game-app/game/CharacterActor';
import type { VehicleCategory } from '../../../src/game-app/game/constants';
import type { NpcPedRole } from '../../../src/game-app/game/npc/NpcTypes';
import { DamageAndCrimeResolver } from '../../../src/game-app/game/systems/combat/DamageAndCrimeResolver';
import { FireAndExplosionSystem } from '../../../src/game-app/game/systems/combat/FireAndExplosionSystem';
import { ProjectileSimulator } from '../../../src/game-app/game/systems/combat/ProjectileSimulator';
import { WeaponAndPickupSystem } from '../../../src/game-app/game/systems/combat/WeaponAndPickupSystem';
import { StandardVehicle, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import type { IWorldState } from '../../../src/game-app/game/WorldTypes';

/** 戦闘システム 4 クラスの組。 */
export interface CombatSystems {
  damage: DamageAndCrimeResolver;
  fire: FireAndExplosionSystem;
  projectile: ProjectileSimulator;
  weapon: WeaponAndPickupSystem;
}

/** プレイヤー追加時の任意設定。 */
export interface StubPlayerOptions {
  name?: string;
  angle?: number;
  z?: number;
  invulnTimer?: number;
}

/**
 * 戦闘システム（src/game-app/game/systems/combat/）が参照する最小限の world。
 * マップ・物理・NPC AI を持たないため、各処理の結果を数値で直接検証できる。
 * npcManager.damagePedestrian は HP を減らし、0 以下で死亡させるだけの簡易版。
 */
export class CombatStubWorld {
  readonly players = new Map<string, PlayerActor>();
  readonly vehicles = new Map<string, VehicleActor>();
  readonly npcManager = {
    pedestrians: [] as NpcPedestrianActor[],
    damagePedestrian: vi.fn((ped: NpcPedestrianActor, amount: number, _attackerId?: string | null) => {
      ped.hp -= amount;
      if (ped.hp <= 0) ped.alive = false;
    }),
    notifyDangerEvent: vi.fn(),
  };
  readonly rules = {
    config: { copsEnabled: false, maxWantedLevel: 6 },
    recordKill: vi.fn((): number => 0),
  };
  readonly mapQuery = { selectSafeSpawnPoint: vi.fn(() => ({ x: 50, y: 60 })) };
  readonly vehiclePhysics = {
    exitVehicle: vi.fn((p: PlayerActor) => {
      p.vehicleId = null;
    }),
    applyVehicleQuadrantDamage: vi.fn(),
  };
  readonly resolveActorVehicleBlocking = vi.fn();
  readonly random = {
    /**
     * 固定の乱数値を返す。
     * @returns randomValue
     */
    next: (): number => this.randomValue,
  };
  randomValue = 0.5;
  groundZ = 0;
  /** 街の上に重なる高架の床版（endX より先は床版が無い） */
  deck: { z: number; endX: number } | null = null;
  private wall: { axis: 'x' | 'y'; min: number; max: number; z?: number } | null = null;

  readonly playerCorpses: IWorldState['playerCorpses'] = [];
  readonly recentScorePopups: IWorldState['recentScorePopups'] = [];
  readonly recentKills: IWorldState['recentKills'] = [];
  readonly recentHudNotices: IWorldState['recentHudNotices'] = [];
  readonly recentWantedIncreases: IWorldState['recentWantedIncreases'] = [];
  readonly recentMeleeHits: IWorldState['recentMeleeHits'] = [];
  readonly recentSparks: IWorldState['recentSparks'] = [];
  readonly recentBloodSparks: IWorldState['recentBloodSparks'] = [];
  readonly recentMolotovImpacts: IWorldState['recentMolotovImpacts'] = [];
  readonly recentExplosions: IWorldState['recentExplosions'] = [];
  readonly recentShots: IWorldState['recentShots'] = [];
  readonly recentWaterJets: IWorldState['recentWaterJets'] = [];
  readonly recentPickups: IWorldState['recentPickups'] = [];
  readonly activeLightningArcs: IWorldState['activeLightningArcs'] = [];
  readonly projectiles: IWorldState['projectiles'] = [];
  readonly fireZones: IWorldState['fireZones'] = [];
  readonly guards: IWorldState['guards'] = [];
  readonly hazards: IWorldState['hazards'] = [];
  readonly pickups: IWorldState['pickups'] = [];

  private entitySeq = 0;
  private numericSeq = 0;

  /**
   * 接頭辞付きの連番 ID を払い出す。
   * @param prefix ID 接頭辞
   * @returns `${prefix}_${連番}`
   */
  allocateEntityId(prefix: string): string {
    this.entitySeq += 1;
    return `${prefix}_${this.entitySeq}`;
  }

  /**
   * 数値連番を払い出す。
   * @returns 1 から始まる連番
   */
  allocateNumericSeq(): number {
    this.numericSeq += 1;
    return this.numericSeq;
  }

  /**
   * 地面高度を返す（街は全域一定。高架の近くの高さを渡したときだけ床版の高さ）。
   * @param x X 座標
   * @param _y Y 座標
   * @param z 調べる人・物の高さ
   * @returns 地面高度
   */
  getGroundElevationAt(x = 0, _y = 0, z?: number): number {
    const { deck } = this;
    return deck && z !== undefined && x < deck.endX && z >= deck.z - 1.5 ? deck.z : this.groundZ;
  }

  /**
   * 障害物判定（setWall で設定した帯状の壁だけを判定する）。
   * @param x X 座標
   * @param y Y 座標
   * @param _radius 半径
   * @param z 調べる物の高さ
   * @returns 障害物なら true
   */
  isPointBlocked(x: number, y: number, _radius?: number, z?: number): boolean {
    if (!this.wall || (this.wall.z !== undefined && this.wall.z !== z)) return false;
    const v = this.wall.axis === 'x' ? x : y;
    return v >= this.wall.min && v <= this.wall.max;
  }

  /**
   * 指定軸の座標が [min, max] にある地点を壁にする。
   * @param axis 判定する軸
   * @param min 壁の始まり
   * @param max 壁の終わり（既定は無限遠）
   * @param z 壁のある段の高さ（省略時はどの高さでも当たる）
   */
  setWall(axis: 'x' | 'y', min: number, max = Infinity, z?: number): void {
    this.wall = { axis, min, max, z };
  }

  /**
   * 徒歩・無敵なしのプレイヤーを追加する。
   * @param id プレイヤー ID
   * @param x X 座標
   * @param y Y 座標
   * @param opts 任意設定
   * @returns 追加したプレイヤー
   */
  addPlayer(id: string, x: number, y: number, opts: StubPlayerOptions = {}): PlayerActor {
    const p = new PlayerActor({
      id,
      name: opts.name ?? id,
      isBot: false,
      colorIndex: 0,
      x,
      y,
      z: opts.z ?? 0,
      angle: opts.angle ?? 0,
    });
    p.invulnTimer = opts.invulnTimer ?? 0;
    this.players.set(id, p);
    return p;
  }

  /**
   * NPC 歩行者を追加する。
   * @param id 歩行者 ID
   * @param x X 座標
   * @param y Y 座標
   * @param role 役割
   * @param hp 初期 HP
   * @returns 追加した歩行者
   */
  addPed(id: string, x: number, y: number, role: NpcPedRole = 'civilian', hp = 100): NpcPedestrianActor {
    const ped = new NpcPedestrianActor({ id, role, x, y, hp, maxHp: hp });
    this.npcManager.pedestrians.push(ped);
    return ped;
  }

  /**
   * 車両を追加する。
   * @param id 車両 ID
   * @param category 車種
   * @param x X 座標
   * @param y Y 座標
   * @param angle 向き [rad]
   * @returns 追加した車両
   */
  addVehicle(id: string, category: VehicleCategory, x: number, y: number, angle = 0): VehicleActor {
    const v = new StandardVehicle(category, id, undefined, x, y, angle);
    this.vehicles.set(id, v);
    return v;
  }

  /**
   * プレイヤーを車両に乗せる。
   * @param p プレイヤー
   * @param v 車両
   */
  board(p: PlayerActor, v: VehicleActor): void {
    p.vehicleId = v.id;
    v.driverId = p.id;
  }

  /**
   * IWorldState として扱う。
   * @returns 自身
   */
  asWorld(): IWorldState {
    return this as unknown as IWorldState;
  }
}

/**
 * スタブ world と戦闘システム一式を生成する。
 * @returns world と各システム
 */
export function createCombatFixture(): { world: CombatStubWorld } & CombatSystems {
  const world = new CombatStubWorld();
  const w = world.asWorld();
  const damage = new DamageAndCrimeResolver(w);
  const fire = new FireAndExplosionSystem(w, damage);
  const projectile = new ProjectileSimulator(w, damage, fire);
  const weapon = new WeaponAndPickupSystem(w, damage, fire);
  return { world, damage, fire, projectile, weapon };
}
