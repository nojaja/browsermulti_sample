import { describe, expect, it } from 'vitest';
import { type CityGmlBuilding, parseBuildingXml, readBuildings, readTerrainPoints } from '../scripts/area/citygml';
import { type AreaConfig, buildTerrainGrid, createAreaFrame, importArea } from '../scripts/area/importArea';
import {
  buildRoadGraph,
  buildTrunkLine,
  classifyEdge,
  lineLength,
  type SourceLine,
} from '../scripts/area/roadGeneralize';
import type { OverpassElement } from '../scripts/cli_pipeline';
import { unprojectGeoPoint } from '../src/domain/geo/geoProjection';
import { collectStationSpans } from '../src/domain/rail/railStations';
import { polylineLength } from '../src/domain/road/centerline';

/**
 * 値を順に流す非同期の列を作る
 * @param items 値
 * @yields {T} 値
 */
async function* stream<T>(items: T[]): AsyncGenerator<T> {
  yield* items;
}

/**
 * 非同期の列を配列にする
 * @param items 非同期の列
 * @returns 配列
 */
async function collect<T>(items: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const item of items) out.push(item);
  return out;
}

/**
 * 屋根外形と壁面を持つ建物の XML を作る
 * @param id 建物 ID
 * @param attributes 属性の XML
 * @returns XML
 */
function buildingXml(id: string, attributes: string): string {
  /**
   * 座標列の XML を作る
   * @param v 座標列
   * @returns XML
   */
  const pos = (v: string) =>
    `<gml:exterior><gml:LinearRing><gml:posList>${v}</gml:posList></gml:LinearRing></gml:exterior>`;
  return `<bldg:Building gml:id="${id}">${attributes}<bldg:lod0RoofEdge>${pos('35 139 0 35 140 0 36 140 0 36 139 0 35 139 0')}</bldg:lod0RoofEdge><bldg:lod1Solid>${pos('1 1 0 1 9 0 9 9 0 1 1 0')}</bldg:lod1Solid></bldg:Building>`;
}

const AREA = { minX: 0, minY: 0, maxX: 600, maxY: 600 };
const INNER = { minX: 100, minY: 100, maxX: 500, maxY: 500 };
/**
 * 試験用の道路の線を作る
 * @param points 点
 * @param rank 道路の格
 * @param lanes 車線数
 * @returns 線
 */
const line = (points: Array<[number, number]>, rank = 1, lanes = 3): SourceLine => ({ points, rank, lanes });

describe('CityGML の読み取り', () => {
  const full =
    '<bldg:usage codeSpace="x">401</bldg:usage><bldg:measuredHeight uom="m">28.2</bldg:measuredHeight><bldg:storeysAboveGround>7</bldg:storeysAboveGround>';

  it('外形は LOD0 だけを使い、壁面を含めず、閉じる点を除く', () => {
    expect(parseBuildingXml(buildingXml('a', full))).toEqual<CityGmlBuilding>({
      id: 'a',
      ring: [
        [35, 139],
        [35, 140],
        [36, 140],
        [36, 139],
      ],
      height: 28.2,
      storeys: 7,
      usage: '401',
    });
  });

  it.each(['-9999', '0', '9999'])('不明を表す値 %s は欠損として扱う', (value) => {
    const xml = buildingXml(
      'a',
      `<bldg:measuredHeight uom="m">${value}</bldg:measuredHeight><bldg:storeysAboveGround>${value}</bldg:storeysAboveGround>`,
    );
    expect(parseBuildingXml(xml)).toMatchObject({ height: undefined, storeys: undefined });
  });

  it('断片の境目がどこにあっても、同じ建物と地形の点を読む', async () => {
    const xml = `<root>${buildingXml('a', full)}\n${buildingXml('b', full)}</root>`;
    const tin =
      '<gml:posList>35.1 139.2 3.5 35.2 139.2 4 35.1 139.3 5 35.1 139.2 3.5</gml:posList><x/><gml:posList srsDimension="3">35.3 139.4 6 1 1 1</gml:posList>';
    for (const size of [1, 7, 64]) {
      /**
       * 文字列を決まった長さの断片で流す
       * @param text 文字列
       * @returns 断片の列
       */
      const split = (text: string) => stream(text.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) ?? []);
      expect((await collect(readBuildings(split(xml)))).map((b) => b.id)).toEqual(['a', 'b']);
      expect(await collect(readTerrainPoints(split(tin)))).toEqual([
        [35.1, 139.2, 3.5],
        [35.3, 139.4, 6],
      ]);
    }
  });
});

describe('道路の統合', () => {
  const cross = [
    line([
      [10, 290],
      [590, 290],
    ]),
    line([
      [590, 310],
      [10, 310],
    ]),
    line(
      [
        [300, 10],
        [300, 590],
      ],
      3,
      2,
    ),
  ];

  it('上下線を 1 本にまとめ、交差点を 1 つにする', () => {
    const graph = buildRoadGraph(cross, [], AREA, INNER);
    expect(graph.edges).toHaveLength(4);
    const deg = graph.nodes.map((_, i) => graph.edges.filter((e) => e.from === i || e.to === i).length);
    expect([...deg].sort()).toEqual([1, 1, 1, 1, 4]);
    const center = graph.nodes[deg.indexOf(4)];
    expect(Math.hypot(center[0] - 300, center[1] - 300)).toBeLessThan(6);
  });

  it('上下線の車線数を足し合わせ、重要度の高い方を採る', () => {
    expect(
      classifyEdge(
        [
          [150, 300],
          [250, 300],
        ],
        cross,
      ),
    ).toEqual({ rank: 1, lanes: 6 });
    expect(
      classifyEdge(
        [
          [300, 120],
          [300, 240],
        ],
        cross,
      ),
    ).toEqual({ rank: 3, lanes: 2 });
  });

  it('範囲内の行き止まりと、既存の道に近すぎる細街路を除く', () => {
    const stub = line(
      [
        [300, 200],
        [420, 200],
      ],
      3,
      2,
    );
    expect(buildRoadGraph([...cross, stub], [], AREA, INNER).edges).toHaveLength(4);
    const near = line(
      [
        [10, 335],
        [590, 335],
      ],
      4,
      1,
    );
    expect(buildRoadGraph(cross, [near], AREA, INNER).edges).toHaveLength(4);
    const apart = line(
      [
        [10, 420],
        [590, 420],
      ],
      4,
      1,
    );
    expect(buildRoadGraph(cross, [apart], AREA, INNER).edges).toHaveLength(7);
  });

  it('並んだ線路を、範囲の両端を結ぶ 1 本にする', () => {
    const rail = buildTrunkLine(
      [
        [
          [10, 300],
          [590, 300],
        ],
        [
          [10, 308],
          [590, 308],
        ],
      ],
      AREA,
      INNER,
    );
    expect(lineLength(rail)).toBeGreaterThan(500);
    expect(rail.every(([, y]) => Math.abs(y - 304) < 6)).toBe(true);
  });
});

describe('地域の取り込み', () => {
  const config: AreaConfig = {
    id: 'fixture_area',
    name: '試験地域',
    description: '',
    seed: 9,
    bounds: { minLat: 35.69, minLon: 139.76, maxLat: 35.694, maxLon: 139.765 },
    playable: [2, 2],
    biomesFrom: '-',
    elevationScale: 0.5,
    hillElevation: 10,
    hillBiome: 'bunkyo_hill',
    lowlandBiome: 'akiba_rail',
    rails: [{ id: 'jr', names: ['試験線'], roadProfile: 'R2_4L', viaductHeightMeters: 20 }],
    stations: [
      {
        name: '試験',
        operator: 'JR',
        platforms: [
          { rail: 'jr', lengthMeters: 90, form: 'overtrack' },
          { rail: 'none', lengthMeters: 90, form: 'elevated' },
        ],
      },
    ],
    riverHalfWidth: 11,
    inputs: { osm: '', buildings: [], terrain: '' },
  };
  const frame = createAreaFrame(config);
  const elements: OverpassElement[] = [];
  /**
   * ワールド座標の点を OSM の節点として加える
   * @param x X
   * @param y Y
   * @param tags タグ
   * @returns 節点 ID
   */
  const node = (x: number, y: number, tags?: Record<string, string>): number => {
    const [lat, lon] = unprojectGeoPoint(frame.geo, frame.rect, x, y);
    elements.push({ type: 'node', id: elements.length, lat, lon, tags });
    return elements.length - 1;
  };
  /**
   * ワールド座標の折れ線を OSM の線として加える
   * @param points 点
   * @param tags タグ
   */
  const way = (points: Array<[number, number]>, tags: Record<string, string>): void => {
    const nodes = points.map(([x, y]) => node(x, y));
    elements.push({ type: 'way', id: elements.length, nodes, tags });
  };
  way(
    [
      [100, 300],
      [700, 300],
    ],
    { highway: 'trunk', lanes: '6' },
  );
  way(
    [
      [300, 100],
      [300, 700],
    ],
    { highway: 'secondary' },
  );
  way(
    [
      [500, 100],
      [500, 700],
    ],
    { highway: 'footway' },
  );
  way(
    [
      [100, 500],
      [700, 500],
    ],
    { railway: 'rail', name: '試験線' },
  );
  way(
    [
      [100, 450],
      [700, 450],
    ],
    { railway: 'rail', name: '試験線', tunnel: 'yes' },
  );
  way(
    [
      [0, 400],
      [800, 400],
    ],
    { waterway: 'river' },
  );
  node(400, 500, { railway: 'station', name: '試験', operator: 'JR' });

  /** 西が高く、川底だけ低い地形 */
  async function* terrain(): AsyncGenerator<[number, number, number]> {
    for (let x = 0; x <= 800; x += 10) {
      for (let y = 0; y <= 800; y += 10) {
        const [lat, lon] = unprojectGeoPoint(frame.geo, frame.rect, x, y);
        yield [lat, lon, Math.abs(y - 400) < 15 ? -5 : x < 400 ? 20 : 4];
      }
    }
  }

  it('川底の低い標高を地形に使わない', async () => {
    const river: Array<[number, number]> = [
      [0, 400],
      [800, 400],
    ];
    const grid = await buildTerrainGrid(terrain(), frame, [river], 11);
    /**
     * 格子の標高
     * @param x X
     * @param y Y
     * @returns 標高
     */
    const at = (x: number, y: number) => grid.elevations[(y / 10) * grid.cols + x / 10];
    expect(at(200, 400)).toBeCloseTo(20, 0);
    expect(at(600, 400)).toBeCloseTo(4, 0);
  });

  it('道路・線路・川・駅・地形・バイオームをマップへ反映する', async () => {
    const { project } = await importArea({
      config,
      osm: { elements },
      buildings: [],
      terrainPoints: terrain(),
      biomes: [],
    });
    expect(project.spec).toMatchObject({
      chunksX: 4,
      chunksY: 4,
      seed: 9,
      hasBorderPadding: true,
      hasCircularTrain: false,
    });
    const roads = project.edges.filter((e) => e.kind === 'road');
    expect(roads).toHaveLength(4);
    expect(roads.filter((e) => e.roadProfile === 'R4_6L_MED').map((e) => e.medianStyle)).toEqual([
      'planted_trees',
      'planted_trees',
    ]);
    expect(roads.every((e) => e.elevationMode === 'ground')).toBe(true);
    const rails = project.edges.filter((e) => e.kind === 'rail' || e.kind === 'station');
    expect(rails.map((e) => e.kind).sort()).toEqual(['rail', 'rail', 'station']);
    for (const e of rails)
      expect(e).toMatchObject({ roadProfile: 'R2_4L', viaductHeightMeters: 20, elevationMode: 'viaduct' });
    const [span] = collectStationSpans(project);
    expect(span).toMatchObject({ name: '試験', form: 'overtrack' });
    expect(polylineLength(span.pts)).toBeCloseTo(90, 0);
    const rivers = project.edges.filter((e) => e.kind === 'river');
    expect(rivers).toHaveLength(1);
    expect(rivers[0]).toMatchObject({ riverWidthMeters: 22, geometryType: 'line', elevationMode: 'ground' });
    const ends = project.nodes.filter((n) => n.id === rivers[0].from || n.id === rivers[0].to).map((n) => [n.x, n.y]);
    expect(ends).toEqual([
      [0, 400],
      [800, 400],
    ]);
    expect(Object.values(project.tileRoles ?? {})).not.toContain('water');
    expect(project.tileRoles?.['40,50']).toBe('station');
    expect(project.terrainCells[4 * 32 + 9].z).toBeCloseTo(10, 0);
    expect(project.chunkBiomes).toMatchObject({ '1,1': 'bunkyo_hill', '2,1': 'akiba_rail' });
  });
});
