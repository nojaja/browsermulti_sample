import * as THREE from 'three';
import {
  CLOUD_EDGE0,
  CLOUD_EDGE1,
  CLOUD_NOISE_SIZE,
  CLOUD_SHADOW_DEPTH,
  CLOUD_TILE_METERS,
  CLOUD_WEIGHT_G,
  CLOUD_WEIGHT_R,
  cloudOffsetAt,
  cloudStrengthForTimeOfDay,
  DAPPLE_EDGE0,
  DAPPLE_EDGE1,
  DAPPLE_MIN_OPACITY,
  DAPPLE_TILE_METERS,
  dappleSwayAt,
  getCloudNoiseData,
} from '../../domain/placement/cloudShadow';
import { getVegetationShadowMaterial } from './WorldShadowBuilder';

/**
 * 動く光と影のシェーダ（visual_update_daytime_tokyo_spec §7.1・§7.2）
 *
 * 雲の影: ワールドグループの光を受けるマテリアルへ、拡散光（直射）に 1 − 0.25 s を掛ける処理を差し込む。
 * 木漏れ日: 植物の影のマテリアルの不透明度を、ゆっくり揺れるノイズで 50〜100% に変調する。
 * どちらも起動時に 1 回だけ作る 256×256 のノイズテクスチャを 1 フェッチする。式はドメインの cloudShadowAt / dappledOpacityAt と同じ。
 */

/** 動く光と影の共有ユニフォーム（ゲーム本体・プレビュー・エディタで 1 組を使い回す） */
export interface WorldLightUniforms {
  uWlNoise: { value: THREE.Texture };
  /** 雲の流れのずれ [m]（ワールド X・Y） */
  uCloudOffset: { value: THREE.Vector2 };
  /** 拡散光を落とす最大の割合（0.25 × 雲の影の強さ。夕方・夜は 0） */
  uCloudDepth: { value: number };
  /** 葉の揺れによる木漏れ日の模様のずれ [m] */
  uDappleSway: { value: THREE.Vector2 };
}

/** 動く光と影を差し込む対象 */
export interface WorldLightOptions {
  cloudShadows: boolean;
  dappledLight: boolean;
}

let sharedNoiseTexture: THREE.DataTexture | null = null;
let sharedUniforms: WorldLightUniforms | null = null;

/**
 * 雲・木漏れ日のノイズテクスチャ（LINEAR・REPEAT。ドメインの標本化と同じ）
 * @returns 共有テクスチャ
 */
export function getWorldLightNoiseTexture(): THREE.DataTexture {
  if (sharedNoiseTexture) return sharedNoiseTexture;
  const tex = new THREE.DataTexture(getCloudNoiseData(), CLOUD_NOISE_SIZE, CLOUD_NOISE_SIZE, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  sharedNoiseTexture = tex;
  return tex;
}

/**
 * 共有ユニフォーム
 * @returns 動く光と影のユニフォーム
 */
export function getWorldLightUniforms(): WorldLightUniforms {
  sharedUniforms ??= {
    uWlNoise: { value: getWorldLightNoiseTexture() },
    uCloudOffset: { value: new THREE.Vector2() },
    uCloudDepth: { value: CLOUD_SHADOW_DEPTH },
    uDappleSway: { value: new THREE.Vector2() },
  };
  return sharedUniforms;
}

/**
 * 毎フレームの更新（雲の流れ・葉の揺れ・時間帯による雲の影の強さ）
 * @param uniforms 共有ユニフォーム
 * @param timeSec 時刻 [秒]
 * @param tod 時間帯
 */
export function updateWorldLightUniforms(uniforms: WorldLightUniforms, timeSec: number, tod: string): void {
  uniforms.uCloudOffset.value.set(cloudOffsetAt(timeSec, 'x'), cloudOffsetAt(timeSec, 'y'));
  uniforms.uCloudDepth.value = CLOUD_SHADOW_DEPTH * cloudStrengthForTimeOfDay(tod);
  uniforms.uDappleSway.value.set(dappleSwayAt(timeSec, 'x'), dappleSwayAt(timeSec, 'y'));
}

/**
 * 小数を GLSL の float リテラルにする
 * @param v 値
 * @returns 小数点付きの文字列
 */
function glslFloat(v: number): string {
  return Number.isInteger(v) ? `${v}.0` : `${v}`;
}

const COMMON_INCLUDE = '#include <common>';
const PROJECT_VERTEX = '#include <project_vertex>';

/**
 * 頂点シェーダへワールド XZ の varying を足す
 * @param src 頂点シェーダ
 * @param varying varying の名前
 * @returns 差し込み後の頂点シェーダ
 */
function injectWorldXzVarying(src: string, varying: string): string {
  const header = `varying vec2 ${varying};\n`;
  const body = `${PROJECT_VERTEX}
vec4 ${varying}World = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
${varying}World = instanceMatrix * ${varying}World;
#endif
${varying} = (modelMatrix * ${varying}World).xz;
`;
  const withHeader = src.includes(COMMON_INCLUDE)
    ? src.replace(COMMON_INCLUDE, `${COMMON_INCLUDE}\n${header}`)
    : header + src;
  return withHeader.replace(PROJECT_VERTEX, body);
}

/**
 * フラグメントシェーダの先頭（common の後）へ宣言を足す
 * @param src フラグメントシェーダ
 * @param header 宣言
 * @returns 差し込み後のフラグメントシェーダ
 */
function injectFragmentHeader(src: string, header: string): string {
  return src.includes(COMMON_INCLUDE) ? src.replace(COMMON_INCLUDE, `${COMMON_INCLUDE}\n${header}`) : header + src;
}

/** 雲の影: フラグメントの宣言 */
const CLOUD_FRAGMENT_HEADER = `uniform sampler2D uWlNoise;
uniform vec2 uCloudOffset;
uniform float uCloudDepth;
varying vec2 vCloudXZ;
`;

/** 雲の影: 直射の拡散光に 1 − depth × smoothstep(e0, e1, n) を掛ける（ドメインの cloudShadeFactor と同じ式） */
export const CLOUD_SHADOW_FRAGMENT = `#include <lights_fragment_end>
{
  vec4 cloudTex = texture2D(uWlNoise, (vCloudXZ - uCloudOffset) / ${glslFloat(CLOUD_TILE_METERS)});
  float cloudN = cloudTex.r * ${glslFloat(CLOUD_WEIGHT_R)} + cloudTex.g * ${glslFloat(CLOUD_WEIGHT_G)};
  reflectedLight.directDiffuse *= 1.0 - uCloudDepth * smoothstep(${glslFloat(CLOUD_EDGE0)}, ${glslFloat(CLOUD_EDGE1)}, cloudN);
}
`;

/** 木漏れ日: フラグメントの宣言 */
const DAPPLE_FRAGMENT_HEADER = `uniform sampler2D uWlNoise;
uniform vec2 uDappleSway;
varying vec2 vDappleXZ;
`;

/** 木漏れ日: 影の不透明度を 50〜100% に変調する（ドメインの dappledOpacityAt と同じ式） */
export const DAPPLE_FRAGMENT = `{
  vec4 dappleTex = texture2D(uWlNoise, (vDappleXZ + uDappleSway) / ${glslFloat(DAPPLE_TILE_METERS)});
  float dappleN = dappleTex.r * ${glslFloat(CLOUD_WEIGHT_R)} + dappleTex.g * ${glslFloat(CLOUD_WEIGHT_G)};
  diffuseColor.a *= ${glslFloat(DAPPLE_MIN_OPACITY)} + ${glslFloat(1 - DAPPLE_MIN_OPACITY)} * smoothstep(${glslFloat(DAPPLE_EDGE0)}, ${glslFloat(DAPPLE_EDGE1)}, dappleN);
}
#include <opaque_fragment>
`;

/**
 * 既存の差し込み（透かし窓・草の風揺れ等）を残したまま、シェーダの差し込みを 1 つ足す
 * @param material 対象マテリアル
 * @param flag 二重適用を防ぐ userData のキー
 * @param cacheKey プログラムキャッシュキーに足す名前
 * @param inject 差し込み（対象のチャンクが無いシェーダでは何もしない）
 */
function chainShaderInjection(
  material: THREE.Material,
  flag: string,
  cacheKey: string,
  inject: (shader: THREE.WebGLProgramParametersWithUniforms) => void,
): void {
  if (material.userData[flag]) return;
  material.userData[flag] = true;
  const prevOnBeforeCompile = material.onBeforeCompile.bind(material);
  const prevCacheKey = material.customProgramCacheKey.bind(material);
  /**
   * 既存の差し込みの後に足す
   * @param shader コンパイル前のシェーダ
   * @param renderer レンダラー
   */
  material.onBeforeCompile = (shader, renderer) => {
    prevOnBeforeCompile(shader, renderer);
    inject(shader);
  };
  /**
   * 差し込み版を別プログラムとしてキャッシュする
   * @returns プログラムキャッシュキー
   */
  material.customProgramCacheKey = () => `${prevCacheKey()}|${cacheKey}`;
  material.needsUpdate = true;
}

/**
 * 光を受けるマテリアルか（雲の影は直射の拡散光に掛けるため）
 * @param material マテリアル
 * @returns Lambert・Phong・Standard なら true
 */
function isLitMaterial(material: THREE.Material): boolean {
  const m = material as THREE.Material & {
    isMeshLambertMaterial?: boolean;
    isMeshPhongMaterial?: boolean;
    isMeshStandardMaterial?: boolean;
  };
  return Boolean(m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial);
}

/**
 * マテリアルへ雲の影を差し込む（光を受けるマテリアルだけ）
 * @param material 対象マテリアル
 * @param uniforms 共有ユニフォーム
 */
export function attachCloudShadowShader(material: THREE.Material, uniforms: WorldLightUniforms): void {
  if (!isLitMaterial(material)) return;
  chainShaderInjection(material, 'cloudShadowAttached', 'cloud-shadow', (shader) => {
    if (
      !shader.fragmentShader.includes('#include <lights_fragment_end>') ||
      !shader.vertexShader.includes(PROJECT_VERTEX)
    ) {
      return;
    }
    Object.assign(shader.uniforms, {
      uWlNoise: uniforms.uWlNoise,
      uCloudOffset: uniforms.uCloudOffset,
      uCloudDepth: uniforms.uCloudDepth,
    });
    shader.vertexShader = injectWorldXzVarying(shader.vertexShader, 'vCloudXZ');
    shader.fragmentShader = injectFragmentHeader(shader.fragmentShader, CLOUD_FRAGMENT_HEADER).replace(
      '#include <lights_fragment_end>',
      CLOUD_SHADOW_FRAGMENT,
    );
  });
}

/**
 * マテリアルへ木漏れ日を差し込む（影の不透明度を変調する）
 * @param material 植物の影のマテリアル
 * @param uniforms 共有ユニフォーム
 */
export function attachDappledLightShader(material: THREE.Material, uniforms: WorldLightUniforms): void {
  chainShaderInjection(material, 'dappledLightAttached', 'dappled-light', (shader) => {
    if (
      !shader.fragmentShader.includes('#include <opaque_fragment>') ||
      !shader.vertexShader.includes(PROJECT_VERTEX)
    ) {
      return;
    }
    Object.assign(shader.uniforms, { uWlNoise: uniforms.uWlNoise, uDappleSway: uniforms.uDappleSway });
    shader.vertexShader = injectWorldXzVarying(shader.vertexShader, 'vDappleXZ');
    shader.fragmentShader = injectFragmentHeader(shader.fragmentShader, DAPPLE_FRAGMENT_HEADER).replace(
      '#include <opaque_fragment>',
      DAPPLE_FRAGMENT,
    );
  });
}

/**
 * ワールドグループへ動く光と影を差し込む（構築の直後、シェーダの事前コンパイルより前に呼ぶ）
 * 雲の影はグループ内の光を受ける全マテリアル、木漏れ日は植物の影の共有マテリアルへ差し込む。
 * @param group ワールドグループ
 * @param uniforms 共有ユニフォーム
 * @param options 差し込む機能
 */
export function applyWorldLightToGroup(
  group: THREE.Object3D,
  uniforms: WorldLightUniforms,
  options: WorldLightOptions,
): void {
  if (options.cloudShadows) {
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) attachCloudShadowShader(material, uniforms);
    });
  }
  if (options.dappledLight) attachDappledLightShader(getVegetationShadowMaterial(), uniforms);
}
