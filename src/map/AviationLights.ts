import * as THREE from 'three';

/**
 * 航空障害灯（visual_update_daytime_tokyo_spec §5.3）
 * 全灯を 1 つの InstancedMesh（加算合成の水平な円板）で描く。点滅は頂点シェーダで時間から計算し、街全体で同期させる。
 */

/** 点滅の周期・1 周期のうち点灯している時間 [s]（中光度赤色航空障害灯: 毎分 40 回） */
export const AVIATION_BLINK_PERIOD_SEC = 1.5;
export const AVIATION_BLINK_ON_SEC = 0.5;
const AVIATION_LIGHT_HEX = 0xff2a1a;
const DISC_SEGMENTS = 16;

/** 航空障害灯の uniform */
export type AviationLightUniforms = {
  uTime: { value: number };
  uRadius: { value: number };
  uIntensity: { value: number };
};

const VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uRadius;
varying float vEdge;
varying float vOn;
void main() {
  vEdge = length(position.xz);
  float phase = mod(uTime, ${AVIATION_BLINK_PERIOD_SEC.toFixed(2)});
  vOn = 1.0 - smoothstep(${(AVIATION_BLINK_ON_SEC - 0.1).toFixed(2)}, ${AVIATION_BLINK_ON_SEC.toFixed(2)}, phase);
  vec4 world = modelMatrix * instanceMatrix * vec4(position * uRadius, 1.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform float uIntensity;
uniform vec3 uColor;
varying float vEdge;
varying float vOn;
void main() {
  float core = 1.0 - smoothstep(0.0, 1.0, vEdge);
  gl_FragColor = vec4(uColor * core * core * uIntensity * vOn, 1.0);
}
`;

/**
 * 航空障害灯の InstancedMesh を作る
 * @param positions 位置 [x, 高さ, y] の列
 * @param radius 円板の半径 [m]
 * @param intensity 強さ
 * @returns InstancedMesh（灯が 0 件なら null）
 */
export function createAviationLightsMesh(
  positions: ReadonlyArray<readonly [number, number, number]>,
  radius: number,
  intensity: number,
): THREE.InstancedMesh | null {
  if (positions.length === 0) return null;
  const geo = new THREE.CircleGeometry(1, DISC_SEGMENTS);
  geo.rotateX(-Math.PI / 2);
  const uniforms: AviationLightUniforms & { uColor: { value: THREE.Color } } = {
    uTime: { value: 0 },
    uRadius: { value: radius },
    uIntensity: { value: intensity },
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
