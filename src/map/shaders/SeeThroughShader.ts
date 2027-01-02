import * as THREE from 'three';
import { meshHitsRay } from '../geometry/TriangleBlockRaycast';
import { chainShaderInjection } from './ShaderChain';

/**
 * See-Through（建物・高架の裏に隠れた自機の視認性確保。graphics_shadow_and_occlusion §2.3）
 *
 * 「カメラと自機の頭を結ぶ線」のそばにあり、かつ「見せたい地面」を隠している画素だけを Bayer 4×4 ディザで discard する。
 * 自機側は頭から上へ開く円錐、カメラ側は自機の周りの円を底とする円錐で、両方に入る画素（双円錐）が対象になる。
 * 進行方向と左右は、天井に覆われた道の真上だけを別に抜く。
 * 旧タイル描画 (ChunkRenderer) と v3 マップ描画 (V3SceneBuilder のワールドグループ) で共通に使う。
 */

/** 自機の周りの見せる範囲の半径の下限 [m] */
export const SEE_THROUGH_RADIUS_METERS = 14;
/** 見せる範囲の半径の、自機からカメラまでの高さに対する割合（引くほど広げる） */
const RADIUS_PER_CAMERA_HEIGHT = 0.4;
/** 近接カットの距離の、自機からカメラまでの高さに対する割合（これより近い物は画面の大半を覆う） */
const NEAR_CUT_PER_CAMERA_HEIGHT = 0.35;
/** 遮蔽度の補間速度 [1/秒] */
const OCCLUSION_FADE_RATE = 12;
/** 遮蔽判定で自機より手前とみなす距離の余裕 [m]（自機自身・足元の面を誤検出しないため） */
const OCCLUSION_MARGIN_METERS = 0.5;

/** 天井を調べる点の間隔 [m] */
export const CEILING_LANE_STEP_METERS = 4;
/** 1 つの向きで天井を調べる点の数（40m 先まで） */
export const CEILING_LANE_STEPS = 10;
/** 天井を調べる向きの数（前・左・右） */
export const CEILING_LANE_COUNT = 3;
const LANE_VALUES = CEILING_LANE_STEPS * CEILING_LANE_COUNT;
/** 道の上を抜く幅（片側）[m]。内側は全部抜き、外側へ向かって 0 まで下げる */
const LANE_HALF_WIDTH: Range = [6, 9];
/** 自機と同じ段の物を残す、頭からの高さ [m]（最も高い車両の屋根 4.1m = 頭から 3.3m。ここから上へ向かって抜く） */
export const LEVEL_CLEARANCE: Range = [4, 5];

/** 抜き量を変える範囲（始まりと終わり） */
type Range = readonly [number, number];

/**
 * 面の種類。mesh.userData.seeThroughKind に付ける（子にも効く。省略時は overhead）
 * - ground: 地面・擁壁・水面。線のそばだけを抜き、坂道や段差を消さない
 * - solid: 建物・塔。自機よりカメラ側にある分だけを抜き、奥と真横の建物を消さない
 * - overhead: 高架の床版など、道の上に架かる物
 * - foliage: 森・街路樹・公園の木。自機が隠れたときに周りを丸く抜き、天井の先読みの対象にはしない
 * - actor: 車・人物・タイヤ痕など動く物。自機と同じ段の物は残す
 */
export type SeeThroughKind = 'ground' | 'solid' | 'overhead' | 'foliage' | 'actor';

/** 種類ごとの抜き方 */
interface KindRule {
  /** 自機側の円錐の、頭のすぐ上での半径 [m] */
  coneBase: number;
  /** 自機側の円錐の、高さ 1m ごとの広がり [m] */
  coneSlope: number;
  /** 自機よりカメラ側にある分だけを抜くか */
  cameraSide: boolean;
  /** 自機の段より上なら円錐の外も抜くか */
  aboveLevel: boolean;
  /** 前と左右の道を覆う天井としても抜くか */
  ceiling: boolean;
  /** カメラのそばの面を抜くか */
  nearCut: boolean;
}

const KIND_RULES: Record<SeeThroughKind, KindRule> = {
  ground: { coneBase: 1.5, coneSlope: 0.25, cameraSide: false, aboveLevel: false, ceiling: false, nearCut: false },
  solid: { coneBase: 2, coneSlope: 3, cameraSide: true, aboveLevel: false, ceiling: false, nearCut: true },
  overhead: { coneBase: 1.5, coneSlope: 0.25, cameraSide: false, aboveLevel: true, ceiling: true, nearCut: true },
  foliage: { coneBase: 1.5, coneSlope: 0.25, cameraSide: false, aboveLevel: true, ceiling: false, nearCut: true },
  actor: { coneBase: 0, coneSlope: 0, cameraSide: false, aboveLevel: true, ceiling: true, nearCut: true },
};

/** See-Through シェーダのユニフォーム（全マテリアルで共有する） */
export interface SeeThroughUniforms {
  /** 自機の頭のワールド座標 */
  uPlayerHead: { value: THREE.Vector3 };
  /** 自機の周りの見せる範囲の半径 [m] */
  uReachMeters: { value: number };
  /** 遮蔽度（自機がカメラから隠れているか。時間で補間する） */
  uOccludedFactor: { value: number };
  /** 近接カットの距離 [m]（0 = 無効） */
  uNearCutMeters: { value: number };
  /** 自機が隠れていなくても近接カットを掛けるなら 1（開始のズーム） */
  uNearCutAlways: { value: number };
  /** 進行方向（東・南の単位ベクトル） */
  uLaneDir: { value: THREE.Vector2 };
  /** 調べた点に立ったときの頭の高さ [m]（点ごとに前・左・右の順） */
  uLaneFloor: { value: number[] };
  /** 調べた点が天井に覆われている度合い（並びは uLaneFloor と同じ。時間で補間する） */
  uLaneOpen: { value: number[] };
}

/** 前と左右の天井を調べた結果（点ごとに前・左・右の順） */
export interface CeilingSamples {
  /** 進行方向 [rad] */
  heading: number;
  /** 点に立ったときの頭の高さ [m] */
  floors: number[];
  /** 点が天井に覆われているか */
  covered: boolean[];
}

/** 毎フレームの透かしの状態 */
export interface SeeThroughState {
  /** 自機の頭のワールド座標 */
  head: THREE.Vector3;
  /** 自機の周りの見せる範囲の半径 [m] */
  radiusMeters: number;
  /** 近接カットの距離 [m] */
  nearCutMeters: number;
  /** 自機が隠れていなくても近接カットを掛けるか（省略時は掛けない） */
  nearCutAlways?: boolean;
  /** 自機が遮蔽物に隠れているか */
  occluded: boolean;
  /** 前と左右の天井（省略時は天井なし） */
  ceilings?: CeilingSamples;
}

/**
 * ユニフォームの生成
 * @returns 初期状態（非遮蔽）のユニフォーム
 */
export function createSeeThroughUniforms(): SeeThroughUniforms {
  return {
    uPlayerHead: { value: new THREE.Vector3() },
    uReachMeters: { value: SEE_THROUGH_RADIUS_METERS },
    uOccludedFactor: { value: 0 },
    uNearCutMeters: { value: 0 },
    uNearCutAlways: { value: 0 },
    uLaneDir: { value: new THREE.Vector2(1, 0) },
    uLaneFloor: { value: Array.from({ length: LANE_VALUES }, () => 0) },
    uLaneOpen: { value: Array.from({ length: LANE_VALUES }, () => 0) },
  };
}

/** 見せる範囲の縁をぼかす始まり（半径に対する割合） */
const REACH_SOFT_START = 0.7;
/** 自機よりカメラ側とみなす向き（自機からカメラへの向きとの cos）。奥と真横は 0 */
const CAMERA_SIDE_COS: Range = [0, 0.6];

/**
 * 数を GLSL の小数にする
 * @param value 数
 * @returns GLSL の表記
 */
function glsl(value: number): string {
  return value.toFixed(3);
}

/**
 * 範囲を GLSL の smoothstep の引数にする
 * @param range 範囲
 * @returns GLSL の表記
 */
function glslRange(range: Range): string {
  return range.map(glsl).join(', ');
}

/** フラグメントシェーダ先頭に追加する宣言・Bayer 4×4 閾値・抜き量の関数（computeSeeThroughFade と同じ式） */
export const SEE_THROUGH_FRAGMENT_HEADER = `
uniform vec3 uPlayerHead;
uniform float uReachMeters;
uniform float uOccludedFactor;
uniform float uNearCutMeters;
uniform float uNearCutAlways;
uniform vec2 uLaneDir;
uniform vec3 uLaneFloor[${CEILING_LANE_STEPS}];
uniform vec3 uLaneOpen[${CEILING_LANE_STEPS}];
varying vec3 vSeeThroughWorld;
float bayer4x4(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  int idx = y * 4 + x;
  if (idx == 0) return 0.0/16.0;
  if (idx == 1) return 8.0/16.0;
  if (idx == 2) return 2.0/16.0;
  if (idx == 3) return 10.0/16.0;
  if (idx == 4) return 12.0/16.0;
  if (idx == 5) return 4.0/16.0;
  if (idx == 6) return 14.0/16.0;
  if (idx == 7) return 6.0/16.0;
  if (idx == 8) return 3.0/16.0;
  if (idx == 9) return 11.0/16.0;
  if (idx == 10) return 1.0/16.0;
  if (idx == 11) return 9.0/16.0;
  if (idx == 12) return 15.0/16.0;
  if (idx == 13) return 7.0/16.0;
  if (idx == 14) return 13.0/16.0;
  return 5.0/16.0;
}

float seeThroughCenter(vec3 rel, vec3 cam, vec2 camDir, float coneBase, float coneSlope, bool cameraSide, bool aboveLevel) {
  float lat = distance(rel.xz, cam.xz * (rel.y / cam.y));
  float shown = lat * cam.y / max(cam.y - rel.y, 0.01);
  float reach = 1.0 - smoothstep(${glsl(REACH_SOFT_START)}, 1.0, shown / uReachMeters);
  float coneR = coneBase * min(rel.y, 1.0) + coneSlope * rel.y;
  float cone = coneR > 0.0 ? 1.0 - smoothstep(0.8, 1.0, lat / max(coneR, 0.001)) : 0.0;
  if (aboveLevel) cone = max(cone, smoothstep(${glslRange(LEVEL_CLEARANCE)}, rel.y));
  if (cameraSide) cone *= smoothstep(${glslRange(CAMERA_SIDE_COS)}, dot(rel.xz, camDir) / max(length(rel.xz), 0.001));
  return reach * cone * uOccludedFactor;
}
float seeThroughLane(float worldY, float along, float side, int lane) {
  float u = along / ${glsl(CEILING_LANE_STEP_METERS)} - 1.0;
  if (u < -1.0 || u > ${glsl(CEILING_LANE_STEPS)}) return 0.0;
  float at = clamp(u, 0.0, ${glsl(CEILING_LANE_STEPS - 1)});
  int i = int(min(at, ${glsl(CEILING_LANE_STEPS - 2)}));
  float k = at - float(i);
  float open = mix(uLaneOpen[i][lane], uLaneOpen[i + 1][lane], k);
  float headY = mix(uLaneFloor[i][lane], uLaneFloor[i + 1][lane], k);
  return open * (1.0 - smoothstep(${glslRange(LANE_HALF_WIDTH)}, abs(side)))
    * smoothstep(${glslRange(LEVEL_CLEARANCE)}, worldY - headY) * min(1.0, ${glsl(CEILING_LANE_STEPS)} - u);
}
float seeThroughLanes(vec3 rel, float worldY) {
  float ahead = dot(rel.xz, uLaneDir);
  float right = dot(rel.xz, vec2(-uLaneDir.y, uLaneDir.x));
  return max(seeThroughLane(worldY, ahead, right, 0),
    max(seeThroughLane(worldY, -right, ahead, 1), seeThroughLane(worldY, right, ahead, 2)));
}
float seeThroughNear(vec3 rel, vec3 cam, vec2 camDir) {
  if (uNearCutMeters <= 0.0 || rel.y <= 0.0) return 0.0;
  float gate = max(uNearCutAlways, uOccludedFactor * smoothstep(0.0, 1.0, dot(rel.xz, camDir)));
  return gate * (1.0 - smoothstep(0.7, 1.0, distance(rel, cam) / uNearCutMeters));
}
`;

/**
 * フラグメントシェーダの最後に入れる discard 処理
 * @param kind 面の種類
 * @returns GLSL
 */
export function seeThroughCutout(kind: SeeThroughKind): string {
  const rule = KIND_RULES[kind];
  const cone = [glsl(rule.coneBase), glsl(rule.coneSlope), rule.cameraSide, rule.aboveLevel].join(', ');
  return `
{
  vec3 stRel = vSeeThroughWorld - uPlayerHead;
  vec3 stCam = cameraPosition - uPlayerHead;
  vec2 stCamDir = stCam.xz / max(length(stCam.xz), 0.001);
  float stFade = 0.0;
  if (stRel.y > 0.0 && stCam.y > 0.0) stFade = seeThroughCenter(stRel, stCam, stCamDir, ${cone});
  ${rule.ceiling ? 'stFade = max(stFade, seeThroughLanes(stRel, vSeeThroughWorld.y));' : ''}
  ${rule.nearCut ? 'stFade = max(stFade, seeThroughNear(stRel, stCam, stCamDir));' : ''}
  if (stFade > max(bayer4x4(gl_FragCoord.xy), 0.01)) discard;
}
`;
}

/**
 * 近接カットの抜き量（シェーダと同じ式の参照実装）
 * カメラが高い建物の屋上や壁を突き抜ける高さにあると、その面が画面全体を覆うため、カメラのそばの面を抜く。
 * 距離の 7 割までは全部抜き、そこから外へ向かって 0 まで下げる。
 * @param distance カメラから画素までの距離 [m]
 * @param nearCutMeters 近接カットの距離 [m]（0 = 無効）
 * @returns 抜き量 (0..1)
 */
export function computeNearCutFade(distance: number, nearCutMeters: number): number {
  return nearCutMeters > 0 ? 1 - THREE.MathUtils.smoothstep(distance / nearCutMeters, 0.7, 1) : 0;
}

/** 自機の頭を原点とした、画素とカメラの位置関係 */
interface FadeView {
  rel: THREE.Vector3;
  cam: THREE.Vector3;
  /** 自機からカメラへの水平の向き */
  camDir: THREE.Vector2;
}

/**
 * 双円錐（カメラと自機を結ぶ線のそばで、自機の周りの地面を隠す範囲）の抜き量
 * @param rule 種類ごとの抜き方
 * @param view 画素とカメラの位置関係
 * @param view.rel 自機の頭から画素へのベクトル
 * @param view.cam 自機の頭からカメラへのベクトル
 * @param view.camDir 自機からカメラへの水平の向き
 * @param reachMeters 見せる範囲の半径 [m]
 * @returns 抜き量 (0..1)
 */
function centerFade(rule: KindRule, { rel, cam, camDir }: FadeView, reachMeters: number): number {
  const { smoothstep } = THREE.MathUtils;
  if (rel.y <= 0 || cam.y <= 0) return 0;
  const share = rel.y / cam.y;
  const lat = Math.hypot(rel.x - cam.x * share, rel.z - cam.z * share);
  // 視線を頭の高さまで延ばした点の、自機からの距離（この画素が隠している地面の位置）
  const shown = (lat * cam.y) / Math.max(cam.y - rel.y, 0.01);
  const reach = 1 - smoothstep(shown / reachMeters, REACH_SOFT_START, 1);
  const coneR = rule.coneBase * Math.min(rel.y, 1) + rule.coneSlope * rel.y;
  let cone = coneR > 0 ? 1 - smoothstep(lat / coneR, 0.8, 1) : 0;
  if (rule.aboveLevel) cone = Math.max(cone, smoothstep(rel.y, ...LEVEL_CLEARANCE));
  if (rule.cameraSide) {
    const cos = (rel.x * camDir.x + rel.z * camDir.y) / Math.max(Math.hypot(rel.x, rel.z), 0.001);
    cone *= smoothstep(cos, ...CAMERA_SIDE_COS);
  }
  return reach * cone;
}

/**
 * 1 つの向きの、天井に覆われた道の上の抜き量
 * @param uniforms 透かしの状態
 * @param worldY 画素の高さ [m]
 * @param along 向きに沿った自機からの距離 [m]
 * @param side 向きの線からの横の距離 [m]
 * @param lane 向き（0 = 前、1 = 左、2 = 右）
 * @returns 抜き量 (0..1)
 */
function laneFade(uniforms: SeeThroughUniforms, worldY: number, along: number, side: number, lane: number): number {
  const { smoothstep, clamp, lerp } = THREE.MathUtils;
  const u = along / CEILING_LANE_STEP_METERS - 1;
  if (u < -1 || u > CEILING_LANE_STEPS) return 0;
  const at = clamp(u, 0, CEILING_LANE_STEPS - 1);
  const i = Math.floor(Math.min(at, CEILING_LANE_STEPS - 2));
  const [a, b] = [i * CEILING_LANE_COUNT + lane, (i + 1) * CEILING_LANE_COUNT + lane];
  const open = lerp(uniforms.uLaneOpen.value[a], uniforms.uLaneOpen.value[b], at - i);
  const headY = lerp(uniforms.uLaneFloor.value[a], uniforms.uLaneFloor.value[b], at - i);
  const width = 1 - smoothstep(Math.abs(side), ...LANE_HALF_WIDTH);
  return open * width * smoothstep(worldY - headY, ...LEVEL_CLEARANCE) * Math.min(1, CEILING_LANE_STEPS - u);
}

/**
 * 画素の抜き量（シェーダと同じ式の参照実装）
 * @param kind 面の種類
 * @param point 画素のワールド座標
 * @param camera カメラのワールド座標
 * @param uniforms 透かしの状態
 * @returns 抜き量 (0..1)。Bayer 閾値 (0〜15/16) を超えた画素を discard する
 */
export function computeSeeThroughFade(
  kind: SeeThroughKind,
  point: THREE.Vector3,
  camera: THREE.Vector3,
  uniforms: SeeThroughUniforms,
): number {
  const rule = KIND_RULES[kind];
  const rel = point.clone().sub(uniforms.uPlayerHead.value);
  const cam = camera.clone().sub(uniforms.uPlayerHead.value);
  const camDir = new THREE.Vector2(cam.x, cam.z).divideScalar(Math.max(Math.hypot(cam.x, cam.z), 0.001));
  const occluded = uniforms.uOccludedFactor.value;
  const fades = [centerFade(rule, { rel, cam, camDir }, uniforms.uReachMeters.value) * occluded];
  if (rule.ceiling) {
    const { x: dx, y: dz } = uniforms.uLaneDir.value;
    const [ahead, right] = [rel.x * dx + rel.z * dz, rel.z * dx - rel.x * dz];
    fades.push(
      laneFade(uniforms, point.y, ahead, right, 0),
      laneFade(uniforms, point.y, -right, ahead, 1),
      laneFade(uniforms, point.y, right, ahead, 2),
    );
  }
  if (rule.nearCut && rel.y > 0) {
    const cameraSide = THREE.MathUtils.smoothstep(rel.x * camDir.x + rel.z * camDir.y, 0, 1);
    const gate = Math.max(uniforms.uNearCutAlways.value, occluded * cameraSide);
    fades.push(gate * computeNearCutFade(rel.distanceTo(cam), uniforms.uNearCutMeters.value));
  }
  return Math.max(...fades);
}

const COMMON_INCLUDE = '#include <common>';
const DITHERING_INCLUDE = '#include <dithering_fragment>';
/** 頂点シェーダ: ワールド座標を渡す（InstancedMesh は instanceMatrix 込み） */
export const SEE_THROUGH_VERTEX_HEADER = `
varying vec3 vSeeThroughWorld;
`;
const SEE_THROUGH_VERTEX_WORLD = `#include <project_vertex>
vec4 seeThroughWorld = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
seeThroughWorld = instanceMatrix * seeThroughWorld;
#endif
vSeeThroughWorld = (modelMatrix * seeThroughWorld).xyz;
`;

/**
 * マテリアルへ透かしのシェーダを 1 回だけ差し込み、ユニフォームを結び付ける
 * 適用時に needsUpdate で再コンパイルを要求するため、描画開始後に適用しても反映される。
 * 共有キャッシュ済みマテリアルに対して別セッションの uniforms で再適用された場合は、
 * 保持参照およびコンパイル済みシェーダの uniforms を最新へ差し替える。
 * @param material 対象マテリアル
 * @param uniforms 共有ユニフォーム
 * @param cacheKey プログラムキャッシュキーに足す名前
 * @param inject シェーダの書き換え（書き換えられないシェーダでは false を返す）
 */
export function bindSeeThroughShader(
  material: THREE.Material,
  uniforms: SeeThroughUniforms,
  cacheKey: string,
  inject: (shader: THREE.WebGLProgramParametersWithUniforms) => boolean,
): void {
  material.userData.seeThroughUniforms = uniforms;
  const compiled = material.userData.seeThroughCompiledShaders as
    | Array<{ uniforms: Record<string, unknown> }>
    | undefined;
  for (const shader of compiled ?? []) Object.assign(shader.uniforms, uniforms);
  if (compiled) return;
  const compiledShaders: Array<{ uniforms: Record<string, unknown> }> = [];
  material.userData.seeThroughCompiledShaders = compiledShaders;

  // 草の風揺れ・水面など既存の差し込みを消さないよう、先に呼んでから透かし窓を足す（env_water_grass_and_emergency_vfx.md §1.3）
  chainShaderInjection(material, 'seeThroughAttached', cacheKey, (shader) => {
    if (!inject(shader)) return;
    Object.assign(shader.uniforms, material.userData.seeThroughUniforms as SeeThroughUniforms);
    compiledShaders.push(shader);
  });
}

/**
 * ワールドのマテリアルへの See-Through 処理の差し込み
 * @param material 対象マテリアル（dithering_fragment を含む標準マテリアル。含まなければ何もしない）
 * @param uniforms 共有ユニフォーム
 * @param kind 面の種類
 */
export function attachSeeThroughShader(
  material: THREE.Material,
  uniforms: SeeThroughUniforms,
  kind: SeeThroughKind = 'overhead',
): void {
  bindSeeThroughShader(material, uniforms, `see-through-${kind}`, (shader) => {
    if (
      !shader.vertexShader.includes('#include <project_vertex>') ||
      !shader.fragmentShader.includes(DITHERING_INCLUDE)
    ) {
      return false;
    }
    shader.vertexShader = (
      shader.vertexShader.includes(COMMON_INCLUDE)
        ? shader.vertexShader.replace(COMMON_INCLUDE, `${COMMON_INCLUDE}\n${SEE_THROUGH_VERTEX_HEADER}`)
        : SEE_THROUGH_VERTEX_HEADER + shader.vertexShader
    ).replace('#include <project_vertex>', SEE_THROUGH_VERTEX_WORLD);
    shader.fragmentShader = (
      shader.fragmentShader.includes(COMMON_INCLUDE)
        ? shader.fragmentShader.replace(COMMON_INCLUDE, `${COMMON_INCLUDE}\n${SEE_THROUGH_FRAGMENT_HEADER}`)
        : SEE_THROUGH_FRAGMENT_HEADER + shader.fragmentShader
    ).replace(DITHERING_INCLUDE, `${seeThroughCutout(kind)}${DITHERING_INCLUDE}\n`);
    return true;
  });
}

/**
 * グループ内の全メッシュへの See-Through 適用
 * 面の種類は userData.seeThroughKind で決まり、子へ引き継ぐ。1 つのマテリアルの種類は 1 つなので、種類の違う面はマテリアルを分ける。
 * @param group 対象グループ
 * @param uniforms 共有ユニフォーム
 * @param inherited 親の面の種類
 */
export function applySeeThroughToGroup(
  group: THREE.Object3D,
  uniforms: SeeThroughUniforms,
  inherited: SeeThroughKind = 'overhead',
): void {
  const kind = (group.userData.seeThroughKind as SeeThroughKind | undefined) ?? inherited;
  const { material } = group as THREE.Mesh;
  if ((group as THREE.Mesh).isMesh && !group.userData.noSeeThrough) {
    for (const m of Array.isArray(material) ? material : [material]) attachSeeThroughShader(m, uniforms, kind);
  }
  for (const child of group.children) applySeeThroughToGroup(child, uniforms, kind);
}

/**
 * 自機からカメラまでの高さに合わせた、見せる範囲の半径と近接カットの距離
 * @param cameraY カメラのワールド高さ [m]
 * @param headY 自機の頭のワールド高さ [m]
 * @returns 見せる範囲の半径 [m] と近接カットの距離 [m]
 */
export function computeSeeThroughReach(
  cameraY: number,
  headY: number,
): { radiusMeters: number; nearCutMeters: number } {
  const rise = Math.max(0, cameraY - headY);
  return {
    radiusMeters: Math.max(SEE_THROUGH_RADIUS_METERS, rise * RADIUS_PER_CAMERA_HEIGHT),
    nearCutMeters: rise * NEAR_CUT_PER_CAMERA_HEIGHT,
  };
}

/**
 * 自機を映すカメラでの、See-Through の状態（ゲーム本体・プレビュー共通）
 * @param camera 描画カメラ（matrixWorld は更新済み）
 * @param head 自機の判定点（頭付近のワールド座標）
 * @returns 遮蔽の有無を除いた状態
 */
export function computeSeeThroughView(camera: THREE.Camera, head: THREE.Vector3): Omit<SeeThroughState, 'occluded'> {
  return { head, ...computeSeeThroughReach(camera.matrixWorld.elements[13], head.y) };
}

const occlusionRay = new THREE.Raycaster();
const occlusionDir = new THREE.Vector3();
const occlusionHitsBuf: THREE.Intersection[] = [];

/**
 * 道を覆う天井になる種類か（種類の印が無い物は高架などとみなす）
 * @param node ノード
 * @returns 天井になるなら true
 */
function isCeilingKind(node: THREE.Object3D): boolean {
  const kind = node.userData.seeThroughKind as SeeThroughKind | undefined;
  return kind === undefined || KIND_RULES[kind].ceiling;
}

/**
 * 可視かつ遮蔽対象（noOcclusion でない）のメッシュのみに対してレイ交差を判定し、1件でも当たれば即 true を返す。
 * Three.js の intersectObject(..., true) は非表示オブジェクトや草等の InstancedMesh 全インスタンスを走査して重いため、
 * 再帰的に visible と userData.noOcclusion を枝刈りし、統合メッシュは三角形ブロックの外接箱でも枝刈りする。
 * @param node 走査対象ノード
 * @param ceilingOnly 道を覆う天井になる種類（高架など）だけを調べるか
 * @returns 遮蔽物にヒットすれば true
 */
function hasRayOcclusionHit(node: THREE.Object3D, ceilingOnly: boolean): boolean {
  if (!node.visible || node.userData.noOcclusion) return false;
  if (ceilingOnly && !isCeilingKind(node)) return false;
  if ((node as THREE.Mesh).isMesh && meshHitsRay(node as THREE.Mesh, occlusionRay, occlusionHitsBuf)) return true;
  const children = node.children;
  for (let i = 0; i < children.length; i++) {
    if (hasRayOcclusionHit(children[i], ceilingOnly)) return true;
  }
  return false;
}

/**
 * カメラから自機までの遮蔽判定
 * カメラ→自機の線分上に、自機より手前で交差する面があれば遮蔽とみなす。
 * 南隣が建物タイルかどうかだけでは判定できない、高架の床版や建物の張り出しの下も検出するため。
 * @param cameraPos カメラのワールド位置
 * @param target 自機の判定点（頭付近）
 * @param occluders 遮蔽物の候補（ワールドジオメトリのグループ）
 * @param ceilingOnly 道を覆う天井になる種類（高架など）だけを調べるか
 * @returns 遮蔽されていれば true
 */
export function detectCameraOcclusion(
  cameraPos: THREE.Vector3,
  target: THREE.Vector3,
  occluders: THREE.Object3D,
  ceilingOnly = false,
): boolean {
  const dist = occlusionDir.subVectors(target, cameraPos).length();
  occlusionRay.set(cameraPos, occlusionDir.normalize());
  // 自機のすぐそばでは長さが 0 以下になり、何にも当たらない
  occlusionRay.far = dist - OCCLUSION_MARGIN_METERS;
  const hit = hasRayOcclusionHit(occluders, ceilingOnly);
  occlusionHitsBuf.length = 0;
  return hit;
}

/**
 * 前と左右の天井のユニフォームの更新（高さはすぐに、開き具合は滑らかに変える）
 * @param uniforms 共有ユニフォーム
 * @param ceilings 天井を調べた結果（無ければ閉じる）
 * @param rate 1 回で近づける割合 (0..1)
 */
function updateLanes(uniforms: SeeThroughUniforms, ceilings: CeilingSamples | undefined, rate: number): void {
  const open = uniforms.uLaneOpen.value;
  for (let i = 0; i < LANE_VALUES; i++) open[i] += (Number(ceilings?.covered[i] ?? false) - open[i]) * rate;
  if (!ceilings) return;
  uniforms.uLaneDir.value.set(Math.cos(ceilings.heading), Math.sin(ceilings.heading));
  uniforms.uLaneFloor.value = ceilings.floors;
}

/**
 * ユニフォームの毎フレーム更新
 * 自機の位置と範囲を反映し、遮蔽度と天井の開き具合を滑らかに補間する。
 * @param uniforms 共有ユニフォーム
 * @param state 透かしの状態
 * @param dt 経過時間 [秒]
 */
export function updateSeeThroughUniforms(uniforms: SeeThroughUniforms, state: SeeThroughState, dt: number): void {
  uniforms.uPlayerHead.value.copy(state.head);
  uniforms.uReachMeters.value = state.radiusMeters;
  uniforms.uNearCutMeters.value = state.nearCutMeters;
  uniforms.uNearCutAlways.value = state.nearCutAlways ? 1 : 0;
  const rate = Math.min(1, dt * OCCLUSION_FADE_RATE);
  const cur = uniforms.uOccludedFactor.value;
  uniforms.uOccludedFactor.value = cur + ((state.occluded ? 1 : 0) - cur) * rate;
  updateLanes(uniforms, state.ceilings, rate);
}
