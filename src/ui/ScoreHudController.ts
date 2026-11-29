import { WEAPONS, WeaponId } from '../game/constants';

export interface ScoreUIState {
  targetScore: number;
  displayScore: number;
}

/**
 * 仕様 4.2.1: スコア・ロールアップ補間（論理値と表示値の分離）
 * 差が大きいほど速く、残りわずかになったら 1 ずつ刻んで目標値へ追従
 */
export function updateScoreDisplay(state: ScoreUIState, dt: number): void {
  const diff = state.targetScore - state.displayScore;
  if (diff === 0) return;
  const speedFactor = Math.min(1, dt * 12);
  const step = Math.sign(diff) * Math.max(1, Math.ceil(Math.abs(diff) * speedFactor));
  state.displayScore += Math.abs(step) > Math.abs(diff) ? diff : step;
}

/**
 * 全プレイヤーの HUD 表示スコア（ロールアップ状態）を管理するマネージャ
 */
export class ScoreHudManager {
  private readonly states = new Map<string, ScoreUIState>();

  setTargetScore(playerId: string, targetScore: number): void {
    let st = this.states.get(playerId);
    if (!st) {
      st = { targetScore, displayScore: 0 };
      this.states.set(playerId, st);
    } else {
      st.targetScore = targetScore;
    }
  }

  snapScore(playerId: string, score: number): void {
    this.states.set(playerId, { targetScore: score, displayScore: score });
  }

  getDisplayScore(playerId: string): number {
    return this.states.get(playerId)?.displayScore ?? 0;
  }

  update(dt: number): void {
    for (const st of this.states.values()) {
      updateScoreDisplay(st, dt);
    }
  }
}

/**
 * 仕様 3.1: 体力ハート数算出（満タン5個、ダメージで右端から消滅し左詰め維持）
 */
export function computeHeartCount(hp: number, maxHp = 100): number {
  if (hp <= 0 || maxHp <= 0) return 0;
  return Math.max(0, Math.min(5, Math.ceil((hp / maxHp) * 5)));
}

export interface ActiveWeaponHud {
  weaponKey: string;
  label: string;
  ammoText: string;
  isVehicleWeapon: boolean;
}

/**
 * 仕様 3.1: 車両乗降時の武器・残弾自動切替
 */
export function resolveActiveWeaponHud(
  footWeapon: { id: WeaponId; ammo: number },
  vehicle: { vehicleWeapon: string | null; vehicleWeaponAmmo: number } | null
): ActiveWeaponHud {
  if (vehicle && vehicle.vehicleWeapon) {
    const labelMap: Record<string, string> = {
      machine_gun: 'Vehicle Machine Guns',
      oil_slick: 'Oil Slick',
      mine: 'Vehicle Mine',
      car_bomb: 'Car Bomb',
    };
    return {
      weaponKey: vehicle.vehicleWeapon,
      label: labelMap[vehicle.vehicleWeapon] ?? vehicle.vehicleWeapon,
      ammoText: Number.isFinite(vehicle.vehicleWeaponAmmo) ? `${Math.max(0, Math.floor(vehicle.vehicleWeaponAmmo))}` : '∞',
      isVehicleWeapon: true,
    };
  }
  const spec = WEAPONS[footWeapon.id];
  return {
    weaponKey: footWeapon.id,
    label: spec.name,
    ammoText: Number.isFinite(footWeapon.ammo) ? `${Math.max(0, Math.floor(footWeapon.ammo))}` : '∞',
    isVehicleWeapon: false,
  };
}

export type ActiveBuffType =
  | 'armor'
  | 'double_damage'
  | 'fast_reload'
  | 'electro'
  | 'invuln'
  | 'invis'
  | 'gang';

export interface ActiveBuffHudItem {
  type: ActiveBuffType;
  label: string;
  color: string;
  symbol: string;
  valueText?: string;
}

export interface ActiveBuffInput {
  alive: boolean;
  armor: number;
  doubleDamageTimer: number;
  fastReloadTimer: number;
  electroTimer: number;
  invulnTimer: number;
  invisTimer: number;
  guardCount: number;
}

/**
 * 仕様 3.1: アクティブ・パワーアップ＆アーマー列（死亡時は即座にクリア）
 */
export function resolveActiveBuffsHud(input: ActiveBuffInput): ActiveBuffHudItem[] {
  if (!input.alive) return [];
  const items: ActiveBuffHudItem[] = [];
  if (input.armor > 0) {
    items.push({
      type: 'armor',
      label: 'Armor',
      color: '#38bdf8',
      symbol: '🛡',
      valueText: `${Math.round(input.armor)}`,
    });
  }
  if (input.doubleDamageTimer > 0) {
    items.push({
      type: 'double_damage',
      label: 'Double Damage',
      color: '#22c55e',
      symbol: '✚',
    });
  }
  if (input.fastReloadTimer > 0) {
    items.push({
      type: 'fast_reload',
      label: 'Fast Reload',
      color: '#ef4444',
      symbol: '✚',
    });
  }
  if (input.electroTimer > 0) {
    items.push({
      type: 'electro',
      label: 'ElectroFingers',
      color: '#67e8f9',
      symbol: '⚡',
    });
  }
  if (input.invulnTimer > 0) {
    items.push({
      type: 'invuln',
      label: 'Invulnerability',
      color: '#facc15',
      symbol: '★',
    });
  }
  if (input.invisTimer > 0) {
    items.push({
      type: 'invis',
      label: 'Invisibility',
      color: '#cbd5e1',
      symbol: '👻',
    });
  }
  if (input.guardCount > 0) {
    items.push({
      type: 'gang',
      label: 'Gang',
      color: '#a855f7',
      symbol: '👥',
      valueText: `${input.guardCount}`,
    });
  }
  return items;
}

/**
 * 左上HUDのプレイヤー一覧を人数上限なしでそのまま返す
 */
export function resolveHudRankList<T>(combatants: readonly T[]): T[] {
  return [...combatants];
}

export interface VehicleHealthHud {
  hp: number;
  maxHp: number;
  percent: number;
  color: string;
}

/**
 * 車両乗車時のライフゲージバー状態を算出する（非乗車時は null）
 */
export function resolveVehicleHealthHud(
  vehicle: { hp: number; maxHp: number } | null
): VehicleHealthHud | null {
  if (!vehicle) return null;
  const maxHp = Math.max(1, vehicle.maxHp);
  const hp = Math.max(0, Math.min(maxHp, vehicle.hp));
  const percent = (hp / maxHp) * 100;
  let color = '#22c55e';
  if (percent <= 20) {
    color = '#ef4444';
  } else if (percent <= 45) {
    color = '#facc15';
  }
  return { hp, maxHp, percent, color };
}
