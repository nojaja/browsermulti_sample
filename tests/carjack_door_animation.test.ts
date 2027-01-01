import { expect, it } from 'vitest';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';
import { makeSlopeProject } from './helpers/slopeProjects';

describe('引きずり下ろすときの扉', () => {
  it('4. 警察やカージャッカーがプレイヤーを引きずり下ろすときにも車両の扉が開く', () => {
    const project = makeSlopeProject([0, 0, 0, 0]);
    const world = new WorldState(
      { mode: 'points', mapId: 'shibuya', targetValue: 10000, timeLimitSec: 300, copsEnabled: true, maxWantedLevel: 4 },
      { project },
    );
    const renderer = new SpriteStackRenderer('noon');

    const p1 = world.addPlayer('p1', 'Driver', false);
    const car = world.spawnVehicle('taxi', 50, 100, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    p1.wantedLevel = 2;

    // 警察が引きずり下ろして逮捕するとき
    world.bustPlayer(p1.id);
    expect(car.doorTimer).toBeGreaterThanOrEqual(0.6);
    renderer.sync(world, 1 / 60, 'p1');
    // 0.6 -> 0.5 付近のフレームで扉が開いている（0.6 ちょうどだと sin(PI)=0 のため少し進める）
    car.tickTimers(0.2);
    renderer.sync(world, 1 / 60, 'p1');
    expect(Math.abs(renderer.getVehicleDoorAngle(car.id))).toBeGreaterThan(0.1);

    // カージャッカー（forceExitVehicle）がプレイヤーを引きずり下ろすとき
    const p2 = world.addPlayer('p2', 'Victim', false);
    const car2 = world.spawnVehicle('sports', 70, 100, 0);
    car2.z = world.getGroundElevationAt(car2.x, car2.y);
    car2.driverId = p2.id;
    p2.vehicleId = car2.id;
    world.forceExitVehicle(p2.id, 2.0);
    expect(car2.doorTimer).toBeGreaterThanOrEqual(0.6);
    car2.tickTimers(0.2);
    renderer.sync(world, 1 / 60, 'p2');
    expect(Math.abs(renderer.getVehicleDoorAngle(car2.id))).toBeGreaterThan(0.1);
  });
});

describe('NPC による車の強奪', () => {
  it('19. NPCがプレイヤーの車を奪うとき扉が開き、プレイヤーは開いた扉側に出て、NPCは扉を閉めるまで待ってから発進する', () => {
    const project = makeSlopeProject([0, 0, 0, 0, 0, 0, 0, 0]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const p1 = world.addPlayer('p1', 'Victim', false);
    const car = world.spawnVehicle('taxi', 50, 100, 0, false);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    p1.x = car.x;
    p1.y = car.y;

    // 運転席側 (+Math.PI/2 => +Y方向) のすぐ近くに車泥棒NPCを配置
    const thief = world.npcManager.pedManager.spawnPedestrian('car_thief', 50, 103.5);
    thief.state = 'steal_car';
    thief.targetId = car.id;
    const doorDirX = Math.cos(car.angle + Math.PI / 2);
    const doorDirY = Math.sin(car.angle + Math.PI / 2);

    // 接近して強奪が完了するまでステップ実行
    let stolen = false;
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (car.driverId === thief.id) {
        stolen = true;
        break;
      }
    }
    expect(stolen).toBe(true);
    // 1. 車両の扉が開いていること
    expect(car.doorTimer).toBeGreaterThanOrEqual(0.5);
    // 2. プレイヤーは開いた扉側 (+Math.PI/2) に出ていること
    expect(p1.vehicleId).toBeNull();
    const playerSideDot = (p1.x - car.x) * doorDirX + (p1.y - car.y) * doorDirY;
    expect(playerSideDot).toBeGreaterThan(1.0);

    // 3. NPCは奪った直後、扉を閉めるモーションの間 (0.3s) は発進せず待機すること
    const posAtTakeoverX = car.x;
    const posAtTakeoverY = car.y;
    for (let i = 0; i < 18; i++) {
      world.step(1 / 60);
      expect(car.throttleActive).toBe(false);
    }
    expect(Math.hypot(car.x - posAtTakeoverX, car.y - posAtTakeoverY)).toBeLessThan(0.2);

    // 4. 扉が閉まりきった後は通常通りアクセルを踏んで発進すること
    for (let i = 0; i < 40; i++) {
      world.step(1 / 60);
    }
    expect(car.doorTimer).toBe(0);
    expect(Math.hypot(car.x - posAtTakeoverX, car.y - posAtTakeoverY)).toBeGreaterThan(0.5);
  });
});
