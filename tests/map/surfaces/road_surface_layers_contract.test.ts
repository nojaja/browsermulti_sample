import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SIDEWALK_BASE_COLOR_HEX } from '../../../src/domain/road/roadMarkings';
import { getRoadDetailTexture } from '../../../src/map/shaders/RoadDetailShader';
import {
  getRoadDecalMaterial,
  getRoadLineMaterial,
  ROAD_DECAL_HEX,
  ROAD_LINE_HEX,
} from '../../../src/map/surfaces/RoadMarkingMaterial';
import {
  createRoadLayerMaterials,
  markSidewalkEdges,
  splitColoredTrianglesByChunk,
} from '../../../src/map/surfaces/RoadSurfaceLayers';

/**
 * 区画線・路面標示マテリアルを最小のシェーダへ適用する
 * @param mat マテリアル
 * @returns 差し込み後のシェーダ
 */
function injectMarking(mat: THREE.Material): { vs: string; fs: string; uniforms: Record<string, { value: unknown }> } {
  const shader = {
    vertexShader: '#include <common>\n#include <project_vertex>',
    fragmentShader: '#include <common>\n#include <color_fragment>\n#include <map_fragment>',
    uniforms: {} as Record<string, { value: unknown }>,
  };
  mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return { vs: shader.vertexShader, fs: shader.fragmentShader, uniforms: shader.uniforms };
}

describe('区画線・路面標示マテリアルの設定とウェザリング', () => {
  it.each([
    ['区画線', getRoadLineMaterial, ROAD_LINE_HEX, -1, '0.360', 'line'],
    ['路面標示', getRoadDecalMaterial, ROAD_DECAL_HEX, -2, '0.480', 'decal'],
  ])('%s: 両面・勾配に依存しない深度補正・擦れ強度・キャッシュキー', (_label, get, hex, units, wear, tag) => {
    const mat = get();
    expect(mat.color.getHex()).toBe(new THREE.Color(hex).getHex());
    expect(mat.side).toBe(THREE.DoubleSide);
    expect(mat.polygonOffset).toBe(true);
    expect(mat.polygonOffsetFactor).toBe(0);
    expect(mat.polygonOffsetUnits).toBe(units);
    expect(mat.customProgramCacheKey()).toBe(`road-marking-wear:${tag}`);
    const { vs, fs, uniforms } = injectMarking(mat);
    expect(uniforms.uMarkRoadDetail.value).toBe(getRoadDetailTexture());
    expect(vs).toBe(
      'varying vec2 vMarkUv;\n#include <common>\n#include <project_vertex>\nvMarkUv = (modelMatrix * vec4(transformed, 1.0)).xz;',
    );
    expect(
      fs.startsWith(
        'uniform sampler2D uMarkRoadDetail;\nvarying vec2 vMarkUv;\n#include <common>\n#include <color_fragment>\n',
      ),
    ).toBe(true);
    expect(fs).toContain('// MARKING_WEATHERING: 骨材粒の透けとタイヤ走行による擦れ・かすれ');
    expect(fs).toContain(`float mWear = clamp(mScuff * ${wear}, 0.0, 0.56);`);
    expect(fs.endsWith('diffuseColor.rgb = mix(diffuseColor.rgb, mAsphalt, mWear);\n#include <map_fragment>')).toBe(
      true,
    );
  });
});

/**
 * 三角形 1 枚（[x, 高さ, y] × 3）
 * @param xs 3 頂点の X
 * @param ys 3 頂点の Y
 * @returns 頂点列
 */
function triXY(xs: [number, number, number], ys: [number, number, number]): number[] {
  return [xs[0], 1, ys[0], xs[1], 2, ys[1], xs[2], 3, ys[2]];
}

describe('splitColoredTrianglesByChunk の振り分け', () => {
  // 1 枚目: 重心 (≈100, 200) → チャンク (0, 1)。2 枚目: 重心 (≈450, 50) → (2, 0)
  const verts = new Float32Array([...triXY([90, 100, 110], [150, 150, 300]), ...triXY([440, 450, 460], [10, 20, 120])]);
  const colors = new Float32Array(Array.from({ length: 18 }, (_, i) => i / 100));

  it('3 頂点の重心でチャンクを決め、頂点と色を同じ順でそのまま移す', () => {
    const parts = splitColoredTrianglesByChunk(verts, colors);
    expect(parts.map((p) => [p.cx, p.cy])).toEqual([
      [0, 1],
      [2, 0],
    ]);
    expect(Array.from(parts[0].verts)).toEqual(Array.from(verts.slice(0, 9)));
    expect(Array.from(parts[1].verts)).toEqual(Array.from(verts.slice(9)));
    expect(Array.from(parts[1].colors)).toEqual(Array.from(colors.slice(9)));
  });

  it('同じチャンクの三角形は 1 つにまとめ、絞り込み集合のチャンクだけを返す', () => {
    const twice = new Float32Array([...verts.slice(0, 9), ...verts.slice(0, 9)]);
    const merged = splitColoredTrianglesByChunk(twice, new Float32Array(18));
    expect(merged).toHaveLength(1);
    expect(merged[0].verts).toHaveLength(18);
    const only = splitColoredTrianglesByChunk(verts, colors, new Set(['2,0']));
    expect(only.map((p) => [p.cx, p.cy])).toEqual([[2, 0]]);
  });

  it('負の座標はチャンク 0、末尾の不完全な三角形は無視する', () => {
    const v = new Float32Array([...triXY([-50, -40, -30], [-10, -20, -30]), 1, 2, 3, 4, 5, 6, 7, 8]);
    const parts = splitColoredTrianglesByChunk(v, new Float32Array(17));
    expect(parts.map((p) => [p.cx, p.cy, p.verts.length])).toEqual([[0, 0, 9]]);
  });
});

describe('歩道の縁石補間値（markSidewalkEdges）', () => {
  const detail = { grain: true, mottle: false, sparkle: false };

  it('車道と水平位置が mm 単位で一致する歩道の頂点だけ 1 にする（高さは見ない）', () => {
    // 歩道の (3, 2) は車道の (1, 2) と X だけ違い、(10.002, 3) は X と Y の mm 値を区切りなしでつなぐと (1, 23) と同じになる
    const road = new Float32Array([1, 0, 2, 5.0004, 0, 6, 9, 0, 9, 1, 0, 23]);
    const { sidewalk } = createRoadLayerMaterials(detail, road);
    const geo = new THREE.BufferGeometry();
    const walk = new Float32Array([1, 0.3, 2, 5, 0.2, 6, 9, 0, 8, 2, 0, 1, 3, 0, 2, 10.002, 0, 3]);
    markSidewalkEdges(geo, sidewalk, walk);
    const attr = geo.getAttribute('curbEdge');
    expect(Array.from(attr.array)).toEqual([1, 1, 0, 0, 0, 0]);
    expect(attr.itemSize).toBe(1);
  });

  it('車道頂点を渡さない・路面ディテールが無効なら属性を付けない', () => {
    const geo = new THREE.BufferGeometry();
    const noRoad = createRoadLayerMaterials(detail);
    markSidewalkEdges(geo, noRoad.sidewalk, new Float32Array([1, 0, 2]));
    const off = createRoadLayerMaterials(undefined, new Float32Array([1, 0, 2]));
    markSidewalkEdges(geo, off.sidewalk, new Float32Array([1, 0, 2]));
    expect(geo.getAttribute('curbEdge')).toBeUndefined();
  });
});

describe('createRoadLayerMaterials の材質設定', () => {
  it('歩道は点字ブロックを覆わない傾き非依存の深度補正、色付き層は頂点色・両面', () => {
    const { road, sidewalk, tint } = createRoadLayerMaterials(undefined);
    expect(road.side).toBe(THREE.DoubleSide);
    expect(sidewalk.color.getHex()).toBe(new THREE.Color(SIDEWALK_BASE_COLOR_HEX).getHex());
    expect(sidewalk.side).toBe(THREE.DoubleSide);
    expect(sidewalk.polygonOffset).toBe(true);
    expect(sidewalk.polygonOffsetFactor).toBe(0);
    expect(sidewalk.polygonOffsetUnits).toBe(-1);
    expect(tint.side).toBe(THREE.DoubleSide);
    expect(road.polygonOffset).toBe(false);
  });

  it('車道はアスファルト、歩道はタイル目地、色付き層は指定どおりで差し込む', () => {
    const { road, sidewalk, tint } = createRoadLayerMaterials({ grain: true, mottle: true, sparkle: true });
    expect(road.customProgramCacheKey().endsWith('|road-detail:g1m1s1t0:asphalt')).toBe(true);
    expect(sidewalk.customProgramCacheKey().endsWith('|road-detail:g1m1s1t1')).toBe(true);
    expect(tint.customProgramCacheKey().endsWith('|road-detail:g1m1s1t0')).toBe(true);
  });
});
