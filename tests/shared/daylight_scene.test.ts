import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeSunLightPosition } from '../../src/domain/placement/projectedShadow';
import { ROAD_BASE_COLOR_HEX, SIDEWALK_BASE_COLOR_HEX } from '../../src/domain/road/roadMarkings';
import { configureGameToneMapping, GAME_TONE_MAPPING_EXPOSURE, setupDaylightScene } from '../../src/shared/DaylightScene';
import { getTimeOfDayPalette } from '../../src/shared/LightingShadowSystem';

/**
 * WebGL を持たないレンダラーの代わり（環境マップは作れず null になる）
 * @returns トーンマッピングだけを受け取るオブジェクト
 */
function fakeRenderer(): THREE.WebGLRenderer {
  return { toneMapping: THREE.NoToneMapping, toneMappingExposure: 1 } as unknown as THREE.WebGLRenderer;
}

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * 色の彩度の目安（最大チャンネルと最小チャンネルの差）
 * @param hex 色
 * @returns 0..255
 */
function chroma(hex: number): number {
  const c = [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
  return Math.max(...c) - Math.min(...c);
}

describe('ゲーム本体と共通の描画環境（visual_update_daytime_tokyo_spec §3.5）', () => {
  it('トーンマッピングはゲーム本体と同じ ACES・露出', () => {
    const r = fakeRenderer();
    configureGameToneMapping(r);
    expect(r.toneMapping).toBe(THREE.ACESFilmicToneMapping);
    expect(r.toneMappingExposure).toBe(GAME_TONE_MAPPING_EXPOSURE);
  });

  it('空の色・霧・環境光・太陽光を時間帯パレットどおりに設定し、太陽は投影影と同じ向き', () => {
    const scene = new THREE.Scene();
    const r = fakeRenderer();
    const d = setupDaylightScene(r, scene, 'noon', true);
    const palette = getTimeOfDayPalette('noon');
    expect(r.toneMapping).toBe(THREE.ACESFilmicToneMapping);
    expect((scene.background as THREE.Color).getHex()).toBe(palette.skyHex);
    expect((scene.fog as THREE.Fog).color.getHex()).toBe(palette.fogHex);
    expect(scene.environmentIntensity).toBe(palette.environmentIntensity);
    expect(d.envRenderTarget).toBeNull();
    expect(scene.children).toContain(d.hemi);
    expect(scene.children).toContain(d.sun);
    expect(d.hemi.intensity).toBe(palette.ambientIntensity);
    expect(d.sun.intensity).toBe(palette.sunIntensity);
    const dir = d.sun.position.clone().normalize();
    const expected = new THREE.Vector3(...Object.values(computeSunLightPosition(1))).normalize();
    expect(dir.distanceTo(expected)).toBeLessThan(1e-6);
  });

  it('環境マップを作れたらシーンに付け、作るのに使った物は破棄する', () => {
    const target = new THREE.WebGLRenderTarget(1, 1);
    const fromScene = vi.spyOn(THREE.PMREMGenerator.prototype, 'fromScene').mockReturnValue(target);
    const generator = vi.spyOn(THREE.PMREMGenerator.prototype, 'dispose').mockImplementation(() => undefined);
    const room = vi.spyOn(RoomEnvironment.prototype, 'dispose');
    const scene = new THREE.Scene();
    const renderer = Object.assign(fakeRenderer(), { compile: vi.fn() });
    expect(setupDaylightScene(renderer, scene, 'noon', true).envRenderTarget).toBe(target);
    expect(scene.environment).toBe(target.texture);
    expect(fromScene).toHaveBeenCalledWith(expect.any(RoomEnvironment), 0.04);
    expect(generator).toHaveBeenCalledTimes(1);
    expect(room).toHaveBeenCalledTimes(1);
  });

  it('環境マップを作れなければ、シーンに付けない', () => {
    const scene = new THREE.Scene();
    setupDaylightScene(fakeRenderer(), scene, 'noon', true);
    expect(scene.environment).toBeNull();
  });

  it('高さのかすみはカメラ距離で霧の範囲を変える（無効なら変えない）', () => {
    const on = new THREE.Scene();
    const d = setupDaylightScene(fakeRenderer(), on, 'noon', true);
    d.updateHaze(40);
    const nearFar = (on.fog as THREE.Fog).far;
    d.updateHaze(400);
    expect((on.fog as THREE.Fog).far).not.toBe(nearFar);

    const off = new THREE.Scene();
    const d2 = setupDaylightScene(fakeRenderer(), off, 'noon', false);
    const before = (off.fog as THREE.Fog).far;
    d2.updateHaze(400);
    expect((off.fog as THREE.Fog).far).toBe(before);
  });

  it('昼の街が青暗く見えないよう、空気遠近・環境光・路面・歩道は青みを抑えた明るい色', () => {
    const noon = getTimeOfDayPalette('noon');
    expect(chroma(noon.ambientHex)).toBeLessThanOrEqual(0x14);
    expect(chroma(noon.fogHex)).toBeLessThanOrEqual(0x18);
    expect(chroma(ROAD_BASE_COLOR_HEX)).toBeLessThanOrEqual(0x08);
    expect(chroma(SIDEWALK_BASE_COLOR_HEX)).toBeLessThanOrEqual(0x0a);
    // 歩道は路面より十分明るい
    expect(SIDEWALK_BASE_COLOR_HEX & 0xff).toBeGreaterThan((ROAD_BASE_COLOR_HEX & 0xff) + 0x30);
  });
});
