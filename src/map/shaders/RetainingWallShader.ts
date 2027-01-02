/**
 * 擁壁のブロックの繰り返し
 *
 * 絵柄は建物アトラスの一部なので、テクスチャの折り返し（RepeatWrapping）では繰り返せない。
 * UV を「絵柄の枚数」で渡し、フラグメントシェーダでアトラスの擁壁の範囲へ折り返す。
 */

import * as THREE from 'three';
import { chainShaderInjection } from './ShaderChain';

/** アトラス上の 1 区画（左下と右上の UV） */
interface AtlasRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

/** アトラス上の擁壁の範囲（u0, v0, u1, v1） */
const tileRect = { value: new THREE.Vector4(0, 0, 1, 1) };

const TILE_UV_GLSL = `#include <map_pars_fragment>
uniform vec4 uWallTileRect;
#ifdef USE_MAP
vec2 wallTileUv() {
  // 端の画素で隣のモジュールを拾わないよう、わずかに内側へ収める
  return mix(uWallTileRect.xy, uWallTileRect.zw, clamp(fract(vMapUv), 0.001, 0.999));
}
#endif`;

/**
 * マテリアルに、アトラスの 1 区画を繰り返す読み取りを差し込む（共有マテリアルへは 1 回だけ）
 * @param material 擁壁のマテリアル
 * @param rect アトラス上の擁壁の範囲
 */
export function applyWallTileRepeat(material: THREE.Material, rect: AtlasRect): void {
  tileRect.value.set(rect.u0, rect.v0, rect.u1, rect.v1);
  chainShaderInjection(material, 'wallTileRepeat', 'wallTileRepeat', (shader) => {
    shader.uniforms.uWallTileRect = tileRect;
    // vMapUv の宣言（uv_pars_fragment）より後ろに関数を置く
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', TILE_UV_GLSL)
      .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replaceAll('vMapUv', 'wallTileUv()'));
  });
}
