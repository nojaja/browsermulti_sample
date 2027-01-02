import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { ChunkRenderer } from '../../../../src/game-app/engine/world/ChunkRenderer';
import type { TerrainAssets } from '../../../../src/game-app/engine/world/TerrainAssets';
import { ROAD_ARROW_DOWN, ROAD_ARROW_LEFT, ROAD_ARROW_RIGHT, ROAD_ARROW_UP } from '../../../../src/map/MapData';
import {
  decompose,
  gridMap,
  type LayerOverrides,
  layer,
  type Placement,
  placements,
  render,
} from '../../../helpers/map/chunkGrid';

const EDGE = 'road_lane_edge_layer';
const DASHED = 'road_lane_dashed_layer';
const CURB = 'road_corner_curb_layer';
const CROSSWALK = 'road_crosswalk_layer';
const STOP = 'road_stop_line_layer';

/** 3×3 の空き地 */
const OPEN3 = ['...', '...', '...'];
/** 東西に1本の道路 */
const EW_ROAD = ['...', 'RRR', '...'];

/**
 * 指定レイヤーの配置一覧を得る（レイヤーが無ければ空配列）
 * @param rows 文字グリッド
 * @param name レイヤー名
 * @param layers タイル配列の上書き
 * @returns 配置一覧
 */
function placed(rows: string[], name: string, layers: LayerOverrides = {}): Placement[] {
  const mesh = layer(render(gridMap(rows, layers)).renderer, name);
  return mesh ? placements(mesh) : [];
}

/**
 * 配置を短く書くためのヘルパー
 * @param x X 座標
 * @param y 高さ
 * @param z Z 座標
 * @param quarter 90° 単位の Z 回転
 * @returns 配置
 */
function p(x: number, y: number, z: number, quarter: number): Placement {
  return { x, y, z, quarter };
}

/**
 * 路面マーキングレイヤーの共通設定を検証する
 * @param renderer レンダラー
 * @param assets 使用アセット
 * @param name レイヤー名
 * @param texKey テクスチャキー
 */
function expectMarkingLayer(renderer: ChunkRenderer, assets: TerrainAssets, name: string, texKey: string): void {
  const mesh = layer(renderer, name) as THREE.InstancedMesh;
  expect(mesh).toBeInstanceOf(THREE.InstancedMesh);
  expect(mesh.renderOrder).toBe(2);
  const geo = mesh.geometry as THREE.PlaneGeometry;
  expect([geo.parameters.width, geo.parameters.height]).toEqual([4, 4]);
  const mat = mesh.material as THREE.MeshBasicMaterial;
  expect(mat).toBeInstanceOf(THREE.MeshBasicMaterial);
  expect(mat.map).toBe(assets.getTexture(texKey));
  expect(mat.transparent).toBe(true);
  expect(mat.alphaTest).toBeCloseTo(0.1, 9);
  expect(mat.depthWrite).toBe(false);
  expect(mesh.instanceMatrix.version).toBe(1);
  for (let k = 0; k < mesh.count; k++) {
    const d = decompose(mesh, k);
    expect(d.rot.x).toBeCloseTo(-Math.PI / 2, 6);
    expect(d.rot.y).toBeCloseTo(0, 6);
    expect(d.scale.toArray().map((v) => Math.round(v * 1e6) / 1e6)).toEqual([1, 1, 1]);
  }
}

/**
 * 1行ぶんの値でタイル配列を作る
 * @param width 幅
 * @param rows 各行の値
 * @returns タイル配列
 */
function byRow(width: number, rows: number[]): number[] {
  return rows.flatMap((v) => Array<number>(width).fill(v));
}

describe('ChunkRenderer 路肩線と隅切り', () => {
  it('道路が途切れる辺に西・南・東・北の順で路肩線を置く', () => {
    const { renderer, assets } = render(gridMap(['...', '.R.', '...']));
    expectMarkingLayer(renderer, assets, EDGE, 'road_lane_edge');
    expect(placements(layer(renderer, EDGE) as THREE.InstancedMesh)).toEqual([
      p(6, 0.018, 6, 0),
      p(6, 0.018, 6, 1),
      p(6, 0.018, 6, 2),
      p(6, 0.018, 6, -1),
    ]);
    expect(layer(renderer, DASHED)).toBeUndefined();
    expect(layer(renderer, CURB)).toBeUndefined();
  });

  it('路肩線はタイル標高ぶん持ち上げる', () => {
    const edges = placed(['...', '.R.', '...'], EDGE, { baseElevations: [0, 0, 0, 0, 2, 0, 0, 0, 0] });
    expect(edges.map((e) => e.y)).toEqual([1.018, 1.018, 1.018, 1.018]);
  });

  it('十字路の中心で、斜めが道路でない角に隅切りを置く', () => {
    const { renderer, assets } = render(gridMap(['.R.', 'RRR', '.R.']));
    expectMarkingLayer(renderer, assets, CURB, 'road_corner_curb');
    expect(placements(layer(renderer, CURB) as THREE.InstancedMesh)).toEqual([
      p(6, 0.02, 6, 0),
      p(6, 0.02, 6, 1),
      p(6, 0.02, 6, 2),
      p(6, 0.02, 6, -1),
    ]);
    const y = 0.018;
    expect(placements(layer(renderer, EDGE) as THREE.InstancedMesh)).toEqual([
      p(6, y, 2, 0),
      p(6, y, 2, 2),
      p(6, y, 2, -1),
      p(2, y, 6, 0),
      p(2, y, 6, 1),
      p(2, y, 6, -1),
      p(10, y, 6, 1),
      p(10, y, 6, 2),
      p(10, y, 6, -1),
      p(6, y, 10, 0),
      p(6, y, 10, 1),
      p(6, y, 10, 2),
    ]);
    expect(layer(renderer, DASHED)).toBeUndefined();
  });

  it('斜めのタイルも道路なら、その角の隅切りは置かない', () => {
    expect(placed(['RR.', 'RRR', '.R.'], CURB)).toEqual([p(6, 0.02, 6, 1), p(6, 0.02, 6, 2), p(6, 0.02, 6, -1)]);
    expect(placed(['.R.', 'RRR', 'RR.'], CURB)).toEqual([p(6, 0.02, 6, 0), p(6, 0.02, 6, 2), p(6, 0.02, 6, -1)]);
    expect(placed(['.R.', 'RRR', '.RR'], CURB)).toEqual([p(6, 0.02, 6, 0), p(6, 0.02, 6, 1), p(6, 0.02, 6, -1)]);
    expect(placed(['.RR', 'RRR', '.R.'], CURB)).toEqual([p(6, 0.02, 6, 0), p(6, 0.02, 6, 1), p(6, 0.02, 6, 2)]);
  });

  it('マップ外は道路とみなさない（行の折り返し先のタイルを参照しない）', () => {
    const y = 0.018;
    expect(placed(['R.R', 'R..', '...'], EDGE)).toEqual([
      p(2, y, 2, 0),
      p(2, y, 2, 2),
      p(2, y, 2, -1),
      p(10, y, 2, 0),
      p(10, y, 2, 1),
      p(10, y, 2, 2),
      p(10, y, 2, -1),
      p(2, y, 6, 0),
      p(2, y, 6, 1),
      p(2, y, 6, 2),
    ]);
    expect(placed(['R.R', 'R..', '...'], CURB)).toEqual([]);
  });
});

describe('ChunkRenderer 車線破線', () => {
  it('1車線道路の中央に、東西は 90° 回して、南北はそのまま破線を置く', () => {
    const { renderer, assets } = render(gridMap(EW_ROAD));
    expectMarkingLayer(renderer, assets, DASHED, 'road_lane_center_dashed');
    expect(placements(layer(renderer, DASHED) as THREE.InstancedMesh)).toEqual([p(6, 0.019, 6, 1)]);
    expect(placed(['.R.', '.R.', '.R.'], DASHED)).toEqual([p(6, 0.019, 6, 0)]);
  });

  it('横断歩道や中央分離帯のあるタイルには破線を置かない', () => {
    const center = [0, 0, 0, 0, 1, 0, 0, 0, 0];
    expect(placed(EW_ROAD, DASHED, { crosswalks: center })).toEqual([]);
    expect(placed(EW_ROAD, DASHED, { medianTiles: center })).toEqual([]);
    expect(placed(EW_ROAD, DASHED, { medianTiles: undefined, crosswalks: undefined })).toEqual([p(6, 0.019, 6, 1)]);
  });

  it('東西2車線は、自タイルと南隣が東西向きの矢印なら境界（南へ半タイル）に破線を置く', () => {
    const rows = ['...', 'RRR', 'RRR', '...'];
    /**
     * 現在行・南隣行の矢印でタイル配列を作る
     * @param a 現在行の矢印
     * @param b 南隣行の矢印
     * @returns 矢印配列
     */
    const arrows = (a: number, b: number) => byRow(3, [0, a, b, 0]);
    const expected = [p(6, 0.019, 8, 1)];
    expect(placed(rows, DASHED, { roadArrows: arrows(ROAD_ARROW_RIGHT, ROAD_ARROW_LEFT) })).toEqual(expected);
    expect(placed(rows, DASHED, { roadArrows: arrows(ROAD_ARROW_LEFT, ROAD_ARROW_RIGHT) })).toEqual(expected);
    expect(
      placed(rows, DASHED, { roadArrows: arrows(ROAD_ARROW_RIGHT, ROAD_ARROW_LEFT), crosswalks: undefined }),
    ).toEqual(expected);
    expect(placed(rows, DASHED, { roadArrows: arrows(ROAD_ARROW_UP, ROAD_ARROW_LEFT) })).toEqual([]);
    expect(placed(rows, DASHED, { roadArrows: arrows(ROAD_ARROW_RIGHT, ROAD_ARROW_DOWN) })).toEqual([]);
    expect(placed(rows, DASHED, { roadArrows: arrows(ROAD_ARROW_RIGHT, 0) })).toEqual([]);
    expect(placed(rows, DASHED, { roadArrows: undefined })).toEqual([]);
  });

  it('隣の車線タイルが横断歩道なら境界の破線を置かない', () => {
    const rows = ['...', 'RRR', 'RRR', '...'];
    const roadArrows = byRow(3, [0, ROAD_ARROW_RIGHT, ROAD_ARROW_LEFT, 0]);
    const crosswalks = [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0];
    expect(placed(rows, DASHED, { roadArrows, crosswalks })).toEqual([]);
  });

  it('南北2車線は、自タイルと東隣が南北向きの矢印なら境界（東へ半タイル）に破線を置く', () => {
    const rows = ['.RR.', '.RR.', '.RR.'];
    /**
     * 2列目・3列目の矢印でタイル配列を作る
     * @param a 2列目の矢印
     * @param b 3列目（東隣）の矢印
     * @returns 矢印配列
     */
    const col = (a: number, b: number) => [0, a, b, 0, 0, a, b, 0, 0, a, b, 0];
    expect(placed(rows, DASHED, { roadArrows: col(ROAD_ARROW_UP, ROAD_ARROW_DOWN) })).toEqual([p(8, 0.019, 6, 0)]);
    expect(placed(rows, DASHED, { roadArrows: col(ROAD_ARROW_DOWN, ROAD_ARROW_UP) })).toEqual([p(8, 0.019, 6, 0)]);
    expect(placed(rows, DASHED, { roadArrows: col(ROAD_ARROW_RIGHT, ROAD_ARROW_UP) })).toEqual([]);
    expect(placed(rows, DASHED, { roadArrows: col(ROAD_ARROW_UP, ROAD_ARROW_LEFT) })).toEqual([]);
  });
});

describe('ChunkRenderer 横断歩道', () => {
  it('縦に連なる横断歩道は 90° 回し、横に連なるものは回さない', () => {
    const full = ['RRR', 'RRR', 'RRR'];
    const { renderer, assets } = render(gridMap(full, { crosswalks: [0, 1, 0, 0, 1, 0, 0, 1, 0] }));
    expectMarkingLayer(renderer, assets, CROSSWALK, 'road_crosswalk');
    expect(placements(layer(renderer, CROSSWALK) as THREE.InstancedMesh)).toEqual([
      p(6, 0.024, 2, 1),
      p(6, 0.024, 6, 1),
      p(6, 0.024, 10, 1),
    ]);
    expect(placed(full, CROSSWALK, { crosswalks: [0, 0, 0, 1, 1, 1, 0, 0, 0] })).toEqual([
      p(2, 0.024, 6, 0),
      p(6, 0.024, 6, 0),
      p(10, 0.024, 6, 0),
    ]);
  });

  it('単独の横断歩道は、東西が道路で北が道路でなければ 90° 回す', () => {
    const center = [0, 0, 0, 0, 1, 0, 0, 0, 0];
    expect(placed(EW_ROAD, CROSSWALK, { crosswalks: center })).toEqual([p(6, 0.024, 6, 1)]);
    expect(placed(['.R.', 'RRR', '...'], CROSSWALK, { crosswalks: center })).toEqual([p(6, 0.024, 6, 0)]);
    expect(placed(['...', '.RR', '...'], CROSSWALK, { crosswalks: center })).toEqual([p(6, 0.024, 6, 0)]);
    expect(placed(['...', 'RR.', '...'], CROSSWALK, { crosswalks: center })).toEqual([p(6, 0.024, 6, 0)]);
  });

  it('東隣だけに横断歩道が続く場合も横に連なるとみなす', () => {
    expect(placed(OPEN3, CROSSWALK, { crosswalks: [1, 0, 0, 1, 1, 0, 0, 0, 0] })).toEqual([
      p(2, 0.024, 2, 1),
      p(2, 0.024, 6, 0),
      p(6, 0.024, 6, 0),
    ]);
  });

  it('建物や分離帯の後に置くマーキングも、寝かせた等倍の板になる', () => {
    const { renderer, assets } = render(
      gridMap(['BR.', '...'], {
        heights: [3, 0, 0, 0, 0, 0],
        medianTiles: [0, 0, 1, 0, 0, 0],
        crosswalks: [0, 1, 0, 0, 0, 0],
      }),
    );
    expectMarkingLayer(renderer, assets, EDGE, 'road_lane_edge');
    expectMarkingLayer(renderer, assets, CROSSWALK, 'road_crosswalk');
  });

  it('マップ外は横断歩道とみなさない（行の折り返し先を参照しない）', () => {
    const crosswalks = [1, 0, 1, 1, 0, 1, 1, 0, 0];
    expect(placed(OPEN3, CROSSWALK, { crosswalks })).toEqual([
      p(2, 0.024, 2, 1),
      p(10, 0.024, 2, 1),
      p(2, 0.024, 6, 1),
      p(10, 0.024, 6, 1),
      p(2, 0.024, 10, 1),
    ]);
  });
});

describe('ChunkRenderer 停止線', () => {
  it('北側3タイルが道路なら北向き（180°）に南へずらし、そうでなければ北へずらす', () => {
    const stopLines = [0, 0, 0, 0, 1, 0, 0, 0, 0];
    const { renderer, assets } = render(gridMap(['RRR', '...', '...'], { stopLines }));
    expectMarkingLayer(renderer, assets, STOP, 'road_stop_line');
    expect(placements(layer(renderer, STOP) as THREE.InstancedMesh)).toEqual([p(6, 0.025, 7.12, 2)]);
    for (const north of ['.RR', 'R.R', 'RR.']) {
      expect(placed([north, '...', '...'], STOP, { stopLines })).toEqual([p(6, 0.025, 4.88, 0)]);
    }
  });

  it('縦に連なる横断歩道の間では、西側3タイルが道路なら西向きに東へずらし、そうでなければ西へずらす', () => {
    const stopLines = [0, 0, 0, 0, 1, 0, 0, 0, 0];
    const crosswalks = [0, 1, 0, 0, 0, 0, 0, 1, 0];
    expect(placed(['R..', 'R..', 'R..'], STOP, { stopLines, crosswalks })).toEqual([p(7.12, 0.025, 6, -1)]);
    for (const west of [
      ['...', 'R..', 'R..'],
      ['R..', '...', 'R..'],
      ['R..', 'R..', '...'],
    ]) {
      expect(placed(west, STOP, { stopLines, crosswalks })).toEqual([p(4.88, 0.025, 6, 1)]);
    }
  });

  it('横にも横断歩道が連なる場合は東西向きとみなさない', () => {
    const stopLines = [0, 0, 0, 0, 1, 0, 0, 0, 0];
    const crosswalks = [0, 1, 0, 1, 0, 0, 0, 1, 0];
    expect(placed(['RRR', '...', '...'], STOP, { stopLines, crosswalks })).toEqual([p(6, 0.025, 7.12, 2)]);
  });
});
