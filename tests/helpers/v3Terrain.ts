import { TERRAIN_CELL_METERS, TERRAIN_CELLS_PER_CHUNK, type TerrainCell } from '../../domain/schema/mapSchema';
import type { MatchConfig } from '../../src/game/rules/GameRules';
import { WorldState } from '../../src/game/WorldState';
import { generateCityMap, type TileType } from '../../src/map/MapData';
import { getCachedV3MapProject } from '../../src/map/V3RuntimeBridge';

/** 段差＋スロープ地形のワールド座標レイアウト (m) */
export interface StepWithRampLayout {
  /** 低台 (x < stepX) と高台 (x >= stepX) の境界 X */
  stepX: number;
  /** スロープ開始 X（ここから stepX まで低台→高台へ上る） */
  rampStartX: number;
  /** スロープ帯の Y 範囲 [rampY0, rampY1) */
  rampY0: number;
  rampY1: number;
  /** 崖帯（スロープ無しの段差）の Y 範囲 [cliffY0, cliffY1) */
  cliffY0: number;
  cliffY1: number;
  /** 低台・高台の標高 */
  lowZ: number;
  highZ: number;
}

/**
 * 処理名: 段差＋スロープ地形のワールド生成
 *
 * 処理概要:
 * v3 マップの複製を作り、25m 地形セルを x < 50m の低台 (1.5m) と x >= 50m の高台 (3.0m) に置き換え、
 * y 25〜50m の帯だけ低台→高台のスロープセルにする（それ以外の境界はスロープ無しの崖）。
 * その複製をこのワールドにだけ渡して生成する
 *
 * 実装理由:
 * v3 ランタイムの地面標高・崖判定は 25m 地形セルから評価されるため、段差・坂の挙動はセル側でシナリオを組む必要がある。
 * 共有キャッシュのマップを書き換えると同じファイル内の他テストやワールドに影響するため、複製を渡して隔離する
 * @param config 試合設定
 * @returns 造成した地形のワールドとレイアウト
 */
export function createWorldWithStepAndRamp(config: MatchConfig): { world: WorldState; layout: StepWithRampLayout } {
  generateCityMap(config.mapId);
  const base = getCachedV3MapProject(config.mapId);
  if (!base) throw new Error(`v3 map "${config.mapId}" is not loaded`);
  const cols = base.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
  const lowZ = 1.5;
  const highZ = 3.0;
  const stepCol = 2;
  const rampRow = 1;
  const terrainCells = base.terrainCells.map((_, i): TerrainCell => {
    const cx = i % cols;
    const cy = Math.floor(i / cols);
    const isRamp = cx === stepCol - 1 && cy === rampRow;
    return { z: cx < stepCol ? lowZ : highZ, slopeEast: isRamp, slopeSouth: isRamp };
  });
  // 地形の段差・坂だけを検証するため道路グラフは外す（地上の車道・歩道は地形より上に貼られ、接地面が嵩上げされる）
  const world = new WorldState(config, {
    project: { ...base, spec: { ...base.spec, hasBorderPadding: false }, terrainCells, nodes: [], edges: [] },
  });
  const c = TERRAIN_CELL_METERS;
  return {
    world,
    layout: {
      stepX: stepCol * c,
      rampStartX: (stepCol - 1) * c,
      rampY0: rampRow * c,
      rampY1: (rampRow + 1) * c,
      cliffY0: (rampRow + 1) * c,
      cliffY1: (rampRow + 2) * c,
      lowZ,
      highZ,
    },
  };
}

/**
 * 処理名: 歩行・走行可能エリアの舗装
 *
 * 処理概要:
 * 指定ワールド矩形に掛かる全タイルを指定種別にし、中央分離帯・トンネル遮断を除去する
 *
 * 実装理由:
 * 地形セル単位のシナリオは数十メートル規模になるため、建物や分離帯が移動判定に干渉しない平地を用意するため
 * @param world 対象ワールド
 * @param x0 矩形左端 X (m)
 * @param y0 矩形上端 Y (m)
 * @param x1 矩形右端 X (m)
 * @param y1 矩形下端 Y (m)
 * @param tile 敷き詰めるタイル種別
 */
export function paveArea(world: WorldState, x0: number, y0: number, x1: number, y1: number, tile: TileType): void {
  const map = world.map;
  const ts = map.tileSize;
  const tx0 = Math.max(0, Math.floor(x0 / ts));
  const ty0 = Math.max(0, Math.floor(y0 / ts));
  const tx1 = Math.min(map.width - 1, Math.floor(x1 / ts));
  const ty1 = Math.min(map.height - 1, Math.floor(y1 / ts));
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const i = ty * map.width + tx;
      map.tiles[i] = tile;
      if (map.medianTiles) map.medianTiles[i] = 0;
      if (map.tunnelBlockers) map.tunnelBlockers[i] = 0;
    }
  }
}
