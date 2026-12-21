import { describe, expect, it } from 'vitest';
import { SpriteStackRenderer } from '../../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../../src/game-app/game/WorldState';
import { PERF_TEST_MAP } from '../helpers/testMaps';

/**
 * 高負荷な検証用ワールドを生成する。
 * @param playerCount プレイヤー数
 * @param extraVehicles 追加車両数
 * @param extraPeds 追加歩行者数
 * @returns 構築された WorldState
 */
function createHeavyWorld(playerCount = 6, extraVehicles = 30, extraPeds = 80): WorldState {
  const world = new WorldState(
    {
      mode: 'points',
      mapId: PERF_TEST_MAP,
      targetValue: 100000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    },
    { seed: 12345 },
  );

  const p1 = world.addPlayer('p1', 'Human', false);
  for (let i = 1; i < playerCount; i++) {
    world.addPlayer(`bot_${i}`, `Bot-${i}`, true);
  }
  p1.wantedLevel = 3;

  for (let i = 0; i < extraVehicles; i++) {
    const angle = (i / extraVehicles) * Math.PI * 2;
    const dist = 12 + (i % 5) * 8;
    const vx = p1.x + Math.cos(angle) * dist;
    const vy = p1.y + Math.sin(angle) * dist;
    world.spawnVehicle(i % 4 === 0 ? 'police' : 'sedan', vx, vy, angle, i % 4 === 0);
  }

  for (let i = 0; i < extraPeds; i++) {
    const angle = (i / extraPeds) * Math.PI * 2;
    const dist = 5 + (i % 6) * 4;
    world.npcManager.spawnPedestrian(
      i % 5 === 0 ? 'cop' : 'civilian',
      p1.x + Math.cos(angle) * dist,
      p1.y + Math.sin(angle) * dist,
    );
  }

  return world;
}

/**
 * ワールドを指定ティック数だけ進める。
 * @param world 対象ワールド
 * @param playerId 入力対象プレイヤーID
 * @param startSeq 開始シーケンス番号
 * @param count 進めるティック数
 */
function runWorldTicks(world: WorldState, playerId: string, startSeq: number, count: number): void {
  for (let s = 0; s < count; s++) {
    const seq = startSeq + s;
    world.applyInput(playerId, {
      seq,
      moveX: Math.sin(seq * 0.1),
      moveY: -1,
      aimAngle: seq * 0.1,
      actions: seq % 10 === 0 ? 1 : 0,
    });
    world.step(1 / 60);
  }
}

describe('Detail Profile / サブフェーズ・近距離描画プロファイル (tests/stretch)', () => {
  it('WorldState.step() のサブフェーズ詳細プロファイル', () => {
    const world = createHeavyWorld(6, 30, 80);
    const p1 = world.players.get('p1')!;
    const steps = 180;

    runWorldTicks(world, p1.id, 0, 10);

    const timings: Record<string, number> = {};
    /**
     * メソッド呼び出し時間を計測するラッパー
     * @param obj 対象オブジェクト
     * @param key メソッド名
     * @param label 計測ラベル
     */
    const wrap = <T extends object>(obj: T, key: keyof T, label: string) => {
      const orig = obj[key] as (...args: unknown[]) => unknown;
      // リファクタでメソッドが移動・改名されたら計測が黙って 0ms にならないよう即失敗させる
      expect(typeof orig, `計測対象 ${label} (${String(key)}) が見つからない`).toBe('function');
      timings[label] = 0;
      /**
       * 計測付きプロキシ関数
       * @param args 元の引数リスト
       * @returns 元メソッドの戻り値
       */
      (obj[key] as unknown) = (...args: unknown[]) => {
        const t0 = performance.now();
        const res = orig.apply(obj, args);
        timings[label] += performance.now() - t0;
        return res;
      };
    };

    const wAny = world as unknown as Record<string, unknown>;
    const pedMgr = world.npcManager.pedManager as unknown as Record<string, unknown>;
    const pedDodge = pedMgr.dodge as object;
    const pedWalk = pedMgr.walkAndCarTheft as object;
    const pedCombat = pedMgr.combatAi as object;
    const trafficMgr = world.npcManager.trafficManager as unknown as Record<string, object>;
    const vehiclePhysics = wAny.vehiclePhysics as Record<string, unknown>;

    wrap(wAny.botAi as object, 'computeBotInput' as never, 'pv:botAi');
    wrap(world as never, 'updatePlayer' as never, 'pv:updatePlayer');
    wrap(wAny.vehiclePhysics as object, 'updateVehicle' as never, 'pv:updateVehicle');
    wrap(wAny.vehiclePhysics as object, 'stepVehicleSubMovement' as never, 'veh:subMove');
    wrap(wAny.vehiclePhysics as object, 'resolveVehicleBuildingCollisions' as never, 'veh:buildingCol');
    wrap(vehiclePhysics.pairAndExplosionResolver as object, 'resolveVehiclePlayerRamming' as never, 'veh:ramming');

    wrap(pedDodge, 'rebuildActorSpatialGrid' as never, 'ped:rebuildActorGrid');
    wrap(pedDodge, 'rebuildVehicleSpatialGrid' as never, 'ped:rebuildVehGrid');
    wrap(pedMgr, 'reactToFrameDangers' as never, 'ped:reactDangers');
    wrap(pedWalk, 'updateWalkingPedestrian' as never, 'ped:walk');
    wrap(pedWalk, 'tryTransitionWalkingRole' as never, 'ped:walkRole');
    wrap(pedWalk, 'resolveWalkingCrosswalkOrTurn' as never, 'ped:walkCross');
    wrap(pedDodge, 'steerPedAroundObstacles' as never, 'ped:steer');
    wrap(pedDodge, 'findNearestBlockingVehicle' as never, 'ped:steerVeh');
    wrap(pedDodge, 'resolveBuildingDodgeAngle' as never, 'ped:steerBld');
    wrap(pedDodge, 'findNearestBlockingActor' as never, 'ped:steerAct');
    wrap(pedMgr, 'updateFleePedestrian' as never, 'ped:flee');
    wrap(pedCombat, 'updateCombatOrArrestPedestrian' as never, 'ped:combat');
    wrap(world as never, 'moveActorOnFoot' as never, 'world:moveActorOnFoot');

    wrap(trafficMgr.spawner, 'manageTrafficPopulation' as never, 'tr:managePop');
    wrap(trafficMgr.driving, 'driveNpcVehicleForward' as never, 'tr:driveForward');
    wrap(trafficMgr.avoidance, 'hasActorAhead' as never, 'tr:hasActorAhead');
    wrap(trafficMgr.driving, 'shouldYieldToNearbySiren' as never, 'tr:yieldSiren');

    // ラッパーなしの純粋な step() スループット計測
    const pureWorld = createHeavyWorld(6, 30, 80);
    const pureP1 = pureWorld.players.get('p1')!;
    runWorldTicks(pureWorld, pureP1.id, 0, 40);
    const tPure0 = performance.now();
    runWorldTicks(pureWorld, pureP1.id, 40, steps);
    const pureTotalMs = performance.now() - tPure0;

    const tTotal0 = performance.now();
    runWorldTicks(world, p1.id, 10, steps);
    const totalMs = performance.now() - tTotal0;

    console.log(
      `[DETAIL_PROFILE] pure(${steps})=${pureTotalMs.toFixed(2)}ms (${(pureTotalMs / steps).toFixed(3)}ms/tick) | wrapped=${totalMs.toFixed(2)}ms (${(totalMs / steps).toFixed(3)}ms/tick)`,
    );
    for (const [k, v] of Object.entries(timings).sort((a, b) => b[1] - a[1])) {
      console.log(`  - ${k.padEnd(22)}: ${v.toFixed(2)}ms (${((v / totalMs) * 100).toFixed(1)}%)`);
    }
    expect(pureTotalMs / steps).toBeLessThan(16.67);
  });

  it('SpriteStackRenderer.sync 近距離高密度エンティティ (車両40台+歩行者60体) の描画同期負荷', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: PERF_TEST_MAP,
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);

    world.vehicles.clear();
    for (let i = 0; i < 40; i++) {
      world.spawnVehicle('sedan', p1.x + (i % 8) * 6 - 24, p1.y + Math.floor(i / 8) * 6 - 15, (i * 0.3) % 6.28);
    }
    for (let i = 0; i < 60; i++) {
      world.npcManager.spawnPedestrian('civilian', p1.x + (i % 10) * 3 - 15, p1.y + Math.floor(i / 10) * 3 - 9);
    }

    const renderer = new SpriteStackRenderer('noon', 200);
    // ウォームアップ
    renderer.sync(world, 1 / 60, 'p1');

    const rTimings: Record<string, number> = {};
    /**
     * レンダラーメソッド計測ラッパー
     * @param obj 対象オブジェクト
     * @param key メソッド名
     * @param label 計測ラベル
     */
    const rWrap = <T extends object>(obj: T, key: keyof T, label: string) => {
      const orig = obj[key] as (...args: unknown[]) => unknown;
      rTimings[label] = 0;
      /**
       * 計測付きプロキシ関数
       * @param args 元の引数リスト
       * @returns 元メソッドの戻り値
       */
      (obj[key] as unknown) = (...args: unknown[]) => {
        const t0 = performance.now();
        const res = orig.apply(obj, args);
        rTimings[label] += performance.now() - t0;
        return res;
      };
    };

    const rAny = renderer as unknown as Record<string, unknown>;
    rWrap(rAny as object, 'syncVehicles' as never, 'r:syncVehicles');
    rWrap(rAny as object, 'syncPedestrians' as never, 'r:syncPedestrians');
    rWrap(rAny as object, 'syncPlayers' as never, 'r:syncPlayers');
    rWrap(rAny as object, 'syncPickups' as never, 'r:syncPickups');
    rWrap(rAny.vfxPool as object, 'update' as never, 'r:vfxPool');
    rWrap(rAny.lightPool as object, 'update' as never, 'r:lightPool');
    rWrap(rAny as object, 'syncDynamicPointLights' as never, 'r:dynLights');
    rWrap(rAny.skidMarks as object, 'flushToGPU' as never, 'r:skidMarks');

    const t0 = performance.now();
    for (let f = 0; f < 120; f++) {
      renderer.sync(world, 1 / 60, 'p1');
    }
    const syncMs = performance.now() - t0;
    console.log(
      `[RENDER_NEAR_STRETCH] SpriteStackRenderer 120 frames (near 40 veh + 60 ped) = ${syncMs.toFixed(2)}ms (${(syncMs / 120).toFixed(3)}ms/frame)`,
    );
    for (const [k, v] of Object.entries(rTimings).sort((a, b) => b[1] - a[1])) {
      console.log(`  - ${k.padEnd(20)}: ${v.toFixed(2)}ms (${((v / syncMs) * 100).toFixed(1)}%)`);
    }
    expect(syncMs / 120).toBeLessThan(10.0);
  });
});
