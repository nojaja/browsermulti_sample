import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../domain/placement/proceduralStructures';
import {
  AWNING_BOTTOM_ABOVE_FLOOR,
  AWNING_COLORS,
  AWNING_DEPTH,
  AWNING_TOP_ABOVE_FLOOR,
  AWNING_WIDTH_MAX,
  AWNING_WIDTH_MIN,
  type AwningPlacement,
  awningShadowCaster,
  buildingGroundWalls,
  FACADE_MAX_SETBACK,
  FLAG_COLORS,
  FLAG_MAX_PER_WALL,
  type FlagPlacement,
  planStreetDressing,
  type StreetDressingSurfaces,
  setbackToSidewalk,
  wallFacesSidewalk,
} from '../domain/placement/streetDressing';
import { getProjectRoadSurfaces } from '../domain/road/walkSurface';
import {
  AWNING_STRIPE_WIDTH,
  buildAwningAndPoleMesh,
  buildFlagClothMesh,
  createFlagClothGeometry,
  FLAG_CLOTH_BOTTOM,
  FLAG_CLOTH_TOP,
  FLAG_POLE_HEIGHT,
  flagShadowCasters,
  getFlagClothMaterial,
  pushAwning,
} from '../src/map/StreetDressingMesh';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import { readTestMapProject } from './helpers/testMaps';

const project = readTestMapProject('shibuya');
const env = buildProceduralEnvironment(project);
const surfaces = getProjectRoadSurfaces(project);
const plan = planStreetDressing(env.buildings, surfaces, () => 1.62);

describe('のぼり旗・日除けの配置（§9.2）', () => {
  it('商業ビルの通りに面した壁に日除けを付け、その前（車道でない所）にのぼり旗を立てる', () => {
    expect(plan.awnings.length).toBeGreaterThan(30);
    expect(plan.flags.length).toBeGreaterThan(30);
    for (const f of plan.flags) expect(surfaces.isRoad(f.x, f.y)).toBe(false);
    for (const a of plan.awnings) {
      // 日除けの正面へ進むと、車道より先に歩道に当たる
      let hit: 'sidewalk' | 'road' | null = null;
      for (let d = 0.5; d <= FACADE_MAX_SETBACK && !hit; d += 0.5) {
        const x = a.x + Math.cos(a.angle) * d;
        const y = a.y + Math.sin(a.angle) * d;
        if (surfaces.isSidewalk(x, y)) hit = 'sidewalk';
        else if (surfaces.isRoad(x, y)) hit = 'road';
      }
      expect(hit).toBe('sidewalk');
    }
  });

  it('日除けは 1 階の床から決まった高さに付き、幅・色が範囲内に収まる', () => {
    const commercial = env.buildings.filter((b) => b.kind === 'commercial_building');
    const floors = new Set(commercial.map((b) => b.layers.find((l) => l.role === 'ground')?.zBottom));
    for (const a of plan.awnings) {
      expect(a.width).toBeGreaterThanOrEqual(AWNING_WIDTH_MIN);
      expect(a.width).toBeLessThanOrEqual(AWNING_WIDTH_MAX);
      expect(a.depth).toBe(AWNING_DEPTH);
      expect([...floors].some((z) => Math.abs((z ?? -99) - (a.zTop - AWNING_TOP_ABOVE_FLOOR)) < 1e-9)).toBe(true);
      expect(a.zTop - a.zBottom).toBeCloseTo(AWNING_TOP_ABOVE_FLOOR - AWNING_BOTTOM_ABOVE_FLOOR);
      expect(a.color).toBeLessThan(AWNING_COLORS.length);
    }
    for (const f of plan.flags) expect(f.color).toBeLessThan(FLAG_COLORS.length);
  });

  it('商業ビル以外には付けない（商業ビルを除くと何も置かない）', () => {
    const others = env.buildings.filter((b) => b.kind !== 'commercial_building');
    const none = planStreetDressing(others, surfaces, () => 0);
    expect(none.awnings).toHaveLength(0);
    expect(none.flags).toHaveLength(0);
  });

  it('同じ入力なら同じ配置になり（決定論的）、1 つの壁の旗は上限以下', () => {
    expect(planStreetDressing(env.buildings, surfaces, () => 1.62)).toEqual(plan);
    const byKey = new Map<string, number>();
    for (const f of plan.flags) {
      const key = `${f.angle.toFixed(4)}|${Math.round(f.x / 10)},${Math.round(f.y / 10)}`;
      byKey.set(key, (byKey.get(key) ?? 0) + 1);
    }
    expect(Math.max(...byKey.values())).toBeLessThanOrEqual(FLAG_MAX_PER_WALL * 2);
  });
});

describe('壁の向き（§9.2）', () => {
  it('当たり矩形の 4 辺の外向き法線は建物の中心から離れる向き', () => {
    const b = env.buildings.find((x) => !x.footprintPolygon && x.collisionParts.length === 1);
    expect(b).toBeDefined();
    if (!b) return;
    const walls = buildingGroundWalls(b);
    expect(walls).toHaveLength(4);
    for (const w of walls) {
      const mx = (w.a[0] + w.b[0]) / 2 - b.x;
      const my = (w.a[1] + w.b[1]) / 2 - b.y;
      expect(w.nx * mx + w.ny * my).toBeGreaterThan(0);
    }
  });

  it('壁から外へ進んで車道より先に歩道に当たれば通りに面する（中央と 1/4・3/4 のどちらか）', () => {
    const wall = { a: [0, 0] as [number, number], b: [10, 0] as [number, number], nx: 0, ny: -1, length: 10 };
    // 敷地 5m の先に歩道（y < -5）、その先に車道（y < -8）
    const street = stripStreet(-6, 6);
    expect(setbackToSidewalk(wall, 0.5, street)).toBeCloseTo(5.5);
    expect(setbackToSidewalk(wall, 0.8, street)).toBeNull();
    expect(wallFacesSidewalk(wall, street)).toBe(true);
    const narrow = stripStreet(4, 6);
    expect(wallFacesSidewalk(wall, narrow)).toBe(false);
    const far = farSidewalk(FACADE_MAX_SETBACK + 1);
    expect(wallFacesSidewalk(wall, far)).toBe(false);
  });

  it('日除けの影は張り出しの足元の矩形で、宙に浮いた板として下端・上端の高さを持つ', () => {
    const a = plan.awnings[0];
    const c = awningShadowCaster(a);
    expect(c.polygon).toHaveLength(4);
    expect(c.baseHeight).toBeCloseTo(a.zBottom - a.groundZ);
    expect(c.height).toBeCloseTo(a.zTop - a.groundZ);
    const [p0, p1, p2] = c.polygon;
    expect(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])).toBeCloseTo(a.width);
    expect(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])).toBeCloseTo(a.depth);
  });
});

/**
 * 壁の外 5〜8m が歩道（x0 < x < x1 の範囲だけ）、その先が車道の街路
 * @param x0 歩道の x 下限
 * @param x1 歩道の x 上限
 * @returns 判定
 */
function stripStreet(x0: number, x1: number): StreetDressingSurfaces {
  return {
    /**
     * 歩道か
     * @param x x
     * @param y y
     * @returns 歩道なら true
     */
    isSidewalk: (x: number, y: number) => y < -5 && y >= -8 && x > x0 && x < x1,
    /**
     * 車道か
     * @param _x x
     * @param y y
     * @returns 車道なら true
     */
    isRoad: (_x: number, y: number) => y < -8,
  };
}

/**
 * 壁から distance より先だけが歩道で、車道がない街路
 * @param distance 歩道までの距離
 * @returns 判定
 */
function farSidewalk(distance: number): StreetDressingSurfaces {
  return {
    /**
     * 歩道か
     * @param _x x
     * @param y y
     * @returns 歩道なら true
     */
    isSidewalk: (_x: number, y: number) => y < -distance,
    /**
     * 車道はない
     * @returns false
     */
    isRoad: () => false,
  };
}

describe('のぼり旗・日除けの描画（§9.2）', () => {
  const awning: AwningPlacement = {
    x: 0,
    y: 0,
    angle: 0,
    width: 5,
    depth: 1.3,
    zTop: 4,
    zBottom: 3.2,
    groundZ: 1,
    color: 0,
    striped: true,
  };
  const flag: FlagPlacement = { x: 3, y: 4, z: 1, angle: Math.PI / 2, color: 2 };

  it('日除けは縞ごとに屋根と垂れ幕を書き、縞の日除けは白と色を交互に使う', () => {
    const sink = { pos: [] as number[], col: [] as number[] };
    pushAwning(sink, awning);
    const stripes = Math.round(awning.width / AWNING_STRIPE_WIDTH);
    expect(sink.pos.length / 3).toBe(stripes * 12);
    const firstR = sink.col[0];
    const secondR = sink.col[12 * 3];
    expect(firstR).not.toBeCloseTo(secondR);
    // 壁側の上端は zTop（Three.js の Y）、先端の下端は zBottom
    const ys = sink.pos.filter((_, i) => i % 3 === 1);
    expect(Math.max(...ys)).toBeCloseTo(awning.zTop);
    expect(Math.min(...ys)).toBeCloseTo(awning.zBottom);
    const xs = sink.pos.filter((_, i) => i % 3 === 0);
    expect(Math.max(...xs)).toBeCloseTo(awning.depth);
    expect(Math.min(...xs)).toBeCloseTo(0);
  });

  it('日除けと竿はチャンクに 1 つの静的メッシュ、旗の布は 1 つの InstancedMesh（色は旗の色）', () => {
    const mesh = buildAwningAndPoleMesh([awning], [flag, flag]);
    expect(mesh).not.toBeNull();
    const verts = (mesh?.geometry.getAttribute('position').count ?? 0) as number;
    expect(verts).toBe(Math.round(awning.width / AWNING_STRIPE_WIDTH) * 12 + 2 * 24);
    expect((mesh?.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);
    const cloth = buildFlagClothMesh([flag], { value: 0 });
    expect(cloth?.count).toBe(1);
    const c = new THREE.Color();
    cloth?.getColorAt(0, c);
    expect(c.getHex()).toBe(new THREE.Color(FLAG_COLORS[2]).getHex());
    expect(buildAwningAndPoleMesh([], [])).toBeNull();
    expect(buildFlagClothMesh([], { value: 0 })).toBeNull();
  });

  it('旗の布は竿から +X へ伸び、竿側は揺れず離れるほど揺れ、風の uniform を共有する', () => {
    const geo = createFlagClothGeometry();
    const pos = geo.getAttribute('position');
    const t = geo.getAttribute('aShellT');
    let minX = Infinity;
    for (let i = 0; i < pos.count; i++) {
      minX = Math.min(minX, pos.getX(i));
      expect(pos.getY(i)).toBeGreaterThanOrEqual(FLAG_CLOTH_BOTTOM - 1e-6);
      expect(pos.getY(i)).toBeLessThanOrEqual(FLAG_CLOTH_TOP + 1e-6);
      if (pos.getX(i) <= minX + 1e-6 && Math.abs(pos.getY(i) - FLAG_CLOTH_TOP) < 1e-6) expect(t.getX(i)).toBe(0);
    }
    expect(minX).toBeGreaterThan(0);
    const wind = { value: 0 };
    const mat = getFlagClothMaterial(wind);
    expect(getFlagClothMaterial(wind)).toBe(mat);
    expect(mat.userData.gpuWindUniform).toBe(wind);
  });

  it('旗の影は竿（地面に立つ）と宙に浮いた布の 2 つ', () => {
    const [pole, cloth] = flagShadowCasters(flag);
    expect(pole.baseHeight ?? 0).toBe(0);
    expect(pole.height).toBe(FLAG_POLE_HEIGHT);
    expect(cloth.baseHeight).toBe(FLAG_CLOTH_BOTTOM);
    expect(cloth.height).toBe(FLAG_CLOTH_TOP);
  });

  it('シーン構築: 指定すると渋谷のチャンクに日除け・旗のメッシュが入り、指定しなければ入らない', async () => {
    /**
     * 名前ごとのメッシュ数
     * @param streetDressing 描くか
     * @returns 名前 → 数
     */
    const count = async (streetDressing: boolean): Promise<Map<string, number>> => {
      const group = new THREE.Group();
      await populateV3SceneGroup(
        group,
        project,
        { version: '1.0', items: {} },
        { includePickupMarkers: false, streetDressing },
      );
      const names = new Map<string, number>();
      group.traverse((o) => {
        if (o.name) names.set(o.name, (names.get(o.name) ?? 0) + 1);
      });
      return names;
    };
    const on = await count(true);
    expect(on.get('streetAwnings') ?? 0).toBeGreaterThan(0);
    expect(on.get('noboriFlags') ?? 0).toBeGreaterThan(0);
    const off = await count(false);
    expect(off.get('streetAwnings')).toBeUndefined();
    expect(off.get('noboriFlags')).toBeUndefined();
    // 点字ブロックは指定に関係なく描く
    expect(off.get('sidewalkTactile') ?? 0).toBeGreaterThan(0);
  });
});
