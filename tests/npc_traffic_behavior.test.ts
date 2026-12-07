// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../src/game/constants';
import { WorldState } from '../src/game/WorldState';
import { InputAction } from '../src/input/InputManager';
import { ROAD_ARROW_LEFT, ROAD_ARROW_RIGHT, TileType } from '../src/map/MapData';
import { findOpenFlatArea } from './helpers/openArea';
import { CROSS_CENTER, crossRoads, gedge, gnode, makeRoadGraphWorld, runWorld } from './helpers/roadGraphWorld';
import { createTestMapProject } from './helpers/testMapProject';

type TestCityMap = WorldState['map'];

/**
 * 北側が歩道に隣接する水平道路タイルの検索
 *
 * 前後 6 タイルにわたり上側が SIDEWALK、自身と下側が ROAD の直線区間にある道路タイル座標を返す。
 * v3 マップの不規則な交差部を避けて直線の水平道路を選ぶため、区間長と下側車線も条件に含める。
 * @param map - 検索対象の CityMap
 * @returns 見つかったタイル座標。存在しない場合は null
 */
function findRoadSouthOfSidewalk(map: TestCityMap): { tx: number; ty: number } | null {
  /**
   * 直線歩道沿い判定
   * @param tx - 中心タイル X
   * @param ty - 中心タイル Y
   * @returns 前後 6 タイルが上側歩道・自身と下側道路の場合 true
   */
  const isStraightEdge = (tx: number, ty: number): boolean => {
    for (let dx = -6; dx <= 6; dx++) {
      const x = tx + dx;
      if (map.tiles[(ty - 1) * map.width + x] !== TileType.SIDEWALK) return false;
      if (map.tiles[ty * map.width + x] !== TileType.ROAD) return false;
      if (map.tiles[(ty + 1) * map.width + x] !== TileType.ROAD) return false;
    }
    return true;
  };
  for (let ty = 4; ty < map.height - 4; ty++) {
    for (let tx = 8; tx < map.width - 8; tx++) {
      if (isStraightEdge(tx, ty)) return { tx, ty };
    }
  }
  return null;
}

/**
 * 新規スポーン車両・歩行者の可視範囲外配置検証
 *
 * 1ステップで新規生成された NPC 車両と歩行者が、指定された2名のプレイヤーから 28m 超離れていることを検証する。
 * テストケース内のネストループを分離して認知的複雑度を抑えるために定義。
 * @param world - 検証対象の WorldState
 * @param initialVehicleIds - 初期車両 ID 集合
 * @param beforeV - ステップ前の車両 ID 集合
 * @param initialPedIds - 初期歩行者 ID 集合
 * @param beforeP - ステップ前の歩行者 ID 集合
 * @param p1 - プレイヤー1座標
 * @param p1.x - プレイヤー1の X 座標
 * @param p1.y - プレイヤー1の Y 座標
 * @param p2 - プレイヤー2座標
 * @param p2.x - プレイヤー2の X 座標
 * @param p2.y - プレイヤー2の Y 座標
 */
function assertStepSpawnsOutsideView(
  world: WorldState,
  initialVehicleIds: Set<string>,
  beforeV: Set<string>,
  initialPedIds: Set<string>,
  beforeP: Set<string>,
  p1: { x: number; y: number },
  p2: { x: number; y: number },
): void {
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

/**
 * 停止線なし・東向き連続道路のワールド座標検索
 *
 * 信号停止線がなく東向き矢印を持つ道路が東へ 10 タイル続き、30m 以内に信号ゾーンが無い開始中心座標を返す。
 * 停止・再発進の検証中に交差点・道路終端・赤信号へ達しないよう、十分な直線区間を確保する。
 * @param map - 検索対象の CityMap
 * @returns 開始タイルのワールド中心座標（見つからない場合はフォールバック座標）
 */
function findClearEastRoadPos(map: TestCityMap): { x: number; y: number } {
  /**
   * 東向き直線区間判定
   * @param tx - 開始タイル X
   * @param ty - 開始タイル Y
   * @returns 東へ 10 タイル停止線なしの東向き道路が続く場合 true
   */
  const isClearEastRun = (tx: number, ty: number): boolean => {
    for (let dx = 0; dx < 10; dx++) {
      const i = ty * map.width + tx + dx;
      if (map.tiles[i] !== TileType.ROAD || map.stopLines[i] !== 0 || (map.roadArrows[i] & 2) === 0) return false;
    }
    return true;
  };
  /**
   * 信号ゾーン離隔判定
   * @param x - ワールド X
   * @param y - ワールド Y
   * @returns 全信号ゾーンから 30m 超離れている場合 true
   */
  const isFarFromSignals = (x: number, y: number): boolean =>
    map.trafficLightZones.every((z) => Math.hypot(z.x - x, z.y - y) > 30);
  for (let ty = 4; ty < map.height - 4; ty++) {
    for (let tx = 4; tx < map.width - 14; tx++) {
      const x = (tx + 0.5) * map.tileSize;
      const y = (ty + 0.5) * map.tileSize;
      if (isClearEastRun(tx, ty) && isFarFromSignals(x, y)) return { x, y };
    }
  }
  return { x: 30, y: 20 };
}

/**
 * テスト用ワールド生成
 *
 * shibuya マップのテスト用 WorldState を生成する。
 * 通常 NPC 車両の交通挙動・車線変更検証で共通の初期環境を用意するために定義。
 * @param copsEnabled - 警察システムを有効にするかどうか（省略時は false）
 * @returns テスト用に初期化された WorldState インスタンス
 */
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
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 4 * 6; by++) {
      for (let bx = 0; bx < 4 * 6; bx++) {
        tileRoles[`${bx},${by}`] = 'park';
      }
    }
    const project = createTestMapProject({ chunksX: 4, chunksY: 4, tileRoles });
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 50000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 6,
      },
      { project },
    );
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 120;
    p1.y = 120;
    // 平坦な検証用マップ上に2台を直列配置（前方の車両は停止中、追突せず検知距離内に入る位置）
    world.spawnVehicle('sedan', 100, 100, 0);
    const follower = world.npcManager.spawnNpcVehicle('compact', 94.8, 100, 0);
    follower.vx = 5;

    for (let i = 0; i < 45; i++) world.step(1 / 60);
    expect(follower.honking).toBe(true);
    expect(Math.hypot(follower.vx, follower.vy)).toBeLessThan(3.0);
    expect(p1.alive).toBe(true);
  });

  it('サイレン吹鳴中の車両が接近すると通常NPCは減速・退避停車する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const npc = world.npcManager.spawnNpcVehicle('sedan', 230, 220, 0);
    npc.vx = 14;

    const sirenCar = world.spawnVehicle('police', 220, 220, 0);
    sirenCar.driverId = p1.id;
    p1.vehicleId = sirenCar.id;
    p1.x = sirenCar.x;
    p1.y = sirenCar.y;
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
    npc.hp = 0; // 耐久度 0 で炎上 (visual_update_daytime_tokyo_spec §8.4)
    world.step(1 / 60);

    expect(npc.isBurning).toBe(true);
    expect(npc.driverId).toBeNull();
    const evacuatedPed = world.npcManager.pedestrians.find(
      (ped) => ped.id === `driver_${npc.id}` || ped.state === 'flee',
    );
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
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('w', 40, 100), gnode('e', 160, 100)],
      edges: [gedge('w', 'e', 'R2_2L')],
    });
    const spot = { x: 80, y: 100 };
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x + 25;
    p1.y = spot.y + 25;
    const startY = spot.y;
    // 前方と左側を停止車両で塞ぎ、右側 (y > startY) を開けておく
    world.spawnVehicle('sedan', spot.x + 4.5, startY, 0);
    world.spawnVehicle('sedan', spot.x + 2.0, startY - 3.0, 0);
    const npc = world.npcManager.spawnNpcVehicle('compact', spot.x, startY, 0);
    npc.vx = 8;

    // 0.5秒時点ではクラクションを鳴らして待機
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(npc.honking).toBe(true);

    // さらに3秒進めると、開いている右側 (y > startY) へ迂回して前方車両をやり過ごす
    for (let i = 0; i < 180; i++) world.step(1 / 60);
    expect(npc.y).toBeGreaterThan(startY + 1.2);
    expect(npc.x).toBeGreaterThan(spot.x + 4.5);
  });

  it('前方も左右も塞がれている場合、NPC乗車車両はバックして進行方向を切り替える', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 60), gnode('B', 360, 60)],
      edges: [gedge('ab', 'A', 'B')],
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 245;
    p1.y = 245;
    const startX = 200;
    const startY = 200;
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
    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 3,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    })!;
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x + 25;
    p1.y = spot.y;
    p1.wantedLevel = 1;

    // パトカーの前方と右側を塞ぎ、左側 (y < spot.y) を開ける
    world.spawnVehicle('truck', spot.x + 4.5, spot.y, 0);
    world.spawnVehicle('truck', spot.x + 2.0, spot.y + 3.0, 0);
    const copCar = world.npcManager.spawnNpcVehicle('police', spot.x, spot.y, 0, 'police');
    copCar.isPoliceNpc = true;
    copCar.policeTargetId = p1.id;
    copCar.aiDriver!.targetEntityId = p1.id;

    let minY = spot.y;
    for (let i = 0; i < 150; i++) {
      world.step(1 / 60);
      if (copCar.y < minY) minY = copCar.y;
    }

    // 開いている左側へ迂回しつつ前方へ進んでいること
    expect(minY).toBeLessThan(spot.y - 1.2);
    expect(copCar.x).toBeGreaterThan(spot.x + 4.5);
  });

  it('迂回やバックして進行方向を切り替えた後は近くの道路を走るように方向を調整する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const map = world.map;

    // 水平道路タイル（y方向中央付近）を探し、その1タイル上（歩道）に車両が逸れた想定とバック直後を検証
    const roadTile = findRoadSouthOfSidewalk(map);
    expect(roadTile).not.toBeNull();
    const roadTx = roadTile!.tx;
    const roadTy = roadTile!.ty;

    const roadX = (roadTx + 0.5) * map.tileSize;
    const roadY = (roadTy + 0.5) * map.tileSize;
    p1.x = roadX + 20;
    p1.y = roadY + 20;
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
      assertStepSpawnsOutsideView(world, initialVehicleIds, beforeV, initialPedIds, beforeP, p1, p2);
    }
  });

  it('プレイヤーに車から降ろされた警察以外のNPCは銃を持たない場合、車を奪い返す行動をとる', () => {
    const world = makeWorld();
    // 周囲の歩行者（カーシーフ等）が先に車を奪わないよう、NPC の発生を止めて既存 NPC を除く
    for (const z of world.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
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
    for (let i = 0; i < 300; i++) {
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
    const npcCar = world.npcManager.spawnNpcVehicle('sedan', p1.x + 1.5, p1.y, 0, 'hansya');
    npcCar.hansyaId = 'yakuza';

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
    for (let i = 0; i < 300; i++) {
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
    world.vehicles.clear();
    const { x: roadX, y: roadY } = findClearEastRoadPos(world.map);

    const p1 = world.addPlayer('p1', 'Alice', false);
    const npc = world.npcManager.spawnNpcVehicle('sedan', roadX, roadY, 0);
    npc.aiControlMode = 'physics';
    npc.vx = 10;
    npc.z = world.getGroundElevationAt(npc.x, npc.y);
    // 進行方向 (angle=0, +X) の目の前にプレイヤーを配置
    p1.x = roadX + 4.0;
    p1.y = roadY;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);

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
    const { x: roadX, y: roadY } = findClearEastRoadPos(world.map);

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

  it('通常交通の巡回パトカーは車線ネットワークが無い場合はスポーンしない', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const roadPos = findClearEastRoadPos(world.map);
    p1.x = roadPos.x;
    p1.y = roadPos.y;

    for (const z of world.map.mapZones) {
      z.car_density = 1000;
      z.good_car_ratio = 0;
      z.bad_car_ratio = 0;
      z.police_car_ratio = 1000;
      z.hansya_car_ratio = 0;
    }
    (world as { laneNetwork: typeof world.laneNetwork }).laneNetwork = null;

    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
    }
    const policeCars = Array.from(world.vehicles.values()).filter((v) => v.category === 'police');
    expect(policeCars).toHaveLength(0);
    expect(world.vehicles.size).toBeGreaterThan(0);
  });

  it('宣伝トラック (adtruck) は既存車両から200m未満にはスポーンせず、MAP全体で最大2台まで', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const roadPos = findClearEastRoadPos(world.map);
    p1.x = roadPos.x;
    p1.y = roadPos.y;

    for (const z of world.map.mapZones) {
      z.car_density = 1000;
      z.good_car_ratio = 0;
      z.bad_car_ratio = 1000;
      z.police_car_ratio = 0;
      z.hansya_car_ratio = 0;
    }

    // プレイヤー付近に adtruck を1台配置（スポーン範囲72m以内なので、周囲はすべて200m未満になる）
    const ad1 = world.spawnVehicle('adtruck', p1.x, p1.y, 0);
    for (let i = 0; i < 240; i++) {
      world.step(1 / 60);
    }
    const adtrucksNear = Array.from(world.vehicles.values()).filter((v) => v.category === 'adtruck' && !v.exploded);
    expect(adtrucksNear).toHaveLength(1);

    // 1台目を300m以上離れた場所へ移動し、2台目も遠方に配置（MAP全体で2台）
    ad1.x = p1.x + 300;
    ad1.y = p1.y + 300;
    world.spawnVehicle('adtruck', p1.x + 350, p1.y + 350, 0);

    for (let i = 0; i < 240; i++) {
      world.step(1 / 60);
    }
    const adtrucksTotal = Array.from(world.vehicles.values()).filter((v) => v.category === 'adtruck' && !v.exploded);
    expect(adtrucksTotal).toHaveLength(2);
  });
});

describe('npc_vehicle_ai_spec.md §3: 通常NPC車両の乗車車両後方待機と左側レーン優先・追い越し制限', () => {
  /**
   * 連続8タイルの片側2車線東向き道路判定
   *
   * 指定した (tx, ty) を起点に東方向8タイルが同方向2車線条件を満たすか判定する。
   * `findTwoLaneEastRoad` 内の多重ループを分離して認知的複雑度を抑えるために定義。
   * @param map - 判定対象の CityMap
   * @param tx - 開始タイル X 座標
   * @param ty - 左側車線のタイル Y 座標
   * @returns 条件を満たす場合 true
   */
  function isTwoLaneEastSegment(map: TestCityMap, tx: number, ty: number): boolean {
    for (let dx = 0; dx < 8; dx++) {
      const iAbove = (ty - 1) * map.width + (tx + dx);
      const iLeft = ty * map.width + (tx + dx);
      const iRight = (ty + 1) * map.width + (tx + dx);
      const isLeftSame =
        map.tiles[iLeft] === TileType.ROAD &&
        map.stopLines[iLeft] === 0 &&
        (!map.medianTiles || map.medianTiles[iLeft] === 0) &&
        (map.roadArrows[iLeft] & ROAD_ARROW_RIGHT) !== 0 &&
        (map.roadArrows[iLeft] & ROAD_ARROW_LEFT) === 0;
      const isRightSame =
        map.tiles[iRight] === TileType.ROAD &&
        map.stopLines[iRight] === 0 &&
        (!map.medianTiles || map.medianTiles[iRight] === 0) &&
        (map.roadArrows[iRight] & ROAD_ARROW_RIGHT) !== 0 &&
        (map.roadArrows[iRight] & ROAD_ARROW_LEFT) === 0;
      const isAboveNotRight = map.tiles[iAbove] !== TileType.ROAD || (map.roadArrows[iAbove] & ROAD_ARROW_RIGHT) === 0;
      if (!isLeftSame || !isRightSame || !isAboveNotRight) {
        return false;
      }
    }
    return true;
  }

  /**
   * 片側2車線東向き道路区間の検索
   *
   * 連続して east 方向 (ROAD_ARROW_RIGHT) に走行可能な片側2車線（同方向2タイル幅）区間を探す。
   * テストケース内の車線追従・追い越し検証の開始位置を取得するために定義。
   * @param world - 検索対象の WorldState インスタンス
   * @returns 見つかった区間の開始 X 座標と左右車線タイル Y 座標。存在しない場合は null
   */
  function findTwoLaneEastRoad(world: WorldState): { x: number; leftTy: number; rightTy: number } | null {
    const map = world.map;
    for (let ty = 3; ty < map.height - 5; ty++) {
      for (let tx = 6; tx < map.width - 12; tx++) {
        if (isTwoLaneEastSegment(map, tx, ty)) {
          return { x: (tx + 1.5) * map.tileSize, leftTy: ty, rightTy: ty + 1 };
        }
      }
    }
    return null;
  }

  it('前方にNPCが乗っている車両がある場合、通常NPC車両は横が空いていても迂回せず後ろで待機する', () => {
    const world = makeWorld();
    const road = findTwoLaneEastRoad(world);
    expect(road).not.toBeNull();
    const ts = world.map.tileSize;
    const laneY = (road!.leftTy + 0.5) * ts;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = road!.x + 60;
    p1.y = laneY + 60;

    // 前方にNPC乗車車両を配置（信号待ち・渋滞等で停止中を想定）
    const frontNpc = world.npcManager.spawnNpcVehicle('sedan', road!.x + 5.5, laneY, 0);
    const follower = world.npcManager.spawnNpcVehicle('compact', road!.x, laneY, 0);
    follower.vx = 8;

    for (let i = 0; i < 150; i++) {
      // 前方車両を停止状態に保つ
      frontNpc.vx = 0;
      frontNpc.vy = 0;
      frontNpc.x = road!.x + 5.5;
      frontNpc.y = laneY;
      world.step(1 / 60);
    }

    // 迂回せず同じレーン上で前方車両の後ろに停車して待機していること
    expect(follower.x).toBeLessThan(frontNpc.x - 1.5);
    expect(Math.abs(follower.y - laneY)).toBeLessThan(1.0);
    expect(Math.hypot(follower.vx, follower.vy)).toBeLessThan(1.0);
  });

  it('前方にプレイヤーが乗っている車両がある場合、通常NPC車両は横が空いていても迂回せず後ろで待機する', () => {
    const world = makeWorld();
    const road = findTwoLaneEastRoad(world);
    expect(road).not.toBeNull();
    const ts = world.map.tileSize;
    const laneY = (road!.leftTy + 0.5) * ts;

    const p1 = world.addPlayer('p1', 'Alice', false);
    const playerCar = world.spawnVehicle('sedan', road!.x + 5.5, laneY, 0);
    playerCar.driverId = p1.id;
    p1.vehicleId = playerCar.id;
    p1.x = playerCar.x;
    p1.y = playerCar.y;

    const follower = world.npcManager.spawnNpcVehicle('compact', road!.x, laneY, 0);
    follower.vx = 8;

    for (let i = 0; i < 150; i++) {
      world.step(1 / 60);
    }

    // 迂回せず後ろで停車待機していること
    expect(follower.x).toBeLessThan(playerCar.x - 1.5);
    expect(Math.abs(follower.y - laneY)).toBeLessThan(1.0);
    expect(Math.hypot(follower.vx, follower.vy)).toBeLessThan(1.0);
  });

  it('通常NPC車両は道路の一番左レーンを優先利用し、右隣の同方向レーンに居る場合は左レーンへ移動する', () => {
    // 車線の位置は車線ネットワーク（左側通行。npc_vehicle_ai_spec.md §7）で決まる
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const npc = world.npcManager.spawnNpcVehicle('sedan', CROSS_CENTER - 130, CROSS_CENTER - 1.625, 0);
    if (npc.aiDriver) npc.aiDriver.preferRightLane = false;
    runWorld(world, 4);
    // 東向き 0 番 (左) 車線 = 道路の北側 4.7m
    expect(Math.abs(npc.y - (CROSS_CENTER - 4.7))).toBeLessThan(0.4);
  });

  it('一番左レーン前方に無人車両がある場合、1つ横の同方向レーンを使って追い越し、反対車線には出ない', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B', { roadProfile: 'R2_4L' })],
    });
    // R2_4L (中心 y = 200) の東向き左車線 (一番北側)・反対車線境界 (y = 200)
    const eastLeftLane = Array.from(world.laneNetwork?.paths.values() ?? []).find(
      (l) => l.kind === 'lane' && l.laneIndex === 0 && l.points.length >= 2 && l.points[1][0] > l.points[0][0],
    );
    const leftLaneY = eastLeftLane ? eastLeftLane.points[0][1] : 200 - 4.35;
    const rightLaneMaxY = 200;
    const startX = 120;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = startX + 60;
    p1.y = leftLaneY + 60;

    // 一番左レーンの前方に無人車両（駐車・放置車両）を配置
    const parked = world.spawnVehicle('sedan', startX + 6.0, leftLaneY, 0);
    const npc = world.npcManager.spawnNpcVehicle('compact', startX, leftLaneY, 0);
    npc.vx = 8;

    let maxY = leftLaneY;
    for (let i = 0; i < 240; i++) {
      world.step(1 / 60);
      if (npc.y > maxY) maxY = npc.y;
    }

    // 右隣の同方向レーン (y > leftLaneY) を使って追い越していること
    expect(maxY).toBeGreaterThan(leftLaneY + 1.2);
    // 反対車線 (rightLaneMaxY 以南) には出ていないこと
    expect(maxY).toBeLessThan(rightLaneMaxY);
    expect(npc.x).toBeGreaterThan(parked.x + 2.0);
  });

  it('片側1車線道路で前方に無人車両がある場合、反対車線には出ずに切り返しを行う', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B', { roadProfile: 'R1_2L' })],
    });
    // 東向きの車線 = 道路の北側 1.45m（反対車線は中心線 y = 200 より南）
    const laneY = 200 - 1.45;
    world.spawnVehicle('truck', 105, laneY, 0);
    const npc = world.npcManager.spawnNpcVehicle('sedan', 90, laneY, 0);
    npc.vx = 8;
    let minX = npc.x;
    let maxX = npc.x;
    let maxY = laneY;
    let maxAngleChange = 0;
    runWorld(world, 6, () => {
      minX = Math.min(minX, npc.x);
      maxX = Math.max(maxX, npc.x);
      maxY = Math.max(maxY, npc.y);
      maxAngleChange = Math.max(maxAngleChange, Math.abs(Math.atan2(Math.sin(npc.angle), Math.cos(npc.angle))));
    });
    // 反対車線側にはみ出さず、停車位置からバックして進行方向を切り替えていること
    expect(maxY).toBeLessThan(200 + 0.2);
    expect(minX).toBeLessThan(maxX - 0.8);
    expect(maxAngleChange).toBeGreaterThan(0.3);
  });

  it('前方に進行方向が逆のNPC乗車車両がある場合、通常NPC車両は待機せず右側から回避する', () => {
    const world = makeWorld();
    const road = findTwoLaneEastRoad(world);
    expect(road).not.toBeNull();
    const ts = world.map.tileSize;
    const laneY = (road!.leftTy + 0.5) * ts;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = road!.x + 60;
    p1.y = laneY + 60;

    // 進行方向が逆（西向き: Math.PI）のNPC乗車車両を前方に配置
    const oncomingNpc = world.npcManager.spawnNpcVehicle('sedan', road!.x + 6.0, laneY, Math.PI);
    const npc = world.npcManager.spawnNpcVehicle('compact', road!.x, laneY, 0);
    npc.vx = 8;

    let maxY = laneY;
    for (let i = 0; i < 180; i++) {
      oncomingNpc.vx = 0;
      oncomingNpc.vy = 0;
      oncomingNpc.x = road!.x + 6.0;
      oncomingNpc.y = laneY;
      oncomingNpc.angle = Math.PI;
      world.step(1 / 60);
      if (npc.y > maxY) maxY = npc.y;
    }

    // 進行方向に対して右側 (y > laneY) から回避して通り過ぎること
    expect(maxY).toBeGreaterThan(laneY + 1.2);
    expect(npc.x).toBeGreaterThan(oncomingNpc.x + 1.0);
  });

  it('前方に進行方向が逆のプレイヤー乗車車両がある場合、通常NPC車両は待機せず右側から回避する', () => {
    const world = makeWorld();
    const road = findTwoLaneEastRoad(world);
    expect(road).not.toBeNull();
    const ts = world.map.tileSize;
    const laneY = (road!.leftTy + 0.5) * ts;

    const p1 = world.addPlayer('p1', 'Alice', false);
    const playerCar = world.spawnVehicle('sedan', road!.x + 6.0, laneY, Math.PI);
    playerCar.driverId = p1.id;
    p1.vehicleId = playerCar.id;
    p1.x = playerCar.x;
    p1.y = playerCar.y;

    const npc = world.npcManager.spawnNpcVehicle('compact', road!.x, laneY, 0);
    npc.vx = 8;

    let maxY = laneY;
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
      if (npc.y > maxY) maxY = npc.y;
    }

    // 進行方向に対して右側 (y > laneY) から回避して通り過ぎること
    expect(maxY).toBeGreaterThan(laneY + 1.2);
    expect(npc.x).toBeGreaterThan(playerCar.x + 1.0);
  });

  it('直線道路に沿って走行するNPC車両がステアリングのオーバーシュートで左右に振動・ブレない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    // 少し角度がズレた状態で 0 番車線を直進開始
    const npc = world.npcManager.spawnNpcVehicle('sedan', CROSS_CENTER - 130, CROSS_CENTER - 4.7, 0.05);
    if (npc.aiDriver) npc.aiDriver.preferRightLane = false;
    npc.vx = 10;
    let prevDelta = 0;
    let signFlips = 0;
    let prevAngle = npc.angle;
    for (let i = 0; i < 90; i++) {
      world.step(1 / 60);
      const delta = npc.angle - prevAngle;
      if (Math.abs(delta) > 0.002 && Math.abs(prevDelta) > 0.002 && delta * prevDelta < 0) signFlips += 1;
      prevDelta = delta;
      prevAngle = npc.angle;
    }
    // オーバーシュートによる振動（符号反転の繰り返し）が起きず、目標角 0 付近に収束すること
    expect(signFlips).toBeLessThanOrEqual(1);
    expect(Math.abs(npc.angle)).toBeLessThan(0.01);
  });
});
