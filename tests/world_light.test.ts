import fs from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  CLOUD_EDGE0,
  CLOUD_EDGE1,
  CLOUD_NOISE_SIZE,
  CLOUD_SHADOW_DEPTH,
  cloudOffsetAt,
  cloudStrengthForTimeOfDay,
  dappleSwayAt,
} from '../src/domain/placement/cloudShadow';
import { GLARE_OPACITY_MAX, GLARE_OPACITY_MIN } from '../src/domain/placement/glassGlare';
import type { ProceduralBuildingDescriptor } from '../src/domain/placement/proceduralStructures';
import type { UnderDeckField } from '../src/domain/road/viaductShade';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { FIXED_SUN } from '../src/domain/vfx/sunPath';
import {
  buildGlassGlareMesh,
  GLARE_RENDER_ORDER,
  getGlassGlareMaterial,
  setGlassGlareTimeOfDay,
} from '../src/map/GlassGlareMesh';
import { attachSeeThroughShader, createSeeThroughUniforms } from '../src/map/SeeThroughShader';
import { getSunShadowUniforms, setShadowSun } from '../src/map/SunShadow';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import {
  applyWorldLightToGroup,
  attachCloudShadowShader,
  attachDappledLightShader,
  CLOUD_SHADOW_FRAGMENT,
  DAPPLE_FRAGMENT,
  getWorldLightNoiseTexture,
  getWorldLightUniforms,
  updateWorldLightUniforms,
} from '../src/map/WorldLightShader';
import { getVegetationShadowMaterial, getWorldShadowMaterial } from '../src/map/WorldShadowBuilder';
import { readGameAppSource } from './helpers/gameAppSource';

/**
 * マテリアルの onBeforeCompile を、ShaderLib の素のシェーダで実行する
 * @param material 対象マテリアル
 * @param lib ShaderLib の名前
 * @returns 差し込み後のシェーダ
 */
function compileWith(
  material: THREE.Material,
  lib: 'lambert' | 'basic',
): { vertexShader: string; fragmentShader: string; uniforms: Record<string, unknown> } {
  const src = THREE.ShaderLib[lib];
  const shader = {
    vertexShader: src.vertexShader,
    fragmentShader: src.fragmentShader,
    uniforms: {} as Record<string, unknown>,
  };
  material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader;
}

/**
 * 試験用のオフィスビル（6 階）
 * @returns 建物記述子
 */
function office(): ProceduralBuildingDescriptor {
  return {
    kind: 'office_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x: 50,
    y: 50,
    w: 20,
    d: 20,
    baseZ: 0,
    facingRad: 0,
    colorHex: 0x94a3b8,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x64748b,
    layers: [
      { role: 'ground', moduleId: 'g', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
      { role: 'mid', moduleId: 'm', zBottom: 4, height: 16, repeatY: 5, insetMeters: 0 },
    ],
    collisionParts: [{ x: 50, y: 50, w: 20, d: 20 }],
  };
}

/** 木漏れ日の不透明度の変調の式 */
const DAPPLE_ALPHA_MUL = 'diffuseColor.a *=';

describe('雲の影・木漏れ日のシェーダ（visual_update_daytime_tokyo_spec §7.1・§7.2）', () => {
  it('ノイズは 256×256 の 1 枚を共有し、LINEAR・REPEAT・ミップマップなし（ドメインの標本化と同じ）', () => {
    const tex = getWorldLightNoiseTexture();
    expect(getWorldLightNoiseTexture()).toBe(tex);
    expect(tex.image.width).toBe(CLOUD_NOISE_SIZE);
    expect(tex.wrapS).toBe(THREE.RepeatWrapping);
    expect(tex.wrapT).toBe(THREE.RepeatWrapping);
    expect(tex.minFilter).toBe(THREE.LinearFilter);
    expect(tex.generateMipmaps).toBe(false);
    expect(getWorldLightUniforms().uWlNoise.value).toBe(tex);
  });

  it.each([
    ['noon', CLOUD_SHADOW_DEPTH],
    ['dusk', 0],
    ['night', 0],
  ])('ユニフォームの更新: 雲の流れ・葉の揺れ・時間帯の強さ（%s → 深さ %d）', (tod, depth) => {
    const u = getWorldLightUniforms();
    updateWorldLightUniforms(u, 123.4, cloudStrengthForTimeOfDay(tod));
    expect(u.uCloudOffset.value.x).toBeCloseTo(cloudOffsetAt(123.4, 'x'), 5);
    expect(u.uCloudOffset.value.y).toBeCloseTo(cloudOffsetAt(123.4, 'y'), 5);
    expect(u.uDappleSway.value.x).toBeCloseTo(dappleSwayAt(123.4, 'x'), 6);
    expect(u.uCloudDepth.value).toBeCloseTo(depth, 6);
    updateWorldLightUniforms(u, 0, 1);
  });

  it('シェーダの式はドメインと同じ定数を使う', () => {
    expect(CLOUD_SHADOW_FRAGMENT).toContain('640.0');
    expect(CLOUD_SHADOW_FRAGMENT).toContain(`smoothstep(${CLOUD_EDGE0}, ${CLOUD_EDGE1}, cloudN)`);
    expect(CLOUD_SHADOW_FRAGMENT).toContain('reflectedLight.directDiffuse *=');
    expect(DAPPLE_FRAGMENT).toContain(DAPPLE_ALPHA_MUL);
    expect(DAPPLE_FRAGMENT.trim().endsWith('#include <opaque_fragment>')).toBe(true);
  });

  it('雲の影は光を受けるマテリアルの直射の拡散光に掛け、1 回だけ差し込む', () => {
    const u = getWorldLightUniforms();
    const mat = new THREE.MeshLambertMaterial();
    attachCloudShadowShader(mat, u);
    attachCloudShadowShader(mat, u);
    const shader = compileWith(mat, 'lambert');
    expect(shader.vertexShader).toContain('vCloudXZ = (modelMatrix * vCloudXZWorld).xz;');
    expect(shader.fragmentShader.match(/uCloudDepth \* smoothstep/g)).toHaveLength(1);
    expect(shader.uniforms.uWlNoise).toBe(u.uWlNoise);
    expect(shader.uniforms.uCloudOffset).toBe(u.uCloudOffset);
    expect(mat.customProgramCacheKey()).toContain('cloud-shadow');
  });

  it('光を受けないマテリアル（影・標示などの MeshBasic）には差し込まない', () => {
    const mat = new THREE.MeshBasicMaterial();
    attachCloudShadowShader(mat, getWorldLightUniforms());
    expect(mat.userData.cloudShadowAttached).toBeUndefined();
  });

  it('透かし窓の差し込みと両立する（どちらの順でも両方入る）', () => {
    const u = getWorldLightUniforms();
    const a = new THREE.MeshLambertMaterial();
    attachSeeThroughShader(a, createSeeThroughUniforms());
    attachCloudShadowShader(a, u);
    const b = new THREE.MeshLambertMaterial();
    attachCloudShadowShader(b, u);
    attachSeeThroughShader(b, createSeeThroughUniforms());
    for (const m of [a, b]) {
      const s = compileWith(m, 'lambert');
      expect(s.fragmentShader).toContain('bayer4x4(gl_FragCoord.xy)');
      expect(s.fragmentShader).toContain('uCloudDepth * smoothstep');
      expect(s.vertexShader).toContain('vSeeThroughWorldY');
      expect(s.vertexShader).toContain('vCloudXZ');
    }
  });

  it('木漏れ日は植物の影（建物影と別の共有マテリアル）の不透明度だけを変調する', () => {
    expect(getVegetationShadowMaterial()).not.toBe(getWorldShadowMaterial());
    const mat = new THREE.MeshBasicMaterial({ alphaTest: 0.5 });
    attachDappledLightShader(mat, getWorldLightUniforms());
    const s = compileWith(mat, 'basic');
    expect(s.vertexShader).toContain('#ifdef USE_INSTANCING\nvDappleXZWorld = instanceMatrix * vDappleXZWorld;');
    expect(s.fragmentShader.indexOf(DAPPLE_ALPHA_MUL)).toBeLessThan(
      s.fragmentShader.indexOf('#include <opaque_fragment>'),
    );
    expect(s.fragmentShader.indexOf('#include <alphatest_fragment>')).toBeLessThan(
      s.fragmentShader.indexOf(DAPPLE_ALPHA_MUL),
    );
  });

  it('機能が無効なら差し込まない（雲の影は光を受けるマテリアル、木漏れ日は植物の影のマテリアル）', () => {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
    group.add(mesh);
    applyWorldLightToGroup(group, getWorldLightUniforms(), { cloudShadows: false, dappledLight: false });
    expect((mesh.material as THREE.Material).userData.cloudShadowAttached).toBeUndefined();
    applyWorldLightToGroup(group, getWorldLightUniforms(), { cloudShadows: true, dappledLight: true });
    expect((mesh.material as THREE.Material).userData.cloudShadowAttached).toBe(true);
    expect(getVegetationShadowMaterial().userData.dappledLightAttached).toBe(true);
  });
});

describe('窓ガラスの照り返しの描画（§7.3）', () => {
  it('建物の平行四辺形を 1 メッシュへ結合し、加算合成で影の後に描く', () => {
    const mesh = buildGlassGlareMesh(
      [office(), { ...office(), x: 150, collisionParts: [{ x: 150, y: 50, w: 20, d: 20 }] }],
      () => 2,
    );
    expect(mesh).toBeInstanceOf(THREE.Mesh);
    const pos = mesh!.geometry.getAttribute('position');
    // 2 棟 × 全ての 4 面 × 6 階 × 2 三角形（時刻で光る面が変わる。§10.6）
    expect(pos.count).toBe(2 * 4 * 6 * 6);
    expect(pos.getY(0)).toBeGreaterThan(2);
    // 頂点は壁の上の点、属性 glare = (窓の帯の高さ, 外向き法線 X, Y)。境界球は最大の影の長さだけ広げる
    const glare = mesh!.geometry.getAttribute('glare');
    expect(glare.itemSize).toBe(3);
    expect(glare.getX(0)).toBeGreaterThan(0);
    expect(Math.hypot(glare.getY(0), glare.getZ(0))).toBeCloseTo(1, 6);
    expect(mesh!.geometry.boundingSphere!.radius).toBeGreaterThan(30);
    const col = mesh!.geometry.getAttribute('color');
    expect(col.itemSize).toBe(4);
    expect(col.getW(0)).toBeGreaterThanOrEqual(GLARE_OPACITY_MIN);
    expect(col.getW(0)).toBeLessThanOrEqual(GLARE_OPACITY_MAX);
    // 壁側（隅 0・1）から遠い側（隅 2・3）へ薄くなる
    expect(col.getW(2)).toBeLessThan(col.getW(0));
    const mat = mesh!.material as THREE.MeshBasicMaterial;
    expect(mat).toBe(getGlassGlareMaterial());
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);
    expect(mesh!.renderOrder).toBe(GLARE_RENDER_ORDER);
    expect(GLARE_RENDER_ORDER).toBeGreaterThan(2);
    expect(buildGlassGlareMesh([], () => 0)).toBeNull();
  });

  it.each([
    ['noon', true],
    ['dusk', false],
    ['night', false],
  ])('昼だけ表示する（%s → %s）', (tod, visible) => {
    setGlassGlareTimeOfDay(tod);
    expect(getGlassGlareMaterial().visible).toBe(visible);
    setGlassGlareTimeOfDay('noon');
  });
});

describe('ゲーム本体・実ゲームプレビュー・エディタの配線（§7）', () => {
  const game = readGameAppSource();
  it('ゲーム本体: 透かし窓より前（事前コンパイルより前）に差し込み、高架下・雲の影を車両・人物へ渡し、毎フレーム更新する', () => {
    expect(game.indexOf('applyWorldLightToGroup(targetGroup')).toBeGreaterThan(0);
    expect(game.indexOf('applyWorldLightToGroup(targetGroup')).toBeLessThan(
      game.indexOf('applySeeThroughToGroup(targetGroup'),
    );
    expect(game).toContain('setUnderDeckField(');
    expect(game).toContain('setCloudShade(worldLight.cloudShadows ? this.actorCloudShade : null)');
    expect(game).toContain(
      'updateWorldLightUniforms(getWorldLightUniforms(), this.worldLightTime, this.cloudStrength)',
    );
    // 照り返しの強さは時刻の見た目の共有の反映で設定する（§10.1）
    expect(game).toContain('applyDayLookToShared(');
    expect(fs.readFileSync('src/shared/DayLook.ts', 'utf8')).toContain('setGlassGlareStrength(look.cloudStrength)');
  });

  it.each([
    ['src/game-app/main.ts', 'worldLight: toWorldLightOptions(previewFeatures)'],
    [
      'src/game-app/app/V3PreviewRunner.ts',
      'applyWorldLightToGroup(worldGroup, getWorldLightUniforms(), options.worldLight)',
    ],
    ['src/game-app/app/V3PreviewRunner.ts', 'updateWorldLightUniforms(getWorldLightUniforms(), worldLightTime'],
    [
      'src/editor/main.ts',
      'applyWorldLightToGroup(previewGroup, getWorldLightUniforms(), toWorldLightOptions(editorFeatures))',
    ],
  ])('%s: %s', (file, snippet) => {
    expect(fs.readFileSync(file, 'utf8')).toContain(snippet);
  });
});

describe('v3 シーンへの組み込み（§7.3・§7.5）', () => {
  it('shibuya: 照り返し・高架下の判定が入り（桁の縞は入れない）、照り返しは指定で切り替わる', async () => {
    const project = JSON.parse(fs.readFileSync('assets/map/v3/shibuya.json', 'utf8')) as MapProject;
    const group = new THREE.Group();
    await populateV3SceneGroup(group, project, { includePickupMarkers: false, glassGlare: true });
    const names = new Map<string, number>();
    group.traverse((o) => {
      if (o.name) names.set(o.name, (names.get(o.name) ?? 0) + 1);
    });
    expect(names.get('glassGlare') ?? 0).toBeGreaterThan(0);
    expect(names.get('girderBandedShadow') ?? 0).toBe(0);
    // 高架の橋脚の影（§7.5）
    expect(names.get('viaductPillarShadow') ?? 0).toBeGreaterThan(0);
    const field = group.userData.underDeckField as UnderDeckField;
    expect(field.segmentCount).toBeGreaterThan(0);

    const off = new THREE.Group();
    await populateV3SceneGroup(off, project, { includePickupMarkers: false });
    let glare = 0;
    off.traverse((o) => {
      if (o.name === 'glassGlare') glare++;
    });
    expect(glare).toBe(0);
  }, 180000);
});

describe('照り返しを時刻で動かすシェーダ（§10.6）', () => {
  it('頂点を今の太陽の影の向きを壁で鏡映した向きへずらし、太陽側の壁だけ光らせる（共有 uniform）', () => {
    const mat = getGlassGlareMaterial();
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}',
      fragmentShader: '#include <common>\nvoid main() {\n#include <color_fragment>\n}',
    };
    mat.onBeforeCompile(shader as never, {} as never);
    expect(shader.vertexShader).toContain('attribute vec3 glare;');
    expect(shader.vertexShader).toContain('reflect');
    expect(shader.vertexShader).toContain('smoothstep(0.25, 0.45');
    expect(shader.fragmentShader).toContain('diffuseColor.a *= vGlareFacing');
    const u = getSunShadowUniforms();
    expect(shader.uniforms.uSunDir).toBe(u.uSunDir);
    expect(shader.uniforms.uSunLength).toBe(u.uSunLength);
    expect(shader.uniforms.uSunStrength).toBe(u.uSunStrength);
    setShadowSun({ dirX: 1, dirY: 0, lengthPerMeter: 2, strength: 0.5 });
    expect(u.uSunDir.value.x).toBe(1);
    expect(u.uSunLength.value).toBe(2);
    expect(u.uSunStrength.value).toBe(0.5);
    setShadowSun(FIXED_SUN);
  });
});
