import { describe, expect, it, vi } from 'vitest';
import { CharacterActor, NpcPedestrianActor, PlayerActor } from '../../../../src/game-app/game/CharacterActor';
import {
  ACTOR_COLLISION_RADIUS,
  ACTOR_ROLE_CONFIGS,
  getActorRoleConfig,
} from '../../../../src/game-app/game/config/actorConfig';
import { TileType } from '../../../../src/map/MapData';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

describe('CharacterActor 共通スーパークラスと役割別設定', () => {
  it('PlayerActor と NpcPedestrianActor は同じ CharacterActor を継承している', () => {
    const player = new PlayerActor({
      id: 'p1',
      name: 'Player1',
      isBot: false,
      colorIndex: 0,
      x: 10,
      y: 20,
    });
    const npc = new NpcPedestrianActor({
      id: 'ped_1',
      role: 'civilian',
      x: 15,
      y: 25,
    });

    expect(player).toBeInstanceOf(CharacterActor);
    expect(npc).toBeInstanceOf(CharacterActor);
    expect(player.role).toBe('player');
    expect(npc.role).toBe('civilian');
    expect(player.radius).toBe(ACTOR_COLLISION_RADIUS);
    expect(npc.radius).toBe(ACTOR_COLLISION_RADIUS);
    expect(ACTOR_COLLISION_RADIUS).toBeCloseTo(0.4, 5);
  });

  it('役割別設定ファイルに maxHp・速度・武器スロット数・蘇生可否・アイテム取得可否が定義されている', () => {
    const playerCfg = getActorRoleConfig('player');
    const botCfg = getActorRoleConfig('bot');
    const swatCfg = getActorRoleConfig('swat_trooper');
    const civCfg = getActorRoleConfig('civilian');

    expect(playerCfg.maxHp).toBe(100);
    expect(botCfg.maxHp).toBe(100);
    expect(swatCfg.maxHp).toBe(120);
    expect(civCfg.maxHp).toBe(60);

    expect(playerCfg.canBeRevived).toBe(false);
    expect(civCfg.canBeRevived).toBe(true);

    expect(playerCfg.canPickupItems).toBe(true);
    expect(civCfg.canPickupItems).toBe(false);

    expect(playerCfg.countsForCrimeScore).toBe(true);
    expect(civCfg.countsForCrimeScore).toBe(false);

    expect(playerCfg.maxWeaponSlots).toBeGreaterThan(1);
    expect(civCfg.maxWeaponSlots).toBe(1);
    expect(ACTOR_ROLE_CONFIGS.cop.walkSpeed).toBeGreaterThan(0);
  });

  it('共通のダメージ・アーマー吸収・無敵時間判定が動作する', () => {
    const npc = new NpcPedestrianActor({
      id: 'ped_1',
      role: 'civilian',
      x: 0,
      y: 0,
    });
    npc.armor = 20;
    npc.applyDamage(35, 'p1');
    expect(npc.armor).toBe(0);
    expect(npc.hp).toBe(45);
    expect(npc.lastDamageBy).toBe('p1');

    npc.invulnTimer = 1.0;
    npc.applyDamage(30, 'p1');
    expect(npc.hp).toBe(45);
  });

  it('共通の Z軸物理・ジャンプ・車両上面バウンド・水没判定が動作する', () => {
    const npc = new NpcPedestrianActor({
      id: 'ped_2',
      role: 'civilian',
      x: 0,
      y: 0,
      z: 0,
    });
    expect(npc.z).toBe(0);
    expect(npc.vz).toBe(0);

    npc.jump();
    expect(npc.vz).toBeCloseTo(10.8, 5);

    // 落下中に車両上面に接触するとバウンド延長する
    npc.z = 1.5;
    npc.vz = -1.0;
    npc.updateZPhysics(
      0.05,
      () => 0,
      () => 1.5,
    );
    expect(npc.vz).toBe(4.5);
    expect(npc.z).toBeGreaterThanOrEqual(1.5);

    // 接地＆水タイル判定
    npc.z = 0;
    npc.vz = 0;
    expect(npc.isWaterSubmerged(0, true)).toBe(true);
    expect(npc.isWaterSubmerged(0, false)).toBe(false);
  });

  it('電撃とスタンのタイマーは減少してゼロで止まる', () => {
    const npc = new NpcPedestrianActor({ id: 'ped', role: 'civilian', x: 0, y: 0 });
    npc.electroTimer = 0.5;
    npc.stunCooldown = 0.125;

    npc.tickTimers(0.25);
    expect(npc.electroTimer).toBe(0.25);
    expect(npc.stunCooldown).toBe(0);

    npc.tickTimers(0.5);
    expect(npc.electroTimer).toBe(0);
    expect(npc.stunCooldown).toBe(0);
  });

  it('吹っ飛び中は速度に応じて移動し、車両上面へ着地すると全方向の速度が止まる', () => {
    const npc = new NpcPedestrianActor({ id: 'ped', role: 'civilian', x: 0, y: 0, z: 2.125 });
    Object.assign(npc, { vx: 4, vy: -2, vz: -1, alive: false });
    const ground = vi.fn().mockReturnValue(0);
    const roof = vi.fn().mockReturnValue(2);
    const moveOnFoot = vi.fn();

    expect(npc.stepAirborneCorpsePhysics(0.125, ground, roof, moveOnFoot)).toBe(true);
    expect(moveOnFoot).toHaveBeenCalledExactlyOnceWith(0.5, -0.25);
    expect(npc).toMatchObject({ z: 2, vx: 0, vy: 0, vz: 0, angle: 0 });

    npc.z = 2 - 0.15;
    expect(npc.stepAirborneCorpsePhysics(0.125, ground, roof, moveOnFoot)).toBe(false);
    expect(npc.z).toBe(2);
    expect(moveOnFoot).toHaveBeenCalledTimes(1);
  });

  it('武器スロットは役割別上限に従い、NpcPedestrianActor.weaponId と連動する', () => {
    const npc = new NpcPedestrianActor({
      id: 'ped_3',
      role: 'cop',
      x: 0,
      y: 0,
      weaponId: 'pistol',
    });
    expect(npc.weaponId).toBe('pistol');
    expect(npc.weapons).toHaveLength(1);
    expect(npc.getActiveWeaponSlot().id).toBe('pistol');
    npc.throwChargeSec = 0.5;
    npc.switchWeapon(1);
    expect(npc.activeWeaponIndex).toBe(0);
    expect(npc.throwChargeSec).toBe(0.5);

    npc.weaponId = 'smg';
    expect(npc.weapons[0].id).toBe('smg');

    const player = new PlayerActor({
      id: 'p1',
      name: 'P1',
      isBot: false,
      colorIndex: 0,
      x: 0,
      y: 0,
    });
    expect(player.weapons[0].id).toBe('fist');
    player.weapons.push({ id: 'pistol', ammo: 24 });
    player.weapons.push({ id: 'smg', ammo: 30 });
    player.switchWeapon(1);
    expect(player.getActiveWeaponSlot().id).toBe('pistol');
    player.throwChargeSec = 0.5;
    player.switchWeapon(-2);
    expect(player.getActiveWeaponSlot().id).toBe('smg');
    expect(player.throwChargeSec).toBe(0);
    player.switchWeapon(1);
    expect(player.getActiveWeaponSlot().id).toBe('fist');
  });

  it('WorldState で生成されるプレイヤーと NPC は CharacterActor インスタンスで、水没・炎上接触延焼が共通動作する', async () => {
    const { WorldState } = await import('../../../../src/game-app/game/WorldState');
    const world = new WorldState(testMatchConfig({ mode: 'frag', targetValue: 10, timeLimitSec: 0, maxWantedLevel: 0 }));
    const p1 = world.addPlayer('p1', 'Alice', false);
    const ped = world.npcManager.spawnPedestrian('civilian', p1.x + 0.9, p1.y);

    expect(p1).toBeInstanceOf(CharacterActor);
    expect(ped).toBeInstanceOf(CharacterActor);
    expect(p1.radius).toBeCloseTo(0.4, 5);
    expect(ped.radius).toBeCloseTo(0.4, 5);

    // プレイヤーの炎上による周囲への接触延焼（NPC に合わせる）
    p1.onFire = true;
    p1.fireTimer = 5.0;
    world.step(1 / 60);
    expect(ped.onFire).toBe(true);

    // 水タイルに配置された NPC が水没死する（プレイヤーに合わせる）
    let waterX = -1;
    let waterY = -1;
    for (let gy = 0; gy < world.map.height && waterX < 0; gy++) {
      for (let gx = 0; gx < world.map.width; gx++) {
        if (world.map.tiles[gy * world.map.width + gx] === TileType.WATER) {
          waterX = (gx + 0.5) * world.map.tileSize;
          waterY = (gy + 0.5) * world.map.tileSize;
          break;
        }
      }
    }
    if (waterX >= 0) {
      // デスポーンされないようプレイヤーを水タイル付近に配置して確認
      p1.x = waterX + 6;
      p1.y = waterY;
      p1.onFire = false;
      const waterPed = world.npcManager.spawnPedestrian('civilian', waterX, waterY);
      world.step(1 / 60);
      expect(waterPed.alive).toBe(false);
    }
  });

  it('NPCもプレイヤーと同様に崖(段差)をジャンプなしで登れず、スロープからは登れる', async () => {
    const { createWorldWithStepAndRamp, paveArea } = await import('../../../helpers/map/v3Terrain');
    // v3 の段差は 25m 地形セルで決まるため、地形セルで低台・高台・スロープ帯・崖帯を造成したワールドを作る
    const { world, layout } = createWorldWithStepAndRamp({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    {
      const { stepX, rampStartX, lowZ, highZ } = layout;
      const rampY = (layout.rampY0 + layout.rampY1) / 2;
      const cliffY = (layout.cliffY0 + layout.cliffY1) / 2;
      paveArea(world, 0, layout.rampY0, stepX + 20, layout.cliffY1, TileType.SIDEWALK);
      for (const z of world.map.mapZones) {
        z.car_density = 0;
        z.ped_density = 0;
      }
      world.vehicles.clear();
      world.npcManager.pedestrians.length = 0;

      // プレイヤーを崖の向こう側（高い位置）に配置し、NPCが崖下から追跡(combat)して登ろうとするケース
      const p1 = world.addPlayer('p1', 'Alice', false);
      p1.x = stepX + 2;
      p1.y = cliffY;
      p1.z = highZ;
      p1.vz = 0;

      const npcCliff = world.npcManager.spawnPedestrian('hansya_member', stepX - 2, cliffY, undefined, 'fist');
      npcCliff.z = lowZ;
      npcCliff.state = 'combat';
      npcCliff.targetId = p1.id;

      for (let i = 0; i < 60; i++) {
        world.step(1 / 60);
      }
      expect(npcCliff.x).toBeLessThan(stepX);
      expect(npcCliff.z).toBeCloseTo(lowZ + 0.12, 2);

      // スロープ帯からは低い側 -> 高い側へ歩いて登れる
      p1.x = stepX + 6;
      p1.y = rampY;
      p1.z = highZ;
      const npcSlope = world.npcManager.spawnPedestrian('hansya_member', rampStartX + 2, rampY, undefined, 'fist');
      npcSlope.z = world.getGroundElevationAt(npcSlope.x, npcSlope.y);
      npcSlope.state = 'combat';
      npcSlope.targetId = p1.id;

      for (let i = 0; i < 600 && npcSlope.x <= stepX; i++) {
        world.step(1 / 60);
      }
      expect(npcSlope.x).toBeGreaterThan(stepX);
      expect(npcSlope.z).toBeCloseTo(highZ + 0.12, 2);
    }
  });
});
