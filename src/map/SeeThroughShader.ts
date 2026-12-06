import * as THREE from 'three';

/**
 * See-Through（建物・高架の裏に隠れた自機の視認性確保）
 *
 * 自機より手前（カメラ側）にある遮蔽物の画素のうち、自機の画面位置から半径内のものを Bayer 4×4 ディザで discard し、
 * ドット絵調の透かし窓を作る（topdown_25d_graphics_shadow_occlusion_spec.md 2.3 節）。
 * 旧タイル描画 (ChunkRenderer) と v3 マップ描画 (V3SceneBuilder のワールドグループ) で共通に使う。
 */

/** 透かし窓の半径 [m]（自機の周囲この範囲を見せる） */
export const SEE_THROUGH_RADIUS_METERS = 10;
/** 透かし窓の半径の初期値 [px]（毎フレーム computeCutoutRadiusPx の値で上書きする） */
const CUTOUT_RADIUS_PX = 64;
/** 遮蔽度の補間速度 [1/秒] */
const OCCLUSION_FADE_RATE = 12;
/** 頭の高さ条件を無効にする値（旧タイル描画など頭の高さを渡さない場合は従来の深度だけの判定） */
const HEAD_Y_DISABLED = -1e9;
/** 遮蔽判定で自機より手前とみなす距離の余裕 [m]（自機自身・足元の面を誤検出しないため） */
const OCCLUSION_MARGIN_METERS = 0.5;

/** See-Through シェーダのユニフォーム（全マテリアルで共有する） */
export interface SeeThroughUniforms {
  uPlayerScreenPos: { value: THREE.Vector2 };
  uPlayerDepth: { value: number };
  uCutoutRadiusPx: { value: number };
  uResolution: { value: THREE.Vector2 };
  uOccludedFactor: { value: number };
  /** 自機の頭のワールド高さ [m]（これより上の画素だけを抜く。既定は条件無効の -1e9） */
  uPlayerHeadY: { value: number };
}

/** 毎フレームの自機の画面上の状態 */
export interface SeeThroughState {
  /** 自機の画面 U 座標 (0..1) */
  screenU: number;
  /** 自機の画面 V 座標 (0..1) */
  screenV: number;
  /** 自機のウィンドウ深度 (0..1) */
  fragZ: number;
  /** 描画解像度 [px] */
  resW: number;
  resH: number;
  /** 透かし窓の半径 [px]（省略時は前回の値のまま） */
  radiusPx?: number;
  /** 自機が遮蔽物に隠れているか */
  occluded: boolean;
  /** 自機の頭のワールド高さ [m]（省略時は前回の値のまま） */
  headWorldY?: number;
}

/**
 * ユニフォームの生成
 * @returns 初期状態（非遮蔽）のユニフォーム
 */
export function createSeeThroughUniforms(): SeeThroughUniforms {
  return {
    uPlayerScreenPos: { value: new THREE.Vector2(0.5, 0.5) },
    uPlayerDepth: { value: 1.0 },
    uCutoutRadiusPx: { value: CUTOUT_RADIUS_PX },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uOccludedFactor: { value: 0.0 },
    uPlayerHeadY: { value: HEAD_Y_DISABLED },
  };
}

/** フラグメントシェーダ先頭に追加する宣言と Bayer 4×4 閾値 */
const SEE_THROUGH_HEADER = `
uniform vec2 uPlayerScreenPos;
uniform float uPlayerDepth;
uniform float uCutoutRadiusPx;
uniform vec2 uResolution;
uniform float uOccludedFactor;
uniform float uPlayerHeadY;
varying float vSeeThroughWorldY;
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
`;

/**
 * 透かし窓の抜き量（シェーダと同じ式の参照実装）
 * 中心から半径 35% までは遮蔽度そのまま（完全遮蔽なら全画素を抜き、自機に遮蔽物の点が残らない）、
 * 外周へ向かって 0 まで滑らかに下げ、Bayer 4×4 の閾値と比べてディザ状に抜く。
 * @param normDist 自機の画面位置からの距離 ÷ 半径 (0..1)
 * @param occludedFactor 遮蔽度 (0..1)
 * @returns 抜き量 (0..1)。Bayer 閾値 (0〜15/16) を超えた画素を discard する
 */
export function computeCutoutFade(normDist: number, occludedFactor: number): number {
  const t = Math.min(1, Math.max(0, (normDist - 0.35) / 0.65));
  const smooth = t * t * (3 - 2 * t);
  return (1 - smooth) * occludedFactor;
}

/**
 * 透かし窓で抜く画素か（シェーダと同じ式の参照実装。Bayer ディザの前段の判定）
 * 深度が自機の頭より手前で、かつワールド高さが頭より上の画素だけを抜く。
 * 深度だけだと「頭と同じ深度」の面が視線に垂直な平面になり、航空写真カメラ（15° 傾斜）では
 * 自機の約 3m 南で地面と交わって、そこより南の地面・道路まで抜けて窓の下半分が欠けるため。
 * @param fragDepth 画素の深度 (0..1)
 * @param fragWorldY 画素のワールド高さ [m]
 * @param playerDepth 自機の頭の深度 (0..1)
 * @param playerHeadY 自機の頭のワールド高さ [m]
 * @returns 抜く対象なら true
 */
export function shouldSeeThroughDiscard(
  fragDepth: number,
  fragWorldY: number,
  playerDepth: number,
  playerHeadY: number,
): boolean {
  return fragDepth < playerDepth && fragWorldY > playerHeadY;
}

const COMMON_INCLUDE = '#include <common>';
/** 頂点シェーダ: ワールド高さを渡す（InstancedMesh は instanceMatrix 込み） */
const SEE_THROUGH_VERTEX_HEADER = `
varying float vSeeThroughWorldY;
`;
const SEE_THROUGH_VERTEX_WORLD_Y = `#include <project_vertex>
vec4 seeThroughWorld = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
seeThroughWorld = instanceMatrix * seeThroughWorld;
#endif
vSeeThroughWorldY = (modelMatrix * seeThroughWorld).y;
`;

/** dithering_fragment の前に差し込む透かし窓の discard 処理（自機より手前かつ頭より上の画素だけを抜く） */
const SEE_THROUGH_CUTOUT = `
if (uOccludedFactor > 0.001 && gl_FragCoord.z < uPlayerDepth && vSeeThroughWorldY > uPlayerHeadY) {
  vec2 playerPx = uPlayerScreenPos * uResolution;
  float dist = distance(gl_FragCoord.xy, playerPx);
  if (dist < uCutoutRadiusPx) {
    float normDist = dist / uCutoutRadiusPx;
    float fade = (1.0 - smoothstep(0.35, 1.0, normDist)) * uOccludedFactor;
    if (fade > bayer4x4(gl_FragCoord.xy)) {
      discard;
    }
  }
}
#include <dithering_fragment>
`;

/**
 * マテリアルへの See-Through 処理の差し込み
 * 適用時に needsUpdate で再コンパイルを要求するため、描画開始後に適用しても反映される。
 * 共有キャッシュ済みマテリアルに対して別セッションの uniforms で再適用された場合は、
 * 保持参照およびコンパイル済みシェーダの uniforms を最新へ差し替える。
 * @param material 対象マテリアル（dithering_fragment を含む標準マテリアル）
 * @param uniforms 共有ユニフォーム
 */
export function attachSeeThroughShader(material: THREE.Material, uniforms: SeeThroughUniforms): void {
  if (material.userData.seeThroughAttached) {
    material.userData.seeThroughUniforms = uniforms;
    const compiled = material.userData.seeThroughCompiledShaders as
      | Array<{ uniforms: Record<string, unknown> }>
      | undefined;
    if (compiled) {
      for (const shader of compiled) {
        Object.assign(shader.uniforms, uniforms);
      }
    }
    return;
  }
  material.userData.seeThroughAttached = true;
  material.userData.seeThroughUniforms = uniforms;
  const compiledShaders: Array<{ uniforms: Record<string, unknown> }> = [];
  material.userData.seeThroughCompiledShaders = compiledShaders;

  // 草の風揺れ・水面など既存の差し込みを消さないよう、先に呼んでから透かし窓を足す（env_water_grass_and_emergency_vfx_spec §1.3）
  const prevOnBeforeCompile = material.onBeforeCompile.bind(material);
  const prevCacheKey = material.customProgramCacheKey.bind(material);
  /**
   * 頂点・フラグメントシェーダへの透かし窓処理の注入
   * @param shader コンパイル前のシェーダー
   * @param renderer レンダラー
   */
  material.onBeforeCompile = (shader, renderer) => {
    prevOnBeforeCompile(shader, renderer);
    if (
      !shader.vertexShader.includes('#include <project_vertex>') ||
      !shader.fragmentShader.includes('#include <dithering_fragment>')
    ) {
      return;
    }
    const activeUniforms = (material.userData.seeThroughUniforms as SeeThroughUniforms | undefined) ?? uniforms;
    Object.assign(shader.uniforms, activeUniforms);
    compiledShaders.push(shader);
    shader.vertexShader = (
      shader.vertexShader.includes(COMMON_INCLUDE)
        ? shader.vertexShader.replace(COMMON_INCLUDE, `${COMMON_INCLUDE}\n${SEE_THROUGH_VERTEX_HEADER}`)
        : SEE_THROUGH_VERTEX_HEADER + shader.vertexShader
    ).replace('#include <project_vertex>', SEE_THROUGH_VERTEX_WORLD_Y);
    shader.fragmentShader = (
      shader.fragmentShader.includes(COMMON_INCLUDE)
        ? shader.fragmentShader.replace(COMMON_INCLUDE, `${COMMON_INCLUDE}\n${SEE_THROUGH_HEADER}`)
        : SEE_THROUGH_HEADER + shader.fragmentShader
    ).replace('#include <dithering_fragment>', SEE_THROUGH_CUTOUT);
  };
  /**
   * See-Through 版を別プログラムとしてキャッシュする（既存のキーと連結して誤共有を防ぐ）
   * @returns プログラムキャッシュキー
   */
  material.customProgramCacheKey = () => `${prevCacheKey()}|see-through`;
  // 既に描画されてシェーダーがコンパイル済みのマテリアルにも反映させるため、再コンパイルを要求する
  // （v3 ワールドは地形・道路を先に描画し、モデルの読み込み完了後に適用するため必須）
  material.needsUpdate = true;
}

/**
 * グループ内の全メッシュへの See-Through 適用
 * 建物・高架道路・歩道・モデルなどのワールドジオメトリをまとめて透かし窓の対象にする。
 * 自機より手前の画素しか抜かないため、足元の道路や地面は抜けない。
 * @param group 対象グループ
 * @param uniforms 共有ユニフォーム
 */
export function applySeeThroughToGroup(group: THREE.Object3D, uniforms: SeeThroughUniforms): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.noSeeThrough) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) attachSeeThroughShader(material, uniforms);
  });
}

const screenStateTmp = new THREE.Vector3();

/**
 * 自機の画面位置と深度
 * シェーダの gl_FragCoord と比較できるよう、画面位置は 0..1 の UV、深度は 0..1 のウィンドウ深度（(NDC.z + 1) / 2）で返す。
 * @param camera 描画カメラ
 * @param head 自機の判定点（頭付近のワールド座標）
 * @returns 画面 U・V と深度
 */
export function computePlayerScreenState(
  camera: THREE.Camera,
  head: THREE.Vector3,
): Pick<SeeThroughState, 'screenU' | 'screenV' | 'fragZ'> {
  const ndc = screenStateTmp.copy(head).project(camera);
  return { screenU: (ndc.x + 1) * 0.5, screenV: (ndc.y + 1) * 0.5, fragZ: (ndc.z + 1) * 0.5 };
}

const radiusCenter = new THREE.Vector3();
const radiusEdge = new THREE.Vector3();

/**
 * 透かし窓の半径 [px]
 * 自機の位置からカメラの右方向へ radiusMeters 離れた点を画面へ投影し、自機との画面上の距離を実ピクセルで返す。
 * カメラモード（距離・仰角）や解像度が変わっても、自機の周囲が同じ実寸で見えるようにするため。
 * @param camera 描画カメラ
 * @param head 自機の判定点（頭付近のワールド座標）
 * @param resW 描画バッファの幅 [px]（devicePixelRatio 込み）
 * @param resH 描画バッファの高さ [px]
 * @param radiusMeters 見せる半径 [m]
 * @returns 半径 [px]
 */
export function computeCutoutRadiusPx(
  camera: THREE.Camera,
  head: THREE.Vector3,
  resW: number,
  resH: number,
  radiusMeters = SEE_THROUGH_RADIUS_METERS,
): number {
  radiusEdge
    .setFromMatrixColumn(camera.matrixWorld, 0)
    .normalize()
    .multiplyScalar(radiusMeters)
    .add(head)
    .project(camera);
  radiusCenter.copy(head).project(camera);
  return Math.hypot(((radiusEdge.x - radiusCenter.x) / 2) * resW, ((radiusEdge.y - radiusCenter.y) / 2) * resH);
}

const occlusionRay = new THREE.Raycaster();
const occlusionDir = new THREE.Vector3();
const occlusionHitsBuf: THREE.Intersection[] = [];

/**
 * 可視かつ遮蔽対象（noOcclusion でない）のメッシュのみに対してレイ交差を判定し、1件でも当たれば即 true を返す。
 * Three.js の intersectObject(..., true) は非表示オブジェクトや草等の InstancedMesh 全インスタンスを走査して重いため、
 * 再帰的に visible と userData.noOcclusion を枝刈りする。
 * @param node 走査対象ノード
 * @returns 遮蔽物にヒットすれば true
 */
function hasRayOcclusionHit(node: THREE.Object3D): boolean {
  if (!node.visible || node.userData.noOcclusion) return false;
  if ((node as THREE.Mesh).isMesh) {
    occlusionHitsBuf.length = 0;
    occlusionRay.intersectObject(node, false, occlusionHitsBuf);
    if (occlusionHitsBuf.length > 0) {
      occlusionHitsBuf.length = 0;
      return true;
    }
  }
  const children = node.children;
  for (let i = 0; i < children.length; i++) {
    if (hasRayOcclusionHit(children[i])) return true;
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
 * @returns 遮蔽されていれば true
 */
export function detectCameraOcclusion(
  cameraPos: THREE.Vector3,
  target: THREE.Vector3,
  occluders: THREE.Object3D,
): boolean {
  const dist = occlusionDir.subVectors(target, cameraPos).length();
  if (dist <= OCCLUSION_MARGIN_METERS) return false;
  occlusionRay.set(cameraPos, occlusionDir.normalize());
  occlusionRay.far = dist - OCCLUSION_MARGIN_METERS;
  const hit = hasRayOcclusionHit(occluders);
  occlusionHitsBuf.length = 0;
  return hit;
}

/**
 * ユニフォームの毎フレーム更新
 * 自機の画面位置・深度・解像度を反映し、遮蔽度を遮蔽状態へ滑らかに補間する。
 * @param uniforms 共有ユニフォーム
 * @param state 自機の画面上の状態
 * @param dt 経過時間 [秒]
 */
export function updateSeeThroughUniforms(uniforms: SeeThroughUniforms, state: SeeThroughState, dt: number): void {
  uniforms.uPlayerScreenPos.value.set(state.screenU, state.screenV);
  uniforms.uPlayerDepth.value = state.fragZ;
  uniforms.uResolution.value.set(state.resW, state.resH);
  if (state.radiusPx !== undefined) uniforms.uCutoutRadiusPx.value = state.radiusPx;
  if (state.headWorldY !== undefined) uniforms.uPlayerHeadY.value = state.headWorldY;
  const target = state.occluded ? 1.0 : 0.0;
  const cur = uniforms.uOccludedFactor.value;
  uniforms.uOccludedFactor.value = cur + (target - cur) * Math.min(1, dt * OCCLUSION_FADE_RATE);
}
