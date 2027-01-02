import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { generateDefaultWorldObjects } from '../../../src/domain/placement/objects';
import { isWorldPointBlockedByGraph } from '../../../src/domain/placement/placement';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import { getProjectWalkSurface } from '../../../src/domain/road/walkSurface';
import type { MapEdge, MapNode, MapProject } from '../../../src/domain/schema/mapSchema';
import { buildTerrainChunkMeshVertices } from '../../../src/domain/terrain/terrain';
import { getRiverNetwork, riverWidthOf } from '../../../src/domain/water/riverNetwork';
import { getProjectGroundSurface, getRiverLevels } from '../../../src/domain/water/riverSurface';
import { TileType } from '../../../src/map/MapTypes';
import { buildRiverWaterMeshes } from '../../../src/map/surfaces/WaterSurfaceBuilder';
import { compileV3ProjectToCityMap } from '../../../src/map/V3RuntimeBridge';

/**
 * 試験用のノード
 * @param id ID
 * @param x X
 * @param y Y
 * @returns ノード
 */
const node = (id: string, x: number, y: number): MapNode => ({ id, x, y, z: 0 });

/**
 * 試験用のエッジ
 * @param id ID
 * @param kind 種別
 * @param from 始点
 * @param to 終点
 * @param patch 上書きする値
 * @returns エッジ
 */
function edge(id: string, kind: MapEdge['kind'], from: string, to: string, patch: Partial<MapEdge> = {}): MapEdge {
  return {
    id,
    kind,
    from,
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    ...patch,
  };
}

/**
 * y=200 を東西に流れる川（途中のノードで 2 本に分かれる）と、x=100 で渡る道路
 * @param extra 足すノードとエッジ
 * @param extra.nodes ノード
 * @param extra.edges エッジ
 * @param z 地形セルの列ごとの標高
 * @returns マップ
 */
function fixture(
  extra: { nodes?: MapNode[]; edges?: MapEdge[] } = {},
  z: (col: number) => number = () => 10,
): MapProject {
  const chunks = 2;
  const cols = chunks * 8;
  return {
    version: '3',
    spec: {
      name: 't',
      description: '',
      chunksX: chunks,
      chunksY: chunks,
      seed: 3,
      hasCircularTrain: false,
      biomes: [],
    },
    nodes: [
      node('r0', 0, 200),
      node('r1', 180, 200),
      node('r2', 400, 200),
      node('a', 100, 60),
      node('b', 100, 340),
      ...(extra.nodes ?? []),
    ],
    edges: [
      edge('river1', 'river', 'r0', 'r1', { riverWidthMeters: 24 }),
      edge('river2', 'river', 'r2', 'r1', { riverWidthMeters: 24 }),
      edge('road', 'road', 'a', 'b'),
      ...(extra.edges ?? []),
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: cols * cols }, (_, i) => ({
      z: z(i % cols),
      slopeEast: true,
      slopeSouth: true,
    })),
    objects: [],
  };
}

/**
 * 道路網の形状
 * @param p マップ
 * @returns 形状
 */
const roadsOf = (p: MapProject) =>
  buildRoadNetworkGeometry(p.nodes, p.edges, p.terrainCells, p.spec.chunksX, getProjectTerrainSurface(p));

describe('河川エッジの帯', () => {
  it('川幅は 6〜80m に収め、未指定は 20m にする', () => {
    /**
     * 指定した川幅の解決結果
     * @param riverWidthMeters 指定
     * @returns 川幅
     */
    const width = (riverWidthMeters?: number) => riverWidthOf({ riverWidthMeters });
    expect([width(), width(Number.NaN), width(1), width(24), width(500)]).toEqual([20, 20, 6, 24, 80]);
  });

  it('向きの違うエッジも 1 本につなぎ、帯の内外を判定する', () => {
    const p = fixture();
    const net = getRiverNetwork(p.nodes, p.edges);
    expect(net?.reaches).toHaveLength(1);
    expect(net?.contains(180, 211)).toBe(true);
    expect(net?.contains(180, 213)).toBe(false);
    expect(getRiverNetwork(p.nodes, p.edges)).toBe(net);
  });

  it('河川エッジが無ければ帯を作らず、接地面は地形そのもの', () => {
    const p = fixture();
    p.edges = p.edges.filter((e) => e.kind !== 'river');
    expect(getRiverNetwork(p.nodes, p.edges)).toBeNull();
    expect(getProjectGroundSurface(p)).toBe(getProjectTerrainSurface(p));
  });

  it('川と岸の近くは建物を置けず、向きは最寄りの道路で決める', () => {
    const p = fixture();
    const nodes = new Map(p.nodes.map((n) => [n.id, n]));
    const bank = isWorldPointBlockedByGraph(p, nodes, 150, 218);
    expect(bank.blocked).toBe(true);
    expect(bank.minRoadDist).toBeCloseTo(50, 5);
    expect(isWorldPointBlockedByGraph(p, nodes, 150, 222).blocked).toBe(false);
    for (const b of buildProceduralEnvironment(p).buildings) {
      expect(Math.abs(b.y - 200) - b.d / 2).toBeGreaterThanOrEqual(12);
    }
  });
});

describe('川の高さと地形', () => {
  it('水面は川全体で水平で、岸の最低標高より 3.5m 低い', () => {
    const p = fixture({}, (col) => 10 + col);
    const ground = getProjectGroundSurface(p);
    expect(ground.meshHeightAt(30, 200)).toBeCloseTo(10 - 3.5 - 0.6, 3);
    expect(ground.heightAt(380, 200)).toBeCloseTo(10 - 3.5 - 0.6, 3);
    expect(ground.evaluate(200, 200).slopeRadians).toBe(0);
    expect(ground.meshHeightAt(300, 240)).toBe(getProjectTerrainSurface(p).meshHeightAt(300, 240));
  });

  it('両岸を調べ、地形が更新されたときだけ同じ河川の水位を計算し直す', () => {
    const p = fixture();
    const surface = getProjectTerrainSurface(p);
    /**
     * 川を横切る斜面を作る。
     * @param base 中心線の標高
     * @param direction 低くなる側を切り替える符号
     * @returns 地形表面
     */
    const bankSlope = (base: number, direction: number) => ({
      ...surface,
      /**
       * 岸へ向かう距離に比例させて標高を返す。
       * @param _x ワールド X
       * @param y ワールド Y
       * @returns 標高
       */
      meshHeightAt: (_x: number, y: number) => base + (direction * (y - 200)) / 12,
    });
    const fallingSouth = bankSlope(10, -1);
    const first = getRiverLevels(p.nodes, p.edges, fallingSouth);
    expect(first?.bedAt(30, 200)).toBeCloseTo(4.9);
    expect(getRiverLevels(p.nodes, p.edges, fallingSouth)).toBe(first);
    const second = getRiverLevels(p.nodes, p.edges, bankSlope(20, 1));
    expect(second?.bedAt(30, 200)).toBeCloseTo(14.9);
    expect(second).not.toBe(first);
    /**
     * 中心線の地形を両岸より低くする。
     * @param _x ワールド X
     * @param y ワールド Y
     * @returns 標高
     */
    const centerValley = (_x: number, y: number) => 7 + Math.abs(y - 200) / 12;
    expect(getRiverLevels(p.nodes, p.edges, { ...surface, meshHeightAt: centerValley })?.bedAt(30, 200)).toBeCloseTo(
      2.9,
    );
  });

  it('河川を反映した接地面は同じ地形と河川なら使い回す', () => {
    const p = fixture();
    expect(getProjectGroundSurface(p)).toBe(getProjectGroundSurface(p));
  });

  it('描画する地形を川の帯だけ切り抜く', () => {
    const p = fixture();
    const v = buildTerrainChunkMeshVertices(p, 0, 0, getProjectTerrainSurface(p));
    let area = 0;
    for (let i = 0; i < v.length; i += 9) {
      expect(Math.max(v[i + 2], v[i + 5], v[i + 8])).toBeLessThanOrEqual(188.001);
      area += Math.abs((v[i + 3] - v[i]) * (v[i + 8] - v[i + 2]) - (v[i + 6] - v[i]) * (v[i + 5] - v[i + 2])) / 2;
    }
    expect(area).toBeCloseTo(200 * 188, 0);
  });

  it('水面の帯を環境に含め、地面のパッドを川に重ねない', () => {
    const env = buildProceduralEnvironment(fixture());
    expect(env.riverStrips.length).toBeGreaterThan(0);
    expect(env.riverStrips.every((s) => Math.abs(s.waterZ - 6.5) < 1e-6)).toBe(true);
    for (const pad of [...env.plazaPads, ...env.parkPads]) {
      expect(Math.abs(pad.y - 200) + pad.d / 2 > 12 || Math.abs(pad.y - 200) >= 12).toBe(true);
      expect(Math.abs(pad.y - 200)).toBeGreaterThan(12);
    }
  });
});

describe('水面の描画', () => {
  it('左右どちらの半幅も上を向き、岸から中心へ深くなる', () => {
    const { riverStrips } = buildProceduralEnvironment(fixture());
    const { bedMesh, waterMesh } = buildRiverWaterMeshes(riverStrips, null);
    for (const [mesh, z] of [
      [waterMesh, 6.5],
      [bedMesh, 6.2],
    ] as const) {
      const geo = mesh?.geometry as THREE.BufferGeometry;
      const pos = geo.getAttribute('position');
      const cell = geo.getAttribute('aCell');
      const index = Array.from(geo.getIndex()?.array ?? []);
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = index.slice(i, i + 3).map((k) => new THREE.Vector3().fromBufferAttribute(pos, k));
        expect(b.sub(a).cross(c.sub(a)).y).toBeGreaterThan(0);
      }
      for (let i = 0; i < pos.count; i++) {
        expect(pos.getY(i)).toBeCloseTo(z, 4);
        expect(cell.getY(i)).toBeCloseTo(Math.abs(pos.getZ(i) - 200) / 12 - 1, 4);
      }
    }
    expect(buildRiverWaterMeshes([], null)).toEqual({ bedMesh: null, waterMesh: null });
  });
});

describe('川を渡る橋', () => {
  it('路面は岸の高さのまま、両側に壁高欄、川の中に橋脚が付く', () => {
    const road = roadsOf(fixture());
    const overRiver = road.viaductBarriers.filter((b) => Math.min(b.y0, b.y1) < 200 && Math.max(b.y0, b.y1) > 200);
    expect(overRiver).toHaveLength(2);
    expect(overRiver.map((b) => Math.sign(b.x0 - 100)).sort()).toEqual([-1, 1]);
    for (const b of overRiver) expect(b.zTop - b.zBottom).toBeCloseTo(1, 5);
    expect(road.viaductPillars).toHaveLength(1);
    expect(road.viaductPillars[0].zBottom).toBeCloseTo(5.9, 3);
    expect(Math.abs(road.viaductPillars[0].y - 200)).toBeLessThan(10);
  });

  it('橋は渡れて、橋の外は川底、護岸は岸からふさぎ、橋の口は開いている', () => {
    const p = fixture();
    const walk = getProjectWalkSurface(p);
    expect(walk.heightAt(100, 200)).toBeCloseTo(10.05, 1);
    expect(walk.heightAt(150, 200)).toBeNull();
    expect(walk.isRetainingWallBlocked?.(150, 188, 10.12, 0.5)).toBe(true);
    expect(walk.isRetainingWallBlocked?.(150, 188, 11.5, 0.5)).toBe(false);
    expect(walk.isRetainingWallBlocked?.(150, 188, 6, 0.5)).toBe(true);
    for (let y = 170; y <= 230; y++) {
      expect(walk.isRetainingWallBlocked?.(100, y, 10.05, 1)).toBe(false);
      expect(walk.isViaductBlocked?.(100, y, 10.05, 1)).toBe(false);
    }
  });

  it('川沿いの道は、川に張り出した側にだけ壁高欄を付ける', () => {
    const p = fixture({
      nodes: [node('c', 200, 183), node('d', 380, 183)],
      edges: [edge('side', 'road', 'c', 'd')],
    });
    const barriers = roadsOf(p).viaductBarriers.filter((b) => b.x0 > 210);
    expect(barriers.length).toBeGreaterThan(0);
    expect(barriers.every((b) => b.y0 > 183)).toBe(true);
  });

  it('高架は橋にせず、橋脚だけを川底へ下ろす', () => {
    const p = fixture({
      nodes: [node('c', 300, 186), node('d', 300, 390)],
      edges: [edge('high', 'road', 'c', 'd', { elevationMode: 'viaduct', viaductHeightMeters: 10 })],
    });
    const pillars = roadsOf(p).viaductPillars.filter((q) => q.x > 200);
    expect(pillars[0].y).toBeCloseTo(200, 0);
    expect(pillars[0].zBottom).toBeCloseTo(5.9, 3);
    expect(pillars[1].zBottom).toBeCloseTo(10, 3);
  });
});

describe('沿道の既定の配置物', () => {
  it('水面に落ちるアイテムは置かない', () => {
    const p = fixture({ nodes: [node('c', 300, 260), node('d', 390, 260)], edges: [edge('dry', 'road', 'c', 'd')] });
    expect(generateDefaultWorldObjects(p).map((o) => o.id)).toEqual(['bulk_pk_dry']);
  });
});

describe('川のタイル', () => {
  it('川を水タイルにし、橋は道路・歩道のまま残す', () => {
    const map = compileV3ProjectToCityMap(fixture(), 'fixture_river' as never);
    /**
     * 座標のタイル
     * @param x X
     * @param y Y
     * @returns タイル種別
     */
    const at = (x: number, y: number) =>
      map.tiles[Math.floor(y / map.tileSize) * map.width + Math.floor(x / map.tileSize)];
    expect(at(200, 200)).toBe(TileType.WATER);
    expect(at(180, 194)).toBe(TileType.WATER);
    expect(at(200, 230)).not.toBe(TileType.WATER);
    for (let y = 186; y < 214; y += 4) for (const x of [96, 100, 104]) expect(at(x, y)).not.toBe(TileType.WATER);
  });
});
