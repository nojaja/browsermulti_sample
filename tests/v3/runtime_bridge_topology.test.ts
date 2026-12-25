import { describe, expect, it, vi } from 'vitest';
import { buildRoadNetworkGeometry, evaluateEdgeCenterline, getProjectTerrainSurface } from '../../src/domain/index';
import { collectRetainingWalls } from '../../src/domain/placement/proceduralStructures';
import { computeViaductCrossingRaises } from '../../src/domain/road/viaductHeight';
import type { MapEdge, MapNode, MapProject } from '../../src/domain/schema/mapSchema';
import type { PreviewDescriptorCache } from '../../src/map/runtime/PreviewSceneDescriptor';
import {
  buildPreviewSceneDescriptor,
  buildPreviewSceneDescriptorInSlices,
  buildRailEdgePaths,
  buildRailEdgeTracks,
  compileV3ProjectToCityMap,
} from '../../src/map/V3RuntimeBridge';
import { createTestMapProject } from '../helpers/testMapProject';
import { pickCase } from '../road_patterns/roadPatternFixture';
import { buildSlopePatternProject } from '../slope_patterns/slopePatternFixture';

/**
 * 1 チャンク（50x50 タイル）の検証用プロジェクト
 * @param parts ノード・エッジ・地形
 * @returns プロジェクト
 */
function tinyProject(parts: Partial<Pick<MapProject, 'nodes' | 'edges' | 'terrainCells'>>): MapProject {
  return {
    version: '3.0.0',
    spec: { name: 'topology', description: '', chunksX: 1, chunksY: 1, seed: 5, hasCircularTrain: false, biomes: [] },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: [],
    objects: [],
    ...parts,
  };
}

/**
 * 地上道路エッジ
 * @param id エッジ ID
 * @param from 始点ノード ID
 * @param to 終点ノード ID
 * @param extra 上書き属性
 * @returns エッジ
 */
function roadEdge(id: string, from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge {
  return {
    id,
    from,
    to,
    kind: 'road',
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    ...extra,
  };
}

/** 25m セル (0,0) だけ標高 4m、ほかは 0m の 8x8 地形 */
const STEP_TERRAIN = Array.from({ length: 64 }, (_, i) => ({
  z: i === 0 ? 4 : 0,
  slopeEast: false,
  slopeSouth: false,
}));

/** 全面標高 0m の 8x8 地形（ノードを置くプロジェクトは地形セルが必須） */
const FLAT_TERRAIN = Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false }));

/** タイルサイズ（m） */
const TS = 4;

describe('V3 グラフ → タイルトポロジー変換', () => {
  it('スプラインは中心線を 8 区間に分け、途中点アンカーを連結した道路列にする', () => {
    const a: MapNode = { id: 'a', x: 20, y: 20, z: 0 };
    const b: MapNode = { id: 'b', x: 100, y: 60, z: 0 };
    const edge = roadEdge('s', 'a', 'b', {
      geometryType: 'spline',
      controlPoints: [
        [40, 20],
        [60, 60],
      ],
    });
    const map = compileV3ProjectToCityMap(
      tinyProject({ nodes: [a, b], edges: [edge], terrainCells: FLAT_TERRAIN }),
      'shibuya',
    );

    const centerline = evaluateEdgeCenterline(edge, a, b);
    const ids = Array.from({ length: 7 }, (_, i) => `s_cp_${i + 1}`);
    const anchors = map.topology.anchors.filter((anchor) => anchor.id.startsWith('s_cp_'));
    expect(anchors.map((anchor) => anchor.id)).toEqual(ids);
    anchors.forEach((anchor, i) => {
      const [x, y] = centerline[Math.floor(((i + 1) * (centerline.length - 1)) / 8)];
      expect(anchor).toMatchObject({
        gridPos: { x: Math.round(x / TS), y: Math.round(y / TS) },
        elevation: 0,
        biome: 'shibuya_neon',
        hasTrafficLight: false,
      });
    });
    expect(map.topology.roads.map((road) => [road.id, road.from, road.to])).toEqual([
      ['s_seg_0', 'a', 's_cp_1'],
      ...ids.slice(1).map((id, i) => [`s_seg_${i + 1}`, ids[i], id]),
      ['s_seg_last', 's_cp_7', 'b'],
    ]);
  });

  it('高架と、中点の地形より 2m 以上低い指定高さ（トンネル）は道路にしない', () => {
    const nodes: MapNode[] = [
      { id: 'p', x: 5, y: 5, z: 0 },
      { id: 'q', x: 15, y: 15, z: 0 },
    ];
    const edges = [
      roadEdge('tunnel', 'p', 'q', { elevationMode: 'custom', customHeightMeters: 2 }),
      roadEdge('shallow', 'p', 'q', { elevationMode: 'custom', customHeightMeters: 2.1 }),
      roadEdge('viaduct', 'p', 'q', { elevationMode: 'viaduct' }),
    ];
    const map = compileV3ProjectToCityMap(tinyProject({ nodes, edges, terrainCells: STEP_TERRAIN }), 'shibuya');
    expect(map.topology.roads.map((road) => road.id)).toEqual(['shallow']);
  });

  it('アンカーは外周 1 タイル内側へ丸め、ノード標高を 0.5m 段へ変換する', () => {
    const nodes: MapNode[] = [
      { id: 'far', x: 10000, y: -50, z: 0 },
      { id: 'raised', x: 40, y: 40, z: 1 },
    ];
    const map = compileV3ProjectToCityMap(tinyProject({ nodes, terrainCells: FLAT_TERRAIN }), 'shibuya');
    expect(map.topology.anchors).toEqual([
      expect.objectContaining({ id: 'far', gridPos: { x: 48, y: 1 }, elevation: 0 }),
      expect.objectContaining({ id: 'raised', gridPos: { x: 10, y: 10 }, elevation: 2 }),
    ]);
  });

  it('タイルの基本標高はタイル中心の地形標高から決める', () => {
    const map = compileV3ProjectToCityMap(tinyProject({ terrainCells: STEP_TERRAIN }), 'shibuya');
    /**
     * @param tx タイル X
     * @param ty タイル Y
     * @returns タイルの基本標高（段）
     */
    const at = (tx: number, ty: number) => map.baseElevations[ty * map.width + tx];
    expect([at(5, 0), at(6, 0), at(0, 5), at(0, 6)]).toEqual([8, 0, 8, 0]);
  });
});

describe('buildRailEdgePaths: 単独の線路エッジ', () => {
  it('道路は対象外とし、制御点の無い線路は両端だけを結ぶ', () => {
    const nodes: MapNode[] = [
      { id: 'u', x: 1, y: 2, z: 0 },
      { id: 'v', x: 30, y: 40, z: 0 },
    ];
    const bareRail = {
      ...roadEdge('rail', 'u', 'v', { kind: 'rail', roadProfile: 'R4_6L_MED' }),
      controlPoints: undefined,
    };
    const project = tinyProject({ nodes, edges: [roadEdge('road', 'u', 'v'), bareRail as unknown as MapEdge] });
    expect(buildRailEdgePaths(project)).toEqual([
      {
        edgeId: 'rail',
        points: [
          { x: 1, y: 2 },
          { x: 30, y: 40 },
        ],
        closed: false,
        trackCount: 6,
      },
    ]);
  });
});

describe('buildRailEdgeTracks: 線路エッジを連結した運行路線', () => {
  const nodes: MapNode[] = [
    { id: 'a', x: 0, y: 0, z: 2 },
    { id: 'b', x: 100, y: 0, z: 10 },
    { id: 'c', x: 100, y: 80, z: 4 },
  ];

  /**
   * 1 本だけの線路エッジを作る
   * @param id エッジ ID
   * @param from 始点ノード ID
   * @param to 終点ノード ID
   * @param extra 上書き属性
   * @returns 線路エッジ
   */
  function rail(id: string, from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge {
    return roadEdge(id, from, to, { kind: 'rail', roadProfile: 'R1_1L', ...extra });
  }

  /**
   * 路線を「エッジ ID・閉じているか・点の x,y,z」に直す
   * @param edges 線路エッジ
   * @returns 路線ごとの要約
   */
  function tracks(edges: MapEdge[]): Array<{ id: string; closed: boolean; points: number[][] }> {
    return buildRailEdgeTracks(tinyProject({ nodes, edges })).map((t) => ({
      id: t.id,
      closed: t.closed,
      points: t.points.map((p) => [p.x, p.y, p.z ?? Number.NaN]),
    }));
  }

  it('逆向きのエッジも進む向きへ揃えてつなぎ、つなぎ目の点は重ねない', () => {
    const expected = [
      [0, 0, 2],
      [100, 0, 10],
      [100, 80, 4],
    ];
    expect(tracks([rail('ab', 'a', 'b'), rail('bc', 'b', 'c')])).toEqual([
      { id: 'ab', closed: false, points: expected },
    ]);
    expect(tracks([rail('ab', 'a', 'b'), rail('cb', 'c', 'b')])).toEqual([
      { id: 'ab', closed: false, points: expected },
    ]);
  });

  it('出発点へ戻る路線は閉じた路線にし、出発点を最後に重ねない', () => {
    expect(tracks([rail('ab', 'a', 'b'), rail('cb', 'c', 'b'), rail('ca', 'c', 'a')])).toEqual([
      {
        id: 'ab',
        closed: true,
        points: [
          [0, 0, 2],
          [100, 0, 10],
          [100, 80, 4],
        ],
      },
    ]);
  });

  it('地形が無ければ、曲線の途中の標高は両端の標高を点の順番で按分する', () => {
    const edge = rail('ab', 'a', 'b', { geometryType: 'spline', controlPoints: [[50, 30]] });
    const [{ points }] = tracks([edge]);
    const line = evaluateEdgeCenterline(edge, nodes[0], nodes[1]);
    expect(line.length).toBeGreaterThan(3);
    expect(points.map(([x, y]) => [x, y])).toEqual(line);
    for (const [i, [, , z]] of points.entries()) expect(z).toBeCloseTo(2 + (8 * i) / (line.length - 1));
  });

  it('高架は指定の高さだけ持ち上げ、高さ指定の線路はその高さ、指定が無ければ地面に置く', () => {
    /**
     * 線路の両端の標高を求める
     * @param extra 上書き属性
     * @returns 標高
     */
    const heights = (extra: Partial<MapEdge>) => tracks([rail('ab', 'a', 'b', extra)])[0].points.map(([, , z]) => z);
    expect(heights({ viaductHeightMeters: 20 })).toEqual([2, 10]);
    expect(heights({ elevationMode: 'viaduct', viaductHeightMeters: 20 })).toEqual([22, 30]);
    expect(heights({ elevationMode: 'custom', customHeightMeters: 7 })).toEqual([7, 7]);
    expect(heights({ elevationMode: 'custom' })).toEqual([2, 10]);
  });

  it('途中のエッジが先に並んでいても、端のエッジから辿って 1 本につなぐ', () => {
    const line: MapNode[] = ['p', 'q', 'r', 's', 't'].map((id, i) => ({ id, x: i * 50, y: 0, z: 0 }));
    const edges = [rail('qr', 'q', 'r'), rail('rs', 'r', 's'), rail('pq', 'p', 'q'), rail('st', 's', 't')];
    const result = buildRailEdgeTracks(tinyProject({ nodes: line, edges }));
    expect(result.map((t) => [t.id, t.points.map((p) => p.x)])).toEqual([['pq', [0, 50, 100, 150, 200]]]);
  });

  it('線路を引いた向きがばらばらでも、同じ 1 本の路線になる', () => {
    const line: MapNode[] = ['p', 'q', 'r', 's'].map((id, i) => ({ id, x: i * 50, y: 0, z: 0 }));
    const ends = [
      ['p', 'q'],
      ['q', 'r'],
      ['r', 's'],
    ];
    for (let flip = 0; flip < 8; flip++) {
      const edges = ends.map(([a, b], i) => ((flip >> i) & 1 ? rail(`e${i}`, b, a) : rail(`e${i}`, a, b)));
      const result = buildRailEdgeTracks(tinyProject({ nodes: line, edges }));
      const xs = flip & 1 ? [150, 100, 50, 0] : [0, 50, 100, 150];
      expect(result.map((t) => [t.id, t.closed, t.points.map((p) => p.x)])).toEqual([['e0', false, xs]]);
    }
  });

  it('分岐では、本線をまっすぐつなぎ、分岐線は接続点で終わる別の路線にする', () => {
    const junction: MapNode[] = [
      { id: 'w', x: 0, y: 0, z: 0 },
      { id: 'j', x: 100, y: 0, z: 0 },
      { id: 'e', x: 200, y: 0, z: 0 },
      { id: 'n', x: 200, y: -40, z: 0 },
    ];
    const edges = [rail('jn', 'j', 'n'), rail('ej', 'e', 'j'), rail('wj', 'w', 'j')];
    const result = buildRailEdgeTracks(tinyProject({ nodes: junction, edges }));
    expect(result.map((t) => [t.id, t.points.map((p) => [p.x, p.y])])).toEqual([
      [
        'jn',
        [
          [100, 0],
          [200, -40],
        ],
      ],
      [
        'ej',
        [
          [200, 0],
          [100, 0],
          [0, 0],
        ],
      ],
    ]);
  });

  it('分岐では、引いた向きに関係なく、接続点から離れる向きでまっすぐな組を選ぶ', () => {
    const junction: MapNode[] = [
      { id: 'n', x: 100, y: 100, z: 0 },
      { id: 'j', x: 100, y: 200, z: 0 },
      { id: 's', x: 100, y: 300, z: 0 },
      { id: 'b', x: 140, y: 100, z: 0 },
    ];
    for (const main of [
      [rail('n', 'n', 'j'), rail('s', 'j', 's')],
      [rail('n', 'j', 'n'), rail('s', 's', 'j')],
    ]) {
      const result = buildRailEdgeTracks(tinyProject({ nodes: junction, edges: [rail('b', 'j', 'b'), ...main] }));
      expect(result.map((t) => [t.id, t.points.map((p) => p.y)]).sort()).toEqual([
        ['b', [200, 100]],
        ['n', main[0].from === 'n' ? [100, 200, 300] : [300, 200, 100]],
      ]);
    }
  });

  it('1 つのエッジで輪になる線路は、ほかの線路とつながず環状線にする', () => {
    const loop = rail('aa', 'a', 'a', {
      geometryType: 'spline',
      controlPoints: [
        [-50, 0],
        [-50, 50],
        [0, 50],
      ],
    });
    const result = tracks([loop, rail('ab', 'a', 'b')]);
    expect(result.map((t) => [t.id, t.closed]).sort()).toEqual([
      ['aa', true],
      ['ab', false],
    ]);
  });

  it('複線は、左側の線路を路線の向き、右側の線路を逆向きに走る', () => {
    const result = buildRailEdgeTracks(tinyProject({ nodes, edges: [rail('ab', 'a', 'b', { roadProfile: 'R1_2L' })] }));
    expect(result).toEqual([
      {
        id: 'ab#1',
        closed: false,
        pairedTrackId: 'ab#2',
        points: [
          { x: 0, y: -1.6, z: 2 },
          { x: 100, y: -1.6, z: 10 },
        ],
      },
      {
        id: 'ab#2',
        closed: false,
        pairedTrackId: 'ab#1',
        points: [
          { x: 100, y: 1.6, z: 10 },
          { x: 0, y: 1.6, z: 2 },
        ],
      },
    ]);
  });

  it('地形があれば、ノードの標高ではなく地面の高さに置く', () => {
    const terrainCells = Array.from({ length: 64 }, () => ({ z: 6, slopeEast: false, slopeSouth: false }));
    const [track] = buildRailEdgeTracks(tinyProject({ nodes, edges: [rail('ab', 'a', 'b')], terrainCells }));
    for (const p of track.points) expect(p.z).toBeCloseTo(6);
  });

  it('同じ高さの高架道路と交わるときは道路側だけを持ち上げ、線路の高さは変えない', () => {
    const crossing: MapNode[] = [
      { id: 'w', x: 0, y: 100, z: 0 },
      { id: 'e', x: 200, y: 100, z: 0 },
      { id: 'n', x: 100, y: 0, z: 0 },
      { id: 's', x: 100, y: 200, z: 0 },
    ];
    const viaduct: Partial<MapEdge> = { elevationMode: 'viaduct', viaductHeightMeters: 20 };
    const line = rail('we', 'w', 'e', { ...viaduct, geometryType: 'spline', controlPoints: [[100, 101]] });
    const edges = [roadEdge('ns', 'n', 's', viaduct), line];
    expect([...computeViaductCrossingRaises(crossing, edges).keys()]).toEqual(['ns']);
    const [track] = buildRailEdgeTracks(tinyProject({ nodes: crossing, edges }));
    expect(track.points.length).toBeGreaterThan(2);
    for (const p of track.points) expect(p.z).toBeCloseTo(20);
  });

  it('端のノードが無い線路は無視する', () => {
    expect(tracks([rail('ax', 'a', 'x'), rail('bc', 'b', 'c')]).map((t) => t.id)).toEqual(['bc']);
  });
});

describe('buildPreviewSceneDescriptor: プレビュー記述子', () => {
  it('チャンク絞り込み外の地形は空配列にし、対象チャンクだけ頂点を作る', () => {
    const project = tinyProject({});
    project.spec = { ...project.spec, chunksX: 3 };
    const descriptor = buildPreviewSceneDescriptor(project, new Set(['1,0']));
    expect(descriptor.terrainVertices.map((v) => v.length > 0)).toEqual([false, true, false]);
  });

  it('道路の擁壁をプロシージャル環境の擁壁へ加える', () => {
    const full = buildSlopePatternProject();
    const project = { ...full, ...pickCase(full, 'S04_straight_along_ridge') };
    const road = buildRoadNetworkGeometry(
      project.nodes,
      project.edges,
      project.terrainCells,
      project.spec.chunksX,
      getProjectTerrainSurface(project),
    );
    expect(road.retainingWalls.length).toBeGreaterThan(0);
    const descriptor = buildPreviewSceneDescriptor(project, new Set(['0,0']));
    expect(descriptor.proceduralEnv.retainingWalls).toEqual(expect.arrayContaining(road.retainingWalls));
  });
});

describe('buildPreviewSceneDescriptorInSlices: 区切りながら作るプレビュー記述子', () => {
  it('擁壁は一括で作った場合と同じで、同じキャッシュで作り直しても増えない', async () => {
    const full = buildSlopePatternProject();
    const project = { ...full, ...pickCase(full, 'S04_straight_along_ridge') };
    const cliffs = collectRetainingWalls(project, getProjectTerrainSurface(project));
    expect(cliffs.length).toBeGreaterThan(0);
    const filter = new Set(['0,0']);
    const expected = buildPreviewSceneDescriptor(project, filter).proceduralEnv.retainingWalls;
    expect(expected.length).toBeGreaterThan(cliffs.length);

    const cache: PreviewDescriptorCache = {};
    for (let round = 0; round < 2; round++) {
      const sliced = await buildPreviewSceneDescriptorInSlices(project, filter, cache, async () => {});
      expect(sliced.proceduralEnv.retainingWalls).toEqual(expected);
      expect(cache.retainingWalls).toEqual(cliffs);
    }
  });

  it('対象チャンクの建物だけを作る（一括・区切りとも同じ）', async () => {
    const project = createTestMapProject({ chunksX: 2, chunksY: 1 });
    const filter = new Set(['1,0']);
    const everything = buildPreviewSceneDescriptor(project).proceduralEnv.buildings;
    const partial = buildPreviewSceneDescriptor(project, filter).proceduralEnv.buildings;
    expect(partial.length).toBeGreaterThan(0);
    expect(partial.length).toBeLessThan(everything.length);
    const sliced = await buildPreviewSceneDescriptorInSlices(project, filter, {}, async () => {});
    expect(sliced.proceduralEnv.buildings).toEqual(partial);
  });

  it('水面・車道・擁壁・環境の各段の後で制御を返し、再開されるまで次へ進まない', async () => {
    const project = createTestMapProject({ chunksX: 2, chunksY: 1 });
    const cache: PreviewDescriptorCache = {};
    const resumes: Array<() => void> = [];
    /** @returns 再開されるまで終わらない待ち */
    const yieldToMain = () => new Promise<void>((resolve) => void resumes.push(resolve));
    const done = vi.fn();
    const pending = buildPreviewSceneDescriptorInSlices(project, undefined, cache, yieldToMain).then(done);

    /**
     * 溜まった処理を流し、待ちの回数とキャッシュ済みの項目を返す
     * @returns 待ちの回数と項目名
     */
    const progress = async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
      return [resumes.length, Object.keys(cache).filter((key) => cache[key as keyof PreviewDescriptorCache])];
    };
    expect(await progress()).toEqual([1, ['water']]);
    resumes[0]();
    expect(await progress()).toEqual([2, ['water', 'carriagewayMask']]);
    resumes[1]();
    expect(await progress()).toEqual([3, ['water', 'carriagewayMask', 'retainingWalls']]);
    resumes[2]();
    expect((await progress())[0]).toBe(4);
    resumes[3]();
    expect((await progress())[0]).toBe(5);
    expect(done).not.toHaveBeenCalled();

    // 残りはすべて再開して最後まで進める
    for (let i = 4; !done.mock.calls.length && i < 1000; i++) {
      resumes[i]?.();
      await progress();
    }
    await pending;
    expect(done).toHaveBeenCalledOnce();
  });
});
