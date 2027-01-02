import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createPreviewSeeThrough } from '../../../src/map/preview/PreviewSeeThrough';
import {
  computeNearCutFade,
  computeSeeThroughReach,
  computeSeeThroughView,
  createSeeThroughUniforms,
  updateSeeThroughUniforms,
} from '../../../src/map/shaders/SeeThroughShader';

/**
 * 自機を見下ろすカメラ
 * @param height カメラの高さ [m]
 * @returns カメラ
 */
function cameraAt(height: number): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(48, 16 / 9, 1, 400);
  camera.position.set(0, height, height * 0.27);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}

describe('高い建物の中を通るカメラの近接カット（graphics_shadow_and_occlusion §2.3）', () => {
  it('カメラのそばは全部抜き、カットの距離で 0 になる', () => {
    expect(computeNearCutFade(0, 20)).toBe(1);
    expect(computeNearCutFade(14, 20)).toBe(1);
    expect(computeNearCutFade(17, 20)).toBeCloseTo(0.5, 6);
    expect(computeNearCutFade(20, 20)).toBe(0);
    expect(computeNearCutFade(1, 0)).toBe(0);
  });

  it('半径はカメラが低い間 14m のままで、高く引くほど広がる。カットの距離は高さに比例する', () => {
    expect(computeSeeThroughReach(30, 0)).toEqual({ radiusMeters: 14, nearCutMeters: 10.5 });
    expect(computeSeeThroughReach(65, 5)).toEqual({ radiusMeters: 24, nearCutMeters: 21 });
    expect(computeSeeThroughReach(0, 5)).toEqual({ radiusMeters: 14, nearCutMeters: 0 });
  });

  it('カットは自機まで届かず、自機の周りの低い物を抜かない', () => {
    for (const height of [15, 30, 64, 190]) {
      const { nearCutMeters } = computeSeeThroughReach(height, 0.8);
      expect(nearCutMeters).toBeLessThan((height - 0.8) / 2);
    }
  });

  it('画面の状態にカットの距離と広げた半径を入れ、ユニフォームへ渡す', () => {
    const head = new THREE.Vector3(0, 0.8, 0);
    const view = computeSeeThroughView(cameraAt(60.8), head);
    expect(view.nearCutMeters).toBeCloseTo(21, 6);
    expect(view.head.y).toBe(0.8);
    const uniforms = createSeeThroughUniforms();
    expect(uniforms.uNearCutMeters.value).toBe(0);
    updateSeeThroughUniforms(uniforms, { ...view, occluded: false }, 0.1);
    expect(uniforms.uNearCutMeters.value).toBeCloseTo(21, 6);
    expect(uniforms.uReachMeters.value).toBe(view.radiusMeters);
    expect(uniforms.uNearCutAlways.value).toBe(0);
    updateSeeThroughUniforms(uniforms, { ...view, nearCutAlways: true, occluded: false }, 0.1);
    expect(uniforms.uNearCutAlways.value).toBe(1);
  });

  it('プレビューも本体と同じカットを使い、自由俯瞰では消す', () => {
    const preview = createPreviewSeeThrough();
    preview.update(cameraAt(60.8), new THREE.Group(), { x: 0, y: 0, z: 0 }, 0.1);
    expect(preview.uniforms.uNearCutMeters.value).toBeCloseTo(21, 6);
    preview.disable();
    expect(preview.uniforms.uNearCutMeters.value).toBe(0);
  });

  it('遮蔽は 0.1 秒ごとに調べ直し、消した後は待たずに調べる', () => {
    const preview = createPreviewSeeThrough();
    const roof = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 40), new THREE.MeshBasicMaterial());
    roof.position.y = 10;
    roof.updateMatrixWorld();
    const [open, covered] = [new THREE.Group(), new THREE.Group().add(roof)];
    const camera = cameraAt(30);
    const { uOccludedFactor } = preview.uniforms;
    preview.update(camera, open, { x: 0, y: 0, z: 0 }, 0.02);
    preview.update(camera, covered, { x: 0, y: 0, z: 0 }, 0.06);
    expect(uOccludedFactor.value).toBe(0);
    preview.update(camera, covered, { x: 0, y: 0, z: 0 }, 0.05);
    expect(uOccludedFactor.value).toBeCloseTo(0.6, 6);
    preview.disable();
    expect(uOccludedFactor.value).toBe(0);
    preview.update(camera, open, { x: 0, y: 0, z: 0 }, 0.01);
    expect(uOccludedFactor.value).toBe(0);
  });
});
