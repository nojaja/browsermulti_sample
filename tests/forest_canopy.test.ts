import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  buildCanopySurface,
  type ForestCrown,
  isForestRimTile,
  isForestTile,
  pushForestCrownsInBlock,
} from '../src/domain/placement/forestCanopy';
import { buildProceduralEnvironment } from '../src/domain/placement/proceduralStructures';
import { IN_SHADOW_BRIGHTNESS, type ShadowField } from '../src/domain/placement/projectedShadow';
import { type MapProject, PLACEMENT_BLOCKS_PER_CHUNK } from '../src/domain/schema/mapSchema';
import {
  buildForestCanopyMesh,
  createForestTextureData,
  FOREST_TEXTURE_SIZE,
  getForestMaterial,
} from '../src/map/ForestCanopyMesh';
import { detectCameraOcclusion } from '../src/map/SeeThroughShader';
import { gedge, gnode } from './helpers/roadGraphWorld';
import { buildParkTileRoles, createTestMapProject } from './helpers/testMapProject';

/**
 * 1 タイル分の樹冠
 * @param isClear 幹を置いてよい点か
 * @returns 樹冠
 */
function crownsInTile(isClear?: (x: number, y: number) => boolean): ForestCrown[] {
  const out: ForestCrown[] = [];
  const tile = { cx: 25, cy: 35, size: 10, seed: 7 };
  pushForestCrownsInBlock({ ...tile, isClear: vi.fn(isClear ?? (() => true)), groundAt: vi.fn(() => 2) }, true, out);
  return out;
}

/**
 * 公園のタイルだけを指定したマップ
 * @param keys 公園のタイル
 * @param forestParks 森にするか
 * @returns マップ
 */
function parkMap(keys: string[], forestParks?: boolean): MapProject {
  const project = createTestMapProject({ tileRoles: Object.fromEntries(keys.map((k) => [k, 'park'])) });
  return { ...project, spec: { ...project.spec, ...(forestParks ? { forestParks } : {}) } };
}

describe('森にするタイル（visual_update_daytime_tokyo_spec §7.2.2）', () => {
  const block = ['4,4', '5,4', '6,4', '4,5', '5,5', '6,5', '4,6', '5,6', '6,6', '10,4', '11,4'];

  it('隣の 4 タイルのうち 2 つ以上も公園・緑地のタイルだけを森にする', () => {
    const project = parkMap(block, true);
    expect(isForestTile(project, 5, 5)).toBe(true);
    expect(isForestTile(project, 4, 4)).toBe(true);
    expect(isForestTile(project, 10, 4)).toBe(false);
    expect(isForestTile(project, 7, 5)).toBe(false);
    expect(isForestRimTile(project, 5, 5)).toBe(false);
    expect(isForestRimTile(project, 4, 5)).toBe(true);
  });

  it('指定のないマップでは森にせず、これまでの木と草を置く', () => {
    const plain = buildProceduralEnvironment(parkMap(block));
    expect(isForestTile(parkMap(block), 5, 5)).toBe(false);
    expect(plain.forestCrowns).toBeUndefined();
    expect(plain.grassClumps.length).toBeGreaterThan(0);
    const forest = buildProceduralEnvironment(parkMap(block, true));
    expect(forest.forestCrowns).toHaveLength(9 * 4);
    // 並んでいない 2 タイルには、これまでどおり草が生える
    expect(forest.grassClumps.length).toBeLessThan(plain.grassClumps.length);
    expect(forest.grassClumps.every((g) => g.x >= 100)).toBe(true);
  });

  it('道路に掛かる公園・緑地は、森のマップでは舗装にせず緑のままにし、木は道路を避ける', () => {
    const road = createTestMapProject({
      chunksX: 1,
      chunksY: 1,
      nodes: [gnode('a', 0, 105), gnode('b', 200, 105)],
      edges: [gedge('ab', 'a', 'b')],
      tileRoles: buildParkTileRoles(1, 1),
    });
    const plain = buildProceduralEnvironment(road);
    const forest = buildProceduralEnvironment({ ...road, spec: { ...road.spec, forestParks: true } });
    expect(plain.plazaPads.length).toBeGreaterThan(0);
    expect(forest.plazaPads).toHaveLength(0);
    expect(forest.parkPads.length).toBeGreaterThan(plain.parkPads.length);
    expect(forest.forestCrowns?.every((c) => Math.abs(c.y - 105) > 5)).toBe(true);
    // 樹冠を置けない道路際は、暗い森の地面ではなく芝にする
    const grassAt = forest.grassClumps.map((g) => Math.abs(g.y - 105));
    expect(grassAt.length).toBeGreaterThan(0);
    expect(Math.max(...grassAt)).toBeLessThan(30);
  });
});

describe('樹冠', () => {
  it('1 タイルに 4 つを決定論的に並べ、置けない所は除く', () => {
    const crowns = crownsInTile();
    expect(crowns).toHaveLength(4);
    expect(crownsInTile()).toEqual(crowns);
    expect(new Set(crowns.map((c) => c.height)).size).toBe(4);
    for (const c of crowns) {
      expect(Math.max(Math.abs(c.x - 25), Math.abs(c.y - 35))).toBeLessThan(5);
      expect(c.z).toBe(2);
    }
    expect(crownsInTile((x) => x < 25)).toHaveLength(2);
  });

  it('面はタイルの中を隙間なく覆い、縁の点を下へ垂らす', () => {
    const crowns = crownsInTile();
    const { points, quads } = buildCanopySurface(crowns);
    const inside = points.filter((p) => Math.abs(p.x - 25) <= 3 && Math.abs(p.y - 35) <= 3);
    expect(inside.length).toBeGreaterThanOrEqual(9);
    expect(inside.every((p) => p.covered)).toBe(true);
    const highest = Math.max(...crowns.map((c) => c.z + c.height));
    expect(points.every((p) => p.z > 2 && p.z <= highest)).toBe(true);
    expect(points.some((p) => !p.covered)).toBe(true);
    // どの四角形にも、覆われた点が 1 つはある
    expect(quads.every((q) => q.some((i) => points[i].covered))).toBe(true);
    expect(new Set(points.map((p) => `${p.x},${p.y}`)).size).toBe(points.length);
  });
});

describe('森のメッシュ', () => {
  it('1 タイルあたり 90 三角形以下で、縁だけが透明になり、上を向く', () => {
    const project = parkMap(Object.keys(buildParkTileRoles(1, 1)), true);
    const crowns = buildProceduralEnvironment(project).forestCrowns ?? [];
    const mesh = buildForestCanopyMesh(crowns);
    if (!mesh) throw new Error('森がない');
    const triangles = (mesh.geometry.index?.count ?? 0) / 3;
    const tiles = PLACEMENT_BLOCKS_PER_CHUNK ** 2;
    expect(crowns.length).toBe(tiles * 4);
    expect(triangles / tiles).toBeLessThan(90);
    const color = mesh.geometry.getAttribute('color');
    expect(color.itemSize).toBe(4);
    const alphas = new Set(Array.from({ length: color.count }, (_, i) => color.getW(i)));
    expect(alphas).toEqual(new Set([0, 1]));
    expect(mesh.geometry.getAttribute('normal').getY(0)).toBeGreaterThan(0);
    expect(buildForestCanopyMesh([])).toBeNull();
  });

  it('建物の影の中では暗くし、下に入った自機の遮蔽物になる', () => {
    const crowns = crownsInTile();
    const allDark: ShadowField = { polygonCount: 1, isShadowedAt: vi.fn(() => true) };
    const [lit, dark] = [undefined, allDark].map((field) => buildForestCanopyMesh(crowns, field));
    if (!lit || !dark) throw new Error('森がない');
    const [a, b] = [lit, dark].map((m) => m.geometry.getAttribute('color').getX(0));
    expect(b).toBeCloseTo(a * IN_SHADOW_BRIGHTNESS, 5);
    lit.updateMatrixWorld();
    const head = new THREE.Vector3(25, 2.8, 35);
    expect(detectCameraOcclusion(new THREE.Vector3(25, 40, 45), head, lit)).toBe(true);
  });

  it('葉のテクスチャは端がつながり、頂点が不透明なら抜けない', () => {
    const data = createForestTextureData();
    const size = FOREST_TEXTURE_SIZE;
    const alphas = data.filter((_, i) => i % 4 === 3);
    expect(Math.min(...alphas)).toBeGreaterThan(getForestMaterial().alphaTest * 255);
    /**
     * 横に隣り合う画素の緑の差の平均
     * @param x0 左の列
     * @param x1 右の列
     * @returns 差
     */
    const step = (x0: number, x1: number): number =>
      Array.from({ length: size }, (_, y) =>
        Math.abs(data[(y * size + x0) * 4 + 1] - data[(y * size + x1) * 4 + 1]),
      ).reduce((a, b) => a + b, 0) / size;
    expect(step(size - 1, 0)).toBeLessThan(step(31, 32) * 2 + 4);
  });
});
