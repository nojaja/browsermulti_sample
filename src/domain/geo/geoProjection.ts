/**
 * 緯度経度の範囲とワールド座標（メートル）の相互変換
 */
import type { Bounds } from '../math/bounds';
import { BORDER_CHUNKS, CHUNK_METERS } from '../schema/mapSchema';

/** 緯度経度の範囲 */
export interface GeoBounds {
  minLat: number;
  minLon: number;
  maxLat: number;
  maxLon: number;
}

/**
 * プレイ可能エリア（外周の境界チャンクを除いた範囲）のワールド矩形を返す
 * @param playableX プレイ可能エリアの横チャンク数
 * @param playableY プレイ可能エリアの縦チャンク数
 * @returns ワールド矩形
 */
export function geoRectForPlayable(playableX: number, playableY: number): Bounds {
  const margin = BORDER_CHUNKS * CHUNK_METERS;
  return {
    minX: margin,
    minY: margin,
    maxX: margin + playableX * CHUNK_METERS,
    maxY: margin + playableY * CHUNK_METERS,
  };
}

/**
 * 緯度経度をワールド座標へ投影する（+x が東、+y が南。範囲外は矩形の外へ延長する）
 * @param geo 投影元の範囲
 * @param rect 投影先のワールド矩形
 * @param lat 緯度
 * @param lon 経度
 * @returns ワールド座標（1cm 単位）
 */
export function projectGeoPoint(geo: GeoBounds, rect: Bounds, lat: number, lon: number): [number, number] {
  const u = (lon - geo.minLon) / (geo.maxLon - geo.minLon);
  const v = (geo.maxLat - lat) / (geo.maxLat - geo.minLat);
  const x = rect.minX + u * (rect.maxX - rect.minX);
  const y = rect.minY + v * (rect.maxY - rect.minY);
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
}

/**
 * ワールド座標を緯度経度へ戻す
 * @param geo 投影元の範囲
 * @param rect 投影先のワールド矩形
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 緯度と経度
 */
export function unprojectGeoPoint(geo: GeoBounds, rect: Bounds, x: number, y: number): [number, number] {
  const u = (x - rect.minX) / (rect.maxX - rect.minX);
  const v = (y - rect.minY) / (rect.maxY - rect.minY);
  return [geo.maxLat - v * (geo.maxLat - geo.minLat), geo.minLon + u * (geo.maxLon - geo.minLon)];
}
