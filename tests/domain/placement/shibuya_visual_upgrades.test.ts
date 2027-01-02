/**
 * 渋谷マップ雰囲気改善（優先度1〜5）の決定論性・不変条件・再発防止テスト
 *
 * - 壁面大型 LED ビジョン・縦長袖看板（buildingSignage）
 * - 鉄道高架橋の門型架線柱・架線ビーム（viaductCatenary）
 * - 大通り沿いの白い防護柵（planGuardrails）※街路樹は既存実装を使用
 * - 再発防止: applyRoadDetail の二重適用ガードと、建物壁/屋上マテリアルの完全分離
 */

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { planBuildingSignage, SIGNAGE_WALL_OFFSET } from '../../../src/domain/placement/buildingSignage';
import { FOOTPRINT_AO_INNER_ALPHA, FOOTPRINT_AO_WIDTH } from '../../../src/domain/placement/footprintAo';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';
import { emitRooftopItem, type RoofTriangles } from '../../../src/domain/placement/rooftopMesh';
import type { RooftopPlan } from '../../../src/domain/placement/rooftopPlan';
import { planGuardrails } from '../../../src/domain/placement/streetFurniture';
import type { StreetLightPlacement } from '../../../src/domain/placement/streetLights';
import { buildViaductCatenaryVertices } from '../../../src/domain/road/viaductCatenary';
import { UNDER_VIADUCT_BRIGHTNESS } from '../../../src/domain/road/viaductShade';
import { buildBuildingSignageMesh } from '../../../src/map/buildings/BuildingSignageMesh';
import { buildProceduralBuildingsMesh, buildProceduralRoofsMesh } from '../../../src/map/geometry/ProceduralMeshBuilder';
import { WORLD_SHADOW_OPACITY } from '../../../src/map/lighting/WorldShadowBuilder';
import { applyRoadDetail } from '../../../src/map/shaders/RoadDetailShader';

/**
 * テスト用の商業ビル記述子を生成する
 * @param x 中心 X [m]
 * @param y 中心 Y [m]
 * @returns 商業ビル記述子
 */
function sampleCommercialBuilding(x: number, y: number): ProceduralBuildingDescriptor {
  return {
    kind: 'commercial_building',
    footprintShape: 'box',
    cx: 1,
    cy: 2,
    bx: 0,
    by: 0,
    x,
    y,
    w: 20,
    d: 16,
    baseZ: 0,
    facingRad: 0,
    colorHex: 0xd1d5db,
    roofShape: 'flat_parapet',
    roofHeight: 0.6,
    roofColorHex: 0x9ca3af,
    layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 0, height: 28, repeatY: 4, insetMeters: 0 }],
    collisionParts: [{ x, y, w: 20, d: 16 }],
  };
}

/**
 * 文字列内に部分文字列が出現する回数を返す
 * @param haystack 検索対象文字列
 * @param needle 検索する部分文字列
 * @returns 出現回数
 */
function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

describe('Shibuya visual upgrades', () => {
  it('planBuildingSignage は同一入力に対して決定論的に同じ壁面看板を生成し、壁からオフセットされる', () => {
    const buildings = [
      sampleCommercialBuilding(320, 400),
      sampleCommercialBuilding(350, 400),
      sampleCommercialBuilding(380, 400),
      sampleCommercialBuilding(410, 400),
    ];
    const surfaces = {
      /**
       * 車道判定スタブ
       * @returns 常に false
       */
      isRoad: () => false,
      /**
       * 歩道判定スタブ
       * @returns 常に true
       */
      isSidewalk: () => true,
    };
    const first = planBuildingSignage(buildings, surfaces);
    const second = planBuildingSignage(buildings, surfaces);

    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThan(0);
    for (const s of first) {
      expect(s.zTop).toBeGreaterThan(s.zBottom);
      expect(s.width).toBeGreaterThan(0);
      expect(SIGNAGE_WALL_OFFSET).toBeGreaterThan(0);
    }
  });

  it('buildViaductCatenaryVertices は高架床版に沿って門型架線柱・架線の三角形頂点を生成する', () => {
    const deck = {
      left: [
        [300, 390, 12],
        [340, 390, 12],
        [380, 390, 12],
      ] as Array<[number, number, number]>,
      right: [
        [300, 402, 12],
        [340, 402, 12],
        [380, 402, 12],
      ] as Array<[number, number, number]>,
    };
    const verts = buildViaductCatenaryVertices([{ ...deck, rail: true }]);
    expect(verts.length).toBeGreaterThan(0);
    expect(verts.length % 9).toBe(0);
  });

  it('buildViaductCatenaryVertices は鉄道以外（道路の高架・取付道路）の床版には架線を張らない', () => {
    const deck = {
      left: [
        [300, 390, 12],
        [380, 390, 12],
      ] as Array<[number, number, number]>,
      right: [
        [300, 402, 12],
        [380, 402, 12],
      ] as Array<[number, number, number]>,
    };
    expect(buildViaductCatenaryVertices([deck]).length).toBe(0);
    expect(buildViaductCatenaryVertices([{ ...deck, rail: false }]).length).toBe(0);
  });

  it('planGuardrails は街灯配置から決定論的にガードレールのみを生成する（街路樹は既存実装を使用）', () => {
    const lights: StreetLightPlacement[] = Array.from({ length: 12 }, (_, i) => ({
      edgeId: `e${i}`,
      side: i % 2 === 0 ? 'left' : 'right',
      along: i * 16,
      x: 300 + i * 16,
      y: 410,
      z: 0,
      angle: -Math.PI / 2,
      height: 5.6,
      headX: 300 + i * 16,
      headY: 408.5,
    }));
    const first = planGuardrails(lights, () => 0);
    const second = planGuardrails(lights, () => 0);
    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThan(0);
  });

  it('影・接地AO・高架下の明るさパラメータが改善基準を満たす', () => {
    expect(WORLD_SHADOW_OPACITY).toBeGreaterThanOrEqual(0.4);
    expect(FOOTPRINT_AO_WIDTH).toBeGreaterThanOrEqual(2.8);
    expect(FOOTPRINT_AO_INNER_ALPHA).toBeGreaterThanOrEqual(0.6);
    expect(UNDER_VIADUCT_BRIGHTNESS).toBeLessThanOrEqual(0.62);
  });

  it('再発防止: applyRoadDetail を同じマテリアルへ複数回呼んでも GLSL 宣言が重複しない', () => {
    const mat = new THREE.MeshLambertMaterial();
    applyRoadDetail(mat, { grain: true, mottle: true, sparkle: false });
    applyRoadDetail(mat, { grain: true, mottle: true, sparkle: false });
    applyRoadDetail(mat, { grain: true, mottle: true, sparkle: false });

    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: '#include <project_vertex>',
      fragmentShader: '#include <color_fragment>\n#include <emissivemap_fragment>',
    };
    mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);

    expect(countOccurrences(shader.vertexShader, 'varying vec2 vRoadUv;')).toBe(1);
    expect(countOccurrences(shader.fragmentShader, 'uniform sampler2D uRoadDetail;')).toBe(1);
    expect(countOccurrences(shader.fragmentShader, 'float roadGrain =')).toBe(1);
  });

  it('再発防止: 建物壁マテリアルと屋上マテリアルは別インスタンスで相互汚染しない', () => {
    const tex = new THREE.Texture();
    const buildings = [sampleCommercialBuilding(320, 400)];
    const wallMesh = buildProceduralBuildingsMesh(buildings, null, tex);
    const roofMeshA = buildProceduralRoofsMesh(buildings, null, tex);
    const roofMeshB = buildProceduralRoofsMesh(buildings, null, tex);

    expect(wallMesh).not.toBeNull();
    expect(roofMeshA).not.toBeNull();
    expect(roofMeshB).not.toBeNull();

    const wallMat = wallMesh!.material as THREE.Material;
    const roofMatA = roofMeshA!.material as THREE.Material;
    const roofMatB = roofMeshB!.material as THREE.Material;

    expect(wallMat).not.toBe(roofMatA);
    expect(roofMatA).toBe(roofMatB);
    expect(wallMat.customProgramCacheKey()).toContain('windowGlow');
    expect(wallMat.customProgramCacheKey()).not.toContain('road-detail');
    expect(roofMatA.customProgramCacheKey()).toContain('road-detail');
    expect(roofMatA.customProgramCacheKey()).not.toContain('windowGlow');
  });

  it('突き出し袖看板は両面多段ボックスとして生成され、8色バリエーションと多層帯看板を含む', () => {
    const buildings = [sampleCommercialBuilding(320, 400), sampleCommercialBuilding(350, 400)];
    const surfaces = {
      /**
       * 車道判定スタブ
       * @returns 常に false
       */
      isRoad: () => false,
      /**
       * 歩道判定スタブ
       * @returns 常に true
       */
      isSidewalk: () => true,
    };
    const signs = planBuildingSignage(buildings, surfaces);
    const projecting = signs.filter((s) => s.kind === 'vertical_sign' && s.projecting);
    expect(projecting.length).toBeGreaterThan(0);
    for (const s of projecting) {
      expect(s.depth).toBeGreaterThan(0);
      expect(s.variant).toBeGreaterThanOrEqual(0);
      expect(s.variant).toBeLessThan(8);
    }
    const mesh = buildBuildingSignageMesh([projecting[0]]);
    expect(mesh).not.toBeNull();
    // 両面＋先端＋上下端の 5 面 × 6 頂点 = 30 頂点
    expect(mesh!.geometry.getAttribute('position').count).toBe(30);
    const banners = signs.filter((s) => s.kind === 'facade_banner');
    expect(banners.length).toBeGreaterThan(0);
  });

  it('屋上広告看板は RoofDetail kind=15 として記録される', () => {
    const out: RoofTriangles = { positions: [], colors: [], details: [] };
    const dummyPlan = {
      rings: [],
      items: [],
      z: 20,
      surface: 'concrete',
      surfaceColorHex: 0xbdbbb4,
    } as unknown as RooftopPlan;
    emitRooftopItem(
      { kind: 'billboard', x: 0, y: 0, w: 6, d: 2, z: 20, h: 5, ring: 0, facing: [0, 1], colorHex: 0x3b82f6 },
      dummyPlan,
      out,
    );
    expect(out.details).toContainEqual({ first: 0, count: 10, kind: 15 });
  });
});
