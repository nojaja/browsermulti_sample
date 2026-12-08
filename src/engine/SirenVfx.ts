import * as THREE from 'three';
import {
  SIREN_FLASH_RADIUS,
  SIREN_SWEEP_RADIUS,
  SIREN_WASH_RADIUS,
  sirenFlashFalloff,
  sirenSweepFalloff,
  sirenWashFalloff,
} from '../../domain/vfx/nightLights';
import { createFalloffTexture } from '../map/FalloffTexture';
import { createRadialAlphaTexture } from '../map/ProceduralTextures';
import {
  computeSirenFlare,
  computeSirenState,
  SIREN_HOT_COLOR,
  SIREN_OFF_COLOR,
  SIREN_ON_COLOR,
  type SirenPattern,
  type VehicleLightPlacement,
} from './VehicleLights';

/**
 * 緊急車両の回転灯 VFX（env_water_grass_and_emergency_vfx_spec §5）
 * 日本の緊急車両に合わせた赤一色の光を、ヘッドライトの路面照射（visual_update_daytime_tokyo_spec §10.4）と同じく、
 * 光の式を減衰のテクスチャに焼いた路面の加算合成の板で描く（回転式の光束・点滅式の円・路面照射）。
 * 灯体の中心のグレアと横長のフレアは残す。宙に浮いた扇形の光束は描かない。
 */

/** 光の板を路面から浮かせる高さ [m]（車両の原点 = 路面から） */
export const SIREN_POOL_LIFT = 0.07;
/** 光束・点滅の板の不透明度（発光の強さ 1 のとき） */
export const SIREN_SWEEP_OPACITY = 0.6;
/** 夜間・夕方の強さの倍率（光の板と路面照射） */
export const SIREN_POOL_NIGHT_FACTOR = 1.6;
/** 路面照射の半径 [m]（domain と同じ） */
export const SIREN_GROUND_WASH_RADIUS = SIREN_WASH_RADIUS;
/** 路面照射の昼の不透明度 */
const SIREN_GROUND_WASH_OPACITY = 0.3;
/** 横長フレアの長さ・太さ [m] */
const SIREN_FLARE_LENGTH = 5.5;
const SIREN_FLARE_THICKNESS = 0.32;

let glowTexture: THREE.DataTexture | null = null;
let streakTexture: THREE.DataTexture | null = null;
let sweepTexture: THREE.DataTexture | null = null;
let flashTexture: THREE.DataTexture | null = null;
let washTexture: THREE.DataTexture | null = null;
let sharedSweepGeo: THREE.PlaneGeometry | null = null;
let sharedFlashGeo: THREE.PlaneGeometry | null = null;
let sharedWashGeo: THREE.PlaneGeometry | null = null;
let sharedGlareGeo: THREE.CircleGeometry | null = null;
let sharedFlashCoreGeo: THREE.CircleGeometry | null = null;

/**
 * 中心から外周へ滑らかに減衰する放射グラデーションテクスチャ（共有。灯体のグレア）
 * @returns 64×64 の白い放射グラデーション（アルファ込み）
 */
function getGlowTexture(): THREE.DataTexture {
  glowTexture ??= createRadialAlphaTexture(64, (r) => Math.max(0, 1 - r) ** 2);
  return glowTexture;
}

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
 * 路面に水平な正方形の板（XZ 平面。テクスチャの u がローカル +X）
 * @param radius 半径 [m]
 * @returns ジオメトリ
 */
function createGroundPlane(radius: number): THREE.PlaneGeometry {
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
 * 灯の真下の路面に置く光の板（灯の高さだけ下げる）
 * @param geo 板
 * @param tex 減衰のテクスチャ
 * @param lampHeight 灯の高さ（車両の原点から）[m]
 * @returns 板
 */
function createLampPool(geo: THREE.BufferGeometry, tex: THREE.Texture, lampHeight: number): THREE.Mesh {
  const pool = new THREE.Mesh(geo, makeGlowMaterial(SIREN_ON_COLOR, 0, tex));
  pool.userData.sharedGeo = true;
  pool.position.y = SIREN_POOL_LIFT - lampHeight;
  pool.renderOrder = 2;
  return pool;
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
 * 光の VFX（路面の板＋灯体の中心のグレア＋横長フレア）をまとめる
 * @param pool 路面の板
 * @param center 灯体の中心のグレア
 * @returns まとめ（userData.pool に路面の板、userData.flare にフレア）
 */
function assembleSirenVfx(pool: THREE.Mesh, center: THREE.Mesh): THREE.Object3D {
  const root = new THREE.Object3D();
  const flare = createSirenFlare();
  root.add(pool, center, flare);
  root.userData.pool = pool;
  root.userData.flare = flare;
  return root;
}

/**
 * 回転式（反射鏡式）: 対向する 2 本の光束を焼いた路面の板（光束の回転で回す）＋中心グレア。フレアは光束を向いたときに強まる。
 * @param lampHeight 灯の高さ（車両の原点から）[m]
 * @returns 光の VFX（userData.pool に路面の板、userData.flare にフレア）
 */
export function createSirenBeam(lampHeight: number): THREE.Object3D {
  sweepTexture ??= createFalloffTexture(sirenSweepFalloff);
  sharedSweepGeo ??= createGroundPlane(SIREN_SWEEP_RADIUS);
  sharedGlareGeo ??= new THREE.CircleGeometry(0.75, 16);
  const glare = new THREE.Mesh(sharedGlareGeo, makeGlowMaterial(SIREN_ON_COLOR, 0.95, getGlowTexture()));
  glare.userData.sharedGeo = true;
  glare.rotation.x = -Math.PI / 2;
  glare.position.y = 0.04;
  return assembleSirenVfx(createLampPool(sharedSweepGeo, sweepTexture, lampHeight), glare);
}

/**
 * 点滅式（LED）: 距離の 2 乗で減る円を焼いた路面の板＋中心の白熱グレア＋横長フレア
 * @param lampHeight 灯の高さ（車両の原点から）[m]
 * @returns 光の VFX（userData.pool に路面の板、userData.flare にフレア）
 */
export function createSirenFlashGlow(lampHeight: number): THREE.Object3D {
  flashTexture ??= createFalloffTexture(sirenFlashFalloff);
  sharedFlashGeo ??= createGroundPlane(SIREN_FLASH_RADIUS);
  sharedFlashCoreGeo ??= new THREE.CircleGeometry(0.7, 16);
  const core = new THREE.Mesh(sharedFlashCoreGeo, makeGlowMaterial(SIREN_HOT_COLOR, 1, getGlowTexture()));
  core.userData.sharedGeo = true;
  core.rotation.x = -Math.PI / 2;
  core.position.y = 0.02;
  return assembleSirenVfx(createLampPool(sharedFlashGeo, flashTexture, lampHeight), core);
}

/**
 * 緊急車両の周囲の路面を赤く照らす板（半径 8m。距離の 2 乗で減る円）
 * @returns 路面照射
 */
export function createSirenGroundWash(): THREE.Mesh {
  washTexture ??= createFalloffTexture(sirenWashFalloff);
  sharedWashGeo ??= createGroundPlane(SIREN_WASH_RADIUS);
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
  const beam = l.pattern === 'rotate' ? createSirenBeam(l.position.y) : createSirenFlashGlow(l.position.y);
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
  (flare.material as THREE.SpriteMaterial).opacity = flareAmount * 0.9;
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
    writeSirenBeam(beam, state.beamAngle, SIREN_SWEEP_OPACITY * state.intensity * nightFactor, flareAmount);
  }
  if (!wash) return;
  wash.visible = maxIntensity > 0;
  (wash.material as THREE.MeshBasicMaterial).opacity =
    SIREN_GROUND_WASH_OPACITY * nightFactor * maxIntensity * (0.75 + 0.25 * maxFlare);
}
