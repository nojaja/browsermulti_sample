import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment, buildRoadNetworkGeometry, resolveRoadLayout } from '../../src/domain/index';
import { buildLaneNetwork } from '../../src/domain/road/laneNetwork';
import { ROAD_LANE_COUNT, ROAD_WIDTH_METERS } from '../../src/domain/road/profiles';
import { buildWalkSurfaceIndex, getProjectRoadSurfaces } from '../../src/domain/road/walkSurface';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { AudioEngine } from '../../src/game-app/engine/audio/AudioEngine';
import { decidePedestrianRoadWalk } from '../../src/game-app/game/npc/PedestrianRoadRules';
import { MapCollisionQuery } from '../../src/game-app/game/systems/MapCollisionQuery';
import { WorldState } from '../../src/game-app/game/WorldState';
import { generateCityMap, TileType } from '../../src/map/MapData';
import { buildProceduralBuildingsMesh } from '../../src/map/ProceduralMeshBuilder';
import { installFakeAudio } from '../helpers/fakeAudio';

/**
 * テスト用のベース v3 マッププロジェクトを生成する
 * @param overrides 上書きプロパティ
 * @returns マッププロジェクト
 */
function makeBaseProject(overrides?: Partial<MapProject>): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'test-improvements',
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 42,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    objects: [],
    ...overrides,
  };
}

describe('マップ・車両・オーディオ改善仕様', () => {
  it('交差点ノード: 歩道無し交差点(no_crosswalk)は横断歩道を作らず、通常歩行NPCは横断せず歩道沿いに曲がる', () => {
    const project = makeBaseProject({
      nodes: [
        { id: 'n1', x: 40, y: 100, z: 0 },
        { id: 'n2', x: 100, y: 100, z: 0, override: 'no_crosswalk' },
        { id: 'n3', x: 160, y: 100, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e2',
          kind: 'road',
          from: 'n2',
          to: 'n3',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const geom = buildRoadNetworkGeometry(project.nodes, project.edges);
    expect(geom.layer3DecalPlacements).toHaveLength(0);

    const net = buildLaneNetwork(project.nodes, project.edges);
    const surfaces = getProjectRoadSurfaces(project);
    const cityMap = { trafficLightZones: [] } as never;
    const ped = {
      id: 'ped1',
      x: 100,
      y: 96.2,
      z: 0,
      angle: Math.PI * 0.5,
      state: 'walk' as const,
      crossingAngle: null,
    };
    const decision = decidePedestrianRoadWalk(ped as never, net, surfaces, cityMap, 0);
    expect(decision).toBe('turn_along_sidewalk');
  });

  it('交差点ノード: 「なし(none)」は交差点ではなく接続・分岐点として機能し、横断歩道・信号を生成しない', () => {
    const project = makeBaseProject({
      nodes: [
        { id: 'n1', x: 40, y: 100, z: 0 },
        { id: 'n2', x: 100, y: 100, z: 0, override: 'none', hasTrafficLight: true },
        { id: 'n3', x: 160, y: 100, z: 0 },
        { id: 'n4', x: 100, y: 160, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e2',
          kind: 'road',
          from: 'n2',
          to: 'n3',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e3',
          kind: 'road',
          from: 'n2',
          to: 'n4',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const layout = resolveRoadLayout(project.nodes, project.edges);
    expect(layout.nodes.get('n2')?.kind).toBe('none');

    const geom = buildRoadNetworkGeometry(project.nodes, project.edges);
    expect(geom.layer3DecalPlacements).toHaveLength(0);

    const net = buildLaneNetwork(project.nodes, project.edges);
    const approachFromN1 = [...net.paths.values()].find(
      (l) => l.kind === 'lane' && l.edgeId === 'e1' && l.toNodeId === 'n2',
    );
    expect(approachFromN1).toBeDefined();
    expect(approachFromN1!.stopS).toBeNull();
    expect(approachFromN1!.next.length).toBeGreaterThanOrEqual(2);
  });

  it('車道: 取付道路(ramp)のスロープ部は地上からの入り込みを防ぐスカート壁と進入防止バリアを生成する', () => {
    const project = makeBaseProject({
      nodes: [
        { id: 'n1', x: 20, y: 100, z: 0 },
        { id: 'n2', x: 100, y: 100, z: 0 },
        { id: 'n3', x: 160, y: 100, z: 0 },
      ],
      edges: [
        {
          id: 'e_ramp',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ramp',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e_viaduct',
          kind: 'road',
          from: 'n2',
          to: 'n3',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const geom = buildRoadNetworkGeometry(project.nodes, project.edges);
    expect(geom.viaductStructureVertices.length).toBeGreaterThan(0);

    const flatTerrain = {
      /**
       * 平坦地形高さを返す
       * @returns 0
       */
      meshHeightAt: () => 0,
    };
    const ws = buildWalkSurfaceIndex([geom.layer1RoadVertices], flatTerrain, geom.viaductBarriers, geom.viaductPillars);
    // スカートのある区間 (x=55, zDeck≒4.5m。取付道路はトリム後の 20〜98 で 0→10m) の側面外縁 (y≒103.6) は地上 (z=0) ではブロックされるが、スロープ上中央 (y=100, z=4.5) では通過できる
    expect(ws.isViaductBlocked!(55, 103.6, 0, 0.4)).toBe(true);
    expect(ws.isViaductBlocked!(55, 100.0, 4.5, 0.4)).toBe(false);
  });

  it('車道: 1車線(R1_1L)は幅3.5m・1車線で、進行方向(forward/backward)を指定できる', () => {
    expect(ROAD_WIDTH_METERS.R1_1L).toBe(3.5);
    expect(ROAD_LANE_COUNT.R1_1L).toBe(1);

    const nodes = [
      { id: 'n1', x: 20, y: 100, z: 0 },
      { id: 'n2', x: 120, y: 100, z: 0 },
    ];
    const netFwd = buildLaneNetwork(nodes, [
      {
        id: 'e1',
        kind: 'road',
        from: 'n1',
        to: 'n2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R1_1L',
        onewayDirection: 'forward',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ]);
    const fwdLanes = [...netFwd.paths.values()].filter((l) => l.kind === 'lane');
    expect(fwdLanes).toHaveLength(1);
    expect(fwdLanes[0].fromNodeId).toBe('n1');
    expect(fwdLanes[0].toNodeId).toBe('n2');

    const netBwd = buildLaneNetwork(nodes, [
      {
        id: 'e1',
        kind: 'road',
        from: 'n1',
        to: 'n2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R1_1L',
        onewayDirection: 'backward',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ]);
    const bwdLanes = [...netBwd.paths.values()].filter((l) => l.kind === 'lane');
    expect(bwdLanes).toHaveLength(1);
    expect(bwdLanes[0].fromNodeId).toBe('n2');
    expect(bwdLanes[0].toNodeId).toBe('n1');
  });

  it('箱ビル: 隣接同タイルの統合拡大・ビル間マージン確保(<=8m/1ブロック)・歩道隣接時の中層階袖看板生成', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = 'office';
      }
    }
    const project = makeBaseProject({
      nodes: [
        { id: 'n1', x: 0, y: 105, z: 0 },
        { id: 'n2', x: 200, y: 105, z: 0 },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      tileRoles,
    });

    const env = buildProceduralEnvironment(project);
    // 2x2 以上の統合ビルが存在すること（3x2 や 3x3 含む）
    expect(env.buildings.some((b) => b.w > 20 || b.d > 20)).toBe(true);
    // 単一ブロックビルも 10m - 2m = 8.0m 以下となり隣接ビルとの間に 2m 以上の歩行マージンがあること
    const singleBlock = env.buildings.find((b) => b.w < 10 && b.d < 10);
    if (singleBlock) {
      expect(singleBlock.w).toBeLessThanOrEqual(8.01);
      expect(singleBlock.d).toBeLessThanOrEqual(8.01);
    }
    // 歩道隣接ビルに袖看板が生成され、メッシュ構築できること
    const withSigns = env.buildings.filter((b) => (b.projectingSigns?.length ?? 0) > 0);
    expect(withSigns.length).toBeGreaterThan(0);
    const mesh = buildProceduralBuildingsMesh(env.buildings, null, null);
    expect(mesh).not.toBeNull();
  });

  it('グラフ線(railway): 電車の線路メッシュ(枕木・2本レール)を描画し、エディタ配置時の標高モードが高架線になる', () => {
    const project = makeBaseProject({
      nodes: [
        { id: 'r1', x: 20, y: 60, z: 0 },
        { id: 'r2', x: 140, y: 60, z: 0 },
      ],
      edges: [
        {
          id: 'rail1',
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
      ],
    });
    const geom = buildRoadNetworkGeometry(project.nodes, project.edges);
    expect(geom.railSleeperVertices?.length).toBeGreaterThan(0);
    expect(geom.railTrackVertices?.length).toBeGreaterThan(0);
    expect(geom.layer2LineVertices).toHaveLength(0);

    const store = new MapEditorStore(makeBaseProject());
    const ctrl = new EditorLayerController(store);
    ctrl.setActiveLayer('graph');
    ctrl.setGraphEdgeKind('railway');
    const created = ctrl.dragCreateEdge(20, 40, 120, 40);
    expect(created).not.toBeNull();
    expect(created!.elevationMode).toBe('viaduct');
  });

  it('高架橋: 柱式橋脚・ラーメン橋脚が車両SAT衝突対象(getActiveBuildingBoxesNear)に含まれる', () => {
    const project = makeBaseProject({
      nodes: [
        { id: 'g1', x: 90, y: 20, z: 0 },
        { id: 'g2', x: 90, y: 180, z: 0 },
        { id: 'v1', x: 20, y: 100, z: 0 },
        { id: 'v2', x: 180, y: 100, z: 0 },
      ],
      edges: [
        {
          id: 'e_ground',
          kind: 'road',
          from: 'g1',
          to: 'g2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e_viaduct',
          kind: 'road',
          from: 'v1',
          to: 'v2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    });
    const geom = buildRoadNetworkGeometry(project.nodes, project.edges);
    expect(geom.viaductPillars.some((p) => p.kind === 'column')).toBe(true);
    expect(geom.viaductPillars.some((p) => p.kind === 'portal')).toBe(true);

    const flatTerrain = {
      /**
       * 平坦地形高さを返す
       * @returns 0
       */
      meshHeightAt: () => 0,
    };
    const walkSurface = buildWalkSurfaceIndex(
      [geom.layer1RoadVertices],
      flatTerrain,
      geom.viaductBarriers,
      geom.viaductPillars,
    );
    const cityMap = generateCityMap('shibuya');
    cityMap.tiles.fill(TileType.PARK);
    cityMap.buildingBoxes = [];
    const query = new MapCollisionQuery(cityMap, () => [], { terrain: null, walkSurface, random: Math.random });

    for (const p of geom.viaductPillars) {
      const groundBoxes = query.getActiveBuildingBoxesNear(p.x - 1, p.x + 1, p.y - 1, p.y + 1, 0);
      expect(groundBoxes.length).toBeGreaterThan(0);
      const elevatedBoxes = query.getActiveBuildingBoxesNear(p.x - 1, p.x + 1, p.y - 1, p.y + 1, 10.5);
      expect(elevatedBoxes).toHaveLength(0);
    }
  });

  it('ブレーキ: 左右に曲がりながらフットブレーキを掛けるとドリフト(横滑り・スキッド)が発生する', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Drifter', false);
    const car = world.spawnVehicle('sports', 300, 300, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 25;
    car.vy = 0;

    let maxLatSpeed = 0;
    let sawSkid = false;
    for (let i = 0; i < 20; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      const lat = Math.abs(car.vx * -Math.sin(car.angle) + car.vy * Math.cos(car.angle));
      maxLatSpeed = Math.max(maxLatSpeed, lat);
      if (car.skidding) sawSkid = true;
    }
    expect(maxLatSpeed).toBeGreaterThan(2.5);
    expect(sawSkid).toBe(true);
  });

  it('エンジン音・ブレーキ音: ジャンプ時の高回転化・スポーツ車発進時吹かし・スキッド音生成が動作する', () => {
    const fake = installFakeAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();

      // スポーツ車発進時のエンジン吹かし
      audio.updateEngine(true, 2, 1, 0.016, 'sports', { throttleActive: false, maxSpeed: 48 });
      const engInternals = audio as unknown as {
        engineOsc: { frequency: { value: number } } | null;
        skidSquealOsc: { frequency: { value: number } } | null;
        skidGain: { gain: { value: number } } | null;
      };
      const idleFreq = engInternals.engineOsc!.frequency.value;

      audio.updateEngine(true, 2, 1, 0.1, 'sports', { throttleActive: true, maxSpeed: 48 });
      const launchFreq = engInternals.engineOsc!.frequency.value;
      expect(launchFreq).toBeGreaterThan(idleFreq);

      // ジャンプ(滞空)時は負荷抜けでさらに高速時の音(高周波)になる
      audio.updateEngine(true, 18, 2, 0.2, 'sports', { airborne: false, throttleActive: true, maxSpeed: 48 });
      const groundFreq = engInternals.engineOsc!.frequency.value;
      audio.updateEngine(true, 18, 2, 0.3, 'sports', { airborne: true, throttleActive: true, maxSpeed: 48 });
      const airFreq = engInternals.engineOsc!.frequency.value;
      expect(airFreq).toBeGreaterThan(groundFreq);

      // ブレーキ・スキッド時にスキッド音ノードが動作する
      audio.updateEngine(true, 20, 2, 0.016, 'sports', {
        airborne: false,
        braking: true,
        skidding: true,
        latSpeed: 8,
        maxSpeed: 48,
      });
      expect(engInternals.skidSquealOsc).not.toBeNull();
      expect(engInternals.skidGain!.gain.value).toBeGreaterThan(0);
    } finally {
      fake.restore();
    }
  });
});
