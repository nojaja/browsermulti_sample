import { describe, it, expect } from 'vitest';
import {
  encodeInputPacket,
  decodeInputPacket,
  encodeSnapshotPacket,
  decodeSnapshotPacket,
  filterEntitiesByAOI,
  SnapshotEntity,
} from '../src/net/BinaryProtocol';
import {
  compressSdpPayload,
  decompressSdpPayload,
  buildInviteUrl,
  extractOfferFromHash,
} from '../src/net/ServerlessSignaling';

describe('BinaryProtocol (バイナリ圧縮 & AOI カリング)', () => {
  it('PlayerInputState を固定長バイナリ (12 bytes) で往復変換できる', () => {
    const input = {
      seq: 42,
      moveX: 0.75,
      moveY: -0.5,
      aimAngle: Math.PI / 3,
      actions: 0b001011,
    };
    const buf = encodeInputPacket(input);
    expect(buf.byteLength).toBe(12);

    const decoded = decodeInputPacket(buf);
    expect(decoded.seq).toBe(42);
    expect(decoded.moveX).toBeCloseTo(0.75, 2);
    expect(decoded.moveY).toBeCloseTo(-0.5, 2);
    expect(decoded.aimAngle).toBeCloseTo(Math.PI / 3, 2);
    expect(decoded.actions).toBe(0b001011);
  });

  it('エンティティスナップショットを 1 エンティティあたり 12 bytes で圧縮・復元できる', () => {
    const entities: SnapshotEntity[] = [
      { numericId: 1, kind: 0, x: 120.4, y: 245.8, z: 0, angle: 1.57, vx: 12.0, vy: -4.0, flags: 3 },
      { numericId: 2, kind: 1, x: 300.0, y: 100.2, z: 2, angle: -2.1, vx: 0, vy: 0, flags: 0 },
    ];
    const buf = encodeSnapshotPacket(99, entities);
    // ヘッダ 6 bytes + 2 * 12 bytes = 30 bytes
    expect(buf.byteLength).toBe(30);

    const decoded = decodeSnapshotPacket(buf);
    expect(decoded.serverTick).toBe(99);
    expect(decoded.entities).toHaveLength(2);
    expect(decoded.entities[0].numericId).toBe(1);
    expect(decoded.entities[0].x).toBeCloseTo(120.4, 0);
    expect(decoded.entities[1].z).toBe(2);
  });

  it('AOI カリングは中心座標から半径 R 内のエンティティのみ抽出する', () => {
    const list: SnapshotEntity[] = [
      { numericId: 1, kind: 0, x: 100, y: 100, z: 0, angle: 0, vx: 0, vy: 0, flags: 0 },
      { numericId: 2, kind: 0, x: 115, y: 110, z: 0, angle: 0, vx: 0, vy: 0, flags: 0 },
      { numericId: 3, kind: 0, x: 250, y: 250, z: 0, angle: 0, vx: 0, vy: 0, flags: 0 },
    ];
    const filtered = filterEntitiesByAOI(list, 100, 100, 40);
    expect(filtered.map((e) => e.numericId)).toEqual([1, 2]);
  });
});

describe('ServerlessSignaling (Deflate圧縮 SDP & URL共有)', () => {
  it('SDP JSON を Deflate + Base64URL で圧縮・展開できる', () => {
    const sampleSdp = {
      type: 'offer' as const,
      sdp: 'v=0\r\no=- 12345 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=ice-ufrag:abcd\r\n',
    };
    const token = compressSdpPayload(sampleSdp);
    expect(token).not.toContain('+');
    expect(token).not.toContain('/');
    expect(token).not.toContain('=');

    const restored = decompressSdpPayload(token);
    expect(restored.type).toBe('offer');
    expect(restored.sdp).toBe(sampleSdp.sdp);
  });

  it('招待URLを生成し、ハッシュ文字列から Offer トークンを抽出できる', () => {
    const url = buildInviteUrl('https://example.github.io/game/', 'abc_123-XYZ');
    expect(url).toBe('https://example.github.io/game/#offer=abc_123-XYZ');
    expect(extractOfferFromHash('#offer=abc_123-XYZ')).toBe('abc_123-XYZ');
    expect(extractOfferFromHash('#other=1')).toBeNull();
  });
});
