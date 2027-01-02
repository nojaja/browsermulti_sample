import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  HEAD_LIGHT_GAIN,
  HEAD_LIGHT_RGB,
  type LightPoolPose,
  TAIL_LIGHT_GAIN,
  TAIL_LIGHT_RGB,
  VEHICLE_LIGHT_RANGE,
} from '../../../src/domain/vfx/nightLights';
import {
  type LightPoolGroundAt,
  type LightPoolVehicle,
  VehicleLightPoolRenderer,
} from '../../../src/game-app/engine/lighting/VehicleLightPoolRenderer';

/** 路面から浮かせる高さ（実装の POOL_LIFT と同じ） */
const LIFT = 0.08;
/** 段差を上回る追加クリアランス（実装の CURVE_SURFACE_CLEARANCE と同じ） */
const CLEARANCE = 0.12;
/** 夜の時刻 */
const NIGHT = 21;

/** 非公開の 1 枚書き込みへアクセスするための型 */
interface PoolWriter {
  write(mesh: THREE.InstancedMesh, i: number, p: LightPoolPose, z: number, groundAt?: LightPoolGroundAt): void;
}

/** 書き込み結果 */
interface WrittenPool {
  /** 長さ方向 8 点の垂直オフセット */
  curve: number[];
  /** sin(pitch)/length と cos(pitch) */
  pitchLen: [number, number];
  /** インスタンス行列 */
  matrix: THREE.Matrix4;
}

/**
 * 照射板 1 枚を書き込み、結果の属性を読み出す
 * @param r 描画
 * @param p 板の配置
 * @param z 車両の基準高さ
 * @param groundAt 地面高さ取得関数
 * @returns 書き込み結果
 */
function writePool(
  r: VehicleLightPoolRenderer,
  p: LightPoolPose,
  z: number,
  groundAt?: LightPoolGroundAt,
): WrittenPool {
  (r as unknown as PoolWriter).write(r.tailMesh, 0, p, z, groundAt);
  const geo = r.tailMesh.geometry;
  const c0 = geo.getAttribute('aCurve0') as THREE.InstancedBufferAttribute;
  const c1 = geo.getAttribute('aCurve1') as THREE.InstancedBufferAttribute;
  const cp = geo.getAttribute('aCurvePitchLen') as THREE.InstancedBufferAttribute;
  const curve = [c0.getX(0), c0.getY(0), c0.getZ(0), c0.getW(0), c1.getX(0), c1.getY(0), c1.getZ(0), c1.getW(0)];
  const matrix = new THREE.Matrix4();
  r.tailMesh.getMatrixAt(0, matrix);
  return { curve, pitchLen: [cp.getX(0), cp.getY(0)], matrix };
}

/** 基準の板（向き 0.6 rad・長さ 10m・幅 4m） */
const POSE: LightPoolPose = { x: 10, y: 20, heading: 0.6, length: 10, width: 4 };
const COS_H = Math.cos(POSE.heading);
const SIN_H = Math.sin(POSE.heading);

/**
 * 板の長さ方向の座標 [m]（中心 0）
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 長さ方向座標
 */
function along(x: number, y: number): number {
  return (x - POSE.x) * COS_H + (y - POSE.y) * SIN_H;
}

/**
 * 板の横方向の座標 [m]（中心 0・左が正）
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 横方向座標
 */
function lateral(x: number, y: number): number {
  return -(x - POSE.x) * SIN_H + (y - POSE.y) * COS_H;
}

/**
 * 長さ方向 k 番目のサンプル点の長さ方向座標（ピッチ 0 のとき）
 * @param k 位置（小数可）
 * @returns 長さ方向座標
 */
function sampleAlong(k: number): number {
  return (-0.5 + k / 7) * POSE.length;
}

/**
 * 照射を置く車両
 * @param x X
 * @param y Y
 * @returns 車両
 */
function car(x: number, y: number): LightPoolVehicle {
  return {
    x,
    y,
    z: 0,
    angle: 0.4,
    isAlive: true,
    spec: { lengthMeters: 4.4, widthMeters: 2.0 },
    driverId: 'npc',
    honking: false,
    numericId: 1,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('照射板メッシュの構成', () => {
  it('板は XZ 平面に寝かせ、カーブ属性・行列・色を動的更新用に確保する', () => {
    const r = new VehicleLightPoolRenderer(3);
    const pos = r.tailMesh.geometry.getAttribute('position');
    expect([pos.getX(0), pos.getY(0), pos.getZ(0)].map((v) => (Math.abs(v) < 1e-9 ? 0 : v))).toEqual([-0.5, 0, -0.5]);
    for (const [m, cap] of [
      [r.headMesh, 6],
      [r.tailMesh, 3],
    ] as const) {
      expect(m.instanceMatrix.count).toBe(cap);
      expect(m.instanceMatrix.usage).toBe(THREE.DynamicDrawUsage);
      expect(m.instanceColor?.usage).toBe(THREE.DynamicDrawUsage);
      expect(Array.from(m.instanceColor?.array ?? [])).toEqual(Array.from({ length: cap * 3 }, () => 1));
      const geo = m.geometry;
      for (const [name, size] of [
        ['aCurve0', 4],
        ['aCurve1', 4],
        ['aCurvePitchLen', 2],
      ] as const) {
        const a = geo.getAttribute(name) as THREE.InstancedBufferAttribute;
        expect(a.array.length).toBe(cap * size);
        expect(a.usage).toBe(THREE.DynamicDrawUsage);
      }
      const mat = m.material as THREE.MeshBasicMaterial;
      expect(mat.transparent).toBe(true);
      expect(mat.polygonOffset).toBe(true);
      expect(mat.polygonOffsetFactor).toBe(-2);
      expect(mat.polygonOffsetUnits).toBe(-2);
      expect(m.frustumCulled).toBe(false);
      expect(m.renderOrder).toBe(6);
      expect(m.count).toBe(0);
    }
    expect(r.headMesh.name).toBe('headlightPools');
    expect(r.tailMesh.name).toBe('tailLightPools');
    expect(r.group.visible).toBe(false);
    r.dispose();
  });

  it('頂点シェーダへ長さ方向カーブと垂直補正を注入する', () => {
    const r = new VehicleLightPoolRenderer(1);
    const mat = r.headMesh.material as THREE.MeshBasicMaterial;
    const shader = { vertexShader: 'A\n#include <common>\nB\n#include <begin_vertex>\nC' } as unknown as Parameters<
      THREE.MeshBasicMaterial['onBeforeCompile']
    >[0];
    mat.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    const vs = shader.vertexShader;
    expect(vs.startsWith('A\n#include <common>\nattribute vec4 aCurve0;\nattribute vec4 aCurve1;')).toBe(true);
    expect(vs).toContain('attribute vec2 aCurvePitchLen;');
    expect(vs).toContain('return aCurve1.w;\n}\nB\n#include <begin_vertex>\nfloat poolOff = samplePoolCurve');
    expect(vs.endsWith('transformed.y += aCurvePitchLen.y * poolOff;\nC')).toBe(true);
    r.dispose();
  });

  it('破棄でジオメトリ・テクスチャ・マテリアルを解放する', () => {
    const r = new VehicleLightPoolRenderer(1);
    const spies = [r.headMesh, r.tailMesh].flatMap((m) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      return [vi.spyOn(m.geometry, 'dispose'), vi.spyOn(mat, 'dispose'), vi.spyOn(mat.map as THREE.Texture, 'dispose')];
    });
    r.dispose();
    for (const s of spies) expect(s).toHaveBeenCalledTimes(1);
  });
});

describe('毎フレームの更新', () => {
  it('強さ 0.001 以下は描かず、色・インスタンス数を触らない', () => {
    const r = new VehicleLightPoolRenderer(4);
    r.update([car(0, 0)], 1, 0, 0, NIGHT, 0);
    const head = r.headMesh.count;
    expect(head).toBeGreaterThan(0);
    const color = (r.headMesh.material as THREE.MeshBasicMaterial).color.clone();
    r.update([], 0.001, 0, 0, NIGHT, 0);
    expect(r.group.visible).toBe(false);
    expect(r.headMesh.count).toBe(head);
    expect((r.headMesh.material as THREE.MeshBasicMaterial).color.equals(color)).toBe(true);
    r.dispose();
  });

  it('強さに応じて色を掛け、行列・色・カーブ属性を送り直す', () => {
    const r = new VehicleLightPoolRenderer(4);
    /**
     * 行列・色・カーブ属性の版
     * @param m インスタンス描画
     * @returns 版の一覧
     */
    const versions = (m: THREE.InstancedMesh): number[] => [
      m.instanceMatrix.version,
      m.instanceColor?.version ?? -1,
      ...['aCurve0', 'aCurve1', 'aCurvePitchLen'].map(
        (n) => (m.geometry.getAttribute(n) as THREE.BufferAttribute).version,
      ),
    ];
    const beforeHead = versions(r.headMesh);
    const beforeTail = versions(r.tailMesh);
    r.update([car(0, 0)], 0.5, 0, 0, NIGHT, 0);
    expect(r.group.visible).toBe(true);
    versions(r.headMesh).forEach((v, i) => expect(v).toBeGreaterThan(beforeHead[i]));
    versions(r.tailMesh).forEach((v, i) => expect(v).toBeGreaterThan(beforeTail[i]));
    const h = HEAD_LIGHT_GAIN * 0.5;
    const t = TAIL_LIGHT_GAIN * 0.5;
    const hc = (r.headMesh.material as THREE.MeshBasicMaterial).color;
    const tc = (r.tailMesh.material as THREE.MeshBasicMaterial).color;
    expect([hc.r, hc.g, hc.b]).toEqual(HEAD_LIGHT_RGB.map((c) => c * h));
    expect([tc.r, tc.g, tc.b]).toEqual(TAIL_LIGHT_RGB.map((c) => c * t));
    r.dispose();
  });

  it('描画距離ちょうどの車両は置き、縦方向に遠い車両は置かない', () => {
    const r = new VehicleLightPoolRenderer(4);
    r.update([car(VEHICLE_LIGHT_RANGE, 0)], 1, 0, 0, NIGHT, 0);
    expect(r.tailMesh.count).toBe(1);
    r.update([car(0, VEHICLE_LIGHT_RANGE * 1.5)], 1, 0, 0, NIGHT, 0);
    expect(r.tailMesh.count).toBe(0);
    r.dispose();
  });
});

describe('地形への追従（高さ・ピッチ・長さ方向カーブ）', () => {
  it('水平な地面では板を向きどおりに回し、全点のオフセットはクリアランス分になる', () => {
    const r = new VehicleLightPoolRenderer(1);
    const w = writePool(r, POSE, 0, () => 0);
    const e = w.matrix.elements;
    const len = Math.hypot(e[0], e[1], e[2]);
    expect(e[0] / len).toBeCloseTo(COS_H, 6);
    expect(e[1] / len).toBeCloseTo(0, 6);
    expect(e[2] / len).toBeCloseTo(SIN_H, 6);
    expect(e[13]).toBeCloseTo(LIFT, 6);
    for (const v of w.curve) expect(v).toBeCloseTo(CLEARANCE, 5);
    expect(w.pitchLen).toEqual([0, 1]);
    r.dispose();
  });

  it('地面関数なしではカーブを 0 に戻す', () => {
    const r = new VehicleLightPoolRenderer(1);
    writePool(r, POSE, 0, () => 0);
    const w = writePool(r, POSE, 0);
    expect(w.curve).toEqual(Array.from({ length: 8 }, () => 0));
    r.dispose();
  });

  it('長さ 0 の板は傾けず、ピッチ補正を 0 にする', () => {
    const r = new VehicleLightPoolRenderer(1);
    const w = writePool(r, { ...POSE, length: 0 }, 0, (_x, _y, ref) => ref + 1);
    expect(w.pitchLen).toEqual([0, 1]);
    r.dispose();
  });

  it('斜面（X・Y 両方向の傾き）に沿ってピッチを付ける', () => {
    const r = new VehicleLightPoolRenderer(1);
    const w = writePool(r, POSE, 0, (x, y) => 0.05 * (x - POSE.x) + 0.1 * (y - POSE.y));
    const pitch = Math.atan(0.05 * COS_H + 0.1 * SIN_H);
    expect(w.pitchLen[0]).toBeCloseTo(Math.sin(pitch) / POSE.length, 7);
    expect(w.pitchLen[1]).toBeCloseTo(Math.cos(pitch), 7);
    expect(w.matrix.elements[13]).toBeCloseTo(LIFT, 6);
    r.dispose();
  });

  it('根元の段差がちょうど上限（8m）なら追従する', () => {
    const r = new VehicleLightPoolRenderer(1);
    const w = writePool(r, POSE, 0, () => 8);
    expect(w.matrix.elements[13]).toBeCloseTo(8 + LIFT, 6);
    r.dispose();
  });

  it('中心の標高差がちょうど許容段差なら採用する', () => {
    const r = new VehicleLightPoolRenderer(1);
    const w = writePool(r, POSE, 0, (x, y) => (along(x, y) < -1 ? 0 : 10));
    expect(w.matrix.elements[13]).toBeCloseTo(10 + LIFT, 6);
    expect(w.pitchLen[0]).toBeCloseTo(Math.sin(Math.atan2(10, 8)) / POSE.length, 7);
    r.dispose();
  });

  it('谷では中心より両端の平均を高さに使う', () => {
    const r = new VehicleLightPoolRenderer(1);
    const w = writePool(r, POSE, 0, (x, y) => Math.abs(along(x, y)) * 0.5);
    expect(w.matrix.elements[13]).toBeCloseTo(2 + LIFT, 6);
    r.dispose();
  });

  it('横方向の 3 点のうち左側の高まりを拾う', () => {
    const r = new VehicleLightPoolRenderer(1);
    const w = writePool(r, POSE, 0, (x, y) => (lateral(x, y) > 1.5 ? 1 : 0));
    for (const v of w.curve) expect(v).toBeCloseTo(1 + CLEARANCE, 5);
    r.dispose();
  });

  it('板の先端の段差は長さに応じた許容段差（長さ×5）まで追従する', () => {
    const r = new VehicleLightPoolRenderer(1);
    const w = writePool(r, POSE, 0, (x, y) => (along(x, y) > sampleAlong(6.9) ? 20 : 0));
    expect(w.curve.map((v) => Number(v.toFixed(4)))).toEqual([0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 0.12, 20.12]);
    r.dispose();
  });

  it('サンプル点の間の細い尾根は両隣の点を持ち上げて越える', () => {
    const r = new VehicleLightPoolRenderer(1);
    const ridge = sampleAlong(2.5);
    const knob = sampleAlong(3);
    const w = writePool(r, POSE, 0, (x, y) => {
      const t = along(x, y);
      if (Math.abs(t - ridge) < 0.05) return 1;
      return Math.abs(t - knob) < 0.05 ? 0.5 : 0;
    });
    // 尾根中点の線高さ 0.08 + (0.12 + 0.62)/2 = 0.45 → 差 1.2 - 0.45 = 0.75 を両隣へ足す
    expect(w.curve.map((v) => Number(v.toFixed(4)))).toEqual([0.12, 0.12, 0.87, 1.37, 0.12, 0.12, 0.12, 0.12]);
    r.dispose();
  });

  it('斜面上の尾根も板の傾きを差し引いて越える', () => {
    const r = new VehicleLightPoolRenderer(1);
    const pitch = Math.atan(0.2);
    const ridge = sampleAlong(2.5) * Math.cos(pitch);
    const w = writePool(r, POSE, 0, (x, y) => {
      const t = along(x, y);
      return 0.2 * t + (Math.abs(t - ridge) < 0.05 ? 1 : 0);
    });
    expect(w.curve.map((v) => Number(v.toFixed(3)))).toEqual([0.12, 0.12, 1.12, 1.12, 0.12, 0.12, 0.12, 0.12]);
    r.dispose();
  });
});
