import { expect, it, vi } from 'vitest';
import { MapCollisionQuery } from '../../src/game-app/game/systems/collision/MapCollisionQuery';
import { TileType, type CityMapData } from '../../src/map/MapData';

/**
 * 歩行者の境界通過を計測する平地の判定器を作る
 * @param buildingBoxes 建物矩形（近くのタイルは高速判定の対象から外れる）
 * @returns 判定器
 */
function createQuery(buildingBoxes?: CityMapData['buildingBoxes']) {
  const map = {
    width: 64,
    height: 64,
    tileSize: 2,
    tiles: new Uint8Array(4096).fill(TileType.ROAD),
    slopeTiles: new Uint8Array(4096),
    baseElevations: new Uint8Array(4096),
    buildingBoxes,
  } as unknown as CityMapData;
  return new MapCollisionQuery(map, () => [], { terrain: null, random: vi.fn().mockReturnValue(0) });
}

/**
 * 1フレーム分の前方・移動判定を実行する。
 * @param query 衝突判定器
 * @param count 判定回数
 * @param z 高度判定を省く場合は未指定
 * @returns 遮蔽件数
 */
function sample(query: MapCollisionQuery, count: number, z?: number): number {
  let hits = 0;
  for (let i = 0; i < count; i++) {
    const x = 2 + (i % 60) * 2;
    const y = 2 + (i % 53) * 2;
    if (query.isPointBlocked(x + (i % 2), y + 1 - (i % 2), 0.45, z)) hits++;
  }
  return hits;
}

it('平地の境界では四隅の高度判定を異なるタイル数に抑える', () => {
  const query = createQuery();
  for (const z of [undefined, 0]) {
    for (const count of [320, 1280]) {
      sample(query, 50000, z);
      const times: number[] = [];
      let hits = 0;
      for (let frame = 0; frame < 300; frame++) {
        const start = performance.now();
        hits += sample(query, count, z);
        times.push(performance.now() - start);
      }
      times.sort((a, b) => a - b);
      const total = times.reduce((a, b) => a + b, 0);
      console.log(
        `[BOUNDARY] z=${z} n=${count} total=${total.toFixed(3)} avg=${(total / 300).toFixed(4)} p99=${times[296].toFixed(4)} max=${times[299].toFixed(4)} ms`,
      );
      expect(hits).toBe(0);
    }
  }
  const check = vi.spyOn(query, 'isTileBlockedForZ');
  expect(sample(query, 320, 0)).toBe(0);
  // 障害物の無い平地は、タイルごとの高度判定をせずに確定する
  expect(check).not.toHaveBeenCalled();
});

it('詳細判定が必要な境界でも、同じタイルの高度判定を繰り返さない', () => {
  // 足元より低い屋上で全域を覆い、遮られないまま全タイルを要検査にする
  const query = createQuery([{ minX: 0, maxX: 128, minY: 0, maxY: 128, topZ: -10 }]);
  const check = vi.spyOn(query, 'isTileBlockedForZ');
  expect(sample(query, 320, 0)).toBe(0);
  expect(check).toHaveBeenCalledTimes(640);
});
