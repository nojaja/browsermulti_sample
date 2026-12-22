import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DecalParticlePool } from '../src/game-app/engine/vfx/DecalParticlePool';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { VEHICLES } from '../src/game-app/game/constants';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import { TileType } from '../src/map/MapData';
import { gedge, gnode, makeRoadGraphWorld } from './helpers/roadGraphWorld';
import { createMinimalTestWorld } from './helpers/testMapProject';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * 車両物理パラメータおよびダメージ・ギミックの検証用に定義。
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld() {
  return createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
}

describe('vehicle_physics_spec.md 車両物理・ダメージ・ギミック', () => {
  it('全車両カテゴリに nyc.gci 相当の物理パラメータが定義されている', () => {
    for (const v of Object.values(VEHICLES)) {
      expect(v.rearEndStability).toBeGreaterThanOrEqual(0);
      expect(v.brakeFriction).toBeGreaterThanOrEqual(0);
      expect(v.handbrakeSlide).toBeGreaterThanOrEqual(0);
      expect(v.skidThreshold).toBeGreaterThanOrEqual(0);
      expect(v.antiStrength).toBeGreaterThanOrEqual(0);
    }
    expect(VEHICLES.train.antiStrength).toBe(0);
  });

  it('車両は速度に応じて 1速 -> 2速 -> 3速へシフトアップする', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B', { roadProfile: 'R2_4L' })],
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', 100, 200, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    expect(car.gear).toBe(1);
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
    for (let i = 0; i < 120; i++) world.step(1 / 60);

    expect(car.gear).toBeGreaterThanOrEqual(2);
  });

  it('車両が滞空 (z > 0.1) 中はアクセル・ステアリング操作が効かない', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', 60, 60, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.z = 2.0;
    car.vz = 1.0;
    car.vx = 10;

    const initialAngle = car.angle;
    world.applyInput('p1', { seq: 1, moveX: 1, moveY: -1, aimAngle: 0, actions: 0 });
    world.step(1 / 60);

    expect(car.angle).toBe(initialAngle);
  });

  it('車両同士の衝突で質量比に応じた押し出しと双方への衝突ダメージが発生する', () => {
    const world = makeWorld();
    const { x, y } = { x: 200, y: 200 };
    const truck = world.spawnVehicle('ev_delivery_truck', x - 1.25, y, 0);
    const compact = world.spawnVehicle('compact', x + 1.25, y, Math.PI);
    truck.vx = 18;
    compact.vx = -18;

    const truckPrevHp = truck.hp;
    const compactPrevHp = compact.hp;
    world.step(1 / 60);

    expect(compact.hp).toBeLessThan(compactPrevHp);
    expect(truck.hp).toBeLessThan(truckPrevHp);
    // 質量の小さいコンパクトカーの方が大きく押し戻され、損傷比率も大きい
    const truckDamageRatio = (truckPrevHp - truck.hp) / truck.maxHp;
    const compactDamageRatio = (compactPrevHp - compact.hp) / compact.maxHp;
    expect(compactDamageRatio).toBeGreaterThan(truckDamageRatio);
  });

  it('車両爆発時、乗車中のプレイヤーは即死する', () => {
    const world = makeWorld();
    world.vehicles.clear();
    world.pickups.length = 0;
    for (const z of world.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.invulnTimer = 0;
    const car = world.spawnVehicle('compact', 60, 60, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.hp = 0; // 炎上 -> 5秒後に大爆発 (visual_update_daytime_tokyo_spec §8.4)
    let diedWhenExploded = false;
    for (let i = 0; i < 330; i++) {
      world.step(1 / 60);
      if (car.exploded && !p1.alive) {
        diedWhenExploded = true;
        break;
      }
    }
    expect(car.exploded).toBe(true);
    expect(diedWhenExploded).toBe(true);
  });

  it('オイル回避: アクセルを離して惰性通過すればスピンせず、踏んでいるとスピンする', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', 60, 60, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 14;

    // 惰性通過 (moveY = 0)
    world.hazards.push({ id: 'oil1', kind: 'oil', ownerId: 'x', x: 60, y: 60, armTimer: 0, ttl: 10 });
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    expect(car.angle).toBe(0);

    // アクセル踏みながら通過 (moveY = -1)
    world.hazards.push({ id: 'oil2', kind: 'oil', ownerId: 'x', x: car.x, y: car.y, armTimer: 0, ttl: 10 });
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    expect(car.angle).not.toBe(0);
  });

  it('時限爆弾 (car_bomb): FIRE で 5秒カウントダウン後に爆発する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('taxi', 60, 60, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vehicleWeapon = 'car_bomb';
    car.vehicleWeaponAmmo = 1;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(car.bombTimer).toBeGreaterThan(4.5);

    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    for (let i = 0; i < 310; i++) world.step(1 / 60);
    expect(car.exploded).toBe(true);
  });

  it('緊急車両 (police) は塗装・修理ショップを利用できない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.score = 5000;
    const shop = world.map.paintShops[0];
    const copCar = world.spawnVehicle('police', shop.x, shop.y, 0);
    copCar.driverId = p1.id;
    p1.vehicleId = copCar.id;
    // 発火域（耐久 20% 以下）の自然減少と区別するため、耐久の半分にする（耐久値は車種ごとに変わる）
    copCar.hp = copCar.maxHp * 0.5;

    world.step(1 / 60);
    expect(copCar.hp).toBe(copCar.maxHp * 0.5);
    expect(p1.score).toBe(5000);
  });

  it('ハンドブレーキドリフト: 旋回しながらSpaceを押すと即停止せず横滑り(latVel)とスキッドが発生する', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B', { roadProfile: 'R2_4L' })],
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', 150, 200, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 26;

    // 0.4秒間 ハンドブレーキ + 右ステア
    world.applyInput('p1', {
      seq: 1,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.JUMP_HANDBRAKE,
    });
    let maxLatVel = 0;
    let skidFrames = 0;
    for (let i = 0; i < 24; i++) {
      world.step(1 / 60);
      const rightX = -Math.sin(car.angle);
      const rightY = Math.cos(car.angle);
      const latVel = Math.abs(car.vx * rightX + car.vy * rightY);
      if (latVel > maxLatVel) maxLatVel = latVel;
      if (car.skidding) skidFrames++;
    }

    const speedAfter = Math.hypot(car.vx, car.vy);
    // 即停止せず滑走していること
    expect(speedAfter).toBeGreaterThan(10);
    // 明確な横滑り（ドリフト）が発生していること
    expect(maxLatVel).toBeGreaterThan(3.0);
    // スキッド状態が連続発生していること
    expect(skidFrames).toBeGreaterThan(10);
  });

  it('通常ブレーキ: 高速走行から0.4秒ブレーキを踏んでも極端に即停止しない', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('taxi', 18, 18, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 24;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 1, aimAngle: 0, actions: 0 });
    for (let i = 0; i < 24; i++) world.step(1 / 60);

    // まだ前進方向に減速中（即バックに切り替わっていない）
    expect(car.vx).toBeGreaterThan(5);
  });

  it('タイヤ痕描画: ドリフト走行中に SpriteStackRenderer.sync を呼ぶと左右2輪のデカールが連続生成される', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', 18, 18, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 24;

    const renderer = new SpriteStackRenderer('noon');
    world.applyInput('p1', {
      seq: 1,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.JUMP_HANDBRAKE,
    });

    for (let i = 0; i < 20; i++) {
      world.step(1 / 60);
      renderer.sync(world, 1 / 60, 'p1');
    }

    // 後輪を含む各輪からリボンセグメントが連続生成されていること
    expect(renderer.skidMarks.getTotalSegmentsPushed()).toBeGreaterThanOrEqual(6);
    const states = renderer.skidMarks.getVehicleWheelStates(car.id);
    expect(states?.[2].cumDist).toBeGreaterThan(0);
    expect(states?.[3].cumDist).toBeGreaterThan(0);
  });

  it('5.1: 滞空中の車両はスキッドせず、低skidThreshold車の急発進ではホイールスピンでスキッドする', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', 18, 18, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    // 急発進（停止状態からアクセル全開）
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    expect(car.skidding).toBe(true);

    // 滞空中はスキッドしない
    car.z += 1.5;
    car.vz = 1.0;
    world.step(1 / 60);
    expect(car.skidding).toBe(false);
  });

  it('5.2: タイヤ痕は4段階サイズ (small/medium/big/huge) でスケールが異なり、スキッド時にタイヤ煙が生成される', () => {
    const pool = new DecalParticlePool(16);
    pool.addSkidMark(10, 10, 0, 'small');
    pool.addSkidMark(20, 10, 0, 'huge');

    const mSmall = new THREE.Matrix4();
    const mHuge = new THREE.Matrix4();
    pool.mesh.getMatrixAt(0, mSmall);
    pool.mesh.getMatrixAt(1, mHuge);

    const sSmall = new THREE.Vector3();
    const sHuge = new THREE.Vector3();
    mSmall.decompose(new THREE.Vector3(), new THREE.Quaternion(), sSmall);
    mHuge.decompose(new THREE.Vector3(), new THREE.Quaternion(), sHuge);
    expect(sHuge.x).toBeGreaterThan(sSmall.x);
    expect(sHuge.y).toBeGreaterThan(sSmall.y);

    // スキッド時にタイヤ煙パーティクルが生成されること
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', 18, 18, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 24;

    const renderer = new SpriteStackRenderer('noon');
    world.applyInput('p1', {
      seq: 1,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.JUMP_HANDBRAKE,
    });
    for (let i = 0; i < 10; i++) {
      world.step(1 / 60);
      renderer.sync(world, 1 / 60, 'p1');
    }
    expect(renderer.getActiveSmokeCount()).toBeGreaterThan(0);
  });

  /**
   * 左隣が建物でないビルタイル座標検索
   *
   * 壁面擦過テスト用に、西側に空きタイルを持つ最初の BUILDING タイル座標を返す。
   * テストケース内の二重ループを分離して認知的複雑度を抑えるために定義。
   * @param world - 検索対象の WorldState
   * @returns 見つかったタイル座標。存在しない場合は null
   */
  function findBuildingWithWestClearance(world: WorldState): { tx: number; ty: number } | null {
    for (let ty = 2; ty < world.map.height - 2; ty++) {
      for (let tx = 2; tx < world.map.width - 2; tx++) {
        const cur = world.map.tiles[ty * world.map.width + tx];
        const left = world.map.tiles[ty * world.map.width + (tx - 1)];
        if (cur === TileType.BUILDING && left !== TileType.BUILDING) {
          return { tx, ty };
        }
      }
    }
    return null;
  }

  it('5.3: 壁面擦過時に火花イベントと火花パーティクルが発生し、時間で消滅する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const ts = world.map.tileSize;
    const found = findBuildingWithWestClearance(world);
    expect(found).not.toBeNull();
    const targetTx = found!.tx;
    const targetTy = found!.ty;

    const centerY = (targetTy + 0.5) * ts;
    const hitBox = world.map.buildingBoxes?.find(
      (b) => centerY >= b.minY && centerY <= b.maxY && targetTx * ts >= b.minX && targetTx * ts <= b.maxX,
    );
    const wallLeftEdge = hitBox ? hitBox.minX : targetTx * ts;
    const car = world.spawnVehicle('taxi', wallLeftEdge - 1.25, centerY, 0);
    car.vx = 18;
    car.vy = 8;

    const renderer = new SpriteStackRenderer('noon');
    let sparkEventsSeen = 0;
    for (let i = 0; i < 10; i++) {
      world.step(1 / 60);
      sparkEventsSeen += world.recentSparks.length;
      renderer.sync(world, 1 / 60, 'p1');
    }
    expect(sparkEventsSeen).toBeGreaterThan(0);
    expect(renderer.getActiveSparkCount()).toBeGreaterThan(0);

    // 時間経過で火花がフェード消滅する
    for (let i = 0; i < 30; i++) {
      world.step(1 / 60);
      renderer.sync(world, 1 / 60, 'p1');
    }
    expect(renderer.getActiveSparkCount()).toBe(0);
  });

  it('5.3: 車両乗降時にドア開閉タイマーが作動し、ドアメッシュの回転角が変化する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('taxi', p1.x + 1.5, p1.y, 0);

    const renderer = new SpriteStackRenderer('noon');
    renderer.sync(world, 1 / 60, 'p1');

    // 乗車アクション
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    expect((car as unknown as { doorTimer: number }).doorTimer).toBeGreaterThan(0);

    renderer.sync(world, 1 / 60, 'p1');
    const doorAngle = renderer.getVehicleDoorAngle(car.id);
    expect(Math.abs(doorAngle)).toBeGreaterThan(0);
  });

  it('モバイル左スティック操舵(TOUCH_DIRECT_STEER): 進行方向にスティックを向けると車両がその方向へ旋回して進む', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B', { roadProfile: 'R2_4L' })],
    });
    const spot = { x: 200, y: 200 };
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('taxi', spot.x, spot.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    // 1. 進行方向と同じ右方向 (moveX = 1, moveY = 0) へスティックを倒す -> 直進加速
    world.applyInput('p1', {
      seq: 1,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.TOUCH_DIRECT_STEER,
    });
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(car.vx).toBeGreaterThan(3);
    expect(Math.abs(car.angle)).toBeLessThan(0.1);

    // 2. 下方向 (moveX = 0, moveY = 1, 目標角 +PI/2) へスティックを倒す -> 下向きに旋回して進む
    world.applyInput('p1', {
      seq: 2,
      moveX: 0,
      moveY: 1,
      aimAngle: Math.PI / 2,
      actions: InputAction.TOUCH_DIRECT_STEER,
    });
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(car.angle).toBeGreaterThan(0.8);
    expect(car.vy).toBeGreaterThan(2);

    // 3. 反対向き (下向き angle = +PI/2) の車両に上方向 (moveX = 0, moveY = -1) へスティックを倒す -> 旋回して上向きに進む
    car.x = spot.x;
    car.y = spot.y;
    car.vx = 0;
    car.vy = 0;
    car.angle = Math.PI / 2;
    world.applyInput('p1', {
      seq: 3,
      moveX: 0,
      moveY: -1,
      aimAngle: -Math.PI / 2,
      actions: InputAction.TOUCH_DIRECT_STEER,
    });
    for (let i = 0; i < 120; i++) world.step(1 / 60);
    expect(car.vy).toBeLessThan(-2);

    // 4. TOUCH_DIRECT_STEER 無効時（2ペダル/キーボード）は従来の左右ステア＋前後アクセルとして動作
    car.x = spot.x;
    car.y = spot.y;
    car.vx = 0;
    car.vy = 0;
    car.angle = 0;
    world.applyInput('p1', {
      seq: 4,
      moveX: 1,
      moveY: -1,
      aimAngle: 0,
      actions: 0,
    });
    for (let i = 0; i < 40; i++) world.step(1 / 60);
    expect(car.angle).toBeGreaterThan(0.2);
    expect(car.vx).toBeGreaterThan(0);

    // 5. TOUCH_REVERSE 有効時はスティックを倒した方向へバックで進む
    car.x = spot.x;
    car.y = spot.y;
    car.vx = 0;
    car.vy = 0;
    car.angle = 0; // 右向き
    // 左方向 (moveX = -1, moveY = 0) へ後進スティック -> 車の向き(右=0)のまま左(-X)へバック
    world.applyInput('p1', {
      seq: 5,
      moveX: -1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.TOUCH_DIRECT_STEER | InputAction.TOUCH_REVERSE,
    });
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(car.vx).toBeLessThan(-2);
    expect(Math.abs(car.angle)).toBeLessThan(0.2);
  });
});
