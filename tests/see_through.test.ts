import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applySeeThroughToGroup,
  attachSeeThroughShader,
  computeCutoutFade,
  computeCutoutRadiusPx,
  computePlayerScreenState,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  SEE_THROUGH_RADIUS_METERS,
  updateSeeThroughUniforms,
} from '../src/map/SeeThroughShader';
import { compileShader } from './helpers/shaderHarness';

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
  it('フラグメントシェーダへ自機より手前・半径内の画素を discard する処理を差し込み、ユニフォームを共有する', () => {
    const uniforms = createSeeThroughUniforms();
    const mat = new THREE.MeshLambertMaterial();
    attachSeeThroughShader(mat, uniforms);
    const shader = compile(mat);
    expect(shader.fragmentShader).toContain('discard');
    expect(shader.fragmentShader).toContain('gl_FragCoord.z < uPlayerDepth');
    expect(shader.uniforms.uOccludedFactor).toBe(uniforms.uOccludedFactor);
    expect(mat.customProgramCacheKey()).toContain('see-through');
  });

  it('完全に遮蔽されているとき、透かし窓の中心部は全画素を抜き（自機に点が残らない）、縁だけをディザでぼかす', () => {
    // Bayer 4x4 の最大閾値は 15/16。fade がそれを超えれば全画素が discard される
    expect(computeCutoutFade(0, 1)).toBeGreaterThan(15 / 16);
    expect(computeCutoutFade(0.35, 1)).toBeGreaterThan(15 / 16);
    const rim = computeCutoutFade(0.8, 1);
    expect(rim).toBeGreaterThan(0);
    expect(rim).toBeLessThan(15 / 16);
    expect(computeCutoutFade(1, 1)).toBe(0);
    // 遮蔽度の補間中は全体が薄く抜ける
    expect(computeCutoutFade(0, 0.5)).toBeCloseTo(0.5, 6);
  });

  it('シェーダの抜き量の式は computeCutoutFade と同じ (係数 0.85 を掛けない)', () => {
    const shader = compile(attachAndReturn());
    expect(shader.fragmentShader).toContain('float fade = (1.0 - smoothstep(0.35, 1.0, normDist)) * uOccludedFactor;');
  });

  it('透かし窓の半径の初期値は 64px (毎フレーム 10m の投影値で上書き)、初期状態は非遮蔽', () => {
    const uniforms = createSeeThroughUniforms();
    expect(uniforms.uCutoutRadiusPx.value).toBe(64);
    expect(uniforms.uOccludedFactor.value).toBe(0);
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

  it('自機の画面位置は 0..1 の UV、深度は gl_FragCoord.z と同じ 0..1 のウィンドウ深度で求める', () => {
    const cam = topDownCamera();
    const lookAt = computePlayerScreenState(cam, new THREE.Vector3(0, 0, 0));
    expect(lookAt.screenU).toBeCloseTo(0.5, 6);
    expect(lookAt.screenV).toBeCloseTo(0.5, 6);
    const ndcZ = new THREE.Vector3(0, 0, 0).project(cam).z;
    expect(lookAt.fragZ).toBeCloseTo((ndcZ + 1) / 2, 9);
    expect(lookAt.fragZ).toBeGreaterThan(0);
    expect(lookAt.fragZ).toBeLessThan(1);
    // カメラに近い点ほど深度は小さい（手前の遮蔽物は gl_FragCoord.z < uPlayerDepth）
    expect(computePlayerScreenState(cam, new THREE.Vector3(0, 10, 0)).fragZ).toBeLessThan(lookAt.fragZ);
  });

  it('遮蔽度は遮蔽状態へ時間で補間し、画面位置・深度・解像度を反映する', () => {
    const uniforms = createSeeThroughUniforms();
    updateSeeThroughUniforms(
      uniforms,
      { screenU: 0.4, screenV: 0.6, fragZ: 0.9, resW: 1280, resH: 720, occluded: true },
      1 / 60,
    );
    const first = uniforms.uOccludedFactor.value;
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(1);
    updateSeeThroughUniforms(
      uniforms,
      { screenU: 0.4, screenV: 0.6, fragZ: 0.9, resW: 1280, resH: 720, occluded: true },
      1,
    );
    expect(uniforms.uOccludedFactor.value).toBeCloseTo(1, 6);
    expect(uniforms.uPlayerScreenPos.value.toArray()).toEqual([0.4, 0.6]);
    expect(uniforms.uPlayerDepth.value).toBeCloseTo(0.9, 9);
    expect(uniforms.uResolution.value.toArray()).toEqual([1280, 720]);
    updateSeeThroughUniforms(
      uniforms,
      { screenU: 0.4, screenV: 0.6, fragZ: 0.9, resW: 1280, resH: 720, occluded: false },
      1,
    );
    expect(uniforms.uOccludedFactor.value).toBeCloseTo(0, 6);
  });

  it('透かし窓の半径は自機の周囲 10m (自機の深度で 10m を画面へ投影した実ピクセル数)', () => {
    expect(SEE_THROUGH_RADIUS_METERS).toBe(10);
    const cam = topDownCamera();
    const head = new THREE.Vector3(0, 0, 0);
    // 透視投影: 距離 d の 10m は画面高さの半分 (resH / 2) に対し 10 / (d * tan(fov / 2)) の比率
    const d = cam.position.length();
    const expected = (10 / (d * Math.tan((cam.fov * Math.PI) / 360))) * (720 / 2);
    expect(computeCutoutRadiusPx(cam, head, 1280)).toBeCloseTo(expected, 0);
    // 解像度 (devicePixelRatio 込み) に比例し、カメラが近いほど大きい
    expect(computeCutoutRadiusPx(cam, head, 2560)).toBeCloseTo(expected * 2, 0);
    const near = new THREE.PerspectiveCamera(48, 16 / 9, 1, 400);
    near.position.set(0, 13, 0.75);
    near.lookAt(0, 0, 0);
    near.updateMatrixWorld();
    expect(computeCutoutRadiusPx(near, head, 1280)).toBeGreaterThan(expected * 1.9);
  });

  it('毎フレームの更新で半径 [px] を反映する', () => {
    const uniforms = createSeeThroughUniforms();
    updateSeeThroughUniforms(
      uniforms,
      { screenU: 0.5, screenV: 0.5, fragZ: 0.9, resW: 1280, resH: 720, radiusPx: 311, occluded: true },
      1 / 60,
    );
    expect(uniforms.uCutoutRadiusPx.value).toBe(311);
  });
});
