import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  HEAD_LIGHT_GAIN,
  HEAD_LIGHT_ORIGIN_INSET,
  HEAD_LIGHT_RGB,
  HEADLIGHT_POOL_HALF_WIDTH,
  HEADLIGHT_POOL_LENGTH,
  TAIL_LIGHT_GAIN,
  TAIL_LIGHT_RGB,
  VEHICLE_LIGHT_RANGE,
} from '../src/domain/vfx/nightLights';
import { HEADLIGHT_MODE_LOOK, HIGH_BEAM_FLASH_PERIOD, isHighBeamFlasher } from '../src/domain/vfx/vehicleHeadlights';
import { type LightPoolVehicle, VehicleLightPoolRenderer } from '../src/game-app/engine/lighting/VehicleLightPoolRenderer';

/**
 * 車両
 * @param x X
 * @param y Y
 * @param alive 走れるか
 * @param driverId 運転者（null = 乗っていない）
 * @returns 車両
 */
function car(x: number, y: number, alive = true, driverId: string | null = 'npc'): LightPoolVehicle {
  return {
    x,
    y,
    z: 1,
    angle: 0,
    isAlive: alive,
    spec: { lengthMeters: 4.4, widthMeters: 2.0 },
    driverId,
    honking: false,
    numericId: 1,
  };
}

/** 夜の時刻 */
const NIGHT = 21;

describe('ヘッドライト・テールランプの路面照射（visual_update_daytime_tokyo_spec §10.4）', () => {
  it('前方の扇形と後方の赤い楕円を 2 つのインスタンス描画（2 ドローコール）で、加算合成で描く', () => {
    const r = new VehicleLightPoolRenderer(8);
    expect(r.group.children).toHaveLength(2);
    for (const m of [r.headMesh, r.tailMesh]) {
      const mat = m.material as THREE.MeshBasicMaterial;
      expect(mat.blending).toBe(THREE.AdditiveBlending);
      expect(mat.depthWrite).toBe(false);
      expect(mat.fog).toBe(false);
    }
    expect((r.tailMesh.material as THREE.MeshBasicMaterial).color.r).toBeGreaterThan(
      (r.tailMesh.material as THREE.MeshBasicMaterial).color.g,
    );
    r.dispose();
  });

  it('夕方・夜だけ、注視点の近くの走れる車両に置く（昼・遠い車両・爆発した車両には置かない）', () => {
    const r = new VehicleLightPoolRenderer(8);
    const vehicles = [car(0, 0), car(10, 0), car(VEHICLE_LIGHT_RANGE + 20, 0), car(5, 5, false)];
    r.update(vehicles, 0, 0, 0, NIGHT, 0);
    expect(r.group.visible).toBe(false);
    r.update(vehicles, 0.8, 0, 0, NIGHT, 0);
    expect(r.group.visible).toBe(true);
    // 1 台あたり左右 2 灯配置のため 2 台で 4 インスタンス
    expect(r.headMesh.count).toBe(4);
    expect(r.tailMesh.count).toBe(2);
    expect((r.headMesh.material as THREE.MeshBasicMaterial).opacity).toBeGreaterThan(0);
    // 板は車両の前方（+X）左右のライト位置（±0.6m）から 16m、路面のすぐ上
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    r.headMesh.getMatrixAt(0, m);
    m.decompose(p, q, s);
    expect(p.x).toBeCloseTo(2.2 - HEAD_LIGHT_ORIGIN_INSET + HEADLIGHT_POOL_LENGTH / 2, 6);
    expect(p.z).toBeCloseTo(-0.6, 6);
    expect(p.y).toBeGreaterThan(1);
    expect(p.y).toBeLessThan(1.2);
    expect(s.x).toBeCloseTo(HEADLIGHT_POOL_LENGTH, 6);
    expect(s.z).toBeCloseTo(HEADLIGHT_POOL_HALF_WIDTH * 2 * HEADLIGHT_MODE_LOOK.low.headWidth, 6);
    r.headMesh.getMatrixAt(1, m);
    m.decompose(p, q, s);
    expect(p.z).toBeCloseTo(0.6, 6);
    r.dispose();
  });

  it('色と強さは参考デモの夜の値 × 灯りの強さ（ヘッドライト 1.35・テール 1.25）。不透明度は 1', () => {
    const r = new VehicleLightPoolRenderer(4);
    r.update([car(0, 0)], 0.8, 0, 0, NIGHT, 0);
    const head = r.headMesh.material as THREE.MeshBasicMaterial;
    const tail = r.tailMesh.material as THREE.MeshBasicMaterial;
    expect(head.color.r).toBeCloseTo(HEAD_LIGHT_RGB[0] * HEAD_LIGHT_GAIN * 0.8, 6);
    expect(head.color.b).toBeCloseTo(HEAD_LIGHT_RGB[2] * HEAD_LIGHT_GAIN * 0.8, 6);
    expect(tail.color.r).toBeCloseTo(TAIL_LIGHT_RGB[0] * TAIL_LIGHT_GAIN * 0.8, 6);
    expect(tail.color.g).toBeCloseTo(TAIL_LIGHT_RGB[1] * TAIL_LIGHT_GAIN * 0.8, 6);
    expect(head.opacity).toBe(1);
    expect(HEAD_LIGHT_GAIN).toBeCloseTo(1.35, 12);
    expect(TAIL_LIGHT_GAIN).toBeCloseTo(1.25, 12);
    r.dispose();
  });

  it('上限を超える車両は置かない（インスタンスの数を超えない）', () => {
    const r = new VehicleLightPoolRenderer(2);
    r.update([car(0, 0), car(1, 0), car(2, 0)], 1, 0, 0, NIGHT, 0);
    expect(r.tailMesh.count).toBe(2);
    expect(r.headMesh.count).toBe(4);
    r.dispose();
  });

  it('点灯状態（§10.4）: 運転者のいない車両は灯さず、スモールは前方を狭く短く弱く照らし、ハイビームは前方を 1.6 倍に伸ばし 1.5 倍明るく', () => {
    const r = new VehicleLightPoolRenderer(8);
    const c = new THREE.Color();
    // 乗っていない車両は置かない
    r.update([car(0, 0, true, null)], 1, 0, 0, NIGHT, 0);
    expect(r.headMesh.count).toBe(0);
    expect(r.tailMesh.count).toBe(0);
    // 昼（スモール）: 左右ライト位置から狭く（headWidth = 0.16）短く（headLength = 0.2）弱く（headGain = 0.15）照らす
    r.update([car(0, 0)], 1, 0, 0, 12, 0);
    expect(r.headMesh.count).toBe(2);
    expect(r.tailMesh.count).toBe(1);
    r.headMesh.getColorAt(0, c);
    expect(c.r).toBeCloseTo(HEADLIGHT_MODE_LOOK.small.headGain, 6);
    const smMat = new THREE.Matrix4();
    const smPos = new THREE.Vector3();
    const smQuat = new THREE.Quaternion();
    const smScale = new THREE.Vector3();
    r.headMesh.getMatrixAt(0, smMat);
    smMat.decompose(smPos, smQuat, smScale);
    expect(smScale.x).toBeCloseTo(HEADLIGHT_POOL_LENGTH * HEADLIGHT_MODE_LOOK.small.headLength, 6);
    expect(smScale.z).toBeCloseTo(HEADLIGHT_POOL_HALF_WIDTH * 2 * HEADLIGHT_MODE_LOOK.small.headWidth, 6);
    r.tailMesh.getColorAt(0, c);
    expect(c.r).toBeCloseTo(HEADLIGHT_MODE_LOOK.small.tail, 6);
    // ロービーム
    r.update([car(0, 0)], 1, 0, 0, NIGHT, 0);
    r.headMesh.getColorAt(0, c);
    expect(c.r).toBeCloseTo(1, 6);
    // ハイビーム（パッシング中）
    const flasher = Array.from({ length: 40 }, (_, i) => i).find((i) => isHighBeamFlasher(i)) ?? 0;
    const hb = { ...car(0, 0), honking: true, numericId: flasher };
    r.update([hb], 1, 0, 0, NIGHT, HIGH_BEAM_FLASH_PERIOD * 0.5);
    r.headMesh.getColorAt(0, c);
    expect(c.r).toBeCloseTo(HEADLIGHT_MODE_LOOK.high.headGain, 6);
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    r.headMesh.getMatrixAt(0, m);
    m.decompose(p, q, s);
    const len = HEADLIGHT_POOL_LENGTH * HEADLIGHT_MODE_LOOK.high.headLength;
    expect(s.x).toBeCloseTo(len, 6);
    expect(p.x).toBeCloseTo(2.2 - HEAD_LIGHT_ORIGIN_INSET + len / 2, 6);
    r.dispose();
  });

  it('道路以外の歩道・公園や上り坂でも地面高さと勾配に追従し、極端な段差はクランプする', () => {
    const r = new VehicleLightPoolRenderer(8);
    const v = { ...car(0, 0), z: 0.05 };
    // 道路(+0.05m)から前方の歩道・公園(+0.12m)＋上り坂(+0.08m/m)を照らす想定
    /**
     * テスト用の地面高さ関数
     * @param x X 座標
     * @returns 地面高さ
     */
    const groundAt = (x: number) => (x > 2 ? 0.12 + (x - 2) * 0.08 : 0.05);
    r.update([v], 1, 0, 0, NIGHT, 0, groundAt);

    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    r.headMesh.getMatrixAt(0, m);
    m.decompose(p, q, s);
    // 中心高さが元の車両位置(0.05 + 0.08)より高い前方の地面に持ち上がっていること
    expect(p.y).toBeGreaterThan(0.5);
    // 進行方向(+X)に上向きピッチ角が付いていること
    const euler = new THREE.Euler().setFromQuaternion(q, 'YXZ');
    expect(euler.z).toBeGreaterThan(0.05);

    // 極端な段差（+10mの高架・建物）は誤サンプルせず車両高さ基準を維持する
    r.update([v], 1, 0, 0, NIGHT, 0, () => 10);
    r.headMesh.getMatrixAt(0, m);
    m.decompose(p, q, s);
    expect(p.y).toBeCloseTo(0.05 + 0.08, 6);
    r.dispose();
  });
});
