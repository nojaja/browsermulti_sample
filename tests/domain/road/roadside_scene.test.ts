import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { ProceduralEnvironmentResult } from '../../../src/domain/placement/proceduralStructures';
import type { GroundFootprint } from '../../../src/domain/road/groundFootprint';
import {
  WALL_GUARDRAIL_HEIGHT,
  type WallGuardrail,
  planWallGuardrails,
} from '../../../src/domain/road/network/WallGuardrails';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { EditorPreviewScene } from '../../../src/editor/EditorPreviewScene';
import { buildWallGuardrailMeshes } from '../../../src/map/roads/WallGuardrailMesh';
import { settlePlants } from '../../../src/map/V3RuntimeBridge';
import type { V3ChunkRenderEntry } from '../../../src/map/V3SceneBuilder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

/** 足元の高さ [m]・列の長さ [m] */
const FOOT = 5;
const LENGTH = 6.7;

/**
 * 東西にまっすぐな、北側（-Y）が高いガードレール
 * @returns ガードレール
 */
function straightRail(): WallGuardrail[] {
  return planWallGuardrails([{ p0: [0, 0], p1: [LENGTH, 0], z0: FOOT, z1: FOOT, n0: [0, -1], n1: [0, -1] }]);
}

/**
 * 名前の付いたメッシュの、ワールド座標での外接箱
 * @param name 名前
 * @returns 外接箱
 */
function boxOf(name: string): THREE.Box3 {
  const mesh = buildWallGuardrailMeshes(straightRail()).find((m) => m.name === name);
  if (!mesh) throw new Error(name);
  return new THREE.Box3().setFromObject(mesh);
}

describe('白いガードレールの形（標準図）', () => {
  it('ビームは高さ 35cm で、上端が足元から 75cm にある', () => {
    const beam = boxOf('wallGuardrailBeams');
    expect(beam.max.y).toBeCloseTo(FOOT + WALL_GUARDRAIL_HEIGHT, 4);
    expect(beam.max.y - beam.min.y).toBeCloseTo(0.35, 4);
    // 両端の袖ビームは、列の長さの中に収まる
    expect(beam.min.x).toBeCloseTo(0, 1);
    expect(beam.max.x).toBeCloseTo(LENGTH, 1);
  });

  it('支柱はビームの裏側（低い側）に、足元から立つ', () => {
    const posts = boxOf('wallGuardrailPosts');
    expect(posts.min.y).toBeCloseTo(FOOT, 4);
    // ビームは縁から 30cm 高い側（-Y = Three.js の -Z）へ入った所、支柱の中心はその 13cm 裏
    const beam = boxOf('wallGuardrailBeams');
    expect(posts.max.z).toBeCloseTo(-0.3 + 0.13 + 0.1143 / 2, 2);
    expect(beam.min.z).toBeLessThan(-0.3 - 0.07);
    expect(posts.min.z).toBeGreaterThan(beam.min.z);
  });

  it('反射板は両端の支柱の上だけに付ける', () => {
    const meshes = buildWallGuardrailMeshes(straightRail()) as THREE.InstancedMesh[];
    expect(meshes.map((m) => [m.name, m.count])).toEqual([
      ['wallGuardrailBeams', undefined],
      ['wallGuardrailPosts', 4],
      ['wallGuardrailReflectors', 2],
    ]);
    expect(boxOf('wallGuardrailReflectors').max.y).toBeGreaterThan(FOOT + WALL_GUARDRAIL_HEIGHT);
    expect(buildWallGuardrailMeshes([])).toEqual([]);
  });
});

describe('斜面に掛かる草と木', () => {
  it('道路・斜面の範囲では、その面の高さに置き直す', () => {
    const env = {
      grassClumps: [
        { x: 1, y: 0, z: 9 },
        { x: 5, y: 0, z: 9 },
      ],
      parkTrees: [{ x: 1, y: 0, z: 9 }],
    } as unknown as ProceduralEnvironmentResult;
    const footprint = { heightAt: vi.fn((x: number) => (x < 3 ? 7 : null)) } as unknown as GroundFootprint;
    settlePlants(env, footprint);
    expect(env.grassClumps.map((g) => g.z)).toEqual([7, 9]);
    expect(env.parkTrees?.map((t) => t.z)).toEqual([7]);
    settlePlants(env, undefined);
    expect(env.grassClumps.map((g) => g.z)).toEqual([7, 9]);
  });
});

describe('道路脇のチャンクごとの描画', () => {
  /** 斜面と擁壁の両方ができる、横に傾いた 3 チャンクの地形を通る道路 */
  const project: MapProject = createTestMapProject({
    chunksX: 3,
    chunksY: 1,
    tileRoles: buildParkTileRoles(3, 1),
    nodes: [gnode('W', 20, 100), gnode('E', 580, 100)],
    edges: [gedge('r', 'W', 'E')],
    /**
     * 南へ上る地形（西は緩く、東は急）
     * @param gx セルの列
     * @param gy セルの行
     * @returns 地形セル
     */
    configureCell: (gx, gy) => ({ z: gy * (gx < 12 ? 0.8 : 4), slopeEast: true, slopeSouth: true }),
  });

  /**
   * チャンクごとの、道路脇の部品の名前と頂点数
   * @param preview プレビュー
   * @returns チャンク → 部品
   */
  function partsOf(preview: EditorPreviewScene): Record<string, string[]> {
    const entries: V3ChunkRenderEntry[] = preview.group.userData.v3ChunkEntries ?? [];
    return Object.fromEntries(
      entries.map((e) => {
        const names: string[] = [];
        e.group.traverse((o) => {
          if (!/wallGuardrail|roadsideSlope|retainingWall/i.test(o.name)) return;
          names.push(`${o.name}:${(o as THREE.Mesh).geometry.getAttribute('position').count}`);
        });
        return [`${e.cx}`, names.sort()];
      }),
    );
  }

  it('チャンクを離れて戻っても、斜面・擁壁・ガードレールが同じように残る', async () => {
    const preview = new EditorPreviewScene({}, vi.fn(), { loadRadiusMeters: 100, unloadRadiusMeters: 100 });
    await preview.update(project, 500, 100);
    const first = partsOf(preview)['2'];
    expect(first.some((n) => n.startsWith('wallGuardrailBeams'))).toBe(true);
    await preview.update(project, 100, 100);
    const west = partsOf(preview);
    expect(Object.keys(west)).not.toContain('2');
    expect(west['0'].some((n) => n.startsWith('roadsideSlope'))).toBe(true);
    expect(west['0'].some((n) => n.startsWith('wallGuardrail'))).toBe(false);
    await preview.update(project, 500, 100);
    expect(partsOf(preview)['2']).toEqual(first);
  });
});
