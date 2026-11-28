import { describe, it, expect } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { PLAYER_CONFIG, WANTED_LEVELS } from '../src/game/constants';
import { TileType } from '../src/map/MapData';

function makeWorld(copsEnabled = true, maxWantedLevel = 6) {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled,
    maxWantedLevel,
  });
}

describe('police_wanted_ai_spec.md §1: 警戒レベル上昇・解除・視認ルール', () => {
  it('一般車両は炎上段階では反応せず、爆発した瞬間に Lv.1 が点灯する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x + 12, p1.y, 0);
    // 炎上状態にするだけでは手配度は上がらない
    car.hp = 10;
    car.isBurning = true;
    car.onFire = true;
    car.lastDamageBy = p1.id;
    world.step(1 / 60);
    expect(p1.wantedLevel).toBe(0);

    // 爆発した瞬間に Lv.1 点灯
    world.explodeVehicle(car, 'EXPLODE_NORMAL', p1.id);
    expect(p1.wantedLevel).toBe(1);
  });

  it('市民NPC殺害は1名では Lv.1 にならず、4〜5名の撃破で Lv.1 に点灯する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    for (let i = 0; i < 3; i++) {
      const civ = world.npcManager.spawnPedestrian('civilian', p1.x + 3 + i, p1.y);
      world.npcManager.damagePedestrian(civ, civ.hp + 10, p1.id);
    }
    expect(p1.wantedLevel).toBe(0);

    for (let i = 0; i < 2; i++) {
      const civ = world.npcManager.spawnPedestrian('civilian', p1.x + 3 + i, p1.y + 1);
      world.npcManager.damagePedestrian(civ, civ.hp + 10, p1.id);
    }
    expect(p1.wantedLevel).toBe(1);
  });

  it('警官殺害とパトカー破壊は市民より重み付けが大きく、短時間で Lv.3 以上へ移行する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    // 市民2人では Lv.0 のまま
    for (let i = 0; i < 2; i++) {
      const civ = world.npcManager.spawnPedestrian('civilian', p1.x + 3, p1.y);
      world.npcManager.damagePedestrian(civ, civ.hp + 10, p1.id);
    }
    expect(p1.wantedLevel).toBe(0);

    // 警官2名殺害 + パトカー1台破壊で Lv.3 以上に到達
    for (let i = 0; i < 2; i++) {
      const cop = world.npcManager.spawnPedestrian('cop', p1.x + 4, p1.y);
      world.npcManager.damagePedestrian(cop, cop.hp + 10, p1.id);
    }
    const copCar = world.spawnVehicle('police', p1.x + 10, p1.y, 0, true);
    world.explodeVehicle(copCar, 'EXPLODE_NORMAL', p1.id);
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(3);
  });

  it('Lv.1 は警察に視認されていない間のみ自然解除タイマーが進み、視認中は解除されない', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.addCrimeScore(p1.id, 100);
    expect(p1.wantedLevel).toBe(1);

    // パトカーを至近距離に配置して視認状態にする
    const copCar = world.npcManager.spawnNpcVehicle('police', p1.x + 10, p1.y, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;

    // 16秒間近くで視認させ続けても Lv.1 のまま
    for (let i = 0; i < 16 * 60; i++) {
      copCar.x = p1.x + 10;
      copCar.y = p1.y;
      world.step(1 / 60);
    }
    expect(world.npcManager.policeSpottingPlayer.get(p1.id)).toBe(true);
    expect(p1.wantedLevel).toBe(1);

    // パトカーを遠方へ離して非視認状態にすると、15秒経過で自然解除される
    copCar.x = p1.x + 120;
    copCar.y = p1.y + 120;
    for (let i = 0; i < 16 * 60; i++) {
      copCar.x = p1.x + 120;
      copCar.y = p1.y + 120;
      world.step(1 / 60);
    }
    expect(p1.wantedLevel).toBe(0);
  });

  it('Lv.2 以降は視界から離れても自然解除されず、警察賄賂アイテムで解除される', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    // 一般車両に轢かれないよう歩道タイル上に配置
    const map = world.map;
    for (let ty = 2; ty < map.height - 2; ty++) {
      let found = false;
      for (let tx = 2; tx < map.width - 2; tx++) {
        if (map.tiles[ty * map.width + tx] === TileType.SIDEWALK) {
          p1.x = (tx + 0.5) * map.tileSize;
          p1.y = (ty + 0.5) * map.tileSize;
          found = true;
          break;
        }
      }
      if (found) break;
    }
    world.addCrimeScore(p1.id, 350); // Lv.2
    expect(p1.wantedLevel).toBe(2);

    // 警察が追いつけない（非視認）状態で 20 秒経過しても Lv.2 が維持される
    for (let i = 0; i < 20 * 60; i++) {
      for (const v of world.vehicles.values()) {
        if (v.isPoliceNpc) {
          v.x = p1.x + 120;
          v.y = p1.y + 120;
        }
      }
      world.step(1 / 60);
    }
    expect(p1.wantedLevel).toBe(2);

    // 警察賄賂アイテムを足元に出現させて取得
    world.pickups.push({
      id: 'bribe_test',
      x: p1.x,
      y: p1.y,
      kind: 'bribe',
      respawnTimer: 0,
    });
    world.step(1 / 60);
    expect(p1.wantedLevel).toBe(0);
  });
});

describe('police_wanted_ai_spec.md §2: レベル別警察車両上限とロードブロック構成', () => {
  it('Lv.3 では追跡パトカー最大2台 + パトカー3台横並びロードブロックが展開される', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.addCrimeScore(p1.id, 650); // Lv.3
    expect(p1.wantedLevel).toBe(3);

    for (let i = 0; i < 60; i++) world.step(1 / 60);

    const pursuers = Array.from(world.vehicles.values()).filter(
      (v) => v.isPoliceNpc && !v.isRoadblock && v.policeTargetId === p1.id
    );
    const roadblocks = Array.from(world.vehicles.values()).filter(
      (v) => v.isPoliceNpc && v.isRoadblock && v.policeTargetId === p1.id
    );
    expect(pursuers.length).toBeLessThanOrEqual(2);
    expect(WANTED_LEVELS[2].maxPoliceCars).toBe(2);
    expect(roadblocks.length).toBe(3);
  });
});

describe('police_wanted_ai_spec.md §3: 警察車両の追撃動作（迎撃・挟み撃ち・進入不可待機）', () => {
  it('2台以上で追跡時、1台がプレイヤー進行方向前方へ回り込んで迎撃・進路閉鎖を行う', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sports', 100, 100, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    pCar.vx = 18;
    pCar.vy = 0;
    p1.x = 100;
    p1.y = 100;
    p1.vx = 18;
    p1.vy = 0;
    world.addCrimeScore(p1.id, 350); // Lv.2

    // 1台目(後方追尾) と 2台目(前方迎撃担当) をスポーン
    const cop1 = world.npcManager.spawnNpcVehicle('police', 85, 100, 0, 'police');
    cop1.isPoliceNpc = true;
    cop1.policeTargetId = p1.id;
    const cop2 = world.npcManager.spawnNpcVehicle('police', 135, 106, Math.PI, 'police');
    cop2.isPoliceNpc = true;
    cop2.policeTargetId = p1.id;

    for (let i = 0; i < 30; i++) {
      pCar.vx = 18;
      pCar.vy = 0;
      pCar.x += pCar.vx / 60;
      p1.x = pCar.x;
      p1.vx = 18;
      world.step(1 / 60);
    }

    // 2台目はプレイヤー現在位置ではなく前方予測位置へ向かって移動している（x がプレイヤーより先、または y が進路線上へ寄る）
    expect(cop2.y).toBeLessThan(106);
  });

  it('急旋回追尾時にスキッド状態(skidding)が発生する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 100;
    p1.y = 130;
    world.addCrimeScore(p1.id, 150);

    // 東向き(angle=0)に走っていたパトカーの南(Math.PI/2)にプレイヤーがいる
    const cop = world.npcManager.spawnNpcVehicle('police', 100, 100, 0, 'police');
    cop.isPoliceNpc = true;
    cop.policeTargetId = p1.id;
    cop.vx = 15;
    cop.vy = 0;

    world.step(1 / 60);
    expect(cop.skidding).toBe(true);
  });

  it('プレイヤーが進入不可エリア（建物タイル等）にいる間、パトカーは無理に突入せず公道上で待機監視する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    // マップ内で ROAD のすぐ隣にある BUILDING タイルを探す
    const map = world.map;
    let bx = -1;
    let by = -1;
    let rx = -1;
    let ry = -1;
    for (let ty = 2; ty < map.height - 2 && bx < 0; ty++) {
      for (let tx = 2; tx < map.width - 3; tx++) {
        if (
          map.tiles[ty * map.width + tx] === TileType.BUILDING &&
          map.tiles[ty * map.width + (tx + 2)] === TileType.ROAD
        ) {
          bx = (tx + 0.5) * map.tileSize;
          by = (ty + 0.5) * map.tileSize;
          rx = (tx + 2.5) * map.tileSize;
          ry = (ty + 0.5) * map.tileSize;
          break;
        }
      }
    }
    expect(bx).toBeGreaterThan(0);

    p1.x = bx;
    p1.y = by;
    world.addCrimeScore(p1.id, 150);

    const cop = world.npcManager.spawnNpcVehicle('police', rx, ry, Math.PI, 'police');
    cop.isPoliceNpc = true;
    cop.policeTargetId = p1.id;

    for (let i = 0; i < 30; i++) world.step(1 / 60);
    // 建物タイル中心へめり込まず、停車/待機している
    const copTx = Math.floor(cop.x / map.tileSize);
    const copTy = Math.floor(cop.y / map.tileSize);
    expect(map.tiles[copTy * map.width + copTx]).not.toBe(TileType.BUILDING);
  });
});

describe('police_wanted_ai_spec.md §4: 降車展開・逮捕(BUSTED)・殺傷・徒歩追尾', () => {
  it('通常パトカーが停止車両の至近距離に詰めると左右から警官が降車し、Lv.1〜3では運転席ドア付近で逮捕(BUSTED)する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', 100, 100, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    pCar.vx = 0;
    pCar.vy = 0;
    p1.x = 100;
    p1.y = 100;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copCar = world.npcManager.spawnNpcVehicle('police', 104, 100, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;

    let sawCopDeployed = false;
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (world.npcManager.pedestrians.some((ped) => ped.role === 'cop')) {
        sawCopDeployed = true;
      }
    }

    expect(sawCopDeployed).toBe(true);
    // 逮捕 (BUSTED) が成立し、プレイヤーはリスポーン待機・手配度解除される
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);
    expect(world.recentHudNotices.some((n) => n.playerId === p1.id && n.text.includes('BUSTED')) || p1.respawnTimer > 0).toBe(true);
  });

  it('特殊エージェント車はショットガン1名と消音SMG1名が降車し、停止車両から引きずり出して射殺を試みる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('sedan', 100, 100, 0);
    pCar.driverId = p1.id;
    p1.vehicleId = pCar.id;
    p1.x = 100;
    p1.y = 100;
    world.addCrimeScore(p1.id, 1700); // Lv.5

    const agentCar = world.npcManager.spawnNpcVehicle('agent_car', 104, 100, Math.PI, 'agent');
    agentCar.isPoliceNpc = true;
    agentCar.policeTargetId = p1.id;

    for (let i = 0; i < 40; i++) world.step(1 / 60);

    const agents = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'agent' && ped.sourceVehicleId === agentCar.id
    );
    expect(agents.length).toBe(2);
    const weaponIds = agents.map((a) => a.weaponId).sort();
    expect(weaponIds).toEqual(['shotgun', 'silenced_smg']);
    // 停止車両から引きずり出されている
    expect(p1.vehicleId).toBeNull();
  });

  it('徒歩逃走時、Lv.1〜2の警官は歩行速度より遅く、Lv.3以降は全力疾走相当へ高速化する', () => {
    const world = makeWorld();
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
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 40;
    p1.y = 40;
    world.addCrimeScore(p1.id, 150); // Lv.1

    const copCar = world.npcManager.spawnNpcVehicle('police', 44, 40, Math.PI, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;
    copCar.sirenActive = true;

    // 警官降車 -> プレイヤー逮捕 (BUSTED) まで進める
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (!p1.alive) break;
    }
    expect(p1.alive).toBe(false);
    expect(p1.wantedLevel).toBe(0);

    // 逮捕後、警官が乗ってきたパトカーに戻って乗り込み、パトカーが通常巡回 (patrol) で走行すること
    for (let i = 0; i < 180; i++) world.step(1 / 60);
    const remainingCops = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'cop' && ped.sourceVehicleId === copCar.id
    );
    expect(remainingCops.length).toBe(0);
    expect(world.vehicles.has(copCar.id)).toBe(true);
    expect(copCar.aiDriver?.state).toBe('patrol');
    expect(copCar.sirenActive).toBe(false);
    expect(Math.hypot(copCar.vx, copCar.vy)).toBeGreaterThan(1.0);
  });

  it('警察車両および警官NPCは、全プレイヤーから140m以上離れて誰からも見えない状態になるとデスポーンする', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p1.x = 40;
    p1.y = 40;
    p2.x = 155;
    p2.y = 40;

    const copCar = world.npcManager.spawnNpcVehicle('police', 155, 40, 0, 'police');
    copCar.isPoliceNpc = true;
    const copPed = world.npcManager.spawnPedestrian('cop', 155, 42, undefined, 'pistol');

    // p1 からは 115m 離れているが、p2 から見えている間はデスポーンしない
    world.step(1 / 60);
    expect(world.vehicles.has(copCar.id)).toBe(true);
    expect(world.npcManager.pedestrians.includes(copPed)).toBe(true);

    // p2 も 115m 離れた位置へ移動しても、140m 未満のためまだデスポーンしない
    p2.x = 40;
    p2.y = 40;
    world.step(1 / 60);
    expect(world.vehicles.has(copCar.id)).toBe(true);
    expect(world.npcManager.pedestrians.includes(copPed)).toBe(true);

    // 全プレイヤーから 140m 以上離れ視界外となるとデスポーンする
    p1.x = 10;
    p2.x = 10;
    world.step(1 / 60);
    expect(world.vehicles.has(copCar.id)).toBe(false);
    expect(world.npcManager.pedestrians.includes(copPed)).toBe(false);
  });
});
