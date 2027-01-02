import { describe, expect, it, vi } from 'vitest';
import type { MapEdge, MapProject } from '../../../src/domain/schema/mapSchema';
import { BIOME_LIST, TileType } from '../../../src/map/MapTypes';
import {
  AbstractNpcRunner,
  buildElevatedNetworks,
  buildPreviewSceneDescriptor,
  buildRailEdgePaths,
  compileV3ProjectToCityMap,
  RegionStreamManager,
} from '../../../src/map/V3RuntimeBridge';

/**
 * @param overrides アサーションに必要なプロジェクト情報
 * @returns 1 チャンクの検証用プロジェクト
 */
function makeProject(overrides: Partial<MapProject> = {}): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'Runtime fixture',
      description: '',
      chunksX: 1,
      chunksY: 1,
      seed: 27,
      hasCircularTrain: false,
      biomes: [],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: [],
    objects: [],
    ...overrides,
  };
}

/**
 * @param id エッジの ID
 * @param from 始点の ID
 * @param to 終点の ID
 * @param overrides エッジ種別や形状
 * @returns 検証用エッジ
 */
function makeEdge(id: string, from: string, to: string, overrides: Partial<MapEdge> = {}): MapEdge {
  return {
    id,
    from,
    to,
    kind: 'rail',
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'viaduct',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    ...overrides,
  };
}

describe('地図ストリーミング境界と抽象運行', () => {
  it('余白の負座標を除外し、最後に触れたリージョンを残す', () => {
    expect(() => new RegionStreamManager({ maxCachedRegions: 0 })).toThrow('maxCachedRegions must be >= 1');
    const stream = new RegionStreamManager({ maxCachedRegions: 2 });
    stream.updatePlayerPosition(0, 0);
    expect(stream.getLoadedRegionKeys()).toEqual(['0_0']);
    stream.updatePlayerPosition(1000, 1000);
    expect(stream.getLoadedRegionKeys()).toEqual(['0_1', '1_1']);
    expect(stream.getChunkRingState(4, 6)).toBe('active');
    expect(stream.getChunkRingState(7, 3)).toBe('visual');
    expect(stream.getChunkRingState(5, 8)).toBe('summary_only');
    expect(stream.getChunkRingState(2, 5)).toBe('summary_only');
    stream.updatePlayerPosition(3600, 100);
    expect(stream.getLoadedRegionKeys()).toEqual(['4_0', '5_0']);
    stream.updatePlayerPosition(0, 0);
    expect(stream.getLoadedRegionKeys()).toEqual(['5_0', '0_0']);
  });

  it('チャンク要約の再評価で経過時間を進め、同じティックのイベントを再計上しない', () => {
    const stream = new RegionStreamManager({ maxCachedRegions: 1 });
    const summary = { cx: 2, cy: 7, biome: 'station', avgElevation: 4, congestionFactor: 0.75, lastUpdatedTick: 40 };
    stream.setChunkSummary(summary);
    expect(stream.getChunkSummary(2, 7)).toEqual(summary);
    expect(stream.getChunkSummary(7, 2)).toBeUndefined();
    expect(() => stream.evaluateDelayedEvents(7, 2, 45)).toThrow('ChunkSummary not found for (7, 2)');
    expect(stream.evaluateDelayedEvents(2, 7, 58)).toEqual({ elapsedTicks: 18, congestionFactor: 0.75 });
    expect(stream.evaluateDelayedEvents(2, 7, 58)).toEqual({ elapsedTicks: 0, congestionFactor: 0.75 });
    expect(stream.evaluateDelayedEvents(2, 7, 38).elapsedTicks).toBe(0);
  });

  it('抽象NPCは元データを複製して周回し、ロード状態が変わると実体化を解除する', () => {
    const runner = new AbstractNpcRunner([makeEdge('course', 'a', 'b')]);
    const npc = { id: 'line1', edgeId: 'course', kind: 'train', t: 0.875, speedMps: 50, materialized: false } as const;
    expect(() => runner.registerLoopNpc({ ...npc, edgeId: 'invalid' })).toThrow('unknown edgeId invalid');
    runner.registerLoopNpc(npc);
    const isLoaded = vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false);
    runner.step(2, isLoaded);
    expect(runner.getNpc(npc.id)).toEqual({ ...npc, t: 0.375, materialized: true });
    runner.step(0.5, isLoaded);
    expect(runner.getNpc(npc.id)).toEqual({ ...npc, t: 0.5, materialized: false });
    expect(isLoaded.mock.calls).toEqual([
      [0, 0],
      [0, 0],
    ]);
  });
});

describe('V3グラフとワールド配置の変換', () => {
  it('経由点付きの鉄道と道路は路線名と番号で復元し、単独の線路は制御点を保持する', () => {
    const project = makeProject({
      nodes: [
        { id: 'metro_loop_wp_10', x: 43, y: 18, z: 9 },
        { id: 'metro_loop_wp_2', x: 17, y: 29, z: 6.4 },
        { id: 'motorway_wp_6', x: 39, y: 5, z: 10 },
        { id: 'motorway_wp_4', x: 36, y: 12, z: 0 },
        { id: 'freight_wp_3', x: 56, y: 20, z: 2 },
        { id: 'freight_wp_1', x: 64, y: 24, z: 4 },
        { id: 'isolated_wp_1', x: 0, y: 12, z: 5 },
        { id: 'station', x: 72, y: 35, z: 0 },
        { id: '_wp_8', x: 8, y: 20, z: 0 },
        { id: '_wp_9', x: 6, y: 10, z: 0 },
      ],
      edges: [
        makeEdge('loop', 'metro_loop_wp_2', 'metro_loop_wp_10'),
        makeEdge('highway', 'motorway_wp_4', 'motorway_wp_6', { kind: 'road' }),
        makeEdge('freight', 'freight_wp_1', 'freight_wp_3'),
        makeEdge('station-track', 'station', 'freight_wp_1', {
          controlPoints: [
            [71, 29],
            [68, 25],
          ],
        }),
        makeEdge('no-end', 'station', 'not-on-map'),
      ],
    });
    expect(buildElevatedNetworks(project, 4)).toEqual([
      {
        id: 'metro_loop',
        type: 'railway_loop',
        elevationOffset: 13,
        isOuterBoundary: true,
        waypoints: [
          [4, 7],
          [11, 5],
        ],
      },
      {
        id: 'motorway',
        type: 'expressway_2l',
        elevationOffset: 1,
        isOuterBoundary: false,
        waypoints: [
          [9, 3],
          [10, 1],
        ],
      },
      {
        id: 'freight',
        type: 'railway_line',
        elevationOffset: 8,
        isOuterBoundary: false,
        waypoints: [
          [16, 6],
          [14, 5],
        ],
      },
    ]);
    expect(buildRailEdgePaths(project)).toEqual([
      {
        edgeId: 'station-track',
        points: [
          { x: 72, y: 35 },
          { x: 71, y: 29 },
          { x: 68, y: 25 },
          { x: 64, y: 24 },
        ],
        closed: false,
        trackCount: expect.any(Number),
      },
    ]);
  });

  it('拾得物のマーカーは地形に沿う配置と手動・事前計算済みの標高を区別する', () => {
    const project = makeProject({
      terrainCells: Array.from({ length: 64 }, () => ({ z: 7, slopeEast: false, slopeSouth: false })),
      objects: [
        { id: 'health', kind: 'pickup_health', x: 16, y: 24, z: 1, heightMode: 'terrain' },
        { id: 'armor', kind: 'pickup_armor', x: 33, y: 12, z: 18, heightMode: 'manual' },
        { id: 'crusher', kind: 'crusher', x: 12, y: 25, z: 7, heightMode: 'terrain' },
      ],
    });
    const scene = buildPreviewSceneDescriptor(project);
    expect(scene.terrainVertices).toHaveLength(1);
    expect(scene.pickupMarkers).toEqual([
      { id: 'health', kind: 'pickup_health', x: 16, y: 24, z: 7 },
      { id: 'armor', kind: 'pickup_armor', x: 33, y: 12, z: 18 },
    ]);
    const prebaked = buildPreviewSceneDescriptor({ ...project, precomputed: { objectZPrebaked: true } });
    expect(prebaked.pickupMarkers.map((marker) => marker.z)).toEqual([1, 18]);
    const noTerrain = buildPreviewSceneDescriptor({ ...project, terrainCells: [] });
    expect(noTerrain.pickupMarkers.map((marker) => marker.z)).toEqual([1, 18]);
  });

  it('V3の手動配置とバイオームをランタイムへ変換し、キャッシュをワールドの変更から隔離する', () => {
    const project = makeProject({
      objects: [
        { id: 'default-weapon', kind: 'pickup_weapon', x: 41, y: 70, z: 0, heightMode: 'terrain' },
        { id: 'rocket', kind: 'pickup_weapon', x: 44, y: 81, z: 0, heightMode: 'terrain', weaponId: 'rocket' },
        { id: 'power', kind: 'pickup_powerup', x: 53, y: 37, z: 0, heightMode: 'terrain' },
        { id: 'paint', kind: 'paint_shop', x: -1, y: 27, z: 0, heightMode: 'terrain' },
        { id: 'crush', kind: 'crusher', x: 77, y: 203, z: 0, heightMode: 'terrain' },
      ],
      chunkBiomes: { '0,0': 'station' },
    });
    project.spec.biomes = [
      {
        id: 'station',
        name: 'Station',
        civilianCount: 0.6,
        policePedCount: -2,
        carthiefCount: 3.7,
        muggerCount: 2,
        sideBySideWalkerCount: 5,
        hansyaCharCount: 6,
        goodCarCount: -1,
        badCarCount: 3.6,
        policeCarCount: 2,
        hansyaCarCount: 4,
        carMultiplier: 1.25,
      },
      { id: 'empty', name: 'Empty' },
    ];
    const map = compileV3ProjectToCityMap(project, 'shibuya');
    expect([map.width, map.height, map.tileSize]).toEqual([50, 50, 4]);
    expect(map.tiles[6 * map.width]).toBe(TileType.PAINT_SHOP);
    expect(map.tiles[49 * map.width + 19]).toBe(TileType.CRUSHER);
    expect(map.paintShops).toEqual([{ x: -1, y: 27 }]);
    expect(map.crushers).toEqual([{ x: 77, y: 203 }]);
    expect(map.pickupSpawns).toEqual([
      { id: 'default-weapon', kind: 'weapon', x: 41, y: 70, weaponId: 'pistol' },
      { id: 'rocket', kind: 'weapon', x: 44, y: 81, weaponId: 'rocket' },
      { id: 'power', kind: 'powerup', x: 53, y: 37, powerupType: 'invuln' },
    ]);
    expect(map.biomeIds?.[map.biomes[23 * map.width + 19]]).toBe('station');
    expect(map.biomeSpawns).toMatchObject({
      station: {
        car_density: 600,
        ped_density: 600,
        car_multiplier: 1.25,
        car_counts: { good_car: 0, bad_car: 4, police: 2, hansya_car: 4 },
        ped_counts: { civilian: 1, cop: 0, car_thief: 4, mugger: 2, side_by_side_walker: 5, hansya_member: 6 },
      },
      empty: { car_density: 0, ped_density: 0, car_multiplier: 1 },
    });
    expect(map.spawnPoints).toHaveLength(8);
    map.tiles[6 * map.width] = TileType.WATER;
    map.pickupSpawns[0].x = 999;
    map.spawnPoints.length = 0;
    const nextWorld = compileV3ProjectToCityMap(project, 'shibuya');
    expect(nextWorld.tiles[6 * map.width]).toBe(TileType.PAINT_SHOP);
    expect(nextWorld.pickupSpawns[0].x).toBe(41);
    expect(nextWorld.spawnPoints).toHaveLength(8);
    const independentBuffers = [
      'heights',
      'baseElevations',
      'slopeTiles',
      'elevatedTiles',
      'elevatedHeights',
      'medianTiles',
      'sidewalkStyles',
      'biomes',
      'biomeIds',
      'crosswalks',
      'roadMask',
      'roadArrows',
      'stopLines',
      'tunnelBlockers',
    ] as const;
    for (const buffer of independentBuffers) expect(nextWorld[buffer]).not.toBe(map[buffer]);
  });

  it('ノード・エッジ・地形を個別に差し替えるたびにキャッシュを更新する', () => {
    const project = makeProject({
      nodes: [{ id: 'origin', x: 8, y: 13, z: 0 }],
      terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    });
    const baseline = compileV3ProjectToCityMap(project, 'shibuya');
    expect(baseline.topology.anchors[0]).toMatchObject({ id: 'origin', gridPos: { x: 2, y: 3 }, elevation: 0 });
    expect(baseline.topology.roads).toEqual([]);
    project.nodes = [...project.nodes, { id: 'west', x: -5, y: 197, z: 3, hasTrafficLight: true }];
    const shifted = compileV3ProjectToCityMap(project, 'shibuya');
    expect(shifted.topology.anchors[1]).toMatchObject({
      id: 'west',
      gridPos: { x: 1, y: 48 },
      elevation: 2,
      hasTrafficLight: true,
    });
    project.edges = [makeEdge('connector', 'origin', 'west', { kind: 'road', elevationMode: 'ground' })];
    const connected = compileV3ProjectToCityMap(project, 'shibuya');
    expect(connected.topology.roads).toEqual([
      expect.objectContaining({ from: 'origin', to: 'west', roadProfile: 'R1_2L' }),
    ]);
    project.terrainCells = Array.from({ length: 64 }, () => ({ z: 3.5, slopeEast: false, slopeSouth: false }));
    const elevated = compileV3ProjectToCityMap(project, 'shibuya');
    expect(elevated.baseElevations[0]).toBe(7);
    expect(elevated.topology.anchors[0]?.elevation).toBe(2);
    expect(compileV3ProjectToCityMap(project, 'shinjuku').id).toBe('shinjuku');
  });
});

describe('境界付きマップの施設配置とチャンク別バイオーム', () => {
  /**
   * 4x3 チャンク・外周 1 チャンク余白のプロジェクト（プレイ範囲 X 200..600 / Y 200..400）
   * @returns 検証用プロジェクト
   */
  function borderedProject(): MapProject {
    const project = makeProject({ chunkBiomes: { '1,0': 'station' } });
    project.spec = { ...project.spec, chunksX: 4, chunksY: 3, hasBorderPadding: true };
    project.spec.biomes = [{ id: 'station', name: 'Station' }];
    return project;
  }

  it('警察・消防・病院をプレイ範囲の 1/4・3/4 位置へ移し、ほかの施設は動かさない', () => {
    const map = compileV3ProjectToCityMap(borderedProject(), 'shibuya');
    expect(map.playableBounds).toEqual({ minX: 200, maxX: 600, minY: 200, maxY: 400, hasBorder: true });
    /**
     * @param kind 施設種別
     * @returns 該当施設
     */
    const at = (kind: string) => map.facilityZones.find((f) => f.kind === kind);
    expect(at('police_station')).toMatchObject({ x: 300, y: 250 });
    expect(at('fire_station')).toMatchObject({ x: 500, y: 250 });
    expect(at('hospital')).toMatchObject({ x: 300, y: 350 });
    expect(at('church')).toMatchObject({ x: 400, y: 300 });
  });

  it('chunkBiomes は該当チャンクのタイルだけへ反映する', () => {
    const map = compileV3ProjectToCityMap(borderedProject(), 'shibuya');
    /**
     * @param tx タイル X
     * @param ty タイル Y
     * @returns タイルのバイオーム ID
     */
    const biomeAt = (tx: number, ty: number) => map.biomeIds?.[map.biomes[ty * map.width + tx]];
    expect(biomeAt(60, 10)).toBe('station');
    expect(biomeAt(99, 49)).toBe('station');
    expect([biomeAt(10, 10), biomeAt(60, 60), biomeAt(110, 10), biomeAt(49, 49)]).not.toContain('station');
  });
});

describe('バイオーム出現テーブルの密度判定', () => {
  it('歩行者・車両のどれか 1 種でも 1 体以上なら密度を有効にする', () => {
    const pedKeys = [
      'civilianCount',
      'policePedCount',
      'carthiefCount',
      'muggerCount',
      'sideBySideWalkerCount',
      'hansyaCharCount',
    ];
    const carKeys = ['goodCarCount', 'badCarCount', 'policeCarCount', 'hansyaCarCount'];
    const project = makeProject();
    project.spec.biomes = pedKeys.map((key, i) => ({ id: `b${i}`, name: key, [key]: 2, [carKeys[i % 4]]: 1 }));
    const map = compileV3ProjectToCityMap(project, 'shibuya');
    for (let i = 0; i < pedKeys.length; i++) {
      expect(map.biomeSpawns[`b${i}` as keyof typeof map.biomeSpawns]).toMatchObject({
        ped_density: 600,
        car_density: 600,
      });
    }
  });
});

describe('コンパイル結果のバイオーム一覧とキャッシュ複製', () => {
  it('組み込みバイオームの後ろへ未知のバイオームだけを追加する（重複させない）', () => {
    const project = makeProject();
    project.spec.biomes = [
      { id: BIOME_LIST[2], name: 'builtin' },
      { id: 'custom_x', name: 'custom' },
    ];
    expect(compileV3ProjectToCityMap(project, 'shibuya').biomeIds).toEqual([...BIOME_LIST, 'custom_x']);
  });

  it('同じプロジェクトを別のマップ ID でコンパイルしても、前の ID の結果を使い回す', () => {
    const project = makeProject();
    const shibuya = compileV3ProjectToCityMap(project, 'shibuya');
    const shinjuku = compileV3ProjectToCityMap(project, 'shinjuku');
    // topology は複製せず共有するので、同じ参照ならコンパイルし直していない
    expect(compileV3ProjectToCityMap(project, 'shibuya').topology).toBe(shibuya.topology);
    expect(compileV3ProjectToCityMap(project, 'shinjuku').topology).toBe(shinjuku.topology);
    expect(shinjuku.topology).not.toBe(shibuya.topology);
  });

  it('キャッシュから返す複製は建物ボックス・車両出現・塗装・クラッシャーの配列も共有しない', () => {
    const project = makeProject();
    const first = compileV3ProjectToCityMap(project, 'shibuya');
    const sizes = [
      first.buildingBoxes?.length,
      first.vehicleSpawns.length,
      first.paintShops.length,
      first.crushers.length,
    ];
    first.buildingBoxes?.push({ minX: 0, maxX: 1, minY: 0, maxY: 1, topZ: 1 });
    first.vehicleSpawns.push({ x: 0, y: 0, angle: 0 });
    first.paintShops.push({ x: 0, y: 0 });
    first.crushers.push({ x: 0, y: 0 });
    const second = compileV3ProjectToCityMap(project, 'shibuya');
    expect([
      second.buildingBoxes?.length,
      second.vehicleSpawns.length,
      second.paintShops.length,
      second.crushers.length,
    ]).toEqual(sizes);
  });
});
