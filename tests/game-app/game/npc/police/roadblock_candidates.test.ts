import { expect, it } from 'vitest';
import { isRoadblockPedTile, resolveRoadblockPlacement } from '../../../../../src/game-app/game/npc/police/RoadblockPlacement';
import { ROAD_ARROW_RIGHT } from '../../../../../src/map/MapData';
import { gridMap } from '../../../../helpers/map/chunkGrid';

/**
 * 指定した行だけプレイヤーから見えるマップを用意する。
 * @param map テスト用の道路
 * @returns 視界に入る行を変更できる配置条件
 */
function placementWorld(map: ReturnType<typeof gridMap>) {
  return {
    map,
    visibleY: -1,
    /**
     * 指定した行以外を視界外とする。
     * @param _x 横位置
     * @param y 縦位置
     * @returns 視界外なら true
     */
    isOutsideAllPlayersVisibility(_x: number, y: number) {
      return y !== this.visibleY;
    },
  };
}

it('同じ距離の候補は探索順を保ち、全員の視界外にある道路だけを選ぶ', () => {
  const map = gridMap(['.....', '..R..', '.....', '..R..', '.....']);
  const player = { x: 0, y: 10 };
  const world = placementWorld(map);
  // 目標はマップ端から 2 タイル内側の x=12。上下対称の候補から北側が先に見つかる。
  expect(resolveRoadblockPlacement(world, player, 0)?.vehiclePositions).toEqual([{ x: 10, y: 6 }]);
  world.visibleY = 6;
  expect(resolveRoadblockPlacement(world, player, 0)?.vehiclePositions).toEqual([{ x: 10, y: 14 }]);
});

it('偶数車線では中央の車両を両端の中点に置き、圧縮前の全車線で視界を確認する', () => {
  const map = gridMap(['.....', '...R.', '...R.', '...R.', '...R.', '.....']);
  map.roadArrows.fill(ROAD_ARROW_RIGHT);
  const player = { x: 0, y: 10 };
  const world = placementWorld(map);
  expect(resolveRoadblockPlacement(world, player, 0)).toEqual({
    rbAngle: Math.PI / 2,
    vehiclePositions: [
      { x: 14, y: 6 },
      { x: 14, y: 12 },
      { x: 14, y: 18 },
    ],
  });
  world.visibleY = 14;
  expect(resolveRoadblockPlacement(world, player, 0)).toBeNull();
});

it('検問の警官は道路と歩道に配置でき、中央分離帯・遮断箇所・範囲外には配置できない', () => {
  const map = gridMap(['R.R.B'], { medianTiles: [0, 0, 1, 0, 0] });
  map.tunnelBlockers = new Uint8Array([0, 0, 0, 1, 0]);
  expect([-1, 0, 1, 2, 3, 4, 5].map((x) => isRoadblockPedTile(map, x, 0))).toEqual([
    false,
    true,
    true,
    false,
    false,
    false,
    false,
  ]);
});
