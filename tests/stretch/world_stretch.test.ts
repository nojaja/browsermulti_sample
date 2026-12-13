import { describe, expect, it } from 'vitest';
import { WorldState } from '../../src/game-app/game/WorldState';
import { findOpenFlatArea } from '../helpers/openArea';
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

describe('Stretch / ボトルネック負荷テスト (tests/stretch)', () => {
  it('高負荷ワールドでの step() 内訳プロファイリングとスループット検証', () => {
    const tInit0 = performance.now();
    const world = createHeavyWorld(6, 30, 80);
    const tInitMs = performance.now() - tInit0;

    const p1 = world.players.get('p1')!;
    const steps = 180;

    // ウォームアップ
    for (let s = 0; s < 10; s++) {
      world.applyInput(p1.id, {
        seq: s,
        moveX: Math.sin(s * 0.1),
        moveY: -1,
        aimAngle: s * 0.1,
        actions: s % 10 === 0 ? 1 : 0,
      });
      world.step(1 / 60);
    }

    const timings: Record<string, number> = {};
    /**
     * メソッド呼び出し時間を計測するラッパー
     * @param obj 対象オブジェクト
     * @param key メソッド名
     * @param label 計測ラベル
     */
    const wrap = <T extends object>(obj: T, key: keyof T, label: string) => {
      const orig = obj[key] as (...args: unknown[]) => unknown;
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
    wrap(world as never, 'updatePlayersAndVehicles' as never, 'playersAndVehicles');
    wrap(wAny.vehiclePhysics as object, 'resolveVehicleCollisions' as never, 'vehicleCollisions');
    wrap(world.npcManager, 'step', 'npcStep');
    wrap(world.npcManager.trafficManager, 'stepTraffic', 'npc:stepTraffic');
    wrap(world.npcManager.pedManager, 'updatePedestrians', 'npc:pedestrians');
    wrap(world.npcManager.pedManager, 'checkVehiclePedestrianCollisions', 'npc:vehPedCol');
    wrap(world.npcManager, 'updatePoliceAndMilitary', 'policeAndMilitary');
    wrap(world, 'resolveActorCollisions', 'actorCollisions');

    const tTotal0 = performance.now();
    for (let s = 0; s < steps; s++) {
      world.applyInput(p1.id, {
        seq: 10 + s,
        moveX: Math.sin(s * 0.1),
        moveY: -1,
        aimAngle: s * 0.1,
        actions: s % 10 === 0 ? 1 : 0,
      });
      world.step(1 / 60);
    }
    const totalMs = performance.now() - tTotal0;

    // 地形・路面高度クエリ単体計測
    const tElev0 = performance.now();
    let elevSum = 0;
    for (let i = 0; i < 20000; i++) {
      elevSum += world.getGroundElevationAt(p1.x + (i % 100) * 0.3, p1.y + Math.floor(i / 100) * 0.3);
    }
    const tElevMs = performance.now() - tElev0;

    console.log(
      `[STRETCH_PROFILE] init=${tInitMs.toFixed(2)}ms | total(${steps})=${totalMs.toFixed(2)}ms (${(totalMs / steps).toFixed(3)}ms/tick) | elev(20k)=${tElevMs.toFixed(2)}ms`,
    );
    console.log(
      `[STRETCH_PROFILE] entities: players=${world.players.size}, vehicles=${world.vehicles.size}, peds=${world.npcManager.pedestrians.length}`,
    );
    for (const [k, v] of Object.entries(timings).sort((a, b) => b[1] - a[1])) {
      console.log(`  - ${k.padEnd(20)}: ${v.toFixed(2)}ms (${((v / totalMs) * 100).toFixed(1)}%)`);
    }

    expect(Number.isFinite(elevSum)).toBe(true);
    // 高負荷ワールドでも 60fps 相当の 1ティックバジェット (16.67ms) 以内に収まること
    expect(totalMs / steps).toBeLessThan(16.67);
  });

  it('高密度アクター衝突解決 (200体) が O(N^2) にならず高速に完了すること', () => {
    const world50 = createHeavyWorld(2, 5, 48);
    const p50 = world50.players.get('p1')!;
    let idx50 = 0;
    for (const ped of world50.npcManager.pedestrians) {
      ped.x = p50.x + (idx50 % 10) * 1.1;
      ped.y = p50.y + Math.floor(idx50 / 10) * 1.1;
      idx50++;
    }
    // ウォームアップ
    for (let w = 0; w < 5; w++) world50.resolveActorCollisions();

    const t50_0 = performance.now();
    for (let i = 0; i < 80; i++) {
      world50.resolveActorCollisions();
    }
    const elapsed50Ms = Math.max(1, performance.now() - t50_0);

    const world = createHeavyWorld(6, 20, 194);
    const p1 = world.players.get('p1')!;
    let idx = 0;
    for (const ped of world.npcManager.pedestrians) {
      ped.x = p1.x + (idx % 40) * 1.1;
      ped.y = p1.y + Math.floor(idx / 40) * 1.1;
      idx++;
    }
    // ウォームアップ
    for (let w = 0; w < 5; w++) world.resolveActorCollisions();

    const t0 = performance.now();
    for (let i = 0; i < 80; i++) {
      world.resolveActorCollisions();
    }
    const elapsedMs = performance.now() - t0;
    console.log(
      `[STRETCH_ACTOR_COL] 50 actors=${elapsed50Ms.toFixed(2)}ms | 200 actors=${elapsedMs.toFixed(2)}ms (ratio=${(elapsedMs / elapsed50Ms).toFixed(2)}x)`,
    );

    // 4倍のアクター数に対して O(N^2)=16倍 未満のスケーリングに収まること
    expect(elapsedMs / elapsed50Ms).toBeLessThan(12);
    expect(elapsedMs).toBeLessThan(1000);
  });

  it('キャッシュ・空間グリッドの正当性: isPointBlocked の連続判定と車両歩行者押し出しが一致すること', () => {
    const world = createHeavyWorld(2, 5, 10);
    const p1 = world.players.get('p1')!;

    // 同一座標の初回・2回目（キャッシュヒット）で結果が完全に一致すること
    const firstBlocked = world.isPointBlocked(p1.x, p1.y, p1.radius, p1.z);
    const secondBlocked = world.isPointBlocked(p1.x, p1.y, p1.radius, p1.z);
    expect(secondBlocked).toBe(firstBlocked);

    // 車両に重なる歩行者が checkVehiclePedestrianCollisions で車体外周へ押し出されること
    const open = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 2 })!;
    const veh = world.spawnVehicle('sedan', open.x, open.y, 0, false);
    const ped = world.npcManager.spawnPedestrian('civilian', veh.x + 0.3, veh.y + 0.2);
    const distBefore = Math.hypot(ped.x - veh.x, ped.y - veh.y);
    world.npcManager.pedManager.checkVehiclePedestrianCollisions();
    const distAfter = Math.hypot(ped.x - veh.x, ped.y - veh.y);
    expect(distAfter).toBeGreaterThan(distBefore);
  });
});
