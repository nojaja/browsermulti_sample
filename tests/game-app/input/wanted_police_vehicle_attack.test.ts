import { describe, expect, it } from 'vitest';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { TileType } from '../../../src/map/MapData';
import { findOpenFlatArea } from '../../helpers/world/openArea';
import { createShibuyaTestWorld } from '../../helpers/world/testMapProject';

describe('手配度 Lv.0 で警察車両への攻撃による即時 Lv.1 到達', () => {
  it('手配度 Lv.0 のプレイヤーが警察車両に銃撃を命中させると即時に手配度 Lv.1 になる', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 3,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    })!;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x - 4;
    p1.y = spot.y;
    p1.angle = 0;
    p1.wantedLevel = 0;
    p1.crimeScore = 0;
    p1.weapons = [{ id: 'pistol', ammo: 50 }];
    p1.activeWeaponIndex = 0;

    // 対照1: 一般車に1発当てただけでは Lv.1 にならない
    const civCar = world.spawnVehicle('taxi', spot.x + 2, spot.y, 0);
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 6; i++) world.step(1 / 60);
    expect(civCar.hp).toBeLessThan(civCar.maxHp);
    expect(p1.wantedLevel).toBe(0);

    // 対照2: 警察が乗っていない（無人）パトカーに1発当てただけでは Lv.1 にならない
    world.vehicles.delete(civCar.id);
    const emptyCopCar = world.spawnVehicle('police', spot.x + 2, spot.y, 0);
    emptyCopCar.isNpc = false;
    emptyCopCar.isPoliceNpc = false;
    emptyCopCar.driverId = null;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 6; i++) world.step(1 / 60);
    expect(emptyCopCar.hp).toBeLessThan(emptyCopCar.maxHp);
    expect(p1.wantedLevel).toBe(0);

    // 警察が乗っている警察車両に銃撃を命中させると即時に Lv.1 になる
    world.vehicles.delete(emptyCopCar.id);
    const copCar = world.spawnVehicle('police', spot.x + 2, spot.y, 0);
    copCar.isNpc = true;
    copCar.isPoliceNpc = true;
    copCar.driverId = `npc_${copCar.id}`;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 6; i++) world.step(1 / 60);
    expect(copCar.hp).toBeLessThan(copCar.maxHp);
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(1);
  });

  it('手配度 Lv.0 のプレイヤーが爆発で警察が乗っている警察車両にダメージを与えると即時に手配度 Lv.1 になる', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 3,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    })!;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x - 10;
    p1.y = spot.y;
    p1.wantedLevel = 0;
    p1.crimeScore = 0;

    const swatCar = world.spawnVehicle('swat', spot.x, spot.y, 0);
    swatCar.isNpc = true;
    swatCar.isPoliceNpc = true;
    swatCar.driverId = `npc_${swatCar.id}`;

    // ロケット弾で警察車両の近くに爆発を起こす（爆破しない程度に離れた位置へ着弾）
    p1.weapons = [{ id: 'rocket', ammo: 10 }];
    p1.activeWeaponIndex = 0;
    p1.angle = 0;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(swatCar.hp).toBeLessThan(swatCar.maxHp);
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(1);
  });
});
