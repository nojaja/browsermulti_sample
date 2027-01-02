import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { BotPathfinder } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import { TileType } from '../../../../../src/map/MapData';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

describe('BOT の経路探索', () => {
  it.each([
    { scenario: '車体の中央', along: 0, across: 0, visible: false },
    { scenario: '前端のクリアランス内', along: 0.3, across: 0, visible: false },
    { scenario: '後端のクリアランス内', along: -0.3, across: 0, visible: false },
    { scenario: '左側面のクリアランス内', along: 0, across: 0.3, visible: false },
    { scenario: '右側面のクリアランス内', along: 0, across: -0.3, visible: false },
    { scenario: '角のクリアランス内', along: 0.3, across: 0.3, visible: false },
    { scenario: '後端と片側面に接近した角のクリアランス内', along: -0.3, across: 0.3, visible: false },
    { scenario: '前端と片側面に接近した角のクリアランス内', along: 0.3, across: -0.3, visible: false },
    { scenario: '角から半径より遠い', along: 0.4, across: 0.4, visible: true },
    { scenario: '側面から半径より遠い', along: 0, across: 0.6, visible: true },
    { scenario: '車から十分離れている', along: 4, across: 0, visible: true },
  ])('斜めに停車した車の付近で、$scenario の通行可否を判定する', ({ along, across, visible }) => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const pathfinder = new BotPathfinder(world);
    const angle = Math.PI / 6;
    const car = world.spawnVehicle('taxi', 50, 55, angle);
    const { lengthMeters, widthMeters } = VEHICLES.taxi;
    const forward = along + Math.sign(along) * (lengthMeters / 2);
    const sideways = across + Math.sign(across) * (widthMeters / 2);
    const x = car.x + forward * Math.cos(angle) - sideways * Math.sin(angle);
    const y = car.y + forward * Math.sin(angle) + sideways * Math.cos(angle);

    // 短い見通し線の終点で車体からの距離を検証する。
    expect(pathfinder.hasLineOfSight(x - 0.2, y, x, y, 0.5, [car])).toBe(visible);
  });

  it('クリアランスの円が車体側面に接するだけなら通行できる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const pathfinder = new BotPathfinder(world);
    const car = world.spawnVehicle('taxi', 50, 55, 0);
    const y = 57;
    const clearanceRadius = y - car.y - VEHICLES.taxi.widthMeters / 2;

    expect(pathfinder.hasLineOfSight(49.8, y, 50, y, clearanceRadius, [car])).toBe(true);
    expect(pathfinder.hasLineOfSight(49.8, y, 50, y, clearanceRadius + 0.01, [car])).toBe(false);
  });

  it('駐車車両を迂回してゴールに到達し、除外車両を指定すると同じ区間を直進できる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const pathfinder = new BotPathfinder(world);
    const car = world.spawnVehicle('taxi', 50, 55, Math.PI / 6);
    const start = { x: 43, y: 55 };
    const goal = { x: 57, y: 55 };
    const clearanceRadius = 0.5;

    expect(pathfinder.hasLineOfSight(start.x, start.y, goal.x, goal.y, clearanceRadius, [car])).toBe(false);
    const path = pathfinder.findPath(start.x, start.y, goal.x, goal.y, { clearanceRadius });
    expect(path.length).toBeGreaterThan(1);
    expect(path.at(-1)).toEqual(goal);
    let previous = start;
    for (const point of path) {
      expect(pathfinder.hasLineOfSight(previous.x, previous.y, point.x, point.y, clearanceRadius, [car])).toBe(true);
      previous = point;
    }

    expect(
      pathfinder.findPath(start.x, start.y, goal.x, goal.y, { clearanceRadius, excludeVehicleId: car.id }),
    ).toEqual([goal]);
  });

  it('水域でゴールに到達できないときは手前の経路を返し、次の探索では反対側からも経路を引ける', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const { map } = world;
    const waterColumn = 12;
    const waterX = waterColumn * map.tileSize;
    for (let row = 0; row < map.height; row++) {
      map.tiles[row * map.width + waterColumn] = TileType.WATER;
    }
    const pathfinder = new BotPathfinder(world);
    const left = { x: waterX - 9, y: 55 };
    const right = { x: waterX + map.tileSize + 15, y: 55 };
    const options = { clearanceRadius: 0.5 };

    const fromLeft = pathfinder.findPath(left.x, left.y, right.x, right.y, options);
    expect(fromLeft.at(-1)?.x).toBeGreaterThan(left.x);
    expect(fromLeft.every((point) => point.x < waterX)).toBe(true);

    const fromRight = pathfinder.findPath(right.x, right.y, left.x, left.y, options);
    expect(fromRight.at(-1)?.x).toBeLessThan(right.x);
    expect(fromRight.every((point) => point.x >= waterX + map.tileSize)).toBe(true);
  });
});
