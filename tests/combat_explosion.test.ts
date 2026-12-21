// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { CameraController, computeExplosionShakeAmplitude } from '../src/game-app/engine/camera/CameraController';
import type { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import { TileType } from '../src/map/MapData';
import { gedge, gnode, makeRoadGraphWorld } from './helpers/roadGraphWorld';
import { createMinimalTestWorld } from './helpers/testMapProject';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * 爆発・爆風物理の検証で共通の初期ワールドを用意するために定義。
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld() {
  return createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
}

describe('仕様 第1章: 爆発クラス・カメラシェイク・爆風物理・連鎖爆破', () => {
  it('1.1 爆発イベントに ExplosionClass (SMALL/NORMAL/LARGE/NO_RING) と座標・攻撃者IDが含まれる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x + 12, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vehicleWeapon = 'mine';
    car.vehicleWeaponAmmo = 1;

    // 地雷設置 -> 踏ませて EXPLODE_SMALL を確認
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    const mine = world.hazards.find((h) => h.kind === 'mine')!;
    mine.armTimer = 0;
    world.spawnVehicle('compact', mine.x, mine.y, 0);
    world.step(1 / 60);

    const exp = world.recentExplosions[0];
    expect(exp).toBeDefined();
    expect(exp.explosionClass).toBe('EXPLODE_SMALL');
    expect(exp.attackerId).toBe('p1');
  });

  it('1.3 距離減衰カメラシェイク式 A = A_class * max(0, 1 - d / d_max)^2 を満たす', () => {
    expect(computeExplosionShakeAmplitude('EXPLODE_LARGE', 0, 72)).toBeCloseTo(1.2, 3);
    expect(computeExplosionShakeAmplitude('EXPLODE_NORMAL', 36, 72)).toBeCloseTo(0.8 * 0.25, 3);
    expect(computeExplosionShakeAmplitude('EXPLODE_SMALL', 80, 72)).toBe(0);

    const cam = new CameraController(16 / 9);
    const baseCam = new CameraController(16 / 9);
    cam.snapTo(100, 100);
    baseCam.snapTo(100, 100);
    cam.triggerExplosionShake(100, 100, 'EXPLODE_LARGE');
    cam.update(100, 100, 0, 0, false, 1 / 60);
    baseCam.update(100, 100, 0, 0, false, 1 / 60);
    // シェイクによりカメラ位置が基準位置から微小に揺れていること
    const offset = Math.hypot(
      cam.camera.position.x - baseCam.camera.position.x,
      cam.camera.position.z - baseCam.camera.position.z,
    );
    expect(offset).toBeGreaterThan(0);

    // 500ms 経過後はシェイクが収束すること
    for (let i = 0; i < 35; i++) {
      cam.update(100, 100, 0, 0, false, 1 / 60);
      baseCam.update(100, 100, 0, 0, false, 1 / 60);
    }
    const settled = Math.hypot(
      cam.camera.position.x - baseCam.camera.position.x,
      cam.camera.position.z - baseCam.camera.position.z,
    );
    expect(settled).toBeLessThan(0.05);
  });

  it('カメラモード (aerial / classic) で元の角度と航空写真角度を切り替えられ、ズーム距離が維持される', () => {
    const aerialCam = new CameraController(16 / 9, 'aerial');
    const classicCam = new CameraController(16 / 9, 'classic');
    aerialCam.snapTo(100, 100);
    classicCam.snapTo(100, 100);
    aerialCam.update(100, 100, 0, 0, false, 1 / 60);
    classicCam.update(100, 100, 0, 0, false, 1 / 60);

    // classic は元の固定オフセット (+1.5)
    expect(classicCam.camera.position.z).toBeCloseTo(101.5, 4);

    // aerial は注視点 (100, 0, 100) からの直線距離が classicCam の高さと一致しつつ 15° チルトしている
    const aerialDist = Math.hypot(aerialCam.camera.position.y, aerialCam.camera.position.z - 100);
    expect(aerialDist).toBeCloseTo(classicCam.camera.position.y, 4);
    expect(aerialCam.camera.position.z - 100).toBeGreaterThan(classicCam.camera.position.z - 100);

    // setMode で切り替えられること
    aerialCam.setMode('classic');
    aerialCam.update(100, 100, 0, 0, false, 1 / 60);
    expect(aerialCam.getMode()).toBe('classic');
    expect(aerialCam.camera.position.z).toBeCloseTo(101.5, 4);
  });

  it('1.3 爆風インパルスで周辺車両・歩行者が爆心から離れる方向かつ Z軸上方向 (vz > 0) へ跳ね上がる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.invulnTimer = 0;
    p1.hp = 200; // 生き残る程度
    const car = world.spawnVehicle('sedan', p1.x + 4, p1.y, 0);

    // ロケット弾で近くに爆発を起こす
    world.triggerExplosionEvent(p1.x - 2, p1.y, 'EXPLODE_NORMAL', 60, null);
    expect(p1.vx).toBeGreaterThan(0);
    expect(p1.vz).toBeGreaterThan(0);
    expect(car.vx).toBeGreaterThan(0);
    expect(car.vz).toBeGreaterThan(0);
  });

  it('1.3 連鎖爆発: 密集車両が爆風で破壊された際、同フレーム全爆破せず 120〜350ms の時間差で連鎖爆破する', () => {
    const world = makeWorld();
    const base = { x: 60, y: 60 };
    const cars = [];
    for (let i = 0; i < 5; i++) {
      const v = world.spawnVehicle('compact', base.x + i * 2.2, base.y, 0);
      v.hp = 20; // 1回の爆風で確実に破壊される耐久値
      cars.push(v);
    }

    // 1台目を即爆破
    world.triggerExplosionEvent(cars[0].x, cars[0].y, 'EXPLODE_LARGE', 150, null);

    // 直後は他の車が即座に exploded = true になっていないこと（連鎖予約状態）
    const immediateExploded = cars.slice(1).filter((c) => c.exploded).length;
    expect(immediateExploded).toBe(0);

    // 100ms 経過時点ではまだ全爆破していない
    for (let i = 0; i < 6; i++) world.step(1 / 60);
    const midExploded = cars.slice(1).filter((c) => c.exploded).length;
    expect(midExploded).toBeLessThan(4);

    // 450ms 経過後にはすべて連鎖爆破していること
    for (let i = 0; i < 25; i++) world.step(1 / 60);
    expect(cars.slice(1).every((c) => c.exploded)).toBe(true);
  });

  /**
   * 建物タイルの西側境界座標検索
   *
   * マップ内の BUILDING タイルで左隣が BUILDING ではないタイルの境界座標を返す。
   * テストケース内の二重ループを分離して認知的複雑度を抑えるために定義。
   * @param world - 検索対象の WorldState インスタンス
   * @returns 見つかった建物壁面のワールド座標。存在しない場合は null
   */
  /**
   * テスト用の矩形建物を配置し、西側壁面座標を返す
   * @param world - 配置対象の WorldState インスタンス
   * @returns 配置した建物西壁のワールド座標
   */
  function placeTestBuildingAndGetWestEdge(world: WorldState): { x: number; y: number } {
    const ts = world.map.tileSize;
    const tx = Math.floor(240 / ts);
    const ty = Math.floor(180 / ts);
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        world.map.tiles[(ty + dy) * world.map.width + (tx + dx)] = TileType.BUILDING;
      }
    }
    const minX = tx * ts;
    const minY = ty * ts;
    world.map.buildingBoxes ??= [];
    world.map.buildingBoxes.push({
      minX,
      maxX: minX + 3 * ts,
      minY,
      maxY: minY + 3 * ts,
    });
    return { x: minX, y: minY + 1.5 * ts };
  }

  it('1.3 ロケット弾が建物壁面に直撃した場合、着弾点に局所延焼ゾーン (3〜6秒) が生成される', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
      edges: [gedge('ab', 'A', 'B')],
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const edge = placeTestBuildingAndGetWestEdge(world);

    p1.x = edge.x - 3.0;
    p1.y = edge.y;
    p1.angle = 0;
    p1.weapons.push({ id: 'rocket', ammo: 3 });
    p1.activeWeaponIndex = p1.weapons.length - 1;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 20; i++) world.step(1 / 60);

    expect(world.fireZones.length).toBeGreaterThanOrEqual(1);
    const wallFire = world.fireZones[0];
    expect(wallFire.ttl).toBeGreaterThanOrEqual(2.5);
    expect(wallFire.ttl).toBeLessThanOrEqual(6.0);
  });

  it('2.1 手榴弾は時限起爆時に EXPLODE_NORMAL の爆発イベントを発行する', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'grenade', ammo: 2 });
    p1.activeWeaponIndex = p1.weapons.length - 1;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    let sawExplosion = false;
    for (let i = 0; i < 160; i++) {
      world.step(1 / 60);
      if (world.recentExplosions.some((e) => e.explosionClass === 'EXPLODE_NORMAL' && e.attackerId === 'p1')) {
        sawExplosion = true;
        break;
      }
    }
    expect(sawExplosion).toBe(true);
  });

  it('2.1 ロケットランチャーはヒットしたNPC・プレイヤー・車両・建物のいずれでも爆発イベントを発行する', () => {
    /**
     * ロケットを発射して一定ステップ内に爆発イベントが発行されるかを検証する。
     * @param setup ターゲット配置コールバック
     * @returns 爆発が発生したかどうか
     */
    const fireRocketAndCheckExplosion = (
      setup: (world: WorldState, shooter: ReturnType<WorldState['addPlayer']>) => void,
    ): boolean => {
      const { world } = makeRoadGraphWorld({
        nodes: [gnode('A', 40, 200), gnode('B', 360, 200)],
        edges: [gedge('ab', 'A', 'B')],
      });
      const shooter = world.addPlayer('p1', 'Alice', false);
      shooter.x = 150;
      shooter.y = 200;
      shooter.angle = 0;
      shooter.weapons.push({ id: 'rocket', ammo: 2 });
      shooter.activeWeaponIndex = shooter.weapons.length - 1;
      setup(world, shooter);

      world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
      for (let i = 0; i < 30; i++) {
        world.step(1 / 60);
        if (world.recentExplosions.some((e) => e.explosionClass === 'EXPLODE_NORMAL' && e.attackerId === 'p1')) {
          return true;
        }
      }
      return false;
    };

    // 1. NPC 命中
    expect(
      fireRocketAndCheckExplosion((w, s) => {
        const ped = w.npcManager.spawnPedestrian('civilian', s.x + 5, s.y);
        ped.downed = true;
      }),
    ).toBe(true);

    // 2. 他プレイヤー命中
    expect(
      fireRocketAndCheckExplosion((w, s) => {
        const p2 = w.addPlayer('p2', 'Bob', false);
        p2.x = s.x + 5;
        p2.y = s.y;
        p2.invulnTimer = 0;
      }),
    ).toBe(true);

    // 3. 車両命中
    expect(
      fireRocketAndCheckExplosion((w, s) => {
        w.spawnVehicle('sedan', s.x + 6, s.y, 0);
      }),
    ).toBe(true);

    // 4. 建物壁面命中
    expect(
      fireRocketAndCheckExplosion((w, s) => {
        const edge = placeTestBuildingAndGetWestEdge(w);
        s.x = edge.x - 3.0;
        s.y = edge.y;
      }),
    ).toBe(true);
  });

  it('プレイヤーが爆発または小爆発のほぼ中心に居た場合、アーマー貫通で即死し真上へ放物線吹っ飛び・回転・着地する', () => {
    for (const explosionClass of ['EXPLODE_SMALL', 'EXPLODE_NORMAL'] as const) {
      const world = makeWorld();
      world.vehicles.clear();
      const p1 = world.addPlayer('p1', 'Alice', false);
      p1.invulnTimer = 0;
      p1.hp = 100;
      p1.armor = 100;
      const startGroundZ = world.getGroundElevationAt(p1.x, p1.y);
      const startAngle = p1.angle;

      world.triggerExplosionEvent(p1.x + 0.5, p1.y, explosionClass, 50, null);
      // 爆発直撃時はまだ生存・吹っ飛び中であり、死亡判定は行われない
      expect(p1.alive).toBe(true);
      expect(p1.downed).toBe(true);
      expect(p1.pendingExplosionKill).not.toBeNull();
      expect(p1.vx).toBe(0);
      expect(p1.vy).toBe(0);
      expect(p1.vz).toBeGreaterThanOrEqual(25);

      // 地面への着地を検証するため、真下を NPC 車両が通らないようにする（屋根への着地は別テスト）
      let maxZ = p1.z;
      for (let i = 0; i < 90; i++) {
        world.vehicles.clear();
        world.step(1 / 60);
        maxZ = Math.max(maxZ, p1.z);
      }
      expect(p1.alive).toBe(true);
      expect(maxZ).toBeGreaterThan(startGroundZ + 15.0);
      expect(p1.angle).not.toBeCloseTo(startAngle, 2);

      // 着地後に死亡判定が行われること
      for (let i = 0; i < 85; i++) {
        world.vehicles.clear();
        world.step(1 / 60);
      }
      expect(p1.alive).toBe(false);
      expect(p1.hp).toBe(0);
      expect(p1.armor).toBe(0);
      expect(p1.z).toBeCloseTo(startGroundZ, 3);
      expect(p1.vz).toBe(0);
    }
  });

  it('NPC歩行者が爆発または小爆発のほぼ中心に居た場合、即死し真上へ放物線吹っ飛び・回転・着地する', () => {
    for (const explosionClass of ['EXPLODE_SMALL', 'EXPLODE_NORMAL'] as const) {
      const world = makeWorld();
      world.vehicles.clear();
      world.npcManager.pedestrians.length = 0;
      const p1 = world.addPlayer('p1', 'Alice', false);
      const ped = world.npcManager.spawnPedestrian('civilian', p1.x + 8, p1.y);
      ped.hp = 200;
      ped.armor = 50;
      const startGroundZ = world.getGroundElevationAt(ped.x, ped.y);
      const startAngle = ped.angle;

      world.triggerExplosionEvent(ped.x, ped.y + 0.4, explosionClass, 40, p1.id);
      // 爆発直撃時はまだ生存・吹っ飛び中であり、着地後に死亡判定が行われる
      expect(ped.alive).toBe(true);
      expect(ped.downed).toBe(true);
      expect(ped.pendingExplosionKill).not.toBeNull();
      expect(ped.vz).toBeGreaterThanOrEqual(25);

      let maxZ = ped.z;
      for (let i = 0; i < 90; i++) {
        world.step(1 / 60);
        maxZ = Math.max(maxZ, ped.z);
      }
      expect(ped.alive).toBe(true);
      expect(maxZ).toBeGreaterThan(startGroundZ + 15.0);
      expect(ped.angle).not.toBeCloseTo(startAngle, 2);

      for (let i = 0; i < 85; i++) {
        world.step(1 / 60);
      }
      const endGroundZ = world.getGroundElevationAt(ped.x, ped.y);
      expect(ped.alive).toBe(false);
      expect(ped.state).toBe('dead');
      expect(ped.hp).toBe(0);
      expect(ped.z).toBeCloseTo(endGroundZ, 3);
      expect(ped.vz).toBe(0);
    }
  });

  it('自プレイヤーの吹っ飛び中はカメラが一次遅れ追従と高度・速度連動ズームアウトを行い、着地静止後に死亡ズームインする', () => {
    const cam = new CameraController(16 / 9, 'classic');
    cam.snapTo(100, 100);
    for (let i = 0; i < 120; i++) {
      cam.update(100, 100, 0, 0, false, 1 / 60, 0, 0, false, 0, 0);
    }
    const baseHeight = cam.getHeight();
    expect(baseHeight).toBeCloseTo(20.8 / 1.7, 1);

    // 死亡して真上・斜めに吹っ飛んでいる最中（airHeight = 8m, 水平速度 = 10 m/s）
    // 一次遅れ追従により即座には目標点へワープせず、かつ高度・速度に応じてズームアウトすること
    for (let i = 0; i < 15; i++) {
      cam.update(100 + (i + 1) * 0.16, 100, 10, 0, false, 1 / 60, 0, 0, true, 0, 8);
    }
    const airborneHeight = cam.getHeight();
    expect(airborneHeight).toBeGreaterThan(baseHeight);
    expect(cam.camera.position.x).toBeGreaterThan(100);
    expect(cam.camera.position.x).toBeLessThan(102.4);

    // 着地して静止した後は死亡演出のズームイン (14m) へ収束すること
    for (let i = 0; i < 120; i++) {
      cam.update(102.4, 100, 0, 0, false, 1 / 60, 0, 0, true, 0, 0);
    }
    expect(cam.getHeight()).toBeCloseTo(14, 1);
  });
});

describe('爆心吹っ飛びの着地判定 (collision_dent_shadow_and_vehicle_tuning_spec §5)', () => {
  it('停まっている車両の屋根へ落ちても着地とみなして死亡を確定する（屋根で跳ね続けて生き残らない）', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.invulnTimer = 0;
    world.triggerExplosionEvent(p1.x + 0.5, p1.y, 'EXPLODE_SMALL', 50, null);
    expect(p1.pendingExplosionKill).not.toBeNull();
    // 真下にバスを停める（屋根の高さ約 3.5m）
    const bus = world.spawnVehicle('bus', p1.x, p1.y, 0);
    bus.vx = 0;
    bus.vy = 0;
    let diedOnRoof = false;
    for (let i = 0; i < 400 && p1.alive; i++) {
      bus.x = p1.x;
      bus.y = p1.y;
      world.step(1 / 60);
      if (!p1.alive) diedOnRoof = p1.z > world.getGroundElevationAt(p1.x, p1.y) + 1;
    }
    expect(p1.alive).toBe(false);
    expect(diedOnRoof).toBe(true);
    expect(p1.vz).toBe(0);
    expect(world.playerCorpses[0]?.z ?? 0).toBeGreaterThan(2.5);
  });

  it('吹っ飛びによる落下時は建物の屋上にも壁に遮られず侵入し、屋上高さに着地して死体Zも保持される', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.invulnTimer = 0;

    // プレイヤーの前方 (+X方向) に高さ 6m の建物を配置
    const bx0 = p1.x + 2;
    const bx1 = p1.x + 12;
    const by0 = p1.y - 5;
    const by1 = p1.y + 5;
    world.map.buildingBoxes = [{ minX: bx0, maxX: bx1, minY: by0, maxY: by1, topZ: 6 } as never];
    const ts = world.map.tileSize;
    for (let wy = by0; wy <= by1; wy += ts * 0.5) {
      for (let wx = bx0; wx <= bx1; wx += ts * 0.5) {
        const tx = Math.floor(wx / ts);
        const ty = Math.floor(wy / ts);
        world.map.tiles[ty * world.map.width + tx] = 2; // TileType.BUILDING
      }
    }

    // 建物上空 (z=10m) から建物方向へ吹っ飛び落下させる
    p1.z = 10;
    p1.vx = 8;
    p1.vy = 0;
    p1.vz = 0;
    p1.pendingExplosionKill = { attackerId: null, cause: 2 as never, detail: 'explosion' };

    for (let i = 0; i < 180 && p1.alive; i++) {
      world.step(1 / 60);
    }

    expect(p1.alive).toBe(false);
    expect(p1.x).toBeGreaterThan(bx0);
    expect(p1.z).toBeCloseTo(6, 1);
    expect(p1.vz).toBe(0);
    expect((world.playerCorpses[0] as { z?: number } | undefined)?.z).toBeCloseTo(6, 1);
  });
});
