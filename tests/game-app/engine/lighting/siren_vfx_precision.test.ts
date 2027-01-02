import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeSirenState,
  SIREN_HOT_COLOR,
  SIREN_OFF_COLOR,
  SIREN_ON_COLOR,
  type VehicleLightPlacement,
} from '../../../../src/game-app/engine/lighting/VehicleLights';
import {
  createSirenGroundWash,
  createSirenLight,
  SIREN_POOL_NIGHT_FACTOR,
  SIREN_SWEEP_OPACITY,
  updateSirenVfx,
} from '../../../../src/game-app/engine/vfx/SirenVfx';

/**
 * 回転灯の配置を作る。
 * @param pattern 点灯パターン
 * @returns 配置
 */
function lamp(pattern: 'rotate' | 'flash'): VehicleLightPlacement {
  return { position: new THREE.Vector3(0, 1.8, 0), size: new THREE.Vector3(0.3, 0.1, 0.8), pattern };
}

/**
 * 灯の VFX 部品を取り出す。
 * @param siren 灯体
 * @returns 光の VFX・光の板・フレア
 */
function parts(siren: THREE.Mesh): { beam: THREE.Object3D; pool: THREE.Mesh; flare: THREE.Sprite } {
  const beam = siren.userData.beam as THREE.Object3D;
  return { beam, pool: beam.userData.pool as THREE.Mesh, flare: beam.userData.flare as THREE.Sprite };
}

/**
 * 回転灯 0 番の光束角が指定値になる時刻を返す。
 * @param angle 光束角 [rad]
 * @returns 時刻 [秒]
 */
function timeForBeamAngle(angle: number): number {
  return angle / (2.2 * Math.PI * 2);
}

/**
 * フレアの強さが指定値になるワールド回転角を返す（|sin θ|^8 = amount）。
 * @param amount フレアの強さ
 * @returns ワールド回転角 [rad]
 */
function yawForFlare(amount: number): number {
  return Math.asin(amount ** (1 / 8));
}

describe('SirenVfx 精密検証: 生成', () => {
  it('横長フレアは 128×16 の白い筋テクスチャで、中心ほど明るく端で消える', () => {
    const { flare } = parts(createSirenLight(lamp('rotate')));
    const tex = (flare.material as THREE.SpriteMaterial).map as THREE.DataTexture;
    expect(tex.version).toBeGreaterThan(0);
    const { data, width, height } = tex.image as { data: Uint8Array; width: number; height: number };
    expect([width, height]).toEqual([128, 16]);
    expect(data).toHaveLength(128 * 16 * 4);
    /**
     * ピクセルのアルファの期待値
     * @param x 列
     * @param y 行
     * @returns 0..255
     */
    const alphaAt = (x: number, y: number): number => {
      const dx = Math.abs((x + 0.5) / 128 - 0.5) * 2;
      const dy = Math.abs((y + 0.5) / 16 - 0.5) * 2;
      return Math.round(Math.max(0, 1 - dx) ** 1.5 * Math.exp(-dy * dy * 5) * 255);
    };
    for (const [x, y] of [
      [63, 7],
      [100, 12],
      [10, 2],
      [127, 15],
      [0, 0],
      [70, 1],
    ]) {
      const i = (y * 128 + x) * 4;
      expect(Array.from(data.slice(i, i + 3))).toEqual([255, 255, 255]);
      expect(data[i + 3]).toBe(alphaAt(x, y));
    }
    expect(data[(7 * 128 + 63) * 4 + 3]).toBeGreaterThan(240);
    expect(data[(15 * 128 + 127) * 4 + 3]).toBe(0);
  });

  it('フレアは非表示・透明・深度書き込みなしで、既定の長さと太さを持つ', () => {
    const { flare } = parts(createSirenLight(lamp('flash')));
    const mat = flare.material as THREE.SpriteMaterial;
    expect(flare.visible).toBe(false);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(flare.scale.x).toBe(5.5);
    expect(flare.scale.y).toBeCloseTo(0.32, 12);
  });

  it('光の板は上向きの共有ジオメトリで、灯体の子として非表示で生成される', () => {
    for (const pattern of ['rotate', 'flash'] as const) {
      const siren = createSirenLight(lamp(pattern));
      const { beam, pool } = parts(siren);
      expect(siren.children).toContain(beam);
      expect(beam.visible).toBe(false);
      expect(pool.userData.sharedGeo).toBe(true);
      expect((pool.material as THREE.MeshBasicMaterial).transparent).toBe(true);
      expect(pool.geometry.getAttribute('normal').getY(0)).toBeCloseTo(1, 6);
    }
  });

  it('路面照射は共有ジオメトリで非表示のまま路面のわずか上に置かれる', () => {
    const wash = createSirenGroundWash();
    expect(wash.userData.sharedGeo).toBe(true);
    expect(wash.visible).toBe(false);
    expect(wash.position.y).toBeCloseTo(0.06, 12);
    expect((wash.material as THREE.MeshBasicMaterial).transparent).toBe(true);
    expect(wash.geometry.getAttribute('normal').getY(0)).toBeCloseTo(1, 6);
  });
});

describe('SirenVfx 精密検証: 更新', () => {
  it('回転式は車両の向き＋光束角でフレアの強さを決め、不透明度と長さに反映する', () => {
    const siren = createSirenLight(lamp('rotate'));
    const beamAngle = 0.3;
    const amount = 0.4;
    const vehicleYaw = yawForFlare(amount) - beamAngle;
    updateSirenVfx([siren], undefined, vehicleYaw, timeForBeamAngle(beamAngle), true, false);
    const { beam, pool, flare } = parts(siren);
    expect(beam.visible).toBe(true);
    expect(beam.rotation.y).toBeCloseTo(beamAngle, 9);
    expect(flare.visible).toBe(true);
    expect((flare.material as THREE.SpriteMaterial).opacity).toBeCloseTo(amount * 0.6, 9);
    expect(flare.scale.x).toBeCloseTo(5.5 * (0.45 + 0.55 * amount), 9);
    expect((pool.material as THREE.MeshBasicMaterial).opacity).toBeCloseTo(SIREN_SWEEP_OPACITY, 9);
    expect((siren.material as THREE.MeshBasicMaterial).color.getHex()).toBe(SIREN_ON_COLOR);
  });

  it('フレアが 0.5 を超えると灯体は白熱色になる', () => {
    const siren = createSirenLight(lamp('rotate'));
    updateSirenVfx([siren], undefined, yawForFlare(0.6), 0, true, false);
    expect((siren.material as THREE.MeshBasicMaterial).color.getHex()).toBe(SIREN_HOT_COLOR);
  });

  it('フレアがごく弱いときはフレアを隠す', () => {
    const siren = createSirenLight(lamp('rotate'));
    updateSirenVfx([siren], undefined, yawForFlare(0.01), 0, true, false);
    expect(parts(siren).flare.visible).toBe(false);
    updateSirenVfx([siren], undefined, yawForFlare(0.03), 0, true, false);
    expect(parts(siren).flare.visible).toBe(true);
  });

  it('停止中は光束がカメラを向いていてもフレアを出さず消灯色になる', () => {
    const siren = createSirenLight(lamp('rotate'));
    updateSirenVfx([siren], undefined, Math.PI / 2, 0, false, true);
    const { beam, flare } = parts(siren);
    expect(beam.visible).toBe(false);
    expect(flare.visible).toBe(false);
    expect((flare.material as THREE.SpriteMaterial).opacity).toBe(0);
    expect((siren.material as THREE.MeshBasicMaterial).color.getHex()).toBe(SIREN_OFF_COLOR);
  });

  it('点滅式は点灯中に一定のフレア 0.85 で白熱色になり、複数灯は板を 1/√n に弱める', () => {
    const sirens = [createSirenLight(lamp('flash')), createSirenLight(lamp('flash'))];
    // 0 番は点灯中、1 番（半周期ずれ）は消灯中
    expect(computeSirenState('flash', 0, 0.01, true).intensity).toBe(1);
    expect(computeSirenState('flash', 1, 0.01, true).intensity).toBe(0);
    updateSirenVfx(sirens, undefined, 0, 0.01, true, true);
    const lit = parts(sirens[0]);
    expect((lit.flare.material as THREE.SpriteMaterial).opacity).toBeCloseTo(0.85 * 0.6, 9);
    expect((sirens[0].material as THREE.MeshBasicMaterial).color.getHex()).toBe(SIREN_HOT_COLOR);
    expect((lit.pool.material as THREE.MeshBasicMaterial).opacity).toBeCloseTo(
      SIREN_SWEEP_OPACITY * SIREN_POOL_NIGHT_FACTOR * (1 / Math.SQRT2),
      9,
    );
    expect((sirens[1].material as THREE.MeshBasicMaterial).color.getHex()).toBe(SIREN_OFF_COLOR);
    expect(parts(sirens[1]).flare.visible).toBe(false);
  });

  it('路面照射は最大の発光とフレアから明るさを決め、夜間は強める', () => {
    const siren = createSirenLight(lamp('rotate'));
    const wash = createSirenGroundWash();
    const amount = 0.4;
    updateSirenVfx([siren], wash, yawForFlare(amount), 0, true, true);
    expect(wash.visible).toBe(true);
    expect((wash.material as THREE.MeshBasicMaterial).opacity).toBeCloseTo(
      0.2 * SIREN_POOL_NIGHT_FACTOR * 1 * (0.75 + 0.25 * amount),
      9,
    );
    updateSirenVfx([siren], wash, 0, 0, false, true);
    expect(wash.visible).toBe(false);
    expect((wash.material as THREE.MeshBasicMaterial).opacity).toBe(0);
  });
});
