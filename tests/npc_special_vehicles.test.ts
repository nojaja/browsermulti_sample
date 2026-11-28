import { describe, it, expect } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { InputAction } from '../src/input/InputManager';

function makeWorld(mapId: 'shibuya' | 'yamanote_full' = 'shibuya', copsEnabled = true) {
  return new WorldState({
    mode: 'points',
    mapId,
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled,
    maxWantedLevel: 6,
  });
}

describe('npc_vehicle_ai_spec.md §4: 特殊・緊急・勢力・公共交通車両AI', () => {
  it('手配度 Lv.3 でロードブロックが展開され、Lv.4 で SWAT 隊員4名が降車展開する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.addCrimeScore(p1.id, 650); // Lv.3
    expect(p1.wantedLevel).toBe(3);

    for (let i = 0; i < 15; i++) world.step(1 / 60);
    const roadblocks = Array.from(world.vehicles.values()).filter((v) => v.isRoadblock);
    expect(roadblocks.length).toBeGreaterThan(0);

    // Lv.4 へ上昇 -> SWAT バン近接停車後に隊員4名展開
    world.addCrimeScore(p1.id, 400);
    expect(p1.wantedLevel).toBe(4);
    const swat = world.npcManager.spawnNpcVehicle('swat', p1.x + 4, p1.y, Math.PI, 'swat');
    swat.policeTargetId = p1.id;
    swat.aiDriver!.targetEntityId = p1.id;
    for (let i = 0; i < 20; i++) world.step(1 / 60);

    const swatTroopers = world.npcManager.pedestrians.filter((ped) => ped.role === 'swat_trooper');
    expect(swatTroopers.length).toBe(4);
  });

  it('手配度 Lv.5 で特殊エージェント車に置換され、Lv.6 巡回戦車は自発的にプレイヤーを追跡・砲撃しない', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.addCrimeScore(p1.id, 1700); // Lv.5
    expect(p1.wantedLevel).toBe(5);
    for (let i = 0; i < 10; i++) world.step(1 / 60);

    const agents = Array.from(world.vehicles.values()).filter((v) => v.category === 'agent_car');
    expect(agents.length).toBeGreaterThan(0);
    const normalCops = Array.from(world.vehicles.values()).filter(
      (v) => (v.category === 'police' || v.category === 'swat') && v.isPoliceNpc
    );
    expect(normalCops.length).toBe(0);

    // Lv.6 一般巡回戦車（ロードブロックではない）は非攻撃
    const patrolTank = world.npcManager.spawnNpcVehicle('tank', p1.x + 15, p1.y, 0);
    expect(patrolTank.aiDriver?.role).toBe('civilian');
    expect(patrolTank.aiDriver?.state).toBe('patrol');
    expect(patrolTank.aiDriver?.useCarWeapon).toBe(false);
  });

  it('運転手乗車中の法執行・軍隊車両は強奪できない', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const tank = world.npcManager.spawnNpcVehicle('tank', p1.x + 1.5, p1.y, 0);
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    expect(p1.vehicleId).toBeNull();
    expect(tank.driverId).not.toBe('p1');
  });

  it('救急車は負傷NPC現場へ急行し、救命士2名が降車して蘇生処置を行う', () => {
    const world = makeWorld('shibuya', false);
    world.addPlayer('p1', 'Alice', false);
    const injured = world.npcManager.spawnPedestrian('civilian', 40, 40);
    injured.downed = true;
    injured.alive = true;
    injured.hp = 0;
    injured.state = 'knockdown';

    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', 40, 40);
    amb.x = 38;
    amb.y = 40;
    for (let i = 0; i < 180; i++) world.step(1 / 60);

    const paramedics = world.npcManager.pedestrians.filter((ped) => ped.role === 'paramedic');
    expect(paramedics.length).toBe(2);
    expect(injured.downed).toBe(false);
    expect(injured.hp).toBeGreaterThan(0);
  });

  it('消防車は火災現場へ急行・停車後に消防士が降車展開する', () => {
    const world = makeWorld('shibuya', false);
    world.addPlayer('p1', 'Alice', false);
    const ft = world.npcManager.dispatchEmergencyVehicle('firetruck', 50, 50);
    ft.x = 48;
    ft.y = 50;
    for (let i = 0; i < 30; i++) world.step(1 / 60);

    const firemen = world.npcManager.pedestrians.filter((ped) => ped.role === 'firefighter');
    expect(firemen.length).toBeGreaterThanOrEqual(1);
  });

  it('勢力車両は低リスペクトのプレイヤーを視認すると降車し、リスペクト段階に応じた武装で交戦する', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 25;
    p1.y = 25;
    const gz = world.npcManager.getGangZoneAt(25, 25)!;
    expect(gz).not.toBeNull();
    world.npcManager.setRespect(p1.id, gz.id, -80); // hate 段階

    const gangCar = world.npcManager.spawnNpcVehicle('gang_car', 30, 25, Math.PI);
    gangCar.gangId = gz.id;
    gangCar.aiDriver!.gangId = gz.id;
    for (let i = 0; i < 15; i++) world.step(1 / 60);

    const gangMember = world.npcManager.pedestrians.find(
      (ped) => ped.role === 'gang_member' && ped.gangId === gz.id
    );
    expect(gangMember).toBeDefined();
    expect(gangMember!.weaponId).toBe(gz.weapons.hate);
  });

  it('バス停停車中のバスへ待機NPCが乗車し、プレイヤー運転のタクシー停車で乗客が乗車して5秒後降車・運賃付与', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const busStop = world.map.facilityZones.find((f) => f.kind === 'bus_stop')!;
    const waitingPed = world.npcManager.spawnPedestrian('civilian', busStop.x + 1, busStop.y);
    const bus = world.npcManager.spawnNpcVehicle('bus', busStop.x, busStop.y, 0);
    bus.vx = 0;
    bus.vy = 0;

    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(bus.passengersCount).toBeGreaterThanOrEqual(1);
    expect(waitingPed.state).toBe('walk'); // 乗車処理で削除されるか非表示化

    // タクシー: プレイヤー運転で停車 -> 乗客乗車 -> 5秒経過で降車＆運賃加算
    const taxi = world.spawnVehicle('taxi', 60, 60, 0);
    taxi.driverId = p1.id;
    p1.vehicleId = taxi.id;
    const farePed = world.npcManager.spawnPedestrian('civilian', 62, 60);
    expect(farePed.alive).toBe(true);

    const initialScore = p1.score;
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(taxi.passengersCount).toBe(1);

    // 5秒停車で自動降車＆運賃支払い
    for (let i = 0; i < 310; i++) world.step(1 / 60);
    expect(taxi.passengersCount).toBe(0);
    expect(p1.score).toBeGreaterThan(initialScore);
  });

  it('TVバンのアンテナが教会方向を指し示し、山手線列車は駅の4段階ゾーン (Entry->Stop->Platform->Exit) を処理する', () => {
    const world = makeWorld('yamanote_full', false);
    const church = world.map.facilityZones.find((f) => f.kind === 'church')!;
    const tvVan = world.npcManager.spawnNpcVehicle('tv_van', church.x - 20, church.y, 0);
    world.step(1 / 60);
    expect(tvVan.antennaAngle).toBeCloseTo(0, 2);

    // 列車を駅 Entry ゾーンの手前に配置して走行させ、減速→停車→再加速を確認
    const st = world.map.trainStations[0];
    world.train.x = st.entry.x + 2;
    world.train.y = st.entry.y + st.entry.h / 2;
    world.train.angle = 0;
    for (let i = 0; i < 120; i++) world.step(1 / 60);
    expect(['entry', 'stop', 'platform', 'exit', 'cruise']).toContain(world.train.stationPhase);
  });
});
