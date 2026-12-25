// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canopySliceRadius, PARK_TREE_CANOPY_BASE, type ParkTreePlacement } from '../src/domain/placement/parkTrees';
import { IN_SHADOW_BRIGHTNESS, type ShadowField } from '../src/domain/placement/projectedShadow';
import { mountDayTimeSlider } from '../src/map/DayTimeSlider';
import { createFalloffTexture } from '../src/map/FalloffTexture';
import { buildParkTreeMesh, createTreeGeometry, createTreeTextureData } from '../src/map/ParkTreeMesh';
import { createPreviewSeeThrough } from '../src/map/PreviewSeeThrough';
import {
  attachSeeThroughShader,
  computeCutoutFade,
  computeCutoutRadiusPx,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  shouldSeeThroughDiscard,
  updateSeeThroughUniforms,
} from '../src/map/SeeThroughShader';
import { chainShaderInjection } from '../src/map/ShaderChain';
import { compileShader, FRAGMENT_SOURCE, VERTEX_SOURCE } from './helpers/shaderHarness';

const DITHER = '#include <dithering_fragment>';
const PROJECT = '#include <project_vertex>';
const FRAGMENT = `${FRAGMENT_SOURCE}\n${DITHER}`;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('時刻スライダーの見た目と操作', () => {
  it('左上に重ね、題名・スライダー・時刻・昼固定ボタンを並べる', () => {
    const { element } = mountDayTimeSlider(document.body, vi.fn());
    expect(element.className).toBe('day-time-slider');
    expect(element.style.position).toBe('absolute');
    expect(element.style.zIndex).toBe('21');
    expect(element.style.display).toBe('flex');
    expect(element.style.fontSize).toBe('12px');
    expect(Array.from(element.children, (c) => c.tagName)).toEqual(['SPAN', 'INPUT', 'SPAN', 'BUTTON']);
    expect(element.children[0].textContent).toBe('時刻');
    const input = element.querySelector('input') as HTMLInputElement;
    expect([input.type, input.min, input.max, input.step, input.value]).toEqual(['range', '0', '1439', '1', '720']);
    expect(input.style.width).toBe('180px');
    expect((element.children[2] as HTMLElement).style.minWidth).toBe('3.5em');
    expect((element.children[3] as HTMLButtonElement).type).toBe('button');
  });

  it('ホイール操作をプレビューのズームへ伝えず、昼固定で正午の位置へ戻す', () => {
    const onWheel = vi.fn();
    document.body.addEventListener('wheel', onWheel);
    const { element } = mountDayTimeSlider(document.body, vi.fn());
    element.dispatchEvent(new Event('wheel', { bubbles: true }));
    expect(onWheel).not.toHaveBeenCalled();
    document.body.removeEventListener('wheel', onWheel);
    const input = element.querySelector('input') as HTMLInputElement;
    input.value = '60';
    element.querySelector('button')?.click();
    expect(input.value).toBe('720');
  });

  it('外から時刻を合わせてもコールバックを呼ばず、範囲外は端へ寄せる', () => {
    const onChange = vi.fn();
    const { element, setHours } = mountDayTimeSlider(document.body, onChange);
    const input = element.querySelector('input') as HTMLInputElement;
    const label = element.querySelector('.day-time-label') as HTMLElement;
    setHours(6.51);
    expect([input.value, label.textContent]).toEqual(['391', '6:31']);
    setHours(-1);
    expect(input.value).toBe('0');
    setHours(30);
    expect(input.value).toBe('1439');
    setHours(null);
    expect([input.value, label.textContent]).toEqual(['720', '昼固定']);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('透かし窓の差し込みと判定', () => {
  it('抜き量は縁へ向かって smoothstep で下がる', () => {
    expect(computeCutoutFade(0.35, 1)).toBe(1);
    expect(computeCutoutFade(0.35 + 0.65 * 0.25, 1)).toBeCloseTo(1 - 0.15625, 9);
    expect(computeCutoutFade(0.35 + 0.65 * 0.75, 0.5)).toBeCloseTo(0.5 * 0.15625, 9);
    expect(computeCutoutFade(1, 1)).toBe(0);
  });

  it('頭と同じ深度・同じ高さの画素は抜かない', () => {
    expect(shouldSeeThroughDiscard(0.4, 3, 0.5, 2)).toBe(true);
    expect(shouldSeeThroughDiscard(0.5, 3, 0.5, 2)).toBe(false);
    expect(shouldSeeThroughDiscard(0.4, 2, 0.5, 2)).toBe(false);
  });

  it('common の後へ宣言を足し、common が無ければ先頭へ足す。2 回付けても差し込みは 1 回', () => {
    const material = new THREE.MeshBasicMaterial();
    const uniforms = createSeeThroughUniforms();
    attachSeeThroughShader(material, uniforms);
    attachSeeThroughShader(material, uniforms);
    expect(material.customProgramCacheKey().match(/\|see-through/g)).toHaveLength(1);
    const shader = compileShader(material, VERTEX_SOURCE, FRAGMENT);
    expect(shader.vertexShader.startsWith('#include <common>\n\nvarying float vSeeThroughWorldY;\n')).toBe(true);
    expect(shader.vertexShader).toContain(`${PROJECT}\nvec4 seeThroughWorld = vec4(transformed, 1.0);`);
    expect(shader.fragmentShader.startsWith('#include <common>\n')).toBe(true);
    expect(shader.fragmentShader.match(/varying float vSeeThroughWorldY;/g)).toHaveLength(1);
    expect(shader.fragmentShader).toMatch(/discard;[\s}]*#include <dithering_fragment>\n$/);
    const bare = compileShader(material, `void main() {\n${PROJECT}\n}`, `void main() {\n${DITHER}\n}`);
    expect(bare.vertexShader.startsWith('\nvarying float vSeeThroughWorldY;\nvoid main()')).toBe(true);
    expect(bare.fragmentShader.indexOf('varying float vSeeThroughWorldY;')).toBeLessThan(
      bare.fragmentShader.indexOf('void main()'),
    );
    expect(bare.fragmentShader).toContain('discard;');
  });

  it.each([
    ['頂点', 'void main() {}', FRAGMENT],
    ['フラグメント', VERTEX_SOURCE, FRAGMENT_SOURCE],
  ])('%sシェーダに対象のチャンクが無ければ、何も変えない', (_label, vertex, fragment) => {
    const material = new THREE.MeshBasicMaterial();
    attachSeeThroughShader(material, createSeeThroughUniforms());
    expect(compileShader(material, vertex, fragment)).toEqual({
      uniforms: {},
      vertexShader: vertex,
      fragmentShader: fragment,
    });
  });

  it('コンパイル済みのシェーダも、付け直した uniform へ切り替える', () => {
    const material = new THREE.MeshBasicMaterial();
    attachSeeThroughShader(material, createSeeThroughUniforms());
    const shader = compileShader(material, VERTEX_SOURCE, FRAGMENT);
    const next = createSeeThroughUniforms();
    attachSeeThroughShader(material, next);
    expect(shader.uniforms.uPlayerDepth).toBe(next.uPlayerDepth);
  });

  it('半径は、画面の中心から外れた自機・傾いたカメラでも、画面上の 2 点の距離になる', () => {
    const camera = new THREE.PerspectiveCamera(50, 2, 0.1, 200);
    camera.position.set(3, 40, 12);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(0.6);
    camera.updateMatrixWorld(true);
    const head = new THREE.Vector3(8, 2, -5);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const a = head.clone().project(camera);
    const b = head.clone().addScaledVector(right, 7).project(camera);
    expect(b.y).toBeCloseTo(a.y, 9);
    expect(Math.abs(a.x)).toBeGreaterThan(0.05);
    expect(computeCutoutRadiusPx(camera, head, 800, 7)).toBeCloseTo((b.x - a.x) * 400, 6);
  });

  it('遮蔽はメッシュだけで判定し、カメラが自機のすぐ近くなら遮蔽なしとする', () => {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1, 5, 0), new THREE.Vector3(1, 5, 0)]),
    );
    const group = new THREE.Group().add(line);
    group.updateMatrixWorld(true);
    const top = new THREE.Vector3(0, 10, 0);
    const target = new THREE.Vector3();
    expect(detectCameraOcclusion(top, target, group)).toBe(false);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 4), new THREE.MeshBasicMaterial());
    roof.position.y = 5;
    group.add(roof);
    group.updateMatrixWorld(true);
    expect(detectCameraOcclusion(top, target, group)).toBe(true);
    roof.position.y = 0;
    group.updateMatrixWorld(true);
    expect(detectCameraOcclusion(new THREE.Vector3(0, 0.3, 0), target, group)).toBe(false);
  });

  it('描画解像度を uniform へ渡す', () => {
    const u = createSeeThroughUniforms();
    updateSeeThroughUniforms(u, { screenU: 0.2, screenV: 0.3, fragZ: 0.4, resW: 640, resH: 360, occluded: false }, 0.1);
    expect(u.uResolution.value.toArray()).toEqual([640, 360]);
  });

  it('プレビューは最初のフレームで遮蔽を調べ、次の 0.1 秒までは結果を使い回す', () => {
    const preview = createPreviewSeeThrough();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 30, 0.01);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.1, 20), new THREE.MeshBasicMaterial());
    roof.position.y = 10;
    const covered = new THREE.Group().add(roof);
    covered.updateMatrixWorld(true);
    const open = new THREE.Group();
    const target = { x: 0, y: 0, z: 0 };
    const res = { w: 100, h: 100 };
    const factor = preview.uniforms.uOccludedFactor;
    preview.update(camera, covered, target, res, 0);
    expect(factor.value).toBe(0);
    preview.update(camera, open, target, res, 0.04);
    const kept = factor.value;
    expect(kept).toBeGreaterThan(0);
    preview.update(camera, open, target, res, 0.07);
    expect(factor.value).toBeLessThan(kept);
  });
});

describe('シェーダの差し込みの連結', () => {
  it('描画開始後に足しても反映されるよう、再コンパイルを要求する', () => {
    const material = new THREE.MeshBasicMaterial();
    const before = material.version;
    chainShaderInjection(material, 'testFlag', 'test-key', () => undefined);
    expect(material.version).toBe(before + 1);
    chainShaderInjection(material, 'testFlag', 'test-key', () => undefined);
    expect(material.version).toBe(before + 1);
  });
});

describe('減衰テクスチャ', () => {
  it('64px 四方の全画素を白で埋め、画素ごとに 1 回だけ減衰を求める', () => {
    const falloff = vi.fn(() => 0.5);
    const tex = createFalloffTexture(falloff);
    const { data, width, height } = tex.image as unknown as { data: Uint8Array; width: number; height: number };
    expect([width, height, falloff.mock.calls.length]).toEqual([64, 64, 64 * 64]);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] !== 255 || data[i + 1] !== 255 || data[i + 2] !== 255 || data[i + 3] !== 128) {
        throw new Error(`画素 ${i / 4} が白・半分の不透明度でない`);
      }
    }
  });
});

describe('公園の木の形と色', () => {
  it('葉の断面テクスチャは決定論的で、固定した見た目から変わらない', () => {
    let hash = 0x811c9dc5;
    for (const byte of createTreeTextureData()) hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
    expect(hash).toBe(3286265128);
  });

  it('幹は十字の 2 枚、樹冠は下から上へ水平な 8 枚で、法線はすべて上を向く', () => {
    const geo = createTreeGeometry();
    const pos = geo.getAttribute('position');
    /**
     * 頂点の座標
     * @param i 頂点番号
     * @returns 座標
     */
    const corner = (i: number) => [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const top = PARK_TREE_CANOPY_BASE + 0.1;
    const expected = [
      [-0.07, 0, 0],
      [0.07, 0, 0],
      [0.07, top, 0],
      [-0.07, top, 0],
      [0, 0, -0.07],
      [0, 0, 0.07],
      [0, top, 0.07],
      [0, top, -0.07],
    ];
    for (let l = 0; l < 8; l++) {
      const t = l / 7;
      const y = PARK_TREE_CANOPY_BASE + (1 - PARK_TREE_CANOPY_BASE) * t;
      const r = canopySliceRadius(t);
      expected.push([-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]);
    }
    expect(pos.count).toBe(expected.length);
    expected.forEach((c, i) => c.forEach((v, k) => expect(corner(i)[k]).toBeCloseTo(v, 5)));
    const normal = geo.getAttribute('normal');
    expect(normal.array).toHaveLength(pos.count * 3);
    for (let i = 0; i < normal.count; i++) {
      expect([normal.getX(i), normal.getY(i), normal.getZ(i)]).toEqual([0, 1, 0]);
    }
  });

  it('葉の色は濃い緑から黄みの緑へ補間し、影の中の木だけ暗くして GPU へ転送する', () => {
    const tree = { x: 0, y: 0, z: 0, height: 5, canopyRadius: 2, rotationRad: 0 };
    const trees = [
      { ...tree, tint: 0 },
      { ...tree, tint: 1 },
      { ...tree, x: 9, tint: 0 },
    ] as ParkTreePlacement[];
    /**
     * x = 9 だけ影の中とする影の場
     */
    const field = { isShadowedAt: vi.fn((x: number) => x === 9) } as unknown as ShadowField;
    const mesh = buildParkTreeMesh(trees, { value: 0 }, field);
    if (!mesh?.instanceColor) throw new Error('インスタンスの色がない');
    const colors = Array.from(mesh.instanceColor.array);
    const deep = [0.88, 1, 0.9];
    const expected = [...deep, 1.06, 1.03, 0.86, ...deep.map((v) => v * IN_SHADOW_BRIGHTNESS)];
    expected.forEach((v, i) => expect(colors[i]).toBeCloseTo(v, 5));
    expect(mesh.instanceColor.version).toBeGreaterThan(0);
    expect(mesh.instanceMatrix.version).toBeGreaterThan(0);
  });
});
