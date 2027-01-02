import type { WorldState } from '../../../src/game-app/game/WorldState';
import { TileType } from '../../../src/map/MapData';

/** 開けた平坦エリア探索の条件 */
export interface OpenAreaOptions {
  /** 中心タイルから X 方向に確保するタイル数 */
  halfWidthTiles: number;
  /** 中心タイルから Y 方向に確保するタイル数 */
  halfHeightTiles: number;
  /** 許容するタイル種別（既定: 道路のみ） */
  allowedTiles?: readonly TileType[];
}

/** 車道と歩道の段差（7cm）までは平坦とみなす [m] */
const CURB_STEP = 0.08;

/**
 * 処理名: 開けた平坦エリア探索
 *
 * 処理概要:
 * 指定範囲のタイルがすべて許容種別で、地面標高が中心と縁石 1 段の差まで同じタイル中心のワールド座標を返す
 *
 * 実装理由:
 * v3 マップはエディタ編集でレイアウトが変わるため、固定座標ではなく
 * 実マップ上で条件を満たす地点を探してシナリオを組み立てる必要がある
 * @param world 対象ワールド
 * @param options 探索条件
 * @returns 見つかったエリア中心のワールド座標（見つからない場合は null）
 */
export function findOpenFlatArea(world: WorldState, options: OpenAreaOptions): { x: number; y: number } | null {
  const map = world.map;
  const ts = map.tileSize;
  const allowed = options.allowedTiles ?? [TileType.ROAD];
  const hw = options.halfWidthTiles;
  const hh = options.halfHeightTiles;
  const pb = map.playableBounds;
  const minTx = pb?.hasBorder ? Math.ceil(pb.minX / ts) + hw + 1 : hw + 1;
  const maxTx = pb?.hasBorder ? Math.floor(pb.maxX / ts) - hw - 1 : map.width - hw - 1;
  const minTy = pb?.hasBorder ? Math.ceil(pb.minY / ts) + hh + 1 : hh + 1;
  const maxTy = pb?.hasBorder ? Math.floor(pb.maxY / ts) - hh - 1 : map.height - hh - 1;
  for (let ty = minTy; ty < maxTy; ty++) {
    for (let tx = minTx; tx < maxTx; tx++) {
      const baseZ = world.getGroundElevationAt((tx + 0.5) * ts, (ty + 0.5) * ts);
      if (isAreaOpenAndFlat(world, tx, ty, hw, hh, allowed, baseZ)) {
        return { x: (tx + 0.5) * ts, y: (ty + 0.5) * ts };
      }
    }
  }
  return null;
}

/**
 * 処理名: エリア開放・平坦判定
 *
 * 処理概要:
 * 中心タイル周辺の全タイルが許容種別かつ縁石 1 段の差までの同一標高かを判定する
 *
 * 実装理由:
 * findOpenFlatArea の多重ループを分割して可読性を保つため
 * @param world 対象ワールド
 * @param cx 中心タイル X
 * @param cy 中心タイル Y
 * @param hw X 方向半幅（タイル）
 * @param hh Y 方向半幅（タイル）
 * @param allowed 許容タイル種別
 * @param baseZ 中心の地面標高
 * @returns 条件を満たす場合は true
 */
function isAreaOpenAndFlat(
  world: WorldState,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  allowed: readonly TileType[],
  baseZ: number,
): boolean {
  const map = world.map;
  const ts = map.tileSize;
  for (let ty = cy - hh; ty <= cy + hh; ty++) {
    for (let tx = cx - hw; tx <= cx + hw; tx++) {
      if (!allowed.includes(map.tiles[ty * map.width + tx])) return false;
      if (Math.abs(world.getGroundElevationAt((tx + 0.5) * ts, (ty + 0.5) * ts) - baseZ) > CURB_STEP) return false;
    }
  }
  return true;
}
