import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { SignalPole } from '../../../src/domain/road/signalPoles';
import { pedestrianLampAt, SIGNAL_CYCLE_SEC, vehicleLampAt } from '../../../src/domain/road/signalTiming';
import {
  SIGNAL_GLOW_GAIN,
  SIGNAL_PED_GLOW_RADIUS,
  SIGNAL_PED_GLOW_REACH,
  SIGNAL_VEHICLE_GLOW_RADIUS,
  SIGNAL_VEHICLE_GLOW_REACH,
} from '../../../src/domain/vfx/nightLights';
import {
  buildSignalPoleMesh,
  LAMP_GREEN,
  LAMP_OFF,
  LAMP_RED,
  LAMP_YELLOW,
  LAMPS_PER_POLE,
  lampColor,
  lampPlacement,
  signalShadowCasters,
  TrafficSignalLights,
} from '../../../src/map/roads/TrafficSignalMesh';
import { describeVertices } from '../../helpers/rendering/meshText';

/**
 * どの軸にも揃わない向きの信号柱
 * @param extra 上書きする項目
 * @returns 信号柱
 */
function pole(extra: Partial<SignalPole> = {}): SignalPole {
  const armAngle = 0.5;
  return {
    nodeId: 'junction',
    timing: { cycleSec: SIGNAL_CYCLE_SEC, phaseOffsetSec: 0 },
    x: 12,
    y: 9,
    z: 3,
    armAngle,
    armLength: 4,
    headX: 12 + Math.cos(armAngle) * 4,
    headY: 9 + Math.sin(armAngle) * 4,
    facing: armAngle - Math.PI / 2,
    vehicleHeading: armAngle + Math.PI / 2,
    roadHeading: armAngle + Math.PI / 2,
    ...extra,
  };
}

/** 1 本目と位置・向きがすべて異なる柱 */
const SECOND = pole({ x: -20, y: 31, z: 0.5, armAngle: 2, headX: -23, headY: 35, facing: 1.1, vehicleHeading: 4.2 });

/**
 * インスタンスの位置・向き・大きさ
 * @param mesh インスタンス描画
 * @param index 番号
 * @returns 位置・正面（ローカル +Z）・大きさ
 */
function instanceAt(mesh: THREE.InstancedMesh, index: number): Record<'at' | 'front' | 'scale', number[]> {
  const matrix = new THREE.Matrix4();
  mesh.getMatrixAt(index, matrix);
  const [at, scale] = [new THREE.Vector3(), new THREE.Vector3()];
  const q = new THREE.Quaternion();
  matrix.decompose(at, q, scale);
  return { at: at.toArray(), front: new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray(), scale: scale.toArray() };
}

/**
 * インスタンスの色
 * @param mesh インスタンス描画
 * @param index 番号
 * @returns RGB
 */
function colorAt(mesh: THREE.InstancedMesh, index: number): number[] {
  const color = new THREE.Color();
  mesh.getColorAt(index, color);
  return color.toArray();
}

/**
 * 数値の列をおよそ等しいと確かめる
 * @param actual 実際の値
 * @param expected 期待値
 */
function expectClose(actual: readonly number[], expected: readonly number[]): void {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((v, i) => {
    expect(v).toBeCloseTo(expected[i], 4);
  });
}

/**
 * 灯火の組み合わせになる最初の時刻を探す
 * @param p 柱
 * @param vehicle 車両用の灯火
 * @param pedestrian 歩行者用の灯火
 * @returns 経過時間 [s]
 */
function timeOf(p: SignalPole, vehicle: string, pedestrian: string): number {
  for (let t = 0; t < SIGNAL_CYCLE_SEC; t += 0.25) {
    const matches = vehicleLampAt(p.timing, t, p.vehicleHeading) === vehicle;
    if (matches && pedestrianLampAt(p.timing, t, p.roadHeading) === pedestrian) return t;
  }
  throw new Error(`${vehicle} / ${pedestrian} になる時刻が無い`);
}

describe('信号柱の形', () => {
  it('柱・腕・灯器・標識の頂点と色を保つ', () => {
    expect(describeVertices(buildSignalPoleMesh([pole()]))).toMatchSnapshot();
  });

  it('腕と灯器は柱を動かして回しても形が変わらず、柱ごとの頂点が順に並ぶ', () => {
    const [here, there] = [pole(), pole({ x: 0, y: 0, z: 0, armAngle: 0, headX: 4, headY: 0 })];
    Object.assign(there, { facing: -Math.PI / 2, vehicleHeading: Math.PI / 2 });
    const both = buildSignalPoleMesh([here, there])?.geometry.getAttribute('position');
    if (!both) throw new Error('メッシュが無い');
    const half = both.count / 2;
    // 先頭の 36 頂点は、腕の向きによらず軸に揃えて立つ柱
    for (let i = 36; i < half; i++) {
      const [x, y] = [both.getX(half + i), both.getZ(half + i)];
      const [c, s] = [Math.cos(0.5), Math.sin(0.5)];
      expectClose(
        [both.getX(i), both.getY(i), both.getZ(i)],
        [12 + x * c - y * s, 3 + both.getY(half + i), 9 + x * s + y * c],
      );
    }
  });

  it('影を落とす箱は、宙に浮くものだけ底の高さを持つ', () => {
    const casters = signalShadowCasters(pole()).map((c) => ({
      polygon: c.polygon.map(([x, y]) => [Number(x.toFixed(3)), Number(y.toFixed(3))]),
      height: Number(c.height.toFixed(3)),
      baseHeight: c.baseHeight === undefined ? 'ground' : Number(c.baseHeight.toFixed(3)),
    }));
    expect(casters).toMatchSnapshot();
  });
});

describe('信号の灯', () => {
  it('裏面の灯は表と同じ箱の反対側にあり、裏から見ても左から青・黄・赤に並ぶ', () => {
    const p = pole();
    for (const lamp of [0, 1, 2]) {
      const [front, back] = [lampPlacement(p, lamp), lampPlacement(p, lamp + 5)];
      expectClose([(front.x + back.x) / 2, (front.y + back.y) / 2], [p.headX, p.headY]);
      expect(back.z).toBe(front.z);
      expect(back.facing).toBeCloseTo(p.facing + Math.PI, 9);
      const outward = (front.x - p.headX) * Math.cos(p.facing) + (front.y - p.headY) * Math.sin(p.facing);
      expect(outward).toBeGreaterThan(0);
    }
  });

  it('組み合わせの番号ごとに、点く灯は車両用の表裏 1 色ずつと歩行者用の高々 1 つ', () => {
    const vehicle = [LAMP_GREEN, LAMP_YELLOW, LAMP_RED];
    for (let code = 0; code < 12; code++) {
      const lit = Array.from({ length: LAMPS_PER_POLE }, (_, lamp) => lampColor(code, lamp));
      const expected = Array.from({ length: LAMPS_PER_POLE }, () => LAMP_OFF);
      const v = (code - (code % 4)) / 4;
      expected[v] = vehicle[v];
      expected[5 + v] = vehicle[v];
      if (code % 4 === 2) expected[3] = LAMP_RED;
      if (code % 4 === 0) expected[4] = LAMP_GREEN;
      expect(lit).toEqual(expected);
    }
  });

  it('レンズは薄い 6 角柱で、灯の位置に正面を向けて置く', () => {
    const poles = [pole(), SECOND];
    const { mesh } = new TrafficSignalLights(poles);
    mesh.geometry.computeBoundingBox();
    const size = mesh.geometry.boundingBox?.getSize(new THREE.Vector3()).toArray() ?? [];
    expectClose(size, [0.3 * Math.cos(Math.PI / 6), 0.3, 0.08]);
    expect(mesh).toMatchObject({ name: 'trafficSignalLamps', count: 2 * LAMPS_PER_POLE, frustumCulled: false });
    expect((mesh.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xffffff);
    poles.forEach((p, i) => {
      for (let lamp = 0; lamp < LAMPS_PER_POLE; lamp++) {
        const l = lampPlacement(p, lamp);
        const placed = instanceAt(mesh, i * LAMPS_PER_POLE + lamp);
        expectClose(placed.at, [l.x, l.z, l.y]);
        expectClose(placed.front, [Math.cos(l.facing), 0, Math.sin(l.facing)]);
        expectClose(placed.scale, [1, 1, 1]);
        expectClose(colorAt(mesh, i * LAMPS_PER_POLE + lamp), LAMP_OFF.toArray());
      }
    });
  });

  it('路面の光は、灯の向く先と歩道の先へ水平に置き、初めは消えている', () => {
    const poles = [pole(), SECOND];
    const { glowMesh } = new TrafficSignalLights(poles);
    glowMesh.geometry.computeBoundingBox();
    expectClose(glowMesh.geometry.boundingBox?.min.toArray() ?? [], [-0.5, 0, -0.5]);
    expectClose(glowMesh.geometry.boundingBox?.max.toArray() ?? [], [0.5, 0, 0.5]);
    expect(glowMesh.geometry.getAttribute('normal').getY(0)).toBeCloseTo(1, 6);
    expect(glowMesh).toMatchObject({ name: 'trafficSignalGlow', count: 4, renderOrder: 6, frustumCulled: false });
    expect(glowMesh.material).toMatchObject({
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      visible: false,
    });
    poles.forEach((p, i) => {
      const [vehicle, walker] = [instanceAt(glowMesh, i * 2), instanceAt(glowMesh, i * 2 + 1)];
      const [r, w] = [SIGNAL_VEHICLE_GLOW_REACH, SIGNAL_PED_GLOW_REACH];
      expectClose(vehicle.at, [p.headX + Math.cos(p.facing) * r, p.z + 0.07, p.headY + Math.sin(p.facing) * r]);
      expectClose(walker.at, [p.x + Math.cos(p.armAngle) * w, p.z + 0.07, p.y + Math.sin(p.armAngle) * w]);
      expectClose(vehicle.scale, [SIGNAL_VEHICLE_GLOW_RADIUS * 2, 1, SIGNAL_VEHICLE_GLOW_RADIUS * 2]);
      expectClose(walker.scale, [SIGNAL_PED_GLOW_RADIUS * 2, 1, SIGNAL_PED_GLOW_RADIUS * 2]);
      expect([colorAt(glowMesh, i * 2), colorAt(glowMesh, i * 2 + 1)]).toEqual([
        [0, 0, 0],
        [0, 0, 0],
      ]);
    });
  });

  it('路面の光は、ごく弱い強さまでは描かない', () => {
    const lights = new TrafficSignalLights([pole()]);
    lights.setGlowStrength(0.001);
    expect(lights.glowMesh.visible).toBe(false);
    lights.setGlowStrength(0.002);
    expect(lights.glowMesh.visible).toBe(true);
    expect(lights.glowMesh.material).toMatchObject({ opacity: 0.002, visible: true });
  });

  it('最初の更新で全部の柱の灯と光に色を付け、変わった柱だけを書き直す', () => {
    const first = pole();
    const second = pole({ vehicleHeading: first.vehicleHeading + Math.PI / 2, roadHeading: first.roadHeading });
    const lights = new TrafficSignalLights([first, second]);
    const vehicles = { green: LAMP_GREEN, yellow: LAMP_YELLOW, red: LAMP_RED };
    /**
     * 灯と光の色を、その時刻の灯火から独立に求めた色と突き合わせる
     * @param t 経過時間 [s]
     */
    const verify = (t: number): void => {
      [first, second].forEach((p, i) => {
        const on = vehicles[vehicleLampAt(p.timing, t, p.vehicleHeading)];
        const walk = pedestrianLampAt(p.timing, t, p.roadHeading);
        const blinkOn = walk === 'blink' && Math.floor(t * 2) % 2 === 0;
        const ped = walk === 'stop' ? LAMP_RED : LAMP_GREEN;
        const shown = walk === 'blink' && !blinkOn ? new THREE.Color(0, 0, 0) : ped;
        const lit = [0, 1, 2].map((lamp) => colorAt(lights.mesh, i * LAMPS_PER_POLE + lamp));
        const lampIndex = Object.values(vehicles).indexOf(on);
        expectClose(lit[lampIndex], on.toArray());
        expectClose(lit[(lampIndex + 1) % 3], LAMP_OFF.toArray());
        expectClose(
          colorAt(lights.glowMesh, i * 2),
          on.toArray().map((c) => c * SIGNAL_GLOW_GAIN),
        );
        expectClose(
          colorAt(lights.glowMesh, i * 2 + 1),
          shown.toArray().map((c) => c * SIGNAL_GLOW_GAIN),
        );
      });
    };
    const start = timeOf(first, 'green', 'stop');
    const versions = [lights.mesh.instanceColor?.version ?? -1, lights.glowMesh.instanceColor?.version ?? -1];
    lights.update(start);
    verify(start);
    expect(lights.mesh.instanceColor?.version).toBe(versions[0] + 1);
    expect(lights.glowMesh.instanceColor?.version).toBe(versions[1] + 1);
    for (let t = start; t < start + SIGNAL_CYCLE_SEC; t += 0.25) {
      lights.update(t);
      verify(t);
    }
  });

  it('青と歩行者の青がそろう組み合わせ（番号 0）でも、最初の更新で色を付ける', () => {
    const base = pole();
    const p = pole({ vehicleHeading: base.roadHeading + Math.PI / 2 });
    const lights = new TrafficSignalLights([p]);
    lights.update(timeOf(p, 'green', 'walk'));
    expectClose(colorAt(lights.mesh, 0), LAMP_GREEN.toArray());
    expectClose(colorAt(lights.mesh, 4), LAMP_GREEN.toArray());
  });

  it('柱が無くても作れ、破棄では灯と光の両方を片付ける', () => {
    const empty = new TrafficSignalLights([]);
    expect([empty.mesh.count, empty.glowMesh.count]).toEqual([0, 0]);
    expect([empty.mesh.instanceMatrix.count, empty.glowMesh.instanceMatrix.count]).toEqual([1, 1]);
    const lights = new TrafficSignalLights([pole()]);
    const onDispose = vi.fn();
    for (const m of [lights.mesh, lights.glowMesh]) {
      m.geometry.addEventListener('dispose', onDispose);
      (m.material as THREE.Material).addEventListener('dispose', onDispose);
      m.addEventListener('dispose', onDispose);
    }
    lights.dispose();
    expect(onDispose).toHaveBeenCalledTimes(6);
  });
});
