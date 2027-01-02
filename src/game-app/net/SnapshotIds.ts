import { VEHICLES } from '../game/constants';
import type { VehicleCategory, WeaponId } from '../game/GameTypes';
import type { NpcPedRole } from '../game/npc/NpcTypes';
import type { VehicleActor } from '../game/VehicleActor';
import type { NpcPedestrian, ProjectileEntity } from '../game/WorldTypes';

export const PED_ROLES: NpcPedRole[] = [
  'civilian',
  'mugger',
  'side_by_side_walker',
  'car_thief',
  'paramedic',
  'firefighter',
  'cop',
  'swat_trooper',
  'agent',
  'soldier',
  'hansya_member',
];

/**
 * ID文字列末尾の数値抽出
 * ID文字列の末尾に連続する数字列を数値として抽出する。
 * 正規表現 /(\d+)$/ によるスーパーリニアバックトラッキングを回避し高速化するために実装。
 * @param id 対象のエンティティID文字列
 * @returns 末尾の数値、数字が存在しない場合は null
 */
function extractTrailingNumber(id: string): number | null {
  let start = id.length;
  while (start > 0 && id.charCodeAt(start - 1) >= 48 && id.charCodeAt(start - 1) <= 57) {
    start--;
  }
  return start === id.length ? null : Number(id.slice(start));
}

/**
 * 処理名: 歩行者NPC数値ID取得
 * 処理概要: 歩行者NPCの numericId またはID末尾数値からスナップショット用の数値IDを算出する。
 * 実装理由: 文字列IDを16ビット整数へマッピングしバイナリ通信のデータ量を削減するため。
 * @param ped 歩行者NPCエンティティ
 * @returns 30000番台の数値ID
 */
export function getPedNumericId(ped: NpcPedestrian): number {
  if (typeof ped.numericId === 'number') return ped.numericId;
  const num = extractTrailingNumber(ped.id);
  return num !== null ? 30000 + (num % 29000) : 30000;
}

export const WEAPON_IDS: WeaponId[] = [
  'fist',
  'pistol',
  'dual_pistol',
  'smg',
  'silenced_smg',
  'shotgun',
  'flamethrower',
  'rocket',
  'grenade',
  'molotov',
  'electro_gun',
];

export const VEHICLE_CATEGORIES: VehicleCategory[] = Object.keys(VEHICLES) as VehicleCategory[];

/**
 * 処理名: 車両種別コード判定
 * 処理概要: スナップショットの kind 値が車両エンティティを示す範囲内か判定する。
 * 実装理由: コンパクトカー(1)と拡張車両カテゴリ(10..)を一括で車両として識別するため。
 * @param kind エンティティ種別コード
 * @returns 車両であれば true
 */
export function isVehicleKind(kind: number): boolean {
  return kind === 1 || (kind >= 10 && kind < 10 + VEHICLE_CATEGORIES.length);
}

/**
 * 処理名: 車両カテゴリ復元
 * 処理概要: スナップショットの kind 値から対応する VehicleCategory 文字列を返す。
 * 実装理由: バイナリ化された車両種別をゲスト側の描画・物理カテゴリへ復元するため。
 * @param kind エンティティ種別コード
 * @returns 車両カテゴリ名
 */
export function categoryFromKind(kind: number): VehicleCategory {
  const idx = kind === 1 ? 0 : kind - 10;
  return VEHICLE_CATEGORIES[idx] ?? 'taxi';
}

/**
 * 処理名: 車両数値ID取得
 * 処理概要: 車両の numericId またはID末尾数値から 1000番台の数値IDを算出する。
 * 実装理由: 車両エンティティをバイナリスナップショット上で一意に識別するため。
 * @param v 車両エンティティ
 * @returns 1000番台の数値ID
 */
export function getVehicleNumericId(v: VehicleActor): number {
  if (typeof v.numericId === 'number') return v.numericId;
  const num = extractTrailingNumber(v.id);
  return num !== null ? 1000 + num : 1000;
}

/**
 * 処理名: 弾丸数値ID取得
 * 処理概要: プロジェクタイルのID末尾数値から 20000番台の数値IDを算出する。
 * 実装理由: 弾丸エンティティをバイナリスナップショット上で識別するため。
 * @param prj プロジェクタイルエンティティ
 * @returns 20000番台の数値ID
 */
export function getProjectileNumericId(prj: ProjectileEntity): number {
  const num = extractTrailingNumber(prj.id);
  return num !== null ? 20000 + (num % 40000) : 20000;
}
