import { TileType } from '../../../../map/MapData';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState, NpcPedestrian, PickupEntity, PlayerEntity } from '../../WorldTypes';
import type { LaneBounds } from '../BotLaneRouter';
import type { PathPoint } from '../BotPathfinder';
import { isOtherLevel } from '../vehicle/VehicleLevels';

const VEHICLE_LOW_HP_RATIO = 0.25;

/** Bot の移動目標・経路を収めるプレイ可能境界からの内側余白（m。§15-1） */
const BOT_PLAYABLE_MARGIN_METERS = 3.0;

const POLICE_PED_THREAT_DIST = 16.0;

/** 検知済み警官の脅威継続距離（ヒステリシス。§14-2） */
const POLICE_PED_THREAT_RELEASE_DIST = 20.0;

/** 警官検知が途切れても逃走を保持する時間（秒。§14-2） */
const POLICE_THREAT_HOLD_SEC = 1.0;

const POLICE_VEH_THREAT_DIST = 22.0;

const POLICE_PED_ROLES: ReadonlySet<string> = new Set(['cop', 'swat_trooper', 'agent', 'soldier']);

const SHOT_LOS_STEP_METERS = 0.75;

export const SHOT_LOS_RADIUS = 0.2;

/**
 * Bot が周囲を把握する処理（当たり・射線・活動範囲・アイテム・警察の脅威）。
 */
export abstract class BotWorldSense {
  /**
   * 車両が低HP・誘爆中・カーボム作動中など爆発危険状態かを判定する。
   * @param v 対象車両
   * @returns 危険状態なら true
   */
  protected isVehicleDangerous(v: VehicleActor): boolean {
    const lowHp = typeof v.maxHp === 'number' && v.maxHp > 0 && v.hp < v.maxHp * VEHICLE_LOW_HP_RATIO;
    const chainArmed = (v.chainExplosionTimer ?? 0) > 0;
    const bombArmed = (v.bombTimer ?? 0) > 0;
    return lowHp || chainArmed || bombArmed;
  }

  /**
   * @param world ワールド状態インターフェース
   */
  constructor(protected readonly world: IWorldState) {}

  /**
   * 徒歩移動で指定座標が建物・壁または水域により通行不可か判定する。
   * @param x X座標
   * @param y Y座標
   * @param radius 衝突半径
   * @param z 現在Z高度
   * @returns 通行不可なら true
   */
  protected isFootPosBlocked(x: number, y: number, radius: number, z?: number): boolean {
    if (this.world.isPointBlocked(x, y, radius, z)) return true;
    const tile = this.world.getTileAtWorld?.(x, y);
    return tile === TileType.WATER;
  }

  /**
   * 座標が指定矩形境界の内側にあるか判定する。
   * @param x X座標
   * @param y Y座標
   * @param bounds 矩形境界（null なら常に true）
   * @returns 内側なら true
   */
  protected isInsideOptionalBounds(x: number, y: number, bounds: LaneBounds | null): boolean {
    return !bounds || (x >= bounds.minX && x <= bounds.maxX && y >= bounds.minY && y <= bounds.maxY);
  }

  /**
   * 指定車両が搭乗・奪取対象として有効か判定する。
   * @param v 対象車両
   * @param allowNpcOccupied NPC 運転車両の奪取を許可するか
   * @returns 搭乗・奪取可能な場合は true
   */
  protected isVehicleClaimable(v: VehicleActor, allowNpcOccupied: boolean): boolean {
    if (v.driverId === null) return true;
    if (!allowNpcOccupied || v.isPoliceNpc) return false;
    return !this.world.players.has(v.driverId);
  }

  /**
   * 生存中の敵対プレイヤー収集。
   * BOT 自身を除く生存プレイヤーを距離昇順で返す。
   * computeBotInput の探索ロジックを分離して可読性を高めるため切り出している。
   * @param bot 対象BOTプレイヤー
   * @returns 距離順にソートされた他プレイヤー配列
   */
  protected collectAliveOpponents(bot: PlayerEntity): Array<{ player: PlayerEntity; dist: number }> {
    const others: Array<{ player: PlayerEntity; dist: number }> = [];
    for (const other of this.world.players.values()) {
      if (other.id === bot.id || !other.alive) continue;
      others.push({ player: other, dist: Math.hypot(other.x - bot.x, other.y - bot.y) });
    }
    others.sort((a, b) => a.dist - b.dist);
    return others;
  }

  /**
   * 最寄り武器ピックアップ検索。
   * リスポーン済みで利用可能な武器ピックアップの中から最も近いものを返す。
   * 素手BOTの探索処理を分離して認知的複雑度を抑えるため切り出している。
   * @param x BOTのX座標
   * @param y BOTのY座標
   * @returns 最寄りの武器ピックアップ（存在しない場合は null）
   */
  /**
   * 指定種別で利用可能な最寄りピックアップを検索する共通ヘルパー。
   * @param x BOTのX座標
   * @param y BOTのY座標
   * @param kind 検索対象ピックアップ種別
   * @returns 最寄りのピックアップ（存在しない場合は null）
   */
  private findNearestPickupByKind(x: number, y: number, kind: PickupEntity['kind']): PickupEntity | null {
    let nearest: PickupEntity | null = null;
    let bestPickDist = Infinity;
    for (const pk of this.world.pickups) {
      if (pk.kind !== kind || pk.respawnTimer > 0) continue;
      const d = Math.hypot(pk.x - x, pk.y - y);
      if (d < bestPickDist) {
        bestPickDist = d;
        nearest = pk;
      }
    }
    return nearest;
  }

  /**
   * 最寄り武器ピックアップ検索。
   * @param x BOTのX座標
   * @param y BOTのY座標
   * @returns 最寄りの武器ピックアップ（存在しない場合は null）
   */
  protected findNearestWeaponPickup(x: number, y: number): PickupEntity | null {
    return this.findNearestPickupByKind(x, y, 'weapon');
  }

  protected botPoliceLatch = new Map<string, { ped: NpcPedestrian; holdTimer: number; x: number; y: number }>();

  /**
   * 進行方向前方の進路を塞ぐ車両を検出する
   * @param bot 対象BOT
   * @param moveAngle 進行方向角
   * @returns 前方を塞いでいる車両（なければ null）
   */
  protected findBlockingVehicleAhead(bot: PlayerEntity, moveAngle: number): VehicleActor | null {
    const dirX = Math.cos(moveAngle);
    const dirY = Math.sin(moveAngle);
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category === 'train' || isOtherLevel(bot.z, v.z)) continue;
      const dx = v.x - bot.x;
      const dy = v.y - bot.y;
      const forward = dx * dirX + dy * dirY;
      const lateral = Math.abs(-dx * dirY + dy * dirX);
      if (forward > 0.3 && forward < 2.4 && lateral < 2.2) {
        return v;
      }
    }
    return null;
  }

  /**
   * Bot の移動目標・経路を収める矩形（プレイ可能境界から余白 3m を差し引いた範囲）を返す（§15-1）。
   * Bot が運転する車両は境界でクランプされるため、境界外の目標・経路は境界際の停止（スタック）を招く。
   * @returns 境界（境界なしのマップでは null）
   */
  protected getBotBounds(): LaneBounds | null {
    const pb = this.world.map?.playableBounds;
    if (!pb?.hasBorder) return null;
    const m = BOT_PLAYABLE_MARGIN_METERS;
    if (pb.maxX - pb.minX <= m * 2 || pb.maxY - pb.minY <= m * 2) return null;
    return { minX: pb.minX + m, maxX: pb.maxX - m, minY: pb.minY + m, maxY: pb.maxY - m };
  }

  /**
   * 座標を Bot 用の境界の内側へクランプする（境界なしならそのまま。§15-1）。
   * @param x X座標
   * @param y Y座標
   * @returns クランプ後の座標
   */
  protected clampToBotBounds(x: number, y: number): PathPoint {
    const b = this.getBotBounds();
    if (!b) return { x, y };
    return { x: Math.max(b.minX, Math.min(b.maxX, x)), y: Math.max(b.minY, Math.min(b.maxY, y)) };
  }

  /**
   * 武装BOTの追跡・攻撃入力生成。
   * ターゲット選定後、遠距離なら車両乗車、射程内なら射撃を行う入力を返す。
   * computeBotInput の武装戦闘ブランチを分離するため切り出している。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  /**
   * 最寄り回復ピックアップ検索。
   * リスポーン済みで利用可能な回復ピックアップの中から最も近いものを返す。
   * @param x BOTのX座標
   * @param y BOTのY座標
   * @returns 最寄りの回復ピックアップ（存在しない場合は null）
   */
  protected findNearestHealthPickup(x: number, y: number): PickupEntity | null {
    return this.findNearestPickupByKind(x, y, 'health');
  }

  /**
   * 射線上に壁・建物等の遮蔽物がないか簡易ステップ判定で検査する。
   * @param x1 始点X座標
   * @param y1 始点Y座標
   * @param x2 終点X座標
   * @param y2 終点Y座標
   * @param z 判定高度
   * @param radius 射線チェック半径
   * @returns 射線が通る場合は true
   */
  protected hasClearShotLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    z?: number,
    radius = SHOT_LOS_RADIUS,
  ): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.5) return true;
    const steps = Math.max(1, Math.floor(dist / SHOT_LOS_STEP_METERS));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.world.isPointBlocked(x1 + dx * t, y1 + dy * t, radius, z)) {
        return false;
      }
    }
    return true;
  }

  /**
   * 手配中に近傍の警察系歩行 NPC（視線が通る最寄り個体）を新規検知する。
   * @param bot 対象BOTプレイヤー
   * @returns 最寄りの警察脅威個体と距離（なければ null）
   */
  private scanPolicePedThreat(bot: PlayerEntity): { ped: NpcPedestrian; dist: number } | null {
    const peds = this.world.npcManager?.pedestrians;
    if (!peds) return null;
    let best: { ped: NpcPedestrian; dist: number } | null = null;
    let bestDist = POLICE_PED_THREAT_DIST;
    for (const ped of peds) {
      if (!this.isActivePolicePed(ped)) continue;
      const d = Math.hypot(ped.x - bot.x, ped.y - bot.y);
      if (d >= bestDist) continue;
      if (!this.hasClearShotLine(bot.x, bot.y, ped.x, ped.y, bot.z)) continue;
      bestDist = d;
      best = { ped, dist: d };
    }
    return best;
  }

  /**
   * 警察系の行動可能な歩行 NPC か判定する。
   * @param ped 歩行 NPC
   * @returns 脅威対象なら true
   */
  private isActivePolicePed(ped: NpcPedestrian): boolean {
    return ped.alive && !ped.downed && POLICE_PED_ROLES.has(ped.role);
  }

  /**
   * 手配中の警察歩行 NPC 脅威を、検知ヒステリシスと逃走保持付きで返す（§14-2）。
   * 新規検知は 16m・視線必須、検知済み個体は 20m まで視線不要で継続し、途切れても 1.0s は直前位置からの逃走を保持する。
   * 16m 境界で「逃走⇔目標接近」が毎ティック反転し、type1 旋回で停止連打になるのを防ぐため（保持タイマーは tickBotTimers で更新）。
   * @param bot 対象BOTプレイヤー
   * @returns 警察脅威（なければ null）
   */
  protected findNearestPolicePedThreat(bot: PlayerEntity): { x: number; y: number; dist: number } | null {
    if (bot.wantedLevel <= 0) {
      this.botPoliceLatch.delete(bot.id);
      return null;
    }
    const fresh = this.scanPolicePedThreat(bot);
    if (fresh) {
      this.botPoliceLatch.set(bot.id, {
        ped: fresh.ped,
        holdTimer: POLICE_THREAT_HOLD_SEC,
        x: fresh.ped.x,
        y: fresh.ped.y,
      });
      return { x: fresh.ped.x, y: fresh.ped.y, dist: fresh.dist };
    }
    const latch = this.botPoliceLatch.get(bot.id);
    if (!latch) return null;
    const continued = this.continueLatchedPoliceThreat(bot, latch);
    if (continued) return continued;
    if (latch.holdTimer > 0) {
      return { x: latch.x, y: latch.y, dist: Math.hypot(latch.x - bot.x, latch.y - bot.y) };
    }
    this.botPoliceLatch.delete(bot.id);
    return null;
  }

  /**
   * 検知済みの警官が継続距離（20m）以内で行動可能なら、視線を問わず脅威として継続する。
   * @param bot 対象BOTプレイヤー
   * @param latch 検知済み警官の保持状態
   * @param latch.ped 検知済み警官
   * @param latch.x 直近の警官X座標
   * @param latch.y 直近の警官Y座標
   * @returns 継続する脅威（解除なら null）
   */
  private continueLatchedPoliceThreat(
    bot: PlayerEntity,
    latch: { ped: NpcPedestrian; x: number; y: number },
  ): { x: number; y: number; dist: number } | null {
    if (!this.isActivePolicePed(latch.ped)) return null;
    const d = Math.hypot(latch.ped.x - bot.x, latch.ped.y - bot.y);
    if (d >= POLICE_PED_THREAT_RELEASE_DIST) return null;
    latch.x = latch.ped.x;
    latch.y = latch.ped.y;
    return { x: latch.ped.x, y: latch.ped.y, dist: d };
  }

  /**
   * 手配中に近傍で追跡中の警察車両を検索する。
   * @param bot 対象BOTプレイヤー
   * @returns 最寄りの警察車両脅威（なければ null）
   */
  protected findNearestPoliceVehicleThreat(bot: PlayerEntity): VehicleActor | null {
    if (bot.wantedLevel <= 0) return null;
    let best: VehicleActor | null = null;
    let bestDist = POLICE_VEH_THREAT_DIST;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || !v.isPoliceNpc) continue;
      if (v.policeTargetId !== bot.id && !v.sirenActive) continue;
      const d = Math.hypot(v.x - bot.x, v.y - bot.y);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }
}
