import { describe, expect, it, vi } from 'vitest';
import { WEAPONS } from '../src/game-app/game/constants';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import { TileType } from '../src/map/MapData';
import { findOpenFlatArea } from './helpers/openArea';
import { gedge, gnode, makeRoadGraphWorld } from './helpers/roadGraphWorld';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * 各種武器の挙動検証で共通の初期ワールドを用意するために定義。
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld() {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

describe('仕様 第2章: 銃器・特殊武器・投擲物理・放水銃', () => {
  it('2.1 Silenced S-Uzi は AI 聴覚イベント (gunshot) を発行せず、低輝度フラグを持つ', () => {
    const world = makeWorld();
    expect(WEAPONS.silenced_smg).toBeDefined();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'silenced_smg', ammo: 30 });
    p1.activeWeaponIndex = p1.weapons.length - 1;

    const spy = vi.spyOn(world.npcManager, 'notifyDangerEvent');
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);

    expect(world.recentShots.some((s) => s.weaponId === 'silenced_smg' && s.isSilenced)).toBe(true);
    expect(spy).not.toHaveBeenCalledWith(expect.any(Number), expect.any(Number), 'gunshot', expect.anything());
  });

  it('2.1 ElectroGun は前方コーンの複数ターゲットに同時分岐接続し、1.0秒で離すと復帰、2.0秒継続で感電死させる', () => {
    const world = makeWorld();
    expect(WEAPONS.electro_gun).toBeDefined();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'electro_gun', ammo: 100 });
    p1.activeWeaponIndex = p1.weapons.length - 1;
    p1.angle = 0;

    const ped1 = world.npcManager.spawnPedestrian('civilian', p1.x + 5, p1.y - 1.5);
    const ped2 = world.npcManager.spawnPedestrian('civilian', p1.x + 6, p1.y + 1.5);
    const car = world.spawnVehicle('sedan', p1.x + 7, p1.y, 0);
    const initialCarHp = car.hp;

    // 1.0秒間照射 -> 両ターゲットへ電撃アークが接続され、まだ生存していること
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
      world.step(1 / 60);
    }
    expect(world.activeLightningArcs.length).toBeGreaterThanOrEqual(2);
    expect(ped1.alive).toBe(true);
    expect(ped2.alive).toBe(true);
    expect(ped1.shockProgress).toBeGreaterThan(0.5);
    // 車両へのダメージは極めて低い
    expect(car.hp).toBeGreaterThan(initialCarHp - 10);

    // 照射を止めると感電蓄積がリセットされ生存復帰する
    for (let i = 0; i < 30; i++) {
      world.applyInput('p1', { seq: 100 + i, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(ped1.alive).toBe(true);
    expect(ped1.shockProgress).toBe(0);

    // 改めて 2.0秒以上継続照射すると感電死・黒焦げ化すること
    for (let i = 0; i < 130; i++) {
      world.applyInput('p1', { seq: 200 + i, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
      world.step(1 / 60);
    }
    expect(ped1.alive).toBe(false);
    expect(ped1.isCharred).toBe(true);
    expect(ped2.alive).toBe(false);
    expect(ped2.isCharred).toBe(true);
  });

  /**
   * 建物タイルの西側陸地境界座標検索
   *
   * マップ内で左隣が建物でも水タイルでもない BUILDING タイルの西側境界座標を返す。
   * テストケース内の二重ループと条件分岐を分離して認知的複雑度を抑えるために定義。
   * @param world - 検索対象の WorldState インスタンス
   * @returns 見つかった建物壁面のワールド座標。存在しない場合は null
   */
  /**
   * テスト用の矩形建物を配置し、西側壁面座標を返す
   * @param world - 配置対象の WorldState インスタンス
   * @returns 建物西壁のワールド座標
   */
  function placeTestBuildingWestEdge(world: WorldState): { x: number; y: number } {
    const ts = world.map.tileSize;
    const tx = Math.floor(240 / ts);
    const ty = Math.floor(180 / ts);
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        world.map.tiles[(ty + dy) * world.map.width + (tx + dx)] = TileType.BUILDING;
      }
    }
    const minX = tx * ts;
    const minY = ty * ts;
    world.map.buildingBoxes ??= [];
    world.map.buildingBoxes.push({
      minX,
      maxX: minX + 3 * ts,
      minY,
      maxY: minY + 3 * ts,
    });
    return { x: minX, y: minY + 1.5 * ts };
  }

  it('2.1 手榴弾はホールドと走行慣性で飛距離が伸び、壁反射とバウンド後に時限起爆する', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B')],
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 120;
    p1.y = 200;
    p1.weapons.push({ id: 'grenade', ammo: 5 });
    p1.activeWeaponIndex = p1.weapons.length - 1;

    // 静止＋短押し投擲
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(0.1);
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    const shortGrenade = world.projectiles[0];
    expect(shortGrenade).toBeDefined();
    const shortSpeed = Math.hypot(shortGrenade.vx, shortGrenade.vy);
    world.projectiles.length = 0;

    // 走行＋長押し投擲
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 3, moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.FIRE | InputAction.SPRINT });
    for (let i = 0; i < 40; i++) world.step(1 / 60);
    world.applyInput('p1', { seq: 4, moveX: 1, moveY: 0, aimAngle: 0, actions: InputAction.SPRINT });
    world.step(1 / 60);
    const longGrenade = world.projectiles[0];
    expect(longGrenade).toBeDefined();
    const longSpeed = Math.hypot(longGrenade.vx, longGrenade.vy);
    expect(longSpeed).toBeGreaterThan(shortSpeed * 1.4);

    // 壁に向かって手榴弾を投げると消滅せず反射し、2.0〜2.5秒後に爆発すること
    const edge = placeTestBuildingWestEdge(world);
    world.projectiles.length = 0;
    p1.alive = true;
    p1.x = edge.x - 2.0;
    p1.y = edge.y;
    p1.vx = 0;
    p1.vy = 0;
    p1.z = 0;
    p1.vz = 0;
    p1.fireCooldown = 0;
    p1.throwChargeSec = 0;
    p1.activeWeaponIndex = p1.weapons.findIndex((w) => w.id === 'grenade');
    expect(p1.weapons[p1.activeWeaponIndex].id).toBe('grenade');
    world.applyInput('p1', { seq: 5, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(0.2);
    expect(p1.throwChargeSec).toBeGreaterThan(0);
    world.applyInput('p1', { seq: 6, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    const bounceGrenade = world.projectiles[0];
    expect(bounceGrenade).toBeDefined();

    // 0.3秒後に壁で跳ね返って vx < 0 になり、まだ爆発していないこと
    for (let i = 0; i < 20; i++) world.step(1 / 60);
    expect(bounceGrenade.vx).toBeLessThan(0);
    expect(world.recentExplosions).toHaveLength(0);

    // 合計 2.5 秒経過で時限起爆
    let exploded = false;
    for (let i = 0; i < 150; i++) {
      world.step(1 / 60);
      if (world.recentExplosions.length > 0) {
        exploded = true;
        break;
      }
    }
    expect(exploded).toBe(true);
  });

  it('2.1 火炎瓶は着弾と同時に炎上ゾーンを展開し、車両・歩行者を即時着火する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const area = findOpenFlatArea(world, {
      halfWidthTiles: 3,
      halfHeightTiles: 3,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    });
    if (area) {
      p1.x = area.x;
      p1.y = area.y;
      p1.z = world.getGroundElevationAt(p1.x, p1.y);
    }
    p1.weapons.push({ id: 'molotov', ammo: 3 });
    p1.activeWeaponIndex = p1.weapons.length - 1;
    p1.angle = 0;

    const tank = world.spawnVehicle('tank', p1.x + 8, p1.y, 0);
    const ped = world.npcManager.spawnPedestrian('civilian', p1.x + 8, p1.y + 1);

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(0.1);
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });

    for (let i = 0; i < 90; i++) world.step(1 / 60);
    expect(world.fireZones.length).toBeGreaterThanOrEqual(1);
    expect(tank.onFire).toBe(true);
    expect(ped.onFire).toBe(true);
  });

  it('2.1 消防車の放水銃 (Water Cannon) は炎上中の車両・歩行者・路面火災を消火し歩行者を押し戻す', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const firetruck = world.spawnVehicle('firetruck', p1.x, p1.y, 0);
    firetruck.driverId = p1.id;
    p1.vehicleId = firetruck.id;

    const burningCar = world.spawnVehicle('sedan', firetruck.x + 6, firetruck.y, 0);
    burningCar.hp = 0;
    burningCar.isBurning = true;
    burningCar.onFire = true;
    burningCar.burnGraceTimer = 3.0;

    const burningPed = world.npcManager.spawnPedestrian('civilian', firetruck.x + 5, firetruck.y);
    burningPed.onFire = true;
    const pedStartX = burningPed.x;

    world.spawnFireZone(firetruck.x + 5, firetruck.y, 2.0, 5.0, null, false);

    // 放水銃を発射
    for (let i = 0; i < 15; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
      world.step(1 / 60);
    }

    expect(burningCar.onFire).toBe(false);
    expect(burningCar.isBurning).toBe(false);
    expect(burningPed.onFire).toBe(false);
    expect(burningPed.x).toBeGreaterThan(pedStartX);
    expect(world.fireZones).toHaveLength(0);
  });
});
