import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { hash2i } from '../../../src/domain/math/scalar';
import {
  PARK_TREE_HEIGHT_MAX,
  PARK_TREE_HEIGHT_MIN,
  PARK_TREE_RADIUS_MAX,
  PARK_TREE_RADIUS_MIN,
} from '../../../src/domain/placement/parkTrees';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { createStreetGroundFn } from '../../../src/domain/placement/streetFront';
import { planStreetLights } from '../../../src/domain/placement/streetLights';
import {
  planStreetTrees,
  STREET_TREE_CLEARANCE,
  STREET_TREE_CURB_INSET,
  STREET_TREE_HEIGHT_RANGE,
  STREET_TREE_RADIUS_RANGE,
  streetTreeStations,
  treePitCorners,
} from '../../../src/domain/placement/streetTrees';
import { planTactilePaving } from '../../../src/domain/placement/tactilePaving';
import { getProjectRoadSurfaces } from '../../../src/domain/road/walkSurface';
import type { MapEdge, MapProject, RoadProfileId } from '../../../src/domain/schema/mapSchema';
import { buildAwningAndPoleMesh } from '../../../src/map/environment/StreetDressingMesh';
import type { V3StreamSceneCache } from '../../../src/map/scene/SceneTypes';
import { populateV3SceneGroup } from '../../../src/map/V3SceneBuilder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

const LINED: Partial<MapEdge> = { sidewalkLeft: 'S2_BOULEVARD', sidewalkRight: 'S2_BOULEVARD' };

/**
 * 高さ 0 の平らな地面
 * @returns 高さ
 */
const flat = () => 0;

/**
 * 東西の道路（y = 200、x = 100〜300）と、x = 200 を南北に横切る線を 1 本置けるマップ
 * @param extra 道路の指定
 * @param crossing 横切る線の指定（省略時は置かない）
 * @returns マップ
 */
function street(extra: Partial<MapEdge> = LINED, crossing?: Partial<MapEdge>): MapProject {
  const crossingNodes = crossing ? [gnode('N', 200, 100), gnode('S', 200, 300)] : [];
  return createTestMapProject({
    nodes: [gnode('W', 100, 200), gnode('E', 300, 200), ...crossingNodes],
    edges: [gedge('r', 'W', 'E', extra), ...(crossing ? [gedge('c', 'N', 'S', crossing)] : [])],
  });
}

describe('街路樹の配置（visual_update_daytime_tokyo_spec §7.2.1）', () => {
  it('10m 間隔で並べ、30m ごとの街灯の位置を空ける。右側は街灯が 15m ずれる', () => {
    expect(streetTreeStations(84, 'left')).toEqual([22, 32, 52, 62]);
    expect(streetTreeStations(84, 'right')).toEqual([17, 37, 47, 67]);
    expect(streetTreeStations(20, 'left')).toEqual([]);
  });

  it.each<[RoadProfileId, number]>([
    ['R1_2L', 3.25],
    ['R2_4L', 6.5],
    ['R3_4L_MED', 8],
    ['R4_6L_MED', 11.25],
  ])('%s の両側の歩道の縁石際に、公園の木の範囲の大きさで植える', (roadProfile, half) => {
    const trees = planStreetTrees(street({ ...LINED, roadProfile }), flat);
    expect(trees.length).toBeGreaterThan(20);
    for (const t of trees) {
      expect(t.y - 200).toBeCloseTo((half + STREET_TREE_CURB_INSET) * (t.side === 'left' ? 1 : -1), 6);
      expect(t.canopyRadius).toBeGreaterThanOrEqual(PARK_TREE_RADIUS_MIN);
      expect(t.canopyRadius).toBeLessThanOrEqual(PARK_TREE_RADIUS_MAX);
      expect(t.height).toBeGreaterThanOrEqual(PARK_TREE_HEIGHT_MIN);
      expect(t.height).toBeLessThanOrEqual(PARK_TREE_HEIGHT_MAX);
    }
    expect(new Set(trees.map((t) => t.side)).size).toBe(2);
    expect(planStreetTrees(street({ ...LINED, roadProfile }), flat)).toEqual(trees);
  });

  it('南へ向かう道路では、左側の木を西、右側の木を東へ植え、植樹桝を道路に沿わせる', () => {
    const nodes = [gnode('N', 200, 100), gnode('S', 200, 300)];
    // 幹線（車道の半幅 6.5m）の縁石から 1.1m
    const edges = [gedge('r', 'N', 'S', { ...LINED, roadProfile: 'R2_4L' })];
    const trees = planStreetTrees(createTestMapProject({ nodes, edges }), flat);
    expect(trees.length).toBeGreaterThan(20);
    for (const t of trees) {
      expect(t.x - 200).toBeCloseTo(t.side === 'left' ? -7.6 : 7.6, 6);
      expect(t.y).toBeGreaterThan(100);
      expect(t.y).toBeLessThan(300);
      expect(t.pitAngle).toBeCloseTo(Math.PI / 2, 9);
    }
    expect(new Set(trees.map((t) => t.side)).size).toBe(2);
  });

  it('大きさ・向き・色合いは、10cm 単位の幹の位置とマップの乱数の種で決まる', () => {
    const project = street();
    for (const t of planStreetTrees(project, (x, y) => x + y)) {
      const [radius, height, turn, tint] = [211, 223, 227, 229].map((salt) =>
        hash2i(Math.round(t.x * 10), Math.round(t.y * 10), project.spec.seed + salt),
      );
      expect(t).toMatchObject({ edgeId: 'r', tint, z: t.x + t.y });
      expect(t.canopyRadius).toBeCloseTo(PARK_TREE_RADIUS_MIN + STREET_TREE_RADIUS_RANGE * radius, 12);
      expect(t.height).toBeCloseTo(PARK_TREE_HEIGHT_MIN + STREET_TREE_HEIGHT_RANGE * height, 12);
      expect(t.rotationRad).toBeCloseTo(turn * Math.PI * 2, 12);
    }
  });

  it('街路樹付きの側だけに植え、高架の道路や街路樹の無い歩道には植えない', () => {
    const oneSide = planStreetTrees(street({ sidewalkRight: 'S2_BOULEVARD' }), flat);
    expect(new Set(oneSide.map((t) => t.side))).toEqual(new Set(['right']));
    const leftSide = planStreetTrees(street({ sidewalkLeft: 'S2_BOULEVARD' }), flat);
    expect(new Set(leftSide.map((t) => t.side))).toEqual(new Set(['left']));
    expect(planStreetTrees(street({}), flat)).toEqual([]);
    expect(planStreetTrees(street({ ...LINED, elevationMode: 'viaduct' }), flat)).toEqual([]);
  });

  it('植樹桝は歩道に収まり、街灯・点字ブロックと重ならない', () => {
    const project = street();
    const ground = createStreetGroundFn(project);
    const surfaces = getProjectRoadSurfaces(project);
    const trees = planStreetTrees(project, ground, [], surfaces);
    expect(trees).toHaveLength(planStreetTrees(project, ground).length);
    const lights = planStreetLights(project, ground);
    const tactile = planTactilePaving(project, surfaces, ground);
    expect(tactile.length).toBeGreaterThan(0);
    for (const t of trees) {
      expect(treePitCorners(t).every(([x, y]) => surfaces.isSidewalk(x, y))).toBe(true);
      expect(Math.min(...lights.map((l) => Math.hypot(l.x - t.x, l.y - t.y)))).toBeGreaterThan(4);
      expect(Math.min(...tactile.map((b) => Math.hypot(b.x - t.x, b.y - t.y)))).toBeGreaterThan(1);
    }
    const noSidewalk = { isSidewalk: vi.fn(() => false) };
    expect(planStreetTrees(project, ground, [], noSidewalk)).toEqual([]);
  });

  it.each<[string, Partial<MapEdge>, number]>([
    ['川', { kind: 'river', riverWidthMeters: 40 }, 23],
    ['線路の高架', { kind: 'rail', elevationMode: 'viaduct' }, 8],
    ['駅', { kind: 'station', elevationMode: 'viaduct' }, 8],
    ['道路の高架', { elevationMode: 'viaduct' }, 9.5],
  ])('%sと重なる所には植えない', (_label, crossing, reach) => {
    /**
     * 横切る線の近くの本数
     * @param p マップ
     * @returns 本数
     */
    const near = (p: MapProject) => planStreetTrees(p, flat).filter((t) => Math.abs(t.x - 200) < reach).length;
    expect(near(street())).toBeGreaterThan(0);
    const project = street(LINED, crossing);
    expect(near(project)).toBe(0);
    expect(planStreetTrees(project, flat).length).toBeGreaterThan(10);
  });

  it('川の線と、節の見つからない道路には植えない', () => {
    // 川幅 4m の外 3m より遠くでも、川に沿っては植えない
    const river = planStreetTrees(street({ ...LINED, kind: 'river', riverWidthMeters: 4 }), flat);
    expect(river).toEqual([]);
    const project = street();
    const broken = { ...project, edges: [...project.edges, gedge('x', 'E', 'missing', LINED)] };
    expect(new Set(planStreetTrees(broken, flat).map((t) => t.edgeId))).toEqual(new Set(['r']));
  });

  it('植樹桝の 4 隅のうち、ひとつでも歩道から外れる所には植えない', () => {
    // 左側の幹は y = 207.6。桝の南半分だけが歩道に入る
    const partly = { isSidewalk: vi.fn((_x: number, y: number) => y > 207.6) };
    expect(planStreetTrees(street(), flat, [], partly)).toEqual([]);
  });

  it('配置物からちょうど 2.5m なら植える', () => {
    const project = street();
    const trees = planStreetTrees(project, flat);
    expect(planStreetTrees(project, flat, [{ x: trees[0].x - STREET_TREE_CLEARANCE, y: trees[0].y }])).toEqual(trees);
  });

  it('マップの配置物とバス停の標識柱の近くには植えない', () => {
    const project = street();
    const [a, b, ...rest] = planStreetTrees(project, flat);
    const objects = [{ id: 'v', kind: 'vending', x: a.x + STREET_TREE_CLEARANCE - 0.1, y: a.y, z: 0 }];
    const withObject = { ...project, objects } as unknown as MapProject;
    expect(planStreetTrees(withObject, flat, [{ x: b.x, y: b.y }])).toEqual(rest);
  });
});

describe('街路樹の描画', () => {
  it('植樹桝を縁石ブロックと土の 2 枚で、歩道の傾きに沿って描く', () => {
    const [tree] = planStreetTrees(street(), flat);
    /**
     * 東上がりの坂
     * @param x X
     * @returns 高さ
     */
    const slope = (x: number) => x * 0.1;
    const mesh = buildAwningAndPoleMesh([], [], [], [], [], { trees: [tree], groundAt: slope })!;
    expect(mesh.name).toBe('sidewalkTactile');
    const pos = mesh.geometry.getAttribute('position');
    expect(pos.count).toBe(12);
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i) - slope(pos.getX(i))).toBeCloseTo(i < 6 ? 0.02 : 0.035, 4);
    }
    expect(buildAwningAndPoleMesh([], [], [], [], [], { trees: [], groundAt: flat })).toBeNull();
  });

  it('公園の木と同じメッシュ・影で描き、公園の木を描かない設定では置かない', async () => {
    const project = street();
    /**
     * 場面を組み、木の本数を数える
     * @param parkTrees 公園の木を描くか
     * @returns 樹冠・影の本数と、使い回し用に残した街路樹の本数
     */
    const count = async (parkTrees: boolean) => {
      const world = new THREE.Group();
      await populateV3SceneGroup(world, project, { parkTrees, enableStreamCache: true });
      const counts: Record<string, number> = { parkTreeCanopy: 0, parkTreeShadow: 0 };
      world.traverse((o) => {
        if (o instanceof THREE.InstancedMesh && o.name in counts) counts[o.name] += o.count;
      });
      const cache = world.userData.v3StreamCache as V3StreamSceneCache;
      return [counts.parkTreeCanopy, counts.parkTreeShadow, cache.streetTrees.length];
    };
    const [canopy, shadow, cached] = await count(true);
    expect(cached).toBeGreaterThan(10);
    const total = buildProceduralEnvironment(project).parkTrees.length + cached;
    expect([canopy, shadow]).toEqual([total, total]);
    expect(await count(false)).toEqual([0, 0, 0]);
  });
});
