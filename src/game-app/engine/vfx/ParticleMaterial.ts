import * as THREE from 'three';
import { getSmokeShadingUniforms, SMOKE_SHADING_FRAGMENT_FUNCS } from './SmokeShading';

// 煙のノイズ溶解と片側からの光（visual_update_daytime_tokyo.md §8.1）。SMOKE_SHADING が定義されたプールだけで有効
const SMOKE_VARYINGS = `varying float vSmoke;
varying vec2 vSmokeQ;
varying vec2 vSmokeSeed;
varying vec3 vSmokeAxX;
varying vec3 vSmokeAxY;
varying vec3 vSmokeAxZ;`;
const SMOKE_VERTEX_HEADER = `#ifdef SMOKE_SHADING
${SMOKE_VARYINGS}
#endif`;
// 板の座標（−1〜1）を回転（spin）後の向きで渡し、板のローカル軸をワールドの向きで渡す
const SMOKE_VERTEX_BODY = `#ifdef SMOKE_SHADING
vSmoke = (isGpu && aGpuExtra.w > 1.5) ? 1.0 : 0.0;
float smokeAng = isGpu ? aGpuExtra.x * gpuAge : 0.0;
float smokeCs = cos(smokeAng);
float smokeSn = sin(smokeAng);
vSmokeQ = mat2(smokeCs, smokeSn, -smokeSn, smokeCs) * (position.xy * 2.0);
vSmokeSeed = fract(aPosScale.xy * vec2(0.1373, 0.0917));
#ifdef USE_INSTANCING
mat3 smokeBasis = mat3(modelMatrix) * mat3(instanceMatrix);
#else
mat3 smokeBasis = mat3(modelMatrix);
#endif
vSmokeAxX = normalize(smokeBasis[0]);
vSmokeAxY = normalize(smokeBasis[1]);
vSmokeAxZ = normalize(smokeBasis[2]);
#endif`;
const SMOKE_FRAGMENT_HEADER = `#ifdef SMOKE_SHADING
varying float vGpuT;
${SMOKE_VARYINGS}
${SMOKE_SHADING_FRAGMENT_FUNCS}
#endif`;
const SMOKE_FRAGMENT_BODY = `#ifdef SMOKE_SHADING
if (vSmoke > 0.5) {
  diffuseColor.a *= smokeShadeAlpha(vSmokeQ, vSmokeSeed, vGpuT);
  diffuseColor.rgb *= smokeShadeLight(vSmokeQ, vSmokeAxX, vSmokeAxY, vSmokeAxZ);
}
#endif`;

/**
 * 合成方式ごとの粒子材質を作り、描画時にプールの時刻を参照するシェーダーを設定する。
 * @param additive 加算合成を使う場合は true、通常のアルファ合成は false
 * @param timeUniform プールが更新する経過秒数
 * @returns 粒子描画用マテリアル
 */
export function createParticleMaterial(
  additive: boolean,
  timeUniform: THREE.IUniform<number>,
): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: additive ? 0.95 : 0.82,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    // 加算合成は描く順で結果が変わらない（通常の合成は、重なりの順が変わるので 2 回のまま）
    forceSinglePass: additive,
  });
  /**
   * インスタンス単位の UV 矩形・フェードアルファ・GPU 物理アニメーションをシェーダへ組み込む。
   * @param shader Three.js シェーダパラメータ
   */
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    Object.assign(shader.uniforms, getSmokeShadingUniforms());
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
attribute vec4 aPosScale;
attribute vec4 aUvRect;
attribute vec4 aRotAlpha;
attribute vec4 aVelGrav;
attribute vec4 aTiming;
attribute vec4 aGpuExtra;
varying float vInstanceAlpha;
varying float vGpuT;
${SMOKE_VERTEX_HEADER}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float gpuAge = uTime - aTiming.x;
bool isGpu = aTiming.y > 0.0;
float gpuT = isGpu ? clamp(gpuAge / max(0.001, aTiming.y), 0.0, 1.0) : aRotAlpha.z;
vGpuT = gpuT;
if (isGpu) {
  if (gpuAge < 0.0 || gpuAge >= aTiming.y) {
    transformed = vec3(0.0);
    vInstanceAlpha = 0.0;
  } else {
    float blastFlag = floor(aGpuExtra.z / 10.0);
    float eased = blastFlag > 0.5 ? (1.0 - pow(1.0 - gpuT, 3.0)) : gpuT;
    float sc = mix(aTiming.z, aTiming.w, eased);
    bool isFirePlume = abs(aGpuExtra.w - 1.0) < 0.5;
    float ax = isFirePlume ? 0.92 : 1.0;
    float ay = isFirePlume ? 1.45 : 1.0;
    float ang = aGpuExtra.x * gpuAge;
    float cs = cos(ang);
    float sn = sin(ang);
    vec2 p2 = vec2(transformed.x * sc * ax, transformed.y * sc * ay);
    transformed.x = p2.x * cs - p2.y * sn;
    transformed.y = p2.x * sn + p2.y * cs;
    vInstanceAlpha = aGpuExtra.y * (1.0 - gpuT);
  }
} else {
  vInstanceAlpha = aRotAlpha.y;
}
${SMOKE_VERTEX_BODY}`,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
#ifdef USE_MAP
float fCount = max(1.0, aRotAlpha.w);
float fOff = fCount > 1.5 ? min(fCount - 1.0, floor(vGpuT * fCount)) : 0.0;
vMapUv = vec2(aUvRect.x + fOff * aUvRect.z, aUvRect.y) + uv * aUvRect.zw;
#endif`,
      )
      .replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
if (aTiming.y > 0.0 && uTime >= aTiming.x && (uTime - aTiming.x) < aTiming.y) {
  float a = uTime - aTiming.x;
  float dy = aVelGrav.y * a - 0.5 * aVelGrav.w * a * a;
  float dx = aVelGrav.x * a;
  float dz = aVelGrav.z * a;
  float gpuBounce = mod(aGpuExtra.z, 10.0);
  float floorY = aPosScale.z;
  if (mvPosition.y + dy < floorY && gpuBounce > 0.0) {
    dy = floorY - mvPosition.y + abs(mvPosition.y + dy - floorY) * gpuBounce;
    dx *= 0.75;
    dz *= 0.75;
  }
  mvPosition.xyz += vec3(dx, dy, dz);
}
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vInstanceAlpha;\n${SMOKE_FRAGMENT_HEADER}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\ndiffuseColor.a *= vInstanceAlpha;\n${SMOKE_FRAGMENT_BODY}`,
      );
  };
  return mat;
}
