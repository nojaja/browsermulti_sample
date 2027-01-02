import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';

/** 地形メッシュの切り分けに使う部分だけの模擬 */
type MeshPart = Pick<TerrainSurface, 'subQuadCorners' | 'planeOver'>;

/**
 * どこも同じ高さの地形メッシュ（標本点の扱いだけを確かめるときは、十分に低くする）
 * @param z 高さ
 * @returns 切り分けに使う部分
 */
export function flatMeshPart(z: number): MeshPart {
  /**
   * サブ区画の四隅の高さ
   * @returns 四隅の高さ
   */
  const subQuadCorners = (): [number, number, number, number] => [z, z, z, z];
  /**
   * 範囲を覆う 1 枚の平面
   * @returns 水平な平面
   */
  const planeOver = (): { c: number; gx: number; gy: number } => ({ c: z, gx: 0, gy: 0 });
  return { subQuadCorners, planeOver };
}
