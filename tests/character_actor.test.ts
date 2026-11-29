import { describe, expect, it } from 'vitest';
import {
  ACTOR_COLLISION_RADIUS,
  ACTOR_ROLE_CONFIGS,
  getActorRoleConfig,
} from '../src/game/config/actorConfig';
import {
  CharacterActor,
  NpcPedestrianActor,
  PlayerActor,
} from '../src/game/CharacterActor';
import { WorldState } from '../src/game/WorldState';
import { ELEVATION_STEP_METERS, TileType } from '../src/map/MapData';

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
    npc.updateZPhysics(0.05, () => 0, () => 1.5);
    expect(npc.vz).toBe(4.5);
    expect(npc.z).toBeGreaterThanOrEqual(1.5);

    // 接地＆水タイル判定
    npc.z = 0;
    npc.vz = 0;
    expect(npc.isWaterSubmerged(0, true)).toBe(true);
    expect(npc.isWaterSubmerged(0, false)).toBe(false);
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
    player.switchWeapon(1);
    expect(player.getActiveWeaponSlot().id).toBe('pistol');
  });

  it('WorldState で生成されるプレイヤーと NPC は CharacterActor インスタンスで、水没・炎上接触延焼が共通動作する', () => {
    const world = new WorldState({
      mode: 'frag',
      mapId: 'tokyo',
      targetValue: 10,
      timeLimitSec: 0,
      copsEnabled: false,
      maxWantedLevel: 0,
    });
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

  it('NPCもプレイヤーと同様に崖(段差)をジャンプなしで登れず、スロープからは登れる', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const m = world.map;
    const ts = m.tileSize;
    for (let ty = 10; ty <= 14; ty++) {
      for (let tx = 10; tx <= 15; tx++) {
        const i = ty * m.width + tx;
        m.tiles[i] = TileType.SIDEWALK;
        m.medianTiles[i] = 0;
        m.slopeTiles[i] = 0;
        m.baseElevations[i] = tx <= 12 ? 1 : 2;
      }
    }
    // ty=11, tx=12 に東向き上り坂 (slopeTiles = 2) を設置し、ty=13 は坂なしの崖にする
    m.slopeTiles[11 * m.width + 12] = 2;

    // プレイヤーを崖の向こう側（高い位置）に配置し、NPCが崖下から追跡(combat)して登ろうとするケース
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 14.0 * ts;
    p1.y = 13.5 * ts;
    p1.z = 2 * ELEVATION_STEP_METERS;
    p1.vz = 0;

    const npcCliff = world.npcManager.spawnPedestrian('gang_member', 12.5 * ts, 13.5 * ts, undefined, 'fist');
    npcCliff.z = 1 * ELEVATION_STEP_METERS;
    npcCliff.state = 'combat';
    npcCliff.targetId = p1.id;

    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    expect(npcCliff.x).toBeLessThan(13 * ts);
    expect(npcCliff.z).toBeCloseTo(1 * ELEVATION_STEP_METERS, 2);

    // スロープ側(ty=11)からは低い側(tx=11.5) -> 高い側(tx=13.5)へ歩いて登れる
    p1.x = 14.0 * ts;
    p1.y = 11.5 * ts;
    p1.z = 2 * ELEVATION_STEP_METERS;
    const npcSlope = world.npcManager.spawnPedestrian('gang_member', 11.5 * ts, 11.5 * ts, undefined, 'fist');
    npcSlope.z = 1 * ELEVATION_STEP_METERS;
    npcSlope.state = 'combat';
    npcSlope.targetId = p1.id;

    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
    }
    expect(npcSlope.x).toBeGreaterThan(13 * ts);
    expect(npcSlope.z).toBeCloseTo(2 * ELEVATION_STEP_METERS, 2);
  });
});
