import { describe, expect, it, vi } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { getEffectiveMaxSpeed, isStaticRoadBlockedAt } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import { TileType } from '../../../../../src/map/MapData';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld, runWorld } from '../../../../helpers/world/roadGraphWorld';

describe('救急車AIの暴走抑制・歩行者回避・撤収通常走行', () => {
  it('救急車は aiMaxSpeed: 20 が設定され、AI運転時の実効最高速度が 20 m/s 以下になる', () => {
    expect(VEHICLES.ambulance.aiMaxSpeed).toBe(20);
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const amb = world.npcManager.spawnNpcVehicle('ambulance', C + 30, C - 4.7, 0, 'paramedic', true);
    expect(getEffectiveMaxSpeed(amb)).toBeLessThanOrEqual(20);
  });

  it('救急車は responding_emergency 中でも前方に歩行者がいれば減速・停止する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const amb = world.npcManager.spawnNpcVehicle('ambulance', C + 20, C - 4.7, 0, 'paramedic', true);
    amb.vx = 18;
    amb.vy = 0;
    amb.sirenActive = true;
    if (amb.aiDriver) {
      amb.aiDriver.state = 'responding_emergency';
      amb.aiDriver.missionOrder = 'goto_area';
      amb.aiDriver.targetX = C + 80;
      amb.aiDriver.targetY = C - 4.7;
    }
    // 前方 4.5m に歩行者を配置
    world.npcManager.spawnPedestrian('civilian', C + 24.5, C - 4.7);

    runWorld(world, 0.15);
    expect(amb.braking).toBe(true);
    expect(Math.hypot(amb.vx, amb.vy)).toBeLessThan(12);
  });

  it('救急車は出動から 25 秒以上到達できなければ強制的に隊員を展開して暴走を止める', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const amb = world.npcManager.spawnNpcVehicle('ambulance', C + 20, C - 4.7, 0, 'paramedic', true);
    amb.sirenActive = true;
    if (amb.aiDriver) {
      amb.aiDriver.state = 'responding_emergency';
      amb.aiDriver.missionOrder = 'goto_area';
      amb.aiDriver.targetX = C + 42;
      amb.aiDriver.targetY = C - 4.7;
    }
    // 移動を妨げて到達不能にする
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(true);

    for (let i = 0; i < 26; i++) {
      world.npcManager.step(1.0);
    }
    expect(amb.aiDriver?.crewDeployed).toBe(true);
  });

  it('leaving_scene 遷移時に aggression が false に戻り、15 秒経過かつ視界外でデスポーンする', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const p = world.addPlayer('p1', 'P1', false);
    p.x = C;
    p.y = C;
    expect(p.alive).toBe(true);
    const amb = world.npcManager.spawnNpcVehicle('ambulance', C + 40, C - 4.7, 0, 'paramedic', true);
    amb.sirenActive = true;
    if (amb.aiDriver) {
      amb.aiDriver.state = 'responding_emergency';
      amb.aiDriver.crewDeployed = true;
      amb.aiDriver.missionOrder = 'goto_area';
      amb.aiDriver.targetX = amb.x;
      amb.aiDriver.targetY = amb.y;
    }

    // 展開済み隊員がいないので leaving_scene へ遷移
    world.npcManager.step(0.1);
    expect(amb.aiDriver?.state).toBe('leaving_scene');
    expect(amb.aiDriver?.aggression).toBe(false);
    expect(amb.aiDriver?.missionOrder).toBeNull();

    // プレイヤーから 140m 未満でも、15 秒経過＋視界外でデスポーン
    vi.spyOn(world, 'isOutsideAllPlayersVisibility').mockReturnValue(true);
    for (let i = 0; i < 16; i++) {
      world.npcManager.step(1.0);
    }
    expect(world.vehicles.has(amb.id)).toBe(false);
  });

  it('救急車は車道上にいるとき、isStaticRoadBlockedAt で歩道・公園を回避対象（走行不可）とみなす', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const amb = world.npcManager.spawnNpcVehicle('ambulance', C + 30, C - 4.7, 0, 'paramedic', true);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    vi.spyOn(world, 'getTileAtWorld').mockImplementation((x, y) => {
      if (x === amb.x && y === amb.y) return TileType.ROAD;
      return TileType.SIDEWALK;
    });
    expect(isStaticRoadBlockedAt(world, amb, C + 30, C - 8)).toBe(true);
    vi.spyOn(world, 'getTileAtWorld').mockImplementation((x, y) => {
      if (x === amb.x && y === amb.y) return TileType.ROAD;
      return TileType.PARK;
    });
    expect(isStaticRoadBlockedAt(world, amb, C + 30, C - 8)).toBe(true);
  });

  it('救急車は 20 m/s 走行時、前方 9m の歩行者も速度連動先読みで減速・停止する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const amb = world.npcManager.spawnNpcVehicle('ambulance', C + 20, C - 4.7, 0, 'paramedic', true);
    amb.vx = 20;
    amb.vy = 0;
    amb.sirenActive = true;
    if (amb.aiDriver) {
      amb.aiDriver.state = 'responding_emergency';
      amb.aiDriver.missionOrder = 'goto_area';
      amb.aiDriver.targetX = C + 100;
      amb.aiDriver.targetY = C - 4.7;
    }
    // 従来固定 6m の外側（前方 9m）に歩行者を配置
    world.npcManager.spawnPedestrian('civilian', C + 29, C - 4.7);

    runWorld(world, 0.1);
    expect(amb.braking).toBe(true);
  });

  it('救急車は現場まで 18m 超ある間、responding_emergency でも LaneDriver を優先して車道走行する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const amb = world.npcManager.spawnNpcVehicle('ambulance', C + 20, C - 4.7, 0, 'paramedic', true);
    amb.sirenActive = true;
    if (amb.aiDriver) {
      amb.aiDriver.state = 'responding_emergency';
      amb.aiDriver.missionOrder = 'goto_area';
      amb.aiDriver.targetX = C + 90;
      amb.aiDriver.targetY = C + 30;
    }
    runWorld(world, 0.3);
    // laneId が割り当てられ、直線方向 (targetY = C+30) へ突っ込まず車道沿い (y ≈ C-4.7) を走る
    expect(amb.aiDriver?.laneId).toBeTruthy();
    expect(Math.abs(amb.y - (C - 4.7))).toBeLessThan(2.0);
  });
});
