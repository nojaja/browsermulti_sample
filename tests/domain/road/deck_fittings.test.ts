/**
 * 高架道路の防音壁と照明柱（road_geometry_and_junction §9.8）
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { deckStreetLight, streetLightGlowQuads } from '../../../src/domain/placement/streetLights';
import type { Vec2 } from '../../../src/domain/road/centerline';
import {
  canHaveDeckLights,
  canHaveSoundWall,
  DECK_LIGHT_SPACING,
  type DeckFittings,
  planDeckFittings,
  SOUND_WALL_HEIGHT,
  SOUND_WALL_PANEL,
} from '../../../src/domain/road/deckFittings';
import { roadHalfWidth } from '../../../src/domain/road/profiles';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import { VIADUCT_BARRIER_HEIGHT, type ViaductDeckOutline } from '../../../src/domain/road/viaductStructure';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { buildDeckLightsMesh, buildSoundWallsGroup } from '../../../src/map/roads/DeckFittingsMesh';
import { populateV3SceneGroup, type V3ChunkRenderEntry } from '../../../src/map/V3SceneBuilder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

const DECK = { elevationMode: 'viaduct', roadClass: 'expressway', roadProfile: 'R1_2L' } as const;
const ONEWAY = { ...DECK, onewayDirection: 'forward' } as const;
const FITTED = { soundWall: true, deckLights: true } as const;
const LINE = [gnode('w', 20, 100), gnode('e', 380, 100)];
const HALF = roadHalfWidth('R1_2L');

/**
 * 道路を組み立て、付属物を取り出す
 * @param nodes 接続点
 * @param edges 線
 * @returns 付属物（無ければ空）
 */
function fittingsOf(nodes: MapNode[], edges: MapEdge[]): DeckFittings {
  return buildRoadNetworkGeometry(nodes, edges).deckFittings ?? { walls: [], lights: [] };
}

/**
 * 東西の高架 1 本の付属物
 * @param patch 線の項目
 * @returns 付属物
 */
const lineOf = (patch: Partial<MapEdge>): DeckFittings => fittingsOf(LINE, [gedge('d', 'w', 'e', patch)]);

describe('防音壁と照明柱の配置', () => {
  it('防音壁は高架の道路だけ、照明柱は取付道路にも付けられる', () => {
    const kinds = [
      { kind: 'road', elevationMode: 'viaduct' },
      { kind: 'road', elevationMode: 'ramp' },
      { kind: 'road', elevationMode: 'ground' },
      { kind: 'rail', elevationMode: 'viaduct' },
    ] as const;
    expect(kinds.map(canHaveSoundWall)).toEqual([true, false, false, false]);
    expect(kinds.map(canHaveDeckLights)).toEqual([true, true, false, false]);
  });

  it('指定の無い線と、付けられない線には何も出さない', () => {
    expect(buildRoadNetworkGeometry(LINE, [gedge('d', 'w', 'e', ONEWAY)])).not.toHaveProperty('deckFittings');
    expect(lineOf({ ...FITTED, elevationMode: 'ground' })).toEqual({ walls: [], lights: [] });
  });

  it('防音壁を左右の壁高欄の上に、すき間なく並べる', () => {
    const { walls } = lineOf({ ...ONEWAY, soundWall: true });
    const [north, south] = [walls.filter((w) => w.y0 < 100), walls.filter((w) => w.y0 > 100)];
    expect(north).toHaveLength(south.length);
    for (const row of [north, south]) {
      expect(row.every((w) => w.x1 - w.x0 <= SOUND_WALL_PANEL && Math.abs(w.y0 - 100) > HALF)).toBe(true);
      row.slice(1).forEach((w, i) => expect([w.x0, w.y0, w.z0]).toEqual([row[i].x1, row[i].y1, row[i].z1]));
    }
  });

  it('一方通行は走る向きの右側だけ、対面通行は左右に互い違いに照明柱を立てる', () => {
    const forward = lineOf({ ...ONEWAY, deckLights: true }).lights;
    const backward = lineOf({ ...ONEWAY, onewayDirection: 'backward', deckLights: true }).lights;
    // y は南向きなので、東へ走る車の右は y の大きい側
    expect(forward.length).toBeGreaterThan(5);
    expect(forward.every((l) => l.y > 100 + HALF)).toBe(true);
    expect(backward.every((l) => l.y < 100 - HALF)).toBe(true);
    const both = lineOf({ ...DECK, deckLights: true }).lights.sort((a, b) => a.x - b.x);
    both.slice(1).forEach((l, i) => {
      expect(l.x - both[i].x).toBeCloseTo(DECK_LIGHT_SPACING / 2, 3);
      expect(l.side).not.toBe(both[i].side);
    });
    // 灯具は車道側を向く
    for (const l of [...forward, ...backward, ...both]) expect(Math.sin(l.angle) * (100 - l.y)).toBeGreaterThan(0);
  });

  it('部材の上端に届く高さの床版が重なる所には、板も柱も置かない', () => {
    const pts: Vec2[] = [
      [0, 100],
      [300, 100],
    ];
    const edge = gedge('d', 'w', 'e', { ...ONEWAY, ...FITTED });
    /**
     * 線の中ほどを、南北に走る幅 40m の床版が横切るときの付属物
     * @param z 横切る床版の高さ（線の路面は 10m）
     * @returns 床版の下（または中）にある板と柱の数
     */
    const covered = (z: number) => {
      const deck: ViaductDeckOutline = {
        left: [
          [130, 0, z],
          [130, 200, z],
        ],
        right: [
          [170, 0, z],
          [170, 200, z],
        ],
      };
      const fitted = { edge, pts, centerZs: [10, 10], own: new Set<ViaductDeckOutline>() };
      const { walls, lights } = planDeckFittings([fitted], [], [deck]) as DeckFittings;
      return [
        walls.filter((w) => w.x1 > 131 && w.x0 < 169).length,
        lights.filter((l) => l.x > 130 && l.x < 170).length,
      ];
    };
    expect(covered(10)).toEqual([0, 0]);
    // 防音壁の上は空いているが、照明柱は届く
    expect(covered(17)).toEqual([expect.any(Number), 0]);
    expect(covered(17)[0]).toBeGreaterThan(10);
    expect(covered(20)[1]).toBeGreaterThan(0);
    expect(covered(0)[1]).toBeGreaterThan(0);
  });

  it('防音壁を、壁高欄の上の当たり判定にする', () => {
    const plain = buildRoadNetworkGeometry(LINE, [gedge('d', 'w', 'e', ONEWAY)]).viaductBarriers;
    const built = buildRoadNetworkGeometry(LINE, [gedge('d', 'w', 'e', { ...ONEWAY, soundWall: true })]);
    const added = built.viaductBarriers.slice(plain.length);
    expect(added).toHaveLength(built.deckFittings?.walls.length ?? 0);
    const [wall] = built.deckFittings?.walls ?? [];
    expect(added[0].zBottom).toBeCloseTo((wall.z0 + wall.z1) / 2 + VIADUCT_BARRIER_HEIGHT, 5);
    expect(added[0].zTop - added[0].zBottom).toBeCloseTo(SOUND_WALL_HEIGHT, 5);
  });
});

describe('合流・分岐の口元', () => {
  const nodes = [gnode('w', 0, 100), gnode('fork', 300, 100), gnode('e', 800, 100), gnode('s', 800, 220)].map(
    (n): MapNode => ({ ...n, override: 'none' }),
  );
  /**
   * 東へ走る本線から、右（南）へ枝が分かれる高架
   * @param direction 走る向き
   * @returns 付属物
   */
  const forkOf = (direction: 'forward' | 'backward'): DeckFittings => {
    const line = { ...ONEWAY, onewayDirection: direction, ...FITTED };
    return fittingsOf(nodes, [
      gedge('in', 'w', 'fork', line),
      gedge('main', 'fork', 'e', line),
      gedge('branch', 'fork', 's', { ...line, soundWall: undefined }),
    ]);
  };
  /**
   * 口元の中（本線と枝が離れるまで）の部材の側
   * @param ys 部材の位置 [x, y]
   * @returns 本線の中心より北と南の数
   */
  const sidesOf = (ys: Array<[number, number]>): [number, number] => {
    const inside = ys.filter(([x]) => x > 310 && x < 325);
    return [inside.filter(([, y]) => y < 100).length, inside.filter(([, y]) => y > 100).length];
  };

  it('防音壁が、1 枚の路面になる口元の両側で途切れない', () => {
    const [north, south] = sidesOf(forkOf('forward').walls.map((w) => [w.x0, w.y0]));
    expect(Math.min(north, south)).toBeGreaterThan(0);
  });

  it('照明柱は、走る向きの右側の外周にだけ続く', () => {
    /**
     * 口元にある照明柱の側
     * @param direction 走る向き
     * @returns 北と南の数
     */
    const lights = (direction: 'forward' | 'backward') => {
      const list = forkOf(direction).lights.filter((l) => l.x > 300 && l.x < 340);
      return [list.filter((l) => l.y < 100).length > 0, list.filter((l) => l.y > 100).length > 0];
    };
    expect(lights('forward')).toEqual([false, true]);
    expect(lights('backward')).toEqual([true, false]);
  });

  it('照らす路面は、外周から車道の幅だけ内側へ広げる', () => {
    for (const l of forkOf('forward').lights.filter((o) => o.x > 300 && o.x < 340)) {
      const [outer, , , inner] = l.pool;
      expect(Math.hypot(outer[0] - inner[0], outer[1] - inner[1])).toBeCloseTo(HALF * 2, 3);
      expect(inner[1]).toBeLessThan(outer[1]);
    }
  });
});

describe('防音壁と照明柱の表示', () => {
  const { walls, lights } = lineOf({ ...ONEWAY, ...FITTED });

  it('防音壁は支柱と透ける板、照明柱は 1 つのメッシュにまとめる', () => {
    expect([buildSoundWallsGroup([]), buildDeckLightsMesh([])]).toEqual([null, null]);
    const group = buildSoundWallsGroup(walls) as THREE.Group;
    const panels = group.getObjectByName('soundWallPanels') as THREE.Mesh;
    expect((panels.material as THREE.Material).transparent).toBe(true);
    expect(panels.geometry.getAttribute('position').count).toBe(walls.length * 6);
    const box = new THREE.Box3().setFromObject(group);
    expect(box.max.y).toBeCloseTo(walls[0].z0 + VIADUCT_BARRIER_HEIGHT + SOUND_WALL_HEIGHT, 1);
    const poles = new THREE.Box3().setFromObject(buildDeckLightsMesh(lights) as THREE.Mesh);
    expect(poles.min.y).toBeGreaterThan(walls[0].z0 - 1);
  });

  it('夜の光だまりは、下の地面ではなく高架の路面に置く', () => {
    const [pool] = streetLightGlowQuads(deckStreetLight(lights[0]), () => -50);
    expect(pool).toMatchObject({ pool: true, fixed: true });
    pool.corners.forEach(([, , z], i) => expect(z - lights[0].pool[i][2]).toBeCloseTo(0.2, 5));
  });

  it('シーンではチャンクごとに置き、照明柱は街灯の設定に従う', async () => {
    const base = createTestMapProject({ chunksX: 2, chunksY: 1, tileRoles: buildParkTileRoles(2, 1) });
    const project = { ...base, nodes: LINE, edges: [gedge('d', 'w', 'e', { ...ONEWAY, ...FITTED })] };
    /**
     * シーンを組み立て、防音壁と照明柱を持つチャンクの数を数える
     * @param streetLights 街灯を出すか
     * @returns 防音壁・照明柱のあるチャンクの数
     */
    const count = async (streetLights: boolean) => {
      const world = new THREE.Group();
      await populateV3SceneGroup(world, project, { streetLights });
      const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
      return ['soundWalls', 'deckLights'].map((n) => entries.filter((e) => e.group.getObjectByName(n)).length);
    };
    expect(await count(true)).toEqual([2, 2]);
    expect(await count(false)).toEqual([2, 0]);
  });
});
