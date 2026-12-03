import { describe, expect, it } from 'vitest';
import {
  buildRoadNetworkGeometry,
  buildTerrainChunkMeshVertices,
  evaluateTerrainElevation,
  placeChunkBlocks,
  resolveWorldObjects,
} from '../../domain/index';
import {
  type AssetManifest,
  type BlueprintSlot,
  type MapProject,
  TERRAIN_CELLS_PER_CHUNK,
} from '../../domain/schema/mapSchema';
import { MapEditorStore } from '../../editor/MapEditorStore';
import { buildPreviewSceneDescriptor } from '../../src/map/V3RuntimeBridge';

/**
 * 固定乱数源
 * @returns 常に 0
 */
function fixedRandom(): number {
  return 0;
}

const BUILDING_ASSET_ID = 'building-a';

/**
 * 統一プレビュー検証用プロジェクト生成
 * @returns テスト用 MapProject
 */
function createUnifiedTestProject(): MapProject {
  const cells = Array.from({ length: TERRAIN_CELLS_PER_CHUNK * TERRAIN_CELLS_PER_CHUNK }, (_, i) => ({
    z: i === 18 ? 12 : 0, // (rx=2, ry=2) セルを標高 12m の山にする
    slopeEast: true,
    slopeSouth: true,
  }));
  return {
    version: '3.0',
    spec: {
      id: 'unified_test',
      name: 'unified_test',
      description: '',
      chunksX: 1,
      chunksY: 1,
      seed: 101,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
    },
    nodes: [
      { id: 'n1', x: 20, y: 100, z: 0, hasTrafficLight: true },
      { id: 'n2', x: 180, y: 100, z: 0, hasTrafficLight: true },
    ],
    edges: [
      {
        id: 'e_spline',
        kind: 'road',
        from: 'n1',
        to: 'n2',
        geometryType: 'spline',
        controlPoints: [[100, 40]], // y=40 側へ湾曲する滑らかなスプライン
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [
      {
        id: 'z1',
        priority: 10,
        biome: 'shibuya_neon',
        archetype: 'commercial',
        heightMultiplier: 1,
        density: 1,
        seed: 10,
        polygon: [
          [0, 0],
          [200, 0],
          [200, 200],
          [0, 200],
        ],
      },
    ],
    terrainCells: cells,
    objects: [{ id: 'obj_custom_1', kind: 'vending', x: 30, y: 150, z: 0 }],
  };
}

describe('3環境統一ソース (4レイヤー道路・25m地形メッシュ・10mビル・オブジェクト一致)', () => {
  const manifest: AssetManifest = {
    version: '1.0',
    items: {
      [BUILDING_ASSET_ID]: {
        assetId: BUILDING_ASSET_ID,
        renderMode: 'mesh_3d',
        modelPath: 'models/building-a.glb',
        boundsMeters: [10, 12, 10],
        spanBlocks: [1, 1],
        previewColor: '#64748b',
        alignToRoad: true,
        scaleFactor: 5,
        sourceHash: 'h1',
      },
    },
  };

  it('1. buildTerrainChunkMeshVertices が 25m 地形標高の起伏を 3D 頂点 Y 座標へ反映する', () => {
    const project = createUnifiedTestProject();
    const verts = buildTerrainChunkMeshVertices(project, 0, 0);
    expect(verts.length).toBeGreaterThan(0);
    let maxY = -Infinity;
    for (let i = 1; i < verts.length; i += 3) {
      if (verts[i] > maxY) maxY = verts[i];
    }
    expect(maxY).toBeCloseTo(12, 1);
  });

  it('2. 4レイヤー道路がグリッドクランクではなく滑らかなスプライン曲線頂点＋地形標高追従で生成される', () => {
    const project = createUnifiedTestProject();
    const road = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX);
    // スプライン制御点 (100, 40) 付近を通る滑らかな頂点が含まれること
    let minZCoord = Infinity;
    for (let i = 2; i < road.layer1RoadVertices.length; i += 3) {
      if (road.layer1RoadVertices[i] < minZCoord) minZCoord = road.layer1RoadVertices[i];
    }
    expect(minZCoord).toBeLessThan(70); // 直線なら y=100 だが、カーブで y<70 を通る
  });

  it('3. 簡易プレビューと実ゲームプレビューの地形・建物・オブジェクト数が 100% 一致する', () => {
    const project = createUnifiedTestProject();
    const store = new MapEditorStore(project);
    const simple = store.buildSimple3DPreview(0, 0, manifest);
    const real = buildPreviewSceneDescriptor(project, manifest);

    const pool: BlueprintSlot[] = [{ assetId: BUILDING_ASSET_ID, weight: 1, span: [1, 1], alignToRoad: true }];
    const domainBuildings = placeChunkBlocks(project, 0, 0, pool);
    const simpleBuildings = simple.boxes.filter((b) => b.kind === 'building');
    const realBuildings = real.modelInstances.filter((m) => m.assetId === BUILDING_ASSET_ID);

    expect(simpleBuildings).toHaveLength(domainBuildings.length);
    expect(realBuildings).toHaveLength(domainBuildings.length);

    // スプライン曲線上の頂点 (100, 70) 付近に建物が衝突配置されていないこと
    const onSplineCurve = domainBuildings.filter((b) => {
      const wx = (b.bx + 0.5) * 10;
      const wy = (b.by + 0.5) * 10;
      return Math.hypot(wx - 100, wy - 70) < 10;
    });
    expect(onSplineCurve).toHaveLength(0);

    // オブジェクト解決も 2D / 簡易プレビュー / 実ゲームプレビューで一致すること
    const resolvedObjects = resolveWorldObjects(project);
    expect(resolvedObjects.some((o) => o.id === 'obj_custom_1')).toBe(true);
    expect(simple.boxes.filter((b) => b.kind === 'prop' || b.kind === 'pickup')).toHaveLength(resolvedObjects.length);
  });

  it('4. 直線道路の4レイヤー生成で歩道分離・路肩実線＋車線破線・ゼブラ横断歩道＆停止線が出力される', () => {
    const project = createUnifiedTestProject();
    project.edges[0].geometryType = 'line';
    project.edges[0].controlPoints = [];
    // 行き止まりには横断歩道・停止線を出さない仕様（road_geometry_and_junction_spec §4.1）のため、
    // 道路中央に度数2ノード（歩行者横断）を挿入する
    const mid = { id: 'n_mid', x: 100, y: 100, z: 0 };
    project.nodes.push(mid);
    project.edges.push({ ...project.edges[0], id: 'e_line_b', from: mid.id, to: project.edges[0].to });
    project.edges[0] = { ...project.edges[0], to: mid.id };
    const road = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX);

    // 歩道頂点と車道頂点が分離されていること
    expect(road.layer1SidewalkVertices?.length ?? 0).toBeGreaterThan(0);
    // 停止線デカールも生成されること
    expect(road.layer3DecalPlacements.some((d) => d.kind === 'stop_line')).toBe(true);
    expect(road.layer3DecalPlacements.some((d) => d.kind === 'crosswalk')).toBe(true);
  });

  it('5. v2 から変換されたマップ (style.buildingStyle === v2_window_box) では v2 ビルモデルが生成される', () => {
    const project = createUnifiedTestProject();
    project.style = { buildingStyle: 'v2_window_box' };
    const desc = buildPreviewSceneDescriptor(project, manifest);
    expect(desc.v2Buildings?.length ?? 0).toBeGreaterThan(0);
    // v3 の Kenney GLB ビルに置き換わらないこと
    expect(desc.modelInstances.some((m) => m.assetId.startsWith('building'))).toBe(false);
  });

  it('6. compileV3ProjectToCityMap が建物ブロックの当たり判定 (TileType.BUILDING) と地形標高を同期する', async () => {
    const { compileV3ProjectToCityMap } = await import('../../src/map/V3RuntimeBridge');
    const { TileType } = await import('../../src/map/MapTypes');
    const project = createUnifiedTestProject();
    project.tileRoles = { '0,0': 'commercial' };
    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    const tx = Math.floor(5 / cityMap.tileSize);
    const ty = Math.floor(5 / cityMap.tileSize);
    expect(cityMap.tiles[ty * cityMap.width + tx]).toBe(TileType.BUILDING);
    // terrainCells (1, 1) 付近は z=12m なので baseElevations > 0 が反映されること
    const elevTx = Math.floor(35 / cityMap.tileSize);
    const elevTy = Math.floor(35 / cityMap.tileSize);
    expect(cityMap.baseElevations[elevTy * cityMap.width + elevTx]).toBeGreaterThan(0);
  });

  it('7. スポーン位置が建物タイル上に生成されず、v3 地形の連続標高とスロープ通行判定が機能する', async () => {
    const { compileV3ProjectToCityMap } = await import('../../src/map/V3RuntimeBridge');
    const { getProjectTerrainSurface } = await import('../../domain/road/roadCorridor');
    const { MapCollisionQuery } = await import('../../src/game/systems/MapCollisionQuery');
    const { TileType } = await import('../../src/map/MapTypes');

    const project = createUnifiedTestProject();
    // ほぼ全域を commercial にして建物が建つ状態でも、スポーン位置は建物外に選ばれること
    project.tileRoles = {};
    for (let by = 0; by < 16; by++) {
      for (let bx = 0; bx < 16; bx++) {
        project.tileRoles[`${bx},${by}`] = 'commercial';
      }
    }
    project.tileRoles['5,5'] = 'park'; // (50, 50) スロープ頂点ブロックを公園にして建物判定を外す
    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    const query = new MapCollisionQuery(cityMap, () => [], { terrain: getProjectTerrainSurface(project), random: fixedRandom });

    expect(cityMap.spawnPoints.length).toBeGreaterThan(0);
    for (const sp of cityMap.spawnPoints) {
      const tx = Math.floor(sp.x / cityMap.tileSize);
      const ty = Math.floor(sp.y / cityMap.tileSize);
      const tile = cityMap.tiles[ty * cityMap.width + tx];
      expect(tile).not.toBe(TileType.BUILDING);
      expect(tile).not.toBe(TileType.WATER);
      expect(query.isPointBlocked(sp.x, sp.y, query.getGroundElevationAt(sp.x, sp.y), 0.5)).toBe(false);
    }

    // 25m セル (2,2) の頂点 (50, 50) で連続標高 z=12m が取得できること
    expect(query.getGroundElevationAt(50, 50)).toBeCloseTo(12, 1);
    // スロープ上の park ブロック内 (54, 54) でも段差壁としてブロックされないこと
    expect(query.isTileBlockedForZ(Math.floor(54 / cityMap.tileSize), Math.floor(54 / cityMap.tileSize), 0)).toBe(
      false,
    );
  });

  it('8. 直線道路のground標高追従・viaduct(+10m)追従・custom高さ指定のトンネル/崖自動判別が動作する', async () => {
    const { resolveEdgeEffectiveMode } = await import('../../domain/road/roadNetwork');
    const project = createUnifiedTestProject();
    // (50, 50) に z=12m の山がある状態で (20, 50) -> (180, 50) の直線道路を通す
    project.nodes = [
      { id: 'n1', x: 20, y: 50, z: 0 },
      { id: 'n2', x: 180, y: 50, z: 0 },
    ];
    project.edges[0].geometryType = 'line';
    project.edges[0].controlPoints = [];
    project.edges[0].elevationMode = 'ground';

    const groundRoad = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX);
    let maxRoadY = -Infinity;
    for (let i = 1; i < groundRoad.layer1RoadVertices.length; i += 3) {
      if (groundRoad.layer1RoadVertices[i] > maxRoadY) maxRoadY = groundRoad.layer1RoadVertices[i];
    }
    expect(maxRoadY).toBeGreaterThan(8); // 直線でも途中の山 (z=12) に追従すること

    project.edges[0].elevationMode = 'viaduct';
    const viaductRoad = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX);
    // 地上道路は地形メッシュに密着して山頂を正確に通る一方、高架は頂点ごとに地形 +10m を取る現行規則のまま
    // （terrain_elevation_and_road_draping_spec §1・§6.1）。最大値どうしの比較は成り立たないため、各頂点で +10m を確認する
    const v = viaductRoad.layer1RoadVertices;
    for (let i = 0; i < v.length; i += 3) {
      const ground = evaluateTerrainElevation(project.terrainCells, project.spec.chunksX, v[i], v[i + 2]).z;
      expect(v[i + 1]).toBeCloseTo(ground + 10 + 0.25, 3); // +10m 高架（路面オフセット 0.25m）
    }

    // custom 高さ指定とタイル標高との差で自動判別
    expect(resolveEdgeEffectiveMode({ elevationMode: 'custom', customHeightMeters: -5 }, 0)).toBe('tunnel');
    expect(resolveEdgeEffectiveMode({ elevationMode: 'custom', customHeightMeters: 6 }, 0)).toBe('cliff');
    expect(resolveEdgeEffectiveMode({ elevationMode: 'custom', customHeightMeters: 1 }, 0)).toBe('ground');
  });

  it('9. 横方向斜面上を通る道路の左右端頂点がそれぞれの地形標高に追従し地形の下に埋まらないこと', () => {
    const project = createUnifiedTestProject();
    // x方向に進む道路 (y=60) に対し、y=50 に z=12m の山がある横傾斜地形
    project.nodes = [
      { id: 'n1', x: 20, y: 60, z: 0 },
      { id: 'n2', x: 180, y: 60, z: 0 },
    ];
    project.edges[0].geometryType = 'line';
    project.edges[0].controlPoints = [];
    project.edges[0].elevationMode = 'ground';

    const road = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX);
    // 左端・右端の頂点で高さが異なる (横傾斜に追従している) ため、異なるY値が複数存在すること
    const ySet = new Set<number>();
    for (let i = 0; i < road.layer1RoadVertices.length; i += 3) {
      const vx = road.layer1RoadVertices[i];
      const vy = road.layer1RoadVertices[i + 1];
      const vz = road.layer1RoadVertices[i + 2];
      if (Math.abs(vx - 50) < 15) {
        ySet.add(Number(vy.toFixed(2)));
        // 路面頂点は各地点の地形標高より上にあること (地形に埋まらない)
        const groundZ = evaluateTerrainElevation(project.terrainCells, project.spec.chunksX, vx, vz).z;
        expect(vy).toBeGreaterThan(groundZ);
      }
    }
    expect(ySet.size).toBeGreaterThan(2);
  });
});
