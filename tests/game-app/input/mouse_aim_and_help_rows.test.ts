import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getControlHelpRows } from '../../../src/game-app/input/controlHelp';
import { computeMouseAimAngle } from '../../../src/game-app/input/mouseAim';

/**
 * 真下を見下ろすカメラを作る（画面の右が +X、画面の上が −Z）。
 * @param x 見下ろす位置 X
 * @param y カメラの高さ
 * @param z 見下ろす位置 Z
 * @returns カメラ（縦横 90 度の画角）
 */
function overheadCamera(x: number, y: number, z: number): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(90, 1, 0.1, 1000);
  camera.position.set(x, y, z);
  camera.up.set(0, 0, -1);
  camera.lookAt(x, 0, z);
  camera.updateMatrixWorld();
  return camera;
}

describe('マウスの照準角', () => {
  // 高さ 30 から見下ろすので、足元の高さ 10 の面では画面の端までが 20m になる
  const camera = overheadCamera(100, 30, 50);

  it('カーソルが指す地面の点へ向く', () => {
    // 指す点は (110, 40)
    expect(computeMouseAimAngle(camera, 0.5, 0.5, 100, 50, 10)).toBeCloseTo(Math.atan2(-10, 10), 6);
    expect(computeMouseAimAngle(camera, 0.5, 0.5, 105, 20, 10)).toBeCloseTo(Math.atan2(20, 5), 6);
  });

  it('自機の足元の高さの面で交点を取る', () => {
    // 高さ 0 の面では、同じカーソルが (115, 35) を指す
    expect(computeMouseAimAngle(camera, 0.5, 0.5, 105, 20, 0)).toBeCloseTo(Math.atan2(15, 10), 6);
  });

  it('カーソルが空を指していて面と交わらなければ null を返す', () => {
    const level = new THREE.PerspectiveCamera(90, 1, 0.1, 1000);
    level.position.set(0, 30, 0);
    level.updateMatrixWorld();
    expect(computeMouseAimAngle(level, 0, 0.5, 0, 0, 0)).toBeNull();
    expect(computeMouseAimAngle(level, 0, -0.5, 0, 0, 0)).not.toBeNull();
  });
});

describe('スマホ操作の案内', () => {
  it('案 F は、照準スティックで攻撃する説明を示す', () => {
    expect(getControlHelpRows('type1', true, 'plan_f')).toContainEqual([
      '狙って攻撃',
      '◎ 照準スティックを外側まで倒すと連射',
    ]);
  });
});
