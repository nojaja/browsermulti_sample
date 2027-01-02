import { describe, expect, it } from 'vitest';
import {
  decodeDamageNotifyPacket,
  decodeExplosionPacket,
  decodeVehicleStatePacket,
  encodeDamageNotifyPacket,
  encodeExplosionPacket,
  encodeVehicleStatePacket,
} from '../../../../../src/game-app/net/BinaryProtocol';
import { LagCompensationBuffer } from '../../../../../src/game-app/net/LagCompensation';

describe('仕様 第5章: WebRTC マルチプレイ同期・ラグ補償', () => {
  it('5.1 爆発イベントバイナリは 11 bytes 固定長で explosionClass・座標・attackerId を往復復元する', () => {
    const buf = encodeExplosionPacket({
      eventId: 42,
      explosionClass: 'EXPLODE_LARGE',
      x: 123.4,
      y: 256.8,
      z: 1.5,
      attackerNumericId: 7,
    });
    expect(buf.byteLength).toBe(11);

    const decoded = decodeExplosionPacket(buf);
    expect(decoded.eventId).toBe(42);
    expect(decoded.explosionClass).toBe('EXPLODE_LARGE');
    expect(decoded.x).toBeCloseTo(123.4, 1);
    expect(decoded.y).toBeCloseTo(256.8, 1);
    expect(decoded.z).toBeCloseTo(1.5, 1);
    expect(decoded.attackerNumericId).toBe(7);
  });

  it('5.1 ダメージ確定通知と車両損傷段階 (0..5) + 4bit 部位マスクをバイナリ同期できる', () => {
    const dmgBuf = encodeDamageNotifyPacket({
      entityNumericId: 12,
      newHp: 65,
      damageFlags: 0b011, // hit + burn
      hitDirRad: Math.PI / 2,
    });
    const decodedDmg = decodeDamageNotifyPacket(dmgBuf);
    expect(decodedDmg.entityNumericId).toBe(12);
    expect(decodedDmg.newHp).toBe(65);
    expect(decodedDmg.damageFlags).toBe(0b011);
    expect(decodedDmg.hitDirRad).toBeCloseTo(Math.PI / 2, 1);

    const vehBuf = encodeVehicleStatePacket([{ numericId: 1005, engineState: 4, damageQuadrants: 0b1010 }]);
    const decodedVeh = decodeVehicleStatePacket(vehBuf);
    expect(decodedVeh).toHaveLength(1);
    expect(decodedVeh[0].numericId).toBe(1005);
    expect(decodedVeh[0].engineState).toBe(4);
    expect(decodedVeh[0].damageQuadrants).toBe(0b1010);
  });

  it('5.2 ホスト権威ラグ補償は過去 200ms の位置履歴を参照し、射撃時のクライアント視認時刻へ巻き戻して命中判定できる', () => {
    const lagBuf = new LagCompensationBuffer(0.2);

    // ターゲットは t=0.0s に x=10、t=0.1s に x=15、t=0.2s に x=20 へ移動
    lagBuf.recordFrame(0.0, [{ id: 'p2', x: 10, y: 50 }]);
    lagBuf.recordFrame(0.1, [{ id: 'p2', x: 15, y: 50 }]);
    lagBuf.recordFrame(0.2, [{ id: 'p2', x: 20, y: 50 }]);

    // 現在時刻は t=0.2s（p2 は x=20 にいる）だが、クライアントは t=0.05s の補間位置 (x=12.5) を狙って撃った
    const posAtClientTick = lagBuf.getPositionAt('p2', 0.05);
    expect(posAtClientTick).not.toBeNull();
    expect(posAtClientTick!.x).toBeCloseTo(12.5, 1);

    // 200ms より古い履歴 (t < 0.15) は破棄されること -> 最古フレーム t=0.2 (x=20)
    lagBuf.recordFrame(0.35, [{ id: 'p2', x: 25, y: 50 }]);
    const tooOld = lagBuf.getPositionAt('p2', 0.05);
    expect(tooOld!.x).toBeCloseTo(20, 1);
  });
});
