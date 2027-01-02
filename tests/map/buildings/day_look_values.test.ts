import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { FIXED_SUN, sunStateAt } from '../../../src/domain/vfx/sunPath';
import { getBuildingSignageNightStrength } from '../../../src/map/buildings/BuildingSignageMesh';
import { getGiantVisionGlowMaterial } from '../../../src/map/buildings/GiantVisionMesh';
import { getGlassGlareMaterial } from '../../../src/map/lighting/GlassGlareMesh';
import { getNightGlowMaterial } from '../../../src/map/lighting/NightGlowMesh';
import { getRoadWetness } from '../../../src/map/shaders/RoadDetailShader';
import { getWindowGlowUniforms } from '../../../src/map/shaders/WindowGlowShader';
import { getRoadLineMaterial } from '../../../src/map/surfaces/RoadMarkingMaterial';
import {
  applyDayLookSunLight,
  applyDayLookToScene,
  applyDayLookToShared,
  computeDayLook,
  createDayLook,
  DAY_BLEND_STEPS,
} from '../../../src/shared/DayLook';
import { getTimeOfDayPalette } from '../../../src/shared/LightingShadowSystem';

/**
 * 時刻の見た目を求める
 * @param hours 時刻 [時]（null = 昼固定）
 * @returns 時刻の見た目
 */
function lookAt(hours: number | null) {
  const look = createDayLook();
  computeDayLook(hours, look);
  return look;
}

// 描画状態はモジュールで共有しているため、昼へ戻す
afterEach(() => applyDayLookToShared(lookAt(null), { windowGlow: true }));

describe('時刻の見た目の値', () => {
  it('計算前は、灯りの無い昼と固定の太陽を持つ', () => {
    const look = createDayLook();
    expect(look).toMatchObject({
      blend: { a: 'noon', b: 'noon', t: 0 },
      sun: FIXED_SUN,
      cloudStrength: 1,
      nightStrength: 0,
      markingBrightness: 1,
      hours: null,
      dominant: 'noon',
      nightTuneWeight: 0,
      tone: { exposure: 1, gamma: 1 },
    });
    expect(look.palette).toEqual(getTimeOfDayPalette('noon'));
    // 元のパレット・固定の太陽を書き換えない
    expect(look.palette.shadowTintRgb).not.toBe(getTimeOfDayPalette('noon').shadowTintRgb);
    expect(look.sun).not.toBe(FIXED_SUN);
  });

  it.each([
    { hours: 12, cloud: 1, night: 0, marking: 1, dominant: 'noon' },
    { hours: 18, cloud: 0, night: 0.8, marking: 0.55, dominant: 'dusk' },
    { hours: 23, cloud: 0, night: 1, marking: 0.22, dominant: 'night' },
    { hours: 17.25, cloud: 0.5, night: 0.4, marking: 0.775, dominant: 'dusk' },
  ])('$hours 時の雲の影・灯り・路面標示の強さ', ({ hours, cloud, night, marking, dominant }) => {
    const look = lookAt(hours);
    expect(look.hours).toBe(hours);
    expect(look.cloudStrength).toBeCloseTo(cloud, 9);
    expect(look.nightStrength).toBeCloseTo(night, 9);
    expect(look.markingBrightness).toBeCloseTo(marking, 9);
    expect(look.dominant).toBe(dominant);
  });

  it('太陽は毎回動かし、パレットは割合が 1 刻み変わったときだけ作り直す', () => {
    // 16.5 時から 18 時までの 1.5 時間を DAY_BLEND_STEPS 等分した 1 刻み
    const step = 1.5 / DAY_BLEND_STEPS;
    const look = lookAt(17.25);
    const sky = look.palette.skyHex;
    expect(computeDayLook(17.25 + step * 0.4, look)).toBe(false);
    expect(look.palette.skyHex).toBe(sky);
    expect(look.sun).toEqual(sunStateAt(17.25 + step * 0.4, { ...FIXED_SUN }));
    expect(computeDayLook(17.25 + step * 0.6, look)).toBe(true);
    expect(DAY_BLEND_STEPS).toBe(256);
  });

  it('同じ割合でも、時間帯の組が違えば作り直す', () => {
    // 5 時と 18.75 時は、夜と夕方のちょうど中間（向きが逆）
    const look = lookAt(5);
    expect(computeDayLook(18.75, look)).toBe(true);
    expect(look.blend).toEqual({ a: 'dusk', b: 'night', t: 0.5 });
  });
});

describe('時刻の見た目の反映', () => {
  it('空も霧も無いシーンには、パレットの色と距離で作る', () => {
    const look = lookAt(12);
    const scene = new THREE.Scene();
    applyDayLookToScene(look, { scene });
    expect((scene.background as THREE.Color).getHex()).toBe(look.palette.skyHex);
    const fog = scene.fog as THREE.Fog;
    expect([fog.color.getHex(), fog.near, fog.far]).toEqual([look.palette.fogHex, 110, 460]);
    expect(scene.environmentIntensity).toBe(look.palette.environmentIntensity);
  });

  it('空と霧が有れば、作り直さずに色だけ変える', () => {
    const look = lookAt(23);
    const scene = new THREE.Scene();
    const background = new THREE.Color(0xffffff);
    const fog = new THREE.Fog(0xffffff, 3, 7);
    Object.assign(scene, { background, fog });
    applyDayLookToScene(look, { scene });
    expect(scene.background).toBe(background);
    expect(background.getHex()).toBe(look.palette.skyHex);
    expect(scene.fog).toBe(fog);
    expect([fog.near, fog.far]).toEqual([3, 7]);
    expect(fog.color.getHex()).not.toBe(0xffffff);
    expect(scene.environmentIntensity).toBeCloseTo(0.44, 9);
  });

  it('環境光は地面側の色も変える', () => {
    const look = lookAt(18);
    const hemi = new THREE.HemisphereLight();
    applyDayLookToScene(look, { hemi });
    expect(hemi.groundColor.getHex()).toBe(look.palette.groundHex);
  });

  it('太陽光は太陽の向きの 100m 先へ置き、光が無ければ何もしない', () => {
    const look = lookAt(12);
    const light = new THREE.DirectionalLight();
    applyDayLookSunLight(look, light);
    expect(light.position.length()).toBeCloseTo(100, 6);
    expect(light.position.y).toBeGreaterThan(0);
    expect(() => applyDayLookSunLight(look, null)).not.toThrow();
    expect(() => applyDayLookToScene(look, { scene: null, hemi: null, sun: null })).not.toThrow();
  });

  it('照り返し・灯り・看板・巨大ビジョン・路面の明るさと濡れを、時刻に合わせる', () => {
    const noonLine = getRoadLineMaterial().color.clone();
    applyDayLookToShared(lookAt(17.25), { windowGlow: true });
    expect(getGlassGlareMaterial().opacity).toBeCloseTo(0.5, 9);
    expect(getWindowGlowUniforms().uWindowGlow.value).toBeCloseTo(0.4, 9);
    expect(getNightGlowMaterial().opacity).toBeCloseTo(0.4, 9);
    expect(getBuildingSignageNightStrength()).toBeCloseTo(0.4, 9);
    expect(getGiantVisionGlowMaterial().opacity).toBeCloseTo(0.4, 9);
    expect(getRoadWetness()).toBeCloseTo(0.4, 9);
    expect(getRoadLineMaterial().color.r).toBeCloseTo(noonLine.r * 0.775, 6);
  });
});
