import { describe, expect, it } from 'vitest';
import { InputAction } from '../../../src/game-app/input/InputManager';
import {
  decodeDamageNotifyPacket,
  decodeInputPacket,
  decodeSnapshotPacket,
  decodeVehicleStatePacket,
  encodeDamageNotifyPacket,
  encodeInputPacket,
  encodeSnapshotPacket,
  encodeVehicleStatePacket,
  filterEntitiesByAOI,
  type SnapshotEntity,
} from '../../../src/game-app/net/BinaryProtocol';

/** 角度 1 バイト量子化の 1 段（2π / 255）。 */
const ANGLE_STEP = (Math.PI * 2) / 255;

/**
 * 既定値で埋めたスナップショットエンティティを作る。
 * 検証したい項目だけを上書きして境界値テストを簡潔に書くために定義。
 * @param overrides 上書きする項目
 * @returns スナップショットエンティティ
 */
function entity(overrides: Partial<SnapshotEntity>): SnapshotEntity {
  return { numericId: 1, kind: 0, x: 0, y: 0, z: 0, angle: 0, vx: 0, vy: 0, flags: 0, ...overrides };
}

/**
 * エンティティ 1 件をスナップショットとして往復変換する。
 * 量子化・範囲制限の結果を 1 項目ずつ検証するために定義。
 * @param e 変換するエンティティ
 * @returns 復元されたエンティティ
 */
function roundTripEntity(e: SnapshotEntity): SnapshotEntity {
  return decodeSnapshotPacket(encodeSnapshotPacket(1, [e])).entities[0];
}

describe('BinaryProtocol 入力パケットの境界値', () => {
  it('入力パケットは 13 バイトで weaponSlot を運ぶ（shadow_sfx_and_casual_controls_spec §3.3）', () => {
    const buf = encodeInputPacket({
      seq: 9,
      moveX: 0.5,
      moveY: -1,
      aimAngle: 1,
      actions: InputAction.MOUSE_AIM,
      weaponSlot: 10,
    });
    expect(buf.byteLength).toBe(13);
    const d = decodeInputPacket(buf);
    expect(d.weaponSlot).toBe(10);
    expect(d.actions & InputAction.MOUSE_AIM).toBeTruthy();
  });

  it('seq はリトルエンディアンの 32bit で書かれる', () => {
    const buf = encodeInputPacket({ seq: 0x12345678, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    expect([...new Uint8Array(buf, 0, 4)]).toEqual([0x78, 0x56, 0x34, 0x12]);
    expect(decodeInputPacket(buf).seq).toBe(0x12345678);
  });

  it('移動量は -1..1 に制限し 1/10000 精度で運ぶ', () => {
    const over = decodeInputPacket(encodeInputPacket({ seq: 1, moveX: 3, moveY: -4, aimAngle: 0, actions: 0 }));
    expect(over.moveX).toBe(1);
    expect(over.moveY).toBe(-1);
    const under = decodeInputPacket(encodeInputPacket({ seq: 1, moveX: -2, moveY: 2, aimAngle: 0, actions: 0 }));
    expect(under.moveX).toBe(-1);
    expect(under.moveY).toBe(1);
    const inside = decodeInputPacket(
      encodeInputPacket({ seq: 1, moveX: 0.1234, moveY: -0.4321, aimAngle: 0, actions: 0 }),
    );
    expect(inside.moveX).toBeCloseTo(0.1234, 6);
    expect(inside.moveY).toBeCloseTo(-0.4321, 6);
  });

  it('武器スロットは 0..255 に制限し、未指定は 0', () => {
    const base = { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 };
    expect(decodeInputPacket(encodeInputPacket({ ...base, weaponSlot: 300 })).weaponSlot).toBe(255);
    expect(decodeInputPacket(encodeInputPacket({ ...base, weaponSlot: -5 })).weaponSlot).toBe(0);
    expect(decodeInputPacket(encodeInputPacket({ ...base, weaponSlot: 7 })).weaponSlot).toBe(7);
    expect(decodeInputPacket(encodeInputPacket(base)).weaponSlot).toBe(0);
  });

  it('武器スロットを持たない旧 12 バイトのパケットは weaponSlot 0 として読む', () => {
    const full = encodeInputPacket({ seq: 3, moveX: 0.5, moveY: 0, aimAngle: 0, actions: 2, weaponSlot: 9 });
    const legacy = decodeInputPacket(full.slice(0, 12));
    expect(legacy.weaponSlot).toBe(0);
    expect(legacy.seq).toBe(3);
    expect(legacy.actions).toBe(2);
  });
});

describe('BinaryProtocol スナップショットの量子化', () => {
  it('向きは 0..2π に折り返して 1 バイトへ量子化する', () => {
    expect(roundTripEntity(entity({ angle: 1 })).angle).toBeCloseTo(Math.round(255 / (Math.PI * 2)) * ANGLE_STEP, 10);
    expect(roundTripEntity(entity({ angle: -Math.PI / 2 })).angle).toBeCloseTo(191 * ANGLE_STEP, 10);
    expect(roundTripEntity(entity({ angle: Math.PI * 2.5 })).angle).toBeCloseTo(64 * ANGLE_STEP, 10);
    expect(roundTripEntity(entity({ angle: Math.PI })).angle).toBeCloseTo(128 * ANGLE_STEP, 10);
  });

  it('向きの生バイトは折り返した角度の 255 分率', () => {
    const buf = encodeSnapshotPacket(1, [entity({ angle: -Math.PI / 2 })]);
    expect(new DataView(buf).getUint8(6 + 8)).toBe(191);
  });

  it('速度は 0.5m/s 精度で -63.5..63.5 に制限する', () => {
    const fast = roundTripEntity(entity({ vx: 100, vy: -100 }));
    expect(fast.vx).toBe(63.5);
    expect(fast.vy).toBe(-63.5);
    const slow = roundTripEntity(entity({ vx: -4, vy: 3 }));
    expect(slow.vx).toBe(-4);
    expect(slow.vy).toBe(3);
    const reverse = roundTripEntity(entity({ vx: 100, vy: 100 }));
    expect(reverse.vy).toBe(63.5);
    const backward = roundTripEntity(entity({ vx: -100, vy: -100 }));
    expect(backward.vx).toBe(-63.5);
  });
});

describe('BinaryProtocol AOI・被弾通知・車両損傷', () => {
  it('AOI 半径ちょうどの距離のエンティティは含める', () => {
    const list = [entity({ numericId: 1, x: 3, y: 4 }), entity({ numericId: 2, x: 3, y: 4.01 })];
    expect(filterEntitiesByAOI(list, 0, 0, 5).map((e) => e.numericId)).toEqual([1]);
  });

  it('被弾方向は負の角度も 0..2π に折り返す', () => {
    const buf = encodeDamageNotifyPacket({ entityNumericId: 1, newHp: 10, damageFlags: 0, hitDirRad: -Math.PI / 2 });
    expect(new DataView(buf).getUint8(5)).toBe(191);
    expect(decodeDamageNotifyPacket(buf).hitDirRad).toBeCloseTo(191 * ANGLE_STEP, 10);
  });

  it('車両損傷は複数台を 3 バイトずつ順に運ぶ', () => {
    const items = [
      { numericId: 10, engineState: 1, damageQuadrants: 0b0001 },
      { numericId: 20, engineState: 3, damageQuadrants: 0b0110 },
      { numericId: 30, engineState: 5, damageQuadrants: 0b1111 },
    ];
    const buf = encodeVehicleStatePacket(items);
    expect(buf.byteLength).toBe(2 + 3 * 3);
    expect(decodeVehicleStatePacket(buf)).toEqual(items);
  });
});
