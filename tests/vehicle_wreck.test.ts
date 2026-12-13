import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RENDER_LAYERS } from '../src/shared/LightingShadowSystem';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import { createTestMapProject } from './helpers/testMapProject';

const wreckTestProject = createTestMapProject({
  tileRoles: Object.fromEntries(Array.from({ length: 24 * 24 }, (_, i) => [`${i % 24},${Math.floor(i / 24)}`, 'park'])),
});

/**
 * テスト用ワールド生成
 *
 * 警察無効・建物なしの平坦な検証用マップで WorldState を生成する。
 * 車両爆発・黒焦げ残骸仕様の検証で共通の初期環境を用意するために定義。
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld() {
  return new WorldState(
    {
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    },
    { project: wreckTestProject },
  );
}

describe('車両爆発・黒焦げ残骸 (Wreck) 仕様', () => {
  it('車両は爆発すると黒焦げ状態になり、20秒間残り続けてから消滅する', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const car = world.spawnVehicle('sedan', 60, 60, 0);

    world.explodeVehicle(car);
    expect(car.exploded).toBe(true);
    expect(world.vehicles.has(car.id)).toBe(true);

    // 19.5秒経過時点ではまだ残っている
    for (let i = 0; i < Math.round(19.5 * 60); i++) {
      world.step(1 / 60);
    }
    expect(world.vehicles.has(car.id)).toBe(true);

    // 合計 20.5秒経過後には消滅している
    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    expect(world.vehicles.has(car.id)).toBe(false);
  });

  it('黒焦げ版になった車両にはプレイヤーが乗り込みできない', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('compact', p1.x + 1.5, p1.y, 0);

    world.explodeVehicle(car);
    expect(car.exploded).toBe(true);

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);

    expect(p1.vehicleId).toBeNull();
    expect(car.driverId).toBeNull();
  });

  it('走行中に黒焦げ版になった場合は、アクセルを離した状態と同じ速度で進む', () => {
    const dt = 1 / 60;

    // 対照群: プレイヤー乗車中にアクセルを離した状態
    const worldCoast = makeWorld();
    worldCoast.vehicles.clear();
    const pCoast = worldCoast.addPlayer('p1', 'Coast', false);
    const spawnX = pCoast.x;
    const spawnY = pCoast.y;
    const carCoast = worldCoast.spawnVehicle('sedan', spawnX, spawnY, 0);
    carCoast.driverId = pCoast.id;
    pCoast.vehicleId = carCoast.id;
    carCoast.vx = 18;
    carCoast.vy = 0;

    // 実験群: 同じ初速で走行中に爆発して黒焦げ版になった車両
    const worldExploded = makeWorld();
    worldExploded.vehicles.clear();
    const carExploded = worldExploded.spawnVehicle('sedan', spawnX, spawnY, 0);
    carExploded.vx = 18;
    carExploded.vy = 0;
    worldExploded.explodeVehicle(carExploded);

    for (let i = 0; i < 60; i++) {
      worldCoast.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      worldCoast.step(dt);
      worldExploded.step(dt);
    }

    expect(carExploded.vx).toBeGreaterThan(0);
    expect(carExploded.x).toBeGreaterThan(spawnX);
    expect(carExploded.vx).toBeCloseTo(carCoast.vx, 2);
    expect(carExploded.x).toBeCloseTo(carCoast.x, 1);
  });

  it('黒焦げ版になる前に乗っていたプレイヤーは死亡状態になる', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', 60, 60, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    world.explodeVehicle(car);

    expect(p1.alive).toBe(false);
    expect(p1.vehicleId).toBeNull();
    expect(car.driverId).toBeNull();
    expect(world.playerCorpses.some((c) => c.playerId === p1.id)).toBe(true);
  });

  it('黒焦げ版になる前に乗っていたNPCドライバーは死亡状態になる', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const car = world.npcManager.spawnNpcVehicle('taxi', 60, 60, 0, 'taxi_driver');
    expect(car.driverId).not.toBeNull();
    expect(world.npcManager.pedestrians).toHaveLength(0);

    world.explodeVehicle(car);

    expect(car.driverId).toBeNull();
    expect(car.isNpc).toBe(false);
    expect(world.npcManager.pedestrians.length).toBeGreaterThanOrEqual(1);
    const deadNpc = world.npcManager.pedestrians.find((ped) => ped.sourceVehicleId === car.id);
    expect(deadNpc).toBeDefined();
    expect(deadNpc!.alive).toBe(false);
    expect(deadNpc!.state).toBe('dead');
  });

  it('SpriteStackRenderer は爆発した車両を非表示にせず黒焦げテクスチャ (_burned) で描画する', () => {
    const renderer = new SpriteStackRenderer('noon');
    const normalTex = new THREE.DataTexture(new Uint8Array(22 * 15 * 40 * 4), 22 * 15, 40);
    const burnedTex = new THREE.DataTexture(new Uint8Array(22 * 15 * 40 * 4), 22 * 15, 40);

    const assetsAny = renderer.assets as unknown as {
      ready: boolean;
      meta: {
        assets: Record<string, { path: string; category: string; sliceW: number; sliceH: number; sliceCount: number }>;
      };
      textures: Map<string, THREE.Texture>;
    };
    assetsAny.meta = {
      assets: {
        'vehicles/sedan': {
          path: 'assets/vehicles/sedan_slices.png',
          category: 'vehicle',
          sliceW: 22,
          sliceH: 40,
          sliceCount: 15,
        },
      },
    };
    assetsAny.textures.set('vehicles/sedan', normalTex);
    assetsAny.textures.set('vehicles/sedan_burned', burnedTex);
    assetsAny.ready = true;

    const world = makeWorld();
    world.vehicles.clear();
    const car = world.spawnVehicle('sedan', 80, 80, 0);
    world.explodeVehicle(car);

    renderer.sync(world, 1 / 60);

    const vehicleGroup = renderer.group.children.find(
      (c) => c instanceof THREE.Group && c.renderOrder === RENDER_LAYERS.VEHICLE.renderOrder,
    ) as THREE.Group | undefined;
    expect(vehicleGroup).toBeDefined();
    expect(vehicleGroup!.visible).toBe(true);
    const stackMesh = vehicleGroup!.userData.stackMesh as THREE.Mesh;
    expect((stackMesh.material as THREE.MeshLambertMaterial).map).toBe(burnedTex);
  });

  it('黒焦げ版車両は当たり判定があり、プレイヤー・NPC・他車両はすり抜けできない', () => {
    const world = makeWorld();
    world.vehicles.clear();

    // 1. プレイヤーが黒焦げ版車両に向かって歩いてもすり抜けられない
    const p1 = world.addPlayer('p1', 'Alice', false);
    const wreck = world.spawnVehicle('sedan', p1.x + 3.5, p1.y, 0);
    world.explodeVehicle(wreck);
    expect(wreck.exploded).toBe(true);

    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(p1.x).toBeLessThan(wreck.x - 1.5);

    // 2. NPC歩行者が黒焦げ版車両内部に配置・移動しても車体外周へ押し出される
    const ped = world.npcManager.spawnPedestrian('civilian', wreck.x, wreck.y);
    world.step(1 / 60);
    expect(Math.hypot(ped.x - wreck.x, ped.y - wreck.y)).toBeGreaterThan(0.8);

    // 3. 他の車両が黒焦げ版車両に向かって突っ込んでもすり抜けられない
    const mover = world.spawnVehicle('truck', wreck.x - 5.0, wreck.y, 0);
    mover.vx = 14;
    for (let i = 0; i < 30; i++) {
      world.step(1 / 60);
    }
    expect(mover.x).toBeLessThan(wreck.x - 1.0);
  });

  /**
   * 車両または黒焦げ残骸による銃弾遮蔽の検証
   *
   * 射線上に通常車両または爆破後の黒焦げ車両を配置してピストルを発射し、
   * 銃弾火花が発生しつつ背後の標的にダメージが通らないことを検証する。
   * テストケース内のループと条件分岐を分離して認知的複雑度を抑えるために定義。
   * @param useWreck - true の場合は車両を爆破して黒焦げ状態にしてから検証する
   */
  function assertVehicleBlocksBullets(useWreck: boolean): void {
    const world = makeWorld();
    world.vehicles.clear();

    const shooter = world.addPlayer('shooter', 'Shooter', false);
    const target = world.addPlayer('target', 'Target', false);
    // 射線上に車両を配置 (shooter -> car -> target)
    target.x = shooter.x + 8.0;
    target.y = shooter.y;
    target.invulnTimer = 0;
    const car = world.spawnVehicle('sedan', shooter.x + 4.0, shooter.y, Math.PI / 2);
    if (useWreck) {
      world.explodeVehicle(car);
      // 爆風ダメージをリセットしてから射撃テストを行う
      shooter.hp = 100;
      shooter.alive = true;
      target.hp = 100;
      target.alive = true;
      target.invulnTimer = 0;
    }

    shooter.weapons = [{ id: 'pistol', ammo: 10 }];
    shooter.activeWeaponIndex = 0;
    shooter.fireCooldown = 0;

    let sawBulletSpark = false;
    for (let i = 0; i < 30; i++) {
      world.applyInput('shooter', {
        seq: i + 1,
        moveX: 0,
        moveY: 0,
        aimAngle: 0,
        actions: i === 0 ? InputAction.FIRE : 0,
      });
      world.step(1 / 60);
      if (world.recentSparks.some((s) => s.kind === 'bullet_spark')) {
        sawBulletSpark = true;
      }
    }

    // 車両 / 黒焦げ車両が銃弾を遮るため、向こう側の target は被弾しない
    expect(target.hp).toBe(100);
    expect(sawBulletSpark).toBe(true);
  }

  it('通常車両および黒焦げ版車両は銃弾を遮り、向こう側の標的にすり抜けない', () => {
    for (const useWreck of [false, true]) {
      assertVehicleBlocksBullets(useWreck);
    }
  });

  /**
   * 対象座標から最も遠いマップスポーン地点を返す。
   * ランダムな座標オフセットによるマップ外・危険地帯への移動と意図しない死亡リスポーンを防ぐため。
   * @param world テスト用ワールドインスタンス
   * @param x 基準X座標
   * @param y 基準Y座標
   * @returns 最も遠いスポーン地点の座標
   */
  function findFarthestSpawnPoint(world: WorldState, x: number, y: number): { x: number; y: number } {
    return world.map.spawnPoints.reduce((best, sp) =>
      Math.hypot(sp.x - x, sp.y - y) > Math.hypot(best.x - x, best.y - y) ? sp : best,
    );
  }

  it('黒焦げ版車両は20秒経過してもプレイヤーが近く(DESPAWN_DISTANCE以内)にいる間は消滅せず、遠方へ離れるとデスポーンする', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const baseSp = world.map.spawnPoints[0];
    p1.x = baseSp.x;
    p1.y = baseSp.y;
    const car = world.spawnVehicle('sedan', p1.x + 10, p1.y, 0);
    world.explodeVehicle(car);
    expect(car.exploded).toBe(true);

    // プレイヤーが近くにいる状態で21秒経過してもまだ消滅していないこと
    for (let i = 0; i < 84; i++) {
      world.step(0.25);
    }
    expect(world.vehicles.has(car.id)).toBe(true);

    // プレイヤーが DESPAWN_DISTANCE (140m) より遠方へ離れるとデスポーンすること
    const farSp = findFarthestSpawnPoint(world, car.x, car.y);
    expect(Math.hypot(farSp.x - car.x, farSp.y - car.y)).toBeGreaterThan(140);
    p1.x = farSp.x;
    p1.y = farSp.y;
    world.step(1 / 60);
    expect(world.vehicles.has(car.id)).toBe(false);
  });

  it('黒焦げ版車両は20秒経過する前であればプレイヤーが遠方へ離れてもまだデスポーンしない', () => {
    const world = makeWorld();
    world.vehicles.clear();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const baseSp = world.map.spawnPoints[0];
    p1.x = baseSp.x;
    p1.y = baseSp.y;
    const car = world.spawnVehicle('sedan', p1.x + 10, p1.y, 0);
    // isNpc=true の車両でも爆発後は一定時間(20秒)経過するまで残ること
    car.isNpc = true;
    world.explodeVehicle(car);

    // 爆発直後にプレイヤーが遠方(安全なスポーン地点)へ離れても、10秒経過時点ではまだ残っている
    const farSp = findFarthestSpawnPoint(world, car.x, car.y);
    expect(Math.hypot(farSp.x - car.x, farSp.y - car.y)).toBeGreaterThan(140);
    p1.x = farSp.x;
    p1.y = farSp.y;
    for (let i = 0; i < 40; i++) {
      world.step(0.25);
    }
    expect(world.vehicles.has(car.id)).toBe(true);

    // 合計21秒経過するとデスポーンすること
    for (let i = 0; i < 44; i++) {
      world.step(0.25);
    }
    expect(world.vehicles.has(car.id)).toBe(false);
  });
});
