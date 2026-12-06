import { WEAPONS, type WeaponId } from '../game/constants';

export interface ScoreUIState {
  targetScore: number;
  displayScore: number;
}

/**
 * 処理名: スコア表示値ロールアップ更新
 * 処理概要: 目標スコアと表示スコアの差に応じて段階的に表示値を目標値へ近づける。
 * 実装理由: スコア加算時のカウントアップ演出を滑らかに表現するため。
 * @param state スコア表示状態オブジェクト
 * @param dt フレーム経過時間（秒）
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

  /**
   * 処理名: 目標スコア設定
   * 処理概要: 指定プレイヤーの目標スコアを更新する（未登録時は表示値0で初期化する）。
   * 実装理由: ゲーム内スコア変動をロールアップアニメーションへ反映するため。
   * @param playerId 対象プレイヤーID
   * @param targetScore 目標スコア値
   */
  setTargetScore(playerId: string, targetScore: number): void {
    let st = this.states.get(playerId);
    if (!st) {
      st = { targetScore, displayScore: 0 };
      this.states.set(playerId, st);
    } else {
      st.targetScore = targetScore;
    }
  }

  /**
   * 処理名: スコア即時反映
   * 処理概要: 指定プレイヤーの目標スコアと表示スコアを補間なしで即座に一致させる。
   * 実装理由: 試合開始時やリセット時にロールアップ演出をスキップして初期値を設定するため。
   * @param playerId 対象プレイヤーID
   * @param score 設定するスコア値
   */
  snapScore(playerId: string, score: number): void {
    this.states.set(playerId, { targetScore: score, displayScore: score });
  }

  /**
   * 処理名: 表示スコア取得
   * 処理概要: 指定プレイヤーの現在のロールアップ済み表示スコアを返す。
   * 実装理由: HUD描画時に補間途中のスコア値を参照できるようにするため。
   * @param playerId 対象プレイヤーID
   * @returns 現在の表示スコア値
   */
  getDisplayScore(playerId: string): number {
    return this.states.get(playerId)?.displayScore ?? 0;
  }

  /**
   * 処理名: 全プレイヤースコア更新
   * 処理概要: 管理下の全プレイヤーの表示スコアを経過時間に応じて更新する。
   * 実装理由: 毎フレームのHUD更新でロールアップアニメーションを進行させるため。
   * @param dt フレーム経過時間（秒）
   */
  update(dt: number): void {
    for (const st of this.states.values()) {
      updateScoreDisplay(st, dt);
    }
  }
}

/**
 * 処理名: 体力ハート数算出
 * 処理概要: 現在HPと最大HPの比率から表示すべきハートアイコン数（0〜5）を算出する。
 * 実装理由: 残りHPを直感的な5段階のハート表示へ変換するため。
 * @param hp 現在の体力値
 * @param maxHp 最大体力値
 * @returns 表示するハート数（0〜5）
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

export interface HotbarSlotItem {
  slotIndex: number;
  weaponKey: string;
  icon: string;
  label: string;
  ammoText: string;
  selected: boolean;
  isVehicleWeapon: boolean;
}

const WEAPON_ICON_MAP: Record<string, string> = {
  fist: '✊',
  pistol: '🔫',
  dual_pistol: '🔫',
  smg: '🔫',
  silenced_smg: '🔇',
  shotgun: '💥',
  rocket: '🚀',
  flamethrower: '🔥',
  electro: '⚡',
  grenade: '💣',
  molotov: '🍾',
  machine_gun: '⚙️',
  oil_slick: '🛢️',
  mine: '💣',
  car_bomb: '⏱️',
};

/**
 * 処理名: ホットバー武器インベントリ解決
 * 処理概要: プレイヤーの所有武器スロット一覧と乗車中車両の搭載兵器から中央下ホットバー表示用配列を構築する。
 * 実装理由: 所有武器・残弾・選択状態をアイコン付きで一覧表示し、タップ選択に備えるため。
 * @param weapons 所有武器スロット配列
 * @param activeWeaponIndex 現在選択中の武器スロット番号
 * @param vehicle 乗車中の車両情報（徒歩時は null）
 * @param vehicleOnly 乗車中かつ車載武器がある場合に車両装備のみ表示するか（案E用）
 * @returns ホットバー表示用スロット配列
 */
export function resolveHotbarHud(
  weapons: ReadonlyArray<{ id: WeaponId; ammo: number }>,
  activeWeaponIndex: number,
  vehicle: { vehicleWeapon: string | null; vehicleWeaponAmmo: number } | null,
  vehicleOnly = false,
): HotbarSlotItem[] {
  const hasVehicleWeapon = Boolean(vehicle?.vehicleWeapon);
  if (vehicleOnly && hasVehicleWeapon && vehicle) {
    const vw = resolveActiveWeaponHud(weapons[activeWeaponIndex] ?? weapons[0], vehicle);
    return [
      {
        slotIndex: 0,
        weaponKey: vw.weaponKey,
        icon: WEAPON_ICON_MAP[vw.weaponKey] ?? '🔫',
        label: vw.label,
        ammoText: vw.ammoText,
        selected: true,
        isVehicleWeapon: true,
      },
    ];
  }
  const items: HotbarSlotItem[] = weapons.map((slot, idx) => {
    const spec = WEAPONS[slot.id];
    return {
      slotIndex: idx,
      weaponKey: slot.id,
      icon: WEAPON_ICON_MAP[slot.id] ?? '🔫',
      label: spec.name,
      ammoText: Number.isFinite(slot.ammo) ? `${Math.max(0, Math.floor(slot.ammo))}` : '∞',
      selected: !hasVehicleWeapon && idx === activeWeaponIndex,
      isVehicleWeapon: false,
    };
  });

  if (vehicle?.vehicleWeapon) {
    const vw = resolveActiveWeaponHud(weapons[activeWeaponIndex] ?? weapons[0], vehicle);
    items.push({
      slotIndex: items.length,
      weaponKey: vw.weaponKey,
      icon: WEAPON_ICON_MAP[vw.weaponKey] ?? '🔫',
      label: vw.label,
      ammoText: vw.ammoText,
      selected: true,
      isVehicleWeapon: true,
    });
  }
  return items;
}

/**
 * 処理名: アクティブ武器HUD解決
 * 処理概要: 乗車中車両の搭載兵器または徒歩時の装備武器からHUD表示用のラベルと残弾文字列を決定する。
 * 実装理由: 乗降状態に応じた武器表示の自動切替ロジックを純粋関数として管理するため。
 * @param footWeapon 徒歩時の装備武器スロット
 * @param footWeapon.id 武器ID
 * @param footWeapon.ammo 残弾数
 * @param vehicle 乗車中の車両情報（徒歩時は null）
 * @returns HUD表示用の武器情報
 */
export function resolveActiveWeaponHud(
  footWeapon: { id: WeaponId; ammo: number },
  vehicle: { vehicleWeapon: string | null; vehicleWeaponAmmo: number } | null,
): ActiveWeaponHud {
  if (vehicle?.vehicleWeapon) {
    const labelMap: Record<string, string> = {
      machine_gun: 'Vehicle Machine Guns',
      oil_slick: 'Oil Slick',
      mine: 'Vehicle Mine',
      car_bomb: 'Car Bomb',
    };
    return {
      weaponKey: vehicle.vehicleWeapon,
      label: labelMap[vehicle.vehicleWeapon] ?? vehicle.vehicleWeapon,
      ammoText: Number.isFinite(vehicle.vehicleWeaponAmmo)
        ? `${Math.max(0, Math.floor(vehicle.vehicleWeaponAmmo))}`
        : '∞',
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

export type ActiveBuffType = 'armor' | 'double_damage' | 'fast_reload' | 'electro' | 'invuln' | 'invis' | 'hansya';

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
 * 処理名: アクティブバフHUD解決
 * 処理概要: 生存中のプレイヤーに付与されているアーマー・パワーアップ・護衛数をHUD表示項目へ変換する。
 * 実装理由: 現在の強化状態をアイコンと数値で一覧表示し、死亡時は即座に非表示にするため。
 * @param input バフ状態判定用の入力データ
 * @returns 表示対象のバフ項目配列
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
      type: 'hansya',
      label: 'Hansya',
      color: '#a855f7',
      symbol: '👥',
      valueText: `${input.guardCount}`,
    });
  }
  return items;
}

/**
 * 処理名: HUDランキング一覧解決
 * 処理概要: 戦闘員リストを人数上限なしでシャローコピーして返す。
 * 実装理由: 参加人数に関わらず全プレイヤーの順位を左上HUDへ表示するため。
 * @param combatants ソート済みの戦闘員配列
 * @returns 表示用の戦闘員配列コピー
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
 * 処理名: 車両耐久ゲージ状態解決
 * 処理概要: 乗車中車両のHP割合に応じたゲージ幅（%）と色（緑/黄/赤）を算出する。
 * 実装理由: 車両の残り耐久度と爆発の危険度を視覚的に分かりやすく伝えるため。
 * @param vehicle 乗車中の車両（徒歩時は null）
 * @returns 車両HPゲージ表示状態、または非乗車時は null
 */
export function resolveVehicleHealthHud(vehicle: { hp: number; maxHp: number } | null): VehicleHealthHud | null {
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
