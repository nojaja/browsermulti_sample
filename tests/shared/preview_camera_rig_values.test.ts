import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { computeCameraPose, GAME_CAMERA_FOV_DEG } from '../../src/shared/BaseCameraController';
import {
  PREVIEW_FREE_TILT_RATIO,
  type PreviewCameraMode,
  type PreviewCameraPose,
  PreviewCameraRig,
} from '../../src/shared/PreviewCameraRig';

/** 航空写真の角度を借りる自由俯瞰 */
const FREE_AERIAL: PreviewCameraMode = 'free-aerial';

/**
 * 視野角と縦横比から、カメラの投影行列を求める
 * @param fov 視野角 [度]
 * @param aspect 縦横比
 * @returns 投影行列の要素
 */
function projection(fov: number, aspect: number): number[] {
  return new THREE.PerspectiveCamera(fov, aspect, 1, 3000).projectionMatrix.elements;
}

/**
 * 数の並びが近いことを確かめる
 * @param actual 実際の値
 * @param expected 期待する値
 */
function expectClose(actual: ArrayLike<number>, expected: ArrayLike<number>): void {
  expect(actual).toHaveLength(expected.length);
  for (let i = 0; i < expected.length; i++) expect(actual[i]).toBeCloseTo(expected[i], 6);
}

describe('プレビューカメラのモードの切り替え', () => {
  it.each<[PreviewCameraMode, number]>([
    ['free', 45],
    ['free-classic', GAME_CAMERA_FOV_DEG],
    [FREE_AERIAL, GAME_CAMERA_FOV_DEG],
  ])('ゲーム準拠から %s へ替えると、視野角 %d 度を投影に反映する', (mode, fov) => {
    const rig = new PreviewCameraRig(1.5, 'classic');
    // 別の視野角を経由してから替える
    rig.setMode(mode === 'free' ? FREE_AERIAL : 'free');
    rig.setMode(mode);
    expect(rig.getMode()).toBe(mode);
    expect(rig.isFreeView()).toBe(true);
    expect(rig.getCamera().fov).toBe(fov);
    expectClose(rig.getCamera().projectionMatrix.elements, projection(fov, 1.5));
  });

  it('自由俯瞰で動かした注視点へ、ゲーム準拠に替えた時点で移っている', () => {
    const rig = new PreviewCameraRig(1.5, 'free');
    rig.setCenter(500, 700);
    rig.setMode('classic');
    rig.update(1e-6, 0, 0);
    expect(rig.isFreeView()).toBe(false);
    expect(rig.getCamera().position.x).toBeCloseTo(500, 2);
    expect(rig.getCamera().position.z).toBeCloseTo(701.5, 2);
  });

  it('画面の大きさを変えると、自由俯瞰の投影にも反映する', () => {
    const rig = new PreviewCameraRig(1.5, 'free');
    rig.resize(800, 400);
    expectClose(rig.getCamera().projectionMatrix.elements, projection(45, 2));
  });
});

describe('プレビューカメラの自由俯瞰の操作', () => {
  it('向きを変えられるのは従来の自由俯瞰だけ', () => {
    const rig = new PreviewCameraRig(1.5, FREE_AERIAL);
    rig.orbitFree(1, 0.2);
    expect(rig.getFreeOrbit()).toEqual({ yawRad: 0, tiltRad: Math.atan(PREVIEW_FREE_TILT_RATIO) });
  });

  it('数でない高度は無視し、範囲の外の高度は端に収める', () => {
    const rig = new PreviewCameraRig(1.5, 'free', { minFreeHeight: 50, maxFreeHeight: 300 });
    rig.setFreeHeight(120);
    rig.setFreeHeight(Number.NaN);
    rig.setFreeHeight(Number.POSITIVE_INFINITY);
    expect(rig.getHeight()).toBe(120);
    rig.setFreeHeight(10);
    expect(rig.getHeight()).toBe(50);
    rig.setFreeHeight(1000);
    expect(rig.getHeight()).toBe(300);
  });

  it('ゲーム準拠の間のホイールは、自由俯瞰の高度を変えない', () => {
    const rig = new PreviewCameraRig(1.5, 'classic', { freeHeight: 200 });
    rig.zoom(100);
    rig.setMode('free');
    rig.zoom(0);
    expect(rig.getHeight()).toBe(200);
    rig.zoom(1);
    expect(rig.getHeight()).toBeCloseTo(224, 9);
  });

  it('ドラッグは高度 / 400 [m/px] で、画面の向きに合わせて注視点を動かす', () => {
    const rig = new PreviewCameraRig(1.5, 'free', { freeHeight: 200 });
    expect(rig.getDragScale()).toBe(0.5);
    const yaw = 0.6;
    rig.setFreeOrbit(yaw, 0.5);
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const { dx, dy } = rig.getDragDeltaWorld(30, 14);
    expect(dx).toBeCloseTo((-30 * c - 14 * s) * 0.5, 9);
    expect(dy).toBeCloseTo((30 * s - 14 * c) * 0.5, 9);
    // 向きを借りるモードは常に北が上
    rig.setMode('free-classic');
    expect(rig.getDragDeltaWorld(30, 14)).toEqual({ dx: -15, dy: -7 });
  });

  it('従来の自由俯瞰は、向きと傾きのとおりに注視点の周りへ置く', () => {
    const rig = new PreviewCameraRig(1.5, 'free', { freeHeight: 200 });
    rig.setCenter(10, 20);
    rig.setFreeOrbit(0.6, 0.5);
    rig.update(0, 0, 0);
    const horiz = 200 * Math.sin(0.5);
    const { position } = rig.getCamera();
    expectClose(position.toArray(), [10 + Math.sin(0.6) * horiz, 200 * Math.cos(0.5), 20 + Math.cos(0.6) * horiz]);
  });

  it.each(['classic', 'aerial'] as const)('自由俯瞰・%s 角度は、ゲーム本体と同じ向きで見下ろす', (angle) => {
    const rig = new PreviewCameraRig(1.5, `free-${angle}`, { freeHeight: 200 });
    rig.setCenter(10, 20);
    rig.update(0, 0, 0);
    const { position, lookAt } = computeCameraPose(angle, 10, 20, 200);
    const expected = new THREE.PerspectiveCamera();
    expected.up.set(0, 0, -1);
    expected.position.set(position.x, position.y, position.z);
    expected.lookAt(lookAt.x, lookAt.y, lookAt.z);
    expectClose(rig.getCamera().position.toArray(), expected.position.toArray());
    expectClose(rig.getCamera().quaternion.toArray(), expected.quaternion.toArray());
  });
});

describe('プレビューカメラのキー操作', () => {
  it.each<[PreviewCameraMode, number]>([
    ['free', 240],
    ['aerial', 30],
  ])('%s は毎秒 %d m で注視点を動かす', (mode, speed) => {
    const rig = new PreviewCameraRig(1.5, mode);
    rig.update(0.25, 1, -0.5);
    expect(rig.getCenter()).toEqual({ x: speed * 0.25, y: speed * -0.125 });
  });

  it.each([
    [1, 0],
    [0, 1],
  ])('最高速の状態でも、キーで (%d, %d) へ動かす間は実際の速さで追う', (moveX, moveY) => {
    /**
     * 1 秒動かした後のカメラの位置
     * @param pose 追跡カメラの状態
     * @returns 位置
     */
    const after = (pose: PreviewCameraPose) => {
      const rig = new PreviewCameraRig(1.5, 'classic', { pose });
      for (let i = 0; i < 60; i++) rig.update(1 / 60, moveX, moveY);
      return rig.getCamera().position.toArray();
    };
    expectClose(after('vmax'), after('vehicle'));
  });
});
