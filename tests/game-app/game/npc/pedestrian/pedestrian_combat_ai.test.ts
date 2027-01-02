import { describe, expect, it, vi } from 'vitest';
import { POLICE_RETURN_VEHICLE_MAX_DIST } from '../../../../../src/game-app/game/config/npcConfig';
import { PLAYER_CONFIG, VEHICLES, type WeaponId } from '../../../../../src/game-app/game/constants';
import type { NpcPedRole } from '../../../../../src/game-app/game/npc/NpcTypes';
import { PedestrianCombatAi } from '../../../../../src/game-app/game/npc/pedestrian/PedestrianCombatAi';
import { PedestrianSpatialDodge } from '../../../../../src/game-app/game/npc/pedestrian/PedestrianSpatialDodge';
import { KillCause } from '../../../../../src/game-app/game/rules/GameRules';
import type { NpcPedestrian } from '../../../../../src/game-app/game/WorldTypes';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

/**
 * 歩行NPCの戦闘を1回ずつ更新できる平坦なテスト環境を作る。
 * 自動出動や弾の更新を挟まず、戦闘AIが生成したイベントと状態を観測するために使う。
 * @returns ワールド、戦闘AI、狙われるプレイヤー
 */
function setupCombat() {
  const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  const manager = world.npcManager;
  const target = world.addPlayer('target', 'Target', false);
  /**
   * 戦闘AIと回避処理からのダメージを本来のNPC管理処理へ渡す。
   * モックで置き換えず、攻撃後の状態を確認できるようにする。
   * @param ped - ダメージを受ける歩行NPC
   * @param amount - ダメージ量
   * @param attackerId - 攻撃したアクターのID
   * @returns NPC管理処理のダメージ適用結果
   */
  const damagePedestrian = (ped: NpcPedestrian, amount: number, attackerId?: string | null) =>
    manager.damagePedestrian(ped, amount, attackerId);
  const dodge = new PedestrianSpatialDodge(world, manager, manager.pedestrians, damagePedestrian);
  const ai = new PedestrianCombatAi(world, manager.pedestrians, dodge, damagePedestrian);
  return { world, ai, target, dodge, manager };
}

interface ShotCase {
  role: NpcPedRole;
  weapon: WeaponId;
  distance: number;
  range: number;
  damage: number;
  spreads: number[];
  cooldown: number;
  killCause: KillCause;
}

describe('歩行NPCの戦闘AI', () => {
  it.each<ShotCase>([
    {
      role: 'agent',
      weapon: 'shotgun',
      distance: 14,
      range: 14,
      damage: 28 / 3,
      spreads: [-0.1, 0, 0.1],
      cooldown: 0.7,
      killCause: KillCause.SUICIDE_OR_COP,
    },
    {
      role: 'agent',
      weapon: 'smg',
      distance: 14,
      range: 14,
      damage: 16,
      spreads: [0],
      cooldown: 0.22,
      killCause: KillCause.SUICIDE_OR_COP,
    },
    {
      role: 'swat_trooper',
      weapon: 'smg',
      distance: 16,
      range: 16,
      damage: 14,
      spreads: [0],
      cooldown: 0.25,
      killCause: KillCause.SUICIDE_OR_COP,
    },
    {
      role: 'cop',
      weapon: 'pistol',
      distance: 35,
      range: 50,
      damage: 10,
      spreads: [0],
      cooldown: 0.6,
      killCause: KillCause.SUICIDE_OR_COP,
    },
    {
      role: 'soldier',
      weapon: 'smg',
      distance: 14,
      range: 14,
      damage: 10,
      spreads: [0],
      cooldown: 0.6,
      killCause: KillCause.SUICIDE_OR_COP,
    },
    {
      role: 'hansya_member',
      weapon: 'silenced_smg',
      distance: 14,
      range: 14,
      damage: 10,
      spreads: [0],
      cooldown: 0.6,
      killCause: KillCause.WEAPON,
    },
  ])('$role は発砲条件の境界で $weapon を撃ち、クールダウン中は撃たない', (shot) => {
    const { world, ai, target } = setupCombat();
    const ped = world.npcManager.spawnPedestrian(shot.role, 40, 40, undefined, shot.weapon);
    ped.state = 'combat';
    ped.targetId = target.id;
    target.x = ped.x;
    target.y = ped.y - shot.distance;

    ai.updateCombatOrArrestPedestrian(ped, 0);
    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(ped.fireCooldown).toBe(shot.cooldown);
    expect(world.projectiles).toHaveLength(shot.spreads.length);
    expect(world.recentShots).toEqual([
      {
        playerId: ped.id,
        weaponId: shot.weapon,
        x: 40,
        y: 40,
        angle: -Math.PI / 2,
        isSilenced: shot.weapon === 'silenced_smg',
      },
    ]);
    expect(ped.angle).toBeCloseTo(-Math.PI / 2);
    for (const [index, spread] of shot.spreads.entries()) {
      const angle = -Math.PI / 2 + spread;
      expect(world.projectiles[index]).toMatchObject({
        ownerId: ped.id,
        weaponId: shot.weapon,
        x: expect.closeTo(40 + Math.cos(angle) * 0.6, 5),
        y: expect.closeTo(40 + Math.sin(angle) * 0.6, 5),
        vx: expect.closeTo(Math.cos(angle) * 45, 5),
        vy: expect.closeTo(Math.sin(angle) * 45, 5),
        ttl: expect.closeTo(shot.range / 45, 5),
        damage: expect.closeTo(shot.damage, 5),
        killCause: shot.killCause,
      });
    }
  });

  it.each([
    { role: 'swat_trooper' as const, weapon: 'smg' as const, distance: 16.01 },
    { role: 'agent' as const, weapon: 'smg' as const, distance: 14.01 },
  ])('$role は射程の外では発砲しない', ({ role, weapon, distance }) => {
    const { world, ai, target } = setupCombat();
    const ped = world.npcManager.spawnPedestrian(role, 40, 40, undefined, weapon);
    ped.state = 'combat';
    ped.targetId = target.id;
    target.x = ped.x;
    target.y = ped.y - distance;

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(world.projectiles).toHaveLength(0);
    expect(world.recentShots).toHaveLength(0);
    expect(ped.fireCooldown).toBe(0);
  });

  it.each([
    { offset: 0, state: 'returning_to_vehicle', keepVehicle: true },
    { offset: 1, state: 'walk', keepVehicle: false },
  ])('標的を失った警官は元の車からの距離に応じて $state に移行する', ({ offset, state, keepVehicle }) => {
    const { world, ai, target } = setupCombat();
    const ped = world.npcManager.spawnPedestrian('cop', 40, 40);
    const car = world.spawnVehicle('taxi', ped.x + POLICE_RETURN_VEHICLE_MAX_DIST + offset, ped.y, 0);
    car.isNpc = true;
    ped.state = 'combat';
    ped.targetId = target.id;
    ped.sourceVehicleId = car.id;
    target.alive = false;

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(ped.state).toBe(state);
    expect(ped.targetId).toBeNull();
    expect(ped.sourceVehicleId).toBe(keepVehicle ? car.id : undefined);
  });

  it.each([
    { dx: 0, dy: 0, angle: 0 },
    { dx: 0.00003, dy: 0.00004, angle: Math.atan2(4, 3) },
  ])('標的との座標差が ($dx, $dy) の場合も近接攻撃は正しい方向を向く', ({ dx, dy, angle }) => {
    const { world, ai, target } = setupCombat();
    const ped = world.npcManager.spawnPedestrian('mugger', 40, 40, undefined, 'fist');
    ped.state = 'combat';
    ped.targetId = target.id;
    target.x = ped.x + dx;
    target.y = ped.y + dy;
    target.invulnTimer = 0;
    const hp = target.hp;

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(target.hp).toBe(hp - 15);
    expect(world.recentShots).toEqual([
      { playerId: ped.id, weaponId: 'fist', x: 40, y: 40, angle: expect.closeTo(angle, 5), isSilenced: true },
    ]);
  });
});

/**
 * 歩行NPCを指定ロール・武器で生成し、指定IDを標的とする戦闘状態にする。
 * @param world - テスト用ワールド
 * @param role - NPCのロール
 * @param weapon - 所持武器
 * @param targetId - 標的ID
 * @returns 戦闘状態の歩行NPC
 */
function spawnCombatPed(
  world: ReturnType<typeof setupCombat>['world'],
  role: NpcPedRole,
  weapon: WeaponId,
  targetId: string,
): NpcPedestrian {
  const ped = world.npcManager.spawnPedestrian(role, 40, 40, undefined, weapon);
  ped.state = 'combat';
  ped.targetId = targetId;
  return ped;
}

/**
 * 標的プレイヤーを指定車両の運転席に乗せ、車両を指定速度で動かす。
 * @param world - テスト用ワールド
 * @param target - 標的プレイヤー
 * @param angle - 車両の向き（ラジアン）
 * @param vx - 車両のX方向速度
 * @returns 乗車中の車両
 */
function seatTargetInCar(
  world: ReturnType<typeof setupCombat>['world'],
  target: ReturnType<typeof setupCombat>['target'],
  angle: number,
  vx: number,
) {
  const car = world.spawnVehicle('taxi', 40, 46, angle);
  car.vx = vx;
  car.vy = 0;
  car.driverId = target.id;
  target.vehicleId = car.id;
  target.x = car.x;
  target.y = car.y;
  return car;
}

describe('歩行NPCの戦闘AI（高架の上と下）', () => {
  it.each([
    ['真下の街から高架の相手は逮捕できない', 0, true],
    ['同じ高架の上なら逮捕できる', 20, false],
  ])('%s', (_name, copZ, alive) => {
    const { world, ai, target } = setupCombat();
    const base = world.getGroundElevationAt(target.x, target.y);
    vi.spyOn(world, 'getGroundElevationAt').mockImplementation((_x, _y, z) =>
      z !== undefined && z >= base + 18.5 ? base + 20 : base,
    );
    Object.assign(target, { z: base + 20, wantedLevel: 2 });
    const cop = world.npcManager.spawnPedestrian('cop', target.x + 0.5, target.y, undefined, 'fist');
    Object.assign(cop, { z: base + copZ, state: 'combat', targetId: target.id });

    ai.updateCombatOrArrestPedestrian(cop, 0);

    expect([target.alive, target.hp]).toEqual([alive, target.maxHp]);
  });
});

describe('歩行NPCの戦闘AI（標的別の近接・移動・逮捕）', () => {
  it.each([
    { hp: 100, fatal: false },
    { hp: 10, fatal: true },
  ])('暴漢は歩行NPCを殴り、致命打かどうか ($fatal) を記録する', ({ hp, fatal }) => {
    const { world, ai, manager } = setupCombat();
    const victim = manager.spawnPedestrian('civilian', 40.9, 41.2);
    victim.hp = hp;
    const ped = spawnCombatPed(world, 'mugger', 'fist', victim.id);
    const damage = vi.spyOn(manager, 'damagePedestrian');
    const melee = vi.spyOn(world, 'recordMeleeHit');

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(damage).toHaveBeenCalledWith(victim, 15, ped.id);
    expect(victim.alive).toBe(!fatal);
    expect(melee).toHaveBeenCalledWith(
      ped.id,
      40.9,
      41.2,
      expect.closeTo(0.6, 5),
      expect.closeTo(0.8, 5),
      true,
      fatal,
      false,
      undefined,
    );
    expect(ped.punchTimer).toBeCloseTo(0.24, 10);
    expect(ped.fireCooldown).toBeCloseTo(0.6, 10);
  });

  it.each([
    { hp: 50, expected: 38 },
    { hp: 5, expected: 0 },
  ])('暴漢は運転手を標的にすると無傷の車両を殴り HP $hp を $expected にする', ({ hp, expected }) => {
    const { world, ai } = setupCombat();
    const unrelated = world.spawnVehicle('taxi', 60, 60, 0);
    unrelated.hp = 70;
    const wreck = world.spawnVehicle('taxi', 41, 40, 0);
    wreck.driverId = 'driver_x';
    wreck.exploded = true;
    wreck.hp = 70;
    const car = world.spawnVehicle('taxi', 40.9, 41.2, 0);
    car.driverId = 'driver_x';
    car.hp = hp;
    const ped = spawnCombatPed(world, 'mugger', 'fist', 'driver_x');
    const melee = vi.spyOn(world, 'recordMeleeHit');

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(car.hp).toBe(expected);
    expect(unrelated.hp).toBe(70);
    expect(wreck.hp).toBe(70);
    expect(melee).toHaveBeenCalledWith(
      ped.id,
      40.9,
      41.2,
      expect.closeTo(0.6, 5),
      expect.closeTo(0.8, 5),
      false,
      false,
      false,
      undefined,
    );
  });

  it('暴漢は爆発済み車両しかない運転手を標的にしても攻撃しない', () => {
    const { world, ai } = setupCombat();
    const wreck = world.spawnVehicle('taxi', 40.5, 40, 0);
    wreck.driverId = 'driver_x';
    wreck.exploded = true;
    wreck.hp = 70;
    const ped = spawnCombatPed(world, 'mugger', 'fist', 'driver_x');

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(wreck.hp).toBe(70);
    expect(world.recentShots).toHaveLength(0);
  });

  it.each([
    { role: 'cop' as const, cause: KillCause.SUICIDE_OR_COP, hp: 100, fatal: false },
    { role: 'mugger' as const, cause: KillCause.WEAPON, hp: 10, fatal: true },
  ])(
    '$role の素手攻撃はプレイヤーへ15ダメージを与え、キル要因 $cause と致命打を記録する',
    ({ role, cause, hp, fatal }) => {
      const { world, ai, target } = setupCombat();
      const ped = spawnCombatPed(world, role, 'fist', target.id);
      target.wantedLevel = 0;
      target.invulnTimer = 0;
      target.hp = hp;
      target.x = 40.9;
      target.y = 41.2;
      const damage = vi.spyOn(world, 'damagePlayer');
      const melee = vi.spyOn(world, 'recordMeleeHit');

      ai.updateCombatOrArrestPedestrian(ped, 0);

      expect(damage).toHaveBeenCalledWith(target.id, 15, ped.id, cause);
      expect(target.alive).toBe(!fatal);
      expect(melee).toHaveBeenCalledWith(
        ped.id,
        40.9,
        41.2,
        expect.closeTo(0.6, 5),
        expect.closeTo(0.8, 5),
        true,
        fatal,
        false,
        undefined,
      );
    },
  );

  it.each([
    { role: 'mugger' as const, speed: 5.0 },
    { role: 'cop' as const, speed: 3.6 },
    { role: 'soldier' as const, speed: 6.5 },
    { role: 'swat_trooper' as const, speed: 6.5 },
    { role: 'agent' as const, speed: 6.5 },
  ])('$role は射程外の歩行NPCへ秒速 $speed m で近づく', ({ role, speed }) => {
    const { world, ai, manager } = setupCombat();
    const victim = manager.spawnPedestrian('civilian', 52, 56);
    const ped = spawnCombatPed(world, role, 'fist', victim.id);
    const move = vi.spyOn(world, 'moveActorOnFoot');

    ai.updateCombatOrArrestPedestrian(ped, 0.1);

    expect(move).toHaveBeenCalledWith(ped, expect.closeTo(0.06 * speed, 5), expect.closeTo(0.08 * speed, 5), false);
    expect(ped.angle).toBeCloseTo(Math.atan2(16, 12));
    expect(world.recentShots).toHaveLength(0);
  });

  it.each([
    { distance: 34.9, fires: false, range: 0 },
    { distance: 35, fires: true, range: 50 },
    { distance: 45, fires: true, range: 55 },
  ])('拳銃を持つ警官は歩行NPCとの距離 $distance m で発砲するか ($fires) を切り替える', ({ distance, fires, range }) => {
    const { world, ai, manager } = setupCombat();
    const victim = manager.spawnPedestrian('civilian', 40, 40 + distance);
    const ped = spawnCombatPed(world, 'cop', 'pistol', victim.id);
    const move = vi.spyOn(world, 'moveActorOnFoot');

    ai.updateCombatOrArrestPedestrian(ped, 0.1);

    expect(world.projectiles).toHaveLength(fires ? 1 : 0);
    expect(move).toHaveBeenCalledTimes(fires ? 0 : 1);
    if (fires) expect(world.projectiles[0].ttl).toBeCloseTo(range / 45, 5);
  });

  it('拳銃を持つ警官でも歩行NPCが10m先なら撃たずに近づく', () => {
    const { world, ai, manager } = setupCombat();
    const victim = manager.spawnPedestrian('civilian', 40, 50);
    const ped = spawnCombatPed(world, 'cop', 'pistol', victim.id);

    ai.updateCombatOrArrestPedestrian(ped, 0.1);

    expect(world.projectiles).toHaveLength(0);
    expect(ped.y).toBeGreaterThan(40);
  });

  it.each([
    { wanted: 2, speed: 3.6 },
    { wanted: 3, speed: PLAYER_CONFIG.sprintSpeed },
  ])('警官は手配度 $wanted のプレイヤーを秒速 $speed m で追う', ({ wanted, speed }) => {
    const { world, ai, target, dodge } = setupCombat();
    const ped = spawnCombatPed(world, 'cop', 'fist', target.id);
    target.wantedLevel = wanted;
    target.x = 40;
    target.y = 50;
    const move = vi.spyOn(dodge, 'movePedTowards');

    ai.updateCombatOrArrestPedestrian(ped, 0.1);

    expect(move).toHaveBeenCalledWith(ped, 40, 50, speed, 0.1, null, target.id);
  });

  it.each([
    { wanted: 1, dist: 0.95, lift: 0, busted: true },
    { wanted: 0, dist: 0.95, lift: 0, busted: false },
    { wanted: 1, dist: 0.96, lift: 0, busted: false },
    { wanted: 1, dist: 0.95, lift: 1.0, busted: false },
  ])(
    '警官は手配度 $wanted・距離 $dist m・高さ $lift m の徒歩プレイヤーを逮捕するか ($busted) を判定する',
    ({ wanted, dist, lift, busted }) => {
      const { world, ai, target, dodge } = setupCombat();
      const ped = spawnCombatPed(world, 'cop', 'fist', target.id);
      ped.fireCooldown = 1;
      target.wantedLevel = wanted;
      ped.x = 1;
      target.x = 1 + dist;
      target.y = 40;
      target.z = world.getGroundElevationAt(1 + dist, 40) + lift;
      const bust = vi.spyOn(world, 'bustPlayer');
      const move = vi.spyOn(dodge, 'movePedTowards');

      ai.updateCombatOrArrestPedestrian(ped, 0);

      expect(bust).toHaveBeenCalledTimes(busted ? 1 : 0);
      expect(ped.state).toBe(busted ? 'walk' : 'combat');
      expect(move).toHaveBeenCalledTimes(dist > 0.95 ? 1 : 0);
    },
  );

  it('警官は時速2.5m/s以上で走る車のプレイヤーを逮捕しない', () => {
    const { world, ai, target } = setupCombat();
    const ped = spawnCombatPed(world, 'cop', 'fist', target.id);
    target.wantedLevel = 1;
    const car = seatTargetInCar(world, target, 0, 2.5);
    ped.x = car.x;
    ped.y = car.y - 1.2;
    const bust = vi.spyOn(world, 'bustPlayer');

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(bust).not.toHaveBeenCalled();
  });

  it.each([
    { before: 0, after: 0.6 },
    { before: 1, after: 1 },
  ])(
    '警官は停車中の車のそばで扉を開け始め、引きずり出した時点で逮捕する（ドア開放 $before → $after）',
    ({ before, after }) => {
      const { world, ai, target } = setupCombat();
      const ped = spawnCombatPed(world, 'cop', 'fist', target.id);
      target.wantedLevel = 1;
      const car = seatTargetInCar(world, target, 0, 0);
      car.doorTimer = before;
      ped.x = car.x;
      ped.y = car.y;
      const bust = vi.spyOn(world, 'bustPlayer');

      ai.updateCombatOrArrestPedestrian(ped, 0);

      expect(ped.boarding).toMatchObject({ kind: 'enter', vehicleId: car.id, pullOnly: true });
      expect(bust).not.toHaveBeenCalled();

      ai.dragOutPlayer(ped, car);

      expect(bust).toHaveBeenCalledWith(target.id);
      expect(car.doorTimer).toBe(after);
      expect(ped.state).toBe('walk');
    },
  );

  it.each([
    { wantedLevel: 1, reach: [5, 5 - VEHICLES.taxi.widthMeters / 2] },
    { wantedLevel: 0, reach: [Infinity, Infinity] },
  ])('警官は、手配度 $wantedLevel の相手を引きずり出せる距離を $reach とみなす', ({ wantedLevel, reach }) => {
    const { world, ai, target, dodge } = setupCombat();
    const ped = spawnCombatPed(world, 'cop', 'fist', target.id);
    target.wantedLevel = wantedLevel;
    const car = seatTargetInCar(world, target, 0, 0);
    [ped.x, ped.y] = [car.x, car.y - 5];
    const eject = vi.spyOn(dodge, 'tryApproachCarDoorAndEject').mockReturnValue(false);
    ai.updateCombatOrArrestPedestrian(ped, 0.1);
    expect(eject.mock.calls[0].slice(3, 5)).toEqual(reach);
  });

  it.each([
    { role: 'cop' as const, state: 'arrest' },
    { role: 'agent' as const, state: 'arrest' },
    { role: 'swat_trooper' as const, state: 'combat' },
  ])('手配されていない運転手は逮捕せずに降ろすだけで、$role は $state になる', ({ role, state }) => {
    const { world, ai, target } = setupCombat();
    const ped = spawnCombatPed(world, role, 'fist', target.id);
    ped.state = 'arrest';
    const car = seatTargetInCar(world, target, 0, 0);
    const [bust, exit] = [vi.spyOn(world, 'bustPlayer'), vi.spyOn(world, 'forceExitVehicle')];
    ai.dragOutPlayer(ped, car);
    expect(bust).not.toHaveBeenCalled();
    expect(exit).toHaveBeenCalledWith(target.id);
    expect(ped.state).toBe(state);
  });

  it('警官の拳銃は、40m より遠い相手には 10m 先まで届く', () => {
    const { world, ai, target } = setupCombat();
    const ped = spawnCombatPed(world, 'cop', 'pistol', target.id);
    [ped.x, ped.y, target.x, target.y] = [10, 40, 55, 40];
    ai.updateCombatOrArrestPedestrian(ped, 0);
    expect(world.projectiles.map((p) => p.ttl)).toEqual([expect.closeTo(55 / 45, 5)]);
  });

  it.each([
    { name: '1.8m ちょうどで立っている人は殴る', distance: 1.8, vx: null, hits: 1 },
    { name: '走っている車の人は、触れるほど近くても殴らない', distance: 1, vx: 5, hits: 0 },
  ])('警官は、$name', ({ distance, vx, hits }) => {
    const { world, ai, target } = setupCombat();
    const ped = spawnCombatPed(world, 'cop', 'fist', target.id);
    if (vx !== null) seatTargetInCar(world, target, 0, vx);
    [target.x, target.y] = [ped.x, ped.y];
    target.y += distance;
    ai.updateCombatOrArrestPedestrian(ped, 0);
    expect(world.recentShots).toHaveLength(hits);
  });

  it('警官は停車中の車から離れていれば運転席ドアの位置へ歩く', () => {
    const { world, ai, target, dodge } = setupCombat();
    const ped = spawnCombatPed(world, 'cop', 'fist', target.id);
    target.wantedLevel = 1;
    const car = seatTargetInCar(world, target, 0.3, 0);
    const steer = vi.spyOn(dodge, 'steerPedAroundObstacles');
    const move = vi.spyOn(world, 'moveActorOnFoot');
    const bust = vi.spyOn(world, 'bustPlayer');

    ai.updateCombatOrArrestPedestrian(ped, 0.1);

    const doorAngle = 0.3 + Math.PI / 2;
    expect(bust).not.toHaveBeenCalled();
    expect(steer).toHaveBeenCalledWith(
      ped,
      expect.closeTo(40 + Math.cos(doorAngle) * 1.1, 5),
      expect.closeTo(46 + Math.sin(doorAngle) * 1.1, 5),
      car.id,
      target.id,
    );
    const angle = steer.mock.results[0].value as number;
    expect(move).toHaveBeenCalledWith(
      ped,
      expect.closeTo(Math.cos(angle) * 0.36, 5),
      expect.closeTo(Math.sin(angle) * 0.36, 5),
      false,
    );
  });

  it.each([
    { ejected: true, state: 'combat' },
    { ejected: false, state: 'arrest' },
  ])('逮捕担当のSWAT隊員は停車中の車から降ろせたかどうか ($ejected) で $state になる', ({ ejected, state }) => {
    const { world, ai, target, dodge } = setupCombat();
    const ped = spawnCombatPed(world, 'swat_trooper', 'smg', target.id);
    ped.state = 'arrest';
    seatTargetInCar(world, target, 0, 0);
    const eject = vi.spyOn(dodge, 'tryApproachCarDoorAndEject').mockReturnValue(ejected);

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(eject).toHaveBeenCalledTimes(1);
    expect(ped.state).toBe(state);
  });

  it('逮捕担当でないSWAT隊員は、停車中の車へは降ろしに行かずに撃つ', () => {
    const { world, ai, target, dodge } = setupCombat();
    const ped = spawnCombatPed(world, 'swat_trooper', 'smg', target.id);
    seatTargetInCar(world, target, 5, 0);
    const eject = vi.spyOn(dodge, 'tryApproachCarDoorAndEject');

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(eject).not.toHaveBeenCalled();
    expect(world.projectiles.length).toBeGreaterThan(0);
  });

  it.each([
    { role: 'swat_trooper' as const, state: 'arrest' as const },
    { role: 'agent' as const, state: 'combat' as const },
  ])('$role は2.5m/sで走る車からは降ろそうとしない', ({ role, state }) => {
    const { world, ai, target, dodge } = setupCombat();
    const ped = spawnCombatPed(world, role, 'smg', target.id);
    ped.state = state;
    seatTargetInCar(world, target, 0, 2.5);
    const eject = vi.spyOn(dodge, 'tryApproachCarDoorAndEject');

    ai.updateCombatOrArrestPedestrian(ped, 0);

    expect(eject).not.toHaveBeenCalled();
  });

  it('エージェントは停車中の車のプレイヤーを降ろしにかかり、その間は撃たない', () => {
    const { world, ai, target, dodge } = setupCombat();
    const ped = spawnCombatPed(world, 'agent', 'smg', target.id);
    const car = seatTargetInCar(world, target, 0, 0);
    const eject = vi.spyOn(dodge, 'tryApproachCarDoorAndEject');

    ai.updateCombatOrArrestPedestrian(ped, 0.1);

    expect(eject).toHaveBeenCalledWith(ped, car, target.id, 6, expect.any(Number), 6.5, 0.1);
    expect(world.projectiles).toHaveLength(0);
  });

  it.each([
    { role: 'agent' as const, distance: 2.2, moves: false },
    { role: 'agent' as const, distance: 2.21, moves: true },
    { role: 'swat_trooper' as const, distance: 5, moves: false },
    { role: 'swat_trooper' as const, distance: 5.01, moves: true },
  ])('$role は距離 $distance m のプレイヤーへ近づくか ($moves) を判定する', ({ role, distance, moves }) => {
    const { world, ai, target, dodge } = setupCombat();
    const ped = spawnCombatPed(world, role, 'smg', target.id);
    ped.fireCooldown = 1;
    ped.x = 4;
    target.x = 4 + distance;
    target.y = 40;
    const move = vi.spyOn(dodge, 'movePedTowards');

    ai.updateCombatOrArrestPedestrian(ped, 0.1);

    expect(move).toHaveBeenCalledTimes(moves ? 1 : 0);
  });

  it.each<{ name: string; decoy: Partial<NpcPedestrian> }>([
    { name: '死亡', decoy: { alive: false } },
    { name: '別ロール', decoy: { role: 'cop' } },
    { name: '別車両', decoy: { sourceVehicleId: 'veh_other' } },
    { name: '非戦闘', decoy: { state: 'walk' } },
    { name: '別標的', decoy: { targetId: 'other' } },
  ])('SWAT隊員は同じ車から出た戦闘中の前隊員の後方に付き、$name の隊員は隊列に含めない', ({ decoy }) => {
    const { world, ai, target, dodge } = setupCombat();
    target.x = 40;
    target.y = 80;
    /**
     * 同じ車両から出動した戦闘中のSWAT隊員を生成する。
     * @param x - X座標
     * @param y - Y座標
     * @param angle - 向き
     * @returns SWAT隊員
     */
    const trooper = (x: number, y: number, angle: number) => {
      const ped = world.npcManager.spawnPedestrian('swat_trooper', x, y, undefined, 'smg');
      Object.assign(ped, { state: 'combat', targetId: target.id, sourceVehicleId: 'veh_src', angle, fireCooldown: 1 });
      return ped;
    };
    Object.assign(trooper(20, 20, 2), decoy);
    const leader = trooper(40, 40, 0.5);
    const followX = 40 - Math.cos(0.5) * 1.25;
    const followY = 40 - Math.sin(0.5) * 1.25;
    // 前隊員との間に割り込んでいても、対象外の隊員には付かない
    Object.assign(trooper(20, 20, 2), decoy);
    const follower = trooper(followX, followY - 0.5, 0);
    const steer = vi.spyOn(dodge, 'steerPedAroundObstacles');
    const chase = vi.spyOn(dodge, 'movePedTowards');
    const move = vi.spyOn(world, 'moveActorOnFoot');

    ai.updateCombatOrArrestPedestrian(follower, 0.1);

    expect(chase).not.toHaveBeenCalled();
    expect(steer).toHaveBeenCalledWith(
      follower,
      expect.closeTo(followX, 5),
      expect.closeTo(followY, 5),
      null,
      leader.id,
    );
    const angle = steer.mock.results[0].value as number;
    expect(move).toHaveBeenCalledWith(
      follower,
      expect.closeTo(Math.cos(angle) * 0.5, 5),
      expect.closeTo(Math.sin(angle) * 0.5, 5),
      false,
    );
    expect(follower.angle).toBeCloseTo(Math.atan2(80 - follower.y, 40 - follower.x));
  });

  it('乗ってきた車がないSWAT隊員どうしは、縦隊を組まずにそれぞれ標的へ向かう', () => {
    const { world, ai, target, dodge } = setupCombat();
    [target.x, target.y] = [40, 80];
    spawnCombatPed(world, 'swat_trooper', 'smg', target.id).y = 1;
    const second = world.npcManager.spawnPedestrian('swat_trooper', 38.75, 0.65, undefined, 'smg');
    Object.assign(second, { state: 'combat', targetId: target.id, fireCooldown: 1 });
    const steer = vi.spyOn(dodge, 'steerPedAroundObstacles');

    ai.updateCombatOrArrestPedestrian(second, 0.1);

    expect(steer.mock.calls[0].slice(1, 3)).toEqual([40, 80]);
  });

  it('SWAT隊員は前隊員の後方0.35m以内なら位置を保ったまま標的を向く', () => {
    const { world, ai, target, dodge } = setupCombat();
    target.x = 40;
    target.y = 80;
    const leader = spawnCombatPed(world, 'swat_trooper', 'smg', target.id);
    leader.sourceVehicleId = 'veh_src';
    leader.angle = 0;
    leader.y = 1;
    const follower = world.npcManager.spawnPedestrian('swat_trooper', 38.75, 0.65, undefined, 'smg');
    Object.assign(follower, { state: 'combat', targetId: target.id, sourceVehicleId: 'veh_src', fireCooldown: 1 });
    const steer = vi.spyOn(dodge, 'steerPedAroundObstacles');

    ai.updateCombatOrArrestPedestrian(follower, 0.1);

    expect(steer).not.toHaveBeenCalled();
    expect(follower.x).toBe(38.75);
    expect(follower.angle).toBeCloseTo(Math.atan2(80 - 0.65, 40 - 38.75));
  });
});
