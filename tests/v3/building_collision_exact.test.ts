import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../src/domain/index';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { MapCollisionQuery } from '../../src/game-app/game/systems/MapCollisionQuery';
import { WorldState } from '../../src/game-app/game/WorldState';
import { compileV3ProjectToCityMap } from '../../src/map/V3RuntimeBridge';

/**
 * 点が多角形内部にあるか判定する
 * @param px 点 X
 * @param py 点 Y
 * @param poly 多角形頂点列
 * @returns 内部なら true
 */
function isPointInsidePolygon(px: number, py: number, poly: ReadonlyArray<readonly [number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * 点から多角形外周への最短距離を算出する
 * @param px 点 X
 * @param py 点 Y
 * @param poly 多角形頂点列
 * @returns 最短距離
 */
function distanceToPolygonEdges(px: number, py: number, poly: ReadonlyArray<readonly [number, number]>): number {
  let minD = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    minD = Math.min(minD, Math.hypot(px - (ax + dx * t), py - (ay + dy * t)));
  }
  return minD;
}

/**
 * 元矩形内かつ多角形外側の切り欠き空間にある代表点を探索する
 * @param b 対象建物
 * @param b.x 建物中心 X
 * @param b.y 建物中心 Y
 * @param b.w 建物幅
 * @param b.d 建物奥行
 * @param poly 建物多角形頂点列
 * @returns 見つかった座標（無ければ null）
 */
function findCutCornerPoint(
  b: { x: number; y: number; w: number; d: number },
  poly: ReadonlyArray<readonly [number, number]>,
): { x: number; y: number } | null {
  const minX = b.x - b.w * 0.5;
  const maxX = b.x + b.w * 0.5;
  const minY = b.y - b.d * 0.5;
  const maxY = b.y + b.d * 0.5;
  for (let py = minY + 0.4; py <= maxY - 0.4; py += 0.25) {
    for (let px = minX + 0.4; px <= maxX - 0.4; px += 0.25) {
      if (!isPointInsidePolygon(px, py, poly) && distanceToPolygonEdges(px, py, poly) >= 0.6) {
        return { x: px, y: py };
      }
    }
  }
  return null;
}

describe('ビル当たり判定の連続矩形化 (めり込み・余白ブロック解消)', () => {
  it('建物の実フットプリント境界 (1cm単位) で正確に進入不可/進入可能が切り替わる', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = bx === 0 && by === 0 ? 'office' : 'plaza';
      }
    }
    const project: MapProject = {
      version: '3.0.0',
      spec: {
        name: 'exact-col',
        description: 'test',
        chunksX: 1,
        chunksY: 1,
        seed: 7,
        hasCircularTrain: false,
        biomes: [{ id: 'downtown', name: 'Downtown' }],
      },
      nodes: [],
      edges: [],
      zoningAreas: [],
      terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
      objects: [],
      tileRoles,
    };

    const env = buildProceduralEnvironment(project);
    expect(env.buildings).toHaveLength(1);
    const b = env.buildings[0];
    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    expect(cityMap.buildingBoxes).toBeDefined();
    expect(cityMap.buildingBoxes).toHaveLength(1);

    const query = new MapCollisionQuery(cityMap, () => [], { terrain: null, random: Math.random });
    const rightEdge = b.x + b.w * 0.5;
    // ビルの右端から 0.4m 内側（4m タイル量子化では抜け落ちやすかった端の領域）は確実にブロックされる
    expect(query.isPointBlocked(rightEdge - 0.4, b.y, 0.3)).toBe(true);
    // ビルの右端から 0.6m 外側（半径 0.3m なので壁に届かない）はブロックされず通行可能
    expect(query.isPointBlocked(rightEdge + 0.6, b.y, 0.3)).toBe(false);
  });

  it('車両が buildingBoxes のオーバーハング領域に衝突しても建物内にめり込まない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const box = world.map.buildingBoxes?.[0];
    expect(box).toBeDefined();
    // 建物矩形の右端の外から高速で突入させても建物内にめり込まないこと
    const car = world.spawnVehicle('sedan', box!.maxX + 3.0, (box!.minY + box!.maxY) * 0.5, Math.PI);
    for (let i = 0; i < 20; i++) {
      car.vx = -25;
      car.vy = 0;
      world.step(1 / 60);
    }
    expect(car.x).toBeGreaterThanOrEqual(box!.maxX + 1.0);
  });

  it('台形箱ビル (footprintPolygon) の斜め切り欠き空間はプレイヤー・NPC・車両が通行でき、本体内部はブロックされる', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = 'office';
      }
    }
    const project: MapProject = {
      version: '3.0.0',
      spec: {
        name: 'trapezoid-col',
        description: 'test',
        chunksX: 1,
        chunksY: 1,
        seed: 42,
        hasCircularTrain: false,
        biomes: [{ id: 'downtown', name: 'Downtown' }],
      },
      nodes: [
        { id: 'c', x: 100, y: 100, z: 0 },
        { id: 'n1', x: 100, y: 20, z: 0 },
        { id: 'n2', x: 20, y: 160, z: 0 },
        { id: 'n3', x: 180, y: 160, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'c',
          to: 'n1',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e2',
          kind: 'road',
          from: 'c',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e3',
          kind: 'road',
          from: 'c',
          to: 'n3',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [],
      terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
      objects: [],
      tileRoles,
    };

    const env = buildProceduralEnvironment(project);
    const trapBuilding = env.buildings.find((b) => b.footprintPolygon && b.footprintPolygon.length >= 3);
    expect(trapBuilding).toBeDefined();
    const cutCorner = findCutCornerPoint(trapBuilding!, trapBuilding!.footprintPolygon!);
    expect(cutCorner).not.toBeNull();

    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    const query = new MapCollisionQuery(cityMap, () => [], { terrain: null, random: Math.random });
    // 台形切り欠き空間はプレイヤー・NPC (半径 0.3m) が通行可能であること
    expect(query.isPointBlocked(cutCorner!.x, cutCorner!.y, 0.3)).toBe(false);
    // 台形本体中心はブロックされること
    expect(query.isPointBlocked(trapBuilding!.x, trapBuilding!.y, 0.3)).toBe(true);

    // 車両も台形切り欠き空間に置かれても建物内判定で弾かれないこと (外接矩形内でも polygon 外なら OK)
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    // 単一の台形ビルボックスをワールドの開けた場所へ差し替えて車両 SAT 判定を直接検証
    world.map.buildingBoxes = [
      {
        minX: 95,
        maxX: 105,
        minY: 95,
        maxY: 105,
        polygon: [
          [95, 105],
          [105, 105],
          [105, 99],
          [99, 95],
          [95, 95],
        ],
      },
    ];
    for (let i = 0; i < world.map.tiles.length; i++) {
      world.map.tiles[i] = 1; // ROAD
    }
    // 中心タイルだけ BUILDING マーク（有効化）
    const ts = world.map.tileSize;
    const centerTx = Math.floor(100 / ts);
    const centerTy = Math.floor(100 / ts);
    world.map.tiles[centerTy * world.map.width + centerTx] = 3; // BUILDING

    // 斜め切り欠き側の外 (103.5, 96.0) は外接矩形 [95,105]x[95,105] 内だが多角形の外側なので通過できる
    const carOutside = world.spawnVehicle('sedan', 103.5, 96.0, 0);
    carOutside.vx = 0;
    carOutside.vy = 0;
    world.step(1 / 60);
    expect(Math.hypot(carOutside.x - 103.5, carOutside.y - 96.0)).toBeLessThan(0.05);

    // 斜め壁面へ向かって突入しても多角形内部にめり込まないこと
    const carHit = world.spawnVehicle('sedan', 104.0, 96.5, Math.PI * 0.75);
    for (let i = 0; i < 15; i++) {
      carHit.vx = -15;
      carHit.vy = 15;
      world.step(1 / 60);
    }
    expect(carHit.x + carHit.y).toBeGreaterThanOrEqual(194);
  });

  it('R面 (rounded_barrel) ビルの角の切り欠き空間はプレイヤー・NPC・車両が通行でき、本体内部はブロックされる', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = 'commercial';
      }
    }
    const project: MapProject = {
      version: '3.0.0',
      spec: {
        name: 'rounded-col',
        description: 'test',
        chunksX: 1,
        chunksY: 1,
        seed: 99,
        hasCircularTrain: false,
        biomes: [{ id: 'downtown', name: 'Downtown' }],
      },
      nodes: [],
      edges: [],
      zoningAreas: [],
      terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
      objects: [],
      tileRoles,
    };

    const env = buildProceduralEnvironment(project);
    const barrel = env.buildings.find((b) => b.footprintShape === 'rounded_barrel');
    expect(barrel).toBeDefined();

    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    const query = new MapCollisionQuery(cityMap, () => [], { terrain: null, random: Math.random });

    // 四隅の角切り内側 (元の矩形角から 0.45m 内側) は R面の外側なので通行可能であること
    const cornerX = barrel!.x + barrel!.w * 0.5 - 0.45;
    const cornerY = barrel!.y + barrel!.d * 0.5 - 0.45;
    expect(query.isPointBlocked(cornerX, cornerY, 0.25)).toBe(false);
    // 本体中心はブロックされること
    expect(query.isPointBlocked(barrel!.x, barrel!.y, 0.3)).toBe(true);

    // R面の45°斜め壁から円半径(0.45m)+0.05mだけ離れた外側点は、円判定により通行可能であること
    const rCorner = Math.min(barrel!.w, barrel!.d) * 0.5 * 0.45;
    const midX = barrel!.x + barrel!.w * 0.5 - rCorner * 0.5;
    const midY = barrel!.y + barrel!.d * 0.5 - rCorner * 0.5;
    const offset = (0.45 + 0.05) / Math.SQRT2;
    expect(query.isPointBlocked(midX + offset, midY + offset, 0.45)).toBe(false);
  });
});
