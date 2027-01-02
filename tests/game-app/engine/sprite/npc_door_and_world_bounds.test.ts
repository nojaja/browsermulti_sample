import { describe, expect, it } from 'vitest';
import { SpriteStackRenderer } from '../../../../src/game-app/engine/sprite/SpriteStackRenderer';
import type { NpcDriverAI } from '../../../../src/game-app/game/npc/NpcTypes';
import { WorldState } from '../../../../src/game-app/game/WorldState';
import { TileType } from '../../../../src/map/MapData';
import { findOpenFlatArea } from '../../../helpers/world/openArea';
import { stepUntilPoliceDismount } from '../../../helpers/game/policeDismount';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

/**
 * テスト用の最小 NPC ドライバー AI 状態を生成する
 * @param overrides 上書きするフィールド
 * @returns NPC ドライバー AI 設定
 */
function makeAiDriver(overrides: Partial<NpcDriverAI>): NpcDriverAI {
  return {
    role: 'civilian',
    state: 'patrol',
    aggression: false,
    maxDriveSpeed: null,
    stayInCar: false,
    useCarWeapon: false,
    isAggressivePersonality: false,
    stateTimer: 0,
    stopLineCooldown: 0,
    lastTileKey: '',
    threatSearch: 'none',
    threatReaction: 'none',
    crewDeployed: false,
    ...overrides,
  };
}

/**
 * テスト用の Shibuya WorldState を生成する
 * @param copsEnabled 警察有効フラグ
 * @returns WorldState インスタンス
 */
function makeWorld(copsEnabled = true) {
  return new WorldState(testMatchConfig({ copsEnabled, maxWantedLevel: 6 }));
}

describe('NPC 降車時の車両ドア開閉', () => {
  it.each([
    { category: 'police' as const, wantedLevel: 2 },
    { category: 'swat' as const, wantedLevel: 4 },
    { category: 'agent_car' as const, wantedLevel: 5 },
  ])('警察車両 ($category) から部隊が降車するとき、車両のドアが開く', ({ category, wantedLevel }) => {
    const world = makeWorld(true);
    world.vehicles.clear();
    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 2,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD],
    })!;

    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x;
    p1.y = spot.y;
    p1.wantedLevel = wantedLevel;
    p1.vx = 0;
    p1.vy = 0;

    const veh = world.spawnVehicle(category, spot.x + 3.0, spot.y, Math.PI);
    veh.isNpc = true;
    veh.isPoliceNpc = true;
    veh.driverId = `npc_${veh.id}`;
    veh.policeTargetId = p1.id;
    veh.sirenActive = true;
    veh.vx = 0;
    veh.vy = 0;
    veh.aiDriver = makeAiDriver({
      role: 'police',
      state: 'pursuing',
      aggression: true,
      isAggressivePersonality: true,
      policeTacticalState: 'PURSUE',
      crewDeployed: false,
    });

    const renderer = new SpriteStackRenderer('noon');
    renderer.sync(world, 1 / 60, 'p1');

    // 停車状態で至近距離なので PIN_HOLD の降車遅延を経て降車展開する（police_wanted_ai_spec §3.2）
    stepUntilPoliceDismount(world, veh);
    expect(veh.doorTimer).toBeGreaterThan(0);

    renderer.sync(world, 1 / 60, 'p1');
    expect(Math.abs(renderer.getVehicleDoorAngle(veh.id))).toBeGreaterThan(0);
  });

  it('一般 NPC ドライバーがカージャック等で降車するときも車両のドアが開く', () => {
    const world = makeWorld(false);
    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 2,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD],
    })!;
    const car = world.spawnVehicle('taxi', spot.x, spot.y, 0);
    car.isNpc = true;
    car.driverId = `npc_${car.id}`;
    car.aiDriver = makeAiDriver({ role: 'civilian', state: 'patrol' });

    const renderer = new SpriteStackRenderer('noon');
    renderer.sync(world, 1 / 60);

    const ped = world.npcManager.pedManager.ejectDriverForCarjack(car, 'p1', 'p1');
    expect(ped).not.toBeNull();
    expect(car.doorTimer).toBeGreaterThan(0);

    renderer.sync(world, 1 / 60);
    expect(Math.abs(renderer.getVehicleDoorAngle(car.id))).toBeGreaterThan(0);
  });
});

describe('ワールドエンド境界での車両移動制限', () => {
  it('プレイヤー運転車両はワールドエンド境界で停止するが、NPC 運転車両・無人車両は境界を超えられる', () => {
    const world = makeWorld(false);
    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 2,
      halfHeightTiles: 1,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    })!;
    const borderMaxX = spot.x + 2;
    world.map.buildingBoxes = [];
    world.map.playableBounds = {
      minX: spot.x - 100,
      maxX: borderMaxX,
      minY: spot.y - 100,
      maxY: spot.y + 100,
      hasBorder: true,
    };

    /**
     * 車両を東向きに一定時間走らせた後の X 座標を返す
     * @param setupCar 車両初期化コールバック
     * @returns 走行後の X 座標
     */
    const driveEast = (setupCar: () => ReturnType<typeof world.spawnVehicle>) => {
      world.vehicles.clear();
      const car = setupCar();
      for (let i = 0; i < 15; i++) {
        car.vx = 30;
        car.vy = 0;
        world.step(1 / 60);
      }
      return car.x;
    };

    // 1. プレイヤー運転車両は境界 borderMaxX を超えられない
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x;
    p1.y = spot.y;
    const playerEndX = driveEast(() => {
      const c = world.spawnVehicle('taxi', spot.x, spot.y, 0);
      c.driverId = p1.id;
      c.isNpc = false;
      p1.vehicleId = c.id;
      return c;
    });
    expect(playerEndX).toBeLessThanOrEqual(borderMaxX);

    // 2. NPC 運転車両は境界 borderMaxX を超えられる
    p1.vehicleId = null;
    const npcEndX = driveEast(() => {
      const c = world.spawnVehicle('taxi', spot.x, spot.y, 0);
      c.driverId = `npc_${c.id}`;
      c.isNpc = true;
      return c;
    });
    expect(npcEndX).toBeGreaterThan(borderMaxX);

    // 3. 無人車両も境界 borderMaxX を超えられる
    const emptyEndX = driveEast(() => {
      const c = world.spawnVehicle('taxi', spot.x, spot.y, 0);
      c.driverId = null;
      c.isNpc = false;
      return c;
    });
    expect(emptyEndX).toBeGreaterThan(borderMaxX);
  });
});
