/**
 * 地下鉄の出入口（roppongi_plateau_map §6.4）
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { placeSubwayEntrances, stationNameOf } from '../../../scripts/area/subwayEntrances';
import { pointInPolygon } from '../../../src/domain/math/scalar';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import {
  entranceFootprint,
  planSubwayEntrances,
  SUBWAY_ENTRANCE_HEIGHT,
  SUBWAY_ENTRANCE_LENGTH,
  subwayEntranceGlow,
  subwayEntranceShadowCaster,
} from '../../../src/domain/placement/subwayEntrances';
import { roadHalfWidth } from '../../../src/domain/road/profiles';
import type { MapObjectPlacement, MapProject } from '../../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../../src/editor/MapEditorStore';
import { TileType } from '../../../src/map/MapTypes';
import { applyBlockCollisions } from '../../../src/map/runtime/BuildingTileRaster';
import { populateV3SceneGroup, type V3ChunkRenderEntry } from '../../../src/map/V3SceneBuilder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createBlankCityMap, createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 出入口の配置物
 * @param patch 変える項目
 * @returns 配置物
 */
const entranceAt = (patch: Partial<MapObjectPlacement> = {}): MapObjectPlacement => ({
  id: 'e1',
  kind: 'subway_entrance',
  x: 100,
  y: 120,
  z: 0,
  rotationRad: 0.5,
  heightMode: 'terrain',
  stationName: '試験',
  ...patch,
});

/**
 * 東西の道が 1 本あるマップ
 * @param patch 変える項目
 * @returns マップ
 */
const streetProject = (patch: Partial<MapProject> = {}): MapProject => ({
  ...createTestMapProject({ chunksX: 2, chunksY: 1 }),
  nodes: [gnode('w', 0, 100), gnode('e', 400, 100)],
  edges: [gedge('street', 'w', 'e')],
  objects: [],
  ...patch,
});

describe('地下鉄の出入口の配置', () => {
  it('床は足元の最も高い所にそろえ、低い側は基礎を下ろす', () => {
    /**
     * 東へ上る坂の高さ
     * @param x X
     * @returns 高さ
     */
    const slope = (x: number) => x * 0.1;
    const [auto, manual] = planSubwayEntrances(
      { objects: [entranceAt(), entranceAt({ kind: 'lamp' }), entranceAt({ heightMode: 'manual', z: 30 })] },
      slope,
    );
    const xs = entranceFootprint(auto).map(([x]) => x);
    expect(auto).toMatchObject({ stationName: '試験', angle: 0.5 });
    expect(auto.z).toBeCloseTo(Math.max(...xs) * 0.1, 5);
    expect(auto.footZ).toBeCloseTo(Math.min(...xs) * 0.1, 5);
    expect(manual.z).toBe(30);
    expect(planSubwayEntrances({}, slope)).toEqual([]);
  });

  it('影は奥の上屋の下だけに落とし、夜は口の前を照らす', () => {
    const [e] = planSubwayEntrances({ objects: [entranceAt({ rotationRad: 0 })] }, () => 2);
    const caster = subwayEntranceShadowCaster(e);
    expect(caster.height).toBe(SUBWAY_ENTRANCE_HEIGHT);
    const xs = caster.polygon.map(([x]) => x);
    expect(Math.min(...xs)).toBeCloseTo(e.x - SUBWAY_ENTRANCE_LENGTH / 2, 5);
    expect(Math.max(...xs)).toBeLessThan(e.x + 1);
    const glow = subwayEntranceGlow(e, () => 2);
    const center = glow.corners.reduce((sum, [x]) => sum + x / 4, 0);
    expect(center).toBeGreaterThan(e.x + SUBWAY_ENTRANCE_LENGTH / 2);
    expect(glow.corners[0][2]).toBeGreaterThan(2);
  });

  it('回した外形を当たり判定とタイルに加え、建物は場所を空ける', () => {
    const base = createTestMapProject({ chunksX: 1, chunksY: 1 });
    const project = { ...base, objects: [entranceAt()] };
    const cityMap = createBlankCityMap(100);
    applyBlockCollisions(cityMap, project, 2);
    const box = cityMap.buildingBoxes?.find((b) => b.topZ === SUBWAY_ENTRANCE_HEIGHT);
    expect(box?.polygon).toEqual(entranceFootprint({ x: 100, y: 120, angle: 0.5 }));
    expect(cityMap.tiles[60 * 100 + 50]).toBe(TileType.BUILDING);
    /**
     * 出入口に掛かる建物の数
     * @param p マップ
     * @returns 数
     */
    const covering = (p: MapProject) =>
      buildProceduralEnvironment(p).buildings.filter(
        (b) => Math.abs(b.x - 100) < b.w / 2 + 1 && Math.abs(b.y - 120) < b.d / 2 + 1,
      ).length;
    expect([covering(base) > 0, covering(project)]).toEqual([true, 0]);
  });

  it('シーンでは、本体・案内板・影を立っているチャンクに置く', async () => {
    const base = createTestMapProject({ chunksX: 2, chunksY: 1, tileRoles: buildParkTileRoles(2, 1) });
    const objects = [entranceAt(), entranceAt({ id: 'e2', x: 60, stationName: '別' }), entranceAt({ id: 'e3', x: 80 })];
    const world = new THREE.Group();
    await populateV3SceneGroup(world, { ...base, objects }, {});
    const entries = world.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    const holders = entries.filter((e) => e.group.getObjectByName('subwayEntrances'));
    expect(holders.map((e) => `${e.cx},${e.cy}`)).toEqual(['0,0']);
    const group = holders[0].group.getObjectByName('subwayEntrances') as THREE.Group;
    // 駅名ごとに 1 つの案内板にまとめる
    const signs = group.children.filter((c) => c.name === 'subwayEntranceSigns') as THREE.InstancedMesh[];
    expect(signs.map((s) => s.count).sort()).toEqual([1, 2]);
  });
});

describe('地下鉄の出入口の取り込み', () => {
  const PLAYABLE = { minX: 0, minY: 0, maxX: 400, maxY: 200 };
  const STATIONS = [
    { name: '六本木', at: [350, 100] as [number, number] },
    { name: '六本木一丁目駅', at: [380, 100] as [number, number] },
    { name: '霞ケ関', at: [10, 100] as [number, number] },
  ];

  it('駅名は、名前に含まれる最も長い駅、無ければ最も近い駅にする', () => {
    /**
     * 西寄りの出入口の駅名
     * @param name 出入口の名前
     * @returns 駅名
     */
    const nameOf = (name: string) => stationNameOf({ name, at: [100, 100] }, STATIONS);
    expect(['六本木一丁目駅 1番出口', '六本木駅 3', '霞ヶ関駅A1', '出口2'].map(nameOf)).toEqual([
      '六本木一丁目',
      '六本木',
      '霞ケ関',
      '霞ケ関',
    ]);
    expect(stationNameOf({ name: '1', at: [0, 0] }, [])).toBe('');
  });

  it('実際の位置と同じ側の、歩道の外側に道と平行に置く', () => {
    const at: [number, number] = [150, 125];
    const { objects, skipped } = placeSubwayEntrances(streetProject(), [{ name: '', at }], STATIONS, PLAYABLE);
    expect(skipped).toBe(0);
    const [e] = objects;
    expect(e).toMatchObject({ kind: 'subway_entrance', x: 150, rotationRad: 0, stationName: '霞ケ関' });
    const nearest = Math.min(...entranceFootprint({ x: e.x, y: e.y, angle: 0 }).map(([, y]) => y));
    expect(nearest).toBeGreaterThan(100 + roadHalfWidth('R2_4L') + 2);
    expect(nearest).toBeLessThan(125);
  });

  it('ふさがっていれば道に沿ってずらし、池だけの側は反対側へ移す', () => {
    const at: [number, number] = [150, 125];
    /**
     * 同じ位置の出入口を置く
     * @param p マップ
     * @returns 配置物
     */
    const place = (p: MapProject) => placeSubwayEntrances(p, [{ name: '', at }], STATIONS, PLAYABLE).objects[0];
    const free = place(streetProject());
    const lamp = entranceAt({ kind: 'lamp', x: free.x, y: free.y });
    const moved = place(streetProject({ objects: [lamp] }));
    expect(moved.y).toBe(free.y);
    expect(Math.abs(moved.x - free.x)).toBeGreaterThan(5);
    const cells = Array.from({ length: 40 }, (_, x) => [10, 11, 12, 13].map((y) => [`${x},${y}`, 'water'] as const));
    const opposite = place(streetProject({ tileRoles: Object.fromEntries(cells.flat()) }));
    expect(opposite.y).toBeLessThan(100);
  });

  it('道から遠い・走れる範囲の外・近すぎる出入口は置かない', () => {
    const points: Array<[number, number]> = [
      [150, 125],
      [155, 125],
      [150, 190],
      [450, 125],
    ];
    const { objects, skipped } = placeSubwayEntrances(
      streetProject(),
      points.map((at) => ({ name: '', at })),
      STATIONS,
      PLAYABLE,
    );
    expect([objects.length, skipped]).toEqual([1, 2]);
    expect(
      objects.every(
        (o) =>
          !pointInPolygon(o.x, o.y, [
            [0, 100 - 5],
            [400, 95],
            [400, 105],
            [0, 105],
          ]),
      ),
    ).toBe(true);
  });
});

describe('エディタでの出入口の編集', () => {
  it('仮の駅名を付けて置き、駅名を変えて元に戻せる', () => {
    const store = new MapEditorStore(streetProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('object');
    const placed = ctrl.placeObject(100, 130, 'subway_entrance') as MapObjectPlacement;
    expect(placed.stationName).toBeTruthy();
    /**
     * 今の駅名
     * @returns 駅名
     */
    const name = () => store.getProject().objects?.find((o) => o.id === placed.id)?.stationName;
    ctrl.selection.selectAtWorld(100, 130);
    expect(ctrl.updateSelectedObject({ stationName: ' 赤坂 ' })).toBe(true);
    expect(name()).toBe('赤坂');
    store.undo();
    expect(name()).toBe(placed.stationName);
  });
});
