import { describe, expect, it } from 'vitest';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/** 4 車線相当の線路の道床の半幅 [m]（軌道 4 本 × 間隔 3.2m ÷ 2 + 余白 0.4m） */
const HALF = 6.8;

/**
 * 東と南へ直角に折れる線路（折れ点は (200, 200)）の形状
 * @param extra 線路の指定
 * @param south 南側の線の指定
 * @returns 道路網の形状
 */
function bentRail(extra: Partial<MapEdge> = {}, south: Partial<MapEdge> = {}) {
  return buildRoadNetworkGeometry(
    [gnode('J', 200, 200), gnode('E', 300, 200), gnode('S', 200, 320)],
    [gedge('e', 'J', 'E', { kind: 'rail', ...extra }), gedge('s', 'J', 'S', { kind: 'rail', ...extra, ...south })],
  );
}

/**
 * 折れ点を頂点に持つ道床の三角形
 * @param vertices 路面の頂点（x・高さ・y の並び）
 * @returns 残り 2 頂点の平面位置と高さ（1cm 単位）
 */
function trianglesAtJoint(vertices: Float32Array): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < vertices.length; i += 9) {
    const t = Array.from(vertices.slice(i, i + 9), (v) => Math.round(v * 100) / 100);
    if (t[0] === 200 && t[2] === 200) out.push([t[3], t[5], t[6], t[8], t[1], t[4], t[7]]);
  }
  return out;
}

describe('線路の折れ点の継ぎ目', () => {
  const corner = [200 - HALF, 200, 200, 200 - HALF];

  it('地上では、折れの外側に空く隙間を道床の三角形で埋める', () => {
    expect(trianglesAtJoint(bentRail().layer1RoadVertices)).toContainEqual([...corner, 0.05, 0.05, 0.05]);
  });

  it('高架では、同じ三角形に床版の裏面と外側の壁高欄を足す', () => {
    const { layer1RoadVertices, viaductBarriers, viaductStructureVertices } = bentRail({
      elevationMode: 'viaduct',
      viaductHeightMeters: 10,
    });
    expect(trianglesAtJoint(layer1RoadVertices)).toContainEqual([...corner, 10.05, 10.05, 10.05]);
    const [x0, y0, x1, y1] = corner;
    expect(viaductBarriers).toContainEqual({ x0, y0, x1, y1, zBottom: 10, zTop: 11 });
    // 床版は厚さ 0.8m。裏面は下向きなので頂点の回りが逆になる
    const bottoms = trianglesAtJoint(viaductStructureVertices);
    expect(bottoms).toContainEqual([x1, y1, x0, y0, 9.2, 9.2, 9.2]);
  });

  it('幅の違う線路は、それぞれの道床の端どうしをつなぐ', () => {
    const joints = trianglesAtJoint(bentRail({}, { roadProfile: 'R1_2L' }).layer1RoadVertices);
    // 2 車線相当の半幅は 3.6m
    expect(joints).toContainEqual([200 - 3.6, 200, 200, 200 - HALF, 0.05, 0.05, 0.05]);
  });

  it('まっすぐ続く線路と行き止まりには、継ぎ目を足さない', () => {
    const straight = buildRoadNetworkGeometry(
      [gnode('W', 100, 200), gnode('J', 200, 200), gnode('E', 300, 200)],
      [gedge('w', 'W', 'J', { kind: 'rail' }), gedge('e', 'J', 'E', { kind: 'rail' })],
    );
    expect(trianglesAtJoint(straight.layer1RoadVertices)).toEqual([]);
  });
});
