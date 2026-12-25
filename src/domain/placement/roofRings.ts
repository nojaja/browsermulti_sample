import {
  buildRoundedBarrelPolygon,
  type ProceduralBuildingDescriptor,
  type ProceduralBuildingLayer,
} from './proceduralStructures';
import { buildingRect, insetPolygonRingUniform } from './structures/PolygonOps';

/**
 * 建物の層の平面多角形（建物メッシュと屋上設備で共有する。visual_update_daytime_tokyo_spec §5.0）
 */

export type Vec2 = [number, number];

/** 層を構成する矩形 */
export interface LayerPart {
  x: number;
  y: number;
  w: number;
  d: number;
}

/**
 * 形状種別に応じた 2D 外周リングを生成する
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param shape 平面形状
 * @returns 2D 頂点列
 */
export function buildFootprintRing(cx: number, cy: number, w: number, d: number, shape: string): Vec2[] {
  if (shape === 'rounded_barrel') {
    return buildRoundedBarrelPolygon(cx, cy, w, d);
  }
  return buildingRect(cx, cy, w, d);
}

/**
 * 建物1層の構成矩形配列を解決する
 * @param b 建物記述子
 * @param layer 層記述子
 * @returns 構成矩形配列
 */
export function resolveLayerParts(b: ProceduralBuildingDescriptor, layer: ProceduralBuildingLayer): LayerPart[] {
  if (layer.customBox) return [layer.customBox];
  if (b.footprintShape.startsWith('tetromino_') && b.collisionParts.length > 0) {
    return b.collisionParts;
  }
  return [{ x: b.x, y: b.y, w: b.w, d: b.d }];
}

/**
 * 建物1層分の構成矩形に対応する平面リングを算出する
 * @param b 建物記述子
 * @param layer 層記述子
 * @param part 構成矩形
 * @returns 平面リング座標配列
 */
export function resolvePartRing(
  b: ProceduralBuildingDescriptor,
  layer: ProceduralBuildingLayer,
  part: LayerPart,
): Vec2[] {
  if (!layer.customBox && b.footprintPolygon && b.footprintPolygon.length >= 3) {
    return insetPolygonRingUniform(b.footprintPolygon, layer.insetMeters);
  }
  const lw = Math.max(1.2, part.w - layer.insetMeters * 2);
  const ld = Math.max(1.2, part.d - layer.insetMeters * 2);
  const shape = layer.customBox ? 'box' : b.footprintShape;
  return buildFootprintRing(part.x, part.y, lw, ld, shape);
}

/**
 * 屋上面（最上層の上面）の高さ
 * @param b 建物記述子
 * @returns 屋上面の標高
 */
export function roofTopZ(b: ProceduralBuildingDescriptor): number {
  const top = b.layers[b.layers.length - 1];
  return top ? top.zBottom + top.height : b.baseZ;
}

/**
 * 屋上面の多角形（最上層の平面。L/T/Z 形は構成矩形ごと）
 * @param b 建物記述子
 * @returns 多角形の列（層が無ければ空）
 */
export function roofTopRings(b: ProceduralBuildingDescriptor): Vec2[][] {
  const top = b.layers[b.layers.length - 1];
  if (!top) return [];
  return resolveLayerParts(b, top).map((part) => resolvePartRing(b, top, part));
}

/**
 * 建物の階数（ground・lower・mid 層の階数の合計）
 * @param b 建物記述子
 * @returns 階数
 */
export function buildingFloors(b: ProceduralBuildingDescriptor): number {
  return b.layers.reduce(
    (n, l) => (l.role === 'ground' || l.role === 'lower' || l.role === 'mid' ? n + l.repeatY : n),
    0,
  );
}
