import { describe, expect, it } from 'vitest';
import { PLAYER_COLORS, WANTED_LEVELS } from '../../../src/game-app/game/config/gameConfig';
import { DESPAWN_DISTANCE } from '../../../src/game-app/game/config/npcConfig';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { createTestMapProject } from '../../helpers/world/testMapProject';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';
import { createEmptyFlatWorld, mapCenter, setupPlayerWorld, TEST_DT, tickPlayer } from '../../helpers/world/worldStateTestKit';

/**
 * WorldState のエンティティ管理（連番・プレイヤー追加/削除・車両の破棄・列車の初期化）と、
 * 1 フレームの進行（試合終了後の停止・残骸の片付け・感電蓄積・バイオーム通知・手配度の自然減衰）を検証する。
 */

/**
 * 指定モードで平坦な公園マップのワールドを作る
 * @param mode 試合モード
 * @returns ワールド
 */
function makeWorldWithMode(mode: 'points' | 'tag'): WorldState {
  return new WorldState(
    testMatchConfig({ mode }),
    { project: createTestMapProject({ chunksX: 2, chunksY: 2 }) },
  );
}

/** 列車初期化（非公開）を呼ぶための型 */
type TrainInitAccess = { initTrainAtBorder(): void };

describe('WorldState のエンティティ連番', () => {
  it('数値連番と文字列 ID は同じカウンタから 1 ずつ増えて重複しない', () => {
    const world = createEmptyFlatWorld();
    const a = world.allocateNumericSeq();
    const b = world.allocateNumericSeq();
    const id = world.allocateEntityId('fx');
    expect(b).toBe(a + 1);
    expect(id).toBe(`fx_${a + 2}`);
  });
});

describe('WorldState.addPlayer / removePlayer', () => {
  it('希望色が使用済みなら空いている最小番号の色を割り当て、全色使用済みなら希望色のまま重複を許す', () => {
    const world = createEmptyFlatWorld();
    const first = world.addPlayer('a', 'a', false, 2);
    const second = world.addPlayer('b', 'b', false, 2);
    expect(first.colorIndex).toBe(2);
    expect(second.colorIndex).toBe(0);
    for (let i = 2; i < PLAYER_COLORS.length; i++) world.addPlayer(`x${i}`, 'x', false);
    const used = new Set(Array.from(world.players.values(), (p) => p.colorIndex));
    expect(used.size).toBe(PLAYER_COLORS.length);
    const extra = world.addPlayer('extra', 'extra', false, 3);
    expect(extra.colorIndex).toBe(3);
  });

  it('タグモードでは最初に参加したプレイヤーだけが鬼になり、ポイントモードでは誰も鬼にならない', () => {
    const tag = makeWorldWithMode('tag');
    expect(tag.addPlayer('a', 'a', false).isTagTarget).toBe(true);
    expect(tag.addPlayer('b', 'b', false).isTagTarget).toBe(false);
    const points = makeWorldWithMode('points');
    expect(points.addPlayer('a', 'a', false).isTagTarget).toBe(false);
  });

  it('運転中のプレイヤーを削除すると車両の運転者が空き、同乗者の削除では運転者は変わらない', () => {
    const world = createEmptyFlatWorld();
    const driver = world.addPlayer('d', 'd', false);
    const passenger = world.addPlayer('q', 'q', false);
    const car = world.spawnVehicle('taxi', driver.x, driver.y, 0);
    car.driverId = driver.id;
    driver.vehicleId = car.id;
    passenger.vehicleId = car.id;

    expect(world.removePlayer('q')).toBe(passenger);
    expect(passenger.vehicleId).toBeNull();
    expect(car.driverId).toBe('d');
    world.removePlayer('d');
    expect(car.driverId).toBeNull();
    expect(world.removePlayer('d')).toBeUndefined();
  });

  it('削除したプレイヤーだけが戦闘員一覧から外れる（先頭のプレイヤーでも外れる）', () => {
    const world = createEmptyFlatWorld();
    world.addPlayer('a', 'a', false);
    world.addPlayer('b', 'b', false);
    world.removePlayer('a');
    expect(world.rules.combatants.map((c) => c.id)).toEqual(['b']);
  });

  it('読み込み中のプレイヤーの入力は受け付けない', () => {
    const { world, p } = setupPlayerWorld();
    p.loading = true;
    const startX = p.x;
    tickPlayer(world, { moveX: 1 });
    expect(p.x).toBe(startX);
  });
});

describe('WorldState の列車', () => {
  /**
   * 境界付きのプレイ範囲と列車の巡回ウェイポイントを与えて列車を初期化する
   * @param outside 範囲外に置くウェイポイントの方向（null なら全て範囲内）
   * @param hasBorder プレイ範囲に境界があるか
   * @returns ワールド
   */
  function initTrain(outside: 'minX' | 'maxX' | 'minY' | 'maxY' | null, hasBorder = true): WorldState {
    const world = createEmptyFlatWorld();
    const c = mapCenter(world);
    const bounds = { minX: c.x - 20, maxX: c.x + 20, minY: c.y - 20, maxY: c.y + 20 };
    world.map.playableBounds = { ...bounds, hasBorder };
    const out: Record<string, { x: number; y: number }> = {
      minX: { x: bounds.minX - 5, y: c.y },
      maxX: { x: bounds.maxX + 5, y: c.y },
      minY: { x: c.x, y: bounds.minY - 5 },
      maxY: { x: c.x, y: bounds.maxY + 5 },
    };
    world.map.trainLoopWaypoints = [
      { x: c.x, y: c.y },
      { x: c.x + 1, y: c.y },
      outside ? out[outside] : { x: c.x + 2, y: c.y },
      { x: c.x + 3, y: c.y },
    ];
    (world as unknown as TrainInitAccess).initTrainAtBorder();
    return world;
  }

  it.each(['minX', 'maxX', 'minY', 'maxY'] as const)(
    'プレイ範囲外（%s 側）のウェイポイントから走り始め、次のウェイポイントへ向かう',
    (side) => {
      const world = initTrain(side);
      const rail = world.getRailVehicle();
      const wp = world.map.trainLoopWaypoints[2];
      expect(rail?.x).toBeCloseTo(wp.x, 6);
      expect(rail?.y).toBeCloseTo(wp.y, 6);
      expect(rail?.waypointIndex).toBe(3);
      expect(rail?.active).toBe(true);
    },
  );

  it('範囲外のウェイポイントが無い・境界が無い場合は先頭のウェイポイントから走り始める', () => {
    for (const world of [initTrain(null), initTrain('maxX', false)]) {
      const rail = world.getRailVehicle();
      expect(rail?.x).toBeCloseTo(world.map.trainLoopWaypoints[0].x, 6);
      expect(rail?.waypointIndex).toBe(1);
    }
  });

  it('ウェイポイントが 2 点の路線でも列車を置き、1 点以下なら置かない', () => {
    const world = createEmptyFlatWorld();
    const c = mapCenter(world);
    world.map.trainLoopWaypoints = [{ x: c.x, y: c.y }];
    (world as unknown as TrainInitAccess).initTrainAtBorder();
    expect(world.getRailVehicle()).toBeNull();
    world.map.trainLoopWaypoints = [
      { x: c.x, y: c.y },
      { x: c.x + 5, y: c.y },
    ];
    (world as unknown as TrainInitAccess).initTrainAtBorder();
    expect(world.getRailVehicle()?.waypointIndex).toBe(1);
  });

  it('列車を破棄すると列車の参照が外れ、ほかの車両の破棄では残る', () => {
    const world = initTrain(null);
    const rail = world.getRailVehicle();
    const car = world.spawnVehicle('taxi', 10, 10, 0);
    world.despawnVehicle(car.id);
    expect(world.getRailVehicle()).toBe(rail);
    expect(world.getRailVehicles()).toEqual([rail]);
    world.despawnVehicle(rail?.id ?? '');
    expect(world.getRailVehicle()).toBeNull();
    expect(world.getRailVehicles()).toEqual([]);
  });

  it('毎フレーム列車が進む', () => {
    const world = initTrain(null);
    const rail = world.getRailVehicle();
    const startX = rail?.x ?? 0;
    for (let i = 0; i < 30; i++) world.step(TEST_DT);
    expect(rail?.x).not.toBeCloseTo(startX, 3);
  });
});

describe('WorldState のエディタ配置車両', () => {
  /** 配置車両の初期化と再配置（非公開）を呼ぶための型 */
  type PlacedAccess = { initPlacedVehicles(): void; updatePlacedVehicleRespawns(dt: number): void };

  /**
   * 指定の配置車両を置いたワールドを作る
   * @param spawns 配置車両
   * @returns ワールドと、非公開処理の呼び出し口
   */
  function makePlacedWorld(spawns: Array<Record<string, unknown>>) {
    const world = createEmptyFlatWorld();
    world.map.vehicleSpawns = spawns as unknown as typeof world.map.vehicleSpawns;
    const access = world as unknown as PlacedAccess;
    access.initPlacedVehicles();
    return { world, access };
  }

  it('有限の高さだけを採用し、未知の種類はタクシー、種類なしは置かない', () => {
    const base = { x: 20, y: 30, angle: 0.5 };
    const { world } = makePlacedWorld([
      { ...base, category: 'bus', z: 7 },
      { ...base, category: 'police', z: Number.NaN },
      { ...base, category: 'no_such_car' },
      { ...base },
    ]);
    const placed = Array.from(world.vehicles.values());
    expect(placed.map((v) => v.category)).toEqual(['bus', 'police', 'taxi']);
    expect(placed[0].z).toBe(7);
    expect(Number.isFinite(placed[1].z)).toBe(true);
    expect(placed.every((v) => v.x === 20 && v.y === 30 && v.angle === 0.5)).toBe(true);
  });

  it('消えた車両だけを元の場所へ 0.6 秒の間隔で置き直す', () => {
    const { world, access } = makePlacedWorld([
      { x: 20, y: 30, angle: 0, category: 'bus' },
      { x: 50, y: 30, angle: 0, category: 'taxi' },
    ]);
    const [bus, taxi] = Array.from(world.vehicles.values());
    access.updatePlacedVehicleRespawns(10);
    expect(world.vehicles.size).toBe(2);
    world.despawnVehicle(bus.id);
    access.updatePlacedVehicleRespawns(0.5);
    expect(world.vehicles.size).toBe(1);
    access.updatePlacedVehicleRespawns(0.11);
    const now = Array.from(world.vehicles.values());
    expect(now.map((v) => v.category).sort()).toEqual(['bus', 'taxi']);
    expect(now).toContain(taxi);
    expect(now.find((v) => v.category === 'bus')).toMatchObject({ x: 20, y: 30 });
  });
});

describe('WorldState の車両の奪取', () => {
  it('運転権を他人に取られたプレイヤーは車の横へ降ろされる', () => {
    const { world, p } = setupPlayerWorld();
    const car = world.spawnVehicle('taxi', p.x, p.y, 0);
    p.vehicleId = car.id;
    car.driverId = 'someone';
    tickPlayer(world);
    expect(p.vehicleId).toBeNull();
    expect(Math.hypot(p.x - car.x, p.y - car.y)).toBeGreaterThan(1.5);
  });
});

describe('WorldState.step の進行', () => {
  it('試合が終わった後は時間もルールも進まない', () => {
    const world = createEmptyFlatWorld();
    world.step(0.5);
    expect(world.rules.elapsedSec).toBe(0.5);
    world.rules.tick(1000);
    expect(world.rules.isFinished()).toBe(true);
    const elapsed = world.elapsedSec;
    world.step(0.5);
    expect(world.elapsedSec).toBe(elapsed);
  });

  it('爆発後の残骸は残骸時間が尽き、生きたプレイヤー全員から離れていれば片付けられる', () => {
    const { world, p } = setupPlayerWorld();
    const wreck = world.spawnVehicle('taxi', p.x + DESPAWN_DISTANCE, p.y, 0);
    wreck.exploded = true;
    wreck.wreckTimer = 0.5;
    world.step(0.5);
    expect(world.vehicles.has(wreck.id)).toBe(true);

    p.x = wreck.x - DESPAWN_DISTANCE - 1;
    world.step(0.5);
    expect(world.vehicles.has(wreck.id)).toBe(false);
  });

  it('残骸のすぐ近くにいても死亡中のプレイヤーは片付けを止めない', () => {
    const { world, p } = setupPlayerWorld();
    const wreck = world.spawnVehicle('taxi', p.x + 3, p.y, 0);
    wreck.exploded = true;
    wreck.wreckTimer = 0;
    p.alive = false;
    p.respawnTimer = 100;
    world.step(TEST_DT);
    expect(world.vehicles.has(wreck.id)).toBe(false);
  });

  it('このフレームに感電しなかったプレイヤーの感電蓄積は 0 に戻る', () => {
    const { world, p } = setupPlayerWorld();
    p.shockProgress = 0.7;
    world.step(TEST_DT);
    expect(p.shockProgress).toBe(0);
  });

  it('生きているプレイヤーには入ったバイオームの通知を一度だけ出し、死亡中のプレイヤーには出さない', () => {
    const { world, p } = setupPlayerWorld();
    const dead = world.addPlayer('dead', 'dead', false);
    dead.alive = false;
    dead.respawnTimer = 100;
    world.step(TEST_DT);
    const notices = world.recentHudNotices.filter((n) => n.kind === 'biome');
    expect(notices.map((n) => n.playerId)).toEqual([p.id]);
    world.step(TEST_DT);
    expect(world.recentHudNotices.filter((n) => n.kind === 'biome')).toEqual([]);
  });
});

describe('WorldState 手配度★1の自然減衰', () => {
  const cooldownSec = WANTED_LEVELS[0].cooldownSec;

  it('警察に見られていなければ冷却時間ちょうどで手配が解除される', () => {
    const { world, p } = setupPlayerWorld();
    p.wantedLevel = 1;
    p.wantedCooldownTimer = cooldownSec - 0.5;
    tickPlayer(world, {}, 0.25);
    expect(p.wantedLevel).toBe(1);
    tickPlayer(world, {}, 0.25);
    expect(p.wantedLevel).toBe(0);
  });

  it('警察に見られている間は冷却タイマーが 0 に戻り、手配が続く', () => {
    const { world, p } = setupPlayerWorld();
    p.wantedLevel = 1;
    p.wantedCooldownTimer = cooldownSec - 0.1;
    world.npcManager.policeSpottingPlayer.set(p.id, true);
    tickPlayer(world, {}, 0.5);
    expect(p.wantedLevel).toBe(1);
    expect(p.wantedCooldownTimer).toBe(0);
  });
});
