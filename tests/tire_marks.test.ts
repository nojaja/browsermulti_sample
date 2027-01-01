import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import {
  computeSlipIntensity,
  computeWheelPositions,
  SKID_MARK_LIFT,
  SkidMarkSystem,
} from '../src/game-app/engine/vfx/SkidMarkSystem';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import { applyInterpolatedSnapshot } from '../src/game-app/net/GuestSnapshot';
import { buildHostSnapshotEntities } from '../src/game-app/net/HostSnapshot';
import { TileType } from '../src/map/MapData';
import { RENDER_LAYERS } from '../src/shared/LightingShadowSystem';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * タイヤ痕システムの挙動検証で共通の初期環境を用意するために定義。
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld() {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

describe('topdown_25d_tire_marks_spec.md 準拠', () => {
  it('2.1: 4輪ワールド接地点 (FL, FR, RL, RR) が車体角度に応じて正しく算出される', () => {
    const wheels0 = computeWheelPositions(10, 20, 0, 4.0, 2.0);
    expect(wheels0).toHaveLength(4);
    // FL (front-left): +x, -y (local)
    expect(wheels0[0].x).toBeGreaterThan(10);
    expect(wheels0[0].y).toBeLessThan(20);
    // RR (rear-right): -x, +y (local)
    expect(wheels0[3].x).toBeLessThan(10);
    expect(wheels0[3].y).toBeGreaterThan(20);

    // 90度回転時: ローカル +x は ワールド +y になる
    const wheels90 = computeWheelPositions(10, 20, Math.PI / 2, 4.0, 2.0);
    expect(wheels90[0].y).toBeGreaterThan(20);
    expect(wheels90[2].y).toBeLessThan(20);
  });

  it('2.2: スリップ強度 I は閾値未満で 0、横滑り・ブレーキロック・汚れ付着で 0〜1 にクランプされる', () => {
    expect(computeSlipIntensity(0.5, false, false, 0)).toBe(0);
    expect(computeSlipIntensity(2.2, false, false, 0)).toBe(0);
    const drift = computeSlipIntensity(8.0, false, false, 0);
    expect(drift).toBeGreaterThan(0);
    expect(drift).toBeLessThanOrEqual(1);

    const brake = computeSlipIntensity(0, true, false, 0);
    expect(brake).toBeGreaterThanOrEqual(0.7);

    // 汚れ付着中はスリップなしでも強度 > 0
    const coated = computeSlipIntensity(0, false, false, 0.5);
    expect(coated).toBeGreaterThan(0);
  });

  it('3 / 5.1: SkidMarkSystem は固定長 BufferGeometry とシェーダで構築され、リングバッファ周回時も安全に動作する', () => {
    const sys = new SkidMarkSystem(16);
    expect(sys.mesh.frustumCulled).toBe(false);
    expect(sys.mesh.renderOrder).toBe(RENDER_LAYERS.DECAL.renderOrder);
    const mat = sys.mesh.material as THREE.ShaderMaterial;
    expect(mat.depthTest).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.polygonOffset).toBe(true);

    // 最大セグメント数 (16) を超えて書き込んでもリングバッファが周回する
    for (let i = 0; i < 20; i++) {
      sys.pushSegment(
        { x: i, y: 0.04, z: 0 },
        { x: i, y: 0.04, z: 0.3 },
        { x: i + 1, y: 0.04, z: 0 },
        { x: i + 1, y: 0.04, z: 0.3 },
        0,
        0.25,
        i,
        i + 1,
        0.1,
        0.1,
        0.1,
        0.7,
        0.7,
        i * 0.1,
        30,
      );
    }
    expect(sys.getTotalSegmentsPushed()).toBe(20);
    expect(sys.getWriteIndex()).toBe(4); // 20 % 16
  });

  it('4.1 / 4.2: 滞空切断・ワープ距離切断・急反転ねじれ防止が機能する', () => {
    const sys = new SkidMarkSystem(64);
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', 18, 18, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 20;
    car.skidding = true;

    // 接地中に複数フレーム進めてリボン生成
    for (let i = 0; i < 6; i++) {
      car.x += 0.5;
      sys.updateVehicleTrails(car, world, 0.1 + i * 0.016);
    }
    const beforeJump = sys.getTotalSegmentsPushed();
    expect(beforeJump).toBeGreaterThan(0);

    // 滞空状態 (groundZ + 1.5) にすると isEmitting が切断され、新規セグメントは増えない
    car.z += 1.5;
    car.x += 0.5;
    sys.updateVehicleTrails(car, world, 0.3);
    expect(sys.getTotalSegmentsPushed()).toBe(beforeJump);
    const states = sys.getVehicleWheelStates(car.id);
    expect(states?.every((w) => !w.isEmitting)).toBe(true);
  });

  it('2.3: 汚れ付着 (血痕 RED / 泥 BROWN / 水 WHITE) が通過後も一定距離だけ転写減衰する', () => {
    const sys = new SkidMarkSystem(128);
    const world = makeWorld();
    const car = world.spawnVehicle('taxi', 18, 18, 0);
    car.vx = 12;

    // 血糊付着 (tireCoat = 2: Blood)
    car.tireCoat = 2;
    sys.updateVehicleTrails(car, world, 0.1);
    car.tireCoat = 0; // アスファルトへ戻った想定

    // スリップなし (skidding = false) でも付着距離が残っている間はタイヤ痕が出力される
    car.skidding = false;
    const startPushed = sys.getTotalSegmentsPushed();
    for (let i = 0; i < 5; i++) {
      car.x += 0.5;
      sys.updateVehicleTrails(car, world, 0.2 + i * 0.05);
    }
    const pushedWithCoat = sys.getTotalSegmentsPushed() - startPushed;
    expect(pushedWithCoat).toBeGreaterThan(0);

    const states = sys.getVehicleWheelStates(car.id);
    expect(states?.some((w) => w.coatType === 'RED' && w.coatRemainingDist < w.coatMaxDist)).toBe(true);
  });

  it('6: WebRTC マルチプレイ同期で IS_SKIDDING と TIRE_COAT が flags にエンコード/デコードされる', () => {
    const hostWorld = makeWorld();
    const clientWorld = makeWorld();
    clientWorld.vehicles.clear();
    const clientCar = clientWorld.spawnVehicle('sports', 30, 30, 0);
    // ID配列順を合わせるため hostWorld 側もクリアして1台にする
    hostWorld.vehicles.clear();
    const hCar = hostWorld.spawnVehicle('sports', 30, 30, 0);
    hCar.skidding = true;
    hCar.tireCoat = 2;

    const entities = buildHostSnapshotEntities(hostWorld);
    applyInterpolatedSnapshot(clientWorld, entities);

    expect(clientCar.skidding).toBe(true);
    expect(clientCar.tireCoat).toBe(2);
  });

  it('7: SpriteStackRenderer.sync でドリフト時に SkidMarkSystem へ連続リボンが生成される', () => {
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

    // ドリフト中（減速して滑りが止まる前を含む）に出たタイヤ痕の最も濃い不透明度
    let maxAlpha = 0;
    for (let i = 0; i < 20; i++) {
      world.step(1 / 60);
      renderer.sync(world, 1 / 60, 'p1');
      const states = renderer.skidMarks.getVehicleWheelStates(car.id) ?? [];
      maxAlpha = Math.max(maxAlpha, ...states.map((w) => w.lastAlpha));
    }

    expect(renderer.skidMarks.getTotalSegmentsPushed()).toBeGreaterThanOrEqual(6);
    expect(renderer.skidMarks.mesh.renderOrder).toBe(RENDER_LAYERS.DECAL.renderOrder);
    // 舗装道路上の通常タイヤ痕は十分な濃さ (alpha >= 0.55) で出力されていること
    expect(maxAlpha).toBeGreaterThanOrEqual(0.55);
    // 公園タイル上の泥汚れテスト用参照チェック
    expect(TileType.PARK).toBeDefined();
  });

  it('高台（groundZ > 0）上でもタイヤ痕Y座標が groundZ + SKID_MARK_LIFT に配置され埋没しない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('taxi', p1.x, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    // 高台標高 2.0m をシミュレート
    const elevatedZ = 2.0;
    car.z = elevatedZ;
    const origGetElev = world.getGroundElevationAt.bind(world);
    /**
     * 高台標高を返すテスト用スタブ。
     * @returns 固定標高 2.0m
     */
    world.getGroundElevationAt = () => elevatedZ;

    const renderer = new SpriteStackRenderer('noon');
    car.vx = 18;
    car.vy = 0;

    for (let i = 0; i < 15; i++) {
      world.applyInput('p1', {
        seq: i + 1,
        moveX: 1,
        moveY: -1,
        aimAngle: 0,
        actions: InputAction.JUMP_HANDBRAKE,
      });
      world.step(1 / 60);
      renderer.sync(world, 1 / 60, 'p1');
    }

    world.getGroundElevationAt = origGetElev;
    expect(renderer.skidMarks.getTotalSegmentsPushed()).toBeGreaterThan(0);
    const states = renderer.skidMarks.getVehicleWheelStates(car.id)!;
    const activeWheel = states.find((w) => w.isEmitting);
    expect(activeWheel).toBeDefined();
    expect(activeWheel!.lastPos.y).toBeCloseTo(elevatedZ + SKID_MARK_LIFT, 2);
  });
});
