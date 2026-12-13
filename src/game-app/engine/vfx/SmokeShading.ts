import * as THREE from 'three';
import {
  getSmokeNoiseData,
  SMOKE_DARK_SIDE,
  SMOKE_DISSOLVE_LIFE_SCALE,
  SMOKE_DISSOLVE_WIDTH,
  SMOKE_EDGE_FADE,
  SMOKE_NOISE_SIZE,
  SMOKE_NOISE_UV_SCALE,
  SMOKE_SUN_DIR,
} from '../../../domain/vfx/smokeShading';

/**
 * 煙のノイズ溶解と片側からの光のシェーダ部品（visual_update_daytime_tokyo_spec §8.1）
 *
 * タイヤ煙（SpriteStackRenderer）と爆発・炎上の煙（CombatVfxPool のアルファ合成プール）が共有する。
 * ノイズテクスチャ・uniform は 1 組だけ作り、全マテリアルで使い回す。式の定数は domain/vfx/smokeShading と同じ。
 */

/** 煙のシェーダの uniform（全マテリアルで共有） */
export interface SmokeShadingUniforms {
  uSmokeNoise: { value: THREE.DataTexture };
  uSmokeSunDir: { value: THREE.Vector3 };
}

let sharedUniforms: SmokeShadingUniforms | null = null;

/**
 * 煙のノイズテクスチャ（64×64・LINEAR・REPEAT。初回だけ作る）
 * @returns 共有のテクスチャ
 */
export function getSmokeNoiseTexture(): THREE.DataTexture {
  return getSmokeShadingUniforms().uSmokeNoise.value;
}

/**
 * 煙のシェーダの共有 uniform を返す
 * @returns 共有の uniform（同じオブジェクト）
 */
export function getSmokeShadingUniforms(): SmokeShadingUniforms {
  if (sharedUniforms) return sharedUniforms;
  const tex = new THREE.DataTexture(getSmokeNoiseData(), SMOKE_NOISE_SIZE, SMOKE_NOISE_SIZE, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  const sun = new THREE.Vector3(SMOKE_SUN_DIR.x, SMOKE_SUN_DIR.y, SMOKE_SUN_DIR.z).normalize();
  sharedUniforms = { uSmokeNoise: { value: tex }, uSmokeSunDir: { value: sun } };
  return sharedUniforms;
}

/**
 * 数値を GLSL の浮動小数点リテラルにする
 * @param v 数値
 * @returns 小数点付きの文字列
 */
function glslNumber(v: number): string {
  const r = Number(v.toFixed(6));
  return Number.isInteger(r) ? `${r}.0` : `${r}`;
}

/**
 * フラグメントシェーダの関数群（smokeShadeAlpha: ノイズ溶解、smokeShadeLight: 擬似法線のハーフランバート）
 * q は板の座標（−1〜1）、seed はノイズの読み出し位置のずらし、life は寿命の進み（0〜1）、
 * axisX・axisY・axisZ は板のローカル軸のワールドの向き（axisZ = 板の正面）。
 */
export const SMOKE_SHADING_FRAGMENT_FUNCS = /* glsl */ `
uniform sampler2D uSmokeNoise;
uniform vec3 uSmokeSunDir;
float smokeShadeAlpha(vec2 q, vec2 seed, float life) {
  float n = texture2D(uSmokeNoise, q * ${glslNumber(SMOKE_NOISE_UV_SCALE)} + seed).r;
  n *= 1.0 - ${glslNumber(SMOKE_EDGE_FADE)} * dot(q, q);
  float e0 = life * ${glslNumber(SMOKE_DISSOLVE_LIFE_SCALE)};
  return smoothstep(e0, e0 + ${glslNumber(SMOKE_DISSOLVE_WIDTH)}, n);
}
float smokeShadeLight(vec2 q, vec3 axisX, vec3 axisY, vec3 axisZ) {
  float z = sqrt(max(0.0, 1.0 - dot(q, q)));
  vec3 n = normalize(axisX * q.x + axisY * q.y + axisZ * z);
  float h = dot(n, uSmokeSunDir) * 0.5 + 0.5;
  return ${glslNumber(SMOKE_DARK_SIDE)} + ${glslNumber(1 - SMOKE_DARK_SIDE)} * h;
}
`;
