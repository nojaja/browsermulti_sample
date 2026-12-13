import fs from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { CLOUD_SHADOW_DEPTH } from '../src/domain/placement/cloudShadow';
import { DEFAULT_NIGHT_TUNING, nightAmbient, nightFogHex } from '../src/domain/vfx/nightTuning';
import { FIXED_SUN, sunLightPosition, sunStateAt } from '../src/domain/vfx/sunPath';
import {
  applyDayLookToScene,
  applyDayLookToShared,
  computeDayLook,
  createDayLook,
  dayLookNightTone,
} from '../src/shared/DayLook';
import { getTimeOfDayPalette, lerpTimeOfDayPalette, type TimeOfDayPalette } from '../src/shared/LightingShadowSystem';
import { getGlassGlareMaterial, setGlassGlareStrength } from '../src/map/GlassGlareMesh';
import { getNightGlowMaterial, getNightGlowUniforms, setNightGlowGains } from '../src/map/NightGlowMesh';
import { getLiveSun, setShadowSun } from '../src/map/SunShadow';
import { getWindowGlowUniforms } from '../src/map/WindowGlowShader';
import { getWorldLightUniforms, updateWorldLightUniforms } from '../src/map/WorldLightShader';

/**
 * 16 進の色の 1 成分
 * @param hex 色
 * @param shift ずらす量（16 = 赤、8 = 緑、0 = 青）
 * @returns 0〜255
 */
function channel(hex: number, shift: number): number {
  return (hex >> shift) & 0xff;
}

describe('時間帯パレットの補間（visual_update_daytime_tokyo_spec §10.1）', () => {
  it('端では元のパレットと同じ値、途中は色を成分ごと・数値を線形に混ぜ、書き込み先を使い回す', () => {
    const noon = getTimeOfDayPalette('noon');
    const night = getTimeOfDayPalette('night');
    const out: TimeOfDayPalette = { ...noon, shadowTintRgb: [0, 0, 0] };
    const tint = out.shadowTintRgb;
    expect(lerpTimeOfDayPalette(noon, night, 0, out)).toBe(out);
    expect(out.skyHex).toBe(noon.skyHex);
    expect(out.sunIntensity).toBeCloseTo(noon.sunIntensity, 9);
    lerpTimeOfDayPalette(noon, night, 1, out);
    expect(out.skyHex).toBe(night.skyHex);
    expect(out.enableHeadlights).toBe(true);
    expect(out.mode).toBe('night');
    lerpTimeOfDayPalette(noon, night, 0.5, out);
    expect(out.shadowTintRgb).toBe(tint);
    expect(out.sunIntensity).toBeCloseTo((noon.sunIntensity + night.sunIntensity) / 2, 9);
    expect(out.hazeFarRatio).toBeCloseTo((noon.hazeFarRatio + night.hazeFarRatio) / 2, 9);
    expect(out.shadowTintRgb[1]).toBeCloseTo((noon.shadowTintRgb[1] + night.shadowTintRgb[1]) / 2, 9);
    for (const shift of [16, 8, 0]) {
      const mid = (channel(noon.ambientHex, shift) + channel(night.ambientHex, shift)) / 2;
      expect(Math.abs(channel(out.ambientHex, shift) - mid)).toBeLessThanOrEqual(1);
    }
  });
});

describe('昼だけの演出の強さ（§10.1。雲の影・照り返しを時間帯の割合で弱める）', () => {
  it('雲の影の深さは強さに比例する', () => {
    const u = getWorldLightUniforms();
    updateWorldLightUniforms(u, 10, 0.5);
    expect(u.uCloudDepth.value).toBeCloseTo(CLOUD_SHADOW_DEPTH * 0.5, 9);
    updateWorldLightUniforms(u, 0, 1);
    expect(u.uCloudDepth.value).toBeCloseTo(CLOUD_SHADOW_DEPTH, 9);
  });

  it('照り返しは強さを不透明度にし、0 なら描かない', () => {
    const mat = getGlassGlareMaterial();
    setGlassGlareStrength(0.4);
    expect(mat.visible).toBe(true);
    expect(mat.opacity).toBeCloseTo(0.4, 9);
    setGlassGlareStrength(0);
    expect(mat.visible).toBe(false);
    setGlassGlareStrength(1);
    expect(mat.opacity).toBe(1);
  });
});

describe('ゲーム本体の配線（§10.1）', () => {
  const game = fs.readFileSync('src/game-app/app/GameApp.ts', 'utf8');
  const storage = fs.readFileSync('src/game-app/app/StorageService.ts', 'utf8');

  it('従来の「時間帯ライティング」は無く、開始時間は試合の設定（ホストロビー設定に保存。既定はなし）', () => {
    expect(game).not.toContain('時間帯ライティング</label>');
    expect(game).not.toContain('sel-tod');
    expect(storage).toContain('startTime: DEFAULT_START_TIME');
    expect(storage).not.toContain('timeOfDay');
    // シーンの時計は試合の設定の開始時間から決める
    expect(game).toContain('startClockHours(normalizeStartTime(this.matchStartTime))');
  });

  it('毎フレーム時計を進めて時間帯を反映する', () => {
    expect(game).toContain('this.updateDayCycle(rawDt)');
    expect(game).toContain('advanceDayClock(');
    expect(game).toContain('computeDayLook(');
    expect(game).toContain('applyDayLookToScene(');
    expect(game).toContain('applyDayLookToShared(');
    expect(game).toContain('this.postFx?.setDayBlend(');
  });
});

describe('時刻の見た目の計算と反映（§10.1・§10.6・§10.7。ゲーム本体とエディタで共通）', () => {
  afterEach(() => {
    const look = createDayLook();
    computeDayLook(null, look);
    applyDayLookToShared(look, { windowGlow: true });
  });

  it('なし（null）は昼のパレット・固定の太陽、夜は灯り 1・影の濃さ 0、パレットが変わったかを返す', () => {
    const look = createDayLook();
    expect(computeDayLook(null, look)).toBe(true);
    expect(look.palette.skyHex).toBe(getTimeOfDayPalette('noon').skyHex);
    expect(look.sun).toEqual(FIXED_SUN);
    expect(look.cloudStrength).toBe(1);
    expect(look.nightStrength).toBe(0);
    expect(look.dominant).toBe('noon');
    expect(computeDayLook(null, look)).toBe(false);
    expect(computeDayLook(21, look)).toBe(true);
    expect(look.palette.skyHex).toBe(getTimeOfDayPalette('night').skyHex);
    expect(look.nightStrength).toBe(1);
    expect(look.cloudStrength).toBe(0);
    expect(look.sun.strength).toBe(0);
    expect(look.dominant).toBe('night');
    computeDayLook(8, look);
    const sun = sunStateAt(8, { dirX: 0, dirY: 0, lengthPerMeter: 0, strength: 0 });
    expect(look.sun).toEqual(sun);
  });

  it('割り当てを使い回す（同じパレット・太陽のオブジェクト）', () => {
    const look = createDayLook();
    const { palette, sun, blend } = look;
    computeDayLook(17.2, look);
    computeDayLook(3, look);
    expect(look.palette).toBe(palette);
    expect(look.sun).toBe(sun);
    expect(look.blend).toBe(blend);
  });

  it('シーンへ空・霧・光の色と、太陽の位置を反映する', () => {
    const look = createDayLook();
    computeDayLook(18.5, look);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0);
    scene.fog = new THREE.Fog(0, 1, 2);
    const hemi = new THREE.HemisphereLight();
    const sunLight = new THREE.DirectionalLight();
    applyDayLookToScene(look, { scene, hemi, sun: sunLight });
    expect((scene.background as THREE.Color).getHex()).toBe(look.palette.skyHex);
    // 夜の見え方の調整（§10.11）を掛けた霧・環境光
    const w = look.nightTuneWeight;
    expect(w).toBeGreaterThan(0);
    expect((scene.fog as THREE.Fog).color.getHex()).toBe(nightFogHex(look.palette.fogHex, look.tuning.fog, w));
    const amb = nightAmbient(look.palette.ambientHex, look.palette.ambientIntensity, look.tuning.ambient, w, {
      hex: 0,
      intensity: 0,
    });
    expect(hemi.intensity).toBeCloseTo(amb.intensity, 9);
    expect(hemi.color.getHex()).toBe(amb.hex);
    expect(sunLight.intensity).toBeCloseTo(look.palette.sunIntensity, 9);
    expect(sunLight.color.getHex()).toBe(look.palette.sunHex);
    const p = sunLightPosition(look.sun, 100, { x: 0, y: 0, z: 0 });
    expect(sunLight.position.x).toBeCloseTo(p.x, 6);
    expect(sunLight.position.y).toBeCloseTo(p.y, 6);
    expect(sunLight.position.z).toBeCloseTo(p.z, 6);
  });

  it('共有の強さ（照り返し・窓・ネオン・影の太陽）を反映する。窓は機能が無効なら 0', () => {
    const look = createDayLook();
    computeDayLook(21, look);
    applyDayLookToShared(look, { windowGlow: true });
    expect(getGlassGlareMaterial().visible).toBe(false);
    expect(getWindowGlowUniforms().uWindowGlow.value).toBe(1);
    expect(getNightGlowMaterial().visible).toBe(true);
    expect(getLiveSun().strength).toBe(0);
    applyDayLookToShared(look, { windowGlow: false });
    expect(getWindowGlowUniforms().uWindowGlow.value).toBe(0);
    computeDayLook(null, look);
    applyDayLookToShared(look, { windowGlow: true });
    expect(getLiveSun()).toEqual(FIXED_SUN);
    expect(getNightGlowMaterial().visible).toBe(false);
    setShadowSun(FIXED_SUN);
  });

  it('夜の見え方の調整（§10.11）: 既定は 1、霧・環境光・色調と露出・こぼれ光と 1 階の明かりの倍率へ反映し、昼は効かない', () => {
    const look = createDayLook();
    expect(look.tuning).toEqual(DEFAULT_NIGHT_TUNING);
    expect(look.tuning).not.toBe(DEFAULT_NIGHT_TUNING);
    computeDayLook(21, look);
    expect(look.nightTuneWeight).toBe(1);
    look.tuning.windowSpill = 0.5;
    look.tuning.shopFront = 1.5;
    look.tuning.exposure = 2;
    applyDayLookToShared(look, { windowGlow: true });
    expect(getNightGlowUniforms().uGlowGains.value.x).toBeCloseTo(0.5, 9);
    expect(getNightGlowUniforms().uGlowGains.value.y).toBeCloseTo(1.5, 9);
    const tone = dayLookNightTone(look);
    expect(tone).toBe(look.tone);
    expect(tone.exposure).toBeCloseTo(1 + 0.35 * 2, 9);
    // 0 なら元のまま
    look.tuning.fog = 0;
    look.tuning.ambient = 0;
    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight();
    applyDayLookToScene(look, { scene, hemi });
    expect((scene.fog as THREE.Fog).color.getHex()).toBe(look.palette.fogHex);
    expect(hemi.intensity).toBeCloseTo(look.palette.ambientIntensity, 9);
    // 昼は効かない
    computeDayLook(null, look);
    expect(look.nightTuneWeight).toBe(0);
    expect(dayLookNightTone(look)).toEqual({ exposure: 1, gamma: 1 });
    setNightGlowGains(1, 1);
  });
});

describe('夜の見え方の調整の配線（§10.11）', () => {
  const game = `${fs.readFileSync('src/game-app/app/GameApp.ts', 'utf8')}\n${fs.readFileSync('src/game-app/app/screens/SettingsAndResultScreens.ts', 'utf8')}`;
  const storage = fs.readFileSync('src/game-app/app/StorageService.ts', 'utf8');

  it('設定画面に 5 つのスライダーを置き、動かしたら時刻の見た目を強制的に反映し直して保存する', () => {
    expect(game).toContain('buildNightTuningFieldsHtml(');
    expect(game).toContain('bindNightTuningSliders(');
    expect(game).toContain('readNightTuning(');
    expect(game).toContain('this.applyNightTuning(');
    expect(game).toContain('this.applyDayBlend(true)');
    expect(game).toContain('nightTuning');
    expect(storage).toContain('normalizeNightTuning(');
  });

  it('色調と露出はポストエフェクトへ渡す', () => {
    expect(game).toContain('dayLookNightTone(look)');
    expect(game).toContain('this.postFx?.setNightTone(');
  });
});
