import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applySeeThroughToGroup,
  attachSeeThroughShader,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  updateSeeThroughUniforms,
} from '../../../src/map/shaders/SeeThroughShader';
import { compileShader } from '../../helpers/rendering/shaderHarness';

/**
 * onBeforeCompile 適用後のシェーダー取得
 * @param mat - 対象マテリアル
 * @returns 書き換え後のシェーダーとユニフォーム
 */
function compile(mat: THREE.Material) {
  const shader = {
    vertexShader: THREE.ShaderLib.lambert.vertexShader,
    fragmentShader: THREE.ShaderLib.lambert.fragmentShader,
    uniforms: {} as Record<string, THREE.IUniform>,
  } as unknown as THREE.WebGLProgramParametersWithUniforms;
  mat.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
  return shader;
}

/**
 * 真上やや南からプレイヤーを見下ろすカメラ
 * @returns カメラ
 */
function topDownCamera(): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(48, 16 / 9, 1, 400);
  cam.position.set(0, 26, 1.5);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  return cam;
}

/**
 * 水平な板（高架の床版などの代わり）
 * @param y - 高さ [m]
 * @param z - 南北位置 [m]
 * @returns メッシュ
 */
function deck(y: number, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, y, z);
  m.updateMatrixWorld();
  return m;
}

/**
 * See-Through を適用した Lambert マテリアル
 * @returns マテリアル
 */
function attachAndReturn(): THREE.Material {
  const mat = new THREE.MeshLambertMaterial();
  attachSeeThroughShader(mat, createSeeThroughUniforms());
  return mat;
}

describe('See-Through (建物・高架の手前を Bayer ディザで抜く)', () => {
  it('フラグメントシェーダへ抜く画素を discard する処理を差し込み、ユニフォームを共有する', () => {
    const uniforms = createSeeThroughUniforms();
    const mat = new THREE.MeshLambertMaterial();
    attachSeeThroughShader(mat, uniforms);
    const shader = compile(mat);
    expect(shader.fragmentShader).toContain('discard');
    // 遮蔽度は 0 へ近づくだけなので、下限が無いと閾値 0 の画素が抜けたまま残る
    expect(shader.fragmentShader).toContain('if (stFade > max(bayer4x4(gl_FragCoord.xy), 0.01)) discard;');
    expect(shader.uniforms.uOccludedFactor).toBe(uniforms.uOccludedFactor);
    expect(mat.customProgramCacheKey()).toContain('see-through');
  });

  it('初期状態は非遮蔽で、天井も無い', () => {
    const uniforms = createSeeThroughUniforms();
    expect(uniforms.uOccludedFactor.value).toBe(0);
    expect(uniforms.uLaneOpen.value.every((v) => v === 0)).toBe(true);
  });

  it('共通チャンクの無いシェーダでは先頭に宣言を足し、差し込み先の無いシェーダは変えない', () => {
    const project = 'void main() {\n#include <project_vertex>\n}';
    const dithering = 'void main() {\n#include <dithering_fragment>\n}';
    const shader = compileShader(attachAndReturn(), project, dithering);
    for (const [source, name] of [
      [shader.vertexShader, 'vertex'],
      [shader.fragmentShader, 'fragment'],
    ]) {
      expect(source.indexOf('varying'), name).toBeGreaterThanOrEqual(0);
      expect(source.indexOf('varying'), name).toBeLessThan(source.indexOf('void main'));
    }
    const plain = compileShader(attachAndReturn(), 'void main() {}', dithering);
    expect([plain.vertexShader, plain.fragmentShader]).toEqual(['void main() {}', dithering]);
  });

  it('非表示の物と、遮蔽の対象から外した物は、どちらか一方だけでも遮蔽とみなさない', () => {
    const head = new THREE.Vector3(0, 2.3, 0);
    const occluders = new THREE.Group();
    const board = deck(11.75);
    occluders.add(board);
    board.visible = false;
    expect(detectCameraOcclusion(topDownCamera().position, head, occluders)).toBe(false);
    board.visible = true;
    board.userData.noOcclusion = true;
    expect(detectCameraOcclusion(topDownCamera().position, head, occluders)).toBe(false);
    board.userData.noOcclusion = false;
    expect(detectCameraOcclusion(topDownCamera().position, head, occluders)).toBe(true);
    expect(detectCameraOcclusion(topDownCamera().position, head, new THREE.Group())).toBe(false);
  });

  it('カメラが自機のすぐそばにあるときは遮蔽とみなさない', () => {
    const occluders = new THREE.Group();
    occluders.add(deck(2.5));
    expect(detectCameraOcclusion(new THREE.Vector3(0, 2.8, 0), new THREE.Vector3(0, 2.3, 0), occluders)).toBe(false);
  });

  it('コンパイル済みのマテリアルにも反映されるよう、適用時に再コンパイルを要求する (needsUpdate)', () => {
    const mat = new THREE.MeshLambertMaterial();
    const before = mat.version;
    attachSeeThroughShader(mat, createSeeThroughUniforms());
    expect(mat.version).toBeGreaterThan(before);
  });

  it('グループ内の全メッシュ (マテリアル配列を含む) に適用する', () => {
    const uniforms = createSeeThroughUniforms();
    const group = new THREE.Group();
    const a = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
    const b = new THREE.Mesh(new THREE.BoxGeometry(), [
      new THREE.MeshStandardMaterial(),
      new THREE.MeshBasicMaterial(),
    ]);
    const inner = new THREE.Group();
    inner.add(b);
    group.add(a, inner);
    applySeeThroughToGroup(group, uniforms);
    for (const mat of [a.material as THREE.Material, ...(b.material as THREE.Material[])]) {
      expect(compile(mat).fragmentShader).toContain('discard');
    }
  });

  it('カメラと自機の間に高架の床版があると遮蔽と判定する', () => {
    const occluders = new THREE.Group();
    occluders.add(deck(11.75));
    expect(detectCameraOcclusion(topDownCamera().position, new THREE.Vector3(0, 2.3, 0), occluders)).toBe(true);
  });

  it('航空写真モード (15° 傾斜) で自機の南側に立つ InstancedMesh のビルを遮蔽と判定し、北側のビルは判定しない', () => {
    const cam = new THREE.PerspectiveCamera(48, 16 / 9, 1, 400);
    cam.position.set(0, 26 * Math.cos((15 * Math.PI) / 180), 26 * Math.sin((15 * Math.PI) / 180));
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    /**
     * 高さ 20m・幅 8m のビル 1 棟を置いた InstancedMesh
     * @param z - ビル中心の南北位置 [m]（+ が南＝カメラ側）
     * @returns 遮蔽物グループ
     */
    const tower = (z: number) => {
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(8, 20, 8), new THREE.MeshLambertMaterial(), 1);
      inst.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 10, z));
      inst.computeBoundingSphere();
      const g = new THREE.Group();
      g.add(inst);
      g.updateMatrixWorld(true);
      return g;
    };
    const head = new THREE.Vector3(0, 0.8, 0);
    expect(detectCameraOcclusion(cam.position, head, tower(5))).toBe(true);
    expect(detectCameraOcclusion(cam.position, head, tower(-6))).toBe(false);
  });

  it('頭部の 0.5m 手前までの交差を遮蔽とみなす（自機自身・頭のすぐ上の薄い面は除く）', () => {
    const cam = topDownCamera();
    const head = new THREE.Vector3(0, 2.3, 0);
    const near = new THREE.Group();
    near.add(deck(head.y + 0.6));
    const touching = new THREE.Group();
    touching.add(deck(head.y + 0.4));
    expect(detectCameraOcclusion(cam.position, head, near)).toBe(true);
    expect(detectCameraOcclusion(cam.position, head, touching)).toBe(false);
  });

  it('自機の足元の道路や自機より奥の面だけなら遮蔽ではない', () => {
    const occluders = new THREE.Group();
    occluders.add(deck(1.5));
    expect(detectCameraOcclusion(topDownCamera().position, new THREE.Vector3(0, 2.3, 0), occluders)).toBe(false);
    expect(detectCameraOcclusion(topDownCamera().position, new THREE.Vector3(0, 2.3, 0), new THREE.Group())).toBe(
      false,
    );
  });

  it('遮蔽度は遮蔽状態へ時間で補間し、自機の位置と範囲を反映する', () => {
    const uniforms = createSeeThroughUniforms();
    const state = { head: new THREE.Vector3(3, 1.8, 4), radiusMeters: 17, nearCutMeters: 5 };
    updateSeeThroughUniforms(uniforms, { ...state, occluded: true }, 1 / 60);
    expect(uniforms.uOccludedFactor.value).toBeCloseTo(0.2, 6);
    updateSeeThroughUniforms(uniforms, { ...state, occluded: true }, 1);
    expect(uniforms.uOccludedFactor.value).toBeCloseTo(1, 6);
    expect(uniforms.uPlayerHead.value.toArray()).toEqual([3, 1.8, 4]);
    expect(uniforms.uReachMeters.value).toBe(17);
    updateSeeThroughUniforms(uniforms, { ...state, occluded: false }, 1);
    expect(uniforms.uOccludedFactor.value).toBeCloseTo(0, 6);
  });
});
