/**
 * 公園・広場の地面タイルと草
 */
import { lerpHex } from '../../math/scalar';
import type { MapNode, MapProject } from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { isWorldPointBlockedByGraph } from '../placement';
import { overlapsCarriageway } from './CarriagewayMask';
import { hashInt } from './StructureCatalog';
import type { GrassClumpPlacement, GroundCarriagewayMask, ParkPadDescriptor } from './StructureTypes';

/** 歩道と揃えた陸側タイル（広場・公園・岸辺陸側）の地形からの高さオフセット [m] */
export const TILE_SURFACE_OFFSET = 0.12;

/** 草と道路・歩道の外縁との最小の離れ [m] */
const GRASS_ROAD_MARGIN = 0.9;

/**
 * 地形の描画メッシュの高さ
 * @param surface 地形表面（無ければ平らな 0m）
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 高さ [m]
 */
export function terrainMeshHeight(surface: TerrainSurface | undefined, x: number, y: number): number {
  return surface ? surface.meshHeightAt(x, y) : 0;
}

/**
 * 矩形の四隅の座標
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @returns 北西・北東・南西・南東の順の座標
 */
function rectCorners(cx: number, cy: number, w: number, d: number): Array<[number, number]> {
  const [hw, hd] = [w * 0.5, d * 0.5];
  return [
    [cx - hw, cy - hd],
    [cx + hw, cy - hd],
    [cx - hw, cy + hd],
    [cx + hw, cy + hd],
  ];
}

/**
 * 矩形内の最低・最高・中心地形標高をサンプリングする
 * @param surface 地形表面
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @returns 標高統計
 */
export function sampleRectTerrainMinMax(
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  w: number,
  d: number,
): { minZ: number; maxZ: number; centerZ: number } {
  const centerZ = terrainMeshHeight(surface, cx, cy);
  const zs = [centerZ, ...rectCorners(cx, cy, w, d).map(([x, y]) => terrainMeshHeight(surface, x, y))];
  return { minZ: Math.min(...zs), maxZ: Math.max(...zs), centerZ };
}

/**
 * 歩道・車道を避けて矩形内に草パッチを決定論的に散布する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param out 出力先配列
 * @param surface 地形表面
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param count 配置試行数
 * @param seed シード値
 */
export function pushGrassClumpsInRect(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  out: GrassClumpPlacement[],
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  w: number,
  d: number,
  count: number,
  seed: number,
): void {
  for (let i = 0; i < count; i++) {
    const hx = hashInt(i, Math.round(cx), Math.round(cy), seed + 11);
    const hy = hashInt(i, Math.round(cy), Math.round(cx), seed + 29);
    const gx = cx + ((hx % 1000) / 1000 - 0.5) * (w - 0.8);
    const gy = cy + ((hy % 1000) / 1000 - 0.5) * (d - 0.8);
    const hit = isWorldPointBlockedByGraph(project, nodeMap, gx, gy);
    if (hit.blocked || hit.minRoadDist < hit.minClearance + GRASS_ROAD_MARGIN) continue;
    out.push({
      x: gx,
      y: gy,
      z: terrainMeshHeight(surface, gx, gy),
      rotationRad: ((hx % 360) * Math.PI) / 180,
      // 数を減らした分を大きさで補う（0.8〜1.6。collision_dent_shadow_and_vehicle_tuning_spec §4）
      scale: 0.8 + (hy % 81) / 100,
      scaleY: 0.4 + ((hx >> 8) % 200) / 100,
    });
  }
}

/**
 * 座標に基づく連続的な緑地カラーを返す（隣接タイル間の色差を抑える）
 * @param wx ワールド X
 * @param wy ワールド Y
 * @param seed シード値
 * @returns 16 進カラー
 */
export function smoothGreenColor(wx: number, wy: number, seed: number): number {
  const wave = 0.5 + 0.5 * Math.sin(wx * 0.03 + (seed % 17)) * Math.cos(wy * 0.03 - (seed % 13));
  return lerpHex(0x3f6212, 0x4d7c0f, wave);
}

/**
 * 座標に基づく連続的な広場舗装カラーを返す
 * @param wx ワールド X
 * @param wy ワールド Y
 * @param seed シード値
 * @returns 16 進カラー
 */
export function smoothPlazaColor(wx: number, wy: number, seed: number): number {
  const wave = 0.5 + 0.5 * Math.sin(wx * 0.04 + (seed % 11)) * Math.cos(wy * 0.04 + (seed % 7));
  return lerpHex(0xcbd5e1, 0xe2e8f0, wave);
}

/**
 * 地面パッド四隅の標高をサンプリングする（地形に埋まらないよう四隅追随させる）
 * @param surface 地形表面
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param zOffset 高さオフセット
 * @returns 四隅標高と中心標高
 */
function samplePadCorners(
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  w: number,
  d: number,
  zOffset: number,
): { z: number; zNW: number; zNE: number; zSW: number; zSE: number } {
  const [zNW, zNE, zSW, zSE] = rectCorners(cx, cy, w, d).map(([x, y]) => terrainMeshHeight(surface, x, y) + zOffset);
  return { z: terrainMeshHeight(surface, cx, cy) + zOffset, zNW, zNE, zSW, zSE };
}

/**
 * スロープや起伏上のパッドを細分割して地形へ密着させ、車道と重なるサブパッドは除外する
 * @param surface 地形表面
 * @param out 出力先パッド配列
 * @param wx 中心 X
 * @param wy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param zOffset 高さオフセット
 * @param colorHex 表示色
 * @param carriagewayMask 地上車道マスク（車道上へタイルが覆いかぶさるのを防ぐため）
 */
export function pushAdaptiveSurfacePads(
  surface: TerrainSurface | undefined,
  out: ParkPadDescriptor[],
  wx: number,
  wy: number,
  w: number,
  d: number,
  zOffset: number,
  colorHex: number,
  carriagewayMask?: GroundCarriagewayMask,
): void {
  const base = samplePadCorners(surface, wx, wy, w, d, zOffset);
  const corners = [base.zNW, base.zNE, base.zSW, base.zSE];
  const isFlat = Math.max(...corners) - Math.min(...corners) <= 0.05;
  const hitsRoad = overlapsCarriageway(carriagewayMask, wx, wy, w * 0.5, d * 0.5);
  if (!hitsRoad && isFlat) {
    out.push({ x: wx, y: wy, ...base, w, d, colorHex });
    return;
  }
  const step = hitsRoad ? 2.0 : 2.5;
  const subX = Math.max(1, Math.round(w / step));
  const subY = Math.max(1, Math.round(d / step));
  const sw = w / subX;
  const sd = d / subY;
  const x0 = wx - w * 0.5;
  const y0 = wy - d * 0.5;
  for (let iy = 0; iy < subY; iy++) {
    for (let ix = 0; ix < subX; ix++) {
      const sx = x0 + (ix + 0.5) * sw;
      const sy = y0 + (iy + 0.5) * sd;
      if (hitsRoad && overlapsCarriageway(carriagewayMask, sx, sy, sw * 0.5, sd * 0.5)) continue;
      const c = samplePadCorners(surface, sx, sy, sw, sd, zOffset);
      out.push({ x: sx, y: sy, ...c, w: sw, d: sd, colorHex });
    }
  }
}
