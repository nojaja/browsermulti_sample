import { describe, expect, it, vi } from 'vitest';
import { FIREFIGHTER_SCENE_STAY_SEC } from '../src/game-app/game/config/npcConfig';
import type { TransitVehicle } from '../src/game-app/game/VehicleActor';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import { TileType } from '../src/map/MapData';
import type { MapId } from '../src/map/MapSpecs';
import { stepUntilAlighted, stepUntilSeated } from './helpers/boarding';
import { findOpenFlatArea } from './helpers/openArea';
import { stepUntilPoliceDismount } from './helpers/policeDismount';
import { gedge, gnode, makeRoadGraphWorld } from './helpers/roadGraphWorld';
import { RAIL_TEST_MAP } from './helpers/testMaps';

/**
 * テスト用ワールド生成
 *
 * 指定マップと警察有効設定でテスト用 WorldState を生成する。
 * 特殊車両・緊急車両 AI のテストケースで初期ワールドを構築するために定義。
 * @param mapId - 使用するマップ ID（省略時は 'shibuya'）
 * @param copsEnabled - 警察システムを有効にするかどうか（省略時は true）
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld(mapId: MapId = 'shibuya', copsEnabled = true) {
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

    // Lv.4 へ上昇 -> SWAT バン近接停車後、FSM の降車遅延を経て隊員4名展開（police_wanted_ai_spec §3.2）
    world.addCrimeScore(p1.id, 400);
    expect(p1.wantedLevel).toBe(4);
    const swat = world.npcManager.spawnNpcVehicle('swat', p1.x + 4, p1.y, Math.PI, 'swat');
    swat.policeTargetId = p1.id;
    swat.aiDriver!.targetEntityId = p1.id;
    stepUntilPoliceDismount(world, swat);

    const swatTroopers = world.npcManager.pedestrians.filter((ped) => ped.role === 'swat_trooper');
    expect(swatTroopers).toHaveLength(4);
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
      (v) => (v.category === 'police' || v.category === 'swat') && v.isPoliceNpc,
    );
    expect(normalCops).toHaveLength(0);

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
    stepUntilSeated(world, p1, tank);

    expect(tank.driverId).toBe(p1.id);
    const ejectedDriver = world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === tank.id);
    expect(ejectedDriver).toBeDefined();
    expect(ejectedDriver!.alive).toBe(true);
  });

  it('救急車は負傷NPC現場へ急行し、救命士が5秒ごとに蘇生判定（失敗時は次の判定まで待機）を行い、完了後に救急車に乗って画面外へ移動しデスポーンする', () => {
    const world = makeWorld('shibuya', false);
    for (const z of world.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    // 救急車・救命士・負傷者が建物や段差に阻まれない開けた道路上で現場を構成する
    const scene = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
    expect(scene).not.toBeNull();
    const { x: sx, y: sy } = scene!;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = sx - 20;
    p1.y = sy - 20;
    const injured = world.npcManager.spawnPedestrian('civilian', sx, sy);
    injured.downed = true;
    injured.alive = true;
    injured.hp = 0;
    injured.state = 'knockdown';
    injured.timer = 20.0;

    // 1回目の蘇生判定（2名分）は失敗(0.9)、2回目は成功(0.1)を返すようにワールドの乱数をモック
    const randSpy = vi
      .spyOn(world.random, 'next')
      .mockReturnValueOnce(0.9)
      .mockReturnValueOnce(0.9)
      .mockReturnValue(0.1);
    try {
      const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', sx, sy)!;
      amb.x = sx - 2;
      amb.y = sy;
      // 現場の手前に停めた向き（負傷者に背を向ける。撤収時に蘇生した負傷者を轢かないため）
      amb.angle = Math.PI;

      // 3秒経過時点ではまだ蘇生していない（5秒ごとに判定するため）
      for (let i = 0; i < 180; i++) world.step(1 / 60);
      expect(injured.downed).toBe(true);

      // さらに3秒（計6秒、1回目判定失敗後）でもまだ蘇生していない
      for (let i = 0; i < 180; i++) world.step(1 / 60);
      expect(injured.downed).toBe(true);

      // さらに6.2秒（計12.2秒、前の扉から降りて歩く時間を含めて2回目判定成功）で蘇生完了
      for (let i = 0; i < 372; i++) world.step(1 / 60);
      expect(injured.downed).toBe(false);
      expect(injured.hp).toBeGreaterThan(0);

      // さらに時間を進めると救命士が救急車に乗り込み、救急車が画面外へ移動してデスポーンする
      for (let i = 0; i < 2400 && world.vehicles.has(amb.id); i++) world.step(1 / 60);
      const remainingParamedics = world.npcManager.pedestrians.filter(
        (ped) => ped.role === 'paramedic' && ped.sourceVehicleId === amb.id,
      );
      expect(remainingParamedics).toHaveLength(0);
      expect(world.vehicles.has(amb.id)).toBe(false);
    } finally {
      randSpy.mockRestore();
    }
  });

  it('救急車のスポーン範囲は施設ゾーン付近 30m・通常時も 30m であり、道路上にのみスポーンする', () => {
    const world = makeWorld('shibuya', false);
    const map = world.map;
    const hosp = map.facilityZones.find((f) => f.kind === 'hospital');

    // 施設ゾーンから十分離れた場所でも約 30m 離れて道路上にスポーンすること
    const farX = 360;
    const farY = 360;
    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', farX, farY)!;
    const farDist = Math.hypot(farX - amb.x, farY - amb.y);
    expect(Math.abs(farDist - 30)).toBeLessThanOrEqual(map.tileSize * 1.5);
    const ambTx = Math.floor(amb.x / map.tileSize);
    const ambTy = Math.floor(amb.y / map.tileSize);
    expect(map.tiles[ambTy * map.width + ambTx]).toBe(TileType.ROAD);

    // 病院ゾーン付近でも約 30m 離れて道路上にスポーンすること
    if (hosp) {
      const hx = hosp.x;
      const hy = hosp.y;
      const ambNear = world.npcManager.dispatchEmergencyVehicle('ambulance', hx, hy)!;
      const nearDist = Math.hypot(hx - ambNear.x, hy - ambNear.y);
      expect(Math.abs(nearDist - 30)).toBeLessThanOrEqual(map.tileSize * 1.5);
      const nearTx = Math.floor(ambNear.x / map.tileSize);
      const nearTy = Math.floor(ambNear.y / map.tileSize);
      expect(map.tiles[nearTy * map.width + nearTx]).toBe(TileType.ROAD);
    }
  });

  it('消防車のスポーン範囲は施設ゾーン付近 30m・通常時 50m であり、道路上にのみスポーンする', () => {
    const world = makeWorld('shibuya', false);
    const map = world.map;
    const fireStation = map.facilityZones.find((f) => f.kind === 'fire_station');

    // 施設ゾーンから十分離れた場所では約 50m 離れて道路上にスポーンすること
    const farX = 360;
    const farY = 360;
    const ftFar = world.npcManager.dispatchEmergencyVehicle('firetruck', farX, farY)!;
    const farDist = Math.hypot(farX - ftFar.x, farY - ftFar.y);
    expect(Math.abs(farDist - 50)).toBeLessThanOrEqual(map.tileSize * 1.5);
    // 車道の車線の上に出現する（npc_vehicle_ai_spec.md §7.5）
    expect(world.laneNetwork?.nearestLane(ftFar.x, ftFar.y, undefined, true)?.dist ?? Infinity).toBeLessThan(0.5);

    // 消防署ゾーン付近では約 30m 離れて道路上にスポーンすること
    if (fireStation) {
      const fx = fireStation.x;
      const fy = fireStation.y;
      const ftNear = world.npcManager.dispatchEmergencyVehicle('firetruck', fx, fy)!;
      const nearDist = Math.hypot(fx - ftNear.x, fy - ftNear.y);
      expect(Math.abs(nearDist - 30)).toBeLessThanOrEqual(map.tileSize * 1.5);
      expect(world.laneNetwork?.nearestLane(ftNear.x, ftNear.y, undefined, true)?.dist ?? Infinity).toBeLessThan(0.5);
    }
  });

  it('撤収中の緊急車両は全プレイヤーから140m以下ではデスポーンせず、140mを超えるとデスポーンする', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 220;
    p1.y = 300;

    // プレイヤーから 100m 離れた位置で撤収中（65m超・140m以下）ならまだデスポーンしない
    const amb = world.npcManager.spawnNpcVehicle('ambulance', 320, 300, 0, 'paramedic');
    amb.aiDriver!.state = 'leaving_scene';
    world.step(1 / 60);
    expect(world.vehicles.has(amb.id)).toBe(true);

    // プレイヤーから 140m を超える位置へ離れるとデスポーンする
    amb.x = 365;
    amb.y = 300;
    world.step(1 / 60);
    expect(world.vehicles.has(amb.id)).toBe(false);
  });

  /**
   * 新規スポーン NPC 車両の可視範囲外配置検証
   *
   * 直前ステップから新たに出現した NPC 車両が全プレイヤーから一定距離以上離れていることを検証する。
   * テストケース内の多重ループを分離して認知的複雑度を抑えるために定義。
   * @param world - 検証対象の WorldState インスタンス
   * @param initialIds - テスト開始時点の車両 ID 集合
   * @param beforeIds - 直前ステップ時点の車両 ID 集合
   * @param players - 全プレイヤー配列
   */
  function assertNewNpcVehiclesOutsideView(
    world: WorldState,
    initialIds: Set<string>,
    beforeIds: Set<string>,
    players: Array<{ x: number; y: number }>,
  ): void {
    for (const v of world.vehicles.values()) {
      if (!beforeIds.has(v.id) && !initialIds.has(v.id) && v.isNpc) {
        for (const pl of players) {
          expect(Math.hypot(v.x - pl.x, v.y - pl.y)).toBeGreaterThan(28);
        }
      }
    }
  }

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
      assertNewNpcVehiclesOutsideView(world, initialIds, beforeIds, players);
    }
  });

  it('救急車は負傷者から少し離れた位置に停車し、既に救命士が居る場所では追加の救急車を発生させず既存の救命士が続けて蘇生する', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const tlMid = world.map.trafficLightZones[Math.floor(world.map.trafficLightZones.length / 2)];
    const roadOrigin = tlMid ?? { x: 34, y: 34 };
    p1.x = roadOrigin.x - 20;
    p1.y = roadOrigin.y - 20;

    // 1人目の負傷者から 16m 離れた道路車線上に救急車を配置して接近させる
    const laneY = roadOrigin.y + 4;
    const injured1 = world.npcManager.spawnPedestrian('civilian', roadOrigin.x, laneY);
    injured1.downed = true;
    injured1.alive = true;
    injured1.hp = 0;
    injured1.state = 'knockdown';
    injured1.timer = 20.0;

    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', roadOrigin.x, laneY)!;
    for (const z of world.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    for (const [id] of world.vehicles) {
      if (id !== amb.id) world.vehicles.delete(id);
    }
    world.npcManager.pedestrians.length = 0;
    world.npcManager.pedestrians.push(injured1);
    amb.x = roadOrigin.x - 16;
    amb.y = laneY;
    amb.angle = 0;

    // 現場到着・停車まで進める
    for (let i = 0; i < 180; i++) world.step(1 / 60);
    const stopDist = Math.hypot(amb.x - injured1.x, amb.y - injured1.y);
    // 約 5.5m 手前で停車していること
    expect(stopDist).toBeLessThanOrEqual(5.6);
    expect(stopDist).toBeGreaterThanOrEqual(2.0);

    const paramedics = world.npcManager.pedestrians.filter((ped) => ped.role === 'paramedic');
    expect(paramedics).toHaveLength(2);

    // 救命士が既にいる現場から 80m 離れた位置（半径 100m 以内）で新たに市民が負傷しても、救急車は追加スポーンしないこと
    const beforeAmbCount = Array.from(world.vehicles.values()).filter((v) => v.category === 'ambulance').length;
    const victim2 = world.npcManager.spawnPedestrian('civilian', 120, 40);
    const ramCar = world.spawnVehicle('taxi', 120, 40, 0);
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

  it('救急車は現場から 9.5m 未満で減速を開始し、11m 地点ではまだ減速しない', () => {
    const world = makeWorld('shibuya', false);
    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 4,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    })!;
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', spot.x, spot.y)!;
    for (const [id] of world.vehicles) {
      if (id !== amb.id) world.vehicles.delete(id);
    }

    // 11m 離れた位置（9.5m 以上）ではブレーキをかけない
    amb.x = spot.x - 11;
    amb.y = spot.y;
    amb.vx = 10;
    amb.vy = 0;
    amb.angle = 0;
    amb.braking = false;
    world.step(1 / 60);
    expect(amb.braking).toBe(false);

    // 8m 離れた位置（9.5m 未満・5.5m 以上）では減速（braking = true）を開始する
    amb.x = spot.x - 8;
    amb.y = spot.y;
    amb.braking = false;
    world.step(1 / 60);
    expect(amb.braking).toBe(true);
  });

  it('消防車は火災現場へ急行・停車後に消防士が降車展開し、しばらく現場にいた後に消防車に乗って画面外へ移動しデスポーンする', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 185;
    p1.y = 200;
    const tlMid = world.map.trafficLightZones[Math.floor(world.map.trafficLightZones.length / 2)];
    const roadOrigin = tlMid ?? { x: 34, y: 34 };
    const ft = world.npcManager.dispatchEmergencyVehicle('firetruck', roadOrigin.x, roadOrigin.y)!;
    ft.x = roadOrigin.x - 2;
    ft.y = roadOrigin.y;
    for (let i = 0; i < 30; i++) world.step(1 / 60);

    const firemen = world.npcManager.pedestrians.filter((ped) => ped.role === 'firefighter');
    expect(firemen.length).toBeGreaterThanOrEqual(1);

    // 滞在時間（FIREFIGHTER_SCENE_STAY_SEC）を過ぎたら消火を終えて車両へ戻り始める。
    // ここで先に確かめると、消火が終わらない不具合を長いデスポーン待ちの前に検出できる
    const staySteps = Math.ceil((FIREFIGHTER_SCENE_STAY_SEC + 0.5) * 60);
    for (let i = 0; i < staySteps; i++) world.step(1 / 60);
    expect(firemen.filter((ped) => ped.alive && ped.state === 'firefighting')).toHaveLength(0);

    // しばらく現場に滞在した後は再び消防車に乗り込み、画面外へ移動してデスポーンする
    for (let i = 0; i < 2400 && world.vehicles.has(ft.id); i++) world.step(1 / 60);
    const remainingFiremen = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'firefighter' && ped.sourceVehicleId === ft.id,
    );
    expect(remainingFiremen).toHaveLength(0);
    expect(world.vehicles.has(ft.id)).toBe(false);
  });

  it('勢力車両は低リスペクトのプレイヤーを視認すると降車し、リスペクト段階に応じた武装で交戦する', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 225;
    p1.y = 225;
    const gz = world.npcManager.getHansyaZoneAt(225, 225)!;
    expect(gz).not.toBeNull();
    world.npcManager.setRespect(p1.id, gz.id, -80); // hate 段階

    const hansyaCar = world.npcManager.spawnNpcVehicle('hansya_car', 230, 225, Math.PI);
    hansyaCar.hansyaId = gz.id;
    hansyaCar.aiDriver!.hansyaId = gz.id;
    for (let i = 0; i < 15; i++) world.step(1 / 60);

    const hansyaMember = world.npcManager.pedestrians.find(
      (ped) => ped.role === 'hansya_member' && ped.hansyaId === gz.id && ped.sourceVehicleId === hansyaCar.id,
    );
    expect(hansyaMember).toBeDefined();
    expect(hansyaMember!.weaponId).toBe(gz.weapons.hate);
  });

  it('バス停停車中のバスへ待機NPCが乗車し、プレイヤー運転のタクシー停車で乗客が乗車して5秒後降車・運賃付与', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const busStop = world.map.facilityZones.find((f) => f.kind === 'bus_stop')!;
    p1.x = busStop.x + 20;
    p1.y = busStop.y + 20;
    const waitingPed = world.npcManager.spawnPedestrian('civilian', busStop.x + 1, busStop.y);
    const bus = world.npcManager.spawnNpcVehicle('bus', busStop.x, busStop.y, 0) as TransitVehicle;
    bus.vx = 0;
    bus.vy = 0;

    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(bus.passengersCount).toBeGreaterThanOrEqual(1);
    expect(waitingPed.state).toBe('walk'); // 乗車処理で削除されるか非表示化

    // タクシー: プレイヤー運転で停車 -> 乗客乗車 -> 5秒経過で降車＆運賃加算
    const taxi = world.spawnVehicle('taxi', 260, 260, 0) as TransitVehicle;
    taxi.driverId = p1.id;
    p1.vehicleId = taxi.id;
    const farePed = world.npcManager.spawnPedestrian('civilian', 262, 260);
    expect(farePed.alive).toBe(true);

    const initialScore = p1.score;
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(taxi.passengersCount).toBe(1);

    // 5秒停車で自動降車＆運賃支払い
    for (let i = 0; i < 310; i++) world.step(1 / 60);
    expect(taxi.passengersCount).toBe(0);
    expect(p1.score).toBeGreaterThan(initialScore);
  });

  it('TVバンのアンテナが教会を指し、山手線列車は駅の進入区画で entry に遷移する', () => {
    const world = makeWorld(RAIL_TEST_MAP, false);
    const church = world.map.facilityZones.find((f) => f.kind === 'church');
    if (!church) throw new Error('テストマップに教会がありません');
    const tvVan = world.npcManager.spawnNpcVehicle('tv_van', church.x - 20, church.y, 0);
    world.step(1 / 60);
    expect(tvVan.antennaAngle).toBeCloseTo(0, 2);

    // 列車を進入区画に配置し、次の列車更新で駅への進入を確認する。
    const st = world.map.trainStations[0];
    const rail = world.getRailVehicle();
    if (!rail || !st) throw new Error('テストマップに列車または駅がありません');
    rail.x = st.entry.x + 2;
    rail.y = st.entry.y + st.entry.h / 2;
    rail.angle = 0;
    rail.stationPhase = 'cruise';
    world.vehiclePhysics.updateTrain(1 / 60);
    expect(rail.stationPhase).toBe('entry');
    expect(rail.currentStationId).toBe(st.id);
  });

  it('救命士は死亡状態(dead)になった市民の現場でも即帰還せず、患者のもとへ移動して蘇生(alive=true)させる', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B')],
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 185;
    p1.y = 200;

    const spot = { x: 200, y: 200 };
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    const victim = world.npcManager.spawnPedestrian('civilian', spot.x, spot.y);
    world.npcManager.killPedestrian(victim);
    expect(victim.alive).toBe(false);
    expect(victim.downed).toBe(true);
    expect(victim.state).toBe('dead');

    const randSpy = vi.spyOn(world.random, 'next').mockReturnValue(0.1);
    try {
      const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', spot.x, spot.y)!;
      for (const [id] of world.vehicles) {
        if (id !== amb.id) world.vehicles.delete(id);
      }
      amb.x = spot.x - 2;
      amb.y = spot.y;
      amb.angle = Math.PI;
      p1.x = spot.x - 15;
      p1.y = spot.y;

      // 到着・降車後 30 ステップ進めても即座に救急車へ帰還消滅していないこと
      for (let i = 0; i < 30; i++) world.step(1 / 60);
      const paramedics = world.npcManager.pedestrians.filter((ped) => ped.role === 'paramedic');
      expect(paramedics).toHaveLength(2);
      expect(paramedics.some((med) => med.state === 'reviving')).toBe(true);

      // 15秒進めると患者のもとへ到達して蘇生が完了し alive=true になること
      for (let i = 0; i < 900; i++) world.step(1 / 60);
      expect(victim.alive).toBe(true);
      expect(victim.downed).toBe(false);
      expect(victim.state).toBe('walk');
    } finally {
      randSpy.mockRestore();
    }
  });

  it('救急車は現場手前に障害物があり AMBULANCE_STOP_DISTANCE まで近づけない場合でも、周囲を往復し続けず停車して救命士を展開する', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 220;
    p1.y = 220;

    // 患者の直前（救急車側）に駐車車両を置いて 5.5m 以内に進入できない状況を作る
    const victim = world.npcManager.spawnPedestrian('civilian', 240, 240);
    world.npcManager.killPedestrian(victim);
    const blocker = world.spawnVehicle('truck', 234, 240, 0);
    blocker.isNpc = false;

    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', 240, 240)!;
    for (const [id] of world.vehicles) {
      if (id !== amb.id && id !== blocker.id) world.vehicles.delete(id);
    }
    amb.x = 225;
    amb.y = 240;
    amb.angle = 0;

    // 5秒進めると往復し続けずに停車して救命士を展開すること
    for (let i = 0; i < 300; i++) world.step(1 / 60);
    expect(amb.aiDriver?.crewDeployed).toBe(true);
    const paramedics = world.npcManager.pedestrians.filter((ped) => ped.role === 'paramedic');
    expect(paramedics).toHaveLength(2);
  });

  it('救急車の重複出動抑制(100m)は目標地点ではなく救命士および出動中救急車の現在位置からの距離で判定される', () => {
    const world = makeWorld('shibuya', false);
    // 轢き逃げで確実に負傷させるため、事故地点 (vx, vy) は開けた平坦な道路上に取る。以降の座標は事故地点からの相対で配置する
    const site = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
    expect(site).not.toBeNull();
    const { x: vx, y: vy } = site!;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = vx - 30;
    p1.y = vy - 30;

    // 救急車の現在位置は事故地点 +120m、目標地点は事故地点 +80m
    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', vx + 80, vy)!;
    for (const [id] of world.vehicles) {
      if (id !== amb.id) world.vehicles.delete(id);
    }
    amb.x = vx + 120;
    amb.y = vy;
    amb.vx = 0;
    amb.vy = 0;

    // 1) 目標地点からは 80m（100m以内）だが、救急車現在位置からは 120m（100m超）の事故地点で負傷発生
    // -> 救急車（搭乗中の救急士）の現在位置から 100m を超えているため追加の救急車が出動すること
    const victimFarFromAmb = world.npcManager.spawnPedestrian('civilian', vx, vy);
    const ramCar = world.spawnVehicle('taxi', vx - 1, vy, 0);
    ramCar.vx = 25;
    ramCar.driverId = p1.id;
    world.step(1 / 60);
    expect(victimFarFromAmb.hp).toBeLessThanOrEqual(0);
    const ambCountAfterFar = Array.from(world.vehicles.values()).filter((v) => v.category === 'ambulance').length;
    expect(ambCountAfterFar).toBe(2);

    // 2) 別のワールドで救急車現在位置を事故地点 +80m、目標地点を事故地点 +210m（100m超）にした状態で、事故地点で負傷発生
    // -> 救急車現在位置から 100m 以内のため追加の救急車は出動しないこと
    const world2 = makeWorld('shibuya', false);
    const p2 = world2.addPlayer('p2', 'Bob', false);
    p2.x = vx - 30;
    p2.y = vy - 30;
    const amb2 = world2.npcManager.dispatchEmergencyVehicle('ambulance', vx + 210, vy)!;
    for (const [id] of world2.vehicles) {
      if (id !== amb2.id) world2.vehicles.delete(id);
    }
    amb2.x = vx + 80;
    amb2.y = vy;
    amb2.vx = 0;
    amb2.vy = 0;
    const victimNearAmb = world2.npcManager.spawnPedestrian('civilian', vx, vy);
    const ramCar2 = world2.spawnVehicle('taxi', vx - 1, vy, 0);
    ramCar2.vx = 25;
    ramCar2.driverId = p2.id;
    world2.step(1 / 60);
    expect(victimNearAmb.hp).toBeLessThanOrEqual(0);
    const ambCountAfterNear = Array.from(world2.vehicles.values()).filter((v) => v.category === 'ambulance').length;
    expect(ambCountAfterNear).toBe(1);
  });

  it('プレイヤーがバスに乗車中にカーシーフNPCが乗り込んでも閉じ込められず、引きずり降ろされて徒歩状態に戻る', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const busStop = world.map.facilityZones.find((f) => f.kind === 'bus_stop')!;
    const bus = world.spawnVehicle('bus', busStop.x, busStop.y, 0);
    bus.driverId = p1.id;
    p1.vehicleId = bus.id;
    p1.x = bus.x;
    p1.y = bus.y;

    // バスに乗車中のプレイヤーに対し、カーシーフNPCが乗り込んで強奪する
    const thief = world.npcManager.spawnPedestrian('car_thief', bus.x + 1.5, bus.y);
    for (let i = 0; i < 180; i++) {
      world.applyInput(p1.id, { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      if (bus.driverId === thief.id) break;
    }

    expect(bus.driverId).toBe(thief.id);
    expect(bus.isNpc).toBe(true);
    // 元の運転手であるプレイヤーが車内に閉じ込められず降ろされていること
    expect(p1.vehicleId).toBeNull();
    expect(p1.pendingExit).toBe(false);
  });

  it('バス停停車中のバスに待機NPCが乗客として乗車した後でも、プレイヤーは正常に降車できる', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const busStop = world.map.facilityZones.find((f) => f.kind === 'bus_stop')!;
    const bus = world.spawnVehicle('bus', busStop.x, busStop.y, 0);
    bus.driverId = p1.id;
    p1.vehicleId = bus.id;
    p1.x = bus.x;
    p1.y = bus.y;

    world.npcManager.spawnPedestrian('civilian', busStop.x + 1, busStop.y);
    for (let i = 0; i < 60; i++) {
      world.applyInput(p1.id, { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect((bus as TransitVehicle).passengersCount).toBeGreaterThanOrEqual(1);

    // 乗客乗車後に ENTER_EXIT で降車できる
    world.applyInput(p1.id, { seq: 100, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    stepUntilAlighted(world, p1);
    expect(bus.driverId).toBeNull();
  });

  it('車両の運転権が別アクターに移った場合、次のステップでプレイヤーの乗車状態が不整合のまま残らない', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const bus = world.spawnVehicle('bus', 50, 50, 0);
    bus.driverId = p1.id;
    p1.vehicleId = bus.id;
    p1.x = bus.x;
    p1.y = bus.y;

    // 外部要因等で運転手が入れ替わった不整合状態
    bus.driverId = 'npc_other';
    bus.isNpc = true;

    world.applyInput(p1.id, { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    expect(p1.vehicleId).toBeNull();
    expect(p1.pendingExit).toBe(false);
    expect(bus.driverId).toBe('npc_other');
  });

  it('救急車・消防車は車線ネットワークが無い場合はスポーンしない', () => {
    const world = makeWorld('shibuya', false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 50;
    p1.y = 50;
    (world as { laneNetwork: typeof world.laneNetwork }).laneNetwork = null;

    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', 150, 150);
    const ft = world.npcManager.dispatchEmergencyVehicle('firetruck', 200, 200);
    expect(amb).toBeNull();
    expect(ft).toBeNull();

    world.npcManager.emergencyManager.tryDispatchAmbulance(150, 150);
    world.npcManager.emergencyManager.tryDispatchFiretruck(200, 200);
    const emergencyVehicles = Array.from(world.vehicles.values()).filter(
      (v) => v.category === 'ambulance' || v.category === 'firetruck',
    );
    expect(emergencyVehicles).toHaveLength(0);
  });

  it('救急車・消防車はそれぞれMAP全体で最大3台までしかスポーンしない', () => {
    const world = makeWorld('shibuya', false);
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 185;
    p1.y = 200;

    // 救急車を3台スポーン
    const a1 = world.npcManager.dispatchEmergencyVehicle('ambulance', 100, 100);
    const a2 = world.npcManager.dispatchEmergencyVehicle('ambulance', 250, 100);
    const a3 = world.npcManager.dispatchEmergencyVehicle('ambulance', 100, 250);
    expect(a1).not.toBeNull();
    expect(a2).not.toBeNull();
    expect(a3).not.toBeNull();

    // 4台目はスポーンしない
    const a4 = world.npcManager.dispatchEmergencyVehicle('ambulance', 250, 250);
    expect(a4).toBeNull();
    expect(Array.from(world.vehicles.values()).filter((v) => v.category === 'ambulance' && !v.exploded)).toHaveLength(
      3,
    );

    // 消防車を3台スポーン
    const f1 = world.npcManager.dispatchEmergencyVehicle('firetruck', 100, 100);
    const f2 = world.npcManager.dispatchEmergencyVehicle('firetruck', 250, 100);
    const f3 = world.npcManager.dispatchEmergencyVehicle('firetruck', 100, 250);
    expect(f1).not.toBeNull();
    expect(f2).not.toBeNull();
    expect(f3).not.toBeNull();

    // 4台目はスポーンしない
    const f4 = world.npcManager.dispatchEmergencyVehicle('firetruck', 250, 250);
    expect(f4).toBeNull();
    expect(Array.from(world.vehicles.values()).filter((v) => v.category === 'firetruck' && !v.exploded)).toHaveLength(
      3,
    );

    // 1台が爆破されれば新たに1台スポーンできる
    a1!.exploded = true;
    const a5 = world.npcManager.dispatchEmergencyVehicle('ambulance', 250, 250);
    expect(a5).not.toBeNull();
  });
});
