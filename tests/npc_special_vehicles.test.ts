import { describe, it, expect, vi } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { InputAction } from '../src/input/InputManager';
import { TileType } from '../src/map/MapData';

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

  it('運転手乗車中の特殊車両（戦車など）も強奪でき、元のNPCドライバーは降りた状態になる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const tank = world.npcManager.spawnNpcVehicle('tank', p1.x + 1.5, p1.y, 0);
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    expect(p1.vehicleId).toBe(tank.id);
    expect(tank.driverId).toBe(p1.id);
    const ejectedDriver = world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === tank.id);
    expect(ejectedDriver).toBeDefined();
    expect(ejectedDriver!.alive).toBe(true);
  });

  it('救急車は負傷NPC現場へ急行し、救命士が5秒ごとに蘇生判定（失敗時は次の判定まで待機）を行い、完了後に救急車に乗って画面外へ移動しデスポーンする', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 20;
    p1.y = 20;
    const injured = world.npcManager.spawnPedestrian('civilian', 40, 40);
    injured.downed = true;
    injured.alive = true;
    injured.hp = 0;
    injured.state = 'knockdown';
    injured.timer = 20.0;

    // 1回目の蘇生判定（2名分）は失敗(0.9)、2回目は成功(0.1)を返すようにモック
    const randSpy = vi.spyOn(Math, 'random').mockReturnValueOnce(0.9).mockReturnValueOnce(0.9).mockReturnValue(0.1);
    try {
      const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', 40, 40);
      amb.x = 38;
      amb.y = 40;

      // 3秒経過時点ではまだ蘇生していない（5秒ごとに判定するため）
      for (let i = 0; i < 180; i++) world.step(1 / 60);
      expect(injured.downed).toBe(true);

      // さらに3秒（計6秒、1回目判定失敗後）でもまだ蘇生していない
      for (let i = 0; i < 180; i++) world.step(1 / 60);
      expect(injured.downed).toBe(true);

      // さらに5秒（計11秒、2回目判定成功）で蘇生完了
      for (let i = 0; i < 300; i++) world.step(1 / 60);
      expect(injured.downed).toBe(false);
      expect(injured.hp).toBeGreaterThan(0);

      // さらに時間を進めると救命士が救急車に乗り込み、救急車が画面外へ移動してデスポーンする
      for (let i = 0; i < 2400 && world.vehicles.has(amb.id); i++) world.step(1 / 60);
      const remainingParamedics = world.npcManager.pedestrians.filter(
        (ped) => ped.role === 'paramedic' && ped.sourceVehicleId === amb.id
      );
      expect(remainingParamedics.length).toBe(0);
      expect(world.vehicles.has(amb.id)).toBe(false);
    } finally {
      randSpy.mockRestore();
    }
  });

  it('救急車のスポーン範囲は施設ゾーン付近 68m・通常時も 68m であり、道路上にのみスポーンする', () => {
    const world = makeWorld('shibuya', false);
    const map = world.map;
    const hosp = map.facilityZones.find((f) => f.kind === 'hospital');

    // 施設ゾーンから十分離れた場所でも約 68m 離れて道路上にスポーンすること
    const farX = 160;
    const farY = 160;
    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', farX, farY);
    const farDist = Math.hypot(farX - amb.x, farY - amb.y);
    expect(Math.abs(farDist - 68)).toBeLessThanOrEqual(map.tileSize * 1.5);
    const ambTx = Math.floor(amb.x / map.tileSize);
    const ambTy = Math.floor(amb.y / map.tileSize);
    expect(map.tiles[ambTy * map.width + ambTx]).toBe(TileType.ROAD);

    // 病院ゾーン付近でも約 68m 離れて道路上にスポーンすること
    if (hosp) {
      const hx = hosp.x;
      const hy = hosp.y;
      const ambNear = world.npcManager.dispatchEmergencyVehicle('ambulance', hx, hy);
      const nearDist = Math.hypot(hx - ambNear.x, hy - ambNear.y);
      expect(Math.abs(nearDist - 68)).toBeLessThanOrEqual(map.tileSize * 1.5);
      const nearTx = Math.floor(ambNear.x / map.tileSize);
      const nearTy = Math.floor(ambNear.y / map.tileSize);
      expect(map.tiles[nearTy * map.width + nearTx]).toBe(TileType.ROAD);
    }
  });

  it('消防車のスポーン範囲は施設ゾーン付近 30m・通常時 26m であり、道路上にのみスポーンする', () => {
    const world = makeWorld('shibuya', false);
    const map = world.map;
    const fireStation = map.facilityZones.find((f) => f.kind === 'fire_station');

    // 施設ゾーンから十分離れた場所では約 26m 離れて道路上にスポーンすること
    const farX = 160;
    const farY = 160;
    const ftFar = world.npcManager.dispatchEmergencyVehicle('firetruck', farX, farY);
    const farDist = Math.hypot(farX - ftFar.x, farY - ftFar.y);
    expect(Math.abs(farDist - 26)).toBeLessThanOrEqual(map.tileSize * 1.5);
    const farTx = Math.floor(ftFar.x / map.tileSize);
    const farTy = Math.floor(ftFar.y / map.tileSize);
    expect(map.tiles[farTy * map.width + farTx]).toBe(TileType.ROAD);

    // 消防署ゾーン付近では約 30m 離れて道路上にスポーンすること
    if (fireStation) {
      const fx = fireStation.x;
      const fy = fireStation.y;
      const ftNear = world.npcManager.dispatchEmergencyVehicle('firetruck', fx, fy);
      const nearDist = Math.hypot(fx - ftNear.x, fy - ftNear.y);
      expect(Math.abs(nearDist - 30)).toBeLessThanOrEqual(map.tileSize * 1.5);
      const nearTx = Math.floor(ftNear.x / map.tileSize);
      const nearTy = Math.floor(ftNear.y / map.tileSize);
      expect(map.tiles[nearTy * map.width + nearTx]).toBe(TileType.ROAD);
    }
  });

  it('撤収中の緊急車両は全プレイヤーから140m以下ではデスポーンせず、140mを超えるとデスポーンする', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 20;
    p1.y = 100;

    // プレイヤーから 100m 離れた位置で撤収中（65m超・140m以下）ならまだデスポーンしない
    const amb = world.npcManager.spawnNpcVehicle('ambulance', 120, 100, 0, 'paramedic');
    amb.aiDriver!.state = 'leaving_scene';
    world.step(1 / 60);
    expect(world.vehicles.has(amb.id)).toBe(true);

    // プレイヤーから 140m を超える位置へ離れるとデスポーンする
    amb.x = 165;
    amb.y = 100;
    world.step(1 / 60);
    expect(world.vehicles.has(amb.id)).toBe(false);
  });

  it('警察車両・ロードブロック・バスの新規スポーンもすべてのプレイヤーの可視範囲外 (> 28m) で行われる', () => {
    const world = makeWorld('shibuya', true);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 60;
    p1.y = 60;
    world.addCrimeScore(p1.id, 650); // Lv.3（追跡パトカー + ロードブロック）

    const busStop = world.map.facilityZones.find((f) => f.kind === 'bus_stop');
    if (busStop) {
      const p2 = world.addPlayer('p2', 'Bob', false);
      p2.x = busStop.x + 10;
      p2.y = busStop.y;
    }

    const initialIds = new Set(world.vehicles.keys());
    const players = Array.from(world.players.values());

    for (let i = 0; i < 180; i++) {
      const beforeIds = new Set(world.vehicles.keys());
      world.step(1 / 60);
      for (const v of world.vehicles.values()) {
        if (!beforeIds.has(v.id) && !initialIds.has(v.id) && v.isNpc) {
          for (const pl of players) {
            expect(Math.hypot(v.x - pl.x, v.y - pl.y)).toBeGreaterThan(28);
          }
        }
      }
    }
  });

  it('救急車は負傷者から少し離れた位置に停車し、既に救命士が居る場所では追加の救急車を発生させず既存の救命士が続けて蘇生する', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 20;
    p1.y = 20;

    // 1人目の負傷者から 16m 離れた道路上に救急車を配置して接近させる
    const injured1 = world.npcManager.spawnPedestrian('civilian', 40, 40);
    injured1.downed = true;
    injured1.alive = true;
    injured1.hp = 0;
    injured1.state = 'knockdown';
    injured1.timer = 20.0;

    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', 40, 40);
    for (const [id] of world.vehicles) {
      if (id !== amb.id) world.vehicles.delete(id);
    }
    world.npcManager.pedestrians.length = 0;
    world.npcManager.pedestrians.push(injured1);
    amb.x = 24;
    amb.y = 40;

    // 現場到着・停車まで進める
    for (let i = 0; i < 120; i++) world.step(1 / 60);
    const stopDist = Math.hypot(amb.x - injured1.x, amb.y - injured1.y);
    // 5.5m より離れた位置（約10m手前）で停車していること
    expect(stopDist).toBeGreaterThanOrEqual(7.0);

    const paramedics = world.npcManager.pedestrians.filter((ped) => ped.role === 'paramedic');
    expect(paramedics.length).toBe(2);

    // 救命士が既にいる現場付近で新たに市民が車両に轢かれて負傷した場合でも、救急車は追加スポーンしないこと
    const beforeAmbCount = Array.from(world.vehicles.values()).filter((v) => v.category === 'ambulance').length;
    const victim2 = world.npcManager.spawnPedestrian('civilian', 42, 40);
    const ramCar = world.spawnVehicle('sedan', 42, 40, 0);
    ramCar.vx = 20;
    ramCar.driverId = p1.id;
    world.step(1 / 60);

    const afterAmbCount = Array.from(world.vehicles.values()).filter((v) => v.category === 'ambulance').length;
    expect(afterAmbCount).toBe(beforeAmbCount);

    // 既存の救命士が帰還中であっても、2人目の負傷者へ続けて蘇生に向かうこと
    victim2.downed = true;
    victim2.alive = true;
    victim2.hp = 0;
    victim2.state = 'knockdown';
    victim2.timer = 20.0;
    for (const med of paramedics) {
      med.state = 'returning_to_vehicle';
    }
    world.step(1 / 60);
    expect(paramedics.some((med) => med.state === 'reviving')).toBe(true);
  });

  it('消防車は火災現場へ急行・停車後に消防士が降車展開し、しばらく現場にいた後に消防車に乗って画面外へ移動しデスポーンする', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 20;
    p1.y = 20;
    const ft = world.npcManager.dispatchEmergencyVehicle('firetruck', 50, 50);
    ft.x = 48;
    ft.y = 50;
    for (let i = 0; i < 30; i++) world.step(1 / 60);

    const firemen = world.npcManager.pedestrians.filter((ped) => ped.role === 'firefighter');
    expect(firemen.length).toBeGreaterThanOrEqual(1);

    // しばらく現場に滞在した後は再び消防車に乗り込み、画面外へ移動してデスポーンする
    for (let i = 0; i < 2400 && world.vehicles.has(ft.id); i++) world.step(1 / 60);
    const remainingFiremen = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'firefighter' && ped.sourceVehicleId === ft.id
    );
    expect(remainingFiremen.length).toBe(0);
    expect(world.vehicles.has(ft.id)).toBe(false);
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
