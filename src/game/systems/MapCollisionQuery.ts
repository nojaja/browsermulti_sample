import { PLAYER_VISIBILITY_RADIUS } from '../constants';
import {
  BIOME_LIST,
  BiomeId,
  CityMapData,
  ELEVATION_STEP_METERS,
  TileType,
} from '../../map/MapData';
import type { PlayerActor } from '../CharacterActor';

/**
 * マップのタイル種別・バイオーム・地面高度・スロープ接続・建物遮蔽および
 * 安全スポーン地点の探索を担当するクエリクラス。
 */
export class MapCollisionQuery {
  constructor(
    private readonly map: CityMapData,
    private readonly getPlayers: () => Iterable<PlayerActor>
  ) {}

  getTileAtWorld(wx: number, wy: number): TileType {
    const tx = Math.floor(wx / this.map.tileSize);
    const ty = Math.floor(wy / this.map.tileSize);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) {
      return TileType.BUILDING;
    }
    return this.map.tiles[ty * this.map.width + tx] as TileType;
  }

  getBiomeAtWorld(wx: number, wy: number): BiomeId {
    const tx = Math.floor(wx / this.map.tileSize);
    const ty = Math.floor(wy / this.map.tileSize);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) {
      return 'shibuya_neon';
    }
    const bIdx = this.map.biomes ? this.map.biomes[ty * this.map.width + tx] : 2;
    return BIOME_LIST[bIdx] ?? 'shibuya_neon';
  }

  getGroundElevationAt(wx: number, wy: number): number {
    const ts = this.map.tileSize;
    const fx = wx / ts;
    const fy = wy / ts;
    const tx = Math.floor(fx);
    const ty = Math.floor(fy);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) {
      return 0;
    }
    const i = ty * this.map.width + tx;
    const baseElev = this.map.baseElevations ? this.map.baseElevations[i] : 0;
    const slope = this.map.slopeTiles ? this.map.slopeTiles[i] : 0;
    if (slope === 0) {
      return baseElev * ELEVATION_STEP_METERS;
    }
    const u = Math.max(0, Math.min(1, fx - tx));
    const v = Math.max(0, Math.min(1, fy - ty));
    let t = 0;
    if (slope === 1) t = 1 - v;
    else if (slope === 2) t = u;
    else if (slope === 3) t = v;
    else if (slope === 4) t = 1 - u;
    return (baseElev + t) * ELEVATION_STEP_METERS;
  }

  isBuildingTile(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) {
      return true;
    }
    const i = ty * this.map.width + tx;
    if (this.map.tiles[i] === TileType.BUILDING) return true;
    // 首都高の橋脚列 (medianTiles === 3) は破壊不能な障害物として扱う
    if (this.map.medianTiles && this.map.medianTiles[i] === 3) return true;
    return false;
  }

  isSlopeExitConnected(tx: number, ty: number, refX: number, refY: number, radius: number): boolean {
    if (!this.map.slopeTiles) return false;
    const ts = this.map.tileSize;
    const w = this.map.width;
    const h = this.map.height;
    const checkSlopeTile = (sx: number, sy: number, expectedDir: number) => {
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) return false;
      if (this.map.slopeTiles![sy * w + sx] !== expectedDir) return false;
      // 車両・プレイヤーの領域がそのスロープタイルに重なっているか
      const minX = sx * ts - radius;
      const maxX = (sx + 1) * ts + radius;
      const minY = sy * ts - radius;
      const maxY = (sy + 1) * ts + radius;
      return refX >= minX && refX <= maxX && refY >= minY && refY <= maxY;
    };
    return (
      checkSlopeTile(tx - 1, ty, 2) ||
      checkSlopeTile(tx + 1, ty, 4) ||
      checkSlopeTile(tx, ty - 1, 3) ||
      checkSlopeTile(tx, ty + 1, 1)
    );
  }

  isTileBlockedForZ(
    tx: number,
    ty: number,
    currentZ: number,
    refX?: number,
    refY?: number,
    radius = 0.5
  ): boolean {
    if (this.isBuildingTile(tx, ty)) return true;
    const i = ty * this.map.width + tx;
    const slope = this.map.slopeTiles ? this.map.slopeTiles[i] : 0;
    if (slope === 0 && this.map.baseElevations) {
      const tileZ = this.map.baseElevations[i] * ELEVATION_STEP_METERS;
      if (tileZ > currentZ + 0.65) {
        if (refX !== undefined && refY !== undefined && this.isSlopeExitConnected(tx, ty, refX, refY, radius)) {
          return false;
        }
        return true;
      }
    }
    return false;
  }

  isPointBlocked(wx: number, wy: number, radius: number, currentZ?: number): boolean {
    const samples = [
      [wx - radius, wy - radius],
      [wx + radius, wy - radius],
      [wx - radius, wy + radius],
      [wx + radius, wy + radius],
    ];
    for (const [sx, sy] of samples) {
      const tx = Math.floor(sx / this.map.tileSize);
      const ty = Math.floor(sy / this.map.tileSize);
      if (currentZ !== undefined) {
        if (this.isTileBlockedForZ(tx, ty, currentZ, wx, wy, radius)) return true;
        if (
          this.map.slopeTiles &&
          this.map.slopeTiles[ty * this.map.width + tx] > 0 &&
          this.getGroundElevationAt(sx, sy) > currentZ + 0.65
        ) {
          return true;
        }
      } else {
        if (this.isBuildingTile(tx, ty)) return true;
      }
    }
    return false;
  }

  minDistanceToPlayers(x: number, y: number, excludePlayerId?: string): number {
    let minDist = Infinity;
    for (const other of this.getPlayers()) {
      if (excludePlayerId && other.id === excludePlayerId) continue;
      const d = Math.hypot(other.x - x, other.y - y);
      if (d < minDist) minDist = d;
    }
    return minDist;
  }

  /**
   * 指定座標がすべてのプレイヤー（生存・リスポーン待機中を含む）の可視範囲外か判定する。
   */
  isOutsideAllPlayersVisibility(x: number, y: number, excludePlayerId?: string): boolean {
    return this.minDistanceToPlayers(x, y, excludePlayerId) > PLAYER_VISIBILITY_RADIUS;
  }

  /**
   * すべての他プレイヤーの可視範囲外（> PLAYER_VISIBILITY_RADIUS）かつ最も離れた安全スポーン地点を選択する。
   */
  selectSafeSpawnPoint(excludePlayerId?: string): { x: number; y: number } {
    let hasOtherPlayers = false;
    for (const other of this.getPlayers()) {
      if (other.id !== excludePlayerId) {
        hasOtherPlayers = true;
        break;
      }
    }
    if (!hasOtherPlayers) {
      return this.map.spawnPoints[0];
    }

    let bestOutside: { x: number; y: number; minDist: number } | null = null;
    let bestFallback: { x: number; y: number; minDist: number } | null = null;

    for (const sp of this.map.spawnPoints) {
      const minDist = this.minDistanceToPlayers(sp.x, sp.y, excludePlayerId);
      if (!bestFallback || minDist > bestFallback.minDist) {
        bestFallback = { x: sp.x, y: sp.y, minDist };
      }
      if (minDist > PLAYER_VISIBILITY_RADIUS && (!bestOutside || minDist > bestOutside.minDist)) {
        bestOutside = { x: sp.x, y: sp.y, minDist };
      }
    }

    if (bestOutside) {
      return { x: bestOutside.x, y: bestOutside.y };
    }

    // 固定スポーン候補がすべて可視範囲内の場合はマップ内の歩道・公園タイルから探索
    const { width, height, tileSize, tiles } = this.map;
    for (let ty = 2; ty < height - 2; ty++) {
      for (let tx = 2; tx < width - 2; tx++) {
        const tile = tiles[ty * width + tx];
        if (tile !== TileType.SIDEWALK && tile !== TileType.PARK) continue;
        const x = (tx + 0.5) * tileSize;
        const y = (ty + 0.5) * tileSize;
        const minDist = this.minDistanceToPlayers(x, y, excludePlayerId);
        if (!bestFallback || minDist > bestFallback.minDist) {
          bestFallback = { x, y, minDist };
        }
        if (minDist > PLAYER_VISIBILITY_RADIUS && (!bestOutside || minDist > bestOutside.minDist)) {
          bestOutside = { x, y, minDist };
        }
      }
    }

    if (bestOutside) {
      return { x: bestOutside.x, y: bestOutside.y };
    }
    return bestFallback ? { x: bestFallback.x, y: bestFallback.y } : this.map.spawnPoints[0];
  }
}
