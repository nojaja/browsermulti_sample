import { describe, expect, it } from 'vitest';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

/**
 * テスト用ワールド生成
 *
 * shibuya マップのテスト用 WorldState を生成する。
 * スポーン位置の可視範囲外判定を検証するテスト用に定義。
 * @param copsEnabled - 警察システムを有効にするかどうか（省略時は true）
 * @returns テスト用に初期化された WorldState インスタンス
 */
/**
 * テスト用ワールド生成
 * @param copsEnabled - 警察を有効にするか
 * @param seed - 乱数シード（未指定は既定シード）
 * @returns ワールド
 */
function makeWorld(copsEnabled = true, seed?: number) {
  return new WorldState(
    testMatchConfig({ copsEnabled, maxWantedLevel: 6 }),
    { seed },
  );
}

describe('すべてのNPC・プレイヤー・車両のスポーン可視範囲外 (> 28m) ルール', () => {
  it('初回スポーン位置も固定1点ではなく複数候補からランダムに選択される', () => {
    const keys = new Set<string>();
    // シードごとに候補から選ばれる地点が変わる（同じシードなら同じ地点）
    for (let i = 0; i < 20 && keys.size < 4; i++) {
      const world = makeWorld(true, i + 1);
      const p1 = world.addPlayer('p1', 'Alice', false);
      keys.add(`${Math.round(p1.x)},${Math.round(p1.y)}`);
    }
    expect(keys.size).toBeGreaterThanOrEqual(2);
  }, 60000);

  it('2人目以降のプレイヤー初期スポーンは既存プレイヤーの可視範囲外 (> 28m) で行われる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    // 次のスポーン候補の近くに p1 を移動させても、その可視範囲内にはスポーンしないこと
    const nextCandidate = world.map.spawnPoints[1 % world.map.spawnPoints.length];
    p1.x = nextCandidate.x;
    p1.y = nextCandidate.y;

    const p2 = world.addPlayer('p2', 'Bob', false);
    expect(Math.hypot(p2.x - p1.x, p2.y - p1.y)).toBeGreaterThan(28);

    const bot = world.addPlayer('bot1', 'Bot-1', true);
    expect(Math.hypot(bot.x - p1.x, bot.y - p1.y)).toBeGreaterThan(28);
    expect(Math.hypot(bot.x - p2.x, bot.y - p2.y)).toBeGreaterThan(28);
  });

  it('プレイヤーのリスポーンはすべての他プレイヤーの可視範囲外 (> 28m) で行われる', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);

    // 複数回リスポーンしても常に他プレイヤーの可視範囲外であること
    for (let cycle = 0; cycle < 5; cycle++) {
      // 他プレイヤーを直前のリスポーン地点の近くに移動させても、次のリスポーンは可視範囲外になること
      p2.x = p1.x;
      p2.y = p1.y;

      p1.alive = false;
      p1.hp = 0;
      p1.respawnTimer = 0.05;
      world.step(0.1);

      expect(p1.alive).toBe(true);
      expect(Math.hypot(p1.x - p2.x, p1.y - p2.y)).toBeGreaterThan(28);
    }
  });

  /**
   * 新規スポーン NPC 車両・歩行者の可視範囲外検証
   *
   * ステップ中に新規出現した NPC 車両と歩行者が p1, p2 双方から 28m 超離れているか検証する。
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
  function assertSpawnsOutsideView(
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

  it('死亡中（リスポーン待機中）のプレイヤーに対してもNPC・車両は可視範囲外 (> 28m) にスポーンする', () => {
    const world = makeWorld(false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p1.x = 40;
    p1.y = 40;
    p2.x = 90;
    p2.y = 90;

    // p1 が死亡してリスポーン待機中
    p1.alive = false;
    p1.hp = 0;
    p1.respawnTimer = 3.0;

    const initialVehicleIds = new Set(world.vehicles.keys());
    const initialPedIds = new Set(world.npcManager.pedestrians.map((p) => p.id));

    for (let i = 0; i < 120; i++) {
      const beforeV = new Set(world.vehicles.keys());
      const beforeP = new Set(world.npcManager.pedestrians.map((p) => p.id));
      world.step(1 / 60);
      assertSpawnsOutsideView(world, initialVehicleIds, beforeV, initialPedIds, beforeP, p1, p2);
    }
  });

  it('緊急車両（救急車・消防車）もすべてのプレイヤー（死亡中含む）の可視範囲外 (> 28m) にスポーンする', () => {
    const world = makeWorld(false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p1.x = 50;
    p1.y = 50;
    p1.alive = false;
    p1.respawnTimer = 3.0;
    p2.x = 80;
    p2.y = 80;

    const amb = world.npcManager.dispatchEmergencyVehicle('ambulance', 50, 50)!;
    expect(Math.hypot(amb.x - p1.x, amb.y - p1.y)).toBeGreaterThan(28);
    expect(Math.hypot(amb.x - p2.x, amb.y - p2.y)).toBeGreaterThan(28);

    const ft = world.npcManager.dispatchEmergencyVehicle('firetruck', 80, 80)!;
    expect(Math.hypot(ft.x - p1.x, ft.y - p1.y)).toBeGreaterThan(28);
    expect(Math.hypot(ft.x - p2.x, ft.y - p2.y)).toBeGreaterThan(28);
  });

  it('車両で高速走行中のプレイヤーに対しても描画距離内（カメラ先読み＋ズーム範囲内）に車両・NPCはスポーンしない', () => {
    const world = makeWorld(false);
    const p1 = world.addPlayer('p1', 'Driver', false);
    const car = world.spawnVehicle('sports', p1.x, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 28;
    car.vy = 0;

    // プレイヤー前方 42m（高速走行時のカメラ描画範囲内）は可視範囲外判定が false になること
    expect(world.isOutsideAllPlayersVisibility(p1.x + 42, p1.y)).toBe(false);
  });
});
