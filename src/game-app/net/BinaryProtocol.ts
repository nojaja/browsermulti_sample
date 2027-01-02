import type { ExplosionClass } from '../game/GameTypes';
import type { PlayerInputState } from '../input/InputManager';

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

/** 入力パケット長（末尾 1 バイトは武器スロット番号。shadow_sfx_and_casual_controls.md §3.3） */
const INPUT_PACKET_BYTES = 13;
const SNAPSHOT_HEADER_BYTES = 6;
const SNAPSHOT_ENTITY_BYTES = 12;

/**
 * 処理名: 入力パケットエンコード
 * 処理概要: Client -> Host のプレイヤー入力状態を 13 bytes 固定長のバイナリへ変換する。
 * 実装理由: 高頻度で送信する操作入力の通信帯域を最小限に抑えるため。
 * @param input エンコード対象のプレイヤー入力状態
 * @returns 13バイトの入力パケットバッファ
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
  view.setUint8(12, Math.max(0, Math.min(255, input.weaponSlot ?? 0)));
  return buf;
}

/**
 * 処理名: 入力パケットデコード
 * 処理概要: 13 bytes の入力バイナリパケットをプレイヤー入力状態オブジェクトへ復元する。
 * 実装理由: ホスト側で受信したゲストの操作入力をシミュレーションへ適用するため。
 * @param buf 受信した入力パケットバッファ
 * @returns デコードされたプレイヤー入力状態
 */
export function decodeInputPacket(buf: ArrayBuffer): PlayerInputState {
  const view = new DataView(buf);
  return {
    seq: view.getUint32(0, true),
    moveX: view.getInt16(4, true) / 10000,
    moveY: view.getInt16(6, true) / 10000,
    aimAngle: (view.getInt16(8, true) / 32767) * Math.PI,
    actions: view.getUint16(10, true),
    weaponSlot: view.byteLength > 12 ? view.getUint8(12) : 0,
  };
}

/**
 * 処理名: スナップショットパケットエンコード
 * 処理概要: サーバーティック番号とエンティティ配列をバイナリ形式（ヘッダ6B＋各12B）へ圧縮する。
 * 実装理由: 毎ティック配信するワールド状態の転送量を削減するため。
 * @param serverTick ホスト側の現在ティック番号
 * @param entities 同期対象のエンティティ配列
 * @returns エンコードされたスナップショットバッファ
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
    view.setUint8(offset + 3, Math.max(0, Math.min(255, Math.round(e.z * 4))));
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

/**
 * 処理名: スナップショットパケットデコード
 * 処理概要: 受信したバイナリスナップショットからサーバーティックとエンティティ配列を復元する。
 * 実装理由: ゲスト側の補間バッファへ最新エンティティ状態を投入するため。
 * @param buf 受信したスナップショットバッファ
 * @returns サーバーティックとエンティティ配列
 */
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
      z: view.getUint8(offset + 3) / 4,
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
 * 処理名: AOIエンティティフィルタ
 * 処理概要: 指定座標から指定半径（メートル）以内に存在するエンティティのみを抽出する。
 * 実装理由: 遠方の不要なエンティティ情報を除外しネットワーク帯域を節約するため。
 * @param entities フィルタ対象のエンティティ配列
 * @param centerX 関心領域の中心X座標
 * @param centerY 関心領域の中心Y座標
 * @param radiusMeters 抽出半径（メートル）
 * @returns 関心領域内に含まれるエンティティ配列
 */
export function filterEntitiesByAOI(
  entities: SnapshotEntity[],
  centerX: number,
  centerY: number,
  radiusMeters: number,
): SnapshotEntity[] {
  const r2 = radiusMeters * radiusMeters;
  return entities.filter((e) => {
    const dx = e.x - centerX;
    const dy = e.y - centerY;
    return dx * dx + dy * dy <= r2;
  });
}

const EXPLOSION_CLASS_LIST: ExplosionClass[] = ['EXPLODE_SMALL', 'EXPLODE_NORMAL', 'EXPLODE_LARGE', 'EXPLODE_NO_RING'];

export interface ExplosionPacketData {
  eventId: number;
  explosionClass: ExplosionClass;
  x: number;
  y: number;
  z: number;
  attackerNumericId: number;
}

/**
 * 処理名: 爆発パケットエンコード（未接続。combat_vfx_and_damage.md §5.1 の仕様で、本番の送受信はまだ使わない）
 * 処理概要: 爆発イベント情報を 11 bytes 固定長のバイナリパケットへシリアライズする。
 * 実装理由: 爆発エフェクトと判定結果を低遅延・低帯域で全ゲストへ通知するため。
 * @param data 爆発イベントデータ
 * @returns 11バイトの爆発パケットバッファ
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

/**
 * 処理名: 爆発パケットデコード（未接続。combat_vfx_and_damage.md §5.1 の仕様で、本番の送受信はまだ使わない）
 * 処理概要: 11 bytes の爆発バイナリパケットを爆発イベントデータへ復元する。
 * 実装理由: ゲスト側でホスト発生の爆発エフェクトを正確に再現するため。
 * @param buf 受信した爆発パケットバッファ
 * @returns デコードされた爆発イベントデータ
 */
export function decodeExplosionPacket(buf: ArrayBuffer): ExplosionPacketData {
  const view = new DataView(buf);
  const clsIdx = view.getUint8(2) & 0x03;
  return {
    eventId: view.getUint16(0, true),
    // clsIdx は & 0x03 で 0..3 に収まり、4 種の一覧から必ず引ける
    explosionClass: EXPLOSION_CLASS_LIST[clsIdx],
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
 * 処理名: 被弾通知パケットエンコード（未接続。combat_vfx_and_damage.md §5.1 の仕様で、本番の送受信はまだ使わない）
 * 処理概要: 被弾エンティティID・残HP・フラグ・被弾方向を 6 bytes バイナリへ変換する。
 * 実装理由: ホスト権威のダメージ確定結果を軽量に通知するため。
 * @param data 被弾通知データ
 * @returns 6バイトの被弾通知パケットバッファ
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

/**
 * 処理名: 被弾通知パケットデコード（未接続。combat_vfx_and_damage.md §5.1 の仕様で、本番の送受信はまだ使わない）
 * 処理概要: 6 bytes の被弾通知パケットを構造化データへ復元する。
 * 実装理由: ゲスト側で被弾エフェクトやHP表示を更新するため。
 * @param buf 受信した被弾通知パケットバッファ
 * @returns デコードされた被弾通知データ
 */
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
 * 処理名: 車両損傷パケットエンコード（未接続。combat_vfx_and_damage.md §5.1 の仕様で、本番の送受信はまだ使わない）
 * 処理概要: 車両のエンジン状態と部位破損マスクを1台あたり3バイトでパッキングする。
 * 実装理由: 車両の見た目・煙・炎上状態を効率よく同期するため。
 * @param items 同期対象の車両損傷状態配列
 * @returns エンコードされた車両損傷パケットバッファ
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

/**
 * 処理名: 車両損傷パケットデコード（未接続。combat_vfx_and_damage.md §5.1 の仕様で、本番の送受信はまだ使わない）
 * 処理概要: 車両損傷バイナリパケットから各車両のエンジン状態と部位破損マスクを復元する。
 * 実装理由: ゲスト側の車両描画に破損表現を反映するため。
 * @param buf 受信した車両損傷パケットバッファ
 * @returns デコードされた車両損傷状態配列
 */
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
 * 処理名: レーダー座標パケットエンコード
 * 処理概要: 遠距離プレイヤーの粗座標を1人あたり 4 bytes（0.1m精度）へ圧縮する。
 * 実装理由: AOI外のプレイヤー位置をミニマップ/方向矢印向けに低コストで配信するため。
 * @param coords プレイヤー座標配列
 * @returns エンコードされたレーダー座標パケットバッファ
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

/**
 * 処理名: レーダー座標パケットデコード
 * 処理概要: 受信したバイナリから遠距離プレイヤーの粗座標配列を復元する。
 * 実装理由: ゲスト側HUDの方向インジケータ表示を更新するため。
 * @param buf 受信したレーダー座標パケットバッファ
 * @returns 復元されたプレイヤー座標配列
 */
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
