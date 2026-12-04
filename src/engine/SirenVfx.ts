import * as THREE from 'three';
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
 * 日本の緊急車両に合わせた赤一色の光束・放射グレア・横長フレア・路面照射を、加算合成の軽いメッシュで描く。
 */

/** 回転式の光束の長さ [m]・広がり [rad]・不透明度 */
const SIREN_BEAM_LENGTH = 6.5;
const SIREN_BEAM_SPREAD = 0.42;
const SIREN_BEAM_OPACITY = 0.62;
/** 光束の外側に重ねる淡い散乱光の長さ [m]・広がり [rad] */
const SIREN_HAZE_LENGTH = 4.6;
const SIREN_HAZE_SPREAD = 0.95;
/** 点滅式の放射グレアの半径 [m] */
const SIREN_FLASH_GLOW_RADIUS = 4.0;
/** 路面照射の半径 [m] と昼の不透明度（夜間・夕方は NIGHT_FACTOR 倍） */
export const SIREN_GROUND_WASH_RADIUS = 8;
const SIREN_GROUND_WASH_OPACITY = 0.3;
const SIREN_NIGHT_FACTOR = 1.6;
/** 横長フレアの長さ・太さ [m] */
const SIREN_FLARE_LENGTH = 5.5;
const SIREN_FLARE_THICKNESS = 0.32;

let glowTexture: THREE.DataTexture | null = null;
let streakTexture: THREE.DataTexture | null = null;
let sharedBeamGeo: THREE.BufferGeometry | null = null;
let sharedHazeGeo: THREE.BufferGeometry | null = null;
let sharedGlareGeo: THREE.CircleGeometry | null = null;
let sharedFlashAuraGeo: THREE.CircleGeometry | null = null;
let sharedFlashCoreGeo: THREE.CircleGeometry | null = null;
let sharedGroundWashGeo: THREE.CircleGeometry | null = null;

/**
 * 中心から外周へ滑らかに減衰する放射グラデーションテクスチャ（共有）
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
 * 加算合成の発光マテリアル
 * @param colorHex 発光色
 * @param opacity 不透明度
 * @param map グラデーションテクスチャ（無ければ単色）
 * @param vertexColors 頂点カラーで減衰させるか
 * @returns マテリアル
 */
function makeGlowMaterial(
  colorHex: number,
  opacity: number,
  map: THREE.Texture | null = null,
  vertexColors = false,
): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: colorHex,
    map,
    vertexColors,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/**
 * 灯から水平に反対向きへ伸びる 2 本の扇形（根元が明るく先端で 0 になる頂点カラー）
 * @param length 長さ [m]
 * @param spread 広がり [rad]
 * @returns ジオメトリ
 */
function createOpposedFanGeometry(length: number, spread: number): THREE.BufferGeometry {
  const verts: number[] = [];
  const colors: number[] = [];
  const steps = 4;
  for (const dir of [0, Math.PI]) {
    for (let k = 0; k < steps; k++) {
      const a0 = dir - spread / 2 + (spread * k) / steps;
      const a1 = dir - spread / 2 + (spread * (k + 1)) / steps;
      verts.push(
        0,
        0,
        0,
        Math.cos(a0) * length,
        0,
        Math.sin(a0) * length,
        Math.cos(a1) * length,
        0,
        Math.sin(a1) * length,
      );
      // 中心ほど明るい（扇の中央の筋）
      const mid = 1 - Math.abs((k + 0.5) / steps - 0.5) * 1.4;
      colors.push(1, 1, 1, 0, 0, 0, 0, 0, 0);
      for (let c = 0; c < 3; c++) colors[colors.length - 9 + c] = mid;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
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
 * 回転式（反射鏡式）の光束: 対向する 2 本の赤い光束＋淡い散乱光＋中心グレア。フレアは光束を向いたときに強まる。
 * @returns 光束（userData.flare にフレア）
 */
export function createSirenBeam(): THREE.Mesh {
  sharedBeamGeo ??= createOpposedFanGeometry(SIREN_BEAM_LENGTH, SIREN_BEAM_SPREAD);
  sharedHazeGeo ??= createOpposedFanGeometry(SIREN_HAZE_LENGTH, SIREN_HAZE_SPREAD);
  sharedGlareGeo ??= new THREE.CircleGeometry(0.75, 16);

  const beam = new THREE.Mesh(sharedBeamGeo, makeGlowMaterial(SIREN_ON_COLOR, SIREN_BEAM_OPACITY, null, true));
  beam.userData.sharedGeo = true;
  const haze = new THREE.Mesh(sharedHazeGeo, makeGlowMaterial(SIREN_ON_COLOR, 0.22, null, true));
  haze.userData.sharedGeo = true;
  const glare = new THREE.Mesh(sharedGlareGeo, makeGlowMaterial(SIREN_ON_COLOR, 0.95, getGlowTexture()));
  glare.userData.sharedGeo = true;
  glare.rotation.x = -Math.PI / 2;
  glare.position.y = 0.04;
  beam.add(haze, glare);
  const flare = createSirenFlare();
  beam.add(flare);
  beam.userData.flare = flare;
  return beam;
}

/**
 * 点滅式（LED）の放射グレア: 周辺を赤く照らす半径 4m のグレア＋中心の白熱グレア＋横長フレア
 * @returns 放射グレア（userData.flare にフレア）
 */
export function createSirenFlashGlow(): THREE.Mesh {
  sharedFlashAuraGeo ??= new THREE.CircleGeometry(SIREN_FLASH_GLOW_RADIUS, 24);
  sharedFlashCoreGeo ??= new THREE.CircleGeometry(0.7, 16);

  const aura = new THREE.Mesh(sharedFlashAuraGeo, makeGlowMaterial(SIREN_ON_COLOR, 0.75, getGlowTexture()));
  aura.userData.sharedGeo = true;
  aura.rotation.x = -Math.PI / 2;
  const core = new THREE.Mesh(sharedFlashCoreGeo, makeGlowMaterial(SIREN_HOT_COLOR, 1, getGlowTexture()));
  core.userData.sharedGeo = true;
  core.position.z = 0.02;
  aura.add(core);
  const flare = createSirenFlare();
  aura.add(flare);
  aura.userData.flare = flare;
  return aura;
}

/**
 * 緊急車両の周囲の路面を赤く照らす円（半径 8m）
 * @returns 路面照射
 */
export function createSirenGroundWash(): THREE.Mesh {
  sharedGroundWashGeo ??= new THREE.CircleGeometry(SIREN_GROUND_WASH_RADIUS, 32);
  const wash = new THREE.Mesh(sharedGroundWashGeo, makeGlowMaterial(SIREN_ON_COLOR, 0, getGlowTexture()));
  wash.userData.sharedGeo = true;
  wash.rotation.x = -Math.PI / 2;
  wash.position.y = 0.06;
  wash.renderOrder = 2;
  wash.visible = false;
  return wash;
}

/**
 * 車両の回転灯 1 灯（灯体＋光束またはグレア）を作る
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
 * 回転灯 VFX の毎フレーム更新
 * 灯体の色・光束の回転・フレア（カメラ側を向いた瞬間に強まる）・路面照射の明るさを、サイレンの状態から決める。
 * @param sirens 車両の回転灯（createSirenLight の戻り値）
 * @param wash 路面照射（無ければ省略）
 * @param vehicleYaw 車両グループの rotation.y [rad]
 * @param timeSec ワールド経過秒
 * @param active サイレン作動中か
 * @param night 夜間・夕方か（路面照射を強める）
 */
export function updateSirenVfx(
  sirens: THREE.Mesh[],
  wash: THREE.Mesh | undefined,
  vehicleYaw: number,
  timeSec: number,
  active: boolean,
  night: boolean,
): void {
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
    beam.rotation.y = state.beamAngle;
    const flare = beam.userData.flare as THREE.Sprite | undefined;
    if (flare) {
      flare.visible = flareAmount > 0.02;
      (flare.material as THREE.SpriteMaterial).opacity = flareAmount * 0.9;
      flare.scale.x = SIREN_FLARE_LENGTH * (0.45 + 0.55 * flareAmount);
    }
  }
  if (!wash) return;
  wash.visible = maxIntensity > 0;
  const base = SIREN_GROUND_WASH_OPACITY * (night ? SIREN_NIGHT_FACTOR : 1);
  (wash.material as THREE.MeshBasicMaterial).opacity = base * maxIntensity * (0.75 + 0.25 * maxFlare);
}
