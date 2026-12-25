import { hash2i } from '../../domain/math/scalar';

/** 色違いの選択に使うハッシュのソルト（番号の並びと色の並びがそろわないようにする） */
const PALETTE_SALT = 0x50a1;

/**
 * アクター ID の文字列から決定論的なハッシュ値を求める（FNV-1a）。
 * @param id エンティティID
 * @returns 32bit 符号なし整数
 */
function hashActorId(id: string): number {
  let hash = 2166136261;
  for (const unit of id.split('')) {
    hash ^= unit.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * アクターの色違いを選ぶための決定論的な値を求める。
 * ゲストとホストでは文字列 ID が異なることがあるため、同期される数値IDを優先し、どの端末でも同じ色にする。
 * @param id エンティティID
 * @param numericId ネットワーク同期用数値ID
 * @returns 0 以上 1 未満の値（色数を掛けて切り捨てるとパレットの列番号になる）
 */
export function computePaletteUnit(id: string, numericId?: number): number {
  return hash2i(numericId ?? hashActorId(id), 0, PALETTE_SALT);
}
