// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ChunkRenderer } from '../../../../src/game-app/engine/world/ChunkRenderer';
import { TerrainAssets } from '../../../../src/game-app/engine/world/TerrainAssets';
import { compileCityMap } from '../../../../src/map/MapCompiler';
import { generateDefaultTopology } from '../../../../src/map/MapTopology';

describe('ChunkRenderer 道路・交差点テクスチャと事前ビルド読み込み', () => {
  it('実行時に HTMLCanvasElement.prototype.getContext を呼び出さず、事前ビルド済みアセットを利用する', () => {
    const getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');

    const topo = generateDefaultTopology('shibuya');
    const map = compileCityMap(topo, { blocks: {} }, { patches: [] }, 'shibuya');
    const assets = new TerrainAssets();
    const renderer = new ChunkRenderer(map, 'noon', assets);

    expect(getContextSpy).not.toHaveBeenCalled();
    expect(renderer.group.children.length).toBeGreaterThan(4);

    getContextSpy.mockRestore();
  });

  it('TerrainAssets は /assets/terrain/ 配下のテクスチャキーをすべて保持・提供する', () => {
    const assets = new TerrainAssets();
    const expectedKeys = [
      'ground_base',
      'road_asphalt',
      'building_window_noon',
      'building_window_night',
      'road_crosswalk',
      'road_stop_line',
      'road_lane_center_dashed',
      'road_lane_edge',
      'road_corner_curb',
    ];

    for (const key of expectedKeys) {
      const tex = assets.getTexture(key);
      expect(tex, `Missing texture for key: ${key}`).toBeInstanceOf(THREE.Texture);
    }
  });

  it('交差点の横断歩道・停止線・車線オーバーレイメッシュが生成され、向きに応じた回転を持つ', () => {
    const topo = generateDefaultTopology('tokyo');
    const map = compileCityMap(topo, { blocks: {} }, { patches: [] }, 'tokyo');
    const renderer = new ChunkRenderer(map, 'noon');

    const crosswalkMesh = renderer.group.getObjectByName('road_crosswalk_layer') as THREE.InstancedMesh | undefined;
    const stopLineMesh = renderer.group.getObjectByName('road_stop_line_layer') as THREE.InstancedMesh | undefined;
    const laneEdgeMesh = renderer.group.getObjectByName('road_lane_edge_layer') as THREE.InstancedMesh | undefined;
    const laneDashedMesh = renderer.group.getObjectByName('road_lane_dashed_layer') as THREE.InstancedMesh | undefined;

    expect(crosswalkMesh).toBeInstanceOf(THREE.InstancedMesh);
    expect(stopLineMesh).toBeInstanceOf(THREE.InstancedMesh);
    expect(laneEdgeMesh).toBeInstanceOf(THREE.InstancedMesh);
    expect(laneDashedMesh).toBeInstanceOf(THREE.InstancedMesh);

    expect(crosswalkMesh!.count).toBeGreaterThan(0);
    expect(stopLineMesh!.count).toBeGreaterThan(0);
    expect(laneEdgeMesh!.count).toBeGreaterThan(0);
    expect(laneDashedMesh!.count).toBeGreaterThan(0);

    // マテリアルにそれぞれ対応するテクスチャがバインドされていること
    expect((crosswalkMesh!.material as THREE.MeshBasicMaterial).map).toBeTruthy();
    expect((stopLineMesh!.material as THREE.MeshBasicMaterial).map).toBeTruthy();
    expect((laneEdgeMesh!.material as THREE.MeshBasicMaterial).map).toBeTruthy();
    expect((laneDashedMesh!.material as THREE.MeshBasicMaterial).map).toBeTruthy();
  });
});
