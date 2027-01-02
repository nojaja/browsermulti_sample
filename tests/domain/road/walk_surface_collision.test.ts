import { describe, expect, it } from 'vitest';
import type { ViaductBarrierSegment, ViaductPillarBox } from '../../../src/domain/road/viaductStructure';
import {
  buildWalkSurfaceIndex,
  getProjectRoadSurfaces,
  getProjectWalkSurface,
  type WalkProject,
} from '../../../src/domain/road/walkSurface';
import { CHUNK_METERS, type MapProject, type RetainingWallDescriptor } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** 高さ 0 の平らな地形 */
const FLAT = {
  /**
   * 地形の高さ
   * @returns 0
   */
  meshHeightAt: () => 0,
};

/**
 * (0, 0)・(12, 0)・(0, 12) の三角形
 * @param hs 頂点ごとの高さ
 * @returns 頂点（x, 高さ, y）の並び
 */
const tri = (...hs: [number, number, number]) => new Float32Array([0, hs[0], 0, 12, hs[1], 0, 0, hs[2], 12]);

describe('路面の高さ', () => {
  it('3 つの角がすべて地形から 5m 以内の面だけを、地上の路面とみなす', () => {
    /**
     * 三角形の中の点の、地上の路面の高さ
     * @param hs 角の高さ
     * @returns 高さ
     */
    const at = (...hs: [number, number, number]) => buildWalkSurfaceIndex([tri(...hs)], FLAT).heightAt(4, 4);
    expect(at(5, 5, 5)).toBeCloseTo(5, 5);
    expect([at(6, 0, 0), at(0, 6, 0), at(0, 0, 6)]).toEqual([null, null, null]);
  });

  it('地形の高さは、それぞれの角の位置で比べる', () => {
    const slope = {
      /**
       * 東へ 1m で 1m、南へ 1m で 0.5m 上がる地形
       * @param x X
       * @param y Y
       * @returns 高さ
       */
      meshHeightAt: (x: number, y: number) => x + y / 2,
    };
    expect(buildWalkSurfaceIndex([tri(5, 17, 11)], slope).heightAt(4, 4)).not.toBeNull();
    expect(buildWalkSurfaceIndex([tri(5, 17.1, 11)], slope).heightAt(4, 4)).toBeNull();
    expect(buildWalkSurfaceIndex([tri(5, 17, 11.1)], slope).heightAt(4, 4)).toBeNull();
  });

  it('頭上 1.5m までにある高架は、地上より高ければその上に立つ', () => {
    const both = buildWalkSurfaceIndex([tri(0, 0, 0), tri(8, 8, 8)], FLAT);
    expect([6.4, 6.5, 20].map((z) => both.heightAtForZ(2, 2, z))).toEqual([0, 8, 8]);
    expect(both.heightAt(2, 2)).toBe(0);
    const deck = buildWalkSurfaceIndex([tri(8, 8, 8)], FLAT);
    expect([6.4, 6.5].map((z) => deck.heightAtForZ(2, 2, z))).toEqual([null, 8]);
    expect([deck.contains(2, 2), both.contains(2, 2), both.contains(9, 9)]).toEqual([false, true, false]);
  });

  it('広場の面と路面が重なる所は、高い方に立つ', () => {
    /**
     * x が 6m までの広場
     * @param height 広場の高さ
     * @returns 位置 → 高さ
     */
    const pad = (height: number) => (x: number) => (x < 6 ? height : null);
    const low = buildWalkSurfaceIndex([tri(1, 1, 1)], FLAT, [], [], pad(0.5));
    expect([low.heightAt(2, 2), low.heightAt(8, 2), low.heightAt(5, 11), low.heightAt(11, 11)]).toEqual([
      1,
      1,
      0.5,
      null,
    ]);
    const high = buildWalkSurfaceIndex([tri(1, 1, 1), tri(8, 8, 8)], FLAT, [], [], pad(9));
    expect([high.heightAt(2, 2), high.heightAtForZ(2, 2, 20), high.heightAtForZ(8, 2, 20)]).toEqual([9, 9, 8]);
  });
});

describe('高架の橋脚と壁', () => {
  const PILLAR: ViaductPillarBox = { x: 8, y: 8, w: 2, d: 4, zBottom: 1, zTop: 8, kind: 'column' };
  const BARRIER: ViaductBarrierSegment = { x0: 2, y0: 8, x1: 10, y1: 8, zBottom: 5, zTop: 6 };

  it('橋脚の幅と奥行きに体の半径を足した範囲で止まる', () => {
    const { isViaductBlocked } = buildWalkSurfaceIndex([], FLAT, [], [PILLAR]);
    for (const sign of [1, -1]) {
      expect([1.4, 1.5].map((d) => isViaductBlocked(8 + sign * d, 8, 3, 0.5))).toEqual([true, false]);
      expect([2.4, 2.5].map((d) => isViaductBlocked(8, 8 + sign * d, 3, 0.5))).toEqual([true, false]);
    }
    expect([0.4, 0.5, 7.9, 8].map((z) => isViaductBlocked(8, 8, z, 0.5))).toEqual([false, true, true, false]);
  });

  it('高架の壁は、体の半径と厚み 0.18m の範囲で止まり、上端の 0.15m 下まで上がれば越えられる', () => {
    const { isViaductBlocked } = buildWalkSurfaceIndex([], FLAT, [BARRIER]);
    for (const sign of [1, -1]) {
      expect([0.67, 0.69].map((d) => isViaductBlocked(5, 8 + sign * d, 5, 0.5))).toEqual([true, false]);
    }
    expect([1.32, 1.3].map((x) => isViaductBlocked(x, 8, 5, 0.5))).toEqual([false, false]);
    expect([1.33, 10.67, 10.69].map((x) => isViaductBlocked(x, 8, 5, 0.5))).toEqual([true, true, false]);
    expect([4.4, 4.5, 5.84, 6 - 0.15].map((z) => isViaductBlocked(5, 8, z, 0.5))).toEqual([false, true, true, false]);
  });

  it('16m の区切りをまたいで近づいても見つける', () => {
    // 区切り（16m と 32m）のすぐ内側に置き、外側の区画から近づく
    const pillar: ViaductPillarBox = { ...PILLAR, x: 24, y: 24, w: 15.8, d: 15.8 };
    const wall = { x0: 16.1, y0: 31.9, x1: 31.9, y1: 16.1, zBottom: 1, zTop: 8 };
    const both = [
      buildWalkSurfaceIndex([], FLAT, [], [pillar]),
      buildWalkSurfaceIndex([], FLAT, [wall, { ...wall, x0: 31.9, x1: 16.1 }]),
    ];
    for (const index of both) {
      const spots: Array<[number, number]> = [
        [15.9, 16.2],
        [32.1, 16.2],
        [16.2, 15.9],
        [16.2, 32.1],
      ];
      expect(spots.map(([x, y]) => index.isViaductBlocked(x, y, 3, 0.5))).toEqual([true, true, true, true]);
      expect(index.isViaductBlocked(100, 100, 3, 0.5)).toBe(false);
    }
  });

  it('橋脚も壁も無ければ止まらず、渡した一覧はそのまま見られる', () => {
    const none = buildWalkSurfaceIndex([], FLAT);
    expect(none.isViaductBlocked(5, 8, 5, 0.5)).toBe(false);
    expect(none.isRetainingWallBlocked(5, 8, 5, 0.5)).toBe(false);
    expect([none.viaductBarriers, none.viaductPillars, none.retainingWalls]).toEqual([[], [], []]);
    const some = buildWalkSurfaceIndex([], FLAT, [BARRIER], [PILLAR]);
    expect([some.viaductBarriers, some.viaductPillars]).toEqual([[BARRIER], [PILLAR]]);
  });
});

describe('路面と地形の段差の壁', () => {
  /** x = 2 から 22 へ、下端が 0→10m、上端が 3→13m に上がる壁 */
  const WALL: RetainingWallDescriptor = {
    x0: 2,
    y0: 8,
    x1: 22,
    y1: 8,
    zBottom: 0,
    zBottom1: 10,
    zTop: 3,
    zTop1: 13,
    batterX: 0,
    batterY: 0,
  };

  it('その場所の下端の 0.5m 下から、上端の 0.65m 下までの高さで止まる', () => {
    const { isRetainingWallBlocked } = buildWalkSurfaceIndex([], FLAT, [], [], undefined, [WALL]);
    /**
     * 高さごとに止まるか
     * @param x 位置
     * @param zs 高さ
     * @returns 止まるか
     */
    const at = (x: number, zs: number[]) => zs.map((z) => isRetainingWallBlocked(x, 8, z, 0.5));
    // 真ん中は下端 5m・上端 8m
    expect(at(12, [4.4, 4.5, 7.34, 7.36])).toEqual([false, true, true, false]);
    expect(at(2, [-0.6, -0.5, 2.34, 2.36])).toEqual([false, true, true, false]);
    expect(at(22, [9.4, 9.5, 12.34, 12.36])).toEqual([false, true, true, false]);
  });

  it('上端がちょうど 0.65m 上の段差は越えられる', () => {
    const [low, high] = [0.65, 0.66].map((zTop) =>
      buildWalkSurfaceIndex([], FLAT, [], [], undefined, [{ ...WALL, zBottom1: 0, zTop, zTop1: zTop }]),
    );
    expect([low, high].map((index) => index.isRetainingWallBlocked(12, 8, 0, 0.5))).toEqual([false, true]);
  });

  it('体の半径と厚み 0.15m の範囲で止まる', () => {
    const { isRetainingWallBlocked } = buildWalkSurfaceIndex([], FLAT, [], [], undefined, [WALL]);
    for (const sign of [1, -1]) {
      expect([0.64, 0.66].map((d) => isRetainingWallBlocked(12, 8 + sign * d, 6, 0.5))).toEqual([true, false]);
    }
    expect([1.34, 1.36].map((x) => isRetainingWallBlocked(x, 8, 1, 0.5))).toEqual([false, true]);
    expect(isRetainingWallBlocked(500, 500, 6, 0.5)).toBe(false);
  });

  it('終点の高さの指定が無ければ、始点と同じ高さの壁とみなす', () => {
    const level = { ...WALL, zBottom1: undefined, zTop1: undefined };
    const { isRetainingWallBlocked } = buildWalkSurfaceIndex([], FLAT, [], [], undefined, [level]);
    expect([-0.6, -0.5, 2.34, 2.36].map((z) => isRetainingWallBlocked(20, 8, z, 0.5))).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });

  it('2 枚目以降の壁も、16m の区切りの外側から見つける', () => {
    const far = { ...WALL, x0: 500, x1: 510 };
    const slant = { ...WALL, x0: 31.9, y0: 16.1, x1: 16.1, y1: 31.9, zBottom1: 0, zTop1: 3 };
    const mirror = { ...slant, x0: 16.1, x1: 31.9 };
    const { isRetainingWallBlocked } = buildWalkSurfaceIndex([], FLAT, [], [], undefined, [far, slant, mirror]);
    const spots: Array<[number, number]> = [
      [15.9, 16.2],
      [32.1, 16.2],
      [16.2, 15.9],
      [16.2, 32.1],
    ];
    expect(spots.map(([x, y]) => isRetainingWallBlocked(x, y, 1, 0.5))).toEqual([true, true, true, true]);
  });

  it('矩形の近くの壁を出力先の先頭から書き出し、区切りをまたぐ壁は区切りの数だけ数える', () => {
    const far = { ...WALL, x0: 200, x1: 240, y0: 100, y1: 100 };
    const { writeRetainingWallsNear } = buildWalkSurfaceIndex([], FLAT, [], [], undefined, [WALL, far]);
    /**
     * 矩形の近くの壁（出力先には前の結果が残っている）
     * @param rect 最小 X・最大 X・最小 Y・最大 Y
     * @returns 書き出された壁
     */
    function near(...rect: [number, number, number, number]): unknown[] {
      const out = Array.from({ length: 40 }, () => far);
      const count = writeRetainingWallsNear(...rect, out);
      expect(out).toHaveLength(40);
      return out.slice(0, count);
    }
    const all = near(0, 210, 0, 100);
    expect(new Set(near(0, 60, 0, 60))).toEqual(new Set([WALL]));
    expect([...new Set(all)]).toEqual([WALL, far]);
    expect(all.filter((w) => w === WALL).length).toBeGreaterThan(1);
    expect(near(205, 206, 99, 101)).toEqual([far]);
    expect(near(205, 206, 40, 41)).toEqual([]);
    expect(near(120, 130, 99, 101)).toEqual([]);
  });
});

describe('マップの接地面', () => {
  /**
   * 東西の道路（中心 y = 200、車道の幅 13m、歩道 2.5m）が 1 本あるマップ
   * @param patch 上書き
   * @returns マップ
   */
  function roadMap(patch: Partial<MapProject> = {}): MapProject {
    return {
      ...createTestMapProject({ chunksX: 2, chunksY: 2 }),
      nodes: [gnode('w', 50, 200), gnode('e', 350, 200)],
      edges: [gedge('r', 'w', 'e')],
      tileRoles: { '3,3': 'plaza', '4,3': 'park', '3,4': 'commercial' },
      ...patch,
    };
  }

  it('車道と歩道を見分け、歩道の上面の高さを返す', () => {
    const { isRoad, isSidewalk, sidewalkHeightAt } = getProjectRoadSurfaces(roadMap());
    const rows = [200, 206, 208, 212].map((y) => [isRoad(200, y), isSidewalk(200, y)]);
    expect(rows).toEqual([
      [true, false],
      [true, false],
      [false, true],
      [false, false],
    ]);
    expect(sidewalkHeightAt?.(200, 208)).toBeCloseTo(0.12, 6);
    expect(sidewalkHeightAt?.(200, 200)).toBeNull();
  });

  it('広場と公園のブロックは、地形より 12cm 高い', () => {
    const full = roadMap();
    const { chunksX } = full.spec;
    // 大きさや乱数の種が分からないマップでは、ブロックの指定だけを見る
    const partial: WalkProject = { ...full, spec: { chunksX } };
    for (const project of [full, partial]) {
      const { heightAt } = getProjectWalkSurface(project);
      expect([heightAt(30, 30), heightAt(39.9, 39.9), heightAt(49.9, 30)]).toEqual([0.12, 0.12, 0.12]);
      expect([heightAt(-1, 35), heightAt(35, -1), heightAt(405, 35), heightAt(35, 405)]).toEqual([
        null,
        null,
        null,
        null,
      ]);
    }
    expect(getProjectWalkSurface(partial).heightAt(35, 45)).toBeNull();
    const bare: WalkProject = { ...full, spec: { chunksX }, tileRoles: undefined };
    expect(getProjectWalkSurface(bare).heightAt(35, 35)).toBeNull();
  });

  it('指定の無いブロックは、大きさとシードのそろったマップの中だけ広場として扱う', () => {
    const full = createTestMapProject({ chunksX: 2, chunksY: 1, tileRoles: { '1,0': 'water' } });
    const points: Array<[number, number]> = [
      [5, 5],
      [15, 5],
      [5, 15],
      // マップの右下の角の内側と、上下左右の外側
      [2 * CHUNK_METERS - 1, CHUNK_METERS - 1],
      [-1, 5],
      [5, -1],
      [2 * CHUNK_METERS + 1, 5],
      [5, CHUNK_METERS + 1],
    ];
    /**
     * 各点が広場・公園の高さ（12cm）か
     * @param project マップ
     * @returns 点ごとの判定
     */
    const onPad = (project: WalkProject) =>
      points.map(([x, y]) => {
        const h = getProjectWalkSurface(project).heightAt(x, y);
        return h === null ? null : Number(h.toFixed(3));
      });
    expect(onPad(full)).toEqual([0.12, null, 0.12, 0.12, null, null, null, null]);
    const { chunksX, chunksY, seed, biomes } = full.spec;
    const none = points.map(() => null);
    expect(onPad({ ...full, spec: { chunksX, chunksY, biomes } })).toEqual(none);
    expect(onPad({ ...full, spec: { chunksX, seed, biomes } })).toEqual(none);
  });

  it('同じ内容なら作り直さず、地形・道路・ブロックの指定・大きさのどれかが差し替わったら作り直す', () => {
    const project = roadMap();
    const first = getProjectWalkSurface(project);
    expect(getProjectWalkSurface(project)).toBe(first);
    let last = first;
    const swaps: Array<() => void> = [
      () => (project.terrainCells = [...project.terrainCells]),
      () => (project.nodes = [...project.nodes]),
      () => (project.edges = [...project.edges]),
      () => (project.tileRoles = { ...project.tileRoles }),
      () => (project.spec = { ...project.spec, chunksX: 1 }),
    ];
    for (const swap of swaps) {
      swap();
      const next = getProjectWalkSurface(project);
      expect(next === last).toBe(false);
      expect(getProjectWalkSurface(project) === next).toBe(true);
      last = next;
    }
  });
});
