import * as THREE from 'three';
import type { ParkPadDescriptor } from '../../domain/index';
import type { GroundCover } from '../../domain/terrain/terrain';
import { drapeTriangle } from '../../domain/terrain/terrainDrape';
import type { TerrainSurface } from '../../domain/terrain/terrainSurface';
import { DEFAULT_UV, hexToRgb } from './GeometryBufferBuilder';
import { type FaceUvRect, type Vec3, type Vec2, type Rgb, GeometryBufferBuilder } from './GeometryBufferBuilder';
import { makeTexturedMat } from './ProceduralMaterial';
/**
 * パッド上のワールド座標から UV 座標を算出する
 * @param x ワールド X
 * @param y ワールド Y
 * @param uvRepeatMeters UV 1枚あたりのメートル数（0 以下なら [0, 0]）
 * @returns UV 座標
 */
export function resolvePadUv(x: number, y: number, uvRepeatMeters: number): Vec2 {
  return uvRepeatMeters > 0 ? [x / uvRepeatMeters, y / uvRepeatMeters] : [0, 0];
}

/**
 * 1 枚のパッドを地形メッシュへ密着させてビルダーへ追加する
 * @param builder ジオメトリビルダー
 * @param pad パッド記述子
 * @param surface 地形表面
 * @param surfaceOffset 地形からの高さオフセット [m]
 * @param uvRepeatMeters UV 1枚あたりのメートル数
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 */
function pushDrapedPad(
  builder: GeometryBufferBuilder,
  pad: ParkPadDescriptor,
  surface: TerrainSurface,
  surfaceOffset: number,
  uvRepeatMeters: number,
  cover?: GroundCover,
): void {
  const hw = pad.w * 0.5;
  const hd = pad.d * 0.5;
  const nw: Vec2 = [pad.x - hw, pad.y - hd];
  const sw: Vec2 = [pad.x - hw, pad.y + hd];
  const se: Vec2 = [pad.x + hw, pad.y + hd];
  const ne: Vec2 = [pad.x + hw, pad.y - hd];
  const draped: number[] = [];
  drapeTriangle(surface, nw, sw, se, surfaceOffset, draped);
  drapeTriangle(surface, nw, se, ne, surfaceOffset, draped);
  const visible = cover ? cover.cut(draped, false) : draped;
  const rgb = hexToRgb(pad.colorHex);
  for (let i = 0; i < visible.length; i += 9) pushGroundTriangle(builder, visible, i, uvRepeatMeters, rgb);
}

/**
 * 地面の三角形を、ワールド座標に固定した模様で積む
 * @param builder ジオメトリビルダー
 * @param v 頂点（x, 高さ, y）の並び
 * @param i 三角形の先頭
 * @param uvRepeatMeters UV 1 枚あたりのメートル数
 * @param rgb 頂点カラー
 */
function pushGroundTriangle(
  builder: GeometryBufferBuilder,
  v: ArrayLike<number>,
  i: number,
  uvRepeatMeters: number,
  rgb: Rgb,
): void {
  const [a, b, c] = [0, 3, 6].map((k): Vec3 => [v[i + k], v[i + k + 1], v[i + k + 2]]);
  const [ua, ub, uc] = [a, b, c].map((p) => resolvePadUv(p[0], p[2], uvRepeatMeters));
  builder.pushTri(a, b, c, ua, ub, uc, rgb);
}

/** 道路脇の斜面のうち、色のそろった三角形の並び（terrain_elevation_and_road_draping §6.5） */
export interface RoadsideSlopeTriangle {
  /** 頂点（x, 高さ, y を 3 頂点ずつ） */
  vertices: ArrayLike<number>;
  colorHex: number;
}

/**
 * 道路脇の斜面のメッシュ（広場・公園のパッドと同じ質感）
 * @param triangles 斜面の三角形
 * @param tex 広場の舗装の模様（芝の斜面は null）
 * @returns メッシュ（無ければ null）
 */
export function buildRoadsideSlopeMesh(
  triangles: readonly RoadsideSlopeTriangle[],
  tex: THREE.Texture | null,
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  for (const { vertices, colorHex } of triangles) {
    const rgb = hexToRgb(colorHex);
    for (let i = 0; i < vertices.length; i += 9) {
      pushGroundTriangle(builder, vertices, i, tex ? PLAZA_TEXTURE_METERS : 0, rgb);
    }
  }
  const geo = builder.build();
  if (!geo) return null;
  const mesh = new THREE.Mesh(geo, makeTexturedMat(tex, TILE_PAD_MAT_PARAMS));
  mesh.name = 'roadsideSlope';
  return mesh;
}

/**
 * 平面パッド群を 1 つの結合 Mesh として生成する共通ヘルパー
 * @param pads パッド記述子配列
 * @param tex テクスチャ（null 時は単色）
 * @param uvRepeatMeters UV 1枚あたりのメートル数（0 なら 0..1 固定）
 * @param matParams マテリアルパラメータ
 * @param surface 地形表面（指定時は歩道と同じく地形メッシュへ厳密密着させる）
 * @param surfaceOffset 地形密着時の高さオフセット [m]
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 * @returns 結合 Mesh（0 件時は null）
 */
function buildPadsMesh(
  pads: ParkPadDescriptor[],
  tex: THREE.Texture | null = null,
  uvRepeatMeters = 0,
  matParams: THREE.MeshLambertMaterialParameters = {},
  surface?: TerrainSurface,
  surfaceOffset = 0.12,
  cover?: GroundCover,
): THREE.Mesh | null {
  const builder = new GeometryBufferBuilder();
  for (const pad of pads) {
    if (surface) {
      pushDrapedPad(builder, pad, surface, surfaceOffset, uvRepeatMeters, cover);
      continue;
    }
    const hw = pad.w * 0.5;
    const hd = pad.d * 0.5;
    const cSW: Vec3 = [pad.x - hw, pad.zSW ?? pad.z, pad.y + hd];
    const cSE: Vec3 = [pad.x + hw, pad.zSE ?? pad.z, pad.y + hd];
    const cNE: Vec3 = [pad.x + hw, pad.zNE ?? pad.z, pad.y - hd];
    const cNW: Vec3 = [pad.x - hw, pad.zNW ?? pad.z, pad.y - hd];
    const uvRect: FaceUvRect =
      uvRepeatMeters > 0
        ? {
            u0: (pad.x - hw) / uvRepeatMeters,
            v0: (pad.y - hd) / uvRepeatMeters,
            u1: (pad.x + hw) / uvRepeatMeters,
            v1: (pad.y + hd) / uvRepeatMeters,
          }
        : DEFAULT_UV;
    builder.pushQuadNwSe(cSW, cSE, cNE, cNW, uvRect, hexToRgb(pad.colorHex));
  }
  const geo = builder.build();
  if (!geo) return null;
  return new THREE.Mesh(geo, makeTexturedMat(tex, matParams));
}

/** 広場の舗装の模様 1 枚の長さ [m] */
export const PLAZA_TEXTURE_METERS = 4;

/** 歩道と同高度（+0.12m）のタイルが歩道と重なった際に Z-fighting を防ぐためのマテリアル設定 */
export const TILE_PAD_MAT_PARAMS: THREE.MeshLambertMaterialParameters = {
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
};

/**
 * 公園・緑地の地面パッドを結合 Mesh として生成する
 * @param parkPads 公園パッド記述子配列
 * @param surface 地形表面（指定時は歩道と同じく地形メッシュへ厳密密着させる）
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 * @returns 公園パッド Mesh（0 件時は null）
 */
export function buildParkPadsMesh(
  parkPads: ParkPadDescriptor[],
  surface?: TerrainSurface,
  cover?: GroundCover,
): THREE.Mesh | null {
  return buildPadsMesh(parkPads, null, 0, TILE_PAD_MAT_PARAMS, surface, undefined, cover);
}

/**
 * 駅前広場風のタイル状舗装パッドを結合 Mesh として生成する
 * @param plazaPads 広場パッド記述子配列
 * @param plazaTex 広場タイル舗装テクスチャ
 * @param surface 地形表面（指定時は歩道と同じく地形メッシュへ厳密密着させる）
 * @param cover 道路が覆う範囲（その上に出る部分を切り取る）
 * @returns 広場 Mesh（0 件時は null）
 */
export function buildPlazaPadsMesh(
  plazaPads: ParkPadDescriptor[],
  plazaTex: THREE.Texture | null,
  surface?: TerrainSurface,
  cover?: GroundCover,
): THREE.Mesh | null {
  return buildPadsMesh(plazaPads, plazaTex, PLAZA_TEXTURE_METERS, TILE_PAD_MAT_PARAMS, surface, undefined, cover);
}

/**
 * 水域パッドを半透明の水面結合 Mesh として生成する
 * @param waterPads 水域パッド記述子配列
 * @returns 水域 Mesh（0 件時は null）
 */
export function buildWaterPadsMesh(waterPads: ParkPadDescriptor[]): THREE.Mesh | null {
  return buildPadsMesh(waterPads, null, 0, {
    transparent: true,
    opacity: 0.86,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}
