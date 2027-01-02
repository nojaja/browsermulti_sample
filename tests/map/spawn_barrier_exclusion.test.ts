import { describe, expect, it, vi } from 'vitest';
import { type CityMapData, TileType } from '../../src/map/MapTypes';
import { isSafeSpawnTile } from '../../src/map/V3RuntimeBridge';

/**
 * 全面歩道の 12x12 マップに柵の判定だけを付ける
 * @param blocks 立入禁止の範囲に触れるかの判定
 * @returns 合成マップ
 */
function mapWithBarriers(blocks: (x: number, y: number, radius: number) => boolean): CityMapData {
  const map: Partial<CityMapData> = {
    width: 12,
    height: 12,
    tileSize: 4,
    tiles: new Uint8Array(144).fill(TileType.SIDEWALK),
    barriers: { blocks, pushOut: vi.fn() } as unknown as CityMapData['barriers'],
  };
  return map as CityMapData;
}

describe('isSafeSpawnTile: 柵で囲まれた立入禁止の範囲', () => {
  it('タイル中心から 1 タイル幅の円が触れるなら不可、触れなければ可', () => {
    const blocks = vi.fn((x: number) => x < 24);
    const map = mapWithBarriers(blocks);
    expect(isSafeSpawnTile(map, 5, 7)).toBe(false);
    expect(blocks).toHaveBeenLastCalledWith(22, 30, 4);
    expect(isSafeSpawnTile(map, 6, 7)).toBe(true);
  });
});
