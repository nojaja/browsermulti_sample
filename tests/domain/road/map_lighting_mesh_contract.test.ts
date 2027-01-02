import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { SignalPole } from '../../../src/domain/road/signalPoles';
import { SIGNAL_CYCLE_SEC } from '../../../src/domain/road/signalTiming';
import type { GlowQuad } from '../../../src/domain/vfx/nightLights';
import { buildNightGlowMesh } from '../../../src/map/lighting/NightGlowMesh';
import {
  buildSignalPoleMesh,
  lampPlacement,
  signalShadowCasters,
  TrafficSignalLights,
} from '../../../src/map/roads/TrafficSignalMesh';

const pole: SignalPole = {
  nodeId: 'junction',
  timing: { cycleSec: SIGNAL_CYCLE_SEC, phaseOffsetSec: 0 },
  x: 12,
  y: 9,
  z: 3,
  armAngle: Math.PI / 2,
  armLength: 4,
  headX: 12,
  headY: 13,
  facing: 0,
  vehicleHeading: Math.PI / 2,
  roadHeading: 0,
};

/**
 * @param mesh 信号灯または路面の光
 * @param index 検証するインスタンス
 * @returns インスタンスの RGB 値
 */
function colorAt(mesh: THREE.InstancedMesh, index: number): number[] {
  const color = new THREE.Color();
  mesh.getColorAt(index, color);
  return color.toArray();
}

/**
 * @param channels RGB のチャンネル
 * @returns バッファの精度に丸めたチャンネル
 */
function float32(...channels: number[]): number[] {
  return channels.map(Math.fround);
}

describe('信号機の灯と路面を照らすインスタンス', () => {
  it('車両用の3灯を横に、歩行者用の2灯を上下に並べ、灯の正面を車両へ向ける', () => {
    expect(buildSignalPoleMesh([])).toBeNull();
    const housing = buildSignalPoleMesh([pole]);
    expect(housing?.name).toBe('trafficSignalPoles');
    expect(housing?.geometry.getAttribute('position').count).toBe(672);
    expect(lampPlacement(pole, 0)).toEqual({ x: expect.closeTo(12.46), y: 13, z: 8, facing: 0 });
    expect(lampPlacement(pole, 2)).toEqual({ x: expect.closeTo(11.62), y: 13, z: 8, facing: 0 });
    expect(lampPlacement(pole, 3)).toEqual({
      x: expect.closeTo(11.37),
      y: expect.closeTo(9.275),
      z: expect.closeTo(5.95),
      facing: Math.PI / 2,
    });
    expect(lampPlacement(pole, 4).z).toBeCloseTo(5.45);
    const [column, arm, head, pedestrian] = signalShadowCasters(pole);
    expect(column).toEqual({
      polygon: [
        [11.9, 8.9],
        [12.1, 8.9],
        [12.1, 9.1],
        [11.9, 9.1],
      ],
      height: expect.closeTo(5.6),
    });
    expect(arm).toMatchObject({ baseHeight: expect.closeTo(5.24), height: expect.closeTo(5.36) });
    expect(arm.polygon[0]).toEqual([expect.closeTo(12.06), 9]);
    expect(head).toMatchObject({ baseHeight: expect.closeTo(4.79), height: expect.closeTo(5.21) });
    expect(pedestrian).toMatchObject({ baseHeight: expect.closeTo(2.23), height: expect.closeTo(3.17) });

    const lights = new TrafficSignalLights([pole, { ...pole, x: 24, headX: 24 }]);
    expect([lights.mesh.count, lights.glowMesh.count]).toEqual([16, 4]);
    expect(lights.mesh.frustumCulled).toBe(false);
    expect(lights.glowMesh).toMatchObject({ name: 'trafficSignalGlow', frustumCulled: false, renderOrder: 6 });
    const matrix = new THREE.Matrix4();
    lights.mesh.getMatrixAt(8, matrix);
    expect(new THREE.Vector3(0, 0, 1).applyMatrix4(matrix).toArray()).toEqual([expect.closeTo(25.46), 8, 13]);
    lights.glowMesh.getMatrixAt(0, matrix);
    expect(new THREE.Vector3().setFromMatrixPosition(matrix).toArray()).toEqual([13, expect.closeTo(3.07), 13]);
    expect(new THREE.Vector3().setFromMatrixScale(matrix).toArray()).toEqual([10, 1, 10]);
    lights.glowMesh.getMatrixAt(1, matrix);
    expect(new THREE.Vector3().setFromMatrixPosition(matrix).toArray()).toEqual([12, expect.closeTo(3.07), 9.5]);
    expect(new THREE.Vector3().setFromMatrixScale(matrix).toArray()).toEqual([5, 1, 5]);
    const dispose = vi.spyOn(lights.glowMesh.geometry, 'dispose');
    lights.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it('歩行者の点滅中だけ路面の光を消し、同じ灯火が続く間は色を書き直さない', () => {
    const lights = new TrafficSignalLights([pole]);
    const dim = float32(0.1, 0.11, 0.12);
    expect(colorAt(lights.mesh, 2)).toEqual(dim);
    expect(colorAt(lights.glowMesh, 1)).toEqual([0, 0, 0]);
    lights.update(0);
    expect(colorAt(lights.mesh, 2)).toEqual(float32(1, 0.12, 0.08));
    expect(colorAt(lights.mesh, 3)).toEqual(float32(1, 0.12, 0.08));
    expect(colorAt(lights.glowMesh, 0)).toEqual(float32(0.55, 0.066, 0.044));
    const version = lights.mesh.instanceColor?.version;
    lights.update(1);
    expect(lights.mesh.instanceColor?.version).toBe(version);
    lights.update(35);
    expect(colorAt(lights.mesh, 0)).toEqual(float32(0.05, 0.95, 0.75));
    expect(colorAt(lights.mesh, 4)).toEqual(float32(0.05, 0.95, 0.75));
    expect(lights.mesh.instanceColor?.version).toBeGreaterThan(version ?? 0);
    lights.update(54.6);
    expect(colorAt(lights.mesh, 4)).toEqual(dim);
    expect(colorAt(lights.glowMesh, 1)).toEqual([0, 0, 0]);
    lights.update(55.1);
    expect(colorAt(lights.glowMesh, 1)).toEqual(float32(0.0275, 0.5225, 0.4125));
    lights.update(59.5);
    expect(colorAt(lights.mesh, 1)).toEqual(float32(1, 0.72, 0.05));
    expect(colorAt(lights.mesh, 0)).toEqual(dim);
    expect(colorAt(lights.mesh, 3)).toEqual(float32(1, 0.12, 0.08));
    lights.setGlowStrength(0.001);
    expect(lights.glowMesh.visible).toBe(false);
    lights.setGlowStrength(0.5);
    expect(lights.glowMesh.visible).toBe(true);
    expect(lights.glowMesh.material).toMatchObject({
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    lights.dispose();
  });
});

describe('光だまりと発光面の地形追従', () => {
  it('路面の光だまりだけを分割し、内部と縁の凸部を覆う高さまで持ち上げる', () => {
    const pool: GlowQuad = {
      corners: [
        [2, 10, 1],
        [10, 10, 1],
        [10, 18, 1],
        [2, 18, 1],
      ],
      rgb: [0.75, 0.5, 0.25],
      pool: true,
    };
    const face: GlowQuad = {
      corners: [
        [11, 24, 7],
        [13, 24, 7],
        [13, 24, 9],
        [11, 24, 9],
      ],
      rgb: [1, 0.5, 0.125],
      pool: false,
      group: 'shop',
      cornerScale: [1, 0.5, 0.25, 0],
    };
    const ground = vi.fn((x: number, y: number) => {
      const flat = x / 4 + y / 2;
      if (x === 2.5 && y === 10.5) return flat + 3;
      if (x === 4.5 && y === 10) return flat + 2;
      return flat;
    });
    const mesh = buildNightGlowMesh([pool, face], ground);
    expect(mesh).toMatchObject({ renderOrder: 6, userData: { noOcclusion: true } });
    const position = mesh?.geometry.getAttribute('position');
    const uv = mesh?.geometry.getAttribute('uv');
    const colors = mesh?.geometry.getAttribute('color');
    // 光だまりは 8×8 の格子（頂点は隣の区画と共有）、発光面は 4 頂点
    expect(position?.count).toBe(85);
    expect(mesh?.geometry.index?.count).toBe(65 * 6);
    // 凸部のある区画の 4 隅だけが、埋もれない高さまで上がる
    expect(Array.from(position?.array.slice(0, 15) ?? [])).toEqual(
      float32(2, 8.62, 10, 3, 8.87, 10, 4, 8.12, 10, 5, 8.37, 10, 6, 6.62, 10),
    );
    expect([uv?.getX(1), uv?.getY(1), uv?.getX(80), uv?.getY(80)].map((v) => Number(v?.toFixed(4)))).toEqual([
      0.125, 0, 1, 1,
    ]);
    expect(Array.from(position?.array.slice(-6) ?? [])).toEqual([11, 9, 24, 13, 9, 24]);
    expect(Array.from(uv?.array.slice(-4) ?? [])).toEqual([32768, 32768, 32768, 32768]);
    // 角の順は [0,0]・[1,0]・[0,1]・[1,1]（明るさの係数は 1・0.5・0・0.25）
    expect(Array.from(colors?.array.slice(-16) ?? [])).toEqual([
      255, 128, 32, 255, 128, 64, 16, 255, 0, 0, 0, 255, 64, 32, 8, 255,
    ]);
    expect(mesh?.geometry.getAttribute('glowGroup').getX(80)).toBe(0);
    expect(mesh?.geometry.getAttribute('glowGroup').getX(81)).toBe(2);
  });
});
