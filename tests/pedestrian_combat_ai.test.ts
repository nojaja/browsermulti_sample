import { describe, expect, it } from 'vitest';
import { POLICE_RETURN_VEHICLE_MAX_DIST } from '../src/game-app/game/config/npcConfig';
import type { WeaponId } from '../src/game-app/game/constants';
import type { NpcPedRole } from '../src/game-app/game/npc/NpcTypes';
import { PedestrianCombatAi } from '../src/game-app/game/npc/pedestrian/PedestrianCombatAi';
import { PedestrianSpatialDodge } from '../src/game-app/game/npc/pedestrian/PedestrianSpatialDodge';
import { KillCause } from '../src/game-app/game/rules/GameRules';
import type { NpcPedestrian } from '../src/game-app/game/WorldTypes';
import { createMinimalTestWorld } from './helpers/testMapProject';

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
  return { world, ai, target };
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

  it('SWAT隊員は射程の外では発砲しない', () => {
    const { world, ai, target } = setupCombat();
    const ped = world.npcManager.spawnPedestrian('swat_trooper', 40, 40, undefined, 'smg');
    ped.state = 'combat';
    ped.targetId = target.id;
    target.x = ped.x;
    target.y = ped.y - 16.01;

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
    const car = world.spawnVehicle('sedan', ped.x + POLICE_RETURN_VEHICLE_MAX_DIST + offset, ped.y, 0);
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
