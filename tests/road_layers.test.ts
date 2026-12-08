import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ROAD_BASE_COLOR_HEX } from '../domain/road/roadMarkings';
import {
  composeRoadLayerArrays,
  createRoadLayerMaterials,
  splitColoredTrianglesByChunk,
} from '../src/map/RoadSurfaceLayers';
import { readTestMapProject } from './helpers/testMaps';
import { sliceProjectToChunks } from './helpers/testMapProject';

/**
 * 三角形 1 枚（[x, 高さ, y] × 3）
 * @param x 中心 X
 * @param y 中心 Y
 * @returns 頂点列
 */
function tri(x: number, y: number): number[] {
  return [x, 0, y, x + 1, 0, y, x, 0, y + 1];
}

const desc = {
  decalVertices: new Float32Array(tri(10, 10)),
  markingVertices: new Float32Array([...tri(20, 20), ...tri(30, 30)]),
  tintVertices: new Float32Array(tri(40, 40)),
  tintColors: new Float32Array([0.1, 0.1, 0.1, 0.2, 0.2, 0.2, 0.3, 0.3, 0.3]),
  planterVertices: new Float32Array(tri(50, 50)),
  planterColors: new Float32Array([0, 0.5, 0, 0, 0.5, 0, 0, 0.5, 0]),
};

// visual_update_daytime_tokyo_spec §4.2〜§4.4
describe('composeRoadLayerArrays（白い標示・色付き層・植栽の結合）', () => {
  it('すべて無効（既定）なら従来の路面標示だけ・色付き層は空', () => {
    const out = composeRoadLayerArrays(desc, {});
    expect(Array.from(out.decalVertices)).toEqual(Array.from(desc.decalVertices));
    expect(out.tintVertices).toHaveLength(0);
    expect(out.tintColors).toHaveLength(0);
  });

  it('路面標示を有効にすると、白い標示は既存の路面標示へ・色付き層は色付きで結合する', () => {
    const out = composeRoadLayerArrays(desc, { markings: true });
    expect(out.decalVertices).toHaveLength(27);
    expect(out.tintVertices).toHaveLength(9);
    expect(Array.from(out.tintColors)).toEqual(Array.from(desc.tintColors));
  });

  it('植栽だけ有効なら、色付き層は植栽帯だけ', () => {
    const out = composeRoadLayerArrays(desc, { medianPlanting: true });
    expect(out.decalVertices).toHaveLength(9);
    expect(Array.from(out.tintVertices)).toEqual(Array.from(desc.planterVertices));
    expect(Array.from(out.tintColors)).toEqual(Array.from(desc.planterColors));
  });

  it('両方有効なら色付き層の後ろに植栽帯をつなぎ、頂点数と色数が一致する', () => {
    const out = composeRoadLayerArrays(desc, { markings: true, medianPlanting: true });
    expect(out.tintVertices).toHaveLength(18);
    expect(out.tintColors).toHaveLength(18);
    expect(out.tintColors[9 + 1]).toBeCloseTo(0.5, 6);
  });
});

describe('splitColoredTrianglesByChunk（位置と色を同じ三角形単位でチャンクへ）', () => {
  it('チャンクの境を越える三角形の色が位置と一緒に移る', () => {
    const verts = new Float32Array([...tri(10, 10), ...tri(250, 10)]);
    const colors = new Float32Array([1, 1, 1, 1, 1, 1, 1, 1, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
    const parts = splitColoredTrianglesByChunk(verts, colors);
    expect(parts).toHaveLength(2);
    const second = parts.find((p) => p.cx === 1);
    expect(second && Array.from(second.colors)).toEqual([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(second?.verts[0]).toBe(250);
  });
});

describe('createRoadLayerMaterials（車道・歩道・色付き層のマテリアル）', () => {
  it('車道の色はドメインと共有し、色付き層は頂点色', () => {
    const m = createRoadLayerMaterials(undefined);
    expect(m.road.color.getHex()).toBe(new THREE.Color(ROAD_BASE_COLOR_HEX).getHex());
    expect(m.tint.vertexColors).toBe(true);
  });

  it('路面ディテールが有効なら車道・歩道・色付き層の 3 つに同じ組み合わせで差し込む', () => {
    const m = createRoadLayerMaterials({ grain: true, mottle: true, sparkle: false });
    for (const mat of [m.road, m.sidewalk, m.tint]) expect(mat.customProgramCacheKey()).toContain('road-detail:g1m1s0');
    const off = createRoadLayerMaterials(undefined);
    for (const mat of [off.road, off.sidewalk, off.tint])
      expect(mat.customProgramCacheKey()).not.toContain('road-detail');
  });
});

describe('populateV3SceneGroup の路面（shibuya）', () => {
  it('路面標示・植栽を有効にすると、チャンクに色付き層（roadTint）が入り、車道に路面ディテールが入る', async () => {
    const { populateV3SceneGroup } = await import('../src/map/V3SceneBuilder');
    const project = sliceProjectToChunks(readTestMapProject('shibuya'), 1, 1, 2, 2);
    const group = new THREE.Group();
    await populateV3SceneGroup(
      group,
      project,
      { version: '1.0', items: {} },
      {
        includePickupMarkers: false,
        roadSurface: { detail: { grain: true, mottle: false, sparkle: false }, markings: true, medianPlanting: true },
      },
    );
    let tint = 0;
    let detailed = 0;
    group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (o.name === 'roadTint') tint += mesh.geometry.getAttribute('position').count;
      if (o.name === 'roadSurface' && (mesh.material as THREE.Material).customProgramCacheKey().includes('road-detail'))
        detailed++;
    });
    expect(tint).toBeGreaterThan(1000);
    expect(detailed).toBeGreaterThan(0);
  }, 120000);
});
