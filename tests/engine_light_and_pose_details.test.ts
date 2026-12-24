import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { IN_SHADOW_BRIGHTNESS } from '../src/domain/placement/projectedShadow';
import { computeVehicleMusicGain } from '../src/game-app/engine/audio/VehicleMusic';
import { computeShockStrength } from '../src/game-app/engine/camera/CameraController';
import { createFanGlareGeometry, createFanGlareMesh } from '../src/game-app/engine/lighting/FanGlare';
import {
  computeSirenState,
  resolveVehicleLightLayout,
  SIREN_OFF_COLOR,
  SIREN_ON_COLOR,
} from '../src/game-app/engine/lighting/VehicleLights';
import { ActorShadeTracker } from '../src/game-app/engine/sprite/ActorShadeTracker';
import { computeVehicleGroundPose } from '../src/game-app/engine/sprite/VehicleGroundPose';
import { GameRandom } from '../src/game-app/game/GameRandom';
import type { VehicleMusicSpec } from '../src/game-app/game/GameTypes';

describe('車両 BGM の音量', () => {
  it('基準距離までは一定、その先は逆距離と直線の絞りを掛け、可聴距離で 0 になる', () => {
    const music = { volume: 0.5, refDistance: 10, rolloff: 2, maxDistance: 60 } as VehicleMusicSpec;
    expect(computeVehicleMusicGain(music, 0)).toBe(0.5);
    expect(computeVehicleMusicGain(music, 10)).toBe(0.5);
    // 基準から 25m 先: 逆距離 10/(10+2×25)、絞り 1−25/50
    expect(computeVehicleMusicGain(music, 35)).toBeCloseTo(0.5 * (10 / 60) * 0.5, 12);
    expect(computeVehicleMusicGain(music, 60)).toBe(0);
    expect(computeVehicleMusicGain(music, 100)).toBe(0);
  });
});

describe('爆発の衝撃の強さ', () => {
  it('大爆発の中心を 1 とし、小さい爆発ほど弱く、距離の 2 乗で弱まる', () => {
    expect(computeShockStrength('EXPLODE_LARGE', 0)).toBe(1);
    expect(computeShockStrength('EXPLODE_LARGE', 36)).toBeCloseTo(0.25, 12);
    expect(computeShockStrength('EXPLODE_NORMAL', 0)).toBeCloseTo(0.8 / 1.2, 12);
    expect(computeShockStrength('EXPLODE_LARGE', 72)).toBe(0);
    expect(computeShockStrength('EXPLODE_LARGE', 500)).toBe(0);
  });
});

describe('扇状のグレア', () => {
  it('要から弧へ、開きを等分した三角形を並べる', () => {
    const pos = createFanGlareGeometry(2, 0.6, 3).getAttribute('position');
    expect(pos.count).toBe(9);
    const angles = [-0.6, -0.2, 0.2, 0.6];
    for (let k = 0; k < 3; k++) {
      expect([pos.getX(k * 3), pos.getZ(k * 3)]).toEqual([0, 0]);
      for (const [i, a] of [angles[k], angles[k + 1]].entries()) {
        expect(pos.getX(k * 3 + 1 + i)).toBeCloseTo(2 * Math.cos(a), 6);
        expect(pos.getZ(k * 3 + 1 + i)).toBeCloseTo(2 * Math.sin(a), 6);
      }
    }
  });

  it('頂点の色を使う加算合成の材質で、共有の形に破棄しない印を付ける', () => {
    const geo = createFanGlareGeometry(1, 1);
    const mesh = createFanGlareMesh(geo, 0x123456, 0.4);
    expect(mesh.geometry).toBe(geo);
    expect(mesh.userData.sharedGeo).toBe(true);
    expect(mesh.material).toMatchObject({
      vertexColors: true,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
  });
});

describe('車両の灯火', () => {
  it('灯火の指定が無い車両は、前後の左右と屋根の中央に置く', () => {
    const size = { lengthMeters: 4, widthMeters: 2, heightMeters: 1 };
    const { head, tail, siren } = resolveVehicleLightLayout(undefined, size, 0.5);
    /**
     * 位置
     * @param lamps 灯火
     * @returns 座標の一覧
     */
    const at = (lamps: typeof head) => lamps.map((l) => l.position.toArray());
    expect(at(head)).toEqual([
      [2, 0.85, 0.6],
      [2, 0.85, -0.6],
    ]);
    expect(at(tail)).toEqual([
      [-2, 0.85, 0.6],
      [-2, 0.85, -0.6],
    ]);
    expect(at(siren)).toEqual([[0, 1.55, 0]]);
    expect(siren[0].pattern).toBe('flash');
  });

  it('回転灯は毎秒 2.2 回転し、2 灯目は半回転ずらす', () => {
    const first = computeSirenState('rotate', 0, 0.1, true);
    expect(first).toEqual({
      color: SIREN_ON_COLOR,
      beamAngle: 0.1 * 2.2 * Math.PI * 2,
      beamVisible: true,
      intensity: 1,
    });
    const angles = [1, 2].map((i) => computeSirenState('rotate', i, 0.1, true).beamAngle - first.beamAngle);
    expect(angles[0]).toBeCloseTo(Math.PI, 10);
    expect(angles[1]).toBeCloseTo(Math.PI * 2, 10);
  });

  it('点滅灯は 0.6 秒の周期で 2 回光り、2 灯目は半周期ずらす', () => {
    /**
     * 光っているか
     * @param index 灯の番号
     * @param t 時刻
     * @returns 光っていれば true
     */
    const lit = (index: number, t: number) => {
      const st = computeSirenState('flash', index, t, true);
      expect(st).toEqual({
        color: st.beamVisible ? SIREN_ON_COLOR : SIREN_OFF_COLOR,
        beamAngle: 0,
        beamVisible: st.beamVisible,
        intensity: st.beamVisible ? 1 : 0,
      });
      return st.beamVisible;
    };
    for (const base of [0, 0.6, 6, -0.6]) {
      const pattern = [0.001, 0.06, 0.08, 0.12, 0.14, 0.19, 0.21, 0.3, 0.42, 0.5].map((t) => lit(0, base + t));
      expect(pattern).toEqual([true, true, false, false, true, true, false, false, false, false]);
      expect(lit(1, base + 0.05)).toBe(false);
      expect(lit(1, base + 0.35)).toBe(true);
    }
    // 周期の始まりは点灯
    expect(lit(0, 0)).toBe(true);
    // 灯の番号が増えるほど位相が進む
    expect(lit(0.5, 0)).toBe(true);
    expect(lit(0.4, 0)).toBe(false);
  });
});

describe('車両・人物の明るさ', () => {
  it('車両は中心・前端・後端の 3 点のうち影に入った数だけ暗くする', () => {
    /**
     * 影の点を 1 つだけ置いたときの明るさ
     * @param x 影の X
     * @param y 影の Y
     * @returns 明るさ
     */
    const shadeWith = (x: number, y: number) => {
      const tracker = new ActorShadeTracker();
      const field = {
        /**
         * 影の点か
         * @param px X
         * @param py Y
         * @returns 影の点なら true
         */
        isShadowedAt: (px: number, py: number) => px === x && py === y,
      };
      tracker.setShadowField(field as never);
      return tracker.stepVehicleShade('v', 10, 20, 0, 3, 4, 0.1);
    };
    const oneThird = 1 - (1 - IN_SHADOW_BRIGHTNESS) / 3;
    for (const [x, y] of [
      [10, 20],
      [13, 24],
      [7, 16],
    ]) {
      expect(shadeWith(x, y)).toBeCloseTo(oneThird, 12);
    }
    for (const [x, y] of [
      [7, 24],
      [13, 16],
    ]) {
      expect(shadeWith(x, y)).toBe(1);
    }
  });

  it('明るさは 1/8 秒かけて変わり、行き過ぎない', () => {
    const tracker = new ActorShadeTracker();
    let level = 1;
    tracker.setCloudShade(() => level);
    tracker.stepSinglePointShade('a', 0, 0, 0, 0);
    level = 0;
    expect(tracker.stepSinglePointShade('a', 0, 0, 0, 0.0625)).toBeCloseTo(0.5, 12);
    expect(tracker.stepSinglePointShade('a', 0, 0, 0, 1)).toBe(0);
  });
});

describe('車両の接地姿勢', () => {
  // 半分の幅が 1 にならない寸法にする（1 だと幅の掛け算と割り算を区別できない）
  const SIZE = { lengthMeters: 4.4, widthMeters: 2.6 };
  const HL = SIZE.lengthMeters / 2;
  const HW = SIZE.widthMeters / 2;

  /** 底面の 15 点（車体の半分の長さ・幅に対する前後・左右の比率） */
  const FLOOR = [-1, -0.5, 0, 0.5, 1].flatMap((f) => [-1, 0, 1].map((r) => [f, r] as const));

  /**
   * 実装とは別に求めた姿勢
   * @param ground 地面
   * @param x 中心 X
   * @param y 中心 Y
   * @param angle 向き
   * @param airZ 空中ならその高さ（接地中は null）
   * @returns 高さ・縦の傾き・横の傾き
   */
  function referencePose(
    ground: (x: number, y: number) => number,
    x: number,
    y: number,
    angle: number,
    airZ: number | null,
  ) {
    const heading = new THREE.Vector2(Math.cos(angle), Math.sin(angle));
    /**
     * 前へ along・右へ across [m] の地面
     * @param along 前後
     * @param across 左右
     * @returns 高さ
     */
    const at = (along: number, across: number) =>
      ground(x + heading.x * along - heading.y * across, y + heading.y * along + heading.x * across);
    const [fl, fr, rl, rr] = [at(HL, -HW), at(HL, HW), at(-HL, -HW), at(-HL, HW)];
    const flat = airZ !== null;
    const pitch = flat ? 0 : Math.atan((fl + fr - rl - rr) / 2 / SIZE.lengthMeters);
    const roll = flat ? 0 : -Math.atan((fr + rr - fl - rl) / 2 / SIZE.widthMeters);
    const base = airZ ?? (fl + fr + rl + rr) / 4;
    const buried = FLOOR.map(([f, r]) => {
      const floor = base + f * HL * Math.sin(pitch) - r * HW * Math.sin(roll) * Math.cos(pitch);
      return at(f * HL * Math.cos(pitch), r * HW * Math.cos(roll)) - floor;
    });
    return { y: base + Math.max(0, ...buried), pitch, roll };
  }

  it('斜めの向きでも、傾いた平らな坂にぴったり沿う', () => {
    const angle = 0.7;
    const slopeForward = 0.2;
    const slopeRight = -0.1;
    const fx = Math.cos(angle);
    const fy = Math.sin(angle);
    /**
     * 車の前方と右へ傾いた坂
     * @param x X
     * @param y Y
     * @returns 高さ
     */
    const ground = (x: number, y: number) => {
      const dx = x - 10;
      const dy = y - 20;
      return 5 + slopeForward * (dx * fx + dy * fy) + slopeRight * (-dx * fy + dy * fx);
    };
    const pose = computeVehicleGroundPose(ground, 10, 20, angle, SIZE, 5);
    expect(pose.pitch).toBeCloseTo(Math.atan(slopeForward), 10);
    expect(pose.roll).toBeCloseTo(-Math.atan(slopeRight), 10);
    expect(pose.y).toBeGreaterThanOrEqual(5);
    expect(pose.y).toBeLessThan(5.01);
  });

  it('凸凹な地面でも、四隅から決めた傾きで、車体底面の 15 点が地面に埋まらない最小の高さに置く', () => {
    const rng = new GameRandom(20261223);
    for (let n = 0; n < 60; n++) {
      const [a, b, c, d] = Array.from({ length: 4 }, () => rng.next() * 2);
      /**
       * 波打つ地面
       * @param x X
       * @param y Y
       * @returns 高さ
       */
      const ground = (x: number, y: number) => 0.5 * Math.sin(a * x + b * y + c) + 0.3 * Math.cos(d * x - a * y);
      const x = rng.next() * 50;
      const y = rng.next() * 50;
      const angle = rng.next() * 7 - 3.5;
      const center = ground(x, y);
      const airborne = n % 3 === 0;
      const z = airborne ? center + 0.3 : center;
      const pose = computeVehicleGroundPose(ground, x, y, angle, SIZE, z);
      const expected = referencePose(ground, x, y, angle, airborne ? z : null);
      expect(pose.pitch).toBeCloseTo(expected.pitch, 10);
      expect(pose.roll).toBeCloseTo(expected.roll, 10);
      expect(pose.y).toBeCloseTo(expected.y, 10);
    }
  });

  it('傾けない高さ 0.15m までの浮きはそのまま車体の高さに足す', () => {
    /**
     * 前上がりの坂（中心の高さ 3）に置いた車両の姿勢
     * @param z 車両の高さ
     * @returns 姿勢
     */
    const at = (z: number) => computeVehicleGroundPose((x) => 3 + x * 0.1, 0, 0, 0, SIZE, z);
    expect(at(3.1).y).toBeCloseTo(3.1, 10);
    expect(at(3.1).pitch).toBeCloseTo(Math.atan(0.1), 10);
    expect(at(2.5).y).toBeCloseTo(3, 10);
    expect(at(3.16).pitch).toBe(0);
  });

  it('中心の高さは使い回し、地面を調べるのは接地中 19 回・空中 15 回だけ', () => {
    let count = 0;
    /**
     * 調べた回数を数える平地
     * @returns 高さ
     */
    const ground = () => {
      count++;
      return 0;
    };
    computeVehicleGroundPose(ground, 0, 0, 0, SIZE, 0);
    expect(count).toBe(19);
    count = 0;
    expect(computeVehicleGroundPose(ground, 0, 0, 0, SIZE, 9).y).toBe(9);
    expect(count).toBe(15);
  });
});
