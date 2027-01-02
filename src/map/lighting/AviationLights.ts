import * as THREE from 'three';
import { smoothstep } from '../../domain/math/scalar';

/**
 * 航空障害灯（visual_update_daytime_tokyo.md §5.3）
 * 全灯を 1 つの InstancedMesh（加算合成の水平な円板）で描く。点滅は頂点シェーダで時間から計算し、街全体で同期させる。
 * 時間帯に関係なく常にゆっくり点滅し、芯・にじみ・4 方向の光条のグレアを 1 枚の円板で描く。
 */

/** 点滅の周期・1 周期のうち点灯している時間（立ち下がりの始まり）[s]（毎分 25 回のゆっくりした点滅） */
export const AVIATION_BLINK_PERIOD_SEC = 2.4;
export const AVIATION_BLINK_ON_SEC = 1;
/** 点滅の立ち上がり・立ち下がりの時間 [s] */
export const AVIATION_BLINK_RISE_SEC = 0.3;
export const AVIATION_BLINK_FALL_SEC = 0.5;
/** グレアの円板の半径（灯の半径に対する倍率） */
export const AVIATION_GLARE_SCALE = 2.0;
const AVIATION_LIGHT_HEX = 0xff2a1a;
const DISC_SEGMENTS = 16;

/** 航空障害灯の uniform */
export type AviationLightUniforms = {
  uTime: { value: number };
  uRadius: { value: number };
  uIntensity: { value: number };
};

/**
 * 点滅の明るさ（シェーダと同じ式。位相 0〜立ち上がりで 0→1、点灯の終わりから立ち下がりで 1→0）
 * 位相は経過時間に立ち上がりの時間を足して求め、経過時間 0 で点灯し切っているようにする（時間を進めない 3D 簡易プレビューでも見える）。
 * @param timeSec 経過時間 [s]
 * @returns 0..1
 */
export function aviationBlinkLevel(timeSec: number): number {
  const t = timeSec + AVIATION_BLINK_RISE_SEC;
  const phase = ((t % AVIATION_BLINK_PERIOD_SEC) + AVIATION_BLINK_PERIOD_SEC) % AVIATION_BLINK_PERIOD_SEC;
  const rise = smoothstep(0, AVIATION_BLINK_RISE_SEC, phase);
  const fall = 1 - smoothstep(AVIATION_BLINK_ON_SEC, AVIATION_BLINK_ON_SEC + AVIATION_BLINK_FALL_SEC, phase);
  return rise * fall;
}

const VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uRadius;
varying vec2 vLocal;
varying float vOn;
void main() {
  vLocal = position.xz;
  float phase = mod(uTime + ${AVIATION_BLINK_RISE_SEC.toFixed(2)}, ${AVIATION_BLINK_PERIOD_SEC.toFixed(2)});
  vOn = smoothstep(0.0, ${AVIATION_BLINK_RISE_SEC.toFixed(2)}, phase)
    * (1.0 - smoothstep(${AVIATION_BLINK_ON_SEC.toFixed(2)}, ${(AVIATION_BLINK_ON_SEC + AVIATION_BLINK_FALL_SEC).toFixed(2)}, phase));
  vec4 world = modelMatrix * instanceMatrix * vec4(position * uRadius * ${AVIATION_GLARE_SCALE.toFixed(1)}, 1.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform float uIntensity;
uniform vec3 uColor;
varying vec2 vLocal;
varying float vOn;
void main() {
  float e = length(vLocal);
  float coreEdge = e * 6.0;
  float core = 1.0 - smoothstep(0.0, 1.0, coreEdge);
  float outer = max(0.0, 1.0 - e * 1.35);
  float halo = 0.11 * outer * outer * outer * outer;
  float streak = 0.045 * outer * outer * outer * (exp(-abs(vLocal.x) * 72.0) + exp(-abs(vLocal.y) * 72.0));
  float glow = core * core * 1.05 + halo + streak;
  vec3 col = mix(uColor, vec3(1.0, 0.72, 0.62), core * core * 0.45);
  gl_FragColor = vec4(col * glow * uIntensity * vOn, 1.0);
}
`;

/**
 * 航空障害灯の大きさ・強さ・点滅の時間を持つ uniform を作る
 * @param radius 灯の半径 [m]
 * @param intensity 強さ
 * @returns uniform
 */
export function createAviationLightUniforms(radius: number, intensity: number): AviationLightUniforms {
  return { uTime: { value: 0 }, uRadius: { value: radius }, uIntensity: { value: intensity } };
}

/**
 * 航空障害灯の InstancedMesh を作る
 * @param positions 位置 [x, 高さ, y] の列
 * @param radius 灯の半径 [m]（グレアの円板はこの AVIATION_GLARE_SCALE 倍）
 * @param intensity 強さ
 * @param shared ほかの灯と大きさ・強さ・点滅をそろえる uniform（省略時は専用に作る）
 * @returns InstancedMesh（灯が 0 件なら null）
 */
export function createAviationLightsMesh(
  positions: ReadonlyArray<readonly [number, number, number]>,
  radius: number,
  intensity: number,
  shared: AviationLightUniforms = createAviationLightUniforms(radius, intensity),
): THREE.InstancedMesh | null {
  if (positions.length === 0) return null;
  const geo = new THREE.CircleGeometry(1, DISC_SEGMENTS);
  geo.rotateX(-Math.PI / 2);
  const uniforms: AviationLightUniforms & { uColor: { value: THREE.Color } } = {
    ...shared,
    uColor: { value: new THREE.Color(AVIATION_LIGHT_HEX) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, positions.length);
  const m = new THREE.Matrix4();
  positions.forEach(([x, h, y], i) => {
    m.makeTranslation(x, h, y);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.name = 'aviationLights';
  mesh.userData.noOcclusion = true;
  mesh.userData.noSeeThrough = true;
  mesh.userData.aviationUniforms = uniforms;
  return mesh;
}

/**
 * 時間帯に合わせて灯の大きさ・強さを変える
 * @param mesh 航空障害灯のメッシュ
 * @param radius 半径 [m]
 * @param intensity 強さ
 */
export function setAviationLightLook(mesh: THREE.Object3D, radius: number, intensity: number): void {
  const u = mesh.userData.aviationUniforms as AviationLightUniforms | undefined;
  if (!u) return;
  u.uRadius.value = radius;
  u.uIntensity.value = intensity;
}

/**
 * 点滅の時間を進める
 * @param mesh 航空障害灯のメッシュ
 * @param elapsedSec 経過時間 [s]
 */
export function setAviationLightTime(mesh: THREE.Object3D, elapsedSec: number): void {
  const u = mesh.userData.aviationUniforms as AviationLightUniforms | undefined;
  if (u) u.uTime.value = elapsedSec;
}
