import type { PickupEntity, PlayerEntity } from '../../WorldTypes';
const WEAPON_UPGRADE_SEARCH_DIST = 15.0;

const DEFAULT_BULLET_SPEED = 45;

const BULLET_SPEED_BY_WEAPON: Readonly<Record<string, number>> = {
  rocket: 28,
  flamethrower: 16,
};

export const WEAPON_RANK: Readonly<Record<string, number>> = {
  fist: 0,
  pistol: 1,
  dual_pistol: 2,
  smg: 3,
  shotgun: 3,
  flamethrower: 3,
  electro: 3,
  machine_gun: 4,
  rocket: 4,
};

/**
 * 武器の弾速を考慮した偏差射撃（リード照準）角を算出する。
 * @param bot 対象BOTプレイヤー
 * @param target ターゲットプレイヤー
 * @param weaponId 使用武器ID
 * @returns 照準角（rad）
 */
export function computeLeadAimAngle(bot: PlayerEntity, target: PlayerEntity, weaponId: string): number {
  const dx = target.x - bot.x;
  const dy = target.y - bot.y;
  const dist = Math.hypot(dx, dy);
  const speed = BULLET_SPEED_BY_WEAPON[weaponId] ?? DEFAULT_BULLET_SPEED;
  const leadTime = Math.min(0.8, dist / speed);
  const leadX = dx + (target.vx ?? 0) * leadTime;
  const leadY = dy + (target.vy ?? 0) * leadTime;
  return Math.atan2(leadY, leadX);
}

/**
 * 武器ピックアップ候補の優先スコアを算出する（対象外なら null）。
 * @param bot 対象BOTプレイヤー
 * @param pk 評価対象ピックアップ
 * @param currentRank 現在武器のランク
 * @param lowAmmo 弾薬低下中か
 * @returns スコア（対象外は null）
 */
export function scoreWeaponPickup(
  bot: PlayerEntity,
  pk: PickupEntity,
  currentRank: number,
  lowAmmo: boolean,
): number | null {
  if (pk.kind !== 'weapon' || pk.respawnTimer > 0) return null;
  const d = Math.hypot(pk.x - bot.x, pk.y - bot.y);
  if (d > WEAPON_UPGRADE_SEARCH_DIST) return null;
  const pkWeaponId = (pk as { weaponId?: string }).weaponId;
  if (!pkWeaponId) return null;
  const pkRank = WEAPON_RANK[pkWeaponId] ?? 2;
  const minRank = lowAmmo ? currentRank : currentRank + 1;
  if (pkRank < minRank) return null;
  return pkRank * 10 - d;
}
