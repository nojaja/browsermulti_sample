import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createStreetGroundFn } from '../domain/placement/streetFront';
import {
  planStreetLights,
  STREET_LIGHT_ARM,
  STREET_LIGHT_CURB_INSET,
  STREET_LIGHT_END_MARGIN,
  STREET_LIGHT_HEIGHT,
  STREET_LIGHT_LAMP_CLEARANCE,
  STREET_LIGHT_POOL_RADIUS_RATIO,
  STREET_LIGHT_SPACING,
  STREET_LIGHT_STAGGER,
  STREET_LIGHT_TALL_HEIGHT,
  STREET_LIGHT_WIDE_ROAD,
  type StreetLightPlacement,
  streetLightGlowQuads,
  streetLightShadowCasters,
} from '../domain/placement/streetLights';
import { pointAtDistance, polylineLength } from '../domain/road/centerline';
import { ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from '../domain/road/profiles';
import { getCachedRoadLayout } from '../domain/road/roadLayout';
import type { MapEdge, MapProject } from '../domain/schema/mapSchema';
import { buildAwningAndPoleMesh } from '../src/map/StreetDressingMesh';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import { readTestMapProject } from './helpers/testMaps';
import { sliceProjectToChunks } from './helpers/testMapProject';

const project = readTestMapProject('shibuya');
const smallProject = sliceProjectToChunks(project, 2, 2, 1, 1);
const ground = createStreetGroundFn(project);
const lights = planStreetLights(project, ground);

/**
 * 街灯が置かれた辺
 * @param l 街灯
 * @returns 辺
 */
function edgeOf(l: StreetLightPlacement): MapEdge {
  const e = project.edges.find((x) => x.id === l.edgeId);
  if (!e) throw new Error('辺が無い');
  return e;
}

describe('道路沿いの街灯の配置（visual_update_daytime_tokyo_spec §10.8）', () => {
  it('テスト用の渋谷マップの地上の道路に置かれ、決定論的', () => {
    expect(lights.length).toBeGreaterThan(20);
    expect(planStreetLights(project, ground)).toEqual(lights);
    for (const l of lights) {
      const e = edgeOf(l);
      expect(e.kind).toBe('road');
      expect(e.elevationMode).toBe('ground');
    }
  });

  it('縁石から歩道側へ 0.5m、灯具は車道側を向き、腕の先が車道の上に出る', () => {
    const layout = getCachedRoadLayout(project.nodes, project.edges);
    for (const l of lights.slice(0, 60)) {
      const e = edgeOf(l);
      const base = layout.edges.get(e.id)?.base;
      if (!base) throw new Error('中心線が無い');
      const { point, tangent } = pointAtDistance(base, l.along);
      const sign = l.side === 'left' ? 1 : -1;
      const nx = -tangent[1] * sign;
      const ny = tangent[0] * sign;
      const off = ROAD_WIDTH_METERS[e.roadProfile] * 0.5 + STREET_LIGHT_CURB_INSET;
      expect(l.x).toBeCloseTo(point[0] + nx * off, 6);
      expect(l.y).toBeCloseTo(point[1] + ny * off, 6);
      // 車道側（法線と逆）を向く
      expect(Math.cos(l.angle) * nx + Math.sin(l.angle) * ny).toBeCloseTo(-1, 6);
      expect(l.headX).toBeCloseTo(l.x + Math.cos(l.angle) * STREET_LIGHT_ARM, 6);
      expect(l.headY).toBeCloseTo(l.y + Math.sin(l.angle) * STREET_LIGHT_ARM, 6);
      expect(l.z).toBeCloseTo(ground(l.x, l.y), 6);
    }
  });

  it('歩道の幅 1.5m 以上の側だけ。区間の両端 12m には置かず、30m 間隔で左右は 15m ずらす', () => {
    const layout = getCachedRoadLayout(project.nodes, project.edges);
    for (const l of lights) {
      const e = edgeOf(l);
      const pattern = l.side === 'left' ? e.sidewalkLeft : e.sidewalkRight;
      expect(SIDEWALK_WIDTH_METERS[pattern] ?? 0).toBeGreaterThanOrEqual(1.5);
      const base = layout.edges.get(e.id)?.base;
      if (!base) throw new Error('中心線が無い');
      const len = polylineLength(base);
      expect(l.along).toBeGreaterThanOrEqual(STREET_LIGHT_END_MARGIN - 1e-9);
      expect(l.along).toBeLessThanOrEqual(len - STREET_LIGHT_END_MARGIN + 1e-9);
      const start = STREET_LIGHT_END_MARGIN + (l.side === 'right' ? STREET_LIGHT_STAGGER : 0);
      const k = (l.along - start) / STREET_LIGHT_SPACING;
      expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-6);
    }
  });

  it('柱の高さは 8m、車道の幅 14m 以上の道路は 10m', () => {
    for (const l of lights) {
      const wide = ROAD_WIDTH_METERS[edgeOf(l).roadProfile] >= STREET_LIGHT_WIDE_ROAD;
      expect(l.height).toBe(wide ? STREET_LIGHT_TALL_HEIGHT : STREET_LIGHT_HEIGHT);
    }
  });

  it('地図の配置物の街灯から 10m 以内には置かない', () => {
    const l0 = lights[0];
    const withLamp: MapProject = {
      ...project,
      objects: [
        ...(project.objects ?? []),
        { id: 'lampX', kind: 'lamp', x: l0.x + 3, y: l0.y, z: l0.z, rotationRad: 0 },
      ],
    };
    const again = planStreetLights(withLamp, ground);
    for (const l of again)
      expect(Math.hypot(l.x - (l0.x + 3), l.y - l0.y)).toBeGreaterThan(STREET_LIGHT_LAMP_CLEARANCE);
    expect(again.length).toBeLessThan(lights.length);
  });
});

describe('街灯の形と光（§10.8）', () => {
  const l: StreetLightPlacement = {
    edgeId: 'e',
    side: 'left',
    along: 20,
    x: 10,
    y: 20,
    z: 2,
    angle: 0,
    height: 8,
    headX: 10 + STREET_LIGHT_ARM,
    headY: 20,
  };

  it('影を落とす物体は柱（地面から上端まで）と、宙に浮いた腕・灯具', () => {
    const casters = streetLightShadowCasters(l);
    expect(casters).toHaveLength(2);
    expect(casters[0].height).toBe(8);
    expect(casters[0].baseHeight ?? 0).toBe(0);
    expect(casters[1].baseHeight).toBeGreaterThan(7);
    const xs = casters[1].polygon.map((p) => p[0]);
    expect(Math.max(...xs)).toBeGreaterThan(10 + STREET_LIGHT_ARM);
  });

  it('夜の光は灯具の真下の路面の光だまり（半径 = 柱の高さ × 1.15）と、灯具の上面の発光面', () => {
    const quads = streetLightGlowQuads(l, () => 2);
    const pool = quads.find((q) => q.pool);
    const face = quads.find((q) => !q.pool);
    if (!pool || !face) throw new Error('光が無い');
    const cx = (pool.corners[0][0] + pool.corners[2][0]) / 2;
    const cy = (pool.corners[0][1] + pool.corners[2][1]) / 2;
    expect(cx).toBeCloseTo(l.headX, 6);
    expect(cy).toBeCloseTo(l.headY, 6);
    expect((pool.corners[2][0] - pool.corners[0][0]) / 2).toBeCloseTo(8 * STREET_LIGHT_POOL_RADIUS_RATIO, 6);
    expect(face.corners[0][2]).toBeGreaterThan(2 + 8);
  });

  it('柱・腕・灯具は日除けと同じチャンクの静的メッシュに入る（ドローコールを増やさない）', () => {
    const mesh = buildAwningAndPoleMesh([], [], [], [], [l]);
    expect(mesh).not.toBeNull();
    expect(mesh?.name).toBe('streetAwnings');
    expect(buildAwningAndPoleMesh([], [], [], [], [])).toBeNull();
  });
});

describe('シーンへの組み込み（§10.8）', () => {
  /**
   * テスト用の渋谷マップのシーンを作る
   * @param streetLights 街灯を置くか
   * @returns ワールド
   */
  async function scene(streetLights: boolean): Promise<THREE.Group> {
    const group = new THREE.Group();
    await populateV3SceneGroup(
      group,
      smallProject,
      { version: '1.0', items: {} },
      { includePickupMarkers: false, streetLights, nightLights: true },
    );
    return group;
  }

  /**
   * 名前の付いたメッシュの頂点数の合計
   * @param g ワールド
   * @param name 名前
   * @returns 頂点数
   */
  function vertexCount(g: THREE.Group, name: string): number {
    let n = 0;
    g.traverse((o) => {
      if (o.name === name && o instanceof THREE.Mesh) n += o.geometry.getAttribute('position').count;
    });
    return n;
  }

  it('指定すると街灯の柱が静的メッシュに、夜の光が光のメッシュに加わる（メッシュの数は増えない）', async () => {
    const on = await scene(true);
    const off = await scene(false);
    expect(vertexCount(on, 'streetAwnings')).toBeGreaterThan(vertexCount(off, 'streetAwnings'));
    expect(vertexCount(on, 'nightGlow')).toBeGreaterThan(vertexCount(off, 'nightGlow'));
    let meshesOn = 0;
    let meshesOff = 0;
    on.traverse((o) => {
      if (o.name === 'nightGlow') meshesOn++;
    });
    off.traverse((o) => {
      if (o.name === 'nightGlow') meshesOff++;
    });
    expect(meshesOn).toBe(1);
    expect(meshesOff).toBe(1);
  });
});
