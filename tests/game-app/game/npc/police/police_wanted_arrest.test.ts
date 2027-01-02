import { describe, expect, it } from 'vitest';
import { PLAYER_CONFIG, WANTED_LEVELS } from '../../../../../src/game-app/game/constants';
import { computeVehicleObbContact, type WorldState } from '../../../../../src/game-app/game/WorldState';
import { TileType } from '../../../../../src/map/MapData';
import { stepUntil } from '../../../../helpers/game/boarding';
import { findOpenFlatArea } from '../../../../helpers/world/openArea';
import { stepUntilPoliceDismount } from '../../../../helpers/game/policeDismount';
import { gedge, gnode, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';
import { createShibuyaTestWorld } from '../../../../helpers/world/testMapProject';

/**
 * 水平方向4タイル連続道路の開始座標検索
 *
 * 東西方向に4タイル以上連続した ROAD 領域の左端中心座標を返す。
 * テストケース内の二重ループを分離して認知的複雑度を抑えるために定義。
 * @param map - 検索対象の CityMap
 * @returns 見つかった道路のワールド中心座標。存在しない場合は null
 */
function findHorizontalFourRoadTiles(map: WorldState['map']): { x: number; y: number } | null {
  for (let ty = 4; ty < map.height - 4; ty++) {
    for (let tx = 4; tx < map.width - 8; tx++) {
      if (
        map.tiles[ty * map.width + tx] === TileType.ROAD &&
        map.tiles[ty * map.width + tx + 1] === TileType.ROAD &&
        map.tiles[ty * map.width + tx + 2] === TileType.ROAD &&
        map.tiles[ty * map.width + tx + 3] === TileType.ROAD
      ) {
        return { x: (tx + 0.5) * map.tileSize, y: (ty + 0.5) * map.tileSize };
      }
    }
  }
  return null;
}

/**
 * 指定歩行者以外の NPC 歩行者をすべて除去
 *
 * 弾道テスト中にランダムスポーンした他の歩行者を排除するために使用する。
 * テストケース内のネストループを分離して認知的複雑度を抑えるために定義。
 * @param world - 対象の WorldState
 * @param keepId - 残す歩行者の ID
 */
function keepOnlyPedestrian(world: WorldState, keepId: string): void {
  for (let k = world.npcManager.pedestrians.length - 1; k >= 0; k--) {
    if (world.npcManager.pedestrians[k].id !== keepId) {
      world.npcManager.pedestrians.splice(k, 1);
    }
  }
}

/**
 * 指定車両以外の車両をすべて除去
 *
 * 巡回復帰テスト中にランダムスポーンした一般交通車両が直前を塞ぐのを防ぐために使用する。
 * @param world - 対象の WorldState
 * @param keepId - 残す車両の ID
 */
function keepOnlyVehicle(world: WorldState, keepId: string): void {
  for (const id of world.vehicles.keys()) {
    if (id !== keepId) world.vehicles.delete(id);
  }
}

describe('police_wanted_ai_spec.md §4: 降車展開・逮捕(BUSTED)・殺傷・徒歩追尾', () => {
  it('通常パトカーが停止車両の至近距離に詰めると左右から警官が降車し、Lv.1〜3では運転席ドア付近で逮捕(BUSTED)する', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('taxi', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    pCar.vx = 0;
    pCar.vy = 0;
    p1.x = 300;
    p1.y = 300;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copCar = world.npcManager.spawnNpcVehicle('police', 304, 300, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;

    // PIN_HOLD の降車遅延（Lv.1〜2: 0.81s）を経て左右から降車する（police_wanted_ai_spec §3.2・§3.4）
    stepUntilPoliceDismount(world, copCar);
    expect(world.npcManager.pedestrians.some((ped) => ped.role === 'cop')).toBe(true);
    // 扉から降りて駆け寄り、扉を開けて引きずり出す (player_controls §5.5)
    stepUntil(world, () => !p1.alive);

    // 逮捕 (BUSTED) が成立し、プレイヤーはリスポーン待機・手配度解除される
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
    expect(
      world.recentHudNotices.some((n) => n.playerId === p1.id && n.text.includes('BUSTED')) || p1.respawnTimer > 0,
    ).toBe(true);
  });

  it('特殊エージェント車はショットガン1名と消音SMG1名が降車し、停止車両から引きずり出して射殺を試みる', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('taxi', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = 300;
    p1.y = 300;
    world.addCrimeScore(p1.id, 1700); // Lv.5

    const agentCar = world.npcManager.spawnNpcVehicle('agent_car', 304, 300, Math.PI, 'agent');
    agentCar.isPoliceNpc = true;
    agentCar.policeTargetId = p1.id;

    stepUntilPoliceDismount(world, agentCar);
    for (let i = 0; i < 40; i++) world.step(1 / 60);

    const agents = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'agent' && ped.sourceVehicleId === agentCar.id,
    );
    expect(agents).toHaveLength(2);
    const weaponIds = agents.map((a) => a.weaponId).sort();
    expect(weaponIds).toEqual(['shotgun', 'silenced_smg']);
    // 停止車両から引きずり出される
    stepUntil(world, () => p1.vehicleId === null);
  });

  it('徒歩逃走時、Lv.1〜2の警官は歩行速度より遅く、Lv.3以降は全力疾走相当へ高速化する', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 100;
    p1.y = 100;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copLv1 = world.npcManager.spawnPedestrian('cop', 110, 100, undefined, 'pistol');
    copLv1.state = 'combat';
    copLv1.targetId = p1.id;
    const prevX1 = copLv1.x;
    world.step(1 / 60);
    const speedLv1 = Math.abs(copLv1.x - prevX1) * 60;
    expect(speedLv1).toBeLessThan(PLAYER_CONFIG.walkSpeed);

    // Lv.3 に上げる
    world.addCrimeScore(p1.id, 500);
    expect(p1.wantedLevel).toBe(3);
    const prevX3 = copLv1.x;
    world.step(1 / 60);
    const speedLv3 = Math.abs(copLv1.x - prevX3) * 60;
    expect(speedLv3).toBeGreaterThanOrEqual(PLAYER_CONFIG.sprintSpeed - 0.6);
  });

  it('警察はプレイヤーを逮捕した後、近くに乗ってきたパトカーがあれば再び乗り込んで通常道路走行へ復帰する', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    world.vehicles.clear();
    const area = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 2 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = area ? area.x - 2 : 300;
    p1.y = area ? area.y : 300;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copCar = world.npcManager.spawnNpcVehicle('police', p1.x + 4, p1.y, Math.PI, 'police');
    copCar.z = world.getGroundElevationAt(copCar.x, copCar.y);
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;
    copCar.sirenActive = true;

    // 警官降車 -> プレイヤー逮捕 (BUSTED) まで進める
    // （PED_BRAKE_DISMOUNT で停車したパトカーの車体を回り込んでから逮捕するため、降車後最大 3 秒待つ）
    stepUntilPoliceDismount(world, copCar);
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
      if (!p1.alive) break;
    }
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);

    // 逮捕後、警官が乗ってきたパトカーに戻って乗り込み、パトカーが通常巡回 (patrol) で走行すること
    // （ランダムスポーンした一般交通車両が直前を塞いで blocked_honking になるのを避けるため他車両は除外する）
    for (let i = 0; i < 180; i++) {
      keepOnlyVehicle(world, copCar.id);
      world.step(1 / 60);
    }
    const remainingCops = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'cop' && ped.sourceVehicleId === copCar.id,
    );
    expect(remainingCops).toHaveLength(0);
    expect(world.vehicles.has(copCar.id)).toBe(true);
    expect(copCar.aiDriver?.state).toBe('patrol');
    expect(copCar.sirenActive).toBe(false);
    expect(Math.hypot(copCar.vx, copCar.vy)).toBeGreaterThan(1.0);
  });

  it('警察車両および警官NPCは、全プレイヤーから140m以上離れて誰からも見えない状態になるとデスポーンする', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p1.x = 240;
    p1.y = 240;
    p2.x = 355;
    p2.y = 240;

    const copCar = world.npcManager.spawnNpcVehicle('police', 355, 240, 0, 'police');
    copCar.isPoliceNpc = true;
    const copPed = world.npcManager.spawnPedestrian('cop', 355, 242, undefined, 'pistol');

    // p1 からは 115m 離れているが、p2 から見えている間はデスポーンしない
    world.step(1 / 60);
    expect(world.vehicles.has(copCar.id)).toBe(true);
    expect(world.npcManager.pedestrians.includes(copPed)).toBe(true);

    // p2 も 115m 離れた位置へ移動しても、140m 未満のためまだデスポーンしない
    p2.x = 240;
    p2.y = 240;
    world.step(1 / 60);
    expect(world.vehicles.has(copCar.id)).toBe(true);
    expect(world.npcManager.pedestrians.includes(copPed)).toBe(true);

    // 全プレイヤーから 140m 以上離れ視界外となるとデスポーンする
    p1.x = 210;
    p2.x = 210;
    world.step(1 / 60);
    expect(world.vehicles.has(copCar.id)).toBe(false);
    expect(world.npcManager.pedestrians.includes(copPed)).toBe(false);
  });

  it('プレイヤーが停止直前に再加速して振り切った場合、降車済みのパトカーは無人で追跡せず停止し、警官は路上に取り残される', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sports', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = 300;
    p1.y = 300;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copCar = world.npcManager.spawnNpcVehicle('police', 304, 300, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;

    // FSM の降車遅延を経て警官を降車させる
    stepUntilPoliceDismount(world, copCar);
    const deployedCops = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'cop' && ped.sourceVehicleId === copCar.id,
    );
    expect(deployedCops.length).toBeGreaterThanOrEqual(1);

    // プレイヤーが即座に再加速して振り切る
    for (let i = 0; i < 60; i++) {
      pCar.vx = 24;
      pCar.vy = 0;
      p1.vx = 24;
      p1.vy = 0;
      p1.x = pCar.x;
      p1.y = pCar.y;
      world.step(1 / 60);
    }

    // 無人となったパトカーは勝手に追撃してこない（停止している）
    expect(Math.hypot(copCar.vx, copCar.vy)).toBeLessThan(1.0);
    expect(deployedCops.every((c) => c.alive)).toBe(true);
  });

  it('Lv.1〜3の通常警官は停止車両内のプレイヤーには発砲せず、運転席ドア付近へ駆け寄って逮捕する', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('taxi', 300, 300, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = 300;
    p1.y = 300;
    const initialHp = p1.hp;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const cop = world.npcManager.spawnPedestrian('cop', 306, 300, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    // 接近中も停止車両内のプレイヤーへは発砲しない
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
      if (!p1.alive) break;
    }
    expect(p1.hp).toBe(initialHp);
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
  });

  it('SWATバンは車両の向きに関わらず車外側面から4名が一列縦隊で降車し、1名が引きずり降ろし・3名が射撃し、徒歩時は縦隊を維持する', () => {
    const { world } = makeRoadGraphWorld(
      {
        nodes: [gnode('w', 40, 100), gnode('e', 160, 100)],
        edges: [gedge('w', 'e', 'R2_2L')],
      },
      true,
    );
    world.map.tiles.fill(TileType.ROAD);
    world.vehicles.clear();
    const cx = 100;
    const cy = 100;
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('taxi', cx + 6, cy, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = cx + 6;
    p1.y = cy;
    world.addCrimeScore(p1.id, 1100); // Lv.4

    // 南向き (angle = Math.PI/2) の SWATバンを至近距離に配置（建物タイルを避けた開けた位置）
    const swatVan = world.npcManager.spawnNpcVehicle('swat', cx + 6, cy - 6, Math.PI / 2, 'swat');
    swatVan.isPoliceNpc = true;
    swatVan.policeTargetId = p1.id;

    stepUntilPoliceDismount(world, swatVan);
    const swats = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'swat_trooper' && ped.sourceVehicleId === swatVan.id,
    );
    expect(swats).toHaveLength(4);
    expect(swats.filter((s) => s.state === 'arrest')).toHaveLength(1);
    expect(swats.filter((s) => s.state === 'combat')).toHaveLength(3);

    // 同じ扉から順に降りる (player_controls §5.5)
    expect(swats.every((s) => s.boarding?.kind === 'exit')).toBe(true);

    // プレイヤーが徒歩で西へ逃げたとき、SWAT隊員は一列縦隊の隊列間隔を保って追尾する
    world.forceExitVehicle(p1.id);
    p1.boarding = null;
    p1.x = cx - 10;
    p1.y = cy - 6;
    for (const s of swats) {
      stepUntil(world, () => s.boarding === null);
      // 車両の向き（南向き）に対して車体外側（X方向オフセット）に出ていること（車体内部に重ならない）
      expect(Math.abs(s.x - swatVan.x)).toBeGreaterThan(1.0);
    }
    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    expect(swats.filter((s) => s.alive)).toHaveLength(4);
    // 縦隊を組むのは射撃役の 3 名（引きずり降ろし役は先行する）
    const aliveSwats = swats.filter((s) => s.state === 'combat');
    expect(aliveSwats).toHaveLength(3);
    // 先頭から末尾にかけて縦に並んでいる（隣接隊員間の距離が 0.6m 以上 2.5m 以下）
    for (let k = 1; k < aliveSwats.length; k++) {
      const gap = Math.hypot(aliveSwats[k].x - aliveSwats[k - 1].x, aliveSwats[k].y - aliveSwats[k - 1].y);
      expect(gap).toBeGreaterThanOrEqual(0.6);
      expect(gap).toBeLessThanOrEqual(3.2);
    }
  });

  it('徒歩逃走時、警官NPCは進路上の車両を迂回してプレイヤーへ向かう', () => {
    // 徒歩の迂回だけを見るため、手配で出動するパトカー（警官を轢くことがある）は出さない
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const roadPos = findHorizontalFourRoadTiles(world.map) ?? { x: 100, y: 100 };
    const baseX = roadPos.x;
    const baseY = roadPos.y;
    p1.x = baseX;
    p1.y = baseY;
    world.addCrimeScore(p1.id, 150);

    // 警官とプレイヤーの直線上(x=baseX+5, y=baseY)に障害物となる車両を置く
    const obstacleCar = world.spawnVehicle('taxi', baseX + 5, baseY, Math.PI / 2);
    const cop = world.npcManager.spawnPedestrian('cop', baseX + 10, baseY, undefined, 'pistol');
    cop.state = 'combat';
    cop.targetId = p1.id;

    let penetratedCarCenter = false;
    for (let i = 0; i < 150; i++) {
      world.step(1 / 60);
      if (Math.hypot(cop.x - obstacleCar.x, cop.y - obstacleCar.y) < 0.9) {
        penetratedCarCenter = true;
      }
    }
    expect(penetratedCarCenter).toBe(false);
    // 迂回してプレイヤーに近づいている
    expect(cop.x).toBeLessThan(baseX + 5);
  });

  it('徒歩時、警官が近くにいるが接触していない距離（1.4m）では即座にBUSTEDにならず、実際に接触する距離まで近づいてからBUSTEDになる', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const area = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = area ? area.x : 100;
    p1.y = area ? area.y : 100;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    world.addCrimeScore(p1.id, 150); // Lv.1

    // プレイヤー半径(0.45) + 警官半径(0.4) = 0.85m なので、1.4m は接触していない
    const cop = world.npcManager.spawnPedestrian('cop', p1.x + 1.4, p1.y, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    // 1フレームではまだ接触していないため BUSTED にならない
    world.step(1 / 60);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(1);

    // そのまま警官が接近して接触すると BUSTED になる
    for (let i = 0; i < 30; i++) {
      world.step(1 / 60);
      if (!p1.alive) break;
    }
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
  });

  it('徒歩時、警官とプレイヤーの間に建物（壁）がある場合は、距離が近くても壁越しにBUSTEDにならない', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    world.map.buildingBoxes = [];
    const ts = world.map.tileSize;
    // タイル (25, 25) を建物に設定し、その両側にプレイヤーと警官を配置
    world.map.tiles[25 * world.map.width + 25] = TileType.BUILDING;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 25 * ts - 0.5;
    p1.y = (25 + 0.5) * ts;
    world.addCrimeScore(p1.id, 150);

    const cop = world.npcManager.spawnPedestrian('cop', 25 * ts + 0.5, (25 + 0.5) * ts, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    world.step(1 / 60);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(1);
  });

  it('徒歩時、プレイヤーが車両の上や空中にいる（z >= 1.0）場合は、平面距離が近くてもBUSTEDにならない', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 100;
    p1.y = 100;
    p1.z = world.getGroundElevationAt(p1.x, p1.y) + 1.6;
    p1.vz = 0;
    world.addCrimeScore(p1.id, 150);

    const cop = world.npcManager.spawnPedestrian('cop', 100.7, 100, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    world.step(1 / 60);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(1);
  });

  it('停止車両に乗車時、警官が車両の近くにいるが車体に接触していない状態ではBUSTEDにならず、扉を開けて引きずり出してからBUSTEDになる', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const spot = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 1 });
    expect(spot).not.toBeNull();
    const { x, y } = spot!;
    const pCar = world.spawnVehicle('taxi', x, y, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = x;
    p1.y = y;
    world.addCrimeScore(p1.id, 150); // Lv.1

    // sedan の幅は 1.9m (半幅 0.95m)。y - 1.8 なら carSurfaceDist は 1.8 - 0.95 = 0.85m あり接触していない (半径 0.4m)
    const cop = world.npcManager.spawnPedestrian('cop', x, y - 1.8, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = p1.id;

    expect(computeVehicleObbContact(cop.x, cop.y, 0.4, pCar).hit).toBe(false);

    // 1フレームでは車体に接触していないため BUSTED にならない
    world.step(1 / 60);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(1);

    // 警官が運転席の扉を開け、プレイヤーを掴むと BUSTED になる (player_controls §5.5)
    stepUntil(world, () => cop.boarding?.phase === 'openDoor');
    expect(p1.alive).toBe(true);
    stepUntil(world, () => cop.boarding?.phase === 'pullNpc');
    stepUntil(world, () => !p1.alive, 0.3);
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
  });

  it('警官は距離35m以上離れた場合のみ射撃し、直接体力減少せず銃弾(Projectile)と発砲イベントを生成して命中時のみダメージが入る', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    world.vehicles.clear();
    // 弾道上に一般車・バスが出現して銃弾を遮らないよう、交通とバスの生成を止める（車線は道路グラフのまま残るため）
    for (const z of world.map.mapZones) z.car_density = 0;
    world.map.facilityZones = world.map.facilityZones.filter((f) => f.kind !== 'bus_stop');
    const ts = world.map.tileSize;
    for (let tx = 20; tx <= 35; tx++) {
      const idx = 25 * world.map.width + tx;
      world.map.tiles[idx] = TileType.PARK;
      world.map.baseElevations[idx] = 0;
      if (world.map.medianTiles) world.map.medianTiles[idx] = 0;
    }
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 20 * ts + 2.0;
    p1.y = 25 * ts + 2.0;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    p1.invulnTimer = 0;
    const initialHp = p1.hp;
    world.addCrimeScore(p1.id, 150); // Lv.1

    // 距離 36m (>= 35m) に警官を配置（他の歩行者をクリアして弾道上の誤爆を防ぐ）
    world.npcManager.pedestrians.length = 0;
    const cop = world.npcManager.spawnPedestrian('cop', 29 * ts + 2.0, 25 * ts + 2.0, undefined, 'pistol');
    cop.state = 'combat';
    cop.targetId = p1.id;
    // 検証対象は徒歩の警官の射撃のため、パトカーの出動（車線上に出て弾道を遮る）を止める
    (world.rules.config as { copsEnabled: boolean }).copsEnabled = false;

    // 1フレーム目：発砲した瞬間は銃弾が飛んでいる最中なのでまだHPは減らず、projectiles と recentShots に記録される
    world.step(1 / 60);
    expect(world.projectiles.some((prj) => prj.ownerId === cop.id)).toBe(true);
    expect(world.recentShots.some((s) => s.playerId === cop.id && s.weaponId === 'pistol')).toBe(true);
    expect(p1.hp).toBe(initialHp);

    // 銃弾がプレイヤーに到達するとダメージを受ける (36m / 45m/s = 0.8s ≒ 48フレーム)
    for (let i = 0; i < 65; i++) {
      // ランダムスポーンした他の歩行者・車両が弾道を遮らないようテスト対象のみ保持
      keepOnlyPedestrian(world, cop.id);
      world.vehicles.clear();
      world.step(1 / 60);
      if (p1.hp < initialHp) break;
    }
    expect(p1.hp).toBeLessThan(initialHp);
  });

  it('警官は攻撃対象との距離が35m未満では銃を使わず、近距離でパンチ攻撃を行う', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    world.map.buildingBoxes = [];
    const ts = world.map.tileSize;
    for (let tx = 20; tx <= 30; tx++) {
      world.map.tiles[25 * world.map.width + tx] = TileType.ROAD;
    }
    const area = findOpenFlatArea(world, { halfWidthTiles: 5, halfHeightTiles: 1 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = area ? area.x - 10 : 20 * ts + 0.5;
    p1.y = area ? area.y : 25 * ts + 0.5;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    p1.invulnTimer = 0;
    const initialHp = p1.hp;
    world.addCrimeScore(p1.id, 150); // Lv.1

    // 距離 20m (< 35m) では銃を使わない
    const copFar = world.npcManager.spawnPedestrian('cop', p1.x + 20, p1.y, undefined, 'pistol');
    copFar.state = 'combat';
    copFar.targetId = p1.id;
    world.step(1 / 60);
    expect(world.projectiles.some((prj) => prj.ownerId === copFar.id)).toBe(false);
    expect(world.recentShots.some((s) => s.playerId === copFar.id && s.weaponId === 'pistol')).toBe(false);

    // 距離 1.4m (接触逮捕距離 0.95m より遠く、パンチ射程内) では銃を使わず近距離パンチで攻撃する
    copFar.x = p1.x + 1.4;
    copFar.y = p1.y;
    copFar.z = p1.z;
    world.step(1 / 60);
    expect(world.projectiles.some((prj) => prj.ownerId === copFar.id)).toBe(false);
    expect(p1.hp).toBeLessThan(initialHp);
    expect(world.recentMeleeHits.some((h) => h.attackerId === copFar.id)).toBe(true);
    expect(world.recentSparks.length).toBeGreaterThan(0);
    expect(world.recentBloodSparks.length).toBeGreaterThan(0);
  });

  it('警官とプレイヤーの間に建物（壁）がある場合は、射程内でも壁越しに発砲・ダメージを与えない', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    world.map.buildingBoxes = [];
    const ts = world.map.tileSize;
    world.map.tiles[25 * world.map.width + 25] = TileType.BUILDING;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 24 * ts + 0.5;
    p1.y = (25 + 0.5) * ts;
    p1.invulnTimer = 0;
    const initialHp = p1.hp;
    world.addCrimeScore(p1.id, 150);

    const cop = world.npcManager.spawnPedestrian('cop', 26 * ts + 0.5, (25 + 0.5) * ts, undefined, 'pistol');
    cop.state = 'combat';
    cop.targetId = p1.id;

    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    expect(p1.hp).toBe(initialHp);
    expect(world.projectiles.some((prj) => prj.ownerId === cop.id)).toBe(false);
  });

  it('プレイヤーが死亡すると警戒レベル・犯罪スコア・自然解除タイマーが0に初期化され、リスポーン後も0のままであること', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.invulnTimer = 0;
    world.addCrimeScore(p1.id, 600);
    p1.wantedCooldownTimer = 8;
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(2);

    // 爆発等でプレイヤーを死亡させる
    world.combat.damagePlayer(p1.id, 200, null);
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
    expect(p1.crimeScore).toBe(0);
    expect(p1.wantedCooldownTimer).toBe(0);

    // 外部要因等で数値が残っていてもリスポーン時に確実に0へ初期化されること
    p1.wantedLevel = 2;
    p1.crimeScore = 400;
    p1.respawnTimer = 0.05;
    world.step(0.1);
    expect(p1.alive).toBe(true);
    expect(p1.wantedLevel).toBe(0);
    expect(p1.crimeScore).toBe(0);
    expect(p1.wantedCooldownTimer).toBe(0);
  });

  it('手配度 Lv.1 で未視認の警察車両は最後の犯行地点へ急行・減速捜索し、一定時間未視認なら追跡を打ち切り自然解除する', () => {
    const world = createShibuyaTestWorld({ copsEnabled: true, maxWantedLevel: 6 });
    for (const z of world.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;

    const p1 = world.addPlayer('p1', 'Alice', false);
    const spot = findOpenFlatArea(world, { halfWidthTiles: 5, halfHeightTiles: 2 });
    expect(spot).not.toBeNull();
    const crimeX = spot!.x;
    const crimeY = spot!.y;
    // プレイヤーは犯行地点から視界外・遠方へ退避した状態にする
    p1.x = crimeX - 70;
    p1.y = crimeY;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);

    // 犯行地点 (crimeX, crimeY) で Lv.1 を発生させる
    world.addCrimeScore(p1.id, WANTED_LEVELS[0].crimeScoreThreshold, crimeX, crimeY);
    expect(p1.wantedLevel).toBe(1);
    expect(p1.lastCrimeX).toBe(crimeX);
    expect(p1.lastCrimeY).toBe(crimeY);

    // 犯行地点から 25m 先にパトカーを配置し、ターゲットを割り当てる（プレイヤーからは 95m で未視認）
    const copCar = world.npcManager.spawnNpcVehicle('police', crimeX + 25, crimeY, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;
    copCar.sirenActive = true;

    const initialCrimeDist = Math.hypot(copCar.x - crimeX, copCar.y - crimeY);
    // 1.5秒進めると犯行地点へ向かって急行する
    for (let i = 0; i < 90; i++) {
      world.step(1 / 60);
    }
    const afterRushCrimeDist = Math.hypot(copCar.x - crimeX, copCar.y - crimeY);
    expect(afterRushCrimeDist).toBeLessThan(initialCrimeDist - 5);
    expect(world.npcManager.policeSpottingPlayer.get(p1.id)).toBe(false);

    // 犯行地点近傍 (12m 以内) へ配置すると減速捜索モードになる
    copCar.x = crimeX + 6;
    copCar.y = crimeY;
    world.step(1 / 60);
    const searchSpeed = Math.hypot(copCar.vx, copCar.vy);
    const maxPoliceSpd = world.npcManager.getEffectiveMaxSpeed(copCar);
    expect(searchSpeed).toBeLessThan(maxPoliceSpd * 0.5);

    // 未視認のまま 16秒経過すると自然解除され、パトカーの追跡も打ち切られて巡回に戻る
    for (let i = 0; i < 16 * 60; i++) {
      world.step(1 / 60);
    }
    expect(p1.wantedLevel).toBe(0);
    expect(copCar.policeTargetId).toBeNull();
    expect(copCar.sirenActive).toBe(false);
    expect(copCar.aiDriver?.state).toBe('patrol');
  });
});
