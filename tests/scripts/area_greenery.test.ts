import { describe, expect, it } from 'vitest';
import { mergeOsm } from '../../scripts/area/areaFiles';
import { type LandUseLot, readLandUse } from '../../scripts/area/citygml';
import {
  barrierGraph,
  buildEstateFences,
  createArea,
  findEstates,
  findMoats,
  type GreenArea,
} from '../../scripts/area/greenery';
import { joinRings } from '../../scripts/area/osmBuildings';
import { lineLength, type Vec } from '../../scripts/area/roadGeneralize';
import { buildBarrierZones, findOpenBarrierNodes } from '../../src/domain/road/barrierZones';

const WORLD = { minX: 0, minY: 0, maxX: 1000, maxY: 1000 };
const PLAYABLE = { minX: 200, minY: 200, maxX: 800, maxY: 800 };
/**
 * 長方形の輪を作る
 * @param x0 左
 * @param y0 上
 * @param x1 右
 * @param y1 下
 * @returns 輪
 */
const box = (x0: number, y0: number, x1: number, y1: number): Vec[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
/**
 * 長方形の範囲を作る
 * @param at 左・上・右・下
 * @returns 範囲
 */
const area = (...at: [number, number, number, number]): GreenArea => createArea([box(...at)]);

describe('土地利用の読み取り', () => {
  it('分類と、穴を含む輪郭を読む', async () => {
    const xml =
      '<luse:LandUse gml:id="a"><luse:class codeSpace="x">214</luse:class><gml:exterior><gml:LinearRing><gml:posList>1 2 0 1 5 0 4 5 0 1 2 0</gml:posList></gml:LinearRing></gml:exterior><gml:interior><gml:LinearRing><gml:posList>2 3 0 2 4 0 3 4 0 2 3 0</gml:posList></gml:LinearRing></gml:interior></luse:LandUse>';
    const lots: LandUseLot[] = [];
    /**
     * 文字列を断片に分けて流す
     * @yields 断片
     */
    async function* chunks(): AsyncGenerator<string> {
      yield* `<x/>${xml}${xml.replace('214', '215')}`.match(/[\s\S]{1,50}/g) ?? [];
    }
    for await (const lot of readLandUse(chunks())) lots.push(lot);
    expect(lots.map((l) => l.landUse)).toEqual(['214', '215']);
    expect(lots[0].rings).toEqual([
      [
        [1, 2],
        [1, 5],
        [4, 5],
      ],
      [
        [2, 3],
        [2, 4],
        [3, 4],
      ],
    ]);
  });
});

describe('OSM の入力', () => {
  it('複数のファイルを 1 つにし、同じ要素はタグのある方を残す', () => {
    const [bare, tagged] = [
      { type: 'node' as const, id: 1 },
      { type: 'node' as const, id: 1, tags: { a: 'b' } },
    ];
    const way = { type: 'way' as const, id: 1 };
    expect(mergeOsm([{ elements: [bare, way] }, { elements: [tagged] }]).elements).toEqual([tagged, way]);
    expect(mergeOsm([{ elements: [tagged] }, { elements: [bare] }]).elements).toEqual([tagged]);
  });

  it('つながらない線は別々の輪にする', () => {
    const [a, b, c, d] = box(0, 0, 10, 10);
    const other = box(50, 50, 60, 60);
    expect(joinRings([[a, b, c], other, [a, d, c]])).toEqual([[a, b, c, d], other]);
  });
});

describe('緑の敷地', () => {
  const lot = { landUse: '214', area: area(100, 100, 600, 500) };
  const limits = { minArea: 100_000, minGreen: 0.3, include: [], exclude: [] };
  const green = [area(100, 100, 400, 500)];

  it.each([
    ['広くて緑の多い公益施設用地を選ぶ', lot, green, {}, 1],
    ['緑の少ない敷地は選ばない', lot, [area(100, 100, 200, 500)], {}, 0],
    ['狭い敷地は選ばない', { landUse: '214', area: area(100, 100, 300, 300) }, green, {}, 0],
    ['公共空地（公園）は選ばない', { ...lot, landUse: '217' }, green, {}, 0],
    ['指定した敷地は条件によらず加える', lot, [], { include: [[300, 300]] as Vec[] }, 1],
    ['指定した敷地を除く', lot, green, { exclude: [[300, 300]] as Vec[] }, 0],
  ])('%s', (_, target, greens, change, count) => {
    expect(findEstates([target], greens, WORLD, { ...limits, ...change })).toHaveLength(count);
  });

  it('プレイ可能エリアの部分を、歩道に掛からない閉じた柵で囲む', () => {
    const road = {
      line: [
        [0, 480],
        [1000, 480],
      ] as Vec[],
      reach: 6,
    };
    const rings = buildEstateFences([lot.area], [road], PLAYABLE);
    expect(rings).toHaveLength(1);
    const { nodes, edges } = barrierGraph(rings);
    expect(findOpenBarrierNodes(nodes, edges)).toEqual([]);
    expect(edges.every((e) => e.kind === 'barrier' && e.from !== e.to)).toBe(true);
    const zones = buildBarrierZones(nodes, edges);
    expect(zones?.blocks(400, 300, 0)).toBe(true);
    // 歩道の外側から 4m 以上空ける。敷地の外へは出ない
    expect(zones?.blocks(400, 480 - 6, 3.9)).toBe(false);
    expect(zones?.blocks(610, 300, 5)).toBe(false);
    // プレイ可能エリアの外は、4m 先まで囲む
    const xs = nodes.map((n) => n.x).concat(edges.flatMap((e) => e.controlPoints.map((p) => p[0])));
    expect(Math.abs(Math.min(...xs) - 196)).toBeLessThan(4);
  });

  it('道路で分かれた敷地は別々に囲み、小さい部分と細い部分は囲まない', () => {
    const roads = [350, 385].map((x) => ({
      line: [
        [x, 0],
        [x, 1000],
      ] as Vec[],
      reach: 6,
    }));
    expect(buildEstateFences([lot.area], roads, PLAYABLE)).toHaveLength(2);
    expect(buildEstateFences([area(300, 300, 340, 340)], [], PLAYABLE)).toEqual([]);
    expect(buildEstateFences([area(300, 300, 312, 700)], [], PLAYABLE)).toEqual([]);
  });
});

describe('堀', () => {
  /** 途中で曲がる幅 30m の水面 */
  const moat = createArea([
    [
      [300, 300],
      [700, 300],
      [700, 600],
      [670, 600],
      [670, 330],
      [300, 330],
    ],
  ]);

  it('細長い水面の、端から端までの中心線と幅を求める', () => {
    const [found] = findMoats([moat], [], WORLD, 8);
    expect(found.width).toBeCloseTo(30, 0);
    expect(lineLength(found.line)).toBeGreaterThan(630);
    expect(lineLength(found.line)).toBeLessThan(700);
    const ends = [found.line[0], found.line[found.line.length - 1]].sort((a, b) => a[1] - b[1]);
    expect(Math.hypot(ends[0][0] - 300, ends[0][1] - 315)).toBeLessThan(6);
    expect(Math.hypot(ends[1][0] - 685, ends[1][1] - 600)).toBeLessThan(6);
  });

  it('マップの外へ続く堀は、マップの端で切る', () => {
    const [found] = findMoats([area(-300, 100, 500, 130)], [], WORLD, 8);
    expect(Math.min(...found.line.map((p) => p[0]))).toBeLessThan(2);
    expect(Math.max(...found.line.map((p) => p[0]))).toBeGreaterThan(494);
  });

  it.each([
    ['丸い池', area(300, 300, 400, 380), []],
    ['短い水盤', area(300, 300, 400, 308), []],
    // 周長は長いが、幅に対して長くはない
    [
      '岸の入り組んだ池',
      createArea([
        [...Array.from({ length: 40 }, (_, i): Vec => [300 + i * 4, i % 2 === 0 ? 300 : 330]), [456, 400], [300, 400]],
      ]),
      [],
    ],
    [
      '川の中心線が通る水面',
      moat,
      [
        [
          [290, 315],
          [500, 315],
        ],
      ] as Vec[][],
    ],
    ['マップの外の水面', area(1100, 100, 1600, 130), []],
  ])('%sは堀にしない', (_, water, rivers) => {
    expect(findMoats([water], rivers, WORLD, 8)).toEqual([]);
  });
});
