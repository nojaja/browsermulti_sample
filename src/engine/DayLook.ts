import * as THREE from 'three';
import {
  type DayBlend,
  type DayPhase,
  dayBlendAt,
  dayBlendDominant,
  dayBlendWeight,
  START_TIME_HOURS,
} from '../../domain/vfx/dayCycle';
import { markingBrightness, nightLightStrength } from '../../domain/vfx/nightLights';
import { FIXED_SUN, type SunState, sunLightPosition, sunStateAt } from '../../domain/vfx/sunPath';
import { setGlassGlareStrength } from '../map/GlassGlareMesh';
import { setNightGlowStrength } from '../map/NightGlowMesh';
import { setRoadMarkingBrightness } from '../map/RoadMarkingMaterial';
import { setShadowSun } from '../map/SunShadow';
import { setWindowGlowStrength } from '../map/WindowGlowShader';
import { getTimeOfDayPalette, lerpTimeOfDayPalette, type TimeOfDayPalette } from './LightingShadowSystem';

/**
 * 時刻の見た目（visual_update_daytime_tokyo_spec §10.1・§10.6・§10.7）
 *
 * 時計の時刻から、パレット・雲の影と照り返しの強さ・灯りの強さ・太陽を求め、シーンと共有の描画状態へ反映する。
 * ゲーム本体（GameApp）とマップエディタの 3D 簡易プレビュー（時刻スライダー）で同じ反映を使う。
 * 計算・反映とも書き込み先を使い回し、割り当てをしない。
 */

/** 時間帯の補間を反映する刻み（割合をこの数で丸め、変わったときだけパレットを作り直す） */
export const DAY_BLEND_STEPS = 256;
/** 昼だけの演出（雲の影・照り返し）の時間帯ごとの強さ */
const DAY_ONLY_WEIGHTS: Readonly<Record<DayPhase, number>> = { noon: 1, dusk: 0, night: 0 };
/** 太陽光を置く距離 [m]（DaylightScene と同じ） */
const SUN_LIGHT_DISTANCE = 100;

/** 時刻の見た目 */
export interface DayLook {
  /** 時間帯の補間 */
  blend: DayBlend;
  /** 補間したパレット */
  palette: TimeOfDayPalette;
  /** 太陽（開始時間「なし」は固定の太陽） */
  sun: SunState;
  /** 最後にパレットを作った補間（丸めた割合） */
  key: string;
  /** 雲の影・照り返しの強さ（昼 1） */
  cloudStrength: number;
  /** 灯りの強さ（昼 0・夕方 0.8・夜 1） */
  nightStrength: number;
  /** 路面標示の明るさ（昼 1・夕方 0.55・夜 0.22。§10.9） */
  markingBrightness: number;
  /** 時刻 [時]（null = 開始時間「なし」の昼固定。鳥の時間帯に使う） */
  hours: number | null;
  /** 割合の大きい方の時間帯（ヘッドライト・旧タイル描画の窓） */
  dominant: DayPhase;
}

/**
 * 時刻の見た目の書き込み先を作る
 * @returns 書き込み先（未計算）
 */
export function createDayLook(): DayLook {
  const noon = getTimeOfDayPalette('noon');
  return {
    blend: { a: 'noon', b: 'noon', t: 0 },
    palette: { ...noon, shadowTintRgb: [...noon.shadowTintRgb] },
    sun: { ...FIXED_SUN },
    key: '',
    cloudStrength: 1,
    nightStrength: 0,
    markingBrightness: 1,
    hours: null,
    dominant: 'noon',
  };
}

/**
 * 時刻の見た目を求める（太陽は毎回、パレットは補間の割合が変わったときだけ作り直す）
 * @param hours 時刻 [時]（null = 開始時間「なし」の昼固定）
 * @param look 書き込み先
 * @returns パレット・強さが変わったら true
 */
export function computeDayLook(hours: number | null, look: DayLook): boolean {
  look.hours = hours;
  if (hours === null) Object.assign(look.sun, FIXED_SUN);
  else sunStateAt(hours, look.sun);
  const blend = dayBlendAt(hours ?? START_TIME_HOURS.noon, look.blend);
  const key = `${blend.a}>${blend.b}:${Math.round(blend.t * DAY_BLEND_STEPS)}`;
  if (key === look.key) return false;
  look.key = key;
  lerpTimeOfDayPalette(getTimeOfDayPalette(blend.a), getTimeOfDayPalette(blend.b), blend.t, look.palette);
  look.cloudStrength = dayBlendWeight(blend, DAY_ONLY_WEIGHTS);
  look.nightStrength = nightLightStrength(blend);
  look.markingBrightness = markingBrightness(blend);
  look.dominant = dayBlendDominant(blend);
  return true;
}

/** 反映先のシーンと光 */
export interface DayLookSceneTargets {
  scene?: THREE.Scene | null;
  hemi?: THREE.HemisphereLight | null;
  sun?: THREE.DirectionalLight | null;
}

/** 太陽光の位置の書き込み先 */
const sunPosTmp = { x: 0, y: 0, z: 0 };

/**
 * 太陽光の位置を太陽に合わせる（毎フレーム呼べる）
 * @param look 時刻の見た目
 * @param light 太陽光
 */
export function applyDayLookSunLight(look: DayLook, light: THREE.DirectionalLight | null | undefined): void {
  if (!light) return;
  sunLightPosition(look.sun, SUN_LIGHT_DISTANCE, sunPosTmp);
  light.position.set(sunPosTmp.x, sunPosTmp.y, sunPosTmp.z);
}

/**
 * 空・霧・環境光・太陽光（色・強さ・位置）へ反映する
 * @param look 時刻の見た目
 * @param t 反映先
 */
export function applyDayLookToScene(look: DayLook, t: DayLookSceneTargets): void {
  const p = look.palette;
  if (t.scene) {
    if (t.scene.background instanceof THREE.Color) t.scene.background.setHex(p.skyHex);
    else t.scene.background = new THREE.Color(p.skyHex);
    t.scene.environmentIntensity = p.environmentIntensity;
    if (t.scene.fog instanceof THREE.Fog) t.scene.fog.color.setHex(p.fogHex);
    else t.scene.fog = new THREE.Fog(p.fogHex, p.fogNear, p.fogFar);
  }
  if (t.hemi) {
    t.hemi.color.setHex(p.ambientHex);
    t.hemi.groundColor.setHex(p.groundHex);
    t.hemi.intensity = p.ambientIntensity;
  }
  if (t.sun) {
    t.sun.color.setHex(p.sunHex);
    t.sun.intensity = p.sunIntensity;
    applyDayLookSunLight(look, t.sun);
  }
}

/**
 * 共有の描画状態（照り返し・窓・ネオンと街灯・路面標示の明るさ・影の太陽）へ反映する
 * @param look 時刻の見た目
 * @param opts 機能
 * @param opts.windowGlow 窓の発光を使うか（使わなければ 0）
 */
export function applyDayLookToShared(look: DayLook, opts: { windowGlow: boolean }): void {
  setGlassGlareStrength(look.cloudStrength);
  setWindowGlowStrength(opts.windowGlow ? look.nightStrength : 0);
  setNightGlowStrength(look.nightStrength);
  setRoadMarkingBrightness(look.markingBrightness);
  setShadowSun(look.sun);
}
