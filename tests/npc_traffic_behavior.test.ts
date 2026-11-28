import { describe, it, expect } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { VEHICLES } from '../src/game/constants';
import { InputAction } from '../src/input/InputManager';

function makeWorld(copsEnabled = false) {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled,
    maxWantedLevel: 6,
  });
}

describe('npc_vehicle_ai_spec.md §1 & §3: 通常NPC車両・生成管理・状態遷移', () => {
  it('MAP_ZONEの比率に応じてスポーンし、視界外へ離れた通常NPC車両はデスポーンする', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);

    // 視界外の遠方に通常NPC車両を配置
    const farNpc = world.npcManager.spawnNpcVehicle('sedan', p1.x + 200, p1.y + 200, 0);
    expect(world.vehicles.has(farNpc.id)).toBe(true);

    // ステップを進めると遠方通常NPCはデスポーンし、プレイヤー周辺にゾーン比率でスポーンする
    for (let i = 0; i < 120; i++) world.step(1 / 60);

    expect(world.vehicles.has(farNpc.id)).toBe(false);
    const activeNpcs = Array.from(world.vehicles.values()).filter((v) => v.isNpc && !v.exploded);
    expect(activeNpcs.length).toBeGreaterThan(0);
  });

  it('通常巡回時はダミーモード (dummy) で走行し、衝突やパニックで物理モード (physics) へ切り替わる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const npc = world.npcManager.spawnNpcVehicle('bus', p1.x + 12, p1.y, 0);
    expect(npc.aiControlMode).toBe('dummy');

    // 銃撃/爆発でパニックを誘発すると物理モードへ切替
    world.npcManager.notifyDangerEvent(npc.x, npc.y, 'explosion', p1.id);
    world.step(1 / 60);
    expect(npc.aiControlMode).toBe('physics');
  });

  it('SWATバンはAI操縦時にプレイヤー運転時より高速なAI限定最高速補正が適用される', () => {
    const world = makeWorld(true);
    const swat = world.npcManager.spawnNpcVehicle('swat', 20, 20, 0);
    swat.aiDriver!.aggression = true;
    expect(world.npcManager.getEffectiveMaxSpeed(swat)).toBe(VEHICLES.swat.aiMaxSpeed);
    expect(world.npcManager.getEffectiveMaxSpeed(swat)).toBeGreaterThan(VEHICLES.swat.maxSpeed);

    // プレイヤー運転時は通常 maxSpeed
    const p1 = world.addPlayer('p1', 'Alice', false);
    swat.driverId = p1.id;
    swat.isNpc = false;
    expect(world.npcManager.getEffectiveMaxSpeed(swat)).toBe(VEHICLES.swat.maxSpeed);
  });

  it('前方を車両に塞がれると通常NPCは停車してクラクション (honking) を鳴らす', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    // 道路上に2台を直列配置（前方の車両は停止中）
    world.spawnVehicle('sedan', 20, 20, 0);
    const follower = world.npcManager.spawnNpcVehicle('compact', 15.5, 20, 0);
    follower.vx = 10;

    for (let i = 0; i < 45; i++) world.step(1 / 60);
    expect(follower.honking).toBe(true);
    expect(Math.hypot(follower.vx, follower.vy)).toBeLessThan(3.0);
    expect(p1.alive).toBe(true);
  });

  it('サイレン吹鳴中の車両が接近すると通常NPCは減速・退避停車する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const npc = world.npcManager.spawnNpcVehicle('sedan', 30, 20, 0);
    npc.vx = 14;

    const sirenCar = world.spawnVehicle('police', 20, 20, 0);
    sirenCar.driverId = p1.id;
    p1.vehicleId = sirenCar.id;
    sirenCar.sirenActive = true;
    sirenCar.vx = 15;

    for (let i = 0; i < 20; i++) world.step(1 / 60);
    expect(npc.aiDriver?.state).toBe('yielding_to_siren');
    expect(Math.hypot(npc.vx, npc.vy)).toBeLessThan(8.0);
  });

  it('車両が炎上状態 (isBurning) になるとNPCドライバーは即座に降車して徒歩避難する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const npc = world.npcManager.spawnNpcVehicle('sedan', p1.x + 10, p1.y, 0);
    npc.hp = npc.maxHp * 0.15; // isBurning 閾値以下
    world.step(1 / 60);

    expect(npc.isBurning).toBe(true);
    expect(npc.driverId).toBeNull();
    const evacuatedPed = world.npcManager.pedestrians.find((ped) => ped.id === `driver_${npc.id}` || ped.state === 'flee');
    expect(evacuatedPed).toBeDefined();
  });

  it('通常NPC車両をプレイヤーが強奪 (カージャック) すると元のドライバーが車外へ降ろされ逃走または反撃する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const npc = world.npcManager.spawnNpcVehicle('sedan', p1.x + 1.5, p1.y, 0);
    const prevDriverId = npc.driverId;
    expect(prevDriverId).not.toBeNull();

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    expect(p1.vehicleId).toBe(npc.id);
    expect(npc.driverId).toBe('p1');
    expect(npc.isNpc).toBe(false);
    // 元のドライバーが歩行者として路上に排出される
    const ejected = world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === npc.id);
    expect(ejected).toBeDefined();
    expect(['flee', 'retaliate', 'knockdown']).toContain(ejected!.state);
  });
});
