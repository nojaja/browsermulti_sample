import { describe, expect, it, vi } from 'vitest';
import type { PlayerActor } from '../src/game-app/game/CharacterActor';
import {
  PARAMEDIC_REVIVE_INTERVAL_SEC,
  PED_DESPAWN_DISTANCE,
  PEDESTRIAN_CORPSE_DURATION_SEC,
  POLICE_DESPAWN_DISTANCE,
} from '../src/game-app/game/config/npcConfig';
import { CRIME_SCORE_WEIGHTS } from '../src/game-app/game/constants';
import { NpcPedestrianManager } from '../src/game-app/game/npc/NpcPedestrianManager';
import type { NpcDriverRole, NpcPedRole } from '../src/game-app/game/npc/NpcTypes';
import type { INpcVehicleManager, NpcPedestrian } from '../src/game-app/game/WorldTypes';
import { type BiomeSpawnConfig, TileType } from '../src/map/MapData';
import { doorExitPoint, runBoarding } from './helpers/boarding';
import { addNpcVehicle, internals, makeZone, TrafficStubWorld } from './helpers/trafficStubWorld';

const HALF_PI = Math.PI / 2;

/** NpcPedestrianManager の内部の部品（歩行・戦闘・回避はここでは固定の動きにする） */
interface Parts {
  dodge: {
    gridsBuiltForTick: boolean;
    steerPedAroundObstacles: (ped: NpcPedestrian, x: number, y: number) => number;
    approachVehicleToEnter: () => boolean;
    rebuildActorSpatialGrid: () => void;
    rebuildVehicleSpatialGrid: () => void;
  };
  combatAi: { updateCombatOrArrestPedestrian: () => void };
  walkAndCarTheft: Record<
    | 'updateWaitCrosswalkPedestrian'
    | 'updateStealCarPedestrian'
    | 'updateFirefightingPedestrian'
    | 'updateWalkingPedestrian',
    (ped: NpcPedestrian, dt: number) => void
  > & { findUnblockedWalkAngle: () => number };
}

/**
 * 歩行者マネージャーと依存スタブを作る（地面は高さ 0、歩行者は歩行処理では動かない）
 * @returns ハーネス
 */
function createPeds() {
  const world = Object.assign(new TrafficStubWorld(100, 100), {
    getGroundElevationAt: vi.fn((_x: number, _y: number) => 0),
    getVehicleTopAtPoint: vi.fn(() => null),
    moveActorOnFoot: vi.fn((a: { x: number; y: number }, dx: number, dy: number) => {
      a.x += dx;
      a.y += dy;
    }),
    recentShots: [] as object[],
    recentExplosions: [] as object[],
    playerCorpses: [] as object[],
    guards: [] as object[],
    random: { next: vi.fn(() => 0) },
    rules: { addActionPoints: vi.fn(), config: { copsEnabled: true } },
    addCrimeScore: vi.fn(),
    forceExitVehicle: vi.fn(),
  });
  const findNearestRevivablePatient = vi.fn((): NpcPedestrian | undefined => undefined);
  let seq = 0;
  const allocateSeq = vi.fn(() => {
    seq += 1;
    return seq;
  });
  const manager = { allocateSeq, emergencyManager: { findNearestRevivablePatient } };
  const peds = new NpcPedestrianManager(world.asWorld(), manager as unknown as INpcVehicleManager);
  const parts = internals<Parts>(peds);
  const steer = vi
    .spyOn(parts.dodge, 'steerPedAroundObstacles')
    .mockImplementation((ped, x, y) => Math.atan2(y - ped.y, x - ped.x));
  const approach = vi.spyOn(parts.dodge, 'approachVehicleToEnter').mockReturnValue(true);
  const combat = vi.spyOn(parts.combatAi, 'updateCombatOrArrestPedestrian').mockReturnValue();
  const walk = vi.spyOn(parts.walkAndCarTheft, 'updateWalkingPedestrian').mockReturnValue();
  /**
   * 歩行者を足す
   * @param role - 役割
   * @param x - X
   * @param extra - 上書きする項目
   * @returns 歩行者（向きは 0）
   */
  const add = (role: NpcPedRole = 'civilian', x = 0, extra: Partial<NpcPedestrian> = {}): NpcPedestrian =>
    Object.assign(peds.spawnPedestrian(role, x, 0), { angle: 0 }, extra);
  return { world, peds, parts, steer, approach, combat, walk, add, allocateSeq, findNearestRevivablePatient };
}

describe('歩行者の生成', () => {
  it('通し番号から ID・数値 ID・向きを決め、地面の高さに立たせる', () => {
    const { world, peds, allocateSeq } = createPeds();
    allocateSeq.mockReturnValue(29010);
    world.getGroundElevationAt.mockImplementation((x, y) => x + y / 10);
    const ped = peds.spawnPedestrian('cop', 3, 5, 'gang', 'pistol');
    expect(ped).toMatchObject({ id: 'ped_29010', numericId: 30010, role: 'cop', state: 'walk', x: 3, y: 5, z: 3.5 });
    expect(ped).toMatchObject({ hansyaId: 'gang', weaponId: 'pistol' });
    expect(ped.angle).toBeCloseTo((29010 * 0.7) % (Math.PI * 2), 9);
    expect(peds.spawnPedestrian('civilian', 0, 0).weaponId).toBe('fist');
    expect(peds.pedestrians).toHaveLength(2);
  });

  it('特別な役割は、ゾーンの割合（1000 分率）の順に区間で割り当てる', () => {
    const { peds } = createPeds();
    const zone = makeZone({
      mugger_ratio: 125,
      carthief_ratio: 125,
      side_by_side_walker_ratio: 125,
      hansya_char_ratio: 125,
      police_ped_ratio: 125,
    });
    const rolls = [0, 0.12, 0.125, 0.24, 0.25, 0.37, 0.375, 0.49, 0.5, 0.62, 0.625, 0.999, 1.05, -0.6];
    expect(rolls.map((r) => peds.pickPedRoleForZone(zone, r))).toEqual([
      'mugger',
      'mugger',
      'car_thief',
      'car_thief',
      'side_by_side_walker',
      'side_by_side_walker',
      'hansya_member',
      'hansya_member',
      'cop',
      'cop',
      'civilian',
      'civilian',
      'mugger',
      'hansya_member',
    ]);
    expect(peds.pickPedRoleForZone(null, 0)).toBe('civilian');
  });

  it('割合の合計が 1000 を超えたら合計で割り、負の割合は 0 とみなし、バイオームの設定を優先する', () => {
    const { peds } = createPeds();
    const zone = makeZone({
      mugger_ratio: 400,
      carthief_ratio: 400,
      side_by_side_walker_ratio: 400,
      hansya_char_ratio: 400,
      police_ped_ratio: 400,
    });
    expect([0.19, 0.21, 0.41, 0.61, 0.81, 0.99].map((r) => peds.pickPedRoleForZone(zone, r))).toEqual([
      'mugger',
      'car_thief',
      'side_by_side_walker',
      'hansya_member',
      'cop',
      'cop',
    ]);
    const biome = {
      mugger_ratio: -500,
      carthief_ratio: -1,
      side_by_side_walker_ratio: -1,
      hansya_char_ratio: -1,
      police_ped_ratio: 1000,
    } as unknown as BiomeSpawnConfig;
    expect(peds.pickPedRoleForZone(zone, 0, biome)).toBe('cop');
    expect(peds.pickPedRoleForZone(zone, 0.99, biome)).toBe('cop');
  });
});

describe('歩行者への攻撃', () => {
  it.each<[NpcPedRole, number]>([
    ['cop', CRIME_SCORE_WEIGHTS.copKill],
    ['swat_trooper', CRIME_SCORE_WEIGHTS.swatKill],
    ['agent', CRIME_SCORE_WEIGHTS.agentKill],
    ['soldier', CRIME_SCORE_WEIGHTS.militaryKill],
    ['civilian', CRIME_SCORE_WEIGHTS.civilianKill],
  ])('プレイヤーが %s を倒すと、犯罪点 %d が付く', (role, score) => {
    const { world, peds, add } = createPeds();
    world.addPlayer('hero', 0, 0);
    const ped = add(role, 0, { vx: 3, vy: 4 });
    peds.damagePedestrian(ped, 9999, 'hero');
    expect(ped).toMatchObject({ hp: 0, alive: false, downed: true, state: 'dead', vx: 0, vy: 0 });
    expect(ped.timer).toBe(PEDESTRIAN_CORPSE_DURATION_SEC);
    expect(world.addCrimeScore.mock.calls).toEqual([['hero', score]]);
  });

  it('プレイヤー以外の攻撃・警察なしのルールでは、犯罪点を付けない', () => {
    const { world, peds, add } = createPeds();
    peds.damagePedestrian(add(), 9999);
    peds.damagePedestrian(add(), 9999, 'npc_x');
    world.addPlayer('hero', 0, 0);
    world.rules.config.copsEnabled = false;
    peds.damagePedestrian(add(), 9999, 'hero');
    expect(peds.pedestrians.map((p) => p.state)).toEqual(['dead', 'dead', 'dead']);
    expect(world.addCrimeScore).not.toHaveBeenCalled();
  });

  it('死体・爆発で吹き飛んでいる最中の人には、ダメージを与えない', () => {
    const { peds, add } = createPeds();
    const flying = add('civilian', 0, { pendingExplosionKill: { attackerId: null } as never });
    const vanished = add('civilian', 0, { alive: false });
    const dead = add('civilian', 0, { state: 'dead' });
    const hp = flying.hp;
    for (const ped of [flying, vanished, dead]) peds.damagePedestrian(ped, 5);
    expect([flying.hp, vanished.hp, dead.hp]).toEqual([hp, hp, hp]);
    peds.killPedestrian(dead, 3);
    expect(dead.alive).toBe(true);
  });

  it.each<NpcPedRole>(['cop', 'swat_trooper', 'agent', 'soldier', 'hansya_member'])(
    '%s は攻撃者へ反撃するが、戦闘中や攻撃者不明なら状態を変えない',
    (role) => {
      const { peds, add } = createPeds();
      const ped = add(role);
      peds.damagePedestrian(ped, 1);
      expect(ped.state).toBe('walk');
      peds.damagePedestrian(ped, 1, 'enemy');
      expect([ped.state, ped.targetId]).toEqual(['retaliate', 'enemy']);
      Object.assign(ped, { state: 'combat', targetId: 'other' });
      peds.damagePedestrian(ped, 1, 'enemy');
      expect([ped.state, ped.targetId]).toEqual(['combat', 'other']);
    },
  );

  it('市民は攻撃者から遠ざかる向きへ逃げ、逃走中に撃たれたら逃げ直す', () => {
    const { world, peds, add } = createPeds();
    world.addPlayer('hero', 0, 5);
    const other = add('civilian', 9);
    const ped = add('civilian', 0);
    peds.damagePedestrian(ped, 1, 'hero');
    expect([ped.state, ped.angle]).toEqual(['flee', -HALF_PI]);
    peds.damagePedestrian(ped, 1, other.id);
    expect(ped.angle).toBeCloseTo(Math.PI, 9);
    expect(ped.fleeOriginX).toBe(0);
    for (const angle of [0.7, 2.5]) {
      for (const attacker of [null, 'nobody']) {
        Object.assign(ped, { state: 'walk', angle });
        peds.damagePedestrian(ped, 1, attacker);
        expect(ped.state).toBe('flee');
        expect(ped.angle).toBeCloseTo(angle, 9);
      }
    }
  });

  it('逃げない役割・状態の人は、撃たれても逃げ出さない', () => {
    const { peds, add } = createPeds();
    const thief = add('car_thief', 0, { state: 'flee', angle: 1 });
    const busy = add('civilian', 0, { state: 'reclaim_car' });
    for (const ped of [thief, busy]) peds.damagePedestrian(ped, 1);
    expect([thief.fleeOriginX, busy.state]).toEqual([undefined, 'reclaim_car']);
  });
});

describe('周囲の危険への反応', () => {
  it('危険には 20m ちょうどまで反応する', () => {
    const { peds, add } = createPeds();
    const [near, far] = [add('civilian', 20), add('civilian', 20.1)];
    peds.alertPedestriansToDanger(0, 0);
    expect([near.state, far.state]).toEqual(['flee', 'walk']);
  });

  it.each([
    [{ weaponId: 'pistol' }, true],
    [{ weaponId: 'pistol', isSilenced: true }, false],
    [{ weaponId: 'fist' }, false],
    [{ weaponId: 'grenade' }, false],
    [{ weaponId: 'silenced_smg' }, false],
    [{ weaponId: 'unknown' }, true],
  ])('発砲 %o の音に反応するか: %s', (shot, reacts) => {
    const { world, peds, add } = createPeds();
    const ped = add();
    world.recentShots.push({ x: 5, y: 0, ...shot });
    peds.updatePedestrians(0.1);
    expect(ped.state).toBe(reacts ? 'flee' : 'walk');
  });

  it('爆発と、12m ちょうどまでの死体から逃げる', () => {
    const { world, peds, add } = createPeds();
    const [near, far] = [add('civilian', 12), add('civilian', 12.1)];
    world.playerCorpses.push({ x: 0, y: 0 });
    peds.updatePedestrians(0.1);
    expect([near.state, far.state]).toEqual(['flee', 'walk']);
    world.playerCorpses.length = 0;
    world.recentExplosions.push({ x: 13, y: 0 });
    peds.updatePedestrians(0.1);
    expect(far.state).toBe('flee');
  });

  it('斜めの死体は直線距離で判定し、消えた死体は次のフレームに残らない', () => {
    const { peds, add } = createPeds();
    const corpse = add('civilian', 9, { y: 9 });
    const ped = add();
    peds.killPedestrian(corpse);
    peds.updatePedestrians(0.1);
    expect(ped.state).toBe('walk');
    corpse.y = 0;
    peds.updatePedestrians(0.1);
    expect([ped.state, ped.angle]).toEqual(['flee', Math.PI]);
    Object.assign(ped, { state: 'walk' });
    peds.pedestrians.splice(0, 1);
    peds.updatePedestrians(0.1);
    expect(ped.state).toBe('walk');
  });
});

describe('車両から降りる運転手', () => {
  it.each<[NpcDriverRole | undefined, NpcPedRole, string]>([
    ['hansya', 'hansya_member', 'pistol'],
    ['police', 'cop', 'fist'],
    ['swat', 'swat_trooper', 'fist'],
    ['agent', 'agent', 'fist'],
    ['military', 'soldier', 'fist'],
    ['paramedic', 'paramedic', 'fist'],
    ['firefighter', 'firefighter', 'fist'],
    ['car_thief', 'car_thief', 'fist'],
    ['bus_driver', 'civilian', 'fist'],
    [undefined, 'civilian', 'fist'],
  ])('%s は %s（武器 %s）として降りる', (driverRole, pedRole, weapon) => {
    const { world, peds } = createPeds();
    const v = addNpcVehicle(world, 'v', 'compact', 0, 0, 0, driverRole ? { role: driverRole } : null);
    expect(peds.ejectDriverAsPedestrian(v, 'combat', null)).toMatchObject({ role: pedRole, weaponId: weapon });
  });

  it('右側の扉から降り、車両は無人になってドアが開く', () => {
    const { world, peds, allocateSeq } = createPeds();
    allocateSeq.mockReturnValue(29001);
    world.getGroundElevationAt.mockImplementation((x) => x);
    const v = addNpcVehicle(world, 'v', 'compact', 10, 20, 0.5);
    v.hansyaId = 'gang';
    const ped = peds.ejectDriverAsPedestrian(v, 'flee', 'foe') as NpcPedestrian;
    expect(ped).toMatchObject({ id: 'driver_v_29001', numericId: 30001, state: 'flee', timer: 6, targetId: 'foe' });
    expect(ped).toMatchObject({ sourceVehicleId: 'v', hansyaId: 'gang', fleeOriginX: 10, fleeOriginY: 20 });
    expect(ped.boarding).toMatchObject({ kind: 'exit', vehicleId: 'v', side: 1, hurried: true });
    expect(v).toMatchObject({ driverId: null, isNpc: false, doorTimer: 0.4 });
    expect(runBoarding(world.asWorld(), ped).events).toEqual(['doorOpened', 'finished']);
    // 車の外を向いて立つ
    expect(ped.angle).toBeCloseTo(0.5 + HALF_PI, 9);
    const stand = doorExitPoint(v, 1);
    expect(ped.x).toBeCloseTo(stand.x, 9);
    expect(ped.y).toBeCloseTo(stand.y, 9);
    expect(ped.z).toBeCloseTo(ped.x, 9);
    expect(peds.pedestrians).toEqual([ped]);
    expect(peds.ejectDriverAsPedestrian(v, 'flee', null)).toBeNull();
  });

  it('爆発した車両のドアは動かさず、長く開いているドアは短くしない', () => {
    const { world, peds } = createPeds();
    const wreck = addNpcVehicle(world, 'w', 'compact', 0, 0);
    wreck.exploded = true;
    expect(peds.ejectDriverAsPedestrian(wreck, 'walk', null)?.timer).toBe(4);
    const open = addNpcVehicle(world, 'o', 'compact', 0, 0);
    open.doorTimer = 2;
    peds.ejectDriverAsPedestrian(open, 'walk', null);
    expect([wreck.doorTimer, open.doorTimer]).toEqual([0, 2]);
  });

  it('カージャックされた運転手は 2 秒間倒れ、空の車両からは誰も出ない', () => {
    const { world, peds } = createPeds();
    const v = addNpcVehicle(world, 'v', 'compact', 7, 8);
    expect(peds.ejectDriverForCarjack(v, 'thief', 'thief')).toMatchObject({
      state: 'knockdown',
      downed: true,
      timer: 2,
      targetId: 'thief',
      fleeOriginX: 7,
      fleeOriginY: 8,
    });
    expect(peds.ejectDriverForCarjack(v, 'thief', 'thief')).toBeNull();
  });
});

describe('1 フレームの更新', () => {
  it('更新中は空間グリッドを作り直し、生きているプレイヤーだけを歩行処理へ渡す', () => {
    const { world, peds, parts, walk, add } = createPeds();
    const actors = vi.spyOn(parts.dodge, 'rebuildActorSpatialGrid');
    const vehicles = vi.spyOn(parts.dodge, 'rebuildVehicleSpatialGrid');
    const hero: PlayerActor = world.addPlayer('hero', 0, 0);
    world.addPlayer('ghost', 0, 0).alive = false;
    const ped = add();
    peds.updatePedestrians(0.1);
    peds.updatePedestrians(0.1);
    expect(walk.mock.lastCall).toEqual([ped, 0.1, [hero]]);
    expect([actors.mock.calls.length, vehicles.mock.calls.length, parts.dodge.gridsBuiltForTick]).toEqual([2, 2, true]);
  });

  it('タイマーを減らし、移動した距離から速度を求める', () => {
    const { peds, walk, add } = createPeds();
    const ped = add('civilian', 5, { timer: 1, avoidTimer: 0.5, fireCooldown: 1 });
    walk.mockImplementation((p) => {
      p.x += 1;
      p.y -= 2;
    });
    peds.updatePedestrians(0.25);
    expect(ped).toMatchObject({ timer: 0.75, avoidTimer: 0.25, fireCooldown: 0.75, vx: 4, vy: -8 });
    peds.updatePedestrians(2);
    expect(ped).toMatchObject({ timer: 0, avoidTimer: 0, vx: 0.5, vy: -1 });
    peds.updatePedestrians(0);
    expect(ped).toMatchObject({ vx: 0.5, vy: -1 });
  });

  it.each<[string, Partial<NpcPedestrian>]>([
    ['倒れた', { downed: true }],
    ['死亡した', { alive: false }],
    ['気絶した', { state: 'knockdown' }],
  ])('移動処理の中で%s人の速度は、書き換えない', (_label, change) => {
    const { peds, walk, add } = createPeds();
    const ped = add('civilian', 0, { vx: 7, vy: 8 });
    walk.mockImplementation((p) => {
      Object.assign(p, change, { x: p.x + 1 });
    });
    peds.updatePedestrians(0.1);
    expect(ped).toMatchObject({ vx: 7, vy: 8 });
  });

  it('感電中は動かず、速度が 2 割に落ちる', () => {
    const { peds, walk, add } = createPeds();
    const ped = add('civilian', 0, { shockProgress: 0.5, vx: 10, vy: -5 });
    peds.updatePedestrians(0.1);
    expect(walk).not.toHaveBeenCalled();
    expect(ped.vx).toBeCloseTo(2, 9);
    expect(ped.vy).toBeCloseTo(-1, 9);
  });

  it('水に沈んだ人は死亡する', () => {
    const { world, peds, add } = createPeds();
    world.map.tiles.fill(TileType.WATER);
    const ped = add('civilian', 5);
    peds.updatePedestrians(0.1);
    expect(ped.state).toBe('dead');
  });

  it.each([
    ['wait_crosswalk', 'updateWaitCrosswalkPedestrian'],
    ['steal_car', 'updateStealCarPedestrian'],
    ['firefighting', 'updateFirefightingPedestrian'],
    ['walk', 'updateWalkingPedestrian'],
  ] as const)('状態 %s は %s が動かす', (state, method) => {
    const { peds, parts, add } = createPeds();
    const step = vi.spyOn(parts.walkAndCarTheft, method).mockReturnValue();
    const ped = add('civilian', 0, { state });
    peds.updatePedestrians(0.1);
    expect(step.mock.calls.map((c) => c.slice(0, 2))).toEqual([[ped, 0.1]]);
  });

  it.each(['retaliate', 'combat', 'arrest'] as const)('状態 %s は戦闘 AI が動かす', (state) => {
    const { peds, combat, add } = createPeds();
    const ped = add('cop', 0, { state });
    peds.updatePedestrians(0.1);
    expect(combat.mock.calls).toEqual([[ped, 0.1]]);
  });

  it('ミッションの対象は歩き回らないが、ほかの状態では動く', () => {
    const { peds, walk, combat, add } = createPeds();
    const ped = add('civilian', 0, { missionOwnerId: 'hero' });
    peds.updatePedestrians(0.1);
    expect(walk).not.toHaveBeenCalled();
    ped.state = 'combat';
    peds.updatePedestrians(0.1);
    expect(combat).toHaveBeenCalledTimes(1);
  });
});

describe('消える条件', () => {
  /**
   * プレイヤーから distance 離れた歩行者が 1 フレーム後に残るか
   * @param distance - プレイヤーとの距離
   * @param role - 役割
   * @param extra - 上書きする項目
   * @param prepare - 更新前の準備
   * @returns 残っていれば true
   */
  function remains(
    distance: number,
    role: NpcPedRole = 'civilian',
    extra: Partial<NpcPedestrian> = {},
    prepare?: (world: ReturnType<typeof createPeds>['world']) => void,
  ): boolean {
    const { world, peds, add } = createPeds();
    world.addPlayer('hero', 0, 0);
    add(role, distance, { state: 'arrest', ...extra });
    prepare?.(world);
    peds.updatePedestrians(0.01);
    return peds.pedestrians.length === 1;
  }

  it('市民は 85m、警察は 140m ちょうどから、見えなければ消える', () => {
    expect([remains(PED_DESPAWN_DISTANCE - 0.1), remains(PED_DESPAWN_DISTANCE)]).toEqual([true, false]);
    for (const role of ['cop', 'swat_trooper', 'agent', 'soldier'] as const) {
      expect([remains(POLICE_DESPAWN_DISTANCE - 0.1, role), remains(POLICE_DESPAWN_DISTANCE, role)]).toEqual([
        true,
        false,
      ]);
    }
    // 斜めの距離でも同じ（60m, 60m = 84.9m）
    expect([remains(60, 'civilian', { y: 60 }), remains(60, 'civilian', { y: 61 })]).toEqual([true, false]);
  });

  it('見えている人・ミッションの対象・救護中の人は、遠くても消えない', () => {
    /**
     * 常に見えている世界にする
     * @param world - ワールド
     */
    const visible = (world: TrafficStubWorld): void => {
      world.outsideVisibilityAt = vi.fn(() => false);
    };
    expect(remains(500, 'civilian', {}, visible)).toBe(true);
    expect(remains(500, 'cop', {}, visible)).toBe(true);
    expect(remains(500, 'civilian', { missionOwnerId: 'hero' })).toBe(true);
    for (const state of ['reviving', 'firefighting', 'returning_to_vehicle'] as const) {
      expect(remains(500, 'firefighter', { state, crowdRetired: true })).toBe(true);
    }
  });

  it('生きているプレイヤーがいなければ、誰も消えない', () => {
    expect(
      remains(500, 'civilian', { crowdRetired: true }, (world) => {
        world.players.clear();
      }),
    ).toBe(true);
  });

  it('最も近いプレイヤーとの距離で決める', () => {
    /**
     * 歩行者の近くにもう 1 人足す
     * @param world - ワールド
     */
    const second = (world: TrafficStubWorld): void => {
      world.addPlayer('second', 490, 0);
      world.addPlayer('third', 0, 500);
    };
    expect(remains(500, 'civilian', {}, second)).toBe(true);
  });

  it('渡り終えた群衆とプレイ範囲の外の人は、近くても見えなければ消える', () => {
    expect(remains(10, 'civilian', { crowdRetired: true })).toBe(false);
    expect(
      remains(10, 'civilian', { crowdRetired: true }, (world) => {
        world.outsideVisibilityAt = vi.fn(() => false);
      }),
    ).toBe(true);
    expect(
      remains(10, 'civilian', {}, (world) => {
        world.map.playableBounds = { hasBorder: true, minX: -5, minY: -5, maxX: 5, maxY: 5 };
      }),
    ).toBe(false);
  });
});

describe('死体と爆発', () => {
  it('死体は残り時間が 0 になったら消える', () => {
    const { peds, add } = createPeds();
    const ped = add();
    peds.killPedestrian(ped, 1);
    peds.updatePedestrians(0.5);
    expect([peds.pedestrians.length, ped.timer]).toEqual([1, 0.5]);
    peds.updatePedestrians(0.5);
    expect(peds.pedestrians).toHaveLength(0);
  });

  it('空中の死体は落ち続け、死体でない死亡者はそのまま残す', () => {
    const { world, peds, add } = createPeds();
    const corpse = add();
    peds.killPedestrian(corpse);
    Object.assign(corpse, { z: 5, vx: 2, vy: 3 });
    const waiting = add('civilian', 0, { alive: false, timer: 0 });
    peds.updatePedestrians(0.1);
    expect(world.moveActorOnFoot.mock.calls).toEqual([[corpse, 0.2, expect.closeTo(0.3, 9)]]);
    expect(corpse.vz).toBeLessThan(0);
    expect(world.getGroundElevationAt.mock.calls.some((c: unknown[]) => c.length === 3)).toBe(true);
    expect(peds.pedestrians).toContain(waiting);
  });

  /**
   * 爆発で吹き飛んだ人を 1 フレーム進める
   * @param extra - 上書きする項目
   * @param water - 全面を水にするか
   * @returns 歩行者と世界
   */
  function blast(extra: Partial<NpcPedestrian>, water = false) {
    const h = createPeds();
    h.world.addPlayer('hero', 0, 0);
    if (water) h.world.map.tiles.fill(TileType.WATER);
    const ped = h.add('cop', 5, { pendingExplosionKill: { attackerId: 'hero' } as never, armor: 50, ...extra });
    h.peds.updatePedestrians(0.05);
    return { ped, ...h };
  }

  it('爆発で飛んだ人は、着地か着水した時点で死亡し、攻撃者に犯罪点が付く', () => {
    const { ped, world, walk } = blast({ z: 0, vz: 0 });
    expect(ped).toMatchObject({ state: 'dead', hp: 0, armor: 0, pendingExplosionKill: null });
    expect(world.addCrimeScore.mock.calls).toEqual([['hero', CRIME_SCORE_WEIGHTS.copKill]]);
    expect(walk).not.toHaveBeenCalled();
    expect(blast({ z: -1, vz: 0.5 }, true).ped.state).toBe('dead');
  });

  it('空中にいる間は、まだ死亡しない', () => {
    for (const extra of [
      { z: 5, vz: 5 },
      { z: 5, vz: 0.9 },
    ]) {
      const { ped } = blast(extra);
      expect([ped.state, ped.alive, ped.pendingExplosionKill]).toEqual(['walk', true, { attackerId: 'hero' }]);
    }
  });
});

describe('動けなくなった歩行者', () => {
  it('1.5 秒間 0.5m も動けなければ、空いた向きへ変える', () => {
    const { peds, add } = createPeds();
    const ped = add('civilian', 10);
    peds.updatePedestrians(0.5);
    peds.updatePedestrians(1);
    expect(ped.angle).toBe(0);
    peds.updatePedestrians(0.5);
    expect(ped.angle).toBeCloseTo(HALF_PI, 9);
  });

  it('0.5m ちょうど動いたら、数え直す', () => {
    const { peds, add } = createPeds();
    const ped = add('civilian', 10);
    peds.updatePedestrians(1);
    peds.updatePedestrians(1);
    ped.x += 0.5;
    peds.updatePedestrians(1);
    peds.updatePedestrians(1);
    expect(ped.angle).toBe(0);
    peds.updatePedestrians(0.5);
    expect(ped.angle).not.toBe(0);
  });

  it('視界の外では 3 回目に消え、見えていれば消えずに向きを変え続ける', () => {
    const { world, peds, add } = createPeds();
    add('civilian', 10);
    peds.updatePedestrians(1);
    for (let i = 0; i < 2; i++) peds.updatePedestrians(1.5);
    expect(peds.pedestrians).toHaveLength(1);
    world.outsideVisibilityAt = vi.fn(() => false);
    peds.updatePedestrians(1.5);
    expect(peds.pedestrians).toHaveLength(1);
    world.outsideVisibilityAt = vi.fn(() => true);
    peds.updatePedestrians(1.5);
    expect(peds.pedestrians).toHaveLength(0);
  });

  it('往復したまま進めない人は、視界の外では 6 秒ごとの 3 回目に消え、途中で進めば数え直す', () => {
    const { peds, add } = createPeds();
    const ped = add('civilian', 10);
    peds.updatePedestrians(1);
    /**
     * 6 秒間、1 秒ごとに 0.6m の往復をさせる
     * @returns 残っている歩行者の数
     */
    const pace = (): number => {
      for (let i = 0; i < 6; i++) {
        ped.x += i % 2 === 0 ? 0.6 : -0.6;
        peds.updatePedestrians(1);
      }
      return peds.pedestrians.length;
    };
    expect([pace(), pace()]).toEqual([1, 1]);
    ped.x += 10;
    expect([pace(), pace(), pace()]).toEqual([1, 1, 1]);
    expect(pace()).toBe(0);
  });

  it.each<[string, Partial<NpcPedestrian>]>([
    ['倒れている', { downed: true }],
    ['ミッションの対象', { missionOwnerId: 'hero' }],
    ['戦闘中', { state: 'combat' }],
  ])('%s間は停滞を数えず、終わったら最初から数える', (_label, change) => {
    const { peds, add } = createPeds();
    const ped = add('civilian', 10);
    peds.updatePedestrians(0.1);
    peds.updatePedestrians(1.4);
    const before = { downed: ped.downed, missionOwnerId: ped.missionOwnerId, state: ped.state };
    Object.assign(ped, change);
    peds.updatePedestrians(5);
    Object.assign(ped, before);
    peds.updatePedestrians(1);
    peds.updatePedestrians(1.4);
    expect(ped.angle).toBe(0);
    peds.updatePedestrians(0.1);
    expect(ped.angle).not.toBe(0);
  });

  it('逃走中・車へ戻る途中の人も、停滞を数える', () => {
    for (const state of ['flee', 'returning_to_vehicle'] as const) {
      const { world, peds, parts, add } = createPeds();
      vi.spyOn(parts.walkAndCarTheft, 'findUnblockedWalkAngle').mockReturnValue(0);
      world.moveActorOnFoot.mockImplementation(() => undefined);
      addNpcVehicle(world, 'car', 'ambulance', 40, 0);
      const ped = add('firefighter', 10, { state, sourceVehicleId: 'car' });
      peds.updatePedestrians(0.1);
      peds.updatePedestrians(1.5);
      expect(ped.angle).toBeCloseTo(HALF_PI, 9);
    }
  });

  /**
   * 指定の向きだけが塞がれている・車道であるときの脱出方向
   * @param blocked - 塞がれた向き（度）
   * @param road - 車道の向き（度）。省略時は車道の情報なし
   * @returns 向き（度）
   */
  function escape(blocked: readonly number[], road?: readonly number[]): number {
    const { world, peds, add } = createPeds();
    const ped = add('civilian', 10, { y: 10 });
    /**
     * 歩行者から見た向き
     * @param x - X
     * @param y - Y
     * @returns 向き（度、-180 は 180 に揃える）
     */
    const degrees = (x: number, y: number): number => {
      expect(Math.hypot(x - 10, y - 10)).toBeCloseTo(1.3, 9);
      const d = Math.round((Math.atan2(y - 10, x - 10) * 180) / Math.PI);
      return d === -180 ? 180 : d;
    };
    /**
     * 自分の位置か（自分の位置は塞がれていない。壁へのめり込みの確認）
     * @param x - X
     * @param y - Y
     * @returns 自分の位置なら true
     */
    const isSelf = (x: number, y: number): boolean => x === 10 && y === 10;
    world.blockedAt = vi.fn((x: number, y: number) => !isSelf(x, y) && blocked.includes(degrees(x, y)));
    if (road) world.roadSurfaces = { isRoad: vi.fn((x: number, y: number) => road.includes(degrees(x, y))) };
    peds.updatePedestrians(0.1);
    peds.updatePedestrians(1.5);
    return Math.round((ped.angle * 180) / Math.PI);
  }

  it('横・斜め後ろ・真後ろ・斜め前・前の順に、空いた向きを探す', () => {
    const order: readonly number[] = [90, -90, 135, -135, 180, 45, -45, 0];
    for (const [i, dir] of order.entries()) expect(escape(order.slice(0, i))).toBe(dir);
    expect(escape(order)).toBe(180);
  });

  it('車道でない向きを優先し、車道しか無ければ最初に空いていた向きへ進む', () => {
    expect(escape([90], [-90, 135])).toBe(-135);
    expect(escape([90], [-90, 135, -135, 180, 45, -45, 0])).toBe(-90);
  });
});

describe('反社同士の遭遇', () => {
  /**
   * 敵対する相手がいるときに戦闘を始めるか
   * @param enemy - 相手の上書き
   * @param self - 自分の上書き
   * @param x - 相手までの距離
   * @returns 戦闘を始めれば相手を狙っているか
   */
  function fights(enemy: Partial<NpcPedestrian> = {}, self: Partial<NpcPedestrian> = {}, x = 19.9): boolean {
    const { world, peds, add } = createPeds();
    world.map.hansyaZones.push(
      { id: 'other', hostileHansyaIds: [] } as never,
      { id: 'red', hostileHansyaIds: ['blue', 'red'] } as never,
    );
    const foe = add('hansya_member', x, { hansyaId: 'blue', state: 'arrest', ...enemy });
    const ped = add('hansya_member', 0, { hansyaId: 'red', ...self });
    peds.updatePedestrians(0.01);
    return ped.state === 'combat' && ped.targetId === foe.id;
  }

  it('20m 未満にいる、敵対する組の動ける相手とだけ戦う', () => {
    expect(fights()).toBe(true);
    expect(fights({}, {}, 20)).toBe(false);
    expect(fights({ alive: false })).toBe(false);
    expect(fights({ downed: true })).toBe(false);
    expect(fights({ hansyaId: undefined })).toBe(false);
    expect(fights({ hansyaId: 'green' })).toBe(false);
    expect(fights({ role: 'cop' })).toBe(false);
  });

  it('組に属する反社が歩いているときだけ、相手を探す', () => {
    expect(fights({}, { role: 'civilian' })).toBe(false);
    expect(fights({}, { hansyaId: undefined })).toBe(false);
    expect(fights({}, { hansyaId: 'unknown' })).toBe(false);
    expect(fights({}, { state: 'arrest' })).toBe(false);
  });

  it('自分自身は相手にしない', () => {
    const { world, peds, add } = createPeds();
    world.map.hansyaZones.push({ id: 'red', hostileHansyaIds: ['red'] } as never);
    const ped = add('hansya_member', 0, { hansyaId: 'red' });
    peds.updatePedestrians(0.01);
    expect(ped.state).toBe('walk');
  });
});

describe('気絶からの復帰', () => {
  /**
   * 気絶が明けた直後の歩行者
   * @param role - 役割
   * @param extra - 上書きする項目
   * @returns 歩行者とマネージャー
   */
  function wake(role: NpcPedRole, extra: Partial<NpcPedestrian> = {}) {
    const h = createPeds();
    h.world.moveActorOnFoot.mockImplementation(() => undefined);
    const ped = h.add(role, 0, { state: 'knockdown', downed: true, timer: 0.1, ...extra });
    h.peds.updatePedestrians(0.1);
    return { ped, peds: h.peds };
  }

  it.each<[NpcPedRole, Partial<NpcPedestrian>, string, number]>([
    ['civilian', {}, 'flee', 5],
    ['civilian', { targetId: 'foe' }, 'retaliate', 5],
    ['civilian', { sourceVehicleId: 'car' }, 'flee', 5],
    ['civilian', { targetId: 'foe', sourceVehicleId: 'car' }, 'reclaim_car', 10],
    ['hansya_member', { targetId: 'foe', sourceVehicleId: 'car', weaponId: 'pistol' }, 'retaliate', 8],
    ['cop', { targetId: 'foe', sourceVehicleId: 'car' }, 'arrest', 5],
    ['swat_trooper', { targetId: 'foe' }, 'combat', 5],
    ['cop', {}, 'walk', 5],
  ])('%s（%o）は %s へ移る（%d 秒）', (role, extra, state, timer) => {
    expect(wake(role, extra).ped).toMatchObject({ state, timer, downed: false });
  });

  it('時間が残っていれば倒れたままで、体力が無ければ気絶が明けた時に消える', () => {
    expect(wake('civilian', { timer: 0.2 }).ped).toMatchObject({ state: 'knockdown', downed: true });
    expect(wake('civilian', { hp: 0 }).peds.pedestrians).toHaveLength(0);
    const left = wake('civilian', { hp: 0, timer: 0 });
    expect(left.peds.pedestrians).toHaveLength(1);
    expect(left.ped.state).toBe('knockdown');
  });
});

describe('車を取り返す運転手', () => {
  /**
   * 車を取り返そうとする人を 1 フレーム進める
   * @param role - 役割
   * @param prepare - 更新前の準備
   * @returns ハーネスと車両・歩行者
   */
  function reclaim(
    role: NpcPedRole,
    prepare?: (h: ReturnType<typeof createPeds>, car: ReturnType<typeof addNpcVehicle>) => void,
  ) {
    const h = createPeds();
    const car = addNpcVehicle(h.world, 'car', 'compact', 0, 0, 0, null);
    Object.assign(car, { driverId: null, isNpc: false });
    const ped = h.add(role, 0, { state: 'reclaim_car', sourceVehicleId: 'car', hansyaId: 'gang' });
    prepare?.(h, car);
    h.peds.updatePedestrians(0.1);
    return { ...h, car, ped };
  }

  it.each<[NpcPedRole, NpcDriverRole]>([
    ['civilian', 'civilian'],
    ['hansya_member', 'hansya'],
    ['paramedic', 'paramedic'],
    ['firefighter', 'firefighter'],
  ])('%s は空いた車両に乗り、%s として走り出す', (role, driverRole) => {
    const { car, ped, peds, world } = reclaim(role);
    expect(peds.pedestrians).toHaveLength(0);
    expect(car).toMatchObject({ driverId: ped.id, isNpc: true, doorTimer: 0.6 });
    expect(car.aiDriver).toEqual({
      role: driverRole,
      state: 'patrol',
      aggression: false,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: false,
      hansyaId: 'gang',
      stateTimer: 5,
      boardingDoorTimer: 0.6,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: 'none',
      threatReaction: 'none',
      crewDeployed: false,
      missionOrder: null,
    });
    expect(world.forceExitVehicle).not.toHaveBeenCalled();
  });

  it('乗っているプレイヤーは 2 秒気絶させて降ろし、NPC は引きずり出す', () => {
    const byPlayer = reclaim('civilian', ({ world }, car) => {
      world.addPlayer('hero', 0, 0);
      Object.assign(car, { driverId: 'hero', doorTimer: 3 });
    });
    expect(byPlayer.world.forceExitVehicle.mock.calls).toEqual([['hero', 2]]);
    expect(byPlayer.car.doorTimer).toBe(3);
    const byNpc = reclaim('civilian', (_h, car) => {
      Object.assign(car, { driverId: 'npc_x', isNpc: true });
    });
    expect(byNpc.world.forceExitVehicle).not.toHaveBeenCalled();
    expect(byNpc.peds.pedestrians.map((p) => [p.state, p.targetId])).toEqual([['knockdown', null]]);
    expect(byNpc.car.driverId).toBe(byNpc.ped.id);
    const remote = reclaim('civilian', (_h, car) => {
      Object.assign(car, { driverId: 'left_player' });
    });
    expect(remote.peds.pedestrians).toHaveLength(0);
  });

  it('車両へ着くまでは乗らず、車両が無いか爆発していたら逃げる', () => {
    const walking = reclaim('civilian', ({ approach }) => {
      approach.mockReturnValue(false);
    });
    expect([walking.ped.state, walking.car.driverId]).toEqual(['reclaim_car', null]);
    const gone = reclaim('civilian', ({ world }) => {
      world.vehicles.clear();
    });
    const wreck = reclaim('civilian', (_h, car) => {
      car.exploded = true;
    });
    const none = reclaim('civilian', ({ peds }) => {
      peds.pedestrians[0].sourceVehicleId = undefined;
    });
    for (const { ped } of [gone, wreck, none]) expect(ped).toMatchObject({ state: 'flee', timer: 5 });
  });
});

describe('逃走中の歩行者', () => {
  it('障害物を避けながら、今の向きの 3m 先へ秒速 6.5m で走る', () => {
    const { world, peds, steer, add } = createPeds();
    const ped = add('civilian', 10, { y: 20, angle: 0.5, state: 'flee' });
    peds.updatePedestrians(0.1);
    const [who, gx, gy] = steer.mock.calls[0];
    expect(who).toBe(ped);
    expect(gx).toBeCloseTo(10 + Math.cos(0.5) * 3, 9);
    expect(gy).toBeCloseTo(20 + Math.sin(0.5) * 3, 9);
    const [, dx, dy, last] = world.moveActorOnFoot.mock.calls[0] as unknown as [object, number, number, boolean];
    expect([dx, dy, last]).toEqual([
      expect.closeTo(Math.cos(0.5) * 0.65, 9),
      expect.closeTo(Math.sin(0.5) * 0.65, 9),
      false,
    ]);
    expect(ped.angle).toBe(0.5);
  });

  it('30m ちょうど離れたら、止まって通常の歩行へ戻る', () => {
    const { peds, add } = createPeds();
    const near = add('civilian', 29.9, { state: 'flee', fleeOriginX: 0, fleeOriginY: 0, vx: 1 });
    const far = add('civilian', 30, { state: 'flee', fleeOriginX: 0, fleeOriginY: 0, vx: 1, vy: 1 });
    peds.updatePedestrians(0);
    expect(near.state).toBe('flee');
    expect(far).toMatchObject({ state: 'walk', vx: 0, vy: 0 });
    expect([far.fleeOriginX, far.fleeOriginY]).toEqual([undefined, undefined]);
  });

  it('少しも進めなければ、空いた向きへ変える', () => {
    const { world, peds, parts, add } = createPeds();
    const find = vi.spyOn(parts.walkAndCarTheft, 'findUnblockedWalkAngle').mockReturnValue(2);
    const ped = add('civilian', 10, { state: 'flee' });
    for (const [dx, dy, angle] of [
      [0.1, 0, 0],
      [0, 0.1, 0],
      [0, 0, 2],
    ]) {
      world.moveActorOnFoot.mockImplementation((a) => {
        a.x += dx;
        a.y += dy;
      });
      peds.updatePedestrians(0.1);
      expect(ped.angle).toBe(angle);
    }
    expect(find.mock.calls).toEqual([[ped, 1.1]]);
  });
});

describe('救急救命士', () => {
  /**
   * 患者のいる救急救命士
   * @param distance - 患者までの距離
   * @param extra - 救急救命士の上書き
   * @returns ハーネスと救急救命士・患者
   */
  function medicScene(distance: number, extra: Partial<NpcPedestrian> = {}) {
    const h = createPeds();
    const patient = h.add('civilian', 10 + distance);
    h.peds.killPedestrian(patient);
    const medic = h.add('paramedic', 10, { state: 'reviving', timer: 0, ...extra });
    h.findNearestRevivablePatient.mockReturnValue(patient);
    return { ...h, patient, medic };
  }

  it('患者へ秒速 5m で近づき、着くまで処置の時間を数えない', () => {
    const { peds, steer, medic, patient, findNearestRevivablePatient } = medicScene(1.51);
    peds.updatePedestrians(0.1);
    expect(findNearestRevivablePatient.mock.calls[0]).toEqual([10, 0, 24]);
    expect(steer.mock.calls[0]).toEqual([medic, patient.x, 0, null, patient.id]);
    expect(medic.x).toBeCloseTo(10.5, 9);
    expect(medic).toMatchObject({ y: 0, angle: 0, timer: PARAMEDIC_REVIVE_INTERVAL_SEC });
    peds.updatePedestrians(0.1);
    expect(medic.x).toBeCloseTo(10.5, 9);
    expect(patient.state).toBe('dead');
  });

  it('斜めの患者へは、回避した向きへ進む', () => {
    const { world, peds, steer, medic, patient } = medicScene(3);
    patient.y = 4;
    steer.mockReturnValue(1);
    peds.updatePedestrians(0.1);
    expect(medic.angle).toBe(1);
    expect(world.moveActorOnFoot.mock.lastCall?.slice(1)).toEqual([
      expect.closeTo(Math.cos(1) * 0.5, 9),
      expect.closeTo(Math.sin(1) * 0.5, 9),
      false,
    ]);
  });

  it('1.5m ちょうどで処置を始め、成功すれば患者が歩き出し、次の患者がいなければ車両へ戻る', () => {
    const { peds, medic, patient, findNearestRevivablePatient } = medicScene(1.5);
    findNearestRevivablePatient.mockReturnValueOnce(patient).mockReturnValue(undefined);
    peds.updatePedestrians(0.1);
    expect(patient).toMatchObject({ alive: true, downed: false, state: 'walk', hp: patient.maxHp });
    expect(medic.state).toBe('returning_to_vehicle');
    expect(findNearestRevivablePatient.mock.calls[1]).toEqual([10, 0, 24]);
  });

  it('次の患者がいれば、そのまま処置を続ける', () => {
    const { peds, medic, patient } = medicScene(1);
    peds.updatePedestrians(0.1);
    expect(patient.alive).toBe(true);
    expect(medic).toMatchObject({ state: 'reviving', timer: PARAMEDIC_REVIVE_INTERVAL_SEC });
  });

  it('6 割の確率で成功し、失敗したら時間を置いて試し直す', () => {
    const { world, peds, medic, patient } = medicScene(1);
    world.random.next.mockReturnValue(0.6);
    peds.updatePedestrians(0.1);
    expect([patient.alive, medic.timer]).toEqual([false, PARAMEDIC_REVIVE_INTERVAL_SEC]);
    medic.timer = 0;
    world.random.next.mockReturnValue(0.59);
    peds.updatePedestrians(0.1);
    expect(patient.alive).toBe(true);
  });

  it('患者がいなければ車両へ戻り始め、救急救命士以外は処置しない', () => {
    const { peds, medic, findNearestRevivablePatient, add } = medicScene(1);
    findNearestRevivablePatient.mockReturnValue(undefined);
    const other = add('civilian', 0, { state: 'reviving' });
    peds.updatePedestrians(0.1);
    expect([medic.state, other.state]).toEqual(['returning_to_vehicle', 'reviving']);
  });
});

describe('車両へ戻る隊員', () => {
  /**
   * 救急車へ戻る隊員を 1 フレーム進める
   * @param distance - 車両の中心までの距離
   * @param prepare - 更新前の準備
   * @param role - 役割
   * @returns ハーネスと隊員
   */
  function goBack(
    distance: number,
    prepare?: (h: ReturnType<typeof createPeds>, car: ReturnType<typeof addNpcVehicle>) => void,
    role: NpcPedRole = 'firefighter',
  ) {
    const h = createPeds();
    // 車体は進行方向（Y 軸）に長いので、X 方向は車幅の側から近づく
    const car = addNpcVehicle(h.world, 'car', 'ambulance', 40, 0, HALF_PI);
    const ped = h.add(role, 40 - distance, { state: 'returning_to_vehicle', sourceVehicleId: 'car' });
    prepare?.(h, car);
    h.peds.updatePedestrians(0.1);
    return { ...h, car, ped };
  }

  it('離れていれば、車両を避けずに秒速 5.5m で戻る', () => {
    const { ped, car, steer } = goBack(10);
    expect(steer.mock.calls).toEqual([[ped, 40, 0, car.id]]);
    expect(ped.x).toBeCloseTo(30.55, 9);
    expect(ped.angle).toBe(0);
    const turned = goBack(10, (h) => {
      h.steer.mockReturnValue(1);
    });
    expect(turned.ped.angle).toBe(1);
    expect(turned.world.moveActorOnFoot.mock.lastCall?.slice(1)).toEqual([
      expect.closeTo(Math.cos(1) * 0.55, 9),
      expect.closeTo(Math.sin(1) * 0.55, 9),
      false,
    ]);
  });

  it('中心まで 2.5m か、車体まで 1m になったら乗り込む', () => {
    const near = goBack(2.5);
    expect(near.ped.boarding).toMatchObject({ kind: 'enter', vehicleId: 'car', asPassenger: true });
    for (let i = 0; i < 20; i++) near.peds.updatePedestrians(0.1);
    expect(near.peds.pedestrians).toHaveLength(0);
    // 車体の前後では、中心から遠くても車体に近ければ乗り込む
    /**
     * 車体の前方から戻る隊員が乗り込み始めるか
     * @param y - 車両の中心までの距離
     * @returns 乗り込み始めれば true
     */
    const inFront = (y: number): boolean =>
      goBack(0, (h) => {
        Object.assign(h.peds.pedestrians[0], { x: 40, y: -y });
      }).ped.boarding !== null;
    expect([inFront(3.6), inFront(3.7)]).toEqual([true, false]);
    expect(goBack(5).ped.boarding).toBeNull();
  });

  it('救急救命士は、新しい患者がいれば処置に向かう', () => {
    /**
     * 患者がいることにする
     * @param h - ハーネス
     */
    const patient = (h: ReturnType<typeof createPeds>): void => {
      h.findNearestRevivablePatient.mockReturnValue(h.peds.pedestrians[0]);
    };
    const medic = goBack(10, patient, 'paramedic');
    expect(medic.ped).toMatchObject({ state: 'reviving', timer: PARAMEDIC_REVIVE_INTERVAL_SEC, x: 30 });
    expect(medic.findNearestRevivablePatient.mock.calls).toEqual([[30, 0, 24]]);
    expect(goBack(10, undefined, 'paramedic').ped.state).toBe('returning_to_vehicle');
    expect(goBack(10, patient).ped.state).toBe('returning_to_vehicle');
  });

  it('車両が無い・爆発した・奪われたなら、歩いて去る', () => {
    const scenes = [
      goBack(10, ({ world }) => {
        world.vehicles.clear();
      }),
      goBack(10, (_h, car) => {
        car.exploded = true;
      }),
      goBack(10, (_h, car) => {
        car.isNpc = false;
      }),
    ];
    for (const { ped } of scenes) {
      expect(ped.state).toBe('walk');
      expect(ped.sourceVehicleId).toBeUndefined();
    }
  });
});
