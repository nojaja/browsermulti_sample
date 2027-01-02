import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  type ForestCrown,
  isForestTile,
  splitForestRim,
  pushForestCrownsInBlock,
} from '../../../src/domain/placement/forestCanopy';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { IN_SHADOW_BRIGHTNESS, type ShadowField } from '../../../src/domain/placement/projectedShadow';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { buildParkTreeMesh, createTreeGeometry, TREE_CANOPY_LAYERS } from '../../../src/map/environment/ParkTreeMesh';
import { splitEnvByChunk } from '../../../src/map/scene/ChunkEnvironment';
import { detectCameraOcclusion } from '../../../src/map/shaders/SeeThroughShader';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 1 タイル分の樹冠
 * @param isClear 幹を置いてよい点か
 * @returns 樹冠
 */
function crownsInTile(isClear?: (x: number, y: number) => boolean): ForestCrown[] {
  const out: ForestCrown[] = [];
  const tile = { cx: 25, cy: 35, size: 10, seed: 7 };
  pushForestCrownsInBlock({ ...tile, isClear: vi.fn(isClear ?? (() => true)), groundAt: vi.fn(() => 2) }, out);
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
  });

  it('指定のないマップでは森にせず、これまでの木と草を置く', () => {
    const plain = buildProceduralEnvironment(parkMap(block));
    expect(isForestTile(parkMap(block), 5, 5)).toBe(false);
    expect(plain.forestCrowns).toBeUndefined();
    expect(plain.grassClumps.length).toBeGreaterThan(0);
    const forest = buildProceduralEnvironment(parkMap(block, true));
    // 縁は広場へなだらかに丸まるので、縁の木は減るが、中央の 1 タイルの 4 本は必ず残る
    const crowns = forest.forestCrowns ?? [];
    expect(crowns.length).toBeGreaterThan(9 * 2);
    expect(crowns.length).toBeLessThan(9 * 4);
    expect(crowns.filter((c) => Math.floor(c.x / 10) === 5 && Math.floor(c.y / 10) === 5)).toHaveLength(4);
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
});

describe('森の縁と内側', () => {
  it('周りの 8 タイルに木のない所がある木だけを縁とする', () => {
    const crown = crownsInTile()[0];
    const block = [5, 15, 25, 35].flatMap((x) => [5, 15, 25].map((y) => ({ ...crown, x, y })));
    const { rim, inner } = splitForestRim(block);
    expect(inner.map((c) => [c.x, c.y])).toEqual([
      [15, 15],
      [25, 15],
    ]);
    expect(rim).toHaveLength(10);
    // 森の中の 1 タイルに木を置けなければ、それに面する木も縁になる
    const holed = splitForestRim(block.filter((c) => c.x !== 35 || c.y !== 5));
    expect(holed.inner.map((c) => [c.x, c.y])).toEqual([[15, 15]]);
    expect(splitForestRim([])).toEqual({ rim: [], inner: [] });
  });

  it('チャンクへは木を漏らさず振り分け、縁はチャンクの中の木だけで決める', () => {
    // チャンクの境（x = 200）をまたぐ 6×3 タイルに 1 本ずつ
    const crowns = [5, 15, 25].flatMap((y) =>
      [175, 185, 195, 205, 215, 225].map((x): ForestCrown => ({ ...crownsInTile()[0], x, y })),
    );
    const env = {
      ...buildProceduralEnvironment(createTestMapProject({ chunksX: 2, chunksY: 1 })),
      forestCrowns: crowns,
    };
    const buckets = splitEnvByChunk(env);
    const split = ['0,0', '1,0'].map((key) => {
      const { forestRim, forestInner } = buckets.get(key)!;
      return { rim: forestRim.length, inner: forestInner.map((c) => [c.x, c.y]) };
    });
    expect(split).toEqual([
      { rim: 8, inner: [[185, 15]] },
      { rim: 8, inner: [[215, 15]] },
    ]);
  });

  it('内側の木は幹を省き、樹冠の形は変えない', () => {
    const [full, bare] = [createTreeGeometry(), createTreeGeometry(false)];
    const count = bare.getAttribute('position').count;
    expect(count).toBe(TREE_CANOPY_LAYERS * 4);
    expect(bare.drawRange).toEqual({ start: 0, count: TREE_CANOPY_LAYERS * 6 });
    for (const name of ['position', 'uv', 'color', 'aShellT']) {
      const [a, b] = [full, bare].map((g) => g.getAttribute(name));
      expect(Array.from(b.array)).toEqual(Array.from(a.array).slice(-b.array.length));
    }
    const mesh = buildParkTreeMesh(crownsInTile(), { value: 0 }, undefined, false);
    expect(mesh?.geometry.getAttribute('position').count).toBe(count);
  });
});

describe('森の木の描画', () => {
  const wind = { value: 3 };
  /**
   * 森の木 1 本
   * @param x X
   * @param shade 明るさ
   * @returns 樹冠
   */
  const crownAt = (x: number, shade: number): ForestCrown => ({ ...crownsInTile()[0], x, shade });
  /**
   * 木の色の緑
   * @param mesh 木のメッシュ
   * @param index 番号
   * @returns 緑
   */
  const greenOf = (mesh: THREE.InstancedMesh, index: number): number => {
    const color = new THREE.Color();
    mesh.getColorAt(index, color);
    return color.g;
  };

  it('隣の木と樹冠が重なる大きさにし、明るさは木ごとに変える', () => {
    const crowns = crownsInTile();
    for (const c of crowns) {
      // 5m 間隔の木どうしが触れる大きさ
      expect(c.canopyRadius).toBeGreaterThan(2.5);
      expect(c.shade).toBeGreaterThan(0.5);
      expect(c.shade).toBeLessThanOrEqual(1);
    }
    expect(new Set(crowns.map((c) => c.shade)).size).toBe(4);
  });

  it('街路樹と同じ形と材質で描き、明るさと建物の影を色に掛ける', () => {
    const field: ShadowField = { polygonCount: 1, isShadowedAt: vi.fn((x: number) => x > 50) };
    const trees = [crownAt(10, 1), crownAt(20, 0.7), crownAt(60, 1)];
    const mesh = buildParkTreeMesh(trees, wind, field);
    if (!mesh) throw new Error('木がない');
    expect(greenOf(mesh, 1)).toBeCloseTo(greenOf(mesh, 0) * 0.7, 5);
    expect(greenOf(mesh, 2)).toBeCloseTo(greenOf(mesh, 0) * IN_SHADOW_BRIGHTNESS, 5);
  });

  it('カメラから遠いまとまりは断面 4 枚で描き、近づけば 8 枚に戻す', () => {
    const camera = new THREE.PerspectiveCamera();
    for (const [withTrunk, trunk] of [
      [true, 12],
      [false, 0],
    ] as const) {
      const mesh = buildParkTreeMesh(crownsInTile(), wind, undefined, withTrunk);
      if (!mesh) throw new Error('木がない');
      /**
       * その高さのカメラで描く直前の、描く範囲
       * @param height カメラの高さ
       * @returns 描く範囲
       */
      const rangeAt = (height: number): { start: number; count: number } => {
        camera.position.set(25, height, 35);
        camera.updateMatrixWorld();
        mesh.onBeforeRender(null as never, null as never, camera, mesh.geometry, null as never, null as never);
        return { ...mesh.geometry.drawRange };
      };
      const near = { start: 0, count: 48 + trunk };
      expect(rangeAt(50)).toEqual(near);
      expect(rangeAt(120)).toEqual({ start: 48 + trunk, count: 24 + trunk });
      expect(rangeAt(26)).toEqual(near);
    }
  });

  it('下に入った自機の遮蔽物になる', () => {
    const mesh = buildParkTreeMesh(crownsInTile(), wind);
    if (!mesh) throw new Error('木がない');
    mesh.updateMatrixWorld();
    const { x, y } = crownsInTile()[0];
    expect(detectCameraOcclusion(new THREE.Vector3(x, 40, y), new THREE.Vector3(x, 2.8, y), mesh)).toBe(true);
  });
});
