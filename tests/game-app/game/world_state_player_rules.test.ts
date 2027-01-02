import { describe, expect, it } from 'vitest';
import { PLAYER_CONFIG } from '../../../src/game-app/game/config/gameConfig';
import { KillCause } from '../../../src/game-app/game/rules/GameRules';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import type { PlayerCorpse, PlayerEntity } from '../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { TileType } from '../../../src/map/MapData';
import { setupPlayerWorld, TEST_DT, tickPlayer } from '../../helpers/world/worldStateTestKit';

/**
 * WorldState のプレイヤー更新のうち、武器の持ち替え・投擲の溜め・カメラパン・プレイ範囲のクランプ・
 * 乗車状態の復旧・修理ショップの対象外条件・帯電・死亡中の死体同期・リスポーン・水没を検証する。
 */

/**
 * プレイヤーを指定車種の運転席に乗せる
 * @param world ワールド
 * @param p プレイヤー
 * @param category 車種
 * @returns 車両
 */
function seatDriver(world: WorldState, p: PlayerEntity, category: 'taxi' | 'police' | 'firetruck' | 'swat') {
  const v = world.spawnVehicle(category, p.x, p.y, 0);
  v.driverId = p.id;
  p.vehicleId = v.id;
  return v;
}

describe('WorldState 武器の持ち替えと投擲', () => {
  it('数字キーは押した瞬間だけ武器を選び、押し続けている間は X での持ち替えを上書きしない', () => {
    const { world, p } = setupPlayerWorld();
    p.weapons = [
      { id: 'fist', ammo: Infinity },
      { id: 'pistol', ammo: 10 },
      { id: 'grenade', ammo: 3 },
    ];
    p.activeWeaponIndex = 0;
    tickPlayer(world, { weaponSlot: 2 });
    expect(p.activeWeaponIndex).toBe(1);
    tickPlayer(world, { weaponSlot: 2, actions: InputAction.NEXT_WEAPON });
    expect(p.activeWeaponIndex).toBe(2);
    tickPlayer(world, { weaponSlot: 2 });
    expect(p.activeWeaponIndex).toBe(2);
  });

  it('数字キー 0（未選択）と乗車中の数字キーでは武器を選ばない', () => {
    const { world, p } = setupPlayerWorld();
    p.weapons = [
      { id: 'fist', ammo: Infinity },
      { id: 'pistol', ammo: 10 },
    ];
    p.activeWeaponIndex = 1;
    p.lastWeaponSlot = 5;
    tickPlayer(world, { weaponSlot: 0 });
    expect(p.activeWeaponIndex).toBe(1);
    seatDriver(world, p, 'taxi');
    tickPlayer(world, { weaponSlot: 1 });
    expect(p.activeWeaponIndex).toBe(1);
  });

  it('投擲武器は弾があり発射待ちが終わっているときだけ溜まり、弾切れ・発射待ち中は溜まらない', () => {
    const { world, p } = setupPlayerWorld();
    p.weapons = [{ id: 'grenade', ammo: 0 }];
    p.activeWeaponIndex = 0;
    tickPlayer(world, { actions: InputAction.FIRE });
    expect(p.throwChargeSec).toBe(0);

    p.weapons[0].ammo = 2;
    p.fireCooldown = 5;
    tickPlayer(world, { actions: InputAction.FIRE });
    expect(p.throwChargeSec).toBe(0);

    p.fireCooldown = 0;
    tickPlayer(world, { actions: InputAction.FIRE });
    expect(p.throwChargeSec).toBeCloseTo(TEST_DT, 9);
  });
});

describe('WorldState カメラパンとプレイ範囲', () => {
  it('接地中のカメラパンでは止まり、空中のカメラパンでは水平速度を保つ', () => {
    const { world, p } = setupPlayerWorld();
    p.vx = 3;
    tickPlayer(world, { moveX: 1, actions: InputAction.CAMERA_PAN });
    expect(p.vx).toBe(0);

    p.z += 5;
    p.vx = 3;
    tickPlayer(world, { moveX: -1, actions: InputAction.CAMERA_PAN });
    expect(p.vx).toBe(3);
  });

  it('境界付きのプレイ範囲から出ようとすると、半径分内側へ戻される（四方とも）', () => {
    const { world, p } = setupPlayerWorld();
    const c = { x: p.x, y: p.y };
    world.map.playableBounds = { minX: c.x - 1, maxX: c.x + 1, minY: c.y - 1, maxY: c.y + 1, hasBorder: true };
    const cases = [
      { x: c.x + 3, y: c.y, ex: c.x + 1 - p.radius, ey: c.y },
      { x: c.x - 3, y: c.y, ex: c.x - 1 + p.radius, ey: c.y },
      { x: c.x, y: c.y + 3, ex: c.x, ey: c.y + 1 - p.radius },
      { x: c.x, y: c.y - 3, ex: c.x, ey: c.y - 1 + p.radius },
    ];
    for (const k of cases) {
      p.x = k.x;
      p.y = k.y;
      tickPlayer(world);
      expect(p.x).toBeCloseTo(k.ex, 6);
      expect(p.y).toBeCloseTo(k.ey, 6);
    }
  });
});

describe('WorldState 乗車状態の復旧', () => {
  it('乗っていた車両が爆発・消滅すると降車扱いになり、そのフレームから歩ける', () => {
    const { world, p } = setupPlayerWorld();
    const v = seatDriver(world, p, 'taxi');
    p.pendingExit = true;
    v.exploded = true;
    tickPlayer(world, { moveX: 1 });
    expect(p.vehicleId).toBeNull();
    expect(p.pendingExit).toBe(false);
    expect(p.vx).toBeCloseTo(PLAYER_CONFIG.walkSpeed, 6);
  });

  it('運転権が他人へ移ると車外へ降ろされ、そのフレームから歩ける', () => {
    const { world, p } = setupPlayerWorld();
    const v = seatDriver(world, p, 'taxi');
    v.driverId = 'someone_else';
    tickPlayer(world, { moveX: 1 });
    expect(p.vehicleId).toBeNull();
    expect(Math.hypot(p.x - v.x, p.y - v.y)).toBeGreaterThan(1);
    expect(p.vx).toBeCloseTo(PLAYER_CONFIG.walkSpeed, 6);
  });
});

describe('WorldState 修理ショップの対象外と境界', () => {
  it('警察・消防・SWAT 車両では使えず、所持金ちょうど 1000 点なら使える', () => {
    for (const category of ['police', 'firetruck', 'swat'] as const) {
      const { world, p } = setupPlayerWorld();
      const v = seatDriver(world, p, category);
      world.map.paintShops.push({ x: v.x + 1, y: v.y });
      p.score = 5000;
      p.wantedLevel = 2;
      tickPlayer(world);
      expect(p.score).toBe(5000);
    }
    const { world, p } = setupPlayerWorld();
    const v = seatDriver(world, p, 'taxi');
    world.map.paintShops.push({ x: v.x + 1, y: v.y });
    p.score = 1000;
    p.wantedLevel = 2;
    tickPlayer(world);
    expect(p.score).toBe(0);
  });

  it('手配が無くても車両が傷んでいれば修理し、ちょうど 4.5m 離れたショップは使わない', () => {
    const { world, p } = setupPlayerWorld();
    const v = seatDriver(world, p, 'taxi');
    v.x = Math.round(v.x);
    v.y = Math.round(v.y);
    world.map.paintShops.push({ x: v.x + 1, y: v.y });
    p.score = 2000;
    v.hp = v.maxHp - 10;
    tickPlayer(world);
    expect(p.score).toBe(1000);
    expect(v.hp).toBe(v.maxHp);

    const far = setupPlayerWorld();
    const farCar = seatDriver(far.world, far.p, 'taxi');
    farCar.x = Math.round(farCar.x);
    farCar.y = Math.round(farCar.y);
    far.world.map.paintShops.push({ x: farCar.x + 4.5, y: farCar.y });
    far.p.score = 2000;
    farCar.hp = farCar.maxHp - 10;
    tickPlayer(far.world);
    expect(far.p.score).toBe(2000);
  });
});

describe('WorldState 帯電の追加条件', () => {
  it('乗車中の帯電プレイヤーは近くの相手を感電させない', () => {
    const { world, p } = setupPlayerWorld();
    const other = world.addPlayer('p2', 'Bob', false);
    other.invulnTimer = 0;
    seatDriver(world, p, 'taxi');
    p.electroTimer = 10;
    tickPlayer(world);
    other.x = p.x + 0.5;
    other.y = p.y;
    tickPlayer(world);
    expect(other.hp).toBe(PLAYER_CONFIG.maxHp);
  });

  it('帯電で倒した相手のキル通知は電撃銃によるものとして出る', () => {
    const { world, p } = setupPlayerWorld();
    const other = world.addPlayer('p2', 'Bob', false);
    other.invulnTimer = 0;
    other.hp = 10;
    other.x = p.x + 0.5;
    other.y = p.y;
    p.electroTimer = 10;
    tickPlayer(world);
    const notice = world.recentHudNotices.find((n) => n.kind === 'kill');
    expect(notice?.text).toContain('電撃銃');
  });
});

describe('WorldState 死亡中のプレイヤー', () => {
  /**
   * 死体レコードを作る
   * @param id 死体ID
   * @param playerId 持ち主のプレイヤーID
   * @returns 死体
   */
  function corpse(id: string, playerId: string): PlayerCorpse {
    return { id, playerId, x: 0, y: 0, z: 0, angle: 0, colorIndex: 0, isCharred: false, timer: 100 };
  }

  it('吹っ飛び中の死体は、そのプレイヤーの一番新しい死体レコードだけに位置を反映する', () => {
    const { world, p } = setupPlayerWorld();
    p.alive = false;
    p.respawnTimer = 100;
    p.z += 3;
    p.vx = 2;
    const older = corpse('c1', p.id);
    const latest = corpse('c2', p.id);
    const others = corpse('c3', 'someone');
    world.playerCorpses.push(older, latest, others);
    world.step(TEST_DT);
    expect(latest.x).toBeCloseTo(p.x, 6);
    expect(latest.y).toBeCloseTo(p.y, 6);
    expect(latest.z).toBeCloseTo(p.z, 6);
    expect(latest.angle).toBeCloseTo(p.angle, 6);
    expect(older.x).toBe(0);
    expect(others.x).toBe(0);
  });

  it('そのプレイヤーの死体が一覧の先頭にしか無くても位置を反映する', () => {
    const { world, p } = setupPlayerWorld();
    p.alive = false;
    p.respawnTimer = 100;
    p.z += 3;
    p.vx = 2;
    const own = corpse('c1', p.id);
    world.playerCorpses.push(own, corpse('c2', 'someone'));
    world.step(TEST_DT);
    expect(own.x).toBeCloseTo(p.x, 6);
  });

  it('リスポーン待ちがちょうど尽きたフレームに復活する', () => {
    const { world, p } = setupPlayerWorld();
    p.alive = false;
    p.respawnTimer = 0.5;
    world.step(0.25);
    expect(p.alive).toBe(false);
    world.step(0.25);
    expect(p.alive).toBe(true);
  });
});

describe('WorldState 水没', () => {
  it('水タイルの水面まで沈んだ徒歩プレイヤーは死亡する', () => {
    const { world, p } = setupPlayerWorld();
    const tx = Math.floor(p.x / world.map.tileSize);
    const ty = Math.floor(p.y / world.map.tileSize);
    world.map.tiles = world.map.tiles.slice();
    world.map.tiles[ty * world.map.width + tx] = TileType.WATER;
    tickPlayer(world);
    expect(p.alive).toBe(false);
  });
});

describe('WorldState 他プレイヤー撃破のスコア移譲', () => {
  it('倒したプレイヤーは相手のスコアの半分を報酬とポップアップで得て、倒された側は半分失う', () => {
    const { world, p: attacker } = setupPlayerWorld();
    const victim = world.addPlayer('p2', 'Bob', true);
    attacker.score = 400;
    victim.score = 1201;
    victim.invulnTimer = 0;

    world.damagePlayer(victim.id, 999, attacker.id, KillCause.WEAPON);

    expect(victim.alive).toBe(false);
    expect(attacker.score).toBe(1000);
    expect(victim.score).toBe(601);
    expect(world.recentScorePopups).toHaveLength(1);
    expect(world.recentScorePopups[0]).toMatchObject({ amount: 600, category: 'kill_weapon' });
  });

  it('手配中の相手を倒すと、撃破時点の手配度の倍率で報酬が増える（手配度は撃破後に解除される）', () => {
    const { world, p: attacker } = setupPlayerWorld();
    const victim = world.addPlayer('p2', 'Bob', true);
    attacker.score = 0;
    victim.score = 1000;
    victim.wantedLevel = 6;
    victim.invulnTimer = 0;

    world.damagePlayer(victim.id, 999, attacker.id, KillCause.WEAPON);

    expect(victim.alive).toBe(false);
    expect(victim.wantedLevel).toBe(0);
    expect(victim.score).toBe(500);
    expect(attacker.score).toBe(1500);
    expect(world.recentScorePopups[0]).toMatchObject({ amount: 1500 });
  });

  it('水没による自滅では所持ポイントが半分になり、誰にも入らない', () => {
    const { world, p: attacker } = setupPlayerWorld();
    const victim = world.addPlayer('p2', 'Bob', true);
    attacker.score = 100;
    victim.score = 900;
    victim.invulnTimer = 0;

    world.damagePlayer(victim.id, 999, null, KillCause.SUICIDE_OR_COP, 'water');

    expect(victim.alive).toBe(false);
    expect(victim.score).toBe(450);
    expect(attacker.score).toBe(100);
    expect(world.recentScorePopups).toHaveLength(0);
  });

  it('被害者のスコアが 0 のときはポップアップを出さずスコアは変動しない', () => {
    const { world, p: attacker } = setupPlayerWorld();
    const victim = world.addPlayer('p2', 'Bob', true);
    attacker.score = 200;
    victim.score = 0;
    victim.invulnTimer = 0;

    world.damagePlayer(victim.id, 999, attacker.id, KillCause.VEHICLE_RAM);

    expect(victim.alive).toBe(false);
    expect(attacker.score).toBe(200);
    expect(victim.score).toBe(0);
    expect(world.recentScorePopups).toHaveLength(0);
  });
});
