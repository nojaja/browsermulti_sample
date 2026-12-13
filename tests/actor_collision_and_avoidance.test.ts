import { describe, expect, it } from 'vitest';
import { WorldState } from '../src/game-app/game/WorldState';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * 各テストケースで共通の初期環境を手軽に用意するために定義。
 * @returns テスト用に初期化された WorldState インスタンス
 */
function createTestWorld() {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

/**
 * 障害物のない平坦な座標の探索
 *
 * テスト用に周囲に障害物のない平坦な座標（歩道または道路）を探索して返す。
 * アクター同士の衝突や回避行動の検証で安全な配置位置を確保するために定義。
 * @param world - 探索対象の WorldState インスタンス
 * @returns 見つかった開放座標。見つからない場合はフォールバック座標
 */
/**
 * 指定座標と上下左右4mが開けているか判定する
 * @param world - 探索対象の WorldState インスタンス
 * @param cx - 中心 X 座標
 * @param cy - 中心 Y 座標
 * @returns 周囲が開けていれば true
 */
function isSpotOpen(world: WorldState, cx: number, cy: number): boolean {
  const baseZ = world.getGroundElevationAt(cx, cy);
  /**
   * 障害物が無く平坦か判定する
   * @param x X座標
   * @param y Y座標
   * @returns 平坦かつ開放されていれば true
   */
  const flat = (x: number, y: number): boolean =>
    !world.isPointBlocked(x, y, 2.0, baseZ) &&
    !world.roadSurfaces?.isRoad(x, y) &&
    Math.abs(world.getGroundElevationAt(x, y) - baseZ) < 0.01;
  return flat(cx, cy) && flat(cx + 4, cy) && flat(cx - 4, cy) && flat(cx, cy + 4) && flat(cx, cy - 4);
}

/**
 * 開放地点を探索する
 * @param world - 探索対象の WorldState インスタンス
 * @returns 見つかった開放座標
 */
function findOpenSpot(world: WorldState): { x: number; y: number } {
  const { map } = world;
  const pb = map.playableBounds;
  const pad = pb?.hasBorder;
  const minTx = pad ? Math.ceil(pb.minX / map.tileSize) + 2 : 4;
  const maxTx = pad ? Math.floor(pb.maxX / map.tileSize) - 2 : map.width - 4;
  const minTy = pad ? Math.ceil(pb.minY / map.tileSize) + 2 : 4;
  const maxTy = pad ? Math.floor(pb.maxY / map.tileSize) - 2 : map.height - 4;
  for (let ty = minTy; ty < maxTy; ty++) {
    for (let tx = minTx; tx < maxTx; tx++) {
      const cx = (tx + 0.5) * map.tileSize;
      const cy = (ty + 0.5) * map.tileSize;
      if (isSpotOpen(world, cx, cy)) {
        return { x: cx, y: cy };
      }
    }
  }
  return { x: 100, y: 100 };
}

describe('NPC・プレイヤー間の重なり防止・押し出し・左右回避行動', () => {
  it('プレイヤー同士は重なることができず、押されたプレイヤーは押し出される', () => {
    const world = createTestWorld();
    const spot = findOpenSpot(world);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);

    p1.x = spot.x - 1.5;
    p1.y = spot.y;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);
    p2.x = spot.x;
    p2.y = spot.y;
    p2.z = world.getGroundElevationAt(p2.x, p2.y);
    p2.z = 0;

    const initialP2X = p2.x;

    // p1 が静止している p2 に向かって右へ走り続ける
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      world.applyInput('p2', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: Math.PI, actions: 0 });
      world.step(1 / 60);

      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      // 共通キャラクター半径 0.4 * 2 = 0.80m 未満にめり込まないこと
      expect(dist).toBeGreaterThanOrEqual(0.78);
    }

    // p2 が右方向へ押し出されていること
    expect(p2.x).toBeGreaterThan(initialP2X + 0.5);
  });

  it('プレイヤーとNPCは重なることができず、押された場合は押し出される', () => {
    const world = createTestWorld();
    const spot = findOpenSpot(world);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x - 1.5;
    p1.y = spot.y;
    p1.z = 0;

    const ped = world.npcManager.spawnPedestrian('civilian', spot.x, spot.y);
    ped.state = 'wait_crosswalk'; // その場にとどまらせる
    const initialPedX = ped.x;

    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);

      const dist = Math.hypot(ped.x - p1.x, ped.y - p1.y);
      // 共通キャラクター半径 0.4 + 0.4 = 0.80m 未満に重ならないこと
      expect(dist).toBeGreaterThanOrEqual(0.78);
    }

    // 押されたNPCが右方向へ押し出されていること
    expect(ped.x).toBeGreaterThan(initialPedX + 0.5);
  });

  it('NPC同士（通常NPC・警官・ガード含む）もお互いに重なることができない', () => {
    const world = createTestWorld();
    const spot = findOpenSpot(world);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x - 5.0;
    p1.y = spot.y;

    // 同じターゲットや同じ位置へ向かう複数のNPCを近接配置
    const ped1 = world.npcManager.spawnPedestrian('civilian', spot.x - 0.5, spot.y);
    ped1.state = 'walk';
    ped1.angle = 0;
    const ped2 = world.npcManager.spawnPedestrian('civilian', spot.x + 0.5, spot.y);
    ped2.state = 'walk';
    ped2.angle = Math.PI;

    // ガードも召喚して同じ場所に置く
    world.summonHansya('p1');
    for (const g of world.guards) {
      g.x = spot.x;
      g.y = spot.y;
    }

    for (let i = 0; i < 45; i++) {
      world.step(1 / 60);

      // ped1 と ped2 が重ならない
      expect(Math.hypot(ped1.x - ped2.x, ped1.y - ped2.y)).toBeGreaterThanOrEqual(0.78);

      // ガード同士も重ならない
      for (let a = 0; a < world.guards.length; a++) {
        for (let b = a + 1; b < world.guards.length; b++) {
          const d = Math.hypot(world.guards[a].x - world.guards[b].x, world.guards[a].y - world.guards[b].y);
          expect(d).toBeGreaterThanOrEqual(0.78);
        }
      }
    }
  });

  it('押し出されても壁（建物タイル）や停止車両の内部へめり込まない', () => {
    const world = createTestWorld();
    const spot = findOpenSpot(world);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', spot.x + 1.8, spot.y, Math.PI / 2);

    p1.x = spot.x - 1.5;
    p1.y = spot.y;
    const ped = world.npcManager.spawnPedestrian('civilian', spot.x, spot.y);
    ped.state = 'wait_crosswalk';

    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    // プレイヤーとNPCが重ならず、かつどちらも車の内部へ押し込まれていない
    expect(Math.hypot(ped.x - p1.x, ped.y - p1.y)).toBeGreaterThanOrEqual(0.83);
    expect(ped.x).toBeLessThan(car.x);
  });

  it('歩行中のNPCは前方にプレイヤーがいると左右によける行動をとって通り過ぎる', () => {
    const world = createTestWorld();
    const spot = findOpenSpot(world);
    const p1 = world.addPlayer('p1', 'Alice', false);
    // プレイヤーは正面に静止
    p1.x = spot.x + 2.0;
    p1.y = spot.y;

    const ped = world.npcManager.spawnPedestrian('civilian', spot.x, spot.y);
    ped.state = 'walk';
    ped.angle = 0; // 右向きに歩く（正面にプレイヤーがいる）

    let maxLateralOffset = 0;
    for (let i = 0; i < 180; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: Math.PI, actions: 0 });
      world.step(1 / 60);
      const lat = Math.abs(ped.y - spot.y);
      if (lat > maxLateralOffset) maxLateralOffset = lat;
    }

    // 左右によけたため Y方向に十分な回避変位が発生し、プレイヤーの奥側 (x > p1.x + 0.5) へ通り抜けている
    expect(maxLateralOffset).toBeGreaterThan(0.5);
    expect(ped.x).toBeGreaterThan(p1.x + 0.5);
  });

  it('正面から向かい合って歩く2体のNPCはお互いに左右によけてすれ違う', () => {
    const world = createTestWorld();
    const spot = findOpenSpot(world);

    const pedA = world.npcManager.spawnPedestrian('civilian', spot.x - 2.0, spot.y);
    pedA.state = 'walk';
    pedA.angle = 0; // 右へ

    const pedB = world.npcManager.spawnPedestrian('civilian', spot.x + 2.0, spot.y);
    pedB.state = 'walk';
    pedB.angle = Math.PI; // 左へ

    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
      expect(Math.hypot(pedA.x - pedB.x, pedA.y - pedB.y)).toBeGreaterThanOrEqual(0.78);
    }

    // すれ違いが完了していること
    expect(pedA.x).toBeGreaterThan(spot.x + 0.5);
    expect(pedB.x).toBeLessThan(spot.x - 0.5);
  });

  it('追跡・移動中のNPCも進路上に別のNPCがいる場合は左右によけて迂回する', () => {
    const world = createTestWorld();
    const spot = findOpenSpot(world);
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x + 4.0;
    p1.y = spot.y;

    // 進路上の真ん中に別のNPCが立っている
    const blocker = world.npcManager.spawnPedestrian('civilian', spot.x + 1.8, spot.y);
    blocker.state = 'wait_crosswalk';

    const chaser = world.npcManager.spawnPedestrian('cop', spot.x, spot.y);
    chaser.state = 'arrest';
    chaser.targetId = p1.id;

    let maxLateralOffset = 0;
    for (let i = 0; i < 90; i++) {
      world.step(1 / 60);
      const lat = Math.abs(chaser.y - spot.y);
      if (lat > maxLateralOffset) maxLateralOffset = lat;
      expect(Math.hypot(chaser.x - blocker.x, chaser.y - blocker.y)).toBeGreaterThanOrEqual(0.78);
    }

    // blockerを左右によけて迂回した
    expect(maxLateralOffset).toBeGreaterThan(0.35);
  });
});
