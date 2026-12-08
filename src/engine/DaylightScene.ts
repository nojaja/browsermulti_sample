import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { computeSunLightPosition } from '../../domain/placement/projectedShadow';
import { applyHeightHaze, getTimeOfDayPalette, type TimeOfDay, type TimeOfDayPalette } from './LightingShadowSystem';

/**
 * ゲーム本体と同じ描画環境（トーンマッピング・空の色・高さのかすみ・環境光・太陽光）を作る
 *
 * ゲーム本体・実ゲームプレビュー・マップエディタの 3D 簡易プレビューで同じ見え方にするため、
 * シーンの光と色の設定をここにまとめる（visual_update_daytime_tokyo_spec §3.5）。
 */

/** トーンマッピングの露出 */
export const GAME_TONE_MAPPING_EXPOSURE = 1.15;
/** 太陽光を置く距離 [m]（光の向きは投影影と一致させる） */
const SUN_DISTANCE = 100;

/** 作った描画環境 */
export interface DaylightScene {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  /** 環境マップの描画先（破棄用。作れなければ null） */
  envRenderTarget: THREE.WebGLRenderTarget | null;
  /** 現在の時間帯パレット（時刻の見た目で差し替えると、高さのかすみもそのパレットを使う） */
  palette: TimeOfDayPalette;
  /**
   * 高さのかすみをカメラ距離に合わせる（毎フレーム呼ぶ）
   * @param cameraDistance カメラ〜注視点の距離 [m]
   */
  updateHaze(cameraDistance: number): void;
}

/**
 * レンダラーへゲーム本体と同じトーンマッピングを設定する
 * @param renderer レンダラー
 */
export function configureGameToneMapping(
  renderer: Pick<THREE.WebGLRenderer, 'toneMapping' | 'toneMappingExposure'>,
): void {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = GAME_TONE_MAPPING_EXPOSURE;
}

/**
 * 環境マップ（RoomEnvironment）を作る（WebGL が使えなければ null）
 * @param renderer レンダラー
 * @returns 環境マップの描画先
 */
function createEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget | null {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const target = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    pmrem.dispose();
    return target;
  } catch {
    return null;
  }
}

/**
 * シーンへゲーム本体と同じ描画環境を設定する
 * @param renderer レンダラー（トーンマッピングを設定し、環境マップを作る）
 * @param scene 対象シーン（空の色・霧・環境マップ・光を設定する）
 * @param tod 時間帯
 * @param heightHaze 高さのかすみを使うか
 * @returns 作った光と、高さのかすみの更新
 */
export function setupDaylightScene(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  tod: TimeOfDay,
  heightHaze: boolean,
): DaylightScene {
  const palette = getTimeOfDayPalette(tod);
  configureGameToneMapping(renderer);
  scene.background = new THREE.Color(palette.skyHex);
  scene.fog = new THREE.Fog(palette.fogHex, palette.fogNear, palette.fogFar);
  scene.environmentIntensity = palette.environmentIntensity;
  const envRenderTarget = createEnvironment(renderer);
  if (envRenderTarget) scene.environment = envRenderTarget.texture;
  const hemi = new THREE.HemisphereLight(palette.ambientHex, palette.groundHex, palette.ambientIntensity);
  const sun = new THREE.DirectionalLight(palette.sunHex, palette.sunIntensity);
  const sunPos = computeSunLightPosition(SUN_DISTANCE);
  sun.position.set(sunPos.x, sunPos.y, sunPos.z);
  scene.add(hemi, sun);
  const result: DaylightScene = {
    hemi,
    sun,
    envRenderTarget,
    palette,
    /**
     * 高さのかすみをカメラ距離に合わせる
     * @param cameraDistance カメラ〜注視点の距離 [m]
     */
    updateHaze(cameraDistance: number): void {
      applyHeightHaze(scene.fog, result.palette, cameraDistance, heightHaze);
    },
  };
  return result;
}
