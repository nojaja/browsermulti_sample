import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  PREVIEW_CAMERA_POSE_OPTIONS,
  PREVIEW_VEHICLE_TOP_SPEED,
  PreviewCameraRig,
  parsePreviewCameraPose,
} from '../src/shared/PreviewCameraRig';
import { VEHICLES } from '../src/game-app/game/constants';
import { createPreviewSeeThrough, PREVIEW_HEAD_HEIGHT } from '../src/map/PreviewSeeThrough';

/**
 * 指定フレーム数だけプレビューリグを静止入力で更新する
 * @param rig 対象リグ
 * @param frames 更新フレーム数
 */
function settle(rig: PreviewCameraRig, frames = 600): void {
  for (let i = 0; i < frames; i++) rig.update(1 / 60, 0, 0);
}

// 実ゲームプレビューで、追跡カメラの徒歩・乗車・最高速のズームを再現する（撮影で高いビルとカメラの関係を確かめるため）
describe('プレビューの追跡カメラの状態（?pose=）', () => {
  it('選択肢は 徒歩 / 乗車 / 乗車・最高速 の 3 つ。不正値・未指定は徒歩', () => {
    expect(PREVIEW_CAMERA_POSE_OPTIONS.map((o) => o.value)).toEqual(['walk', 'vehicle', 'vmax']);
    expect(parsePreviewCameraPose('vehicle')).toBe('vehicle');
    expect(parsePreviewCameraPose('vmax')).toBe('vmax');
    expect(parsePreviewCameraPose(null)).toBe('walk');
    expect(parsePreviewCameraPose('fly')).toBe('walk');
  });

  it('最高速は全車種の最高速度の最大値', () => {
    const top = Math.max(...Object.values(VEHICLES).map((v) => v.maxSpeed));
    expect(PREVIEW_VEHICLE_TOP_SPEED).toBe(top);
  });

  it.each([
    ['walk', 20.8 / 1.7],
    ['vehicle', 36 / 1.7],
    ['vmax', 64],
  ] as const)('%s ではゲーム本体と同じ高さ %d m へズームする（標準・航空写真）', (pose, height) => {
    for (const mode of ['classic', 'aerial'] as const) {
      const rig = new PreviewCameraRig(16 / 9, mode, { pose });
      rig.focusOn(300, 300);
      settle(rig);
      expect(rig.getHeight()).toBeCloseTo(height, 1);
      expect(rig.getCenter()).toEqual({ x: 300, y: 300 });
    }
  });

  it('最高速は北へ走っている状態で、カメラは本体と同じく進行方向へ先読みする（注視点 = 自機は動かない）', () => {
    const rig = new PreviewCameraRig(16 / 9, 'classic', { pose: 'vmax' });
    rig.focusOn(300, 300);
    settle(rig);
    const cam = rig.getCamera();
    expect(cam.position.x).toBeCloseTo(300, 3);
    expect(cam.position.z).toBeCloseTo(300 - PREVIEW_VEHICLE_TOP_SPEED * 0.45 + 1.5, 1);
    expect(rig.getPose()).toBe('vmax');
  });
});

describe('プレビューの See-Through（ゲーム本体と同じ X-Ray）', () => {
  /**
   * 注視点 (0, 0) を見下ろすカメラと、その間に建物の箱を置いたシーン
   * @param withBuilding 建物を置くか
   * @returns シーン一式
   */
  function scene(withBuilding: boolean) {
    const group = new THREE.Group();
    // 建物メッシュと同じ両面描画。カメラは建物の中（南の高いビルに入り込んだ状態）、自機はその北の道路
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    if (withBuilding) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(20, 60, 10), mat);
      b.position.set(0, 30, 8);
      group.add(b);
    }
    group.updateMatrixWorld(true);
    const camera = new THREE.PerspectiveCamera(48, 16 / 9, 1, 400);
    camera.position.set(0, 20, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    return { group, camera, mat };
  }

  it('建物に隠れると遮蔽度が 1 へ上がり、頭の高さ（地面 + 0.8m）と画面位置を渡す', () => {
    const { group, camera, mat } = scene(true);
    const st = createPreviewSeeThrough();
    st.attach(group);
    expect(mat.customProgramCacheKey()).toContain('see-through');
    for (let i = 0; i < 60; i++) st.update(camera, group, { x: 0, y: 0, z: 2 }, { w: 1280, h: 720 }, 1 / 60);
    expect(st.uniforms.uOccludedFactor.value).toBeGreaterThan(0.95);
    expect(st.uniforms.uPlayerHeadY.value).toBeCloseTo(2 + PREVIEW_HEAD_HEIGHT, 6);
    expect(st.uniforms.uPlayerScreenPos.value.x).toBeCloseTo(0.5, 2);
    expect(st.uniforms.uCutoutRadiusPx.value).toBeGreaterThan(0);
  });

  it('遮るものが無ければ遮蔽度は 0 のまま', () => {
    const { group, camera } = scene(false);
    const st = createPreviewSeeThrough();
    st.attach(group);
    for (let i = 0; i < 60; i++) st.update(camera, group, { x: 0, y: 0, z: 0 }, { w: 1280, h: 720 }, 1 / 60);
    expect(st.uniforms.uOccludedFactor.value).toBeLessThan(0.01);
  });
});
