import { describe, expect, it } from 'vitest';
import type { MapEdge, MapNode, MapProject } from '../../src/domain/schema/mapSchema';
import { buildElevatedNetworks } from '../../src/map/V3RuntimeBridge';

const TILE_METERS = 4;

/**
 * 経由点ノード生成
 * @param id ノード ID
 * @param x X (m)
 * @param y Y (m)
 * @param z 高さ (m)
 * @returns ノード
 */
function wp(id: string, x: number, y: number, z = 3): MapNode {
  return { id, x, y, z };
}

/**
 * 高架エッジ生成
 * @param from 始点 ID
 * @param to 終点 ID
 * @param kind エッジ種別
 * @returns viaduct エッジ
 */
function viaduct(from: string, to: string, kind: MapEdge['kind']): MapEdge {
  return {
    id: `${from}__${to}`,
    kind,
    from,
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'viaduct',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
  };
}

/**
 * ノード・エッジだけを持つテストプロジェクト
 * @param nodes ノード
 * @param edges エッジ
 * @returns MapProject
 */
function project(nodes: MapNode[], edges: MapEdge[]): MapProject {
  return {
    version: '3.0',
    spec: {
      id: 'elev',
      name: 'elev',
      description: '',
      chunksX: 1,
      chunksY: 1,
      seed: 1,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
    },
    nodes,
    edges,
    zoningAreas: [],
    terrainCells: [],
  };
}

/**
 * 路線 ID で高架ネットワークを引く
 * @param p プロジェクト
 * @returns 路線 ID からネットワークへの対応
 */
function networksById(p: MapProject) {
  return new Map(buildElevatedNetworks(p, TILE_METERS).map((n) => [n.id, n]));
}

describe('V3RuntimeBridge.buildElevatedNetworks: 旧 v2 形式から変換した経由点ノードから高架ネットワークを路線単位で復元する', () => {
  it('経由点は連番の数値順（文字列順ではない）に並び、座標はタイル単位へ変換される', () => {
    const p = project(
      [
        wp('jr_a_loop_wp_10', 400, 40),
        wp('jr_a_loop_wp_2', 80, 40),
        wp('jr_a_loop_wp_0', 0, 40),
        wp('jr_a_loop_wp_1', 40, 40),
      ],
      [viaduct('jr_a_loop_wp_0', 'jr_a_loop_wp_1', 'rail')],
    );
    expect(networksById(p).get('jr_a_loop')?.waypoints).toEqual([
      [0, 10],
      [10, 10],
      [20, 10],
      [100, 10],
    ]);
  });

  it('rail で ID が _loop で終わる路線は外周環状線、それ以外の rail は路線、road は首都高になる', () => {
    const p = project(
      [
        wp('jr_a_loop_wp_0', 0, 0),
        wp('jr_a_loop_wp_1', 40, 0),
        // 中央線: rail エッジは wp_0-wp_1 だけで、wp_2 は孤立していても鉄道として扱う
        wp('chuo_line_wp_0', 0, 80),
        wp('chuo_line_wp_1', 40, 80),
        wp('chuo_line_wp_2', 80, 80),
        // 首都高: ID が _loop で終わっても road なら首都高
        wp('shuto_c1_loop_wp_0', 0, 160),
        wp('shuto_c1_loop_wp_1', 40, 160),
      ],
      [
        viaduct('jr_a_loop_wp_0', 'jr_a_loop_wp_1', 'rail'),
        viaduct('chuo_line_wp_0', 'chuo_line_wp_1', 'rail'),
        viaduct('shuto_c1_loop_wp_0', 'shuto_c1_loop_wp_1', 'road'),
      ],
    );
    const nets = networksById(p);
    expect(nets.get('jr_a_loop')).toMatchObject({ type: 'railway_loop', isOuterBoundary: true });
    expect(nets.get('chuo_line')).toMatchObject({ type: 'railway_line', isOuterBoundary: false });
    expect(nets.get('shuto_c1_loop')).toMatchObject({ type: 'expressway_2l', isOuterBoundary: false });
  });

  it('2 点以上の路線だけを復元し、1 点の路線・路線 ID が空の経由点・通常ノードは対象外にする', () => {
    const p = project(
      [
        wp('short_wp_0', 0, 0),
        wp('short_wp_1', 40, 0),
        wp('lonely_wp_0', 0, 40),
        wp('_wp_0', 0, 80),
        wp('_wp_1', 40, 80),
        wp('ab', 0, 120),
        wp('ac', 40, 120),
      ],
      [],
    );
    expect([...networksById(p).keys()]).toEqual(['short']);
  });

  it('高架オフセットは先頭経由点の高さを 0.5m 段で丸め、最低 1 段とする', () => {
    const p = project(
      [wp('high_wp_0', 0, 0, 6), wp('high_wp_1', 40, 0, 0), wp('low_wp_0', 0, 40, 0), wp('low_wp_1', 40, 40, 6)],
      [],
    );
    const nets = networksById(p);
    expect(nets.get('high')?.elevationOffset).toBe(12);
    expect(nets.get('low')?.elevationOffset).toBe(1);
  });
});
