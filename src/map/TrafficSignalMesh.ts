/**
 * 日本の信号機の描画（Phase 7 フィードバック）
 *
 * 柱・腕・灯器の箱はチャンクごとの静的メッシュ（頂点カラー。日除けと同じマテリアル）にまとめる。
 * 灯（レンズ）はマップ全体で 1 つの InstancedMesh にし、信号の周期（domain/road/signalTiming.ts）に合わせて
 * 灯火が変わったときだけインスタンスの色を書き換える（毎フレームの割り当て無し）。
 * 灯りが周りを照らす路面の光（visual_update_daytime_tokyo_spec §10.12）も全信号機で 1 つの InstancedMesh にし、
 * 点いている灯の色で照らす（夕方・夜だけ）。
 */

import * as THREE from 'three';
import type { ShadowCaster } from '../domain/placement/projectedShadow';
import {
  PED_HEAD_HIGH,
  PED_HEAD_LOW,
  SIGNAL_ARM_HEIGHT,
  SIGNAL_HEAD_HEIGHT,
  SIGNAL_POLE_HEIGHT,
  type SignalPole,
} from '../domain/road/signalPoles';
import { pedestrianLampAt, vehicleLampAt } from '../domain/road/signalTiming';
import {
  SIGNAL_GLOW_GAIN,
  SIGNAL_PED_GLOW_RADIUS,
  SIGNAL_PED_GLOW_REACH,
  SIGNAL_VEHICLE_GLOW_RADIUS,
  SIGNAL_VEHICLE_GLOW_REACH,
  signalGlowFalloff,
} from '../domain/vfx/nightLights';
import { createFalloffTexture } from './FalloffTexture';
import { boxCorners, type OrientedBox, pushBox, type Sink, sinkToMesh } from './StreetDressingMesh';

/** 柱の太さ・腕の太さ [m] */
const POLE_WIDTH = 0.2;
const ARM_WIDTH = 0.12;
/** 車両用灯器の箱（長さ・高さ・奥行き）[m] */
const VEHICLE_HOUSING = { length: 1.3, height: 0.42, depth: 0.3 } as const;
/** 車両用灯器の灯の間隔 [m] */
export const VEHICLE_LAMP_SPACING = 0.42;
/** 歩行者用灯器の箱（幅・奥行き）と柱からの距離 [m] */
const PED_HOUSING = { width: 0.42, depth: 0.28, offset: 0.25 } as const;
/** 灯の大きさ（幅・厚み）[m] */
const LENS_SIZE = 0.3;
const LENS_DEPTH = 0.08;
/** 1 本の柱の灯の数（車両用表 青・黄・赤 + 歩行者用 赤・青 + 車両用裏 青・黄・赤） */
export const LAMPS_PER_POLE = 8;
/** 歩行者用の青の点滅の速さ [Hz] */
const PED_BLINK_HZ = 2;

const POLE_GRAY = new THREE.Color(0x8c8f93);
const HOUSING_GRAY = new THREE.Color(0x3a3d41);

/** 灯の色（点灯・消灯） */
export const LAMP_GREEN = new THREE.Color(0.05, 0.95, 0.75);
export const LAMP_YELLOW = new THREE.Color(1, 0.72, 0.05);
export const LAMP_RED = new THREE.Color(1, 0.12, 0.08);
export const LAMP_OFF = new THREE.Color(0.1, 0.11, 0.12);

/**
 * 柱の各部の直方体（柱・腕・車両用灯器・歩行者用灯器）
 * @param p 柱
 * @returns 直方体
 */
function poleBoxes(p: SignalPole): OrientedBox[] {
  const ax = Math.cos(p.armAngle);
  const ay = Math.sin(p.armAngle);
  const half = VEHICLE_HOUSING.height / 2;
  return [
    { x: p.x, y: p.y, z0: p.z, z1: p.z + SIGNAL_POLE_HEIGHT, angle: 0, length: POLE_WIDTH, width: POLE_WIDTH },
    {
      x: p.x + (ax * p.armLength) / 2,
      y: p.y + (ay * p.armLength) / 2,
      z0: p.z + SIGNAL_ARM_HEIGHT - ARM_WIDTH / 2,
      z1: p.z + SIGNAL_ARM_HEIGHT + ARM_WIDTH / 2,
      angle: p.armAngle,
      length: p.armLength,
      width: ARM_WIDTH,
    },
    {
      x: p.headX,
      y: p.headY,
      z0: p.z + SIGNAL_HEAD_HEIGHT - half,
      z1: p.z + SIGNAL_HEAD_HEIGHT + half,
      angle: p.armAngle,
      length: VEHICLE_HOUSING.length,
      width: VEHICLE_HOUSING.depth,
    },
    {
      x: p.x + ax * PED_HOUSING.offset,
      y: p.y + ay * PED_HOUSING.offset,
      z0: p.z + PED_HEAD_LOW - 0.25,
      z1: p.z + PED_HEAD_HIGH + 0.25,
      angle: p.armAngle + Math.PI / 2,
      length: PED_HOUSING.width,
      width: PED_HOUSING.depth,
    },
  ];
}

/**
 * 柱・腕・灯器の箱の静的メッシュ
 * @param poles 柱
 * @returns メッシュ（柱が無ければ null）
 */
export function buildSignalPoleMesh(poles: readonly SignalPole[]): THREE.Mesh | null {
  if (poles.length === 0) return null;
  const sink: Sink = { pos: [], col: [] };
  for (const p of poles) {
    const [pole, arm, head, ped] = poleBoxes(p);
    pushBox(sink, pole, POLE_GRAY);
    pushBox(sink, arm, POLE_GRAY);
    pushBox(sink, head, HOUSING_GRAY);
    pushBox(sink, ped, HOUSING_GRAY);
  }
  return sinkToMesh(sink, 'trafficSignalPoles');
}

/**
 * 柱の影を落とす物体（柱と、宙に浮いた腕・灯器）
 * @param p 柱
 * @returns 影を落とす物体
 */
export function signalShadowCasters(p: SignalPole): ShadowCaster[] {
  return poleBoxes(p).map((b) => ({
    polygon: boxCorners(b),
    height: b.z1 - p.z,
    ...(b.z0 > p.z + 0.01 ? { baseHeight: b.z0 - p.z } : {}),
  }));
}

/**
 * 灯の位置（ワールド X・Y・高さ）と向き
 * @param p 柱
 * @param lamp 灯の番号（0 青・1 黄・2 赤・3 歩行者の赤・4 歩行者の青）
 * @returns 位置と向き
 */
export function lampPlacement(p: SignalPole, lamp: number): { x: number; y: number; z: number; facing: number } {
  if (lamp < 3 || lamp >= 5) {
    const isBack = lamp >= 5;
    const idx = isBack ? lamp - 5 : lamp;
    // 運転者から見て左から青・黄・赤（裏側は同じ箱の背面に同じ灯火色・反転配置で設置）
    const rx = -Math.sin(p.vehicleHeading);
    const ry = Math.cos(p.vehicleHeading);
    const k = (idx - 1) * VEHICLE_LAMP_SPACING * (isBack ? -1 : 1);
    const facing = isBack ? p.facing + Math.PI : p.facing;
    const fx = Math.cos(facing) * (VEHICLE_HOUSING.depth / 2 + LENS_DEPTH / 2);
    const fy = Math.sin(facing) * (VEHICLE_HOUSING.depth / 2 + LENS_DEPTH / 2);
    return { x: p.headX + rx * k + fx, y: p.headY + ry * k + fy, z: p.z + SIGNAL_HEAD_HEIGHT, facing };
  }
  const ax = Math.cos(p.armAngle);
  const ay = Math.sin(p.armAngle);
  const d = PED_HOUSING.offset + PED_HOUSING.depth / 2 + LENS_DEPTH / 2;
  return {
    x: p.x + ax * d,
    y: p.y + ay * d,
    z: p.z + (lamp === 3 ? PED_HEAD_HIGH : PED_HEAD_LOW),
    facing: p.armAngle,
  };
}

/** 車両用の灯火 → 灯の番号 */
const VEHICLE_LAMP_INDEX = { green: 0, yellow: 1, red: 2 } as const;

/**
 * 灯火の組み合わせの番号（変わったときだけ色を書き換えるため）
 * @param p 柱
 * @param elapsedSec 経過時間 [s]
 * @returns 車両 0〜2 × 歩行者 0〜2（点滅の消えている間は 3）
 */
function lampCode(p: SignalPole, elapsedSec: number): number {
  const v = vehicleLampAt(p.timing, elapsedSec, p.vehicleHeading);
  const ped = pedestrianLampAt(p.timing, elapsedSec, p.roadHeading);
  const vi = VEHICLE_LAMP_INDEX[v];
  let pi = ped === 'stop' ? 2 : 0;
  if (ped === 'blink' && Math.floor(elapsedSec * PED_BLINK_HZ) % 2 === 1) pi = 3;
  return vi * 4 + pi;
}

/** 車両用の灯（0 = 青・1 = 黄・2 = 赤）が点いたときの色 */
const VEHICLE_LAMP_ON: readonly THREE.Color[] = [LAMP_GREEN, LAMP_YELLOW, LAMP_RED];

/**
 * 灯の色（灯火の組み合わせの番号から）
 * @param code 組み合わせ
 * @param lamp 灯の番号
 * @returns 色
 */
export function lampColor(code: number, lamp: number): THREE.Color {
  const vi = Math.floor(code / 4);
  const pi = code % 4;
  if (lamp < VEHICLE_LAMP_ON.length) return vi === lamp ? VEHICLE_LAMP_ON[lamp] : LAMP_OFF;
  if (lamp >= 5) {
    const backIdx = lamp - 5;
    return vi === backIdx ? VEHICLE_LAMP_ON[backIdx] : LAMP_OFF;
  }
  if (lamp === 3) return pi === 2 ? LAMP_RED : LAMP_OFF;
  return pi === 0 ? LAMP_GREEN : LAMP_OFF;
}

/** 灯りの光の板を路面から浮かせる高さ [m] */
const SIGNAL_GLOW_LIFT = 0.07;
/** 1 本の柱の灯りの光の板の数（車両用・歩行者用） */
const GLOWS_PER_POLE = 2;
const GLOW_BLACK = new THREE.Color(0, 0, 0);
let glowTexture: THREE.DataTexture | null = null;

/**
 * 灯りの光の板（全信号機で 1 つのインスタンス描画。加算合成・深度を書かない・霧を掛けない）
 * @param poles 柱
 * @returns インスタンス描画
 */
function createGlowMesh(poles: readonly SignalPole[]): THREE.InstancedMesh {
  glowTexture ??= createFalloffTexture(signalGlowFalloff);
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: glowTexture,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    visible: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, poles.length * GLOWS_PER_POLE));
  mesh.name = 'trafficSignalGlow';
  mesh.count = poles.length * GLOWS_PER_POLE;
  mesh.renderOrder = 6;
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  poles.forEach((p, i) => {
    const y = p.z + SIGNAL_GLOW_LIFT;
    const v = SIGNAL_VEHICLE_GLOW_RADIUS * 2;
    pos.set(
      p.headX + Math.cos(p.facing) * SIGNAL_VEHICLE_GLOW_REACH,
      y,
      p.headY + Math.sin(p.facing) * SIGNAL_VEHICLE_GLOW_REACH,
    );
    mesh.setMatrixAt(i * GLOWS_PER_POLE, m.compose(pos, q, scale.set(v, 1, v)));
    const w = SIGNAL_PED_GLOW_RADIUS * 2;
    pos.set(p.x + Math.cos(p.armAngle) * SIGNAL_PED_GLOW_REACH, y, p.y + Math.sin(p.armAngle) * SIGNAL_PED_GLOW_REACH);
    mesh.setMatrixAt(i * GLOWS_PER_POLE + 1, m.compose(pos, q, scale.set(w, 1, w)));
    mesh.setColorAt(i * GLOWS_PER_POLE, GLOW_BLACK);
    mesh.setColorAt(i * GLOWS_PER_POLE + 1, GLOW_BLACK);
  });
  return mesh;
}

/**
 * 信号機の灯（マップ全体で 1 つの InstancedMesh）と、灯りが照らす路面の光（1 つの InstancedMesh）
 */
export class TrafficSignalLights {
  readonly mesh: THREE.InstancedMesh;
  /** 灯りが照らす路面の光（柱ごとに車両用・歩行者用。§10.12） */
  readonly glowMesh: THREE.InstancedMesh;
  private readonly codes: Int8Array;
  private readonly glowColor = new THREE.Color();

  /**
   * @param poles 柱
   */
  constructor(private readonly poles: readonly SignalPole[]) {
    // レンズは小さく遠景・俯瞰では6角柱で見た目を変えずに三角形数を削減（64→24 tris）
    const geo = new THREE.CylinderGeometry(LENS_SIZE / 2, LENS_SIZE / 2, LENS_DEPTH, 6);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, poles.length * LAMPS_PER_POLE));
    this.mesh.name = 'trafficSignalLamps';
    this.mesh.count = poles.length * LAMPS_PER_POLE;
    this.codes = new Int8Array(poles.length).fill(-1);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    const up = new THREE.Vector3(0, 1, 0);
    poles.forEach((p, i) => {
      for (let lamp = 0; lamp < LAMPS_PER_POLE; lamp++) {
        const l = lampPlacement(p, lamp);
        // ローカル +Z（灯の正面）をワールドの向きへ（ワールド (cos, sin) → Three.js (x, z)）
        q.setFromAxisAngle(up, Math.PI / 2 - l.facing);
        m.compose(pos.set(l.x, l.z, l.y), q, one);
        this.mesh.setMatrixAt(i * LAMPS_PER_POLE + lamp, m);
        this.mesh.setColorAt(i * LAMPS_PER_POLE + lamp, LAMP_OFF);
      }
    });
    this.mesh.frustumCulled = false;
    this.glowMesh = createGlowMesh(poles);
  }

  /**
   * 灯りの光の強さ（灯りの強さ。昼 0 は描かない）
   * @param strength 0〜1
   */
  setGlowStrength(strength: number): void {
    const mat = this.glowMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = strength;
    mat.visible = strength > 0.001;
    this.glowMesh.visible = mat.visible;
  }

  /**
   * 柱の灯りの光の色を、点いている灯の色にする
   * @param i 柱の番号
   * @param code 灯火の組み合わせ
   */
  private writeGlow(i: number, code: number): void {
    const vehicle = lampColor(code, Math.floor(code / 4));
    this.glowMesh.setColorAt(i * GLOWS_PER_POLE, this.glowColor.copy(vehicle).multiplyScalar(SIGNAL_GLOW_GAIN));
    const pi = code % 4;
    let ped = GLOW_BLACK;
    if (pi === 2) ped = LAMP_RED;
    else if (pi === 0) ped = LAMP_GREEN;
    this.glowMesh.setColorAt(i * GLOWS_PER_POLE + 1, this.glowColor.copy(ped).multiplyScalar(SIGNAL_GLOW_GAIN));
  }

  /**
   * 灯火を進める（変わった柱の灯だけ色を書き換える）
   * @param elapsedSec ワールドの経過時間 [s]
   */
  update(elapsedSec: number): void {
    let dirty = false;
    for (let i = 0; i < this.poles.length; i++) {
      const code = lampCode(this.poles[i], elapsedSec);
      if (code === this.codes[i]) continue;
      this.codes[i] = code;
      for (let lamp = 0; lamp < LAMPS_PER_POLE; lamp++) {
        this.mesh.setColorAt(i * LAMPS_PER_POLE + lamp, lampColor(code, lamp));
      }
      this.writeGlow(i, code);
      dirty = true;
    }
    if (!dirty) return;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    if (this.glowMesh.instanceColor) this.glowMesh.instanceColor.needsUpdate = true;
  }

  /** 破棄 */
  dispose(): void {
    for (const m of [this.mesh, this.glowMesh]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      m.dispose();
    }
  }
}
