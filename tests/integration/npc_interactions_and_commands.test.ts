import { describe, expect, it } from 'vitest';
import { stepUntil } from '../helpers/game/boarding';
import { findOpenFlatArea } from '../helpers/world/openArea';
import { createShibuyaTestWorld } from '../helpers/world/testMapProject';

describe('npc_vehicle_ai_spec.md §5 & §6: AI間インタラクション・エンジン制御コマンド', () => {
  it('歩行者は信号機交差点で車両側が赤信号になるまで横断待ちし、轢殺時は救急車が自動出動する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const tl =
      world.map.trafficLightZones[Math.floor(world.map.trafficLightZones.length / 2)] ?? world.map.trafficLightZones[0];
    p1.x = tl.x - 15;
    p1.y = tl.y - 15;
    // 歩行者を交差点の横断待ち位置に配置
    const ped = world.npcManager.spawnPedestrian('civilian', tl.x, tl.y);
    ped.state = 'wait_crosswalk';
    ped.angle = 0; // 東西方向に横断したい

    // 東西が青（=車両が東西に走っている）の間は待機
    world.elapsedSec = tl.phaseOffsetSec + 5;
    world.step(1 / 60);
    expect(ped.state).toBe('wait_crosswalk');

    // 高速車両で轢殺すると救急車が自動出動する
    ped.x = tl.x;
    ped.y = tl.y + 2;
    const speedCar = world.spawnVehicle('sports', tl.x - 2.5, tl.y + 2, 0);
    speedCar.driverId = p1.id;
    speedCar.vx = 25;
    for (let i = 0; i < 15; i++) world.step(1 / 60);

    expect(ped.downed || !ped.alive).toBe(true);
    const ambulances = Array.from(world.vehicles.values()).filter(
      (v) => v.category === 'ambulance' && v.aiDriver?.state === 'responding_emergency',
    );
    expect(ambulances.length).toBeGreaterThanOrEqual(1);
  });

  it('カーシーフが勢力車を強奪すると同勢力メンバーが即座に交戦を開始する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 260;
    p1.y = 260;
    const gz = world.map.hansyaZones[0];

    const hansyaCar = world.npcManager.spawnNpcVehicle('hansya_car', 230, 230, 0);
    hansyaCar.hansyaId = gz.id;
    hansyaCar.aiDriver!.hansyaId = gz.id;
    hansyaCar.vx = 0;

    const ally = world.npcManager.spawnPedestrian('hansya_member', 230, 236, gz.id, 'pistol');
    const thief = world.npcManager.spawnPedestrian('car_thief', 228.5, 230);
    thief.state = 'steal_car';
    thief.targetId = hansyaCar.id;

    stepUntil(world, () => hansyaCar.driverId === thief.id);
    expect(ally.state).toBe('combat');
    expect(ally.targetId).toBe(thief.id);
  });

  it('敵対関係にある勢力NPC同士が遭遇するとプレイヤー無関係に銃撃戦へ発展する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    // 互いの射線が建物や段差で遮られない開けた平坦地で遭遇させる
    const spot = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
    expect(spot).not.toBeNull();
    const { x, y } = spot!;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = x + 20;
    p1.y = y + 20;
    const gzA = world.map.hansyaZones[0];
    const gzB = world.map.hansyaZones.find((g) => gzA.hostileHansyaIds.includes(g.id))!;

    const memberA = world.npcManager.spawnPedestrian('hansya_member', x - 3, y, gzA.id, 'smg');
    const memberB = world.npcManager.spawnPedestrian('hansya_member', x + 3, y, gzB.id, 'smg');

    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(memberA.state).toBe('combat');
    expect(memberB.state).toBe('combat');
    expect(memberA.hp < memberA.maxHp || memberB.hp < memberB.maxHp).toBe(true);
  });

  it('§6 エンジン制御コマンド: GOTO_AREA, FOLLOW_CAR, STAY_IN_CAR, AGGRESSION, MAX_SPEED, BRAKE, JAMMED_ACCELERATOR が機能する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 245;
    p1.y = 245;
    const npc = world.npcManager.spawnNpcVehicle('taxi', 220, 220, 0);
    const target = world.spawnVehicle('sports', 250, 220, 0);

    // GOTO_AREA_IN_CAR
    world.npcManager.gotoAreaInCar(npc.id, 260, 220);
    expect(npc.aiDriver?.missionOrder).toBe('goto_area');

    // FOLLOW_CAR_IN_CAR
    world.npcManager.followCarInCar(npc.id, target.id);
    expect(npc.aiDriver?.missionOrder).toBe('follow_car');
    expect(npc.aiDriver?.targetEntityId).toBe(target.id);

    // SET_CHAR_DRIVE_AGGRESSION & SET_CHAR_MAX_DRIVESPEED
    world.npcManager.setCharDriveAggression(npc.id, true);
    world.npcManager.setCharMaxDriveSpeed(npc.id, 12);
    expect(npc.aiDriver?.aggression).toBe(true);
    expect(world.npcManager.getEffectiveMaxSpeed(npc)).toBe(12);

    // SET_CHAR_TO_STAY_IN_CAR: 炎上しても降車しない
    world.npcManager.setCharToStayInCar(npc.id, true);
    npc.onFire = true; // 火が付くと炎上 (§8.4)
    world.step(1 / 60);
    expect(npc.isBurning).toBe(true);
    expect(npc.driverId).not.toBeNull();

    // GIVE_DRIVER_AND_BRAKE -> 停止
    npc.hp = npc.maxHp;
    npc.onFire = false;
    npc.isBurning = false;
    npc.burnGraceTimer = 0;
    world.npcManager.giveDriverAndBrake(npc.id);
    for (let i = 0; i < 20; i++) world.step(1 / 60);
    expect(npc.braking).toBe(true);
    expect(Math.hypot(npc.vx, npc.vy)).toBeLessThan(1.0);

    // SET_CAR_JAMMED_ACCELERATOR -> アクセル全開暴走
    world.npcManager.setCarJammedAccelerator(npc.id, true);
    world.step(1 / 60);
    expect(Math.hypot(npc.vx, npc.vy)).toBeGreaterThan(5.0);

    // MAKE_CAR_A_DUMMY -> 通常AI交通へ戻す
    world.npcManager.setCarJammedAccelerator(npc.id, false);
    world.npcManager.makeCarADummy(npc.id);
    expect(npc.aiDriver?.state).toBe('patrol');
  });

  it('§6 エンジン制御コマンド: SET_CHAR_TO_USE_CAR_WEAPON と SET_CHAR_THREAT_SEARCH が機能する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    world.addPlayer('p1', 'Alice', false);
    const tank = world.npcManager.spawnNpcVehicle('tank', 20, 20, 0);
    world.npcManager.setCharToUseCarWeapon(tank.id, true);
    world.npcManager.setCharThreatSearch(tank.id, 'line_of_sight', 'attack');

    expect(tank.aiDriver?.useCarWeapon).toBe(true);
    expect(tank.aiDriver?.threatSearch).toBe('line_of_sight');
    expect(tank.aiDriver?.threatReaction).toBe('attack');
  });

  it('§6 エンジン制御コマンド: 運転者のいる車には運転者を足さず、いなければ NPC を乗せる', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const manned = world.spawnVehicle('taxi', 200, 200, 0);
    manned.driverId = 'p1';
    const empty = world.spawnVehicle('taxi', 230, 200, 0);
    for (const v of [manned, empty]) world.npcManager.setCharToStayInCar(v.id, true);
    expect([manned.driverId, manned.npcDriver ?? null]).toEqual(['p1', null]);
    expect(empty.npcDriver).toMatchObject({ alive: true });
    expect([manned, empty].map((v) => v.aiDriver?.stayInCar)).toEqual([true, true]);
  });

  it('衝突で乗員が投げ出されたオープン車両は、AI の運転をやめる', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const board = world.npcManager.trafficManager.spawnNpcVehicle('kickboard', 200, 200, 0);
    world.npcManager.knockOffRider(board);
    expect([board.isNpc, board.aiDriver, board.honking]).toEqual([false, undefined, false]);
  });

  it('歩行者NPCは歩道上を自律歩行し、遠方へ離れるとデスポーンする', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);

    // 歩道タイルを探して歩行者をスポーン
    const map = world.map;
    let swX = 0;
    let swY = 0;
    for (let ty = 3; ty < map.height - 3; ty++) {
      for (let tx = 3; tx < map.width - 3; tx++) {
        if (map.tiles[ty * map.width + tx] === 0 /* TileType.SIDEWALK */) {
          swX = (tx + 0.5) * map.tileSize;
          swY = (ty + 0.5) * map.tileSize;
          break;
        }
      }
      if (swX > 0) break;
    }

    p1.x = swX;
    p1.y = swY;
    const ped = world.npcManager.spawnPedestrian('civilian', swX + 1.0, swY);
    const startX = ped.x;
    const startY = ped.y;

    for (let i = 0; i < 30; i++) world.step(1 / 60);

    // 歩行して座標が変化し、速度ベクトルが設定されている
    const movedDist = Math.hypot(ped.x - startX, ped.y - startY);
    expect(movedDist).toBeGreaterThan(0.2);
    expect(Math.hypot(ped.vx, ped.vy)).toBeGreaterThan(0.5);

    // プレイヤーから十分遠方 (>= 85m) に離れるとデスポーンする
    ped.x = p1.x + 120;
    ped.y = p1.y;
    world.step(1 / 60);
    expect(world.npcManager.pedestrians.some((p) => p.id === ped.id)).toBe(false);
  });

  it('歩道上のカーシーフは近くの車両を発見すると強奪状態(steal_car)へ遷移する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 230;
    p1.y = 240;
    const car = world.npcManager.spawnNpcVehicle('taxi', 240, 240, 0);
    car.vx = 0;
    car.vy = 0;
    const thief = world.npcManager.spawnPedestrian('car_thief', 246, 240);
    expect(thief.state).toBe('walk');

    world.step(1 / 60);
    expect(thief.state).toBe('steal_car');
    expect(thief.targetId).toBe(car.id);
  });

  it('カーシーフに車両を奪われたプレイヤーは2秒間、NPCは2秒間気絶状態になる', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const area = findOpenFlatArea(world, { halfWidthTiles: 5, halfHeightTiles: 2 });
    const baseX = area ? area.x : 240;
    const baseY = area ? area.y : 240;
    const p1 = world.addPlayer('p1', 'Alice', false);
    const playerCar = world.spawnVehicle('taxi', baseX - 10, baseY, 0, false);
    playerCar.z = world.getGroundElevationAt(playerCar.x, playerCar.y);
    playerCar.driverId = p1.id;
    p1.vehicleId = playerCar.id;
    p1.x = playerCar.x;
    p1.y = playerCar.y;
    p1.z = playerCar.z;

    const thief1 = world.npcManager.spawnPedestrian('car_thief', playerCar.x - 1.5, baseY);
    thief1.state = 'steal_car';
    thief1.targetId = playerCar.id;

    stepUntil(world, () => p1.vehicleId === null);
    expect(p1.stunTimer).toBeCloseTo(2.0, 1);
    stepUntil(world, () => playerCar.driverId === thief1.id);

    // NPC車両がカーシーフに奪われた場合も2秒間気絶(knockdown/downed)になる
    const npcCar = world.npcManager.spawnNpcVehicle('compact', baseX + 10, baseY, 0, 'civilian');
    npcCar.z = world.getGroundElevationAt(npcCar.x, npcCar.y);
    npcCar.vx = 0;
    npcCar.vy = 0;
    const thief2 = world.npcManager.spawnPedestrian('car_thief', npcCar.x - 1.5, baseY);
    thief2.state = 'steal_car';
    thief2.targetId = npcCar.id;

    /** @returns 降ろされた運転手 */
    const findEjected = () => world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === npcCar.id);
    stepUntil(world, () => findEjected() !== undefined);
    const ejectedNpc = findEjected();
    expect(ejectedNpc!.state).toBe('knockdown');
    expect(ejectedNpc!.downed).toBe(true);
    expect(ejectedNpc!.timer).toBeCloseTo(2.0, 1);
    stepUntil(world, () => npcCar.driverId === thief2.id);
  });
});
