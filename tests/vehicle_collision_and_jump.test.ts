import { describe, expect, it } from 'vitest';
import { VEHICLES, type VehicleCategory } from '../src/game-app/game/constants';
import { computeVehicleObbContact, WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import { TileType } from '../src/map/MapData';
import { findOpenFlatArea } from './helpers/openArea';
import { gedge, gnode, makeRoadGraphWorld } from './helpers/roadGraphWorld';
import { createMinimalTestWorld } from './helpers/testMapProject';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * 車両衝突・ジャンプ挙動の検証で共通の初期環境を用意するために定義。
 * @returns テスト用に初期化された WorldState インスタンス
 */
function createTestWorld() {
  return createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
}

describe('車両高さ・ジャンプ・すり抜け防止・速度角度依存ダメージ仕様', () => {
  it('プレイヤーのジャンプ最高高度は全車両の高さ(heightMeters)より高い', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);

    // 全車種が heightMeters を持つこと
    const categories = Object.keys(VEHICLES) as VehicleCategory[];
    const maxVehicleHeight = Math.max(...categories.map((c) => VEHICLES[c].heightMeters));
    expect(maxVehicleHeight).toBeGreaterThan(1.4);

    // ジャンプ実行（step を呼んでジャンプ開始を処理させてからキーを離す）
    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.JUMP_HANDBRAKE,
    });
    world.step(1 / 60);

    let maxZ = p1.z;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', {
        seq: i + 2,
        moveX: 0,
        moveY: 0,
        aimAngle: 0,
        actions: 0,
      });
      world.step(1 / 60);
      if (p1.z > maxZ) maxZ = p1.z;
    }

    expect(maxZ).toBeGreaterThan(maxVehicleHeight);
    expect(maxZ).toBeGreaterThanOrEqual(3.2);
  });

  it('プレイヤーは停止中の車両をすり抜けられず、車両より高くジャンプすれば飛び越えられる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x + 3.0, p1.y, Math.PI / 2); // 横向きに停車
    const spec = VEHICLES.sedan;
    const halfW = spec.widthMeters * 0.5;

    // 徒歩で停止中の車両に向かって直進し続けても、車体内部へすり抜けない
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', {
        seq: i + 1,
        moveX: 1,
        moveY: 0,
        aimAngle: 0,
        actions: 0,
      });
      world.step(1 / 60);
    }
    expect(p1.x).toBeLessThanOrEqual(car.x - halfW);

    // 一度車の手前に離れて助走ジャンプで飛び越える
    p1.x = car.x - 2.0;
    p1.y = car.y;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    p1.vz = 0;

    world.applyInput('p1', {
      seq: 100,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.JUMP_HANDBRAKE,
    });
    world.step(1 / 60);
    for (let i = 0; i < 75; i++) {
      world.applyInput('p1', {
        seq: 101 + i,
        moveX: 1,
        moveY: 0,
        aimAngle: 0,
        actions: 0,
      });
      world.step(1 / 60);
    }
    expect(p1.x).toBeGreaterThan(car.x + halfW);
  });

  it('NPC(歩行者・追跡AI)も停止中の車両をすり抜けることはできない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x + 3.0, p1.y, Math.PI / 2);
    const halfW = VEHICLES.sedan.widthMeters * 0.5;

    // 車両の反対側にプレイヤーを置き、反対側に近接追跡NPCを配置して突進させる
    p1.x = car.x + 2.5;
    p1.y = car.y;
    const ped = world.npcManager.spawnPedestrian('cop', car.x - 1.5, car.y);
    ped.state = 'arrest';
    ped.targetId = p1.id;

    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }

    // 車両をすり抜けてプレイヤー側へ到達していないこと（迂回中であっても車体内部へは侵入しない）
    expect(ped.x).toBeLessThan(car.x + halfW);
    expect(computeVehicleObbContact(ped.x, ped.y, 0.3, car).surfaceDist).toBeGreaterThanOrEqual(-0.05);
  });

  it('車両の移動速度と衝突角度に応じてプレイヤーへのダメージが変化し、静止・非進行方向はダメージ0になる', () => {
    // 1. 静止中の車に接触してもダメージ0
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x + 1.5, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 0;
      car.vy = 0;

      world.applyInput('p1', { seq: 1, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      for (let i = 0; i < 15; i++) world.step(1 / 60);
      expect(p1.hp).toBe(100);
    }

    // 2. 進行していない方向（車が右へ前進中に、車の後方に接触）はダメージ0
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x + 2.3, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 18;
      car.vy = 0;

      world.step(1 / 60);
      expect(p1.hp).toBe(100);
    }

    // 3. 低速正面衝突 vs 高速正面衝突（高速のほうが大ダメージ）
    let lowSpeedDamage: number;
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x - 2.3, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 6;
      car.vy = 0;

      for (let i = 0; i < 5; i++) world.step(1 / 60);
      lowSpeedDamage = 100 - p1.hp;
      expect(lowSpeedDamage).toBeGreaterThan(0);
      expect(lowSpeedDamage).toBeLessThan(100); // 低速では即死しない
    }

    let highSpeedDamage: number;
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x - 2.4, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 20;
      car.vy = 0;

      for (let i = 0; i < 3; i++) world.step(1 / 60);
      highSpeedDamage = 100 - p1.hp;
      expect(highSpeedDamage).toBeGreaterThan(lowSpeedDamage);
      expect(p1.alive).toBe(false); // 高速正面衝突は即死級
    }

    // 4. 同じ中高速(14 m/s)でも、正面衝突のほうが斜め衝突よりダメージが大きい
    let headOnDmg: number;
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x - 2.3, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 14;
      car.vy = 0;
      world.step(1 / 60);
      headOnDmg = 100 - p1.hp;
    }

    let obliqueDmg: number;
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      // 車は +X 方向へ 14 m/s で進みつつ、前方斜め角に当てる
      const car = world.spawnVehicle('sedan', p1.x - 2.55, p1.y - 1.05, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 14;
      car.vy = 0;
      world.step(1 / 60);
      obliqueDmg = 100 - p1.hp;
    }

    expect(headOnDmg).toBeGreaterThan(obliqueDmg);
    expect(obliqueDmg).toBeGreaterThan(0);
  });

  it('歩行者NPCに対しても速度・衝突角度に応じたダメージとなり、気絶中は即死する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Driver', false);
    const roadX = p1.x;
    const roadY = p1.y;
    const car = world.spawnVehicle('sedan', roadX, roadY, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    // 進行方向と逆側（後方）のNPCにはダメージなし
    const pedBehind = world.npcManager.spawnPedestrian('civilian', car.x - 2.3, car.y);
    car.vx = 15;
    car.vy = 0;
    world.step(1 / 60);
    expect(pedBehind.alive).toBe(true);
    expect(pedBehind.downed).toBe(false);
    expect(pedBehind.hp).toBe(pedBehind.maxHp);

    // 低速正面接触では即死せずHP減少（軽傷）
    const pedLow = world.npcManager.spawnPedestrian('civilian', car.x + 2.3, car.y);
    car.vx = 5;
    car.vy = 0;
    world.step(1 / 60);
    expect(pedLow.hp).toBeLessThan(pedLow.maxHp);
    expect(pedLow.downed).toBe(false);

    // 気絶(downed)中のNPCは低速衝突でも即死する
    const pedStunned = world.npcManager.spawnPedestrian('civilian', car.x + 2.3, car.y);
    pedStunned.downed = true;
    pedStunned.hp = 50;
    car.vx = 5;
    car.vy = 0;
    world.step(1 / 60);
    expect(pedStunned.hp).toBe(0);
  });
});

/**
 * 左側に余白のある建物タイルの検索
 *
 * 西側 2 タイルが建物ではない BUILDING タイルの座標を探索して返す。
 * 車両の壁面衝突テストで進入スペースを確保するために定義。
 * @param world - 検索対象の WorldState インスタンス
 * @returns 見つかった建物タイルの座標 (tx, ty)
 */
function findBuildingWithLeftClearance(world: WorldState): { tx: number; ty: number } {
  const { width, height, tiles } = world.map;
  for (let ty = 3; ty < height - 3; ty++) {
    for (let tx = 3; tx < width - 3; tx++) {
      const cur = tiles[ty * width + tx];
      const left1 = tiles[ty * width + (tx - 1)];
      const left2 = tiles[ty * width + (tx - 2)];
      if (cur === TileType.BUILDING && left1 !== TileType.BUILDING && left2 !== TileType.BUILDING) {
        return { tx, ty };
      }
    }
  }
  throw new Error('Building with left clearance not found');
}

/**
 * 車両 OBB 四隅座標の算出
 *
 * 指定された車両の位置・角度・カテゴリから、わずかに内側に寄せた OBB の 4 頂点座標を算出する。
 * 建物タイル内部へのめり込みが発生していないかテストで検証するために定義。
 * @param car - 車両の位置・角度・カテゴリ情報
 * @param car.x - 車両の X 座標
 * @param car.y - 車両の Y 座標
 * @param car.angle - 車両の向き（ラジアン）
 * @param car.category - 車両カテゴリ
 * @returns 4 頂点の [x, y] 座標配列
 */
function getVehicleObbCorners(car: { x: number; y: number; angle: number; category: VehicleCategory }) {
  const spec = VEHICLES[car.category];
  const halfL = spec.lengthMeters * 0.5;
  const halfW = spec.widthMeters * 0.5;
  const cos = Math.cos(car.angle);
  const sin = Math.sin(car.angle);
  const corners: Array<[number, number]> = [];
  for (const lx of [-halfL + 0.05, halfL - 0.05]) {
    for (const ly of [-halfW + 0.05, halfW - 0.05]) {
      corners.push([car.x + lx * cos - ly * sin, car.y + lx * sin + ly * cos]);
    }
  }
  return corners;
}

describe('車両と建物の衝突・めり込み・スタック防止仕様', () => {
  it('高速・斜めで建物に衝突しても車体OBBが建物タイル内部に入り込まない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const { tx, ty } = findBuildingWithLeftClearance(world);
    const ts = world.map.tileSize;
    const wallLeftEdge = tx * ts;
    const p1 = world.addPlayer('p1', 'Driver', false);

    // 建物左壁の手前からスポーツカーで斜め45度・高速で突っ込む（大きめdtも含む）
    const car = world.spawnVehicle('sports', wallLeftEdge - 4.0, (ty + 0.5) * ts, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 34;
    car.vy = 10;

    for (let i = 0; i < 20; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 20); // 20fps相当の大きめdtでもトンネリング・めり込みしないこと
    }

    expect(world.getTileAtWorld(car.x, car.y)).not.toBe(TileType.BUILDING);
    for (const [cx, cy] of getVehicleObbCorners(car)) {
      expect(world.getTileAtWorld(cx, cy)).not.toBe(TileType.BUILDING);
    }
  });

  it('建物際で他車に衝突して押し出されても建物内部に押し込まれずスタックしない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const { tx, ty } = findBuildingWithLeftClearance(world);
    const ts = world.map.tileSize;
    const centerY = (ty + 0.5) * ts;
    const centerX = (tx + 0.5) * ts;
    const hitBox = world.map.buildingBoxes?.find(
      (b) => centerY >= b.minY && centerY <= b.maxY && centerX >= b.minX && centerX <= b.maxX,
    );
    const wallLeftEdge = hitBox ? hitBox.minX : tx * ts;
    const p1 = world.addPlayer('p1', 'Driver', false);

    // 建物左壁のすぐ横に車を配置し、左側から別の車を高速でぶつける
    const car = world.spawnVehicle('sedan', wallLeftEdge - 1.5, centerY, Math.PI / 2);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    const rammer = world.spawnVehicle('truck', wallLeftEdge - 3.6, centerY, 0);
    rammer.vx = 20;

    for (let i = 0; i < 10; i++) {
      world.step(1 / 60);
    }

    // 建物タイルに入り込んでいないこと
    expect(world.getTileAtWorld(car.x, car.y)).not.toBe(TileType.BUILDING);
    for (const [cx, cy] of getVehicleObbCorners(car)) {
      expect(world.getTileAtWorld(cx, cy)).not.toBe(TileType.BUILDING);
    }

    // 左へ（建物から離れる方向へ）アクセル/バック操作したときにスタックせず脱出できること
    const startX = car.x;
    for (let i = 0; i < 60; i++) {
      // 上向き(PI/2)なので右折(moveX=1)や後退(moveY=1)で壁から離れられるはず
      world.applyInput('p1', { seq: 100 + i, moveX: -1, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(Math.hypot(car.x - startX, 0)).toBeGreaterThan(0.5);
  });

  it('車体の一部が建物にめり込んだ状態になってもスタックせず外へ押し出されて走行可能', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const { tx, ty } = findBuildingWithLeftClearance(world);
    const ts = world.map.tileSize;
    const wallLeftEdge = tx * ts;
    const p1 = world.addPlayer('p1', 'Driver', false);

    // 建物境界を跨いで半分めり込んだ状態を作る
    const car = world.spawnVehicle('sedan', wallLeftEdge - 0.5, (ty + 0.5) * ts, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    // 後退入力で建物から離れる方向に移動できること
    for (let i = 0; i < 30; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    expect(world.getTileAtWorld(car.x, car.y)).not.toBe(TileType.BUILDING);
    for (const [cx, cy] of getVehicleObbCorners(car)) {
      expect(world.getTileAtWorld(cx, cy)).not.toBe(TileType.BUILDING);
    }
    expect(car.x).toBeLessThan(wallLeftEdge - VEHICLES.sedan.lengthMeters * 0.5 + 0.1);
  });
});

describe('車両同士の衝突角度に合わせた反作用押し出し仕様', () => {
  it('斜めに配置された車両へ衝突すると、OBBの衝突角度に合わせた法線方向へ反作用で押し出される', () => {
    const world = createTestWorld();
    world.vehicles.clear();
    const area = findOpenFlatArea(world, {
      halfWidthTiles: 2,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD, TileType.PARK, TileType.SIDEWALK],
    });
    expect(area).not.toBeNull();
    if (!area) return;
    const ox = area.x;
    const oy = area.y;

    // 斜め45度 (Math.PI / 4) を向いて停止している車両Bの側面に対して、車両Aを東向き(angle=0)で衝突させる
    const b = world.spawnVehicle('sedan', ox, oy, Math.PI / 4);
    const a = world.spawnVehicle('sedan', ox - 3.5, oy, 0);
    a.vx = 16;
    a.vy = 0;

    for (let i = 0; i < 10; i++) {
      world.step(1 / 60);
    }

    // Bの側面法線は (cos(-PI/4), sin(-PI/4)) = (+0.707, -0.707) 側を向いているため、
    // Bは +X だけでなく衝突角度に応じた -Y 方向にも押し出され、Aも反対の法線成分 (+Y側) へ弾かれる
    expect(b.x).toBeGreaterThan(ox + 0.2);
    expect(b.y).toBeLessThan(oy - 0.15);
    expect(a.vy).toBeGreaterThan(0.3);
  });

  it('NPC車両に低速〜中速で衝突した場合も、反作用による押し出し速度が消されず押し出される方向に動く', () => {
    const world = createTestWorld();
    world.vehicles.clear();
    const area = findOpenFlatArea(world, {
      halfWidthTiles: 2,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD, TileType.PARK, TileType.SIDEWALK],
    });
    expect(area).not.toBeNull();
    if (!area) return;
    const ox = area.x;
    const oy = area.y;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = ox;
    p1.y = oy + 35;

    // 北向きで停止（または低速）しているNPC車両に、重いトラックが東向きで衝突する
    const npcTarget = world.npcManager.spawnNpcVehicle('compact', ox, oy, -Math.PI / 2);
    npcTarget.vx = 0;
    npcTarget.vy = 0;
    const startX = npcTarget.x;

    const rammer = world.spawnVehicle('truck', ox - 3.8, oy, 0);
    rammer.vx = 10;
    rammer.vy = 0;

    for (let i = 0; i < 12; i++) {
      world.step(1 / 60);
    }

    // 衝突の反作用で東方向(+X)へ押し出されていること
    expect(npcTarget.x).toBeGreaterThan(startX + 0.6);
  });
});

describe('車両同士の2D OBB力積衝突と異方性摩擦減衰仕様', () => {
  it('完全正面衝突では回転(omega)が生じず、逆向きに短く跳ね返ったあと減速して踏みとどまる', () => {
    const world = createTestWorld();
    world.vehicles.clear();

    const a = world.spawnVehicle('sedan', 46, 50, 0);
    const b = world.spawnVehicle('sedan', 54, 50, Math.PI);
    a.vx = 18;
    a.vy = 0;
    b.vx = -18;
    b.vy = 0;

    let collided = false;
    let reboundVxA = 0;
    let reboundVxB = 0;
    for (let i = 0; i < 30; i++) {
      world.step(1 / 60);
      if (!collided && a.vx < 0 && b.vx > 0) {
        collided = true;
        reboundVxA = a.vx;
        reboundVxB = b.vx;
      }
    }

    expect(collided).toBe(true);
    // 反発係数 e ≈ 0.40 相当で、初速 18 m/s に対し跳ね返り初速は約 -7.2 m/s 付近（ピンボールのように弾け飛ばない）
    expect(reboundVxA).toBeLessThan(-4.0);
    expect(reboundVxA).toBeGreaterThan(-10.0);
    expect(reboundVxB).toBeGreaterThan(4.0);
    expect(reboundVxB).toBeLessThan(10.0);
    // 完全正面なので回転は起きない
    expect(Math.abs(a.omega)).toBeLessThan(1e-4);
    expect(Math.abs(b.omega)).toBeLessThan(1e-4);
    expect(Math.abs(a.angle)).toBeLessThan(1e-4);

    // その後さらに時間を進めると減速して踏みとどまる
    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    expect(Math.abs(a.vx)).toBeLessThan(Math.abs(reboundVxA) * 0.4);
    expect(Math.abs(b.vx)).toBeLessThan(Math.abs(reboundVxB) * 0.4);
  });

  it('オフセット正面衝突では接触点ズレにより角速度omegaと小さなヨー角変化が生じ、その後収束する', () => {
    const world = createTestWorld();
    world.vehicles.clear();
    const area = findOpenFlatArea(world, {
      halfWidthTiles: 3,
      halfHeightTiles: 3,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    });
    if (!area) throw new Error();

    // わずかに Y 軸がズレた状態で正面衝突
    const a = world.spawnVehicle('sedan', area.x - 4, area.y, 0);
    const b = world.spawnVehicle('sedan', area.x + 4, area.y + 0.65, Math.PI);
    a.vx = 18;
    a.vy = 0;
    b.vx = -18;
    b.vy = 0;

    let maxAbsOmega = 0;
    for (let i = 0; i < 30; i++) {
      world.step(1 / 60);
      maxAbsOmega = Math.max(maxAbsOmega, Math.abs(a.omega));
    }

    expect(maxAbsOmega).toBeGreaterThan(0.2);
    expect(Math.abs(a.angle)).toBeGreaterThan(0.01);

    // 減衰により角速度はやがて収束する
    const omegaAfter30 = Math.abs(a.omega);
    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    expect(Math.abs(a.omega)).toBeLessThan(omegaAfter30 * 0.25);
  });

  it('斜め衝突では接線摩擦と回転モーメントにより角速度が生じ、横滑りは異方性摩擦で素早く減衰する', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B', { roadProfile: 'R2_4L' })],
    });
    const area = { x: 200, y: 200 };

    const a = world.spawnVehicle('sedan', area.x - 4, area.y, 0);
    const angleB = (145 * Math.PI) / 180;
    const b = world.spawnVehicle(
      'sedan',
      area.x - Math.cos(angleB) * 4.5,
      area.y + 0.5 - Math.sin(angleB) * 4.5,
      angleB,
    );
    a.vx = 18;
    a.vy = 0;
    b.vx = Math.cos(angleB) * 15;
    b.vy = Math.sin(angleB) * 15;

    let peakOmegaA = 0;
    let peakLatVelA = 0;
    for (let i = 0; i < 30; i++) {
      world.step(1 / 60);
      peakOmegaA = Math.max(peakOmegaA, Math.abs(a.omega));
      const lat = Math.abs(-Math.sin(a.angle) * a.vx + Math.cos(a.angle) * a.vy);
      peakLatVelA = Math.max(peakLatVelA, lat);
    }

    expect(peakOmegaA).toBeGreaterThan(0.3);
    expect(peakLatVelA).toBeGreaterThan(0.5);

    for (let i = 0; i < 45; i++) {
      world.step(1 / 60);
    }
    const finalLatA = Math.abs(-Math.sin(a.angle) * a.vx + Math.cos(a.angle) * a.vy);
    expect(finalLatA).toBeLessThan(peakLatVelA * 0.25);
  });

  it('質量差のある正面衝突では軽い車が大きく跳ね返され、重い車は押し戻されにくい', () => {
    const world = createTestWorld();
    world.vehicles.clear();
    world.map.buildingBoxes = undefined;
    for (let ty = 11; ty <= 13; ty++) {
      for (let tx = 10; tx <= 15; tx++) {
        world.map.tiles[ty * world.map.width + tx] = TileType.ROAD;
      }
    }
    const light = world.spawnVehicle('compact', 45, 50, 0);
    const heavy = world.spawnVehicle('truck', 55, 50, Math.PI);
    light.vx = 16;
    heavy.vx = -16;

    let reboundLightVx = 0;
    let reboundHeavyVx = 0;
    for (let i = 0; i < 20; i++) {
      world.step(1 / 60);
      if (reboundLightVx === 0 && light.vx < 0) {
        reboundLightVx = light.vx;
        reboundHeavyVx = heavy.vx;
      }
    }

    // 軽い車は大きく負方向(-X)へ弾かれ、重い車は負方向(-X)への前進を維持する
    expect(reboundLightVx).toBeLessThan(-8);
    expect(reboundHeavyVx).toBeLessThan(0);
    expect(Math.abs(reboundLightVx)).toBeGreaterThan(Math.abs(reboundHeavyVx));
  });
});

describe('ジャンプ中の弾丸回避仕様', () => {
  it('プレイヤーはジャンプ中の間は銃弾が当たらず、着地後は銃弾が当たる', () => {
    const world = createTestWorld();
    const area = findOpenFlatArea(world, {
      halfWidthTiles: 3,
      halfHeightTiles: 3,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    });
    if (!area) throw new Error();
    const shooter = world.addPlayer('p1', 'Shooter', false);
    const target = world.addPlayer('p2', 'Jumper', false);
    shooter.invulnTimer = 0;
    target.invulnTimer = 0;
    if (area) {
      shooter.x = area.x - 4;
      shooter.y = area.y;
      shooter.z = world.getGroundElevationAt(shooter.x, shooter.y);
    }
    target.x = shooter.x + 6;
    target.y = shooter.y;
    target.z = world.getGroundElevationAt(target.x, target.y);
    const initialHp = target.hp;

    // ターゲットをジャンプさせる
    world.applyInput('p2', {
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.JUMP_HANDBRAKE,
    });
    world.step(1 / 60);

    // ジャンプ中にターゲットに向かって弾を発射
    world.spawnNpcProjectile(shooter.id, 'pistol', shooter.x + 1, shooter.y, 45, 0, 1.0, 25);

    for (let i = 0; i < 15; i++) {
      world.applyInput('p2', { seq: i + 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    // ジャンプ中なのでダメージを受けず無傷であること
    expect(target.hp).toBe(initialHp);

    // 着地するまでステップを進める
    for (let i = 0; i < 90; i++) {
      world.applyInput('p2', { seq: i + 20, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(target.vz).toBe(0);

    // 地上で銃弾を発射するとヒットしてダメージを受けること
    world.spawnNpcProjectile(shooter.id, 'pistol', shooter.x + 1, shooter.y, 45, 0, 1.0, 25);
    for (let i = 0; i < 15; i++) {
      world.step(1 / 60);
    }
    expect(target.hp).toBeLessThan(initialHp);
  });

  it('NPC歩行者はジャンプ中（空中にいる間）は銃弾が当たらない', () => {
    const world = createTestWorld();
    const shooter = world.addPlayer('p1', 'Shooter', false);
    const ped = world.npcManager.spawnPedestrian('civilian', shooter.x + 6, shooter.y);
    const initialHp = ped.hp;
    const groundZ = world.getGroundElevationAt(ped.x, ped.y);

    // ジャンプ状態（空中）にして弾を発射
    ped.z = groundZ + 1.2;
    ped.vz = 3.0;
    world.spawnNpcProjectile(shooter.id, 'pistol', shooter.x + 1, shooter.y, 45, 0, 1.0, 25);
    for (let i = 0; i < 15; i++) {
      world.step(1 / 60);
    }
    expect(ped.hp).toBe(initialHp);

    // 着地状態に戻して弾を発射するとヒットすること
    ped.z = groundZ;
    ped.vz = 0;
    ped.x = shooter.x + 6;
    ped.y = shooter.y;
    world.spawnNpcProjectile(shooter.id, 'pistol', shooter.x + 1, shooter.y, 45, 0, 1.0, 25);
    for (let i = 0; i < 15; i++) {
      world.step(1 / 60);
    }
    expect(ped.hp).toBeLessThan(initialHp);
  });
});
