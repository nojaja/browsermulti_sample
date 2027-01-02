import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { SoundWallPanel } from '../../../src/domain/road/deckFittings';
import { buildSoundWallsGroup } from '../../../src/map/roads/DeckFittingsMesh';

/** (10, 20) から (13, 24) へ、1m 上る長さ 5m の板 */
const WALL: SoundWallPanel = { x0: 10, y0: 20, z0: 5, x1: 13, y1: 24, z1: 6 };

/**
 * 頂点を、板の始点から見た「線に沿った距離・横の距離・高さ」にする
 * @param mesh メッシュ
 * @returns 頂点ごとの [沿った距離, 横の距離, 高さ]（1mm 単位に丸める）
 */
function localVertices(mesh: THREE.Mesh): number[][] {
  const pos = mesh.geometry.getAttribute('position');
  return Array.from({ length: pos.count }, (_, i) => {
    const [dx, dy] = [pos.getX(i) - WALL.x0, pos.getZ(i) - WALL.y0];
    return [dx * 0.6 + dy * 0.8, dy * 0.6 - dx * 0.8, pos.getY(i)].map((v) => Math.round(v * 1000) / 1000 + 0);
  });
}

/**
 * 頂点の範囲
 * @param vertices 頂点
 * @returns 成分ごとの [最小, 最大]
 */
function ranges(vertices: number[][]): number[][] {
  return [0, 1, 2].map((k) => [Math.min(...vertices.map((v) => v[k])), Math.max(...vertices.map((v) => v[k]))]);
}

describe('防音壁の形', () => {
  const group = buildSoundWallsGroup([WALL]) as THREE.Group;
  const [frames, panels] = group.children as THREE.Mesh[];

  it('支柱は板の始点の壁高欄の上に 2m、笠木は板の中央の高さの上端に、板の向きで置く', () => {
    const vertices = localVertices(frames);
    expect(vertices).toHaveLength(60);
    expect(ranges(vertices.slice(0, 30))).toEqual([
      [-0.07, 0.07],
      [-0.07, 0.07],
      [6, 8],
    ]);
    expect(ranges(vertices.slice(30))).toEqual([
      [0, 5],
      [-0.08, 0.08],
      [8.4, 8.5],
    ]);
  });

  it('透光板は路面の勾配に沿った平行四辺形にし、奥が見える半透明にする', () => {
    expect(localVertices(panels)).toEqual([
      [0, 0, 6],
      [5, 0, 7],
      [5, 0, 9],
      [0, 0, 6],
      [5, 0, 9],
      [0, 0, 8],
    ]);
    const { transparent, opacity, depthWrite, side } = panels.material as THREE.MeshLambertMaterial;
    expect({ transparent, opacity, depthWrite, side }).toEqual({
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });
});
