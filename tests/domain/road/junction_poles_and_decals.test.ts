import { describe, expect, it, vi } from 'vitest';
import { collectGroundCorridors, getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import { type DecalPlacement, decalQuads, emitDecalMesh, type Vec2 } from '../../../src/domain/road/roadDecals';
import { getCachedRoadLayout } from '../../../src/domain/road/roadLayout';
import { planSignalPoles } from '../../../src/domain/road/signalPoles';
import { SCRAMBLE_SIGNAL_CYCLE_SEC, SIGNAL_CYCLE_SEC } from '../../../src/domain/road/signalTiming';
import {
  computeViaductCrossingRaises,
  normalizeViaductHeight,
  viaductCrossingRaiseAt,
} from '../../../src/domain/road/viaductHeight';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { crossRoads, gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 小数の誤差を落とす
 * @param v 値
 * @returns 小数 3 桁の値
 */
function near(v: number): number {
  return Math.round(v * 1000) / 1000 + 0;
}

describe('信号柱の位置と向き', () => {
  /**
   * 十字路の東の枝の信号柱を求める
   * @param extra 東の枝の指定
   * @returns 柱と、枝の口元の X
   */
  function eastPoles(extra: Partial<MapEdge> = {}) {
    const { nodes, edges } = crossRoads(true);
    const changed = edges.map((e) => (e.id === 'eE' ? { ...e, ...extra } : e));
    const arms = getCachedRoadLayout(nodes, changed).nodes.get('J')?.arms ?? [];
    const mouthX = arms.find((a) => a.edgeId === 'eE')?.mouth[0] ?? 0;
    const poles = planSignalPoles(nodes, changed, (x, y) => x * 1000 + y);
    return { poles: poles.filter((p) => near(p.x) === near(mouthX) && p.x > 200), all: poles, mouthX };
  }

  it('枝の進行方向の左側の歩道の中央に立て、車道の上へ腕を伸ばす', () => {
    const { poles, all, mouthX } = eastPoles();
    expect(all).toHaveLength(4);
    expect(poles).toHaveLength(1);
    // 車道の半幅 6.5m + 歩道 2.5m の半分。腕は 6.5×0.6 + 1.25 = 5.15m
    expect(poles[0]).toMatchObject({
      nodeId: 'J',
      y: 207.75,
      z: mouthX * 1000 + 207.75,
      armLength: 5.15,
      headX: mouthX,
      headY: expect.closeTo(202.6, 9),
      armAngle: expect.closeTo(-Math.PI / 2, 9),
      facing: 0,
      roadHeading: 0,
      vehicleHeading: Math.PI,
    });
    expect(poles[0].timing).toMatchObject({ cycleSec: 62, isScramble: false });
  });

  it('中央分離帯のある道路では両側に立て、腕の長さは 6m までにする', () => {
    const { poles } = eastPoles({ roadProfile: 'R4_6L_MED', sidewalkRight: 'S2_BOULEVARD' });
    expect(poles.map((p) => [p.y, p.armLength, near(p.headY)])).toEqual([
      [212.5, 6, 206.5],
      [186.5, 6, 192.5],
    ]);
  });

  it('どの向きの枝でも、枝から見て同じ側の歩道に立て、車道の上へ腕を伸ばす', () => {
    const { nodes, edges } = crossRoads(true);
    const arms = getCachedRoadLayout(nodes, edges).nodes.get('J')?.arms ?? [];
    const poles = planSignalPoles(nodes, edges, () => 0);
    expect(poles).toHaveLength(4);
    poles.forEach((pole, i) => {
      const { mouth, dir } = arms[i];
      /**
       * 枝の向きを前とした、口元からの位置
       * @param x X
       * @param y Y
       * @returns 前後と、左右の位置
       */
      const local = (x: number, y: number): [number, number] => {
        const [dx, dy] = [x - mouth[0], y - mouth[1]];
        return [near(dx * dir[0] + dy * dir[1]), near(dy * dir[0] - dx * dir[1])];
      };
      expect(local(pole.x, pole.y)).toEqual([0, 7.75]);
      expect(local(pole.headX, pole.headY)).toEqual([0, 2.6]);
      const tip = [Math.cos(pole.armAngle), Math.sin(pole.armAngle)].map((v) => v * pole.armLength);
      expect([near(pole.x + tip[0]), near(pole.y + tip[1])]).toEqual([near(pole.headX), near(pole.headY)]);
    });
    expect(new Set(arms.map((a) => a.dir.map(near).join())).size).toBe(4);
  });

  it('スクランブル交差点では、歩行者だけの時間を含む長い周期にする', () => {
    const { nodes, edges } = crossRoads(true);
    const scramble = nodes.map((n) => (n.id === 'J' ? { ...n, override: 'scramble' as const } : n));
    const [pole] = planSignalPoles(scramble, edges, () => 0);
    expect(pole.timing).toMatchObject({ cycleSec: SCRAMBLE_SIGNAL_CYCLE_SEC, isScramble: true });
    expect(SCRAMBLE_SIGNAL_CYCLE_SEC).toBeGreaterThan(SIGNAL_CYCLE_SEC);
  });

  it('狭い道路では、歩道の幅に応じた短い腕にする', () => {
    const { poles } = eastPoles({ roadProfile: 'R1_1L' });
    expect(poles.map((p) => near(p.armLength))).toEqual([2.3]);
  });
});

describe('路面標示の形', () => {
  const BASE: DecalPlacement = { kind: 'crosswalk', x: 0, y: 0, z: 1, angle: 0 };

  /**
   * 標示の各四角形の、横方向の中心を求める
   * @param extra 上書きする項目
   * @returns 中心の位置
   */
  function offsets(extra: Partial<DecalPlacement>): number[] {
    return decalQuads({ ...BASE, ...extra }).map((quad) => near((quad[0][1] + quad[2][1]) / 2));
  }

  it('横断歩道は 1.05m おきの縞を中央に揃え、少なくとも 3 本引く', () => {
    expect(offsets({})).toEqual([-2.1, -1.05, 0, 1.05, 2.1]);
    expect(offsets({ width: 4.3 })).toEqual([-1.575, -0.525, 0.525, 1.575]);
    expect(offsets({ width: 1 })).toEqual([-1.05, 0, 1.05]);
    expect(decalQuads(BASE)[2].map((p) => p.map(near))).toEqual([
      [-1.2, -0.24],
      [1.2, -0.24],
      [1.2, 0.24],
      [-1.2, 0.24],
    ]);
  });

  it('スクランブルの斜めの帯は、交わる中央の縞を抜く', () => {
    // 抜く範囲は 2.6/2 + 0.25 + 0.24 = 1.79m
    expect(offsets({ kind: 'scramble_crosswalk', width: 12 })).toEqual([
      -5.25, -4.2, -3.15, -2.1, 2.1, 3.15, 4.2, 5.25,
    ]);
    const [first] = decalQuads({ ...BASE, kind: 'scramble_crosswalk', width: 12 });
    expect(near(first[1][0] - first[0][0])).toBe(2.6);
  });

  it('停止線は 45cm の太さで、位置と向きに合わせて回す', () => {
    const ring = vi.fn((d: Partial<DecalPlacement>) =>
      decalQuads({ ...BASE, kind: 'stop_line', ...d })[0].map((p) => p.map(near)),
    );
    expect(ring({})).toEqual([
      [-0.225, -2],
      [0.225, -2],
      [0.225, 2],
      [-0.225, 2],
    ]);
    expect(ring({ x: 10, y: 20, width: 6, angle: Math.PI / 2 })).toEqual([
      [13, 19.775],
      [13, 20.225],
      [7, 20.225],
      [7, 19.775],
    ]);
  });

  /**
   * 停止線の 6 頂点の高さを求める
   * @param surfaceAt 路面の高さ
   * @returns 頂点の高さ
   */
  function heights(surfaceAt?: (p: Vec2) => number): number[] {
    const out: number[] = [];
    emitDecalMesh([{ ...BASE, kind: 'stop_line' }], out, undefined, surfaceAt);
    return out.filter((_, i) => i % 3 === 1).map(near);
  }

  it('2 枚の三角形にして、路面から 17cm 浮かせる', () => {
    const out: number[] = [];
    emitDecalMesh([{ ...BASE, kind: 'stop_line' }], out);
    expect(out.filter((_, i) => i % 3 !== 1)).toEqual(
      [
        [-0.225, -2],
        [0.225, -2],
        [0.225, 2],
        [-0.225, -2],
        [0.225, 2],
        [-0.225, 2],
      ].flat(),
    );
    expect(heights()).toEqual([1.17, 1.17, 1.17, 1.17, 1.17, 1.17]);
    expect(heights(([x, y]) => x + y)).toEqual([-2.055, -1.605, 2.395, -2.055, 2.395, 1.945]);
  });

  it.each([
    ['中央', (p: Vec2) => (Math.abs(p[0]) < 0.1 && Math.abs(p[1]) < 0.1 ? 1 : 0)],
    ['手前の辺', (p: Vec2) => (p[0] === 0 && p[1] < -1 ? 1 : 0)],
    ['奥の辺', (p: Vec2) => (p[0] === 0 && p[1] > 1 ? 1 : 0)],
    ['左の辺', (p: Vec2) => (p[0] < -0.1 && p[1] === 0 ? 1 : 0)],
    ['右の辺', (p: Vec2) => (p[0] > 0.1 && p[1] === 0 ? 1 : 0)],
  ])('%sの下で路面が 1m 盛り上がっていれば、全体を 1m 持ち上げる', (_label, surfaceAt) => {
    expect(heights(surfaceAt)).toEqual([1.17, 1.17, 1.17, 1.17, 1.17, 1.17]);
  });

  it('隅の高さがそろわなくても、低い方の対角線が路面に埋まらない高さまで上げる', () => {
    // 対角線の片方だけ 2m 高い。低い方の対角線の中央は 0 なので、中央の 1m との差だけ上げる
    const saddle = vi.fn(([x, y]: Vec2) => (x * y > 0 ? 2 : x * y < 0 ? 0 : 1));
    expect(heights(saddle)).toEqual([3.17, 1.17, 3.17, 3.17, 3.17, 1.17]);
  });

  it('くぼんだ路面では、下げずに隅の高さのまま張る', () => {
    expect(heights(([x, y]) => (x === 0 || y === 0 ? -3 : 0))).toEqual([0.17, 0.17, 0.17, 0.17, 0.17, 0.17]);
  });
});

describe('高架どうしの交差の持ち上げ', () => {
  it('交差点から 20m までは 10m 上げ、そこから 80m かけて下ろす', () => {
    const raises = [{ point: [0, 0] as Vec2 }, { point: [200, 0] as Vec2 }];
    const at = vi.fn((x: number, y = 0) => near(viaductCrossingRaiseAt(raises, [x, y])));
    expect([at(0), at(20), at(0, 60), at(80), at(100), at(140), at(190), at(320)]).toEqual([
      10, 10, 5, 2.5, 0, 5, 10, 0,
    ]);
    expect(viaductCrossingRaiseAt(undefined, [0, 0])).toBe(0);
    expect(viaductCrossingRaiseAt([], [0, 0])).toBe(0);
  });

  it('高さは 10m 刻みで 10〜60m にそろえ、数でなければ 10m とする', () => {
    expect([14, 15, 34, 0, -5, 99, Number.NaN, Infinity, '30', undefined].map(normalizeViaductHeight)).toEqual([
      10, 20, 30, 10, 10, 60, 10, 10, 10, 10,
    ]);
  });

  it('線路より川、川より道路、道路より歩道を持ち上げる（並び順によらない）', () => {
    const nodes = [gnode('W', 0, 100), gnode('E', 200, 100), gnode('N', 100, 0), gnode('S', 100, 200)];
    const order: Array<MapEdge['kind']> = ['rail', 'river', 'road', 'sidewalk'];
    const viaduct = { elevationMode: 'viaduct' as const };
    const raised = vi.fn((a: Partial<MapEdge>, b: Partial<MapEdge>) => [
      ...computeViaductCrossingRaises(nodes, [
        gedge('a', 'W', 'E', { ...viaduct, ...a }),
        gedge('b', 'N', 'S', { ...viaduct, ...b }),
      ]),
    ]);
    for (const [i, low] of order.entries()) {
      for (const high of order.slice(i + 1)) {
        expect(raised({ kind: low }, { kind: high })).toEqual([['b', [{ point: [100, 100] }]]]);
        expect(raised({ kind: high }, { kind: low })).toEqual([['a', [{ point: [100, 100] }]]]);
      }
    }
    expect(raised({ kind: 'road' }, { kind: 'road' })).toEqual([]);
    expect(raised({ kind: 'rail' }, { kind: 'road', viaductHeightMeters: 20 })).toEqual([]);
    expect(raised({ kind: 'rail' }, { kind: 'road', elevationMode: 'ground' })).toEqual([]);
    expect(raised({ kind: 'rail', elevationMode: 'ground' }, { kind: 'road' })).toEqual([]);
  });

  it('同じ道路が何度も交差すれば、すべての交差点を覚える', () => {
    const nodes = [
      gnode('W', 0, 100),
      gnode('E', 300, 100),
      gnode('N1', 100, 0),
      gnode('S1', 100, 200),
      gnode('N2', 200, 0),
      gnode('S2', 200, 200),
    ];
    const rail = { kind: 'rail' as const, elevationMode: 'viaduct' as const };
    const raises = computeViaductCrossingRaises(nodes, [
      gedge('road', 'W', 'E', { elevationMode: 'viaduct' }),
      gedge('r1', 'N1', 'S1', rail),
      gedge('r2', 'N2', 'S2', rail),
    ]);
    expect(raises.get('road')?.map((r) => r.point)).toEqual([
      [100, 100],
      [200, 100],
    ]);
  });
});

describe('地形をならす道路の範囲', () => {
  it('道路は車道・広い方の歩道・1m の余白、交差点は最も広い歩道と余白をならす', () => {
    const { nodes, edges } = crossRoads(false);
    const wide = edges.map((e) => (e.id === 'eE' ? { ...e, sidewalkRight: 'S2_BOULEVARD' as const } : e));
    const corridors = collectGroundCorridors(nodes, wide);
    const bands = corridors.flatMap((c) => (c.kind === 'band' ? [[c.sourceId, c.halfWidth]] : []));
    expect(bands).toEqual([
      ['eE', 12],
      ['eW', 10],
      ['eS', 10],
      ['eN', 10],
    ]);
    expect(corridors.flatMap((c) => (c.kind === 'polygon' ? [[c.sourceId, c.margin]] : []))).toEqual([['J', 5.5]]);
  });

  it('高架の道路と、高架が 1 本でもつながる交差点はならさない', () => {
    const { nodes, edges } = crossRoads(false);
    const raised = edges.map((e) => (e.id === 'eE' ? { ...e, elevationMode: 'viaduct' as const } : e));
    expect(collectGroundCorridors(nodes, raised).map((c) => c.sourceId)).toEqual(['eW', 'eS', 'eN']);
  });

  it('地形は、もとのデータが同じ間だけ使い回す', () => {
    const project = createTestMapProject(crossRoads(false));
    const first = getProjectTerrainSurface(project);
    expect(getProjectTerrainSurface(project)).toBe(first);
    for (const key of ['nodes', 'edges', 'terrainCells'] as const) {
      const before = getProjectTerrainSurface(project);
      Object.assign(project, { [key]: [...project[key]] });
      expect(getProjectTerrainSurface(project)).not.toBe(before);
    }
    const before = getProjectTerrainSurface(project);
    project.spec.chunksX = 2;
    expect(getProjectTerrainSurface(project)).not.toBe(before);
  });
});
