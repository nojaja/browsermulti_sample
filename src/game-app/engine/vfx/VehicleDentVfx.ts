import * as THREE from 'three';
import {
  SOOT_DARKEN,
  SOOT_EDGE,
  SOOT_MATTE,
  SOOT_NOISE_UV_PER_METER,
  SOOT_SPREAD,
} from '../../../domain/vfx/vehicleSoot';
import { getSmokeNoiseTexture } from './SmokeShading';

/**
 * 車両の凹み・歪み VFX（collision_dent_shadow_and_vehicle_tuning_spec §2）
 *
 * 損傷の位置はネット同期済みの 4 象限の損傷ビット damageMask（前左 1・前右 2・後左 4・後右 8）、
 * 程度は耐久比 hp / maxHp から決め、積層スプライト（水平スライス）のシェーダで
 * 凹み（輪郭を内側へ削る・陰影・折れ目）、歪み（上のスライスほど不規則にずらす）、擦り傷を合成する。
 */

/** 凹みの最大個数（4 象限） */
export const MAX_VEHICLE_DENTS = 4;
/** この損傷度未満では歪ませない */
const CRUMPLE_THRESHOLD = 0.1;
/**
 * 凹みの半径（車幅に対する割合）: 基本 + 損傷度に比例する分。
 * 破損差分テクスチャの廃止に合わせて大げさにしている（visual_update_daytime_tokyo_spec §8.4）
 */
export const DENT_RADIUS_BASE = 0.5;
/** 凹みの半径の、損傷度に比例して増える分（車幅に対する割合） */
export const DENT_RADIUS_GROW = 0.5;
/** 凹みの深さの基本値 */
export const DENT_DEPTH_BASE = 0.45;
/** 凹みの深さの、損傷度に比例して増える分 */
export const DENT_DEPTH_GROW = 0.55;

/** 1 つの凹み（車両ローカル座標: +X 前方・+Z 右側 [m]） */
export interface VehicleDent {
  x: number;
  z: number;
  radius: number;
  depth: number;
}

/** 車両の凹み状態 */
export interface VehicleDentState {
  dents: VehicleDent[];
  /** 歪み量 0..1 */
  crumple: number;
}

/** 凹みシェーダの uniform */
export interface VehicleDentUniforms {
  uDents: { value: THREE.Vector4[] };
  uDentSize: { value: THREE.Vector2 };
  uSliceCount: { value: number };
  uCrumple: { value: number };
  /** 煤の量 0..1（visual_update_daytime_tokyo_spec §8.2） */
  uSoot: { value: number };
  /** 煤の模様のずらし（車両ごとに変える） */
  uSootSeed: { value: THREE.Vector2 };
}

/** 凹みシェーダの注入オプション */
export interface VehicleDentShaderOptions {
  /** 煤・焦げ（visual_update_daytime_tokyo_spec §8.2）を描くか */
  soot?: boolean;
}

/** 象限ビット → 前後（+1 前方 / -1 後方）・左右（-1 左 / +1 右） */
const QUADRANTS: ReadonlyArray<{ bit: number; fwd: number; side: number }> = [
  { bit: 1, fwd: 1, side: -1 },
  { bit: 2, fwd: 1, side: 1 },
  { bit: 4, fwd: -1, side: -1 },
  { bit: 8, fwd: -1, side: 1 },
];

/**
 * 損傷ビットと耐久比から凹みと歪み量を求める
 * 損傷度 s = clamp(1 - hp / maxHp, 0, 1)（爆発済みは 1）。損傷した象限の角に半径 (0.5 + 0.5 s) W・深さ 0.45 + 0.55 s の凹み。
 * @param damageMask 4 象限の損傷ビット
 * @param hpRatio 耐久比 (hp / maxHp)
 * @param lengthMeters 車両の表示全長 [m]
 * @param widthMeters 車両の表示幅 [m]
 * @param exploded 爆発済みか
 * @returns 凹みと歪み量
 */
export function computeVehicleDentState(
  damageMask: number,
  hpRatio: number,
  lengthMeters: number,
  widthMeters: number,
  exploded: boolean,
): VehicleDentState {
  const ratio = Number.isFinite(hpRatio) ? hpRatio : 1;
  const s = exploded ? 1 : Math.max(0, Math.min(1, 1 - ratio));
  const dents: VehicleDent[] = [];
  for (const q of QUADRANTS) {
    // 象限ビットが立っていなければ凹みなし
    if (Math.floor(damageMask / q.bit) % 2 === 0) continue;
    dents.push({
      x: q.fwd * 0.38 * lengthMeters,
      z: q.side * 0.32 * widthMeters,
      radius: (DENT_RADIUS_BASE + DENT_RADIUS_GROW * s) * widthMeters,
      depth: DENT_DEPTH_BASE + DENT_DEPTH_GROW * s,
    });
  }
  return { dents, crumple: s < CRUMPLE_THRESHOLD ? 0 : s };
}

const DENT_VERTEX_HEADER = `
uniform float uCrumple;
uniform float uSliceCount;
varying vec2 vDentLocal;
`;
// 上のスライスほど水平に不規則にずらし、屋根を少し沈めて潰れた歪みを出す
const DENT_VERTEX_BODY = `#include <begin_vertex>
vDentLocal = position.xz;
float dentSlice = floor(uv.x * uSliceCount);
float dentT = dentSlice / max(1.0, uSliceCount - 1.0);
vec2 dentJitter = vec2(fract(sin(dentSlice * 12.9898) * 43758.5453), fract(sin(dentSlice * 78.233) * 43758.5453)) - 0.5;
transformed.xz += dentJitter * uCrumple * 0.14 * smoothstep(0.3, 1.0, dentT);
transformed.y -= uCrumple * 0.16 * dentT;
`;
const DENT_FRAGMENT_HEADER = `
uniform vec4 uDents[${MAX_VEHICLE_DENTS}];
uniform vec2 uDentSize;
uniform float uSliceCount;
uniform float uCrumple;
varying vec2 vDentLocal;
`;
// 凹みの中心から外側のテクスチャを引き込み（輪郭が内側へ削れる）、中心ほど暗く・縁に折れ目のハイライト。損傷度で擦り傷を散らす
const DENT_MAP_FRAGMENT = `
#ifdef USE_MAP
  vec2 dentUv = vMapUv;
  float dentShade = 1.0;
  float dentSliceIdx = floor(vMapUv.x * uSliceCount);
  for (int i = 0; i < ${MAX_VEHICLE_DENTS}; i++) {
    vec4 d = uDents[i];
    if (d.w <= 0.0) continue;
    vec2 rel = vDentLocal - d.xy;
    float r = length(rel) / d.z;
    if (r >= 1.0) continue;
    float k = 1.0 - r * r;
    float a = d.w * k * k;
    vec2 dir = rel / max(length(rel), 1e-3);
    vec2 pull = dir * a * d.z * 0.45;
    dentUv += vec2(-pull.y / (uDentSize.y * uSliceCount), -pull.x / uDentSize.x);
    dentShade *= 1.0 - 0.6 * a;
    dentShade += 0.32 * d.w * smoothstep(0.6, 0.78, r) * (1.0 - smoothstep(0.78, 0.95, r));
  }
  dentUv.x = clamp(dentUv.x, dentSliceIdx / uSliceCount + 1e-4, (dentSliceIdx + 1.0) / uSliceCount - 1e-4);
  vec4 sampledDiffuseColor = texture2D(map, dentUv);
  diffuseColor *= sampledDiffuseColor;
  float dentScratch = step(0.85, fract(sin(dot(floor(vDentLocal * 7.0), vec2(12.9898, 78.233))) * 43758.5453));
  diffuseColor.rgb *= dentShade * (1.0 - dentScratch * uCrumple * 0.45);
#endif
`;

const SOOT_FRAGMENT_HEADER = `
uniform float uSoot;
uniform vec2 uSootSeed;
uniform sampler2D uSootNoise;
`;
// 車体のローカル座標のノイズで煤のマスクを作り、明るい部分の艶を抑えてから黒ずませる（量 0 なら何もしない）
const SOOT_FRAGMENT = `
#ifdef USE_MAP
  if (uSoot > 0.0) {
    float sootN = texture2D(uSootNoise, vDentLocal * ${SOOT_NOISE_UV_PER_METER.toFixed(4)} + uSootSeed).r;
    float sootE0 = 1.0 - uSoot * ${SOOT_SPREAD.toFixed(4)};
    float sootMask = smoothstep(sootE0, sootE0 + ${SOOT_EDGE.toFixed(4)}, sootN);
    float sootLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    diffuseColor.rgb *= 1.0 - ${SOOT_MATTE.toFixed(4)} * uSoot * smoothstep(0.55, 1.0, sootLuma);
    diffuseColor.rgb *= 1.0 - ${SOOT_DARKEN.toFixed(4)} * sootMask;
  }
#endif
`;

/**
 * 車両の積層スプライトマテリアルへ凹み・歪みシェーダを注入する
 * 煤を有効にすると同じ差し込みで黒ずみと艶消しを加える（プログラムは煤ありの 1 種類だけ増える。量は uniform）。
 * @param material 車両の積層マテリアル（map を持つ MeshLambertMaterial）
 * @param options 注入オプション
 * @returns uniform（material.userData.dentUniforms にも保持）
 */
export function attachVehicleDentShader(
  material: THREE.MeshLambertMaterial,
  options: VehicleDentShaderOptions = {},
): VehicleDentUniforms {
  const soot = options.soot ?? false;
  const uniforms: VehicleDentUniforms = {
    uDents: { value: Array.from({ length: MAX_VEHICLE_DENTS }, () => new THREE.Vector4(0, 0, 1, 0)) },
    uDentSize: { value: new THREE.Vector2(4, 2) },
    uSliceCount: { value: 1 },
    uCrumple: { value: 0 },
    uSoot: { value: 0 },
    uSootSeed: { value: new THREE.Vector2(0, 0) },
  };
  material.userData.dentUniforms = uniforms;
  /**
   * 頂点・フラグメントシェーダへの凹み処理の注入
   * @param shader コンパイル前のシェーダ
   */
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    if (soot) shader.uniforms.uSootNoise = { value: getSmokeNoiseTexture() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${DENT_VERTEX_HEADER}`)
      .replace('#include <begin_vertex>', DENT_VERTEX_BODY);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${DENT_FRAGMENT_HEADER}${soot ? SOOT_FRAGMENT_HEADER : ''}`)
      .replace('#include <map_fragment>', soot ? DENT_MAP_FRAGMENT + SOOT_FRAGMENT : DENT_MAP_FRAGMENT);
  };
  /**
   * 凹み版のプログラムキャッシュキー
   * @returns キャッシュキー
   */
  material.customProgramCacheKey = () => (soot ? 'vehicle-dent-soot' : 'vehicle-dent');
  material.needsUpdate = true;
  return uniforms;
}

/**
 * 車両 ID から煤の模様のずらしを決める（車両ごとに模様を変える。決定論的）
 * @param uniforms 凹みシェーダの uniform
 * @param vehicleId 車両 ID
 */
export function setVehicleSootSeed(uniforms: VehicleDentUniforms, vehicleId: string): void {
  let h = 2166136261;
  for (let i = 0; i < vehicleId.length; i++) h = Math.imul(h ^ vehicleId.charCodeAt(i), 16777619);
  uniforms.uSootSeed.value.set((h & 0xffff) / 65536, ((h >>> 16) & 0xffff) / 65536);
}

/**
 * 凹み状態を uniform へ書き込む（使わない枠は深さ 0）
 * @param uniforms 凹みシェーダの uniform
 * @param state 凹み状態
 * @param sliceCount 積層のスライス枚数
 * @param lengthMeters 車両の表示全長 [m]
 * @param widthMeters 車両の表示幅 [m]
 */
export function updateVehicleDentUniforms(
  uniforms: VehicleDentUniforms,
  state: VehicleDentState,
  sliceCount: number,
  lengthMeters: number,
  widthMeters: number,
): void {
  for (let i = 0; i < MAX_VEHICLE_DENTS; i++) {
    const d = state.dents[i];
    if (d) uniforms.uDents.value[i].set(d.x, d.z, d.radius, d.depth);
    else uniforms.uDents.value[i].set(0, 0, 1, 0);
  }
  uniforms.uDentSize.value.set(lengthMeters, widthMeters);
  uniforms.uSliceCount.value = Math.max(1, sliceCount);
  uniforms.uCrumple.value = state.crumple;
}
