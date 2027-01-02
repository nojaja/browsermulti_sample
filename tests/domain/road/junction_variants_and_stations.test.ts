import { describe, expect, it } from 'vitest';
import { expandMapProjectBorder } from '../../../scripts/expand_maps_border.mjs';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { buildLaneNetwork } from '../../../src/domain/road/laneNetwork';
import { decalQuads } from '../../../src/domain/road/roadDecals';
import { buildRoadNetworkGeometry, VIADUCT_HEIGHT_OFFSET_METERS } from '../../../src/domain/road/roadNetwork';
import { buildWalkSurfaceIndex } from '../../../src/domain/road/walkSurface';
import { getPlayableWorldBounds, type MapProject } from '../../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../../src/editor/MapEditorStore';
import { decidePedestrianRoadWalk } from '../../../src/game-app/game/npc/pedestrian/PedestrianRoadRules';
import { getTrafficLightState, isScramblePedestrianPhase } from '../../../src/game-app/game/npc/RoadNavigation';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { compileV3ProjectToCityMap } from '../../../src/map/V3RuntimeBridge';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

/**
 * テスト用の最小 v3 MapProject を生成する
 * @param chunksX 横チャンク数
 * @param chunksY 縦チャンク数
 * @param hasBorderPadding 境界パディング有無
 * @returns MapProject
 */
function makeMinimalProject(chunksX = 2, chunksY = 2, hasBorderPadding = false): MapProject {
  const cols = chunksX * 8;
  const rows = chunksY * 8;
  return {
    version: '3.0',
    id: 'test_proj',
    spec: {
      id: 'test_proj',
      name: 'Test',
      description: 'Test',
      chunksX,
      chunksY,
      seed: 42,
      hasCircularTrain: false,
      hasBorderPadding,
      biomes: [{ id: 'shibuya_neon', name: '渋谷', color: '#ec4899' }],
    },
    chunkBiomes: {},
    tileRoles: {},
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: Array.from({ length: cols * rows }, () => ({ z: 0, slopeEast: true, slopeSouth: true })),
    objects: [],
  };
}

describe('交差点バリエーション・左パネルUI・スクランブル/歩道無し交差点', () => {
  it('EditorLayerController でノード種別 (通常 / 歩道無し / スクランブル) を切替・新規配置でき Undo/Redo できる', () => {
    const project = makeMinimalProject(2, 2);
    project.nodes = [
      { id: 'n1', x: 100, y: 100, z: 0 },
      { id: 'n2', x: 200, y: 100, z: 0 },
    ];
    project.edges = [
      {
        id: 'e1',
        kind: 'road',
        from: 'n1',
        to: 'n2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ];
    const store = new MapEditorStore(project);
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');

    const sel = ctrl.selection.selectAtWorld(100, 100, 20);
    expect(sel?.kind).toBe('node');
    expect(ctrl.selection.updateSelectedNode({ override: 'scramble' })).toBe(true);
    expect(store.getProject().nodes[0].override).toBe('scramble');

    store.undo();
    expect(store.getProject().nodes[0].override).toBeUndefined();
    store.redo();
    expect(store.getProject().nodes[0].override).toBe('scramble');

    ctrl.selection.setDefaultNodeOverride('no_crosswalk');
    ctrl.selection.dragCreateEdge(50, 250, 150, 250);
    const added = store.getProject().nodes.filter((n) => n.id.startsWith('n_'));
    expect(added).toHaveLength(2);
    expect(added.every((n) => n.override === 'no_crosswalk')).toBe(true);
  });

  it('スクランブル交差点はクロスした横断歩道がペイントされ、全車両赤の歩行者専用フェーズを持つ', () => {
    const nodes = [
      { id: 'c', x: 200, y: 200, z: 0, override: 'scramble' as const, hasTrafficLight: true },
      { id: 'n', x: 200, y: 100, z: 0 },
      { id: 's', x: 200, y: 300, z: 0 },
      { id: 'e', x: 300, y: 200, z: 0 },
      { id: 'w', x: 100, y: 200, z: 0 },
    ];
    const edges = ['n', 's', 'e', 'w'].map((to) => ({
      id: `e_${to}`,
      kind: 'road' as const,
      from: 'c',
      to,
      geometryType: 'line' as const,
      controlPoints: [],
      elevationMode: 'ground' as const,
      roadProfile: 'R2_4L' as const,
      medianStyle: 'none' as const,
      sidewalkLeft: 'S1_STANDARD' as const,
      sidewalkRight: 'S1_STANDARD' as const,
    }));

    const geom = buildRoadNetworkGeometry(nodes, edges);
    const scrambleDecals = geom.layer3DecalPlacements.filter((d) => d.kind === 'scramble_crosswalk');
    expect(scrambleDecals).toHaveLength(2);
    expect(decalQuads(scrambleDecals[0]).length).toBeGreaterThanOrEqual(3);

    const laneNet = buildLaneNetwork(nodes, edges);
    expect(laneNet.crosswalks.some((cw) => cw.isScramble)).toBe(true);

    const tl = { id: 'tl_c', x: 200, y: 200, radius: 24, cycleSec: 10, phaseOffsetSec: 0, isScramble: true };
    // phase = 8.0s (>= 70%) は全方向赤で歩行者専用フェーズ
    expect(getTrafficLightState(tl, 8.0, 0)).toBe('red');
    expect(getTrafficLightState(tl, 8.0, Math.PI / 2)).toBe('red');
    expect(isScramblePedestrianPhase(tl, 8.0)).toBe(true);
    expect(isScramblePedestrianPhase(tl, 1.0)).toBe(false);
  });

  it('歩道無し交差点 (no_crosswalk) では横断歩道が作られず、NPC歩行者は通常渡らない', () => {
    const project = makeMinimalProject(2, 2);
    project.nodes = [
      { id: 'c', x: 200, y: 200, z: 0, override: 'no_crosswalk' },
      { id: 'n', x: 200, y: 100, z: 0 },
      { id: 's', x: 200, y: 300, z: 0 },
      { id: 'e', x: 300, y: 200, z: 0 },
      { id: 'w', x: 100, y: 200, z: 0 },
    ];
    project.edges = ['n', 's', 'e', 'w'].map((to) => ({
      id: `e_${to}`,
      kind: 'road' as const,
      from: 'c',
      to,
      geometryType: 'line' as const,
      controlPoints: [],
      elevationMode: 'ground' as const,
      roadProfile: 'R2_4L' as const,
      medianStyle: 'none' as const,
      sidewalkLeft: 'S1_STANDARD' as const,
      sidewalkRight: 'S1_STANDARD' as const,
    }));
    const net = buildLaneNetwork(project.nodes, project.edges);
    expect(net.crosswalks).toHaveLength(0);

    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    const ped = { id: 'p_test', x: 193, y: 185, angle: 0, crossingAngle: null } as unknown as Parameters<
      typeof decidePedestrianRoadWalk
    >[0];
    const surfaces = {
      /**
       * テスト用道路判定
       * @param x X座標
       * @param y Y座標
       * @returns 道路なら true
       */
      isRoad: (x: number, y: number) => Math.abs(x - 200) < 6.5 || Math.abs(y - 200) < 6.5,
      /**
       * テスト用歩道判定
       * @param x X座標
       * @param y Y座標
       * @returns 歩道なら true
       */
      isSidewalk: (x: number, y: number) => Math.abs(x - 200) >= 6.5 && Math.abs(y - 200) >= 6.5,
    };
    const decision = decidePedestrianRoadWalk(ped, net, surfaces, cityMap, 0);
    expect(decision).toBe('turn_along_sidewalk');
  });
});

describe('取付道路 (ramp) ・高架橋デザイン・壁高欄・橋脚', () => {
  it('取付道路は地上(0m)から高架(+10m)へスロープ接続し、高架橋は歩道なし・壁高欄あり・横断歩道なし', () => {
    const nodes = [
      { id: 'g', x: 50, y: 200, z: 0 },
      { id: 'r', x: 150, y: 200, z: 0 },
      { id: 'v1', x: 250, y: 200, z: 0 },
      { id: 'v2', x: 350, y: 200, z: 0 },
      { id: 'v3', x: 250, y: 100, z: 0 },
      { id: 'v4', x: 250, y: 300, z: 0 },
    ];
    const edges = [
      {
        id: 'ramp1',
        kind: 'road' as const,
        from: 'g',
        to: 'r',
        geometryType: 'line' as const,
        controlPoints: [],
        elevationMode: 'ramp' as const,
        roadProfile: 'R2_4L' as const,
        medianStyle: 'none' as const,
        sidewalkLeft: 'S1_STANDARD' as const,
        sidewalkRight: 'S1_STANDARD' as const,
      },
      ...['v2', 'v3', 'v4'].map((to) => ({
        id: `via_${to}`,
        kind: 'road' as const,
        from: 'v1',
        to,
        geometryType: 'line' as const,
        controlPoints: [],
        elevationMode: 'viaduct' as const,
        roadProfile: 'R2_4L' as const,
        medianStyle: 'none' as const,
        sidewalkLeft: 'S1_STANDARD' as const,
        sidewalkRight: 'S1_STANDARD' as const,
      })),
      {
        id: 'via_conn',
        kind: 'road' as const,
        from: 'r',
        to: 'v1',
        geometryType: 'line' as const,
        controlPoints: [],
        elevationMode: 'viaduct' as const,
        roadProfile: 'R2_4L' as const,
        medianStyle: 'none' as const,
        sidewalkLeft: 'S1_STANDARD' as const,
        sidewalkRight: 'S1_STANDARD' as const,
      },
    ];

    const geom = buildRoadNetworkGeometry(nodes, edges);
    // 高架橋と取付道路のみなので歩道と横断歩道は生成されない
    expect(geom.layer1SidewalkVertices).toHaveLength(0);
    expect(geom.layer3DecalPlacements).toHaveLength(0);
    expect(geom.viaductStructureVertices.length).toBeGreaterThan(0);
    expect(geom.viaductBarriers.length).toBeGreaterThan(0);
    expect(geom.viaductPillars.length).toBeGreaterThan(0);

    // 取付道路の中間点 (x=100, y=200) は約 +5m
    const walkIdx = buildWalkSurfaceIndex(
      [geom.layer1RoadVertices, geom.layer1SidewalkVertices],
      {
        /**
         * テスト用ベース地面高さ
         * @returns 常に 0
         */
        meshHeightAt: () => 0,
      },
      geom.viaductBarriers,
      geom.viaductPillars,
    );
    const rampMidZ = walkIdx.heightAtForZ?.(100, 200, 5.0);
    expect(rampMidZ).toBeCloseTo(VIADUCT_HEIGHT_OFFSET_METERS * 0.5, 0);

    // 壁高欄は地上/床上ではブロックされ、ジャンプ(z >= 10 + 0.9)で乗り越えられる
    // 平らな高架部の壁高欄を選ぶ（取付道路の上端付近は口元で 10m に達するため、スロープ上の壁高欄を拾わない）
    const barrier = geom.viaductBarriers.find((b) => Math.abs(b.zBottom - 10) < 0.2 && b.x0 > 160)!;
    const bx = (barrier.x0 + barrier.x1) * 0.5;
    const by = (barrier.y0 + barrier.y1) * 0.5;
    expect(walkIdx.isViaductBlocked?.(bx, by, 10.0, 0.4)).toBe(true);
    expect(walkIdx.isViaductBlocked?.(bx, by, 11.0, 0.4)).toBe(false);
  });

  it('高架下の道路種別に応じて柱式橋脚とラーメン橋脚が適切に設置される', () => {
    const nodes = [
      { id: 'v0', x: 50, y: 200, z: 0 },
      { id: 'v1', x: 350, y: 200, z: 0 },
      { id: 'ga0', x: 150, y: 50, z: 0 },
      { id: 'ga1', x: 150, y: 350, z: 0 },
      { id: 'gb0', x: 250, y: 50, z: 0 },
      { id: 'gb1', x: 250, y: 350, z: 0 },
    ];
    const edges = [
      {
        id: 'viaduct_main',
        kind: 'road' as const,
        from: 'v0',
        to: 'v1',
        geometryType: 'line' as const,
        controlPoints: [],
        elevationMode: 'viaduct' as const,
        roadProfile: 'R2_4L' as const,
        medianStyle: 'none' as const,
        sidewalkLeft: 'S1_STANDARD' as const,
        sidewalkRight: 'S1_STANDARD' as const,
      },
      // 分離帯なし道路 (ラーメン橋脚対象)
      {
        id: 'ground_no_med',
        kind: 'road' as const,
        from: 'ga0',
        to: 'ga1',
        geometryType: 'line' as const,
        controlPoints: [],
        elevationMode: 'ground' as const,
        roadProfile: 'R2_4L' as const,
        medianStyle: 'none' as const,
        sidewalkLeft: 'S1_STANDARD' as const,
        sidewalkRight: 'S1_STANDARD' as const,
      },
      // 中央分離帯付き道路 (分離帯への柱式橋脚対象)
      {
        id: 'ground_with_med',
        kind: 'road' as const,
        from: 'gb0',
        to: 'gb1',
        geometryType: 'line' as const,
        controlPoints: [],
        elevationMode: 'ground' as const,
        roadProfile: 'R3_4L_MED' as const,
        medianStyle: 'planted_trees' as const,
        sidewalkLeft: 'S1_STANDARD' as const,
        sidewalkRight: 'S1_STANDARD' as const,
      },
    ];
    const geom = buildRoadNetworkGeometry(nodes, edges);
    expect(geom.viaductPillars.some((p) => p.kind === 'column')).toBe(true);
    expect(geom.viaductPillars.some((p) => p.kind === 'portal')).toBe(true);
  });
});

describe('駅タイル・初期タイル広場化・チャンク+2拡張・ワールドエンド', () => {
  it('駅タイルの上を線路が通ると中層階ホーム構造が生成され、初期タイルは広場(plaza)になる', () => {
    const project = makeMinimalProject(2, 2);
    project.nodes = [
      { id: 'r1', x: 0, y: 55, z: 0 },
      { id: 'r2', x: 200, y: 55, z: 0 },
    ];
    project.edges = [
      {
        id: 'rail_1',
        kind: 'rail',
        from: 'r1',
        to: 'r2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'viaduct',
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ];
    project.tileRoles = { '5,5': 'station' };

    const store = new MapEditorStore(project);
    const ctrl = new EditorLayerController(store);
    expect(ctrl.getTileRoleAt(0, 0)).toBe('plaza');
    expect(ctrl.getTileRoleAt(5, 5)).toBe('station');

    const env = buildProceduralEnvironment(project, { includeVisualDetails: false });
    const stationBldg = env.buildings.find((b) => b.kind === 'station_complex');
    expect(stationBldg).toBeDefined();
    // 駅ビルにも他ビルと同じ建物当たり判定（collisionParts）が生成される
    expect(stationBldg?.collisionParts.length).toBeGreaterThan(0);
    expect(stationBldg?.layers.some((l) => l.zBottom >= 9)).toBe(true);
  });

  it('expandMapProjectBorder でチャンク+2に拡張され、プレイヤーは進入禁止エリアへ入れない', () => {
    const base = makeMinimalProject(2, 2, false);
    base.nodes = [{ id: 'n1', x: 100, y: 100, z: 0 }];
    const expanded = expandMapProjectBorder(base) as MapProject;
    expect(expanded.spec.chunksX).toBe(4);
    expect(expanded.spec.chunksY).toBe(4);
    expect(expanded.spec.hasBorderPadding).toBe(true);
    expect(expanded.nodes[0].x).toBe(300);
    expect(expanded.nodes[0].y).toBe(300);

    const bounds = getPlayableWorldBounds(4, 4, true);
    expect(bounds).toEqual({ minX: 200, maxX: 600, minY: 200, maxY: 600, hasBorder: true });

    const world = new WorldState(testMatchConfig({ targetValue: 1000, timeLimitSec: 60 }), { project: expanded });
    const p1 = world.addPlayer('p1', 'Tester', false);
    p1.x = 202;
    p1.y = 300;
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: -1, moveY: 0, aimAngle: Math.PI, actions: InputAction.SPRINT });
      world.step(1 / 60);
    }
    expect(p1.x).toBeGreaterThanOrEqual(200);
  });
});
