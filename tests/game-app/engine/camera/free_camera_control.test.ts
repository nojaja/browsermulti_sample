import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { FreeCameraOverride } from '../../../../src/game-app/engine/camera/FreeCameraOverride';

describe('フリーカメラ', () => {
  const HOME_TILT = Math.atan(0.65);

  it('ON の間だけ状態を返し、ON にし直すと向きを戻して押したままのキーを忘れる', () => {
    const cam = new FreeCameraOverride();
    expect(cam.isActive()).toBe(false);
    expect(cam.toggle(10, 20)).toBe(true);
    expect(cam.isActive()).toBe(true);
    cam.pointerDown(0, 0, 0);
    cam.pointerMove(40, -8);
    expect(cam.getOrbit().yawRad).toBeCloseTo((12 * Math.PI) / 180, 10);
    expect(cam.getOrbit().tiltRad).toBeCloseTo(HOME_TILT + (2 * Math.PI) / 180, 10);
    cam.handleKey('KeyD', true);
    expect(cam.toggle(99, 99)).toBe(false);
    cam.update(1);
    expect(cam.getCenter()).toEqual({ x: 10, y: 20 });
    cam.toggle(30, 40);
    expect(cam.getOrbit()).toEqual({ yawRad: 0, tiltRad: HOME_TILT });
    cam.pointerMove(100, 100);
    expect(cam.getOrbit().yawRad).toBe(0);
    expect(cam.getCenter()).toEqual({ x: 30, y: 40 });
  });

  it('OFF の間はキー・ホイール・ドラッグを受け付けず、注視点も変えない', () => {
    const cam = new FreeCameraOverride();
    const height = cam.getHeight();
    expect(cam.handleKey('KeyD', true)).toBe(false);
    cam.handleWheel(1);
    cam.pointerDown(0, 0, 0);
    cam.pointerMove(50, 50);
    cam.update(1);
    expect(cam.getHeight()).toBe(height);
    expect(cam.getOrbit().yawRad).toBe(0);
    expect(cam.getCenter()).toEqual({ x: 0, y: 0 });
    // OFF の間に始めたドラッグは、ON にしても続かない
    cam.toggle(0, 0);
    cam.pointerMove(50, 50);
    expect(cam.getOrbit().yawRad).toBe(0);
    cam.handleWheel(1);
    expect(cam.getHeight()).toBeGreaterThan(height);
  });

  it('リセットで OFF にし、押したキーとドラッグを捨てる', () => {
    const cam = new FreeCameraOverride();
    cam.toggle(0, 0);
    cam.handleKey('KeyD', true);
    cam.reset();
    expect(cam.isActive()).toBe(false);
    cam.update(1);
    expect(cam.getCenter()).toEqual({ x: 0, y: 0 });
  });

  it.each([
    ['ArrowUp', 0, -240],
    ['KeyW', 0, -240],
    ['ArrowDown', 0, 240],
    ['KeyS', 0, 240],
    ['ArrowLeft', -240, 0],
    ['KeyA', -240, 0],
    ['ArrowRight', 240, 0],
    ['KeyD', 240, 0],
  ])('%s は 1 秒で (%s, %s) m 動かし、離すと止まる', (code, x, y) => {
    const cam = new FreeCameraOverride();
    cam.toggle(0, 0);
    expect(cam.handleKey(code, true)).toBe(true);
    cam.update(1);
    expect(cam.handleKey(code, false)).toBe(true);
    cam.update(1);
    expect(cam.getCenter().x).toBeCloseTo(x, 9);
    expect(cam.getCenter().y).toBeCloseTo(y, 9);
  });

  it('斜めでも速さは同じで、回したカメラの向きに合わせて動く', () => {
    const cam = new FreeCameraOverride();
    cam.toggle(0, 0);
    cam.pointerDown(0, 0, 0);
    cam.pointerMove(100, 0); // 30°
    cam.handleKey('KeyD', true);
    cam.handleKey('KeyS', true);
    cam.update(1);
    // 画面の右下 45° を、カメラの 30° ぶん回した方向
    const a = ((45 - 30) * Math.PI) / 180;
    expect(cam.getCenter().x).toBeCloseTo(240 * Math.cos(a), 9);
    expect(cam.getCenter().y).toBeCloseTo(240 * Math.sin(a), 9);
  });

  it('右ドラッグは地面をつかんで動かし、前回の位置からの差だけ動く。離すと止まる', () => {
    const cam = new FreeCameraOverride();
    cam.toggle(100, 200);
    const scale = cam.getHeight() / 400;
    cam.pointerDown(2, 50, 60);
    cam.pointerMove(60, 80);
    cam.pointerMove(65, 90);
    expect(cam.getCenter().x).toBeCloseTo(100 - 15 * scale, 9);
    expect(cam.getCenter().y).toBeCloseTo(200 - 30 * scale, 9);
    const before = cam.getCenter();
    cam.pointerUp();
    cam.pointerMove(500, 500);
    expect(cam.getCenter()).toEqual(before);
  });

  it('ゲームのカメラへ位置・向き・上方向・画角を写し、縦横比は保つ', () => {
    const cam = new FreeCameraOverride();
    cam.toggle(100, 200);
    cam.pointerDown(0, 0, 0);
    cam.pointerMove(100, 0);
    cam.update(0);
    const game = new THREE.PerspectiveCamera(20, 2, 5, 50);
    const projection = vi.spyOn(game, 'updateProjectionMatrix');
    cam.applyTo(game);
    const horiz = 160 * Math.sin(HOME_TILT);
    expect(game.position.x).toBeCloseTo(100 + horiz / 2, 6);
    expect(game.position.y).toBeCloseTo(160 * Math.cos(HOME_TILT), 6);
    expect(game.position.z).toBeCloseTo(200 + (horiz * Math.sqrt(3)) / 2, 6);
    expect(game.up.x).toBeCloseTo(-0.5, 9);
    expect(game).toMatchObject({ fov: 45, near: 1, far: 3000, aspect: 2 });
    const look = new THREE.Vector3(0, 0, -1).applyQuaternion(game.quaternion);
    const expected = new THREE.Vector3(100, 0, 200).sub(game.position).normalize();
    expect(look.distanceTo(expected)).toBeLessThan(1e-6);
    expect(projection).toHaveBeenCalledTimes(1);
  });
});
