import { describe, expect, it } from 'vitest';
import { collectStationSpans, resolveStationSites } from '../../../src/domain/rail/railStations';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/** x = 305 を南へ通る線路の節（a から順に y = 0・100・250・400） */
const NODES = [gnode('a', 305, 0), gnode('b', 305, 100), gnode('c', 305, 250), gnode('d', 305, 400)];

/**
 * 高架の駅の線
 * @param id ID
 * @param from 始点
 * @param to 終点
 * @param stationName 駅名
 * @returns 線
 */
function stop(id: string, from: string, to: string, stationName = '試験'): MapEdge {
  return gedge(id, from, to, { kind: 'station', elevationMode: 'viaduct', stationName });
}

/**
 * 停車位置の線と、その中央
 * @param edges 線
 * @param tileRoles 区画の役割
 * @returns 停車位置ごとの [線, X, Y]
 */
function sites(edges: MapEdge[], tileRoles: Record<string, string> = {}) {
  return resolveStationSites({ nodes: NODES, edges, tileRoles }).map((s) => [
    s.edgeId,
    Math.round(s.x * 100) / 100,
    Math.round(s.y * 100) / 100,
  ]);
}

describe('列車が停まる場所', () => {
  it('つながった同じ名前の駅の線は、いちばん長い線の中央だけに停める', () => {
    expect(sites([stop('s1', 'a', 'b'), stop('s2', 'b', 'c')])).toEqual([['s2', 305, 175]]);
    expect(sites([stop('s1', 'c', 'b'), stop('s2', 'b', 'a')])).toEqual([['s1', 305, 175]]);
    // 同じ長さなら先の線
    expect(sites([stop('s1', 'b', 'c'), stop('s2', 'c', 'd')])).toEqual([['s1', 305, 175]]);
  });

  it('名前が違う駅と、つながっていない駅には、短くても停める', () => {
    expect(sites([stop('s1', 'a', 'b', '北'), stop('s2', 'b', 'c', '南')])).toEqual([
      ['s1', 305, 50],
      ['s2', 305, 175],
    ]);
    expect(sites([stop('s1', 'a', 'b'), stop('s2', 'c', 'd')])).toEqual([
      ['s1', 305, 50],
      ['s2', 305, 325],
    ]);
  });

  it('どれかの駅の線から 60m 以内の区画は、その駅のものとして数えない', () => {
    const edges = [stop('s1', 'a', 'b', '北'), stop('s2', 'c', 'd', '南')];
    const near = [
      ['s1', 305, 50],
      ['s2', 305, 325],
    ];
    // 区画 (24, 5) の中心は (245, 55)。1 本目からちょうど 60m、2 本目からは遠い
    expect(sites(edges, { '24,5': 'station' })).toEqual(near);
    expect(sites(edges, { '23,5': 'station', '10,5': 'commercial' })).toEqual([...near, [undefined, 235, 55]]);
  });

  it('駅の線が無いマップと、節の見つからない線では、駅の範囲を作らない', () => {
    expect(collectStationSpans({ nodes: NODES, edges: [gedge('r', 'a', 'b', { kind: 'rail' })] })).toEqual([]);
    expect(collectStationSpans({ nodes: NODES, edges: [stop('s', 'a', 'missing')] })).toEqual([]);
  });
});
