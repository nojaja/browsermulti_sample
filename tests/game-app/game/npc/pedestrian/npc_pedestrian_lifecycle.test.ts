import { describe, expect, it, vi } from 'vitest';
import type { PlayerActor } from '../../../../../src/game-app/game/CharacterActor';
import type { NpcPedestrian } from '../../../../../src/game-app/game/WorldTypes';
import { PED_DESPAWN_DISTANCE, POLICE_DESPAWN_DISTANCE } from '../../../../../src/game-app/game/config/npcConfig';
import { CRIME_SCORE_WEIGHTS } from '../../../../../src/game-app/game/constants';
import type { NpcDriverRole, NpcPedRole } from '../../../../../src/game-app/game/npc/NpcTypes';
import { type BiomeSpawnConfig, TileType } from '../../../../../src/map/MapData';
import { doorExitPoint, runBoarding } from '../../../../helpers/game/boarding';
import { createPeds, HALF_PI } from '../../../../helpers/game/pedestrianManagerFixture';
import { addNpcVehicle, makeZone, TrafficStubWorld } from '../../../../helpers/world/trafficStubWorld';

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
