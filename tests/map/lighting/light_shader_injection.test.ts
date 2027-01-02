import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GLARE_FULL_FACING, GLARE_MIN_FACING } from '../../../src/domain/placement/glassGlare';
import { SHADOW_DIR, SHADOW_LENGTH_PER_METER } from '../../../src/domain/placement/projectedShadow';
import { WINDOW_GLOW_INTENSITY } from '../../../src/domain/vfx/nightLights';
import { FIXED_SUN } from '../../../src/domain/vfx/sunPath';
import { createAviationLightsMesh } from '../../../src/map/lighting/AviationLights';
import { buildGlassGlareMesh, setGlassGlareTimeOfDay } from '../../../src/map/lighting/GlassGlareMesh';
import { applySunShadow, getSunShadowUniforms, registerSunStrength, setShadowSun } from '../../../src/map/lighting/SunShadow';
import { getRooftopShadowMaterial } from '../../../src/map/lighting/WorldShadowBuilder';
import { applyWindowGlow, getWindowGlowUniforms } from '../../../src/map/shaders/WindowGlowShader';
import {
  attachCloudShadowShader,
  attachDappledLightShader,
  CLOUD_SHADOW_FRAGMENT,
  DAPPLE_FRAGMENT,
  getWorldLightNoiseTexture,
  getWorldLightUniforms,
} from '../../../src/map/shaders/WorldLightShader';
import { compileShader, FRAGMENT_SOURCE, VERTEX_SOURCE } from '../../helpers/rendering/shaderHarness';

const BEGIN = '#include <begin_vertex>';
const PROJECT = '#include <project_vertex>';
const COMMON = '#include <common>';

afterEach(() => {
  setShadowSun(FIXED_SUN);
  setGlassGlareTimeOfDay('noon');
});

describe('窓の発光の差し込み', () => {
  it('外装属性と窓の位置を varying で渡し、共有 uniform を参照する', () => {
    const material = new THREE.MeshLambertMaterial();
    const previous = vi.fn();
    material.onBeforeCompile = previous;
    applyWindowGlow(material);
    applyWindowGlow(material);
    const shader = compileShader(material);
    expect(previous).toHaveBeenCalledTimes(1);
    expect(material.customProgramCacheKey().match(/\|windowGlow/g)).toHaveLength(1);
    expect(shader.uniforms).toEqual({
      uWindowGlow: getWindowGlowUniforms().uWindowGlow,
      tWindowMask: getWindowGlowUniforms().tWindowMask,
    });
    expect(shader.uniforms.uWindowGlow).toBe(getWindowGlowUniforms().uWindowGlow);
    expect(shader.vertexShader).toBe(
      VERTEX_SOURCE.replace(
        COMMON,
        `${COMMON}\nattribute vec4 facade;\nvarying vec4 vFacade;\nvarying vec3 vWinPos;`,
      ).replace(PROJECT, `${PROJECT}\nvFacade = facade;\nvWinPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`),
    );
    expect(shader.fragmentShader).toContain(
      `${COMMON}\nvarying vec4 vFacade;\nvarying vec3 vWinPos;\nuniform float uWindowGlow;\nuniform sampler2D tWindowMask;\nvoid main`,
    );
    // 差し込みは発光のチャンクの直後だけで、前後の並びは変えない
    const [before, after] = shader.fragmentShader.split('#include <emissivemap_fragment>');
    expect(before).toMatch(/#include <color_fragment>\n$/);
    expect(after).toMatch(/^\n#ifdef USE_MAP\n[^]*\n#endif\n#include <lights_fragment_end>\n/);
    const gain = Number(/totalEmissiveRadiance \+= winTemp \* \(([\d.]+) \*/.exec(after)?.[1]);
    expect(gain).toBeCloseTo(WINDOW_GLOW_INTENSITY * 0.56, 3);
  });
});

describe('太陽の影の差し込み', () => {
  const FLAT_HEADER = 'attribute float shadowH;\nuniform vec2 uShadowDelta;\n';
  const SLOPE_HEADER = 'attribute float shadowH;\nattribute vec2 shadowSlope;\nuniform vec2 uShadowDelta;\n';
  /**
   * 射影の後に影をずらす GLSL
   * @param y 高さ方向のずれの式
   * @returns GLSL
   */
  const shift = (y: string) => `${PROJECT}
mvPosition.xyz += (viewMatrix * vec4(uShadowDelta.x * shadowH, ${y}, uShadowDelta.y * shadowH, 0.0)).xyz;
gl_Position = projectionMatrix * mvPosition;
`;

  it.each([
    ['水平な影（既定）', undefined, 'sunShadow', FLAT_HEADER, shift('0.0')],
    ['斜面に沿う影', true, 'sunShadowSlope', SLOPE_HEADER, shift('dot(shadowSlope, uShadowDelta) * shadowH')],
  ])('%s は属性を宣言し、射影の後で位置をずらす', (_label, withSlope, key, header, body) => {
    const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4 });
    applySunShadow(material, withSlope);
    applySunShadow(material, withSlope);
    expect(material.customProgramCacheKey().split('|').slice(1)).toEqual([key]);
    const shader = compileShader(material);
    expect(shader.uniforms.uShadowDelta).toBe(getSunShadowUniforms().uShadowDelta);
    expect(shader.vertexShader).toBe(VERTEX_SOURCE.replace(COMMON, `${COMMON}\n${header}`).replace(PROJECT, body));
    expect(shader.fragmentShader).toBe(FRAGMENT_SOURCE);
    const bare = compileShader(material, `void main() {\n${PROJECT}\n}`);
    expect(bare.vertexShader).toBe(`${header}void main() {\n${body}\n}`);
  });

  it('射影チャンクの無いシェーダは変えない', () => {
    const material = new THREE.MeshBasicMaterial();
    applySunShadow(material);
    const shader = compileShader(material, `${COMMON}\nvoid main() {}`);
    expect(shader.vertexShader).toBe(`${COMMON}\nvoid main() {}`);
    expect(shader.uniforms).toEqual({});
  });

  it('同じマテリアルへの 2 回目の適用は、元の不透明度を登録し直さない', () => {
    const material = new THREE.MeshBasicMaterial({ opacity: 0.8 });
    applySunShadow(material);
    setShadowSun({ ...FIXED_SUN, strength: 0.5 });
    applySunShadow(material);
    expect(material.opacity).toBeCloseTo(0.4, 9);
  });

  it('登録した時点の太陽の濃さをすぐ反映し、濃さ 0.001 以下では描かない', () => {
    setShadowSun({ ...FIXED_SUN, strength: 0.5 });
    const material = new THREE.MeshBasicMaterial({ opacity: 0.6, alphaTest: 0.2 });
    registerSunStrength(material);
    expect([material.opacity, material.alphaTest]).toEqual([0.3, 0.1]);
    setShadowSun({ ...FIXED_SUN, strength: 0.001 });
    expect(material.visible).toBe(false);
    setShadowSun({ ...FIXED_SUN, strength: 0.002 });
    expect(material.visible).toBe(true);
  });

  it('屋上の影は、ずらした後に屋上の矩形の中へ収める', () => {
    const material = getRooftopShadowMaterial();
    expect(material.customProgramCacheKey()).toMatch(/\|rooftopShadow$/);
    expect(material.userData.rooftopShadowAttached).toBe(true);
    const shader = compileShader(material);
    expect(shader.uniforms.uShadowDelta).toBe(getSunShadowUniforms().uShadowDelta);
    expect(shader.vertexShader).toBe(
      VERTEX_SOURCE.replace(
        COMMON,
        `${COMMON}
attribute float shadowH;
attribute vec4 roofClip;
attribute vec2 roofAxis;
uniform vec2 uShadowDelta;
`,
      ).replace(
        BEGIN,
        `${BEGIN}
transformed.xz += uShadowDelta * shadowH;
vec2 roofSide = vec2(-roofAxis.y, roofAxis.x);
vec2 roofD = transformed.xz - roofClip.xy;
vec2 roofUv = clamp(vec2(dot(roofD, roofAxis), dot(roofD, roofSide)), -roofClip.zw, roofClip.zw);
transformed.xz = roofClip.xy + roofUv.x * roofAxis + roofUv.y * roofSide;
`,
      ),
    );
  });
});

describe('雲の影・木漏れ日の差し込み', () => {
  const uniforms = getWorldLightUniforms();

  /**
   * ワールド XZ の varying を足した頂点シェーダ
   * @param name varying の名前
   * @returns 頂点シェーダ
   */
  function vertexWith(name: string): string {
    return VERTEX_SOURCE.replace(COMMON, `${COMMON}\nvarying vec2 ${name};\n`).replace(
      PROJECT,
      `${PROJECT}
vec4 ${name}World = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
${name}World = instanceMatrix * ${name}World;
#endif
${name} = (modelMatrix * ${name}World).xz;
`,
    );
  }

  const CLOUD_HEADER =
    'uniform sampler2D uWlNoise;\nuniform vec2 uCloudOffset;\nuniform float uCloudDepth;\nvarying vec2 vCloudXZ;\n';
  const DAPPLE_HEADER = 'uniform sampler2D uWlNoise;\nuniform vec2 uDappleSway;\nvarying vec2 vDappleXZ;\n';
  const CASES = [
    [
      '雲の影',
      attachCloudShadowShader,
      'cloud-shadow',
      'vCloudXZ',
      CLOUD_HEADER,
      '#include <lights_fragment_end>',
      CLOUD_SHADOW_FRAGMENT,
    ],
    [
      '木漏れ日',
      attachDappledLightShader,
      'dappled-light',
      'vDappleXZ',
      DAPPLE_HEADER,
      '#include <opaque_fragment>',
      DAPPLE_FRAGMENT,
    ],
  ] as const;

  it.each(CASES)(
    '%s は宣言とワールド座標を足し、対象のチャンクを置き換える',
    (_l, attach, key, varying, header, chunk, body) => {
      const material = new THREE.MeshLambertMaterial();
      attach(material, uniforms);
      expect(material.customProgramCacheKey().split('|').at(-1)).toBe(key);
      const shader = compileShader(material);
      expect(shader.vertexShader).toBe(vertexWith(varying));
      expect(shader.fragmentShader).toBe(FRAGMENT_SOURCE.replace(COMMON, `${COMMON}\n${header}`).replace(chunk, body));
      expect(shader.uniforms.uWlNoise).toBe(uniforms.uWlNoise);
      const bare = compileShader(material, `void main() {\n${PROJECT}\n}`, `void main() {\n${chunk}\n}`);
      expect(bare.vertexShader.startsWith(`varying vec2 ${varying};\nvoid main()`)).toBe(true);
      expect(bare.fragmentShader).toBe(`${header}void main() {\n${body}\n}`);
    },
  );

  it.each(CASES)(
    '%s は、頂点・フラグメントの片方でも対象のチャンクが無ければ何も変えない',
    (_l, attach, _k, _v, _h, chunk) => {
      const material = new THREE.MeshLambertMaterial();
      attach(material, uniforms);
      for (const [vertex, fragment] of [
        ['void main() {}', chunk],
        [PROJECT, 'void main() {}'],
      ]) {
        expect(compileShader(material, vertex, fragment)).toEqual({
          uniforms: {},
          vertexShader: vertex,
          fragmentShader: fragment,
        });
      }
    },
  );

  it('木漏れ日の不透明度は下限と残りの幅の和が 1 になる', () => {
    const [, min, range] = /diffuseColor\.a \*= ([\d.]+) \+ ([\d.]+) \* smoothstep/.exec(DAPPLE_FRAGMENT) ?? [];
    expect(Number(min) + Number(range)).toBeCloseTo(1, 9);
  });

  it('ノイズテクスチャは GPU へ転送される状態で作る', () => {
    expect(getWorldLightNoiseTexture().version).toBeGreaterThan(0);
  });

  it('木漏れ日を切った設定では、植物の影のマテリアルへ差し込まない', async () => {
    // 植物の影のマテリアルは全テストで使い回されるので、読み直して差し込み前の状態から確かめる
    vi.resetModules();
    const light = await import('../../../src/map/shaders/WorldLightShader');
    const vegetation = (await import('../../../src/map/lighting/WorldShadowBuilder')).getVegetationShadowMaterial();
    expect(vegetation.userData.dappledLightAttached).toBeUndefined();
    light.applyWorldLightToGroup(new THREE.Group(), uniforms, { cloudShadows: false, dappledLight: false });
    expect(vegetation.userData.dappledLightAttached).toBeUndefined();
    light.applyWorldLightToGroup(new THREE.Group(), uniforms, { cloudShadows: false, dappledLight: true });
    expect(vegetation.userData.dappledLightAttached).toBe(true);
  });
});

describe('窓ガラスの照り返し', () => {
  it('加算合成で路面より手前に描き、強さ 0.001 以下では描かない', async () => {
    // 共有マテリアルは最初に 1 度だけ作られるので、読み直して作る所から確かめる
    vi.resetModules();
    const fresh = await import('../../../src/map/lighting/GlassGlareMesh');
    const material = fresh.getGlassGlareMaterial();
    expect(fresh.getGlassGlareMaterial()).toBe(material);
    expect(material.color.getHex()).toBe(0xffe8c2);
    expect(material).toMatchObject({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    });
    fresh.setGlassGlareStrength(0.001);
    expect(material.visible).toBe(false);
    fresh.setGlassGlareStrength(0.5);
    expect([material.visible, material.opacity]).toEqual([true, 0.5]);
  });

  it('今の太陽の uniform を参照し、壁の向きに応じた濃さを不透明度へ掛ける', async () => {
    vi.resetModules();
    const fresh = await import('../../../src/map/lighting/GlassGlareMesh');
    const { getSunShadowUniforms: freshUniforms } = await import('../../../src/map/lighting/SunShadow');
    const material = fresh.getGlassGlareMaterial();
    expect(material.userData.glareSunAttached).toBe(true);
    expect(material.customProgramCacheKey()).toMatch(/\|glareSun$/);
    const shader = compileShader(material);
    const sun = freshUniforms();
    expect(shader.uniforms.uSunDir).toBe(sun.uSunDir);
    expect(shader.uniforms.uSunLength).toBe(sun.uSunLength);
    expect(shader.uniforms.uSunStrength).toBe(sun.uSunStrength);
    expect(shader.vertexShader).toBe(
      VERTEX_SOURCE.replace(
        COMMON,
        `${COMMON}
attribute vec3 glare;
uniform vec2 uSunDir;
uniform float uSunLength;
uniform float uSunStrength;
varying float vGlareFacing;
`,
      ).replace(
        BEGIN,
        `${BEGIN}
vec2 glareR = reflect(uSunDir, glare.yz);
transformed.xz += glareR * glare.x * uSunLength;
vGlareFacing = smoothstep(${GLARE_MIN_FACING.toFixed(2)}, ${GLARE_FULL_FACING.toFixed(2)}, -dot(uSunDir, glare.yz)) * uSunStrength;
`,
      ),
    );
    expect(shader.fragmentShader).toBe(
      FRAGMENT_SOURCE.replace(COMMON, `${COMMON}\nvarying float vGlareFacing;`).replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.a *= vGlareFacing;',
      ),
    );
  });

  it('対象の建物が無ければメッシュを作らない', () => {
    expect(buildGlassGlareMesh([], () => 0)).toBeNull();
  });
});

describe('航空障害灯のメッシュ', () => {
  it('円板を水平に寝かせて表を上へ向け、霧に沈めず、書き込んだ位置を転送する', () => {
    const mesh = createAviationLightsMesh([[3, 50, 7]], 0.5, 1);
    if (!mesh) throw new Error('mesh がない');
    const normal = mesh.geometry.getAttribute('normal');
    expect([normal.getX(0), normal.getY(0), normal.getZ(0)].map((v) => Math.round(v))).toEqual([0, 1, 0]);
    expect((mesh.material as THREE.ShaderMaterial).fog).toBe(false);
    expect((mesh.material as THREE.ShaderMaterial).depthWrite).toBe(false);
    expect(mesh.frustumCulled).toBe(false);
    expect(mesh.instanceMatrix.version).toBeGreaterThan(0);
    const [, on, off] =
      /1\.0 - smoothstep\(([\d.]+), ([\d.]+), phase\)/.exec((mesh.material as THREE.ShaderMaterial).vertexShader) ?? [];
    expect(Number(off)).toBeGreaterThan(Number(on));
  });
});

describe('固定の太陽', () => {
  it('影のずれは固定の太陽で 0 になる', () => {
    expect(FIXED_SUN.dirX * FIXED_SUN.lengthPerMeter).toBeCloseTo(SHADOW_DIR.x * SHADOW_LENGTH_PER_METER, 9);
  });
});
