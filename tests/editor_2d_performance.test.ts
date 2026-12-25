// @vitest-environment happy-dom
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Domain from '../src/domain/index';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { gedge, gnode } from './helpers/roadGraphWorld';
import { createTestMapProject } from './helpers/testMapProject';
import { PERF_TEST_MAP, readTestMapProject } from './helpers/testMaps';

vi.mock('../src/domain/index', async (importOriginal) => {
  const original = await importOriginal<typeof Domain>();
  return {
    ...original,
    isWorldPointBlockedByGraph: vi.fn(original.isWorldPointBlockedByGraph),
    collectRoadWarnings: vi.fn(original.collectRoadWarnings),
  };
});

// 同じワーカーで先に走ったテストが読み込んだモジュールが残っていると、差し替えが効かない
vi.resetModules();
const domain = await import('../src/domain/index');
const { coalesceToFrame } = await import('../src/editor/frameQueue');
const { LinterPanel } = await import('../src/editor/LinterPanel');
const { tileBlockMaskOf } = await import('../src/editor/tileBlockMask');
afterAll(() => {
  vi.resetModules();
});

/**
 * 横に 1 本の道路が通り、つながらない点が 1 つある 1 チャンクのマップ
 * @returns マップ
 */
function roadMap(): MapProject {
  return createTestMapProject({
    chunksX: 1,
    chunksY: 1,
    nodes: [gnode('a', 0, 35), gnode('b', 200, 35), gnode('lost', 50, 150)],
    edges: [gedge('e', 'a', 'b')],
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('道路の警告だけを求める', () => {
  it('道路の形を作ったときと同じ警告を、同じ順に返す', () => {
    const p = readTestMapProject(PERF_TEST_MAP);
    p.edges = p.edges.map((e, i) =>
      i % 3 === 0 ? { ...e, geometryType: 'spline', controlPoints: [[p.nodes[0].x, p.nodes[0].y]] } : e,
    );
    const surface = domain.buildProjectTerrainSurface(p);
    const built = domain.buildRoadNetworkGeometry(p.nodes, p.edges, p.terrainCells, p.spec.chunksX, surface).warnings;
    expect(built.length).toBeGreaterThan(0);
    expect(domain.collectRoadWarnings(p.nodes, p.edges, surface)).toEqual(built);
  });
});

describe('道路に重なる区画', () => {
  const blockedAt = vi.mocked(domain.isWorldPointBlockedByGraph);

  it('区画の中心が道路に重なるかを返し、道路が同じ間は計算し直さない', () => {
    const p = roadMap();
    const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
    const expected = [0, 1, 2, 3, 4, 5].map(
      (by) => domain.isWorldPointBlockedByGraph(p, nodeMap, 45, by * 10 + 5).blocked,
    );
    expect(new Set(expected).size).toBe(2);
    blockedAt.mockClear();
    for (let i = 0; i < 3; i++) {
      // 区画の塗り替え（道路・標高は同じ配列のまま）
      const mask = tileBlockMaskOf({ ...p, tileRoles: { [`0,${i}`]: 'park' } }, 20, 20);
      expect(expected.map((_, by) => mask.isBlocked(4, by))).toEqual(expected);
    }
    expect(blockedAt).toHaveBeenCalledTimes(expected.length);
  });

  it.each([
    ['点', (p: MapProject) => ({ ...p, nodes: p.nodes.map((n) => ({ ...n, y: n.y + 100 })) })],
    ['線', (p: MapProject) => ({ ...p, edges: [] })],
  ])('%sが変わったら計算し直す', (_, change) => {
    const p = roadMap();
    expect(tileBlockMaskOf(p, 20, 20).isBlocked(4, 3)).toBe(true);
    expect(tileBlockMaskOf(change(p), 20, 20).isBlocked(4, 3)).toBe(false);
  });

  it('標高やマップの大きさが変わったら計算し直す', () => {
    const p = roadMap();
    const mask = tileBlockMaskOf(p, 20, 20);
    expect(tileBlockMaskOf(p, 20, 20)).toBe(mask);
    expect(tileBlockMaskOf({ ...p, terrainCells: [...p.terrainCells] }, 20, 20)).not.toBe(mask);
    const base = tileBlockMaskOf(p, 20, 20);
    expect(tileBlockMaskOf(p, 40, 20)).not.toBe(base);
    const wide = tileBlockMaskOf(p, 40, 20);
    expect(tileBlockMaskOf(p, 40, 40)).not.toBe(wide);
  });
});

describe('静的検証のパネル', () => {
  const collect = vi.mocked(domain.collectRoadWarnings);
  const onPick = vi.fn();

  it('最初はすぐに指摘を並べ、クリックした指摘を伝える', () => {
    const list = document.createElement('div');
    new LinterPanel(list, onPick).update(roadMap());
    expect(list.textContent).toContain('未接続ノード: lost');
    (list.querySelector('.linter-item') as HTMLElement).click();
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ code: 'DISCONNECTED_NODE' }));
  });

  it('指摘が無ければ「問題なし」と出す', () => {
    const list = document.createElement('div');
    const p = roadMap();
    new LinterPanel(list, onPick).update({ ...p, nodes: p.nodes.slice(0, 2) });
    expect(list.textContent).toBe('問題なし');
  });

  it('道路と標高が同じ間は、描き直しても検証しない', () => {
    const panel = new LinterPanel(document.createElement('div'), onPick);
    const p = roadMap();
    panel.update(p);
    panel.update(p);
    panel.update({ ...p, tileRoles: { '0,0': 'park' } });
    vi.runAllTimers();
    expect(collect).toHaveBeenCalledTimes(1);
  });

  it('動かしている間は検証せず、止まってから最後の状態を 1 回だけ検証する', () => {
    const list = document.createElement('div');
    const panel = new LinterPanel(list, onPick);
    const p = roadMap();
    panel.update(p);
    for (let i = 1; i <= 5; i++) {
      panel.update({ ...p, nodes: p.nodes.map((n) => (n.id === 'lost' ? { ...n, x: 50 + i } : n)) });
      vi.advanceTimersByTime(100);
    }
    expect(collect).toHaveBeenCalledTimes(1);
    vi.runAllTimers();
    expect(collect).toHaveBeenCalledTimes(2);
    expect(list.textContent).toContain('(55, 150)');
  });

  it('待っている間に同じ状態で描き直しても、待ち時間を延ばさない', () => {
    const panel = new LinterPanel(document.createElement('div'), onPick);
    const p = roadMap();
    panel.update(p);
    const moved = { ...p, edges: [...p.edges] };
    panel.update(moved);
    for (let i = 0; i < 4; i++) {
      vi.advanceTimersByTime(100);
      panel.update(moved);
    }
    expect(collect).toHaveBeenCalledTimes(2);
  });
});

describe('描画をフレームにまとめる', () => {
  it('同じフレームの依頼は 1 回にまとめ、次のフレームではまた受け付ける', () => {
    const draw = vi.fn();
    const request = coalesceToFrame(draw);
    request();
    request();
    expect(draw).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(draw).toHaveBeenCalledTimes(1);
    request();
    vi.runAllTimers();
    expect(draw).toHaveBeenCalledTimes(2);
  });
});
