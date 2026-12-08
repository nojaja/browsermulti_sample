import * as THREE from 'three';
import { SHADOW_DIR, SHADOW_LENGTH_PER_METER } from '../../domain/placement/projectedShadow';
import { FIXED_SUN, type SunState } from '../../domain/vfx/sunPath';
import { chainShaderInjection } from './ShaderChain';

/**
 * ワールドの投影影を今の太陽へずらす共有の状態（visual_update_daytime_tokyo_spec §10.6）
 *
 * 影の頂点は固定の太陽で投影した位置に置き、頂点ごとの影を落とす高さ shadowH を持つ。
 * 頂点シェーダで (今の影のずれ − 固定の影のずれ) × shadowH だけ水平にずらす（uniform 1 つ。作り直さない）。
 * 影の濃さは登録した共有マテリアルの不透明度にする。
 */

/** 影をずらす共有 uniform */
export interface SunShadowUniforms {
  /** 高さ 1m あたりの (今の影のずれ − 固定の影のずれ)（ワールド XY） */
  uShadowDelta: { value: THREE.Vector2 };
  /** 今の影の向き（ワールド XY の単位ベクトル。照り返し・屋上の影） */
  uSunDir: { value: THREE.Vector2 };
  /** 今の影の長さ（高さ 1m あたり） */
  uSunLength: { value: number };
  /** 今の影の濃さ（0〜1） */
  uSunStrength: { value: number };
}

const uniforms: SunShadowUniforms = {
  uShadowDelta: { value: new THREE.Vector2(0, 0) },
  uSunDir: { value: new THREE.Vector2(FIXED_SUN.dirX, FIXED_SUN.dirY) },
  uSunLength: { value: FIXED_SUN.lengthPerMeter },
  uSunStrength: { value: FIXED_SUN.strength },
};
const liveSun: SunState = { ...FIXED_SUN };

/** 濃さに合わせる影のマテリアル（元の不透明度と alphaTest） */
const registered: Array<{ material: THREE.Material; opacity: number; alphaTest: number }> = [];

/**
 * 共有 uniform
 * @returns uniform
 */
export function getSunShadowUniforms(): SunShadowUniforms {
  return uniforms;
}

/**
 * 今の太陽（影の場などが参照を持って読む。書き換えは setShadowSun だけ）
 * @returns 今の太陽
 */
export function getLiveSun(): Readonly<SunState> {
  return liveSun;
}

/**
 * マテリアルへ濃さを反映する
 * @param r 登録内容
 * @param r.material マテリアル
 * @param r.opacity 元の不透明度
 * @param r.alphaTest 元の alphaTest
 */
function applyStrength(r: { material: THREE.Material; opacity: number; alphaTest: number }): void {
  const s = liveSun.strength;
  r.material.opacity = r.opacity * s;
  if (r.alphaTest > 0) r.material.alphaTest = r.alphaTest * s;
  r.material.visible = s > 0.001;
}

/**
 * 今の太陽を設定する（uniform・登録した影のマテリアルの不透明度。割り当てなし）
 * @param sun 太陽の状態
 */
export function setShadowSun(sun: Readonly<SunState>): void {
  liveSun.dirX = sun.dirX;
  liveSun.dirY = sun.dirY;
  liveSun.lengthPerMeter = sun.lengthPerMeter;
  liveSun.strength = sun.strength;
  uniforms.uShadowDelta.value.set(
    sun.dirX * sun.lengthPerMeter - SHADOW_DIR.x * SHADOW_LENGTH_PER_METER,
    sun.dirY * sun.lengthPerMeter - SHADOW_DIR.y * SHADOW_LENGTH_PER_METER,
  );
  uniforms.uSunDir.value.set(sun.dirX, sun.dirY);
  uniforms.uSunLength.value = sun.lengthPerMeter;
  uniforms.uSunStrength.value = sun.strength;
  for (const r of registered) applyStrength(r);
}

const COMMON_INCLUDE = '#include <common>';
const PROJECT_VERTEX = '#include <project_vertex>';
/** 頂点シェーダの宣言 */
const VERTEX_HEADER = 'attribute float shadowH;\nuniform vec2 uShadowDelta;\n';
/** 斜面追従付きの頂点シェーダの宣言 */
const VERTEX_HEADER_SLOPE = 'attribute float shadowH;\nattribute vec2 shadowSlope;\nuniform vec2 uShadowDelta;\n';
/** project_vertex の後でビュー空間の位置をずらす（project_vertex は残し、後から差し込むシェーダが使えるようにする） */
const VERTEX_SHIFT = `${PROJECT_VERTEX}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, 0.0, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`;
/** project_vertex の後でビュー空間の位置を斜面の傾きに沿ってずらす */
const VERTEX_SHIFT_SLOPE = `${PROJECT_VERTEX}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, dot(shadowSlope, uShadowDelta) * shadowH, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`;

/**
 * 影のマテリアルへ、今の太陽へずらす頂点シェーダを差し込み、濃さの対象に登録する（1 回だけ）
 * @param material 影の共有マテリアル（作った直後。不透明度・alphaTest は濃さ 1 の値）
 * @param withSlope 斜面勾配属性 shadowSlope に沿って Y も追従させる場合は true
 */
export function applySunShadow(material: THREE.Material, withSlope = false): void {
  if (material.userData.sunShadowAttached) return;
  const header = withSlope ? VERTEX_HEADER_SLOPE : VERTEX_HEADER;
  const shift = withSlope ? VERTEX_SHIFT_SLOPE : VERTEX_SHIFT;
  chainShaderInjection(material, 'sunShadowAttached', withSlope ? 'sunShadowSlope' : 'sunShadow', (shader) => {
    if (!shader.vertexShader.includes(PROJECT_VERTEX)) return;
    shader.uniforms.uShadowDelta = uniforms.uShadowDelta;
    shader.vertexShader = shader.vertexShader.includes(COMMON_INCLUDE)
      ? shader.vertexShader.replace(COMMON_INCLUDE, `${COMMON_INCLUDE}\n${header}`)
      : header + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(PROJECT_VERTEX, shift);
  });
  registerSunStrength(material);
}

/**
 * 影のマテリアルを太陽の濃さの対象に登録する（不透明度・alphaTest を濃さ倍にし、濃さ 0 では描かない）
 * @param material 影の共有マテリアル（作った直後。不透明度・alphaTest は濃さ 1 の値）
 */
export function registerSunStrength(material: THREE.Material): void {
  const r = { material, opacity: material.opacity, alphaTest: material.alphaTest };
  registered.push(r);
  applyStrength(r);
}
