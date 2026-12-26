import { describe, expect, it } from 'vitest';
import { getProjectTerrainSurface } from '../src/domain/road/roadCorridor';
import { buildRoadNetworkGeometry } from '../src/domain/road/roadNetwork';
import { buildWalkSurfaceIndex } from '../src/domain/road/walkSurface';
import { SkidMarkSystem } from '../src/game-app/engine/vfx/SkidMarkSystem';
import { WorldState } from '../src/game-app/game/WorldState';
import { getCachedV3MapProject } from '../src/map/V3RuntimeBridge';

/**
 * テスト用ワールド（渋谷）
 * @returns ワールド
 */
function makeWorld(): WorldState {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 0,
    timeLimitSec: 0,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

const world = makeWorld();
const project = getCachedV3MapProject('shibuya');
if (!project) throw new Error('shibuya の v3 マップが未登録');
const terrain = getProjectTerrainSurface(project);
const road = buildRoadNetworkGeometry(
  project.nodes,
  project.edges,
  project.terrainCells,
  project.spec.chunksX,
  terrain,
);

/**
 * 描画している三角形のうち、地上（地形から 1m 以内）にある三角形の重心を集める
 * @param verts 頂点 (x, 高さ, y) の並び
 * @param limit 最大個数
 * @returns 重心と描画面の高さ
 */
function groundCentroids(verts: Float32Array, limit: number): Array<{ x: number; y: number; h: number }> {
  const out: Array<{ x: number; y: number; h: number }> = [];
  const step = Math.max(9, Math.floor(verts.length / 9 / limit) * 9);
  for (let i = 0; i + 9 <= verts.length && out.length < limit; i += step) {
    const x = (verts[i] + verts[i + 3] + verts[i + 6]) / 3;
    const y = (verts[i + 2] + verts[i + 5] + verts[i + 8]) / 3;
    const h = (verts[i + 1] + verts[i + 4] + verts[i + 7]) / 3;
    if (h - terrain.meshHeightAt(x, y) < 1) out.push({ x, y, h });
  }
  return out;
}

/**
 * 三角形1つにおける (x, y) の補間高さを返す
 * @param v 頂点配列
 * @param i 三角形開始インデックス
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 描画面の高さ（三角形外または高架なら null）
 */
function triangleRenderedHeightAt(v: Float32Array, i: number, x: number, y: number): number | null {
  const [ax, ah, ay, bx, bh, by, cx, ch, cy] = v.subarray(i, i + 9);
  const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  if (Math.abs(d) < 1e-12) return null;
  const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
  const l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
  const l3 = 1 - l1 - l2;
  if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) return null;
  const h = l1 * ah + l2 * bh + l3 * ch;
  return h - terrain.meshHeightAt(x, y) < 1 ? h : null;
}

/**
 * 描画している地上の道路・歩道三角形の (x, y) での最大高さ（全三角形の総当たり。テストの基準値）
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 描画面の高さ（道路外なら -Infinity）
 */
function renderedSurfaceAt(x: number, y: number): number {
  let best = Number.NEGATIVE_INFINITY;
  for (const v of [road.layer1RoadVertices, road.layer1SidewalkVertices]) {
    for (let i = 0; i + 9 <= v.length; i += 9) {
      const h = triangleRenderedHeightAt(v, i, x, y);
      if (h !== null) best = Math.max(best, h);
    }
  }
  return best;
}

describe('接地面 = 描画している地上の道路・歩道の上面 (地形メッシュより上に貼られている)', () => {
  it('車道の上ではエンティティの接地高さが描画中の車道面と一致する (地形 + 0.05m に埋まらない)', () => {
    const pts = groundCentroids(road.layer1RoadVertices, 40);
    expect(pts.length).toBeGreaterThan(20);
    for (const p of pts) {
      const ground = world.getGroundElevationAt(p.x, p.y);
      expect(ground).toBeGreaterThanOrEqual(p.h - 0.02);
      expect(ground - terrain.meshHeightAt(p.x, p.y)).toBeGreaterThan(0.04);
    }
  });

  it('歩道の上ではエンティティの接地高さが描画中の歩道面と一致する (車道より高い)', () => {
    const pts = groundCentroids(road.layer1SidewalkVertices, 40);
    expect(pts.length).toBeGreaterThan(20);
    for (const p of pts) {
      expect(world.getGroundElevationAt(p.x, p.y)).toBeCloseTo(p.h, 2);
    }
  });

  it('高架の床版 (地形 +10m) は接地面にしない (高架下を歩ける)', () => {
    const verts = new Float32Array([0, 10.25, 0, 10, 10.25, 0, 0, 10.25, 10]);
    const flat = {
      /**
       * 平坦地形スタブの高さ関数
       * @returns 常に 0
       */
      meshHeightAt: () => 0,
    };
    const index = buildWalkSurfaceIndex([verts], flat);
    expect(index.heightAt(2, 2)).toBeNull();
    const ground = buildWalkSurfaceIndex([new Float32Array([0, 0.05, 0, 10, 0.05, 0, 0, 0.05, 10])], flat);
    expect(ground.heightAt(2, 2)).toBeCloseTo(0.05, 6);
    expect(ground.heightAt(9, 9)).toBeNull();
  });

  it('道路の外の公園タイル上では地形メッシュより +0.12m 高いパッド上面の高さを返す', () => {
    // マップの隅 (道路なし・公園パッド)
    expect(world.getGroundElevationAt(1, 1)).toBeCloseTo(terrain.meshHeightAt(1, 1) + 0.12, 9);
  });
});

describe('タイヤ痕は描画中の車道面より上に描く (地形 + 0.04m では車道 +0.25m の下に隠れる)', () => {
  it('車道上でスリップした車のタイヤ痕リボンの高さが車道面より上', () => {
    const p = groundCentroids(road.layer1RoadVertices, 40)[5];
    const w = makeWorld();
    w.vehicles.clear();
    const car = w.spawnVehicle('sports', p.x, p.y, 0);
    car.z = w.getGroundElevationAt(p.x, p.y);
    car.vx = 20;
    car.skidding = true;
    const sys = new SkidMarkSystem(64);
    for (let i = 0; i < 4; i++) {
      car.x += 0.3;
      sys.updateVehicleTrails(car, w, 0.1 + i * 0.016);
    }
    const states = sys.getVehicleWheelStates(car.id) ?? [];
    expect(states).toHaveLength(4);
    for (const s of states) {
      const surface = renderedSurfaceAt(s.lastPos?.x ?? 0, s.lastPos?.z ?? 0);
      expect(surface).toBeGreaterThan(Number.NEGATIVE_INFINITY);
      expect(s.lastPos?.y ?? Number.NEGATIVE_INFINITY).toBeGreaterThan(surface);
    }
  });
});

describe('焦げ跡・血痕デカールも接地面の上に描く (高さ 0.04m 固定では標高のある場所で地面に埋まる)', () => {
  it('車道上の爆発の焦げ跡デカールが描画中の車道面より上', async () => {
    const { SpriteStackRenderer } = await import('../src/game-app/engine/sprite/SpriteStackRenderer');
    const THREE = await import('three');
    const p = groundCentroids(road.layer1RoadVertices, 40)[7];
    const w = makeWorld();
    w.recentExplosions.push({
      eventId: 1,
      x: p.x,
      y: p.y,
      z: p.h,
      radius: 2,
      explosionClass: 'EXPLODE_NORMAL',
      attackerId: null,
    });
    const renderer = new SpriteStackRenderer('noon');
    renderer.sync(w, 1 / 60, undefined);
    const m = new THREE.Matrix4();
    renderer.decals.mesh.getMatrixAt(0, m);
    const pos = new THREE.Vector3().setFromMatrixPosition(m);
    expect(pos.y).toBeGreaterThan(renderedSurfaceAt(p.x, p.y));
  });
});

describe('道路ギャップ擁壁の近傍検索', () => {
  it('矩形に掛かる擁壁を返し、無限大・NaN の座標では何も返さずに終わる', () => {
    const wall = { x0: 0, y0: 0, x1: 30, y1: 0, zBottom: 0, zTop: 3, batterX: 0, batterY: 0 };
    const flat = {
      /**
       * 平坦地形スタブの高さ関数
       * @returns 常に 0
       */
      meshHeightAt: () => 0,
    };
    const index = buildWalkSurfaceIndex([], flat, [], [], undefined, [wall]);
    const near: unknown[] = [];
    expect(index.writeRetainingWallsNear(5, 6, 1, 2, near as [])).toBe(1);
    expect(near).toEqual([wall]);
    expect(index.writeRetainingWallsNear(500, 501, 500, 501, [])).toBe(0);
    const inf = Number.POSITIVE_INFINITY;
    for (const [x, y] of [
      [inf, 0],
      [-inf, 0],
      [0, inf],
      [0, -inf],
      [Number.NaN, 0],
    ]) {
      expect(index.writeRetainingWallsNear(x - 2, x + 2, y - 2, y + 2, [])).toBe(0);
    }
  });
});
