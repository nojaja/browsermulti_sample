// @vitest-environment happy-dom
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DecalParticlePool } from '../../../../src/game-app/engine/vfx/DecalParticlePool';
import { DestinationMarkerVfx } from '../../../../src/game-app/engine/vfx/DestinationMarkerVfx';
import { sampleGroundSlope } from '../../../../src/game-app/engine/vfx/groundSlope';
import { installRecordingCanvas2d } from '../../../helpers/rendering/recordingCanvas2d';

/**
 * 東へ 10%・南へ 5% 上る坂
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 高さ
 */
const slope = (x: number, y: number): number => 3 + x * 0.1 + y * 0.05;

/**
 * 板の 4 隅の、坂の面からの浮き
 * @param matrix 板の行列
 * @param w 板の幅
 * @param h 板の奥行き
 * @returns 隅ごとの浮き [m]
 */
function cornerGaps(matrix: THREE.Matrix4, w: number, h: number): number[] {
  return [-1, 1].flatMap((u) =>
    [-1, 1].map((v) => {
      const p = new THREE.Vector3((u * w) / 2, (v * h) / 2, 0).applyMatrix4(matrix);
      return p.y - slope(p.x, p.z);
    }),
  );
}

describe('坂の上の痕と印', () => {
  it('坂では勾配を返し、崖の縁では傾けない', () => {
    const s = sampleGroundSlope(slope, 10, 20, 2);
    expect([s.slopeX, s.slopeY].map((v) => Number(v.toFixed(6)))).toEqual([0.1, 0.05]);
    expect(sampleGroundSlope((x) => (x > 0 ? 8 : 0), 0, 0, 1)).toEqual({ slopeX: 0, slopeY: 0 });
  });

  it('焦げ跡は坂に沿い、どの隅も路面から同じだけ浮く', () => {
    const pool = new DecalParticlePool(2);
    pool.setGroundHeightSource(slope);
    pool.addScorchMark(10, 20, 6, slope(10, 20));
    const m = new THREE.Matrix4();
    pool.mesh.getMatrixAt(0, m);
    const gaps = cornerGaps(m, 1.15, 0.32);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1e-4);
    expect(gaps[0]).toBeGreaterThan(0);
  });

  it.each([0, 0.7, Math.PI])('目的地の枠は向き %s でも坂に沿い、路面に埋まらない', (yaw) => {
    installRecordingCanvas2d(HTMLCanvasElement.prototype);
    const marker = new DestinationMarkerVfx(slope);
    marker.show(10, 20, slope(10, 20), yaw, 13);
    for (let i = 0; i < 10; i++) marker.update(0.1);
    marker.group.updateMatrixWorld(true);
    const frame = marker.group.children[1] as THREE.Mesh;
    const gaps = cornerGaps(frame.matrixWorld, 1, 1);
    expect(Math.min(...gaps)).toBeGreaterThan(0);
    expect(Math.max(...gaps)).toBeLessThan(0.1);
  });
});
