import * as THREE from 'three';
import {
  SIREN_FLASH_RADIUS,
  SIREN_SWEEP_RADIUS,
  SIREN_WASH_RADIUS,
  sirenFlashFalloff,
  sirenSweepFalloff,
  sirenWashFalloff,
} from '../../../domain/vfx/nightLights';
import { createFalloffTexture } from '../../../map/FalloffTexture';
import { createFanGlareMesh, getSirenFanGeometry } from '../lighting/FanGlare';
import {
  computeSirenFlare,
  computeSirenState,
  SIREN_HOT_COLOR,
  SIREN_OFF_COLOR,
  SIREN_ON_COLOR,
  type SirenPattern,
  type VehicleLightPlacement,
} from '../lighting/VehicleLights';

/**
 * 緊急車両の回転灯 VFX（env_water_grass_and_emergency_vfx_spec §5）
 * 日本の緊急車両に合わせた赤一色の光を、ヘッドライトの路面照射（visual_update_daytime_tokyo_spec §10.4）と同じく、
 * 光の式を減衰のテクスチャに焼いた加算合成の板で描く（回転式の光束・点滅式の円・路面照射）。
 * 光束・点滅の板は灯火マスクで決めた灯の位置（高さ）に置き、車両自体も照らす。路面照射の板だけ路面に置く。
 * 灯体の中心のグレアは対向する 2 枚の扇状のグレア、横長のフレアは残す。
 */
/** 光束・点滅の板の不透明度（発光の強さ 1 のとき） */
export const SIREN_SWEEP_OPACITY = 0.35;
/** 夜間・夕方の強さの倍率（光の板と路面照射） */
export const SIREN_POOL_NIGHT_FACTOR = 1.3;
/** 路面照射の半径 [m]（domain と同じ） */
export const SIREN_GROUND_WASH_RADIUS = SIREN_WASH_RADIUS;
/** 路面照射の昼の不透明度 */
const SIREN_GROUND_WASH_OPACITY = 0.2;
/** 扇状のグレアの不透明度（回転式・点滅式） */
const SIREN_BEAM_GLARE_OPACITY = 0.55;
const SIREN_FLASH_GLARE_OPACITY = 0.6;
/** 横長フレアの不透明度（フレアの強さ 1 のとき） */
const SIREN_FLARE_OPACITY = 0.6;

/**
 * 1 台の車両の灯の板が重なって飽和しないための補正（灯の数 n に 1/√n）
 * @param count 灯の数
 * @returns 倍率
 */
export function sirenOverlapScale(count: number): number {
  return 1 / Math.sqrt(Math.max(1, count));
}
/** 横長フレアの長さ・太さ [m] */
const SIREN_FLARE_LENGTH = 5.5;
const SIREN_FLARE_THICKNESS = 0.32;

let streakTexture: THREE.DataTexture | null = null;
let sweepTexture: THREE.DataTexture | null = null;
let flashTexture: THREE.DataTexture | null = null;
let washTexture: THREE.DataTexture | null = null;
let sharedSweepGeo: THREE.PlaneGeometry | null = null;
let sharedFlashGeo: THREE.PlaneGeometry | null = null;
let sharedWashGeo: THREE.PlaneGeometry | null = null;

/**
 * 横方向に細長く伸びるフレア（光の筋）のテクスチャ（共有）
 * @returns 128×16 の白い筋（中心が最も明るい）
 */
function getStreakTexture(): THREE.DataTexture {
  if (streakTexture) return streakTexture;
  const w = 128;
  const h = 16;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.abs((x + 0.5) / w - 0.5) * 2;
      const dy = Math.abs((y + 0.5) / h - 0.5) * 2;
      const a = Math.max(0, 1 - dx) ** 1.5 * Math.exp(-dy * dy * 5);
      const i = (y * w + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(a * 255);
    }
  }
  streakTexture = new THREE.DataTexture(data, w, h);
  streakTexture.needsUpdate = true;
  return streakTexture;
}

/**
 * 水平な正方形の板（XZ 平面。テクスチャの u がローカル +X）
 * @param radius 半径 [m]
 * @returns ジオメトリ
 */
function createHorizontalPlane(radius: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * 加算合成の発光マテリアル
 * @param colorHex 発光色
 * @param opacity 不透明度
 * @param map 減衰のテクスチャ（無ければ単色）
 * @returns マテリアル
 */
function makeGlowMaterial(
  colorHex: number,
  opacity: number,
  map: THREE.Texture | null = null,
): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: colorHex,
    map,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * 灯の位置（高さ）に水平に置く光の板（車両自体と周りを照らす）
 * @param geo 板
 * @param tex 減衰のテクスチャ
 * @returns 板
 */
function createLampPool(geo: THREE.BufferGeometry, tex: THREE.Texture): THREE.Mesh {
  const pool = new THREE.Mesh(geo, makeGlowMaterial(SIREN_ON_COLOR, 0, tex));
  pool.userData.sharedGeo = true;
  pool.renderOrder = 2;
  return pool;
}

/**
 * 対向する 2 枚の扇状のグレア（ローカル ±X）
 * @param colorHex 色
 * @param opacity 不透明度
 * @returns グレア
 */
function createOpposedFans(colorHex: number, opacity: number): THREE.Mesh[] {
  return [0, Math.PI].map((yaw) => {
    const fan = createFanGlareMesh(getSirenFanGeometry(), colorHex, opacity);
    fan.rotation.y = yaw;
    return fan;
  });
}

/**
 * 画面上で常に横長に見えるフレア（光の筋）スプライト
 * @returns フレア
 */
function createSirenFlare(): THREE.Sprite {
  const flare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      color: SIREN_ON_COLOR,
      map: getStreakTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  flare.scale.set(SIREN_FLARE_LENGTH, SIREN_FLARE_THICKNESS, 1);
  flare.visible = false;
  return flare;
}

/**
 * 光の VFX（灯の位置の光の板＋扇状のグレア＋横長フレア）をまとめる
 * @param pool 光の板
 * @param glares 扇状のグレア
 * @returns まとめ（userData.pool に光の板、userData.glares にグレア、userData.flare にフレア）
 */
function assembleSirenVfx(pool: THREE.Mesh, glares: THREE.Mesh[]): THREE.Object3D {
  const root = new THREE.Object3D();
  const flare = createSirenFlare();
  root.add(pool, ...glares, flare);
  root.userData.pool = pool;
  root.userData.glares = glares;
  root.userData.flare = flare;
  return root;
}

/**
 * 回転式（反射鏡式）: 対向する 2 本の光束を焼いた板（光束の回転で回す）＋対向する扇状のグレア。フレアは光束を向いたときに強まる。
 * @returns 光の VFX（userData.pool に光の板、userData.flare にフレア）
 */
export function createSirenBeam(): THREE.Object3D {
  sweepTexture ??= createFalloffTexture(sirenSweepFalloff);
  sharedSweepGeo ??= createHorizontalPlane(SIREN_SWEEP_RADIUS);
  return assembleSirenVfx(
    createLampPool(sharedSweepGeo, sweepTexture),
    createOpposedFans(SIREN_ON_COLOR, SIREN_BEAM_GLARE_OPACITY),
  );
}

/**
 * 点滅式（LED）: 距離の 2 乗で減る円を焼いた板＋白熱色の扇状のグレア＋横長フレア
 * @returns 光の VFX（userData.pool に光の板、userData.flare にフレア）
 */
export function createSirenFlashGlow(): THREE.Object3D {
  flashTexture ??= createFalloffTexture(sirenFlashFalloff);
  sharedFlashGeo ??= createHorizontalPlane(SIREN_FLASH_RADIUS);
  return assembleSirenVfx(
    createLampPool(sharedFlashGeo, flashTexture),
    createOpposedFans(SIREN_HOT_COLOR, SIREN_FLASH_GLARE_OPACITY),
  );
}

/**
 * 緊急車両の周囲の路面を赤く照らす板（半径 8m。距離の 2 乗で減る円）
 * @returns 路面照射
 */
export function createSirenGroundWash(): THREE.Mesh {
  washTexture ??= createFalloffTexture(sirenWashFalloff);
  sharedWashGeo ??= createHorizontalPlane(SIREN_WASH_RADIUS);
  const wash = new THREE.Mesh(sharedWashGeo, makeGlowMaterial(SIREN_ON_COLOR, 0, washTexture));
  wash.userData.sharedGeo = true;
  wash.position.y = 0.06;
  wash.renderOrder = 2;
  wash.visible = false;
  return wash;
}

/**
 * 車両の回転灯 1 灯（灯体＋光の VFX）を作る
 * @param l 灯の配置
 * @returns 灯体（userData.beam に VFX、userData.pattern に点灯パターン）
 */
export function createSirenLight(l: VehicleLightPlacement): THREE.Mesh {
  const light = new THREE.Mesh(
    new THREE.BoxGeometry(l.size.x, l.size.y, l.size.z),
    new THREE.MeshBasicMaterial({ color: SIREN_OFF_COLOR }),
  );
  light.position.copy(l.position);
  light.userData.pattern = l.pattern;
  const beam = l.pattern === 'rotate' ? createSirenBeam() : createSirenFlashGlow();
  beam.visible = false;
  light.add(beam);
  light.userData.beam = beam;
  return light;
}

/**
 * 灯 1 つのフレアの強さ（回転式は光束がカメラ側を向いた度合い、点滅式は点灯中に一定）
 * @param pattern 点灯パターン
 * @param intensity 発光の強さ
 * @param worldBeamYaw 光束のワールド回転角 [rad]
 * @returns 0..1
 */
function resolveFlareAmount(pattern: SirenPattern, intensity: number, worldBeamYaw: number): number {
  if (intensity <= 0) return 0;
  return pattern === 'rotate' ? computeSirenFlare(worldBeamYaw) : 0.85;
}

/**
 * 光の VFX の見た目（回転・路面の板の明るさ・フレア）を書く
 * @param beam 光の VFX
 * @param angle 光束の回転角
 * @param poolOpacity 路面の板の不透明度
 * @param flareAmount フレアの強さ
 */
function writeSirenBeam(beam: THREE.Object3D, angle: number, poolOpacity: number, flareAmount: number): void {
  beam.rotation.y = angle;
  const pool = beam.userData.pool as THREE.Mesh | undefined;
  if (pool) (pool.material as THREE.MeshBasicMaterial).opacity = poolOpacity;
  const flare = beam.userData.flare as THREE.Sprite | undefined;
  if (!flare) return;
  flare.visible = flareAmount > 0.02;
  (flare.material as THREE.SpriteMaterial).opacity = flareAmount * SIREN_FLARE_OPACITY;
  flare.scale.x = SIREN_FLARE_LENGTH * (0.45 + 0.55 * flareAmount);
}

/**
 * 回転灯 VFX の毎フレーム更新
 * 灯体の色・光束の回転・路面の板の明るさ・フレア（カメラ側を向いた瞬間に強まる）・路面照射の明るさを、サイレンの状態から決める。
 * @param sirens 車両の回転灯（createSirenLight の戻り値）
 * @param wash 路面照射（無ければ省略）
 * @param vehicleYaw 車両グループの rotation.y [rad]
 * @param timeSec ワールド経過秒
 * @param active サイレン作動中か
 * @param night 夜間・夕方か（路面の光を強める）
 */
export function updateSirenVfx(
  sirens: THREE.Mesh[],
  wash: THREE.Mesh | undefined,
  vehicleYaw: number,
  timeSec: number,
  active: boolean,
  night: boolean,
): void {
  const nightFactor = night ? SIREN_POOL_NIGHT_FACTOR : 1;
  const poolScale = SIREN_SWEEP_OPACITY * nightFactor * sirenOverlapScale(sirens.length);
  let maxIntensity = 0;
  let maxFlare = 0;
  for (let i = 0; i < sirens.length; i++) {
    const siren = sirens[i];
    const pattern = siren.userData.pattern as SirenPattern;
    const state = computeSirenState(pattern, i, timeSec, active);
    const flareAmount = resolveFlareAmount(pattern, state.intensity, vehicleYaw + state.beamAngle);
    maxIntensity = Math.max(maxIntensity, state.intensity);
    maxFlare = Math.max(maxFlare, flareAmount);
    const lampColor = state.intensity > 0 && flareAmount > 0.5 ? SIREN_HOT_COLOR : state.color;
    (siren.material as THREE.MeshBasicMaterial).color.setHex(lampColor);
    const beam = siren.userData.beam as THREE.Object3D | undefined;
    if (!beam) continue;
    beam.visible = state.beamVisible;
    writeSirenBeam(beam, state.beamAngle, poolScale * state.intensity, flareAmount);
  }
  if (!wash) return;
  wash.visible = maxIntensity > 0;
  (wash.material as THREE.MeshBasicMaterial).opacity =
    SIREN_GROUND_WASH_OPACITY * nightFactor * maxIntensity * (0.75 + 0.25 * maxFlare);
}
