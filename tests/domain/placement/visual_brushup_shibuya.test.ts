import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SHADOW_GROUND_OFFSET } from '../../../src/domain/placement/projectedShadow';
import { ROOFTOP_SHADOW_OPACITY } from '../../../src/domain/placement/rooftopMesh';
import { streetLightGlowQuads } from '../../../src/domain/placement/streetLights';
import { UNDER_DECK_STRUCTURE_BRIGHTNESS } from '../../../src/domain/road/viaductShade';
import {
  SHOP_FRONT_RGB,
  WINDOW_GLOW_INTENSITY,
  WINDOW_LIT_RATIO,
  WINDOW_SPILL_GAIN,
} from '../../../src/domain/vfx/nightLights';
import { AVIATION_GLARE_SCALE } from '../../../src/map/lighting/AviationLights';
import { applyRoadDetail, getRoadWetness, setRoadWetness } from '../../../src/map/shaders/RoadDetailShader';
import { applyWindowGlow } from '../../../src/map/shaders/WindowGlowShader';
import { getTimeOfDayPalette } from '../../../src/shared/LightingShadowSystem';
import { gradeColor } from '../../../src/shared/PostFxGrade';

describe('渋谷コンセプトビジュアル ブラッシュアップ（visual_update_daytime_tokyo §15）', () => {
  it('項目1: duskは暖色斜光×青灰の影、nightはディテールが読める環境光、noonは適度なコントラストと新緑ブーストを持つ', () => {
    const dusk = getTimeOfDayPalette('dusk');
    const night = getTimeOfDayPalette('night');

    const sunR = (dusk.sunHex >> 16) & 0xff;
    const sunB = dusk.sunHex & 0xff;
    expect(sunR).toBeGreaterThan(sunB + 120);
    expect(dusk.sunIntensity).toBeGreaterThanOrEqual(0.9);
    // dusk環境光は紫(R強め)ではなく青灰寄り
    const ambR = (dusk.ambientHex >> 16) & 0xff;
    const ambB = dusk.ambientHex & 0xff;
    expect(ambB).toBeGreaterThan(ambR);

    // nightは黒潰れしないよう環境光を引き上げる
    expect(night.ambientIntensity).toBeGreaterThanOrEqual(0.38);
    expect(night.environmentIntensity).toBeGreaterThanOrEqual(0.3);

    // noonの新緑ブースト
    const [, gOut] = gradeColor('noon', 0.25, 0.55, 0.25);
    expect(gOut).toBeGreaterThan(0.55);
  });

  it('項目2: 夜の窓発光は白飛び防止の輝度と色温度バリエーションを持つ', () => {
    expect(WINDOW_GLOW_INTENSITY).toBeLessThanOrEqual(1.15);
    expect(WINDOW_LIT_RATIO).toBeLessThanOrEqual(0.45);

    const mat = new THREE.MeshLambertMaterial({ map: new THREE.Texture() });
    applyWindowGlow(mat);
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\n#include <project_vertex>',
      fragmentShader: '#include <common>\n#include <emissivemap_fragment>',
    };
    mat.onBeforeCompile(shader as never, undefined as never);
    // ハッシュによる色温度・明度の揺らぎが入っている
    expect(shader.fragmentShader).toContain('winTemp');
    expect(shader.fragmentShader).toContain('winDim');
  });

  it('項目3: 航空障害灯のグレアを抑え、街灯の光だまりはLED白とアンバーの色味を持つ', () => {
    expect(AVIATION_GLARE_SCALE).toBeLessThanOrEqual(3.0);

    const colors = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const quads = streetLightGlowQuads(
        {
          edgeId: `edge_${i}`,
          side: i % 2 === 0 ? 'left' : 'right',
          along: i * 30,
          x: i * 20,
          y: 0,
          z: 0,
          angle: 0,
          height: 5.6,
          headX: i * 20 + 1.8,
          headY: 0,
        },
        () => 0,
      );
      const pool = quads[0];
      colors.add(pool.rgb.map((v) => v.toFixed(2)).join(','));
    }
    expect(colors.size).toBeGreaterThanOrEqual(2);
  });

  it('項目4: SHADOW_GROUND_OFFSET は歩道と車道の段差(0.07m)を上回る', () => {
    expect(SHADOW_GROUND_OFFSET).toBeGreaterThanOrEqual(0.08);
  });

  it('項目5: RoadDetailShader が uRoadWetness uniform を持ち、setRoadWetness で更新できる', () => {
    const mat = new THREE.MeshLambertMaterial();
    applyRoadDetail(mat, { grain: true, mottle: true, sparkle: false });
    const shader = {
      uniforms: {} as Record<string, { value: number }>,
      vertexShader: '#include <project_vertex>',
      fragmentShader: '#include <color_fragment>\n#include <emissivemap_fragment>',
    };
    mat.onBeforeCompile(shader as never, undefined as never);
    expect(shader.uniforms.uRoadWetness).toBeDefined();
    expect(shader.fragmentShader).toContain('uRoadWetness');

    setRoadWetness(0.85);
    expect(getRoadWetness()).toBeCloseTo(0.85, 6);
    setRoadWetness(0);
    expect(getRoadWetness()).toBeCloseTo(0, 6);
  });

  it('項目6: 店舗1階の明かりと窓のこぼれ光が沿道の賑わいを強める値になっている', () => {
    expect(WINDOW_SPILL_GAIN).toBeGreaterThanOrEqual(0.24);
    expect(SHOP_FRONT_RGB[0]).toBeGreaterThanOrEqual(0.58);
  });

  it('項目7: 屋上の設備・パラペット影は立体感を強める不透明度を持つ', () => {
    expect(ROOFTOP_SHADOW_OPACITY).toBeGreaterThanOrEqual(0.55);
  });

  it('項目9: 高架下の暗がり係数は地上との高低差をはっきりさせる暗さである', () => {
    expect(UNDER_DECK_STRUCTURE_BRIGHTNESS).toBeLessThanOrEqual(0.6);
  });
});
