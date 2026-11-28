import { PlayerInputState } from '../input/InputManager';
import { ExplosionClass } from '../game/constants';

export interface SnapshotEntity {
  numericId: number;
  kind: number; // 0: player, 1 (10..): vehicle, 2: projectile, 3: pedestrian
  x: number;
  y: number;
  z: number;
  angle: number;
  vx: number;
  vy: number;
  flags: number;
}

export interface DecodedSnapshot {
  serverTick: number;
  entities: SnapshotEntity[];
}

const INPUT_PACKET_BYTES = 12;
const SNAPSHOT_HEADER_BYTES = 6;
const SNAPSHOT_ENTITY_BYTES = 12;

/**
 * Client -> Host 入力パケット (12 bytes 固定長)
 * [0..3]: seq (Uint32)
 * [4..5]: moveX (Int16, * 10000)
 * [6..7]: moveY (Int16, * 10000)
 * [8..9]: aimAngle (Int16, [-PI, PI] -> [-32767, 32767])
 * [10..11]: actions (Uint16)
 */
export function encodeInputPacket(input: PlayerInputState): ArrayBuffer {
  const buf = new ArrayBuffer(INPUT_PACKET_BYTES);
  const view = new DataView(buf);
  view.setUint32(0, input.seq >>> 0, true);
  view.setInt16(4, Math.round(Math.max(-1, Math.min(1, input.moveX)) * 10000), true);
  view.setInt16(6, Math.round(Math.max(-1, Math.min(1, input.moveY)) * 10000), true);

  const normAngle = Math.atan2(Math.sin(input.aimAngle), Math.cos(input.aimAngle));
  view.setInt16(8, Math.round((normAngle / Math.PI) * 32767), true);
  view.setUint16(10, input.actions & 0xffff, true);
  return buf;
}

export function decodeInputPacket(buf: ArrayBuffer): PlayerInputState {
  const view = new DataView(buf);
  return {
    seq: view.getUint32(0, true),
    moveX: view.getInt16(4, true) / 10000,
    moveY: view.getInt16(6, true) / 10000,
    aimAngle: (view.getInt16(8, true) / 32767) * Math.PI,
    actions: view.getUint16(10, true),
  };
}

/**
 * Host -> Client スナップショットパケット (ヘッダ 6 bytes + 12 bytes / entity)
 * Header: serverTick (Uint32), count (Uint16)
 * Entity: numericId (Uint16), kind (Uint8), z (Uint8), x (Uint16, 0.1m), y (Uint16, 0.1m),
 *         angle (Uint8, 256step), vx (Int8, 0.5m/s), vy (Int8, 0.5m/s), flags (Uint8)
 */
export function encodeSnapshotPacket(serverTick: number, entities: SnapshotEntity[]): ArrayBuffer {
  const buf = new ArrayBuffer(SNAPSHOT_HEADER_BYTES + entities.length * SNAPSHOT_ENTITY_BYTES);
  const view = new DataView(buf);
  view.setUint32(0, serverTick >>> 0, true);
  view.setUint16(4, entities.length, true);

  let offset = SNAPSHOT_HEADER_BYTES;
  for (const e of entities) {
    view.setUint16(offset, e.numericId & 0xffff, true);
    view.setUint8(offset + 2, e.kind & 0xff);
    view.setUint8(offset + 3, Math.max(0, Math.min(255, Math.round(e.z))));
    view.setUint16(offset + 4, Math.max(0, Math.min(65535, Math.round(e.x * 10))), true);
    view.setUint16(offset + 6, Math.max(0, Math.min(65535, Math.round(e.y * 10))), true);

    const wrapped = ((e.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    view.setUint8(offset + 8, Math.round((wrapped / (Math.PI * 2)) * 255) & 0xff);
    view.setInt8(offset + 9, Math.max(-127, Math.min(127, Math.round(e.vx * 2))));
    view.setInt8(offset + 10, Math.max(-127, Math.min(127, Math.round(e.vy * 2))));
    view.setUint8(offset + 11, e.flags & 0xff);
    offset += SNAPSHOT_ENTITY_BYTES;
  }
  return buf;
}

export function decodeSnapshotPacket(buf: ArrayBuffer): DecodedSnapshot {
  const view = new DataView(buf);
  const serverTick = view.getUint32(0, true);
  const count = view.getUint16(4, true);
  const entities: SnapshotEntity[] = [];

  let offset = SNAPSHOT_HEADER_BYTES;
  for (let i = 0; i < count; i++) {
    entities.push({
      numericId: view.getUint16(offset, true),
      kind: view.getUint8(offset + 2),
      z: view.getUint8(offset + 3),
      x: view.getUint16(offset + 4, true) / 10,
      y: view.getUint16(offset + 6, true) / 10,
      angle: (view.getUint8(offset + 8) / 255) * Math.PI * 2,
      vx: view.getInt8(offset + 9) / 2,
      vy: view.getInt8(offset + 10) / 2,
      flags: view.getUint8(offset + 11),
    });
    offset += SNAPSHOT_ENTITY_BYTES;
  }
  return { serverTick, entities };
}

/**
 * AOI (Area of Interest) カリング: カメラ中心から半径 radiusMeters 以内のエンティティのみ抽出
 */
export function filterEntitiesByAOI(
  entities: SnapshotEntity[],
  centerX: number,
  centerY: number,
  radiusMeters: number
): SnapshotEntity[] {
  const r2 = radiusMeters * radiusMeters;
  return entities.filter((e) => {
    const dx = e.x - centerX;
    const dy = e.y - centerY;
    return dx * dx + dy * dy <= r2;
  });
}

const EXPLOSION_CLASS_LIST: ExplosionClass[] = [
  'EXPLODE_SMALL',
  'EXPLODE_NORMAL',
  'EXPLODE_LARGE',
  'EXPLODE_NO_RING',
];

export interface ExplosionPacketData {
  eventId: number;
  explosionClass: ExplosionClass;
  x: number;
  y: number;
  z: number;
  attackerNumericId: number;
}

/**
 * 仕様 5.1節: 爆発発生パケット (11 bytes 固定長)
 * [0..1]: eventId (Uint16)
 * [2]:    explosionClass (2bit)
 * [3..4]: x (Uint16, 0.1m)
 * [5..6]: y (Uint16, 0.1m)
 * [7..8]: z (Uint16, 0.1m)
 * [9..10]: attackerNumericId (Uint16)
 */
export function encodeExplosionPacket(data: ExplosionPacketData): ArrayBuffer {
  const buf = new ArrayBuffer(11);
  const view = new DataView(buf);
  view.setUint16(0, data.eventId & 0xffff, true);
  const clsIdx = Math.max(0, EXPLOSION_CLASS_LIST.indexOf(data.explosionClass));
  view.setUint8(2, clsIdx & 0x03);
  view.setUint16(3, Math.max(0, Math.min(65535, Math.round(data.x * 10))), true);
  view.setUint16(5, Math.max(0, Math.min(65535, Math.round(data.y * 10))), true);
  view.setUint16(7, Math.max(0, Math.min(65535, Math.round(data.z * 10))), true);
  view.setUint16(9, data.attackerNumericId & 0xffff, true);
  return buf;
}

export function decodeExplosionPacket(buf: ArrayBuffer): ExplosionPacketData {
  const view = new DataView(buf);
  const clsIdx = view.getUint8(2) & 0x03;
  return {
    eventId: view.getUint16(0, true),
    explosionClass: EXPLOSION_CLASS_LIST[clsIdx] ?? 'EXPLODE_NORMAL',
    x: view.getUint16(3, true) / 10,
    y: view.getUint16(5, true) / 10,
    z: view.getUint16(7, true) / 10,
    attackerNumericId: view.getUint16(9, true),
  };
}

export interface DamageNotifyPacketData {
  entityNumericId: number;
  newHp: number;
  damageFlags: number;
  hitDirRad: number;
}

/**
 * 仕様 5.1節: 被弾ヒット・ダメージ確定通知 (6 bytes 固定長)
 */
export function encodeDamageNotifyPacket(data: DamageNotifyPacketData): ArrayBuffer {
  const buf = new ArrayBuffer(6);
  const view = new DataView(buf);
  view.setUint16(0, data.entityNumericId & 0xffff, true);
  view.setUint16(2, Math.max(0, Math.min(65535, Math.round(data.newHp))), true);
  view.setUint8(4, data.damageFlags & 0xff);
  const wrapped = ((data.hitDirRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  view.setUint8(5, Math.round((wrapped / (Math.PI * 2)) * 255) & 0xff);
  return buf;
}

export function decodeDamageNotifyPacket(buf: ArrayBuffer): DamageNotifyPacketData {
  const view = new DataView(buf);
  return {
    entityNumericId: view.getUint16(0, true),
    newHp: view.getUint16(2, true),
    damageFlags: view.getUint8(4),
    hitDirRad: (view.getUint8(5) / 255) * Math.PI * 2,
  };
}

export interface VehicleDamageSyncItem {
  numericId: number;
  engineState: number;
  damageQuadrants: number;
}

/**
 * 仕様 5.1節: 車両損傷段階 (0..5) + 4bit 部位破損マスク同期パケット
 */
export function encodeVehicleStatePacket(items: VehicleDamageSyncItem[]): ArrayBuffer {
  const buf = new ArrayBuffer(2 + items.length * 3);
  const view = new DataView(buf);
  view.setUint16(0, items.length, true);
  let offset = 2;
  for (const item of items) {
    view.setUint16(offset, item.numericId & 0xffff, true);
    const packed = (item.engineState & 0x07) | ((item.damageQuadrants & 0x0f) << 3);
    view.setUint8(offset + 2, packed);
    offset += 3;
  }
  return buf;
}

export function decodeVehicleStatePacket(buf: ArrayBuffer): VehicleDamageSyncItem[] {
  const view = new DataView(buf);
  const count = view.getUint16(0, true);
  const out: VehicleDamageSyncItem[] = [];
  let offset = 2;
  for (let i = 0; i < count; i++) {
    const numericId = view.getUint16(offset, true);
    const packed = view.getUint8(offset + 2);
    out.push({
      numericId,
      engineState: packed & 0x07,
      damageQuadrants: (packed >> 3) & 0x0f,
    });
    offset += 3;
  }
  return out;
}

export interface RadarPositionCoord {
  x: number;
  y: number;
}

/**
 * 仕様 4.3: 方向矢印用の遠距離プレイヤー粗座標配信 (1人あたり 4 bytes: Uint16 x, Uint16 y, 0.1m精度)
 */
export function encodeRadarPositionsPacket(coords: RadarPositionCoord[]): ArrayBuffer {
  const buf = new ArrayBuffer(coords.length * 4);
  const view = new DataView(buf);
  let offset = 0;
  for (const c of coords) {
    view.setUint16(offset, Math.max(0, Math.min(65535, Math.round(c.x * 10))), true);
    view.setUint16(offset + 2, Math.max(0, Math.min(65535, Math.round(c.y * 10))), true);
    offset += 4;
  }
  return buf;
}

export function decodeRadarPositionsPacket(buf: ArrayBuffer): RadarPositionCoord[] {
  const view = new DataView(buf);
  const count = Math.floor(buf.byteLength / 4);
  const out: RadarPositionCoord[] = [];
  let offset = 0;
  for (let i = 0; i < count; i++) {
    out.push({
      x: view.getUint16(offset, true) / 10,
      y: view.getUint16(offset + 2, true) / 10,
    });
    offset += 4;
  }
  return out;
}
