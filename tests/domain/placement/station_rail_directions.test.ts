import { describe, expect, it } from 'vitest';
import { placeMergedStationComplexes } from '../../../src/domain/placement/structures/StationComplex';
import { hashInt } from '../../../src/domain/placement/structures/StructureCatalog';
import type {
  ChunkGridContext,
  EnvOutputAccumulator,
  ProceduralBuildingDescriptor,
} from '../../../src/domain/placement/structures/StructureTypes';
import { CHUNK_METERS, type MapEdge, PLACEMENT_BLOCKS_PER_CHUNK as N } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

type Point = readonly [number, number];

/** 駅のブロック（(8, 8) から東西 4 × 南北 2。中心は (100, 90)） */
const CELLS = Array.from({ length: 8 }, (_, i): Point => [8 + (i % 4), 8 + Math.floor(i / 4)]);

/**
 * 線路 1 本をまたぐ駅ビル
 * @param from 線路の始点
 * @param to 線路の終点
 * @param extra 線路の指定
 * @param chunk 駅のあるチャンク（線路の座標はチャンクの角から測る）
 * @returns 駅ビルとシード値
 */
function station(
  from: Point,
  to: Point,
  extra: Partial<MapEdge> = {},
  chunk: Point = [0, 0],
): { b: ProceduralBuildingDescriptor; seed: number } {
  const [ox, oy] = chunk.map((c) => c * CHUNK_METERS);
  const nodes = [gnode('A', from[0] + ox, from[1] + oy), gnode('B', to[0] + ox, to[1] + oy)];
  const edges = [gedge('r', 'A', 'B', { kind: 'rail', roadProfile: 'R1_2L', ...extra })];
  const project = { ...createTestMapProject({ chunksX: 1, chunksY: 1 }), nodes, edges };
  const roles = Array.from({ length: N * N }, () => 'park');
  for (const [bx, by] of CELLS) roles[by * N + bx] = 'station';
  const ctx = {
    roles,
    occupied: new Uint8Array(N * N),
    steepSlope: new Uint8Array(N * N),
    graphBlocked: new Uint8Array(N * N),
    surfaceKinds: [],
  } as unknown as ChunkGridContext;
  const out = { includeVisualDetails: false, buildings: [] as ProceduralBuildingDescriptor[], roadSegments: [] };
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  placeMergedStationComplexes(project, nodeMap, undefined, ctx, ...chunk, out as unknown as EnvOutputAccumulator);
  return { b: out.buildings[0], seed: project.spec.seed };
}

/**
 * トンネルの側壁の平面（小数の誤差を丸める）
 * @param b 駅ビル
 * @returns 側壁ごとの [中心 X, 中心 Y, 幅, 奥行]
 */
function wallsOf(b: ProceduralBuildingDescriptor): number[][] {
  return b.layers.flatMap(({ customBox: c }) =>
    c ? [[c.x, c.y, c.w, c.d].map((v) => Math.round(v * 1e6) / 1e6)] : [],
  );
}

describe('駅ビルと線路の向き', () => {
  it('東西の線路では側壁を南北に、南北の線路では東西に分けて置く', () => {
    // 線路の中心から 4.8m（道床 3.6 + 余白 1.2）離し、建物の端まで（最小 1.8m）
    expect(wallsOf(station([20, 90], [180, 90]).b)).toEqual([
      [100, 82.9, 38.8, 4.6],
      [100, 97.1, 38.8, 4.6],
    ]);
    expect(wallsOf(station([100, 20], [100, 180]).b)).toEqual([
      [87.9, 90, 14.6, 18.8],
      [112.1, 90, 14.6, 18.8],
    ]);
  });

  it('ちょうど斜め 45 度の線路は、東西に通るとみなす', () => {
    const [north, south] = wallsOf(station([40, 30], [160, 150]).b);
    expect(north[0]).toBe(south[0]);
    expect(north[1]).toBeLessThan(south[1]);
  });

  it('線路の床が 3m より高ければ建物全体を、低ければ側壁だけを当たり判定にする', () => {
    /**
     * 線路の高さごとの当たり判定の数
     * @param customHeightMeters 線路の高さ
     * @returns 当たり判定の数
     */
    const parts = (customHeightMeters: number): number | undefined =>
      station([100, 20], [100, 180], { elevationMode: 'custom', customHeightMeters }).b.collisionParts?.length;
    expect([2, 3.8, 3.9, 8].map(parts)).toEqual([2, 2, 1, 1]);
    const { b } = station([100, 20], [100, 180], { elevationMode: 'custom', customHeightMeters: 3 });
    expect(b.collisionParts).toEqual(b.layers.flatMap((l) => (l.customBox ? [l.customBox] : [])));
  });

  it('高さを自分で決める指定でなければ、残っている高さの値は使わない', () => {
    const { b } = station([20, 90], [180, 90], { customHeightMeters: 12 });
    // 床の上面 = 線路の高さ（既定の 8m）
    expect(b.layers.find((l) => l.moduleId === 'base_stone')?.zBottom).toBeCloseTo(7.2, 9);
  });

  it('駅ビルの種類と形、場所とシードで決まる階数を持つ', () => {
    const floors = new Set<number>();
    for (const chunk of [
      [0, 0],
      [1, 0],
      [0, 1],
      [2, 3],
      [5, 1],
      [3, 7],
    ] as const) {
      const { b, seed } = station([20, 90], [180, 90], {}, chunk);
      expect(b).toMatchObject({ kind: 'station_complex', footprintShape: 'box', roofShape: 'flat_parapet' });
      const count = b.layers.at(-2)?.repeatY ?? 0;
      expect(count).toBe(2 + (hashInt(chunk[0] * 31 + 8, chunk[1] * 31 + 8, CELLS.length, seed) % 4));
      floors.add(count);
    }
    expect(floors.size).toBeGreaterThan(1);
  });
});
