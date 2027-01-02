/**
 * 線の端の接続先と、選んだ点・線の詳細（道路レイヤー）
 */
import { describe, expect, it } from 'vitest';
import type { MapEdge } from '../../src/domain/schema/mapSchema';
import { edgeDetail, nodeDetail, resolveEndpoint } from '../../src/editor/layers/GraphPicking';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';

const DECK = { elevationMode: 'viaduct', roadClass: 'expressway', viaductHeightMeters: 15 } as const;
const JOINT = 'joint';

describe('線の端の接続先', () => {
  const nodes = [gnode('a', 0, 0), gnode('b', 100, 0), gnode('c', 0, 50), gnode('d', 100, 50)];
  const edges = [gedge('street', 'a', 'b'), gedge('deck', 'c', 'd', DECK)];

  /**
   * 分けた後の、交差点の種類が決まっている点
   * @param y 線の上の Y
   * @param kind 置く線の種類
   * @returns 接続先と、点ごとの種類
   */
  const joint = (y: number, kind: 'road' | 'expressway') => {
    const result = resolveEndpoint({ nodes, edges }, 40, y, 5, JOINT, kind);
    return { id: result.nodeId, overrides: result.nodes.map((n) => [n.id, n.override]), count: result.edges.length };
  };

  const untouched = ['a', 'b', 'c', 'd'].map((id) => [id, undefined]);

  it('高速道路の途中につなぐと、分けた点だけを交差点にしない', () => {
    expect(joint(50, 'expressway')).toEqual({ id: JOINT, overrides: [...untouched, [JOINT, 'none']], count: 3 });
  });

  it('一般道の途中につなぐと、分けた点は自動で交差点になる', () => {
    expect(joint(0, 'road')).toEqual({ id: JOINT, overrides: [...untouched, [JOINT, undefined]], count: 3 });
  });
});

describe('点の詳細', () => {
  const node = gnode('n', 10, 20, { override: 'scramble' });
  const fence = gedge('fence', 'x', 'y', { kind: 'guardrail' });

  it('ガードレールの端だけ、交差点にできない点として出す', () => {
    const plain = { kind: 'node', id: 'n', x: 10, y: 20, z: 0, override: 'scramble' };
    expect(nodeDetail([fence, gedge('road', 'n', 'x')], node)).toEqual(plain);
    const locked = { ...plain, override: 'none', overrideLockedNone: true };
    // ほかの線が混ざっていても、始点・終点のどちらでも同じ
    const road = gedge('road', 'p', 'q');
    expect(nodeDetail([road, { ...fence, from: 'n' }], node)).toEqual(locked);
    expect(nodeDetail([{ ...fence, to: 'n' }, road], node)).toEqual(locked);
  });
});

describe('道路の種類の詳細', () => {
  const ROAD_CLASS_KEYS = new Set(['roadClass', 'deckProfile', 'soundWall', 'deckLights', 'interchangeName']);

  /**
   * 道路の種類に関する項目
   * @param extra 線の設定
   * @returns 項目
   */
  const detail = (extra: Partial<MapEdge>): Record<string, unknown> => {
    const all = Object.entries(edgeDetail(gedge('e', 'a', 'b', extra)));
    return Object.fromEntries(all.filter(([key]) => ROAD_CLASS_KEYS.has(key)));
  };

  it.each<[string, Partial<MapEdge>, Record<string, unknown>]>([
    ['地上の道路', {}, { roadClass: 'street' }],
    ['線路', { kind: 'rail', ...DECK }, {}],
    ['高速道路', DECK, { roadClass: 'expressway', deckProfile: 'follow', soundWall: false, deckLights: false }],
    [
      '設定済みの高速道路',
      { ...DECK, deckProfile: 'smooth', soundWall: true, deckLights: true },
      { roadClass: 'expressway', deckProfile: 'smooth', soundWall: true, deckLights: true },
    ],
    [
      '名前の無い出入口',
      { ...DECK, elevationMode: 'ramp' },
      { roadClass: 'expressway', deckLights: false, interchangeName: '' },
    ],
  ])('%sでは、使える設定だけを出す', (_label, extra, expected) => {
    expect(detail(extra)).toEqual(expected);
  });
});
