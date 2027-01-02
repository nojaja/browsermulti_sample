import { describe, expect, it, vi } from 'vitest';
import { turnAlongSidewalk } from '../../../../../src/game-app/game/npc/pedestrian/PedestrianRoadRules';
import { TrafficSpawner } from '../../../../../src/game-app/game/npc/traffic/spawning/TrafficSpawner';
import { TileType } from '../../../../../src/map/MapData';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld, runWorld } from '../../../../helpers/world/roadGraphWorld';

describe('歩行者NPCの埋没スポーン防止と停滞脱出', () => {
  it('findWalkableSpawnPoint は isPointBlocked が true の地点および歩道外をスポーン候補から除外する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const spawner = new TrafficSpawner(world, world.npcManager, vi.fn(), vi.fn()) as unknown as {
      findWalkableSpawnPoint: (
        anchor: { x: number; y: number },
        seed: number,
        attempt: number,
      ) => { tx: number; ty: number; sx: number; sy: number } | null;
    };

    const blockedSpy = vi.spyOn(world, 'isPointBlocked').mockReturnValue(true);
    let foundBlocked = false;
    for (let i = 0; i < 40; i++) {
      if (spawner.findWalkableSpawnPoint({ x: C, y: C }, i * 17, i) !== null) {
        foundBlocked = true;
      }
    }
    expect(foundBlocked).toBe(false);
    expect(blockedSpy).toHaveBeenCalled();

    // 建物遮蔽なしでも roadSurfaces.isRoad が true なら SIDEWALK タイルは弾かれる
    blockedSpy.mockReturnValue(false);
    const prevSurfaces = world.roadSurfaces;
    const mutableWorld = world as unknown as { roadSurfaces: typeof world.roadSurfaces };
    mutableWorld.roadSurfaces = {
      /**
       * 車道判定モック
       * @returns 常に true
       */
      isRoad: () => true,
      /**
       * 歩道判定モック
       * @returns 常に false
       */
      isSidewalk: () => false,
    } as unknown as typeof world.roadSurfaces;
    const origTiles = world.map.tiles;
    const sidewalkOnly = origTiles.slice();
    sidewalkOnly.fill(TileType.SIDEWALK);
    world.map.tiles = sidewalkOnly;

    let foundOffSidewalk = false;
    for (let i = 0; i < 40; i++) {
      if (spawner.findWalkableSpawnPoint({ x: C, y: C }, i * 17, i) !== null) {
        foundOffSidewalk = true;
      }
    }
    expect(foundOffSidewalk).toBe(false);
    mutableWorld.roadSurfaces = prevSurfaces;
    world.map.tiles = origTiles;
  });

  it('turnAlongSidewalk は壁に遮蔽されている側ではなく空いている側へ向きを変える', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 40, C - 7.5);
    ped.angle = Math.PI / 2; // 南（車道）を向いている

    const surfaces = {
      /**
       * 車道判定モック
       * @returns 常に false
       */
      isRoad: () => false,
      /**
       * 歩道判定モック
       * @returns 常に true
       */
      isSidewalk: () => true,
    } as unknown as NonNullable<typeof world.roadSurfaces>;

    const firstSide = ped.id.length % 2 === 0 ? 1 : -1;
    const blockedAngle = ped.angle + (firstSide * Math.PI) / 2;
    const expectedAngle = ped.angle - (firstSide * Math.PI) / 2;

    /**
     * 指定座標が遮蔽角方向にあるか返すモック
     * @param x X座標
     * @param y Y座標
     * @returns 遮蔽角方向なら true
     */
    const isBlocked = (x: number, y: number) => {
      const dx = x - ped.x;
      const dy = y - ped.y;
      return Math.cos(Math.atan2(dy, dx) - blockedAngle) > 0.7;
    };

    turnAlongSidewalk(ped, surfaces, isBlocked);
    expect(Math.cos(ped.angle - expectedAngle)).toBeGreaterThan(0.99);
  });

  it('walk 状態で 1.5 秒以上ほぼ動けない歩行者NPCは空き方向へ脱出旋回する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 40, C - 7.5);
    ped.state = 'walk';
    ped.angle = 0;

    vi.spyOn(world, 'moveActorOnFoot').mockImplementation(() => false);
    const origIsBlocked = world.isPointBlocked.bind(world);
    vi.spyOn(world, 'isPointBlocked').mockImplementation((x, y, r, z) => {
      const a = Math.atan2(y - ped.y, x - ped.x);
      if (Math.cos(a - Math.PI) > 0.8) return false;
      if (Math.hypot(x - ped.x, y - ped.y) > 0.5) return true;
      return origIsBlocked(x, y, r, z);
    });

    // 初回基準位置記録 → 1.6秒経過で脱出旋回が発火し、空き方向 Math.PI を選ぶ
    world.npcManager.pedManager.updatePedestrians(0.1);
    world.npcManager.pedManager.updatePedestrians(1.6);
    expect(Math.cos(ped.angle - Math.PI)).toBeGreaterThan(0.8);
  });

  it('繰り返し脱出に失敗した停滞歩行者は可視範囲外でデスポーンされる', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    // プレイヤーを近くに配置して通常距離デスポーンと区別し、視界外モックで停滞デスポーンだけを検証
    const p = world.addPlayer('p1', 'P1', false);
    p.x = C + 45;
    p.y = C - 7.5;
    expect(p.alive).toBe(true);
    const ped = world.npcManager.spawnPedestrian('civilian', C + 40, C - 7.5);
    ped.state = 'walk';
    ped.angle = 0;

    vi.spyOn(world, 'moveActorOnFoot').mockImplementation(() => false);
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(true);
    const visSpy = vi.spyOn(world, 'isOutsideAllPlayersVisibility').mockReturnValue(false);

    // 初期位置登録 + 2回の停滞（3.2秒）ではまだ生存
    world.npcManager.pedManager.updatePedestrians(0.1);
    world.npcManager.pedManager.updatePedestrians(1.6);
    world.npcManager.pedManager.updatePedestrians(1.6);
    expect(world.npcManager.pedestrians.some((q) => q.id === ped.id)).toBe(true);
    // 3回目の停滞（計4.8秒）でも可視範囲外でなければ消えず、可視範囲外ならデスポーン
    visSpy.mockReturnValue(true);
    world.npcManager.pedManager.updatePedestrians(1.6);
    expect(world.npcManager.pedestrians.some((q) => q.id === ped.id)).toBe(false);
    // runWorld を使わないため未使用 warning 回避
    expect(typeof runWorld).toBe('function');
  });

  it('消防士・救命士の展開時に車両両側が壁で塞がれている場合、周囲の空き座標へ展開する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const truck = world.npcManager.spawnNpcVehicle('firetruck', C + 20, C - 4.7, 0, 'firefighter', true);
    if (truck.aiDriver) {
      truck.aiDriver.state = 'responding_emergency';
      truck.aiDriver.targetX = truck.x;
      truck.aiDriver.targetY = truck.y;
    }
    const blockedLeft = { x: truck.x, y: truck.y + 2.0 };
    const blockedRight = { x: truck.x, y: truck.y - 2.0 };
    vi.spyOn(world, 'isPointBlocked').mockImplementation((x, y) => {
      return (
        Math.hypot(x - blockedLeft.x, y - blockedLeft.y) < 0.8 ||
        Math.hypot(x - blockedRight.x, y - blockedRight.y) < 0.8
      );
    });

    world.npcManager.step(0.1);
    const crew = world.npcManager.pedestrians.filter((q) => q.sourceVehicleId === truck.id && q.role === 'firefighter');
    expect(crew).toHaveLength(2);
    for (const c of crew) {
      expect(world.isPointBlocked(c.x, c.y, 0.45)).toBe(false);
    }
  });

  it('wait_crosswalk 状態が 30 秒を超えると crossingAngle を解除して walk へ復帰する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 40, C - 7.5);
    ped.state = 'wait_crosswalk';
    ped.crossingAngle = Math.PI / 2;

    // 信号が赤のままになるよう固定時刻で確認（dt=10s x 4 = 40s）
    world.npcManager.pedManager.updatePedestrians(10.0);
    world.npcManager.pedManager.updatePedestrians(10.0);
    world.npcManager.pedManager.updatePedestrians(10.0);
    world.npcManager.pedManager.updatePedestrians(1.0);
    expect(ped.state).toBe('walk');
    expect(ped.crossingAngle).toBeNull();
  });

  it('小刻みに往復して正味で進めない歩行者も、6 秒で停滞とみなして向きを変える', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 40, C - 7.5);
    ped.state = 'walk';
    ped.angle = 0;
    const baseY = ped.y;
    let side = 1;
    vi.spyOn(world, 'moveActorOnFoot').mockImplementation((actor) => {
      side = -side;
      actor.y = baseY + side * 0.4;
      return true;
    });
    world.npcManager.pedManager.updatePedestrians(0.1);
    for (let i = 0; i < 58; i++) world.npcManager.pedManager.updatePedestrians(0.1);
    expect(Math.cos(ped.angle)).toBeGreaterThan(0.9);
    for (let i = 0; i < 4; i++) world.npcManager.pedManager.updatePedestrians(0.1);
    expect(Math.cos(ped.angle)).toBeLessThan(0.9);
  });

  it('壁にめり込んで動けない歩行者は、最も近い空いた位置へ押し出される', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 40, C - 7.5);
    ped.state = 'walk';
    const startX = ped.x;
    vi.spyOn(world, 'moveActorOnFoot').mockImplementation(() => false);
    // 東側（x > 開始位置 - 0.3）がすべて壁
    vi.spyOn(world, 'isPointBlocked').mockImplementation((x) => x > startX - 0.3);
    world.npcManager.pedManager.updatePedestrians(0.1);
    world.npcManager.pedManager.updatePedestrians(1.6);
    expect(ped.x).toBeLessThanOrEqual(startX - 0.3);
    expect(startX - ped.x).toBeLessThan(1.5);
  });

  it('flee / returning_to_vehicle 状態でも停滞検知と脱出旋回が働く', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 40, C - 7.5);
    ped.state = 'flee';
    ped.angle = 0;

    vi.spyOn(world, 'moveActorOnFoot').mockImplementation(() => false);
    const origIsBlocked = world.isPointBlocked.bind(world);
    vi.spyOn(world, 'isPointBlocked').mockImplementation((x, y, r, z) => {
      const a = Math.atan2(y - ped.y, x - ped.x);
      if (Math.cos(a - Math.PI) > 0.8) return false;
      if (Math.hypot(x - ped.x, y - ped.y) > 0.5) return true;
      return origIsBlocked(x, y, r, z);
    });

    world.npcManager.pedManager.updatePedestrians(0.1);
    world.npcManager.pedManager.updatePedestrians(1.6);
    expect(Math.cos(ped.angle - Math.PI)).toBeGreaterThan(0.8);
  });
});
