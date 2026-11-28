import { describe, it, expect } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { VEHICLES } from '../src/game/constants';
import { InputAction } from '../src/input/InputManager';
import { TileType } from '../src/map/MapData';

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

  it('前方を塞がれた通常NPC車両はクラクション待機後、左右の開いている方へ迂回する', () => {
    const world = makeWorld();
    world.addPlayer('p1', 'Alice', false);
    const startY = 20;
    // 前方と左側を停止車両で塞ぎ、右側 (y > 20) を開けておく
    world.spawnVehicle('sedan', 24.5, startY, 0);
    world.spawnVehicle('sedan', 22.0, startY - 3.0, 0);
    const npc = world.npcManager.spawnNpcVehicle('compact', 20, startY, 0);
    npc.vx = 8;

    // 0.5秒時点ではクラクションを鳴らして待機
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(npc.honking).toBe(true);

    // さらに3秒進めると、開いている右側 (y > startY) へ迂回して前方車両をやり過ごす
    for (let i = 0; i < 180; i++) world.step(1 / 60);
    expect(npc.y).toBeGreaterThan(startY + 1.2);
    expect(npc.x).toBeGreaterThan(24.5);
  });

  it('前方も左右も塞がれている場合、NPC乗車車両はバックして進行方向を切り替える', () => {
    const world = makeWorld();
    world.addPlayer('p1', 'Alice', false);
    const startX = 25;
    const startY = 20;
    // 前方・左斜め前・右斜め前を塞ぎ、後方だけを開ける
    world.spawnVehicle('truck', startX + 4.2, startY, 0);
    world.spawnVehicle('truck', startX + 2.0, startY - 3.0, 0);
    world.spawnVehicle('truck', startX + 2.0, startY + 3.0, 0);
    const npc = world.npcManager.spawnNpcVehicle('sedan', startX, startY, 0);
    npc.aiDriver!.aggression = true; // 即座に回避行動へ入る

    let minX = startX;
    for (let i = 0; i < 150; i++) {
      world.step(1 / 60);
      if (npc.x < minX) minX = npc.x;
    }

    // 一旦バックして後退し、進行方向 (angle) を切り替えていること
    expect(minX).toBeLessThan(startX - 1.0);
    const angleChanged = Math.abs(Math.atan2(Math.sin(npc.angle), Math.cos(npc.angle)));
    expect(angleChanged).toBeGreaterThan(0.5);
  });

  it('追跡・移動中のNPC車両も進行方向が塞がれている場合は開いている側へ迂回する', () => {
    const world = makeWorld(true);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 45;
    p1.y = 20;
    p1.wantedLevel = 1;

    // パトカーの前方と右側を塞ぎ、左側 (y < 20) を開ける
    world.spawnVehicle('truck', 24.5, 20, 0);
    world.spawnVehicle('truck', 22.0, 23.0, 0);
    const copCar = world.npcManager.spawnNpcVehicle('police', 20, 20, 0, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;
    copCar.aiDriver!.targetEntityId = p1.id;

    let minY = 20;
    for (let i = 0; i < 150; i++) {
      world.step(1 / 60);
      if (copCar.y < minY) minY = copCar.y;
    }

    // 開いている左側へ迂回しつつ前方へ進んでいること
    expect(minY).toBeLessThan(18.8);
    expect(copCar.x).toBeGreaterThan(24.5);
  });

  it('迂回やバックして進行方向を切り替えた後は近くの道路を走るように方向を調整する', () => {
    const world = makeWorld();
    world.addPlayer('p1', 'Alice', false);
    const map = world.map;

    // 水平道路タイル（y方向中央付近）を探し、その1タイル上（歩道）に車両が逸れた想定とバック直後を検証
    let roadTx = -1;
    let roadTy = -1;
    for (let ty = 4; ty < map.height - 4 && roadTx < 0; ty++) {
      for (let tx = 6; tx < map.width - 6; tx++) {
        const idx = ty * map.width + tx;
        if (
          map.tiles[idx] === TileType.ROAD &&
          map.tiles[(ty - 1) * map.width + tx] === TileType.SIDEWALK &&
          map.tiles[ty * map.width + (tx + 1)] === TileType.ROAD
        ) {
          roadTx = tx;
          roadTy = ty;
          break;
        }
      }
    }
    expect(roadTx).toBeGreaterThan(0);

    const roadX = (roadTx + 0.5) * map.tileSize;
    const roadY = (roadTy + 0.5) * map.tileSize;
    // 道路上で前方と左右を塞いでバック切り返しを発生させる
    world.spawnVehicle('truck', roadX + 4.0, roadY, 0);
    world.spawnVehicle('truck', roadX + 2.0, roadY - 2.8, 0);
    world.spawnVehicle('truck', roadX + 2.0, roadY + 2.8, 0);
    const npc = world.npcManager.spawnNpcVehicle('sedan', roadX, roadY, 0);
    npc.aiDriver!.aggression = true;

    // バック切り返しが完了するまで進める (約1.0秒)
    for (let i = 0; i < 65; i++) world.step(1 / 60);
    // 意図的に道路外の歩道側へ少し逸らした状態にしても、近くの道路へ向かい道路方向へ調整されること
    npc.y = (roadTy - 1 + 0.5) * map.tileSize;
    npc.angle = -Math.PI / 4; // 道路から離れる斜め向き

    // 障害物を除いて再テストできるよう前方のブロッカーを撤去
    for (const [id, v] of world.vehicles.entries()) {
      if (v.id !== npc.id) world.vehicles.delete(id);
    }

    for (let i = 0; i < 120; i++) world.step(1 / 60);
    const finalTx = Math.floor(npc.x / map.tileSize);
    const finalTy = Math.floor(npc.y / map.tileSize);
    expect(map.tiles[finalTy * map.width + finalTx]).toBe(TileType.ROAD);
  });

  it('通常NPC車両と歩行者NPCの新規スポーンはすべてのプレイヤーの可視範囲外 (> 28m) で行われる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p1.x = 40;
    p1.y = 40;
    p2.x = 76;
    p2.y = 40;

    // スポーン前のエンティティIDを記録
    const initialVehicleIds = new Set(world.vehicles.keys());
    const initialPedIds = new Set(world.npcManager.pedestrians.map((p) => p.id));

    for (let i = 0; i < 240; i++) {
      const beforeV = new Set(world.vehicles.keys());
      const beforeP = new Set(world.npcManager.pedestrians.map((p) => p.id));
      world.step(1 / 60);

      for (const v of world.vehicles.values()) {
        if (!beforeV.has(v.id) && !initialVehicleIds.has(v.id) && v.isNpc) {
          expect(Math.hypot(v.x - p1.x, v.y - p1.y)).toBeGreaterThan(28);
          expect(Math.hypot(v.x - p2.x, v.y - p2.y)).toBeGreaterThan(28);
        }
      }
      for (const ped of world.npcManager.pedestrians) {
        if (!beforeP.has(ped.id) && !initialPedIds.has(ped.id)) {
          expect(Math.hypot(ped.x - p1.x, ped.y - p1.y)).toBeGreaterThan(28);
          expect(Math.hypot(ped.x - p2.x, ped.y - p2.y)).toBeGreaterThan(28);
        }
      }
    }
  });

  it('プレイヤーに車から降ろされた警察以外のNPCは銃を持たない場合、車を奪い返す行動をとる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const npcCar = world.npcManager.spawnNpcVehicle('sedan', p1.x + 1.5, p1.y, 0, 'civilian');
    npcCar.aiDriver!.isAggressivePersonality = false;

    // プレイヤーが車を強奪
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    expect(p1.vehicleId).toBe(npcCar.id);

    const ejected = world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === npcCar.id);
    expect(ejected).toBeDefined();
    expect(ejected!.weaponId).toBe('fist');

    // プレイヤーは車に乗ったままその場で待機し、NPCが起き上がって車を奪い返すまで進める
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
    }

    // プレイヤーは降ろされ、NPCが車を奪い返して運転手になっていること
    expect(p1.vehicleId).toBeNull();
    expect(npcCar.driverId).toBe(ejected!.id);
    expect(npcCar.isNpc).toBe(true);
  });

  it('プレイヤーに車から降ろされた警察以外のNPCが銃を持っている場合、プレイヤーに発砲する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const npcCar = world.npcManager.spawnNpcVehicle('sedan', p1.x + 1.5, p1.y, 0, 'gang');
    npcCar.gangId = 'yakuza';

    // プレイヤーが車を強奪
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    expect(p1.vehicleId).toBe(npcCar.id);

    const ejected = world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === npcCar.id);
    expect(ejected).toBeDefined();
    expect(ejected!.weaponId).not.toBe('fist');

    // 少し離れて待機すると、NPCが起き上がってプレイヤーに向けて発砲する
    p1.x = npcCar.x + 6;
    npcCar.x = p1.x;
    let shotCount = 0;
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
      shotCount += world.recentShots.filter((s) => s.playerId === ejected!.id).length;
    }

    expect(ejected!.state === 'retaliate' || ejected!.state === 'combat').toBe(true);
    expect(shotCount).toBeGreaterThan(0);
    expect(npcCar.hp).toBeLessThan(npcCar.maxHp);
  });

  it('プレイヤーにパトカーから降ろされた警察NPCは車を取り返すのではなく警察AIとして振る舞う', () => {
    const world = makeWorld(true);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const copCar = world.npcManager.spawnNpcVehicle('police', p1.x + 1.5, p1.y, 0, 'police');

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    expect(p1.vehicleId).toBe(copCar.id);

    const ejected = world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === copCar.id);
    expect(ejected).toBeDefined();
    expect(ejected!.role).toBe('cop');

    for (let i = 0; i < 90; i++) {
      world.step(1 / 60);
    }
    // 警官は奪還ステート(steal_car/reclaim)にならず、arrest/combat/flee等の警察挙動をとる
    expect(ejected!.state).not.toBe('steal_car');
  });

  it('車両は進行方向の目の前にプレイヤーが居る場合はブレーキをかけて止まり、居なくなったら再び進行する', () => {
    const world = makeWorld();
    const { map } = world;
    // 信号なし・右向き (+X) 矢印が連続する見通しの良い道路タイルを探す
    let roadX = 30;
    let roadY = 20;
    for (let ty = 4; ty < map.height - 4; ty++) {
      let found = false;
      for (let tx = 4; tx < map.width - 8; tx++) {
        const i0 = ty * map.width + tx;
        const i1 = ty * map.width + tx + 1;
        const i2 = ty * map.width + tx + 2;
        if (
          map.tiles[i0] === TileType.ROAD &&
          map.tiles[i1] === TileType.ROAD &&
          map.tiles[i2] === TileType.ROAD &&
          map.stopLines[i0] === 0 &&
          map.stopLines[i1] === 0 &&
          map.stopLines[i2] === 0 &&
          (map.roadArrows[i0] & 2) !== 0 // RIGHT
        ) {
          roadX = (tx + 0.5) * map.tileSize;
          roadY = (ty + 0.5) * map.tileSize;
          found = true;
          break;
        }
      }
      if (found) break;
    }

    const p1 = world.addPlayer('p1', 'Alice', false);
    const npc = world.npcManager.spawnNpcVehicle('sedan', roadX, roadY, 0);
    npc.aiControlMode = 'physics';
    npc.vx = 10;
    // 進行方向 (angle=0, +X) の目の前にプレイヤーを配置
    p1.x = roadX + 4.0;
    p1.y = roadY;

    for (let i = 0; i < 90; i++) {
      world.step(1 / 60);
    }
    // ブレーキをかけて停止していること（プレイヤーに衝突・轢過しない）
    expect(npc.braking).toBe(true);
    expect(Math.hypot(npc.vx, npc.vy)).toBeLessThan(0.5);
    expect(npc.x).toBeLessThan(p1.x - 1.0);

    // プレイヤーが目の前から移動して居なくなる
    p1.y = roadY + 20.0;
    const stoppedX = npc.x;
    for (let i = 0; i < 90; i++) {
      world.step(1 / 60);
    }
    // 再び進行を始めること
    expect(npc.braking).toBe(false);
    expect(npc.x).toBeGreaterThan(stoppedX + 1.5);
  });

  it('車両は進行方向の目の前に歩行者NPCが居る場合もブレーキをかけて止まり、居なくなったら再び進行する', () => {
    const world = makeWorld();
    const { map } = world;
    let roadX = 30;
    let roadY = 20;
    for (let ty = 4; ty < map.height - 4; ty++) {
      let found = false;
      for (let tx = 4; tx < map.width - 8; tx++) {
        const i0 = ty * map.width + tx;
        const i1 = ty * map.width + tx + 1;
        const i2 = ty * map.width + tx + 2;
        if (
          map.tiles[i0] === TileType.ROAD &&
          map.tiles[i1] === TileType.ROAD &&
          map.tiles[i2] === TileType.ROAD &&
          map.stopLines[i0] === 0 &&
          map.stopLines[i1] === 0 &&
          map.stopLines[i2] === 0 &&
          (map.roadArrows[i0] & 2) !== 0
        ) {
          roadX = (tx + 0.5) * map.tileSize;
          roadY = (ty + 0.5) * map.tileSize;
          found = true;
          break;
        }
      }
      if (found) break;
    }

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = roadX + 50;
    p1.y = roadY + 50;
    const npc = world.npcManager.spawnNpcVehicle('sedan', roadX, roadY, 0);
    npc.aiControlMode = 'physics';
    npc.vx = 10;

    const ped = world.npcManager.spawnPedestrian('civilian', roadX + 4.0, roadY);
    ped.state = 'wait_crosswalk';
    ped.timer = 10.0;

    for (let i = 0; i < 90; i++) {
      ped.x = roadX + 4.0;
      ped.y = roadY;
      world.step(1 / 60);
    }
    expect(npc.braking).toBe(true);
    expect(Math.hypot(npc.vx, npc.vy)).toBeLessThan(0.5);
    expect(npc.x).toBeLessThan(ped.x - 1.0);

    // 歩行者NPCが居なくなる
    ped.y = roadY + 20.0;
    const stoppedX = npc.x;
    for (let i = 0; i < 90; i++) {
      ped.y = roadY + 20.0;
      world.step(1 / 60);
    }
    expect(npc.braking).toBe(false);
    expect(npc.x).toBeGreaterThan(stoppedX + 1.5);
  });
});
