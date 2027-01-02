import { describe, expect, it } from 'vitest';
import type { MapEdge, MapNode, MapProject } from '../../src/domain/schema/mapSchema';
import { PlayerActor } from '../../src/game-app/game/CharacterActor';
import { WorldState } from '../../src/game-app/game/WorldState';
import { generateCityMap } from '../../src/map/MapData';
import { getCachedV3MapProject } from '../../src/map/V3RuntimeBridge';
import { testMatchConfig } from '../helpers/world/testMatchConfig';

/**
 * 45度斜めのビル壁（多角形）を持つテスト用ワールドを構築する
 * @returns ワールドとビル多角形情報
 */
function createDiagonalWallWorld(): WorldState {
  generateCityMap('shibuya');
  const base = getCachedV3MapProject('shibuya');
  if (!base) throw new Error('shibuya の v3 マップが未登録');
  const nodes: MapNode[] = [
    { id: 'n1', x: 50, y: 200, z: 0 },
    { id: 'n2', x: 350, y: 200, z: 0 },
  ];
  const edges: MapEdge[] = [
    {
      id: 'e1',
      kind: 'road',
      from: 'n1',
      to: 'n2',
      geometryType: 'line',
      controlPoints: [],
      elevationMode: 'ground',
      roadProfile: 'R2_4L',
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
    },
  ];
  const project: MapProject = {
    ...base,
    spec: { ...base.spec, hasBorderPadding: false },
    nodes,
    edges,
    objects: [],
    zoningAreas: [],
    tileRoles: {},
    terrainCells: base.terrainCells.map(() => ({ z: 0, slopeEast: false, slopeSouth: false })),
  };
  const world = new WorldState(
    testMatchConfig({ targetValue: 0, timeLimitSec: 0 }),
    { project },
  );
  for (const z of world.map.mapZones) {
    z.car_density = 0;
    z.ped_density = 0;
  }
  world.vehicles.clear();
  world.npcManager.pedestrians.length = 0;

  // x + y = 300 付近に 45 度斜めのビル壁（凸多角形）を設置
  world.map.buildingBoxes = [
    {
      minX: 160,
      maxX: 280,
      minY: 140,
      maxY: 260,
      polygon: [
        [160, 220],
        [240, 140],
        [280, 180],
        [200, 260],
      ],
    },
  ];
  // buildingBoxes の中心が BUILDING タイルになるように設定
  const ts = world.map.tileSize;
  const cx = Math.floor(220 / ts);
  const cy = Math.floor(200 / ts);
  world.map.tiles[cy * world.map.width + cx] = 3; // TileType.BUILDING
  return world;
}

describe('壁ずり移動 (プレイヤー・NPC・車両)', () => {
  it('徒歩アクター（プレイヤー/NPC）は45度の斜め壁に東向きで接触しても停止せず壁沿いにスライド移動する', () => {
    // 直線境界 y = x + 60 の斜め壁（右上が進入不可）を模擬
    const actor = new PlayerActor({
      id: 'p1',
      name: 'Tester',
      isBot: false,
      colorIndex: 0,
      x: 100,
      y: 160.6,
      angle: 0,
    });
    /**
     * 斜め壁判定関数
     * @param x X 座標
     * @param y Y 座標
     * @param r 衝突半径
     * @returns 進入不可なら true
     */
    const isDiagonalWallBlocked = (x: number, y: number, r: number): boolean => {
      // 法線 (-1/sqrt(2), 1/sqrt(2)) 側の半空間 (x - y > -60) を壁とする
      return (x - y + 60) / Math.SQRT2 > -r;
    };

    const startX = actor.x;
    const startY = actor.y;
    // 東向き (dx > 0, dy = 0) に10ステップ移動を試みる
    let movedSteps = 0;
    for (let i = 0; i < 10; i++) {
      if (actor.moveWithCollision(0.5, 0, isDiagonalWallBlocked)) {
        movedSteps++;
      }
    }

    expect(movedSteps).toBeGreaterThan(5);
    // 壁に沿って (+X, +Y) 方向へスライドしていること
    expect(actor.x).toBeGreaterThan(startX + 1.0);
    expect(actor.y).toBeGreaterThan(startY + 1.0);
    // 壁の内部には侵入していないこと
    expect(isDiagonalWallBlocked(actor.x, actor.y, actor.radius)).toBe(false);
  });

  it('車両はビル壁に斜めに衝突してアクセルを踏み続けても停止せず壁沿いにスライド走行する', () => {
    const world = createDiagonalWallWorld();
    // ビル壁 (160,220)-(240,140) の北西側 (175, 195) 付近に車両を置き、東向き (angle=0) で突っ込む
    const v = world.spawnVehicle('taxi', 180, 190, 0);
    v.vx = 18;
    v.vy = 0;

    const p = world.addPlayer('p1', 'Tester', false);
    p.x = 180;
    p.y = 190;
    p.vehicleId = v.id;
    v.driverId = p.id;

    const startX = v.x;
    const startY = v.y;
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', {
        seq: i + 1,
        moveX: 0,
        moveY: -1, // 前進アクセル踏み続け
        aimAngle: 0,
        actions: 0,
      });
      world.step(1 / 60);
    }

    // 壁に張り付いて止まらず、壁の接線方向 (+X, -Y) へ十分に移動していること
    const movedDist = Math.hypot(v.x - startX, v.y - startY);
    expect(movedDist).toBeGreaterThan(8.0);
    expect(Math.hypot(v.vx, v.vy)).toBeGreaterThan(5.0);
  });
});
