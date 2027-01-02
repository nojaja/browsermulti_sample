import { describe, expect, it } from 'vitest';
import { createGroundFootprint, getRoadFootprint } from '../../../src/domain/road/groundFootprint';
import { type GroundKindAt, wallShare } from '../../../src/domain/road/network/Roadside';
import {
  type WallGuardrail,
  type WallTopSegment,
  guardrailLength,
  planWallGuardrails,
  wallGuardrailBarriers,
} from '../../../src/domain/road/network/WallGuardrails';
import { ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from '../../../src/domain/road/profiles';
import { buildProjectRoadGeometry } from '../../../src/domain/road/projectRoads';
import { buildProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import { type ProceduralRoadMeshData, buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import { getProjectWalkSurface, isBarrierAtHeight, standingHeight } from '../../../src/domain/road/walkSurface';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { CROSS_EDGES, CROSS_NODES, ROAD_Y, crossSlopeCells } from '../../helpers/map/crossSlope';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

/** 道路の中心から歩道の外縁まで [m] */
const HALF = ROAD_WIDTH_METERS.R1_2L / 2 + SIDEWALK_WIDTH_METERS.S1_STANDARD;
/** 歩道・広場の、地形からの高さ [m] */
const PAD = 0.12;

/**
 * 外縁の段差が決まった大きさになる坂に、道路を通す
 * @param step 外縁の段差 [m]
 * @param kindAt 地面の種別
 * @returns 地形と道路の形状
 */
function crossRoad(step: number, kindAt?: GroundKindAt): { surface: TerrainSurface; road: ProceduralRoadMeshData } {
  const cells = crossSlopeCells(step / HALF);
  const surface = buildProjectTerrainSurface({
    terrainCells: cells,
    nodes: CROSS_NODES,
    edges: CROSS_EDGES,
    spec: { chunksX: 1 },
  });
  return { surface, road: buildRoadNetworkGeometry(CROSS_NODES, CROSS_EDGES, cells, 1, surface, kindAt) };
}

/**
 * 頂点の並びを [x, 高さ, y] ごとに分ける
 * @param v 頂点の並び
 * @returns 頂点
 */
function pointsOf(v: ArrayLike<number>): number[][] {
  return Array.from({ length: v.length / 3 }, (_, i) => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]]);
}

/**
 * 道路の両脇に残る擁壁の高さの最大
 * @param road 道路の形状
 * @returns 高さ [m]
 */
function tallestWall(road: ProceduralRoadMeshData): number {
  return Math.max(0, ...road.retainingWalls.map((w) => w.zTop - w.zBottom));
}

describe('道路の高さ', () => {
  it('坂を横切る道路は、低い側と高い側の平均の高さに水平に敷く', () => {
    const { surface, road } = crossRoad(0.9);
    const middle = surface.meshHeightAt(100, ROAD_Y);
    for (const [, z] of pointsOf(road.layer1RoadVertices)) expect(z).toBeCloseTo(middle + 0.05, 4);
  });
});

describe('道路脇の斜面と擁壁', () => {
  it.each([0.1, 0.3, 0.44])('段差 %sm では、擁壁を立てずに斜面でつなぐ', (step) => {
    const { surface, road } = crossRoad(step);
    // 残るのは、斜面の裾が何もない地面と接する所の 12cm の縁だけ
    expect(tallestWall(road)).toBeCloseTo(PAD, 3);
    expect(road.wallGuardrails).toEqual([]);
    const points = pointsOf(road.roadsideSlopeVertices);
    const edgeZ = surface.meshHeightAt(100, ROAD_Y) + PAD;
    for (const [x, z, y] of points) {
      const out = Math.abs(y - ROAD_Y) - HALF;
      // 上端は歩道の縁、裾は広場の上面とそろう
      expect(z).toBeCloseTo(out < 0.01 ? edgeZ : surface.meshHeightAt(x, y) + PAD, 3);
    }
    const width = Math.max(...points.map(([, , y]) => Math.abs(y - ROAD_Y))) - HALF;
    expect(width).toBeCloseTo(Math.min(3, step / 0.1), 2);
  });

  it('段差 65cm 以上では斜面を作らず、垂直の擁壁とガードレールにする', () => {
    const { road } = crossRoad(0.8);
    expect(road.roadsideSlopeVertices).toHaveLength(0);
    expect(tallestWall(road)).toBeGreaterThanOrEqual(0.8);
    // 道路の北（低い側）は歩道の縁、南（高い側）は地面の縁に、道路の全長にわたって立つ
    for (const sign of [-1, 1]) {
      const side = road.wallGuardrails.filter((r) => Math.sign(r.line[0].y - ROAD_Y) === sign);
      expect(side.reduce((sum, r) => sum + guardrailLength(r.line), 0)).toBeCloseTo(140, 0);
      // 擁壁の高い側へ引っ込める（北は道路の側、南は地面の側。どちらも +Y）
      for (const p of side.flatMap((r) => r.line)) {
        expect(p.y).toBeCloseTo(ROAD_Y + sign * HALF + 0.3, 3);
        expect(p.ny).toBeCloseTo(1, 6);
      }
    }
  });

  it('マップの地面の種別に合わせ、水面のブロックの前だけ斜面を作らない', () => {
    // 道路がかかるブロックは水面にならないので、歩道の縁をブロックの境目のすぐ南に置く
    const roadY = ROAD_Y + HALF + 0.2;
    const nodes = CROSS_NODES.map((n) => ({ ...n, y: roadY }));
    const tileRoles = buildParkTileRoles(1, 1);
    // 道路の北側（低い側）の西半分だけを水面にする
    for (const key of Object.keys(tileRoles)) {
      const [bx, by] = key.split(',').map(Number);
      if (bx < 10 && by < 10) tileRoles[key] = 'water';
    }
    const project: MapProject = {
      ...createTestMapProject({ chunksX: 1, chunksY: 1, nodes, edges: CROSS_EDGES, tileRoles }),
      terrainCells: crossSlopeCells(0.3 / HALF),
    };
    const road = buildProjectRoadGeometry(project, buildProjectTerrainSurface(project));
    const points = pointsOf(road.roadsideSlopeVertices);
    /**
     * 指定の側にある斜面の、X の範囲
     * @param sign 北は -1、南は 1
     * @returns 西端と東端
     */
    const rangeOf = (sign: number): number[] => {
      const xs = points.filter(([, , y]) => Math.sign(y - roadY) === sign).map(([x]) => x);
      return [Math.min(...xs), Math.max(...xs)];
    };
    const [northWest, northEast] = rangeOf(-1);
    const [southWest, southEast] = rangeOf(1);
    // 道路の区切りの刻みがあるので、1 ブロック（10m）までのずれは許す
    expect(Math.abs(northWest - 100)).toBeLessThan(10);
    expect(southWest).toBeLessThan(40);
    expect([northEast, southEast].every((x) => x > 160)).toBe(true);
  });

  it('45cm から 65cm の間は、斜面を低くしながら擁壁を少しずつ立ち上げる', () => {
    expect([0, 0.3, 0.45].map(wallShare)).toEqual([0, 0, 0]);
    expect(wallShare(0.65)).toBeCloseTo(0.65, 9);
    const shares = Array.from({ length: 41 }, (_, i) => wallShare(0.45 + i * 0.005));
    for (let i = 1; i < shares.length; i++) {
      expect(shares[i]).toBeGreaterThan(shares[i - 1]);
      expect(shares[i] - shares[i - 1]).toBeLessThan(0.04);
    }
    const { road } = crossRoad(0.55);
    expect(tallestWall(road)).toBeCloseTo(wallShare(0.55), 2);
    expect(road.roadsideSlopeVertices.length).toBeGreaterThan(0);
    expect(road.wallGuardrails).toEqual([]);
  });

  it('裾が広場・公園と同じ高さでつながる所には、縁を残さない', () => {
    const { road } = crossRoad(0.3, (_x, y) => (y < ROAD_Y ? 'park' : 'plaza'));
    expect(road.roadsideSlopeVertices.length).toBeGreaterThan(0);
    expect(tallestWall(road)).toBe(0);
  });

  it('水面と、ほかの道路には斜面を張り出さない', () => {
    const { road } = crossRoad(0.3, (_x, y) => (y < ROAD_Y ? 'water' : undefined));
    for (const [, , y] of pointsOf(road.roadsideSlopeVertices)) expect(y).toBeGreaterThan(ROAD_Y);
    expect(road.roadsideSlopeVertices.length).toBeGreaterThan(0);
  });

  it('平らな地面では、斜面もガードレールも作らない', () => {
    const { road } = crossRoad(0);
    expect(road.roadsideSlopeVertices).toHaveLength(0);
    expect(road.wallGuardrails).toEqual([]);
    expect(tallestWall(road)).toBeCloseTo(PAD, 6);
  });
});

describe('立つ高さ', () => {
  it.each([0.3, 0.55, 0.9])('段差 %sm でも、道路と斜面の上では見た目の面に立つ', (step) => {
    const terrainCells = crossSlopeCells(step / HALF);
    const project = { terrainCells, nodes: CROSS_NODES, edges: CROSS_EDGES, spec: { chunksX: 1 } };
    const { surface, road } = crossRoad(step);
    const walk = getProjectWalkSurface(project);
    const footprint = getRoadFootprint(road);
    for (let y = ROAD_Y - HALF - 4; y <= ROAD_Y + HALF + 4; y += 0.23) {
      const ground = surface.meshHeightAt(101, y);
      const seen = footprint.heightAt(101, y) ?? ground;
      expect(standingHeight(walk, 101, y, walk.heightAt(101, y), ground)).toBeCloseTo(seen, 4);
    }
  });
});

describe('地面の切り下げ', () => {
  /** 高さ 1m の、4m 四方の路面 */
  const plate = Float32Array.from([0, 1, 0, 4, 1, 0, 4, 1, 4, 0, 1, 0, 4, 1, 4, 0, 1, 4]);
  const footprint = createGroundFootprint([{ vertices: plate }]);

  /**
   * 三角形の面積の合計
   * @param v 頂点の並び
   * @returns 面積 [m²]
   */
  function areaOf(v: number[]): number {
    let sum = 0;
    for (let i = 0; i < v.length; i += 9) {
      const [ax, , ay, bx, , by, cx, , cy] = v.slice(i, i + 9);
      sum += Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
    }
    return sum;
  }

  /**
   * 路面の斜め半分（8m²）を覆う、水平な地面
   * @param z 高さ
   * @returns 三角形（面積 200m²）
   */
  const ground = (z: number): number[] => [-8, z, -8, 12, z, -8, -8, z, 12];

  it('路面より高い地面は、路面の範囲だけを、面のすぐ下まで下げる', () => {
    const cut = footprint.cut(ground(1.5), true);
    expect(areaOf(cut)).toBeCloseTo(200, 2);
    const low = pointsOf(cut).filter(([, z]) => z < 1);
    expect(low.every(([x, z, y]) => z === 0.9 && x >= 0 && x <= 4 && y >= 0 && y <= 4)).toBe(true);
    expect(areaOf(footprint.cut(ground(1.5), false))).toBeCloseTo(200 - 8, 2);
  });

  it('路面より低い地面と、路面と同じ高さの広場はそのまま残す', () => {
    for (const z of [0.5, 0.96]) expect(footprint.cut(ground(z), true)).toEqual(ground(z));
    expect(footprint.cut(ground(1), false)).toEqual(ground(1));
    // 路面のすぐ下の地形は、遠目にちらつくので下げる
    expect(pointsOf(footprint.cut(ground(0.99), true)).some(([, z]) => z === 0.9)).toBe(true);
    const none = createGroundFootprint([{ vertices: plate, onGround: Uint8Array.from([0, 0]) }]);
    expect(none.cut(ground(3), true)).toEqual(ground(3));
    expect([none.heightAt(2, 2), footprint.heightAt(2, 2), footprint.heightAt(5, 2)]).toEqual([null, 1, null]);
  });

  /**
   * x = 0 から東を覆う、水平な三角形
   * @param z 高さ
   * @returns 覆う範囲
   */
  const eastOf0 = (z: number) =>
    createGroundFootprint([{ vertices: Float32Array.from([0, z, -40, 0, z, 40, 40, z, 0]) }]);

  it('標高が負の所でも、路面より上に出た地面だけを切り取る', () => {
    const ground = [5, -4.9, -5, 10, -4.9, 0, 5, -4.9, 5];
    expect(eastOf0(-5).cut(ground, false)).toEqual([]);
    expect(eastOf0(-4.8).cut(ground, false)).toEqual(ground);
  });

  it('切り残しは、0.0003m² より小さいときだけ捨てる', () => {
    /**
     * 西へ w だけはみ出した直角二等辺三角形を切った残りの頂点数（はみ出しの面積は w²）
     * @param w はみ出し
     * @returns 頂点数
     */
    const leftover = (w: number): number => eastOf0(0).cut([-w, 1, 0, 10, 1, -10 - w, 10, 1, 10 + w], false).length / 3;
    expect(leftover(0.015)).toBe(0);
    expect(leftover(0.02)).toBe(3);
  });

  it('つぶれた三角形は覆う範囲に入れず、同じ道路の形状には同じ範囲を返す', () => {
    const line = createGroundFootprint([{ vertices: Float32Array.from([0, 1, 0, 5, 1, 5, 10, 1, 10]) }]);
    expect(line.heightAt(5, 5)).toBeNull();
    const empty = new Float32Array();
    const road = {
      layer1RoadVertices: empty,
      layer1SidewalkVertices: empty,
      roadsideSlopeVertices: empty,
    } as ProceduralRoadMeshData;
    expect(getRoadFootprint(road)).toBe(getRoadFootprint(road));
    expect(getRoadFootprint({ ...road })).not.toBe(getRoadFootprint(road));
  });
});

describe('擁壁の上のガードレール', () => {
  /**
   * 東西に並ぶ、擁壁の上端の区間（道路は北側）
   * @param xs 区切りの X
   * @param grade 東へ 1m あたりの上り
   * @returns 区間
   */
  function tops(xs: number[], grade = 0): WallTopSegment[] {
    return xs.slice(1).map((x1, i) => ({
      p0: [xs[i], 0],
      p1: [x1, 0],
      z0: 5 + xs[i] * grade,
      z1: 5 + x1 * grade,
      n0: [0, -1],
      n1: [0, -1],
    }));
  }

  /**
   * 支柱の X
   * @param rails ガードレール
   * @returns 支柱の X
   */
  const postXs = (rails: WallGuardrail[]): number[] => rails.flatMap((r) => r.posts.map((p) => p.x));

  it('支柱は端から 35cm、間隔 2m で立てる', () => {
    const [rail, ...rest] = planWallGuardrails(tops([0, 3, 4.7]));
    expect(rest).toEqual([]);
    expect(postXs([rail]).map((x) => Number(x.toFixed(6)))).toEqual([0.35, 2.35, 4.35]);
    expect(rail.isEnd).toEqual([true, true]);
    expect(guardrailLength(rail.line)).toBeCloseTo(4.7, 9);
  });

  it('向きや順番がばらばらの区間も、端が同じなら 1 列につなぐ', () => {
    const [a, b, c] = tops([0, 2, 4, 6.7]);
    const flipped: WallTopSegment = { p0: b.p1, p1: b.p0, z0: b.z1, z1: b.z0, n0: b.n1, n1: b.n0 };
    const [rail, ...rest] = planWallGuardrails([c, flipped, a]);
    expect(rest).toEqual([]);
    expect(guardrailLength(rail.line)).toBeCloseTo(6.7, 9);
  });

  it('長い列は区切るが、支柱の間隔とビームは途切れない', () => {
    const rails = planWallGuardrails(tops([0, 100.7]));
    expect(rails.length).toBeGreaterThan(3);
    const xs = postXs(rails);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeCloseTo(2, 6);
    expect(rails.reduce((sum, r) => sum + guardrailLength(r.line), 0)).toBeCloseTo(100.7, 6);
    expect(rails.map((r) => r.isEnd)).toEqual(rails.map((_, i) => [i === 0, i === rails.length - 1]));
  });

  it('1m に満たない列には立てない', () => {
    expect(planWallGuardrails(tops([0, 0.9]))).toEqual([]);
    expect(planWallGuardrails([])).toEqual([]);
  });

  it('坂でも、どこでも路面に立つ人と車を止め、跳べば越えられる', () => {
    const rails = planWallGuardrails(tops([0, 12], 0.2));
    const barriers = wallGuardrailBarriers(rails);
    for (let x = 0.1; x < 12; x += 0.4) {
      const here = barriers.filter((b) => b.x0 <= x && x <= b.x1);
      const z = 5 + x * 0.2;
      expect(here.some((b) => isBarrierAtHeight(b, z))).toBe(true);
      expect(here.some((b) => isBarrierAtHeight(b, z + 1.2))).toBe(false);
    }
  });
});
