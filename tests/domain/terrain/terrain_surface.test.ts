import { describe, expect, it } from 'vitest';
import { type MapProject, TERRAIN_CELLS_PER_CHUNK, type TerrainCell } from '../../../src/domain/schema/mapSchema';
import { buildTerrainChunkMeshVertices, evaluateTerrainElevation } from '../../../src/domain/terrain/terrain';
import { buildTerrainSurface, type RoadCorridor, TERRAIN_SUBDIVISIONS } from '../../../src/domain/terrain/terrainSurface';
import { HeightRaster } from '../../slope_patterns/slopePatternMetrics';

/**
 * terrain_elevation_and_road_draping_spec.md §3〜§5 の地形表面・地形メッシュ・崖のスロープ化
 */

const N = TERRAIN_CELLS_PER_CHUNK;

/**
 * 1×1 チャンクの地形だけを持つプロジェクト
 * @param cell セル (i, j) → 地形セル
 * @returns プロジェクト
 */
function terrainProject(cell: (i: number, j: number) => TerrainCell): MapProject {
  const terrainCells: TerrainCell[] = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) terrainCells.push(cell(i, j));
  return {
    version: '3.0',
    id: 't',
    spec: {
      id: 't',
      name: 't',
      description: '',
      chunksX: 1,
      chunksY: 1,
      seed: 1,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells,
    objects: [],
  };
}

/**
 * x=100m（セル 3 の東境界）で 0→h の崖
 * @param h 崖の高さ
 * @returns プロジェクト
 */
const cliffProject = (h: number) =>
  terrainProject((i) => ({ z: i >= 4 ? h : 0, slopeEast: i !== 3, slopeSouth: true }));

/** y=100m に沿って東西に走る道路帯（半幅 = 車道 6.5 + 歩道 2.5 + 余白 1） */
const eastWestCorridor: RoadCorridor = {
  kind: 'band',
  sourceId: 'road',
  pts: [
    [20, 100],
    [180, 100],
  ],
  halfWidth: 10,
};

/**
 * 決定論的な疑似乱数
 * @param seed シード
 * @returns [0,1) の乱数関数
 */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/**
 * メッシュを上から見た高さラスタ（チャンク全体）
 * @param verts 地形メッシュ
 * @returns ラスタ
 */
function rasterize(verts: Float32Array): HeightRaster {
  const r = new HeightRaster({ x0: 0, y0: 0, x1: 200, y1: 200 });
  r.addTriangles(verts);
  return r;
}

describe('地形表面（§3）', () => {
  it('道路帯が無ければ heightAt / evaluate は evaluateTerrainElevation と一致する', () => {
    const rand = rng(7);
    const project = terrainProject(() => ({
      z: Math.round(rand() * 60) / 10,
      slopeEast: rand() > 0.2,
      slopeSouth: rand() > 0.2,
    }));
    const surface = buildTerrainSurface({ cells: project.terrainCells, chunksX: 1 });
    for (let k = 0; k < 500; k++) {
      const x = rand() * 200;
      const y = rand() * 200;
      const ref = evaluateTerrainElevation(project.terrainCells, 1, x, y);
      expect(surface.heightAt(x, y)).toBeCloseTo(ref.z, 6);
      const ev = surface.evaluate(x, y);
      expect(ev.z).toBeCloseTo(ref.z, 6);
      expect(ev.slopeRadians).toBeCloseTo(ref.slopeRadians, 6);
      expect(ev.isCliffEdge).toBe(ref.isCliffEdge);
    }
  });

  it('meshHeightAt は地形メッシュの上面と一致する', () => {
    const project = terrainProject((i, j) => ({ z: i === 4 && j === 4 ? 3 : 0, slopeEast: true, slopeSouth: true }));
    const surface = buildTerrainSurface({ cells: project.terrainCells, chunksX: 1 });
    const raster = rasterize(buildTerrainChunkMeshVertices(project, 0, 0, surface));
    const rand = rng(3);
    for (let k = 0; k < 300; k++) {
      const x = 60 + rand() * 80;
      const y = 60 + rand() * 80;
      // ラスタはセル中心でサンプルするため、同じ点で比較する
      const cx = Math.floor(x / 0.25) * 0.25 + 0.125;
      const cy = Math.floor(y / 0.25) * 0.25 + 0.125;
      expect(surface.meshHeightAt(cx, cy)).toBeCloseTo(raster.topAt(cx, cy), 4);
    }
  });
});

describe('地形メッシュ（§4）', () => {
  it('平面のセルは 2 三角形にまとめる（平坦なチャンク = 64 セル × 2 = 128 三角形、スカートは無い）', () => {
    expect(TERRAIN_SUBDIVISIONS).toBe(4);
    const verts = buildTerrainChunkMeshVertices(
      terrainProject(() => ({ z: 0, slopeEast: true, slopeSouth: true })),
      0,
      0,
    );
    expect(verts.length / 9).toBe(64 * 2);
  });

  it('一様な坂（ねじれ 0）のセルも 2 三角形、ねじれのあるセルだけサブ格子 4×4 × 2 = 32 三角形に分ける', () => {
    const ramp = buildTerrainChunkMeshVertices(
      terrainProject((i) => ({ z: i * 1.5, slopeEast: true, slopeSouth: true })),
      0,
      0,
    );
    expect(ramp.length / 9).toBe(64 * 2);
    // 格子点 (4,4) を持ち上げると、その点を角に持つ 4 セルだけがねじれる
    const peak = buildTerrainChunkMeshVertices(
      terrainProject((i, j) => ({ z: i === 4 && j === 4 ? 3 : 0, slopeEast: true, slopeSouth: true })),
      0,
      0,
    );
    expect(peak.length / 9).toBe(60 * 2 + 4 * TERRAIN_SUBDIVISIONS * TERRAIN_SUBDIVISIONS * 2);
  });

  it('スロープ化区画を含むセルはまとめずにサブ格子で分ける', () => {
    const project = cliffProject(3);
    const flat = buildTerrainChunkMeshVertices(project, 0, 0);
    const surface = buildTerrainSurface({ cells: project.terrainCells, chunksX: 1, corridors: [eastWestCorridor] });
    const ramped = buildTerrainChunkMeshVertices(project, 0, 0, surface);
    expect(ramped.length).toBeGreaterThan(flat.length + 2 * 30 * 9);
  });

  it('1 タイル 3m 持ち上げ（ねじれ τ=3m）でも地形メッシュと双線形の差は τ/64 以内', () => {
    const project = terrainProject((i, j) => ({ z: i === 4 && j === 4 ? 3 : 0, slopeEast: true, slopeSouth: true }));
    const raster = rasterize(buildTerrainChunkMeshVertices(project, 0, 0));
    let maxDiff = 0;
    for (let j = 0; j < raster.rows; j += 3) {
      for (let i = 0; i < raster.cols; i += 3) {
        const x = raster.cx(i);
        const y = raster.cy(j);
        maxDiff = Math.max(
          maxDiff,
          Math.abs(raster.topAt(x, y) - evaluateTerrainElevation(project.terrainCells, 1, x, y).z),
        );
      }
    }
    expect(maxDiff).toBeLessThanOrEqual(3 / 64 + 1e-3);
  });

  it('崖とスロープが混在するコーナーでも上から見た裂け目が無く、崖には斜度20度の法面スカートが立つ', () => {
    const project = terrainProject((i, j) => ({
      z: i >= 4 && j >= 4 ? 3 : 0,
      slopeEast: !(i === 3 && j >= 4),
      slopeSouth: true,
    }));
    const verts = buildTerrainChunkMeshVertices(project, 0, 0);
    const raster = rasterize(verts);
    let holes = 0;
    for (let k = 0; k < raster.count.length; k++) if (raster.count[k] === 0) holes++;
    expect(holes).toBe(0);
    // x=100m（崖上端）と低い側へ周囲1タイル分 (25m) 張り出した法面三角形がある
    const expectedRun = 25;
    let hasOneCellSlopeTri = false;
    for (let t = 0; t + 8 < verts.length; t += 9) {
      const xs = [verts[t], verts[t + 3], verts[t + 6]];
      const zs = [verts[t + 1], verts[t + 4], verts[t + 7]];
      if (
        Math.max(...xs) <= 100 + 1e-4 &&
        Math.min(...xs) >= 100 - expectedRun - 1e-4 &&
        Math.max(...zs) > 2.9 &&
        Math.min(...zs) < 0.1
      ) {
        if (Math.abs(Math.max(...xs) - Math.min(...xs) - expectedRun) < 0.1) {
          hasOneCellSlopeTri = true;
          break;
        }
      }
    }
    expect(hasOneCellSlopeTri).toBe(true);
  });

  it('崖法面は側面の隙間を閉じ、崖の上段と下段の高さを周囲1タイル分 (25m) の斜度で結ぶ', () => {
    const verts = buildTerrainChunkMeshVertices(cliffProject(3), 0, 0);
    const expectedRun = 25;
    let found = false;
    for (let t = 0; t + 8 < verts.length; t += 9) {
      const xs = [verts[t], verts[t + 3], verts[t + 6]];
      const zs = [verts[t + 1], verts[t + 4], verts[t + 7]];
      if (
        Math.abs(Math.max(...xs) - 100) < 1e-4 &&
        Math.abs(Math.min(...xs) - (100 - expectedRun)) < 1e-2 &&
        Math.max(...zs) > 0.1
      ) {
        expect(Math.min(...zs)).toBeCloseTo(0, 6);
        expect(Math.max(...zs)).toBeCloseTo(3, 6);
        found = true;
      }
    }
    expect(found).toBe(true);
  });

  it('標高27のセルでもスロープ有効時は4隅に隙間がなく、スロープ無効時は周囲1タイル分 (25m) で結ぶ', () => {
    const slope27 = terrainProject((i, j) => ({
      z: i === 4 && j === 4 ? 27 : 0,
      slopeNorth: true,
      slopeEast: true,
      slopeSouth: true,
      slopeWest: true,
    }));
    const vertsSlope = buildTerrainChunkMeshVertices(slope27, 0, 0);
    const rasterSlope = rasterize(vertsSlope);
    let holesSlope = 0;
    for (let k = 0; k < rasterSlope.count.length; k++) if (rasterSlope.count[k] === 0) holesSlope++;
    expect(holesSlope).toBe(0);

    const cliff27 = cliffProject(27);
    const vertsCliff = buildTerrainChunkMeshVertices(cliff27, 0, 0);
    const rasterCliff = rasterize(vertsCliff);
    let holesCliff = 0;
    for (let k = 0; k < rasterCliff.count.length; k++) if (rasterCliff.count[k] === 0) holesCliff++;
    expect(holesCliff).toBe(0);
  });

  it('slopeNorth / slopeWest により 4 方向独立して崖とスロープを設定できる', () => {
    const project = terrainProject((i, j) => ({
      z: i === 4 && j === 4 ? 3 : 0,
      slopeNorth: !(i === 4 && j === 4),
      slopeEast: true,
      slopeSouth: true,
      slopeWest: !(i === 4 && j === 4),
    }));
    const surface = buildTerrainSurface({ cells: project.terrainCells, chunksX: 1 });
    // 北・西は崖（スロープ無効）
    expect(surface.evaluate(90, 110).isCliffEdge).toBe(true);
    expect(surface.evaluate(110, 90).isCliffEdge).toBe(true);
    // (4,4) の東・南はスロープ有効
    expect(surface.evaluate(110, 110).isCliffEdge).toBe(false);
    expect(surface.heightAt(112.5, 112.5)).toBeGreaterThan(0.5);
  });
});

describe('地上道路が崖を横切る箇所のスロープ化（§5）', () => {
  it('道路帯の中だけ崖の上流セルが坂になり、外側は崖のまま', () => {
    const surface = buildTerrainSurface({
      cells: cliffProject(3).terrainCells,
      chunksX: 1,
      corridors: [eastWestCorridor],
    });
    // セル 3（x=75〜100）の u=0.6 で 0→3m の 60%
    expect(surface.heightAt(90, 100)).toBeCloseTo(1.8, 6);
    expect(surface.evaluate(90, 100).isCliffEdge).toBe(false);
    // 道路帯から十分離れた位置は崖のまま
    expect(surface.heightAt(90, 150)).toBeCloseTo(0, 6);
    expect(surface.evaluate(90, 150).isCliffEdge).toBe(true);
    // 崖の上段は道路帯の内外とも 3m
    expect(surface.heightAt(110, 100)).toBeCloseTo(3, 6);
  });

  it('スロープ化した区画は道路帯（半幅 + サブ区画の半対角線）をすべて含み、それより外は含まない', () => {
    const surface = buildTerrainSurface({
      cells: cliffProject(3).terrainCells,
      chunksX: 1,
      corridors: [eastWestCorridor],
    });
    const sub = 200 / (N * TERRAIN_SUBDIVISIONS);
    const reach = eastWestCorridor.halfWidth + (sub * Math.SQRT2) / 2;
    for (let sy = 0; sy < N * TERRAIN_SUBDIVISIONS; sy++) {
      const cy = (sy + 0.5) * sub;
      // セル 3 の列（x=75〜100）
      for (let sx = 3 * TERRAIN_SUBDIVISIONS; sx < 4 * TERRAIN_SUBDIVISIONS; sx++) {
        expect(surface.isRamp(sx, sy)).toBe(Math.abs(cy - 100) <= reach);
      }
    }
  });

  it('道路帯の両脇には擁壁スカートが立ち、上から見た裂け目は無い', () => {
    const project = cliffProject(3);
    const surface = buildTerrainSurface({ cells: project.terrainCells, chunksX: 1, corridors: [eastWestCorridor] });
    const verts = buildTerrainChunkMeshVertices(project, 0, 0, surface);
    const raster = rasterize(verts);
    let holes = 0;
    for (let k = 0; k < raster.count.length; k++) if (raster.count[k] === 0) holes++;
    expect(holes).toBe(0);
    // セル 3 の中で、x 方向に延びる斜度 20 度の擁壁法面が道路帯の北側と南側にある
    const slopeTris: number[][] = [];
    for (let t = 0; t + 8 < verts.length; t += 9) {
      const minX = Math.min(verts[t], verts[t + 3], verts[t + 6]);
      const maxX = Math.max(verts[t], verts[t + 3], verts[t + 6]);
      const dy =
        Math.max(verts[t + 2], verts[t + 5], verts[t + 8]) - Math.min(verts[t + 2], verts[t + 5], verts[t + 8]);
      const dz =
        Math.max(verts[t + 1], verts[t + 4], verts[t + 7]) - Math.min(verts[t + 1], verts[t + 4], verts[t + 7]);
      if (minX >= 75 - 1e-4 && maxX <= 100 + 1e-4 && dz > 0.2 && dy > 0.2 && dy < 10) {
        slopeTris.push(Array.from(verts.slice(t, t + 9)));
      }
    }
    expect(slopeTris.some((t) => t[2] < 100)).toBe(true);
    expect(slopeTris.some((t) => t[2] > 100)).toBe(true);
  });

  it('cliffRamps に横切った崖の位置と勾配を記録する（3m = 12%、6m = 24%）', () => {
    const r3 = buildTerrainSurface({
      cells: cliffProject(3).terrainCells,
      chunksX: 1,
      corridors: [eastWestCorridor],
    }).cliffRamps;
    expect(r3).toHaveLength(1);
    expect(r3[0]).toMatchObject({ cellX: 3, cellY: 4, side: 'east', sourceIds: ['road'] });
    expect(r3[0].x).toBeCloseTo(100, 6);
    expect(Math.abs(r3[0].y - 100)).toBeLessThanOrEqual(12.5);
    expect(r3[0].dropMeters).toBeCloseTo(3, 6);
    expect(r3[0].grade).toBeCloseTo(0.12, 6);
    const r6 = buildTerrainSurface({
      cells: cliffProject(6).terrainCells,
      chunksX: 1,
      corridors: [eastWestCorridor],
    }).cliffRamps;
    expect(r6[0].grade).toBeCloseTo(0.24, 6);
  });

  it('崖を横切らない道路帯（崖と平行で離れている）ではスロープ化を記録しない', () => {
    const corridor: RoadCorridor = {
      kind: 'band',
      sourceId: 'far',
      pts: [
        [30, 20],
        [30, 180],
      ],
      halfWidth: 10,
    };
    const surface = buildTerrainSurface({ cells: cliffProject(3).terrainCells, chunksX: 1, corridors: [corridor] });
    expect(surface.cliffRamps).toHaveLength(0);
    expect(surface.heightAt(30, 100)).toBeCloseTo(0, 6);
  });
});
