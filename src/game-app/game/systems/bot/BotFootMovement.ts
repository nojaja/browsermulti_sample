import { TileType } from '../../../../map/MapData';
import { InputAction, type PlayerInputState } from '../../../input/InputManager';
import type { IWorldState, PlayerEntity } from '../../WorldTypes';
import type { PathPoint } from '../BotPathfinder';
import type { BotPathFollowing } from './BotPathFollowing';
import type { BotVehicleDriving } from './BotVehicleDriving';
import type { BotWorldSense } from './BotWorldSense';

/** {@link BotFootMovement} がワールドに求めるもの（直接使う項目） */
export type BotFootMovementWorld = Pick<
  IWorldState,
  'controlPreset' | 'getTileAtWorld' | 'getVehicleTopAtPoint' | 'isPointBlocked' | 'map' | 'random'
>;

const AVOID_SIDE_LOCK_SEC = 1.6;

const AVOID_HOLD_SEC = 0.3;

const SHORT_STUCK_ESCAPE_SEC = 1.4;

const STUCK_RADIUS_METERS = 0.8;

const LONG_STUCK_WINDOW_SEC = 6.0;

const LONG_STUCK_RADIUS_METERS = 5.0;

const ROAD_ESCAPE_DURATION_SEC = 3.5;

const ROAD_ESCAPE_SEARCH_RADII: readonly number[] = [6, 12, 18, 26, 36, 48];

const ROAD_ESCAPE_DIRECTIONS = 16;

const ROAM_WAYPOINT_REACH_METERS = 4.0;

const ROAM_MIN_DIST_METERS = 24.0;

const ROAM_MAX_DIST_METERS = 56.0;

const TYPE1_TURN_RATE_RAD_PER_SEC = 4.2;

const TYPE1_STEER_DEADZONE_RAD = 0.06;

const TYPE1_STEER_GAIN = 1.8;

const TYPE1_MOVE_START_ANGLE = Math.PI * 0.48;

const TYPE1_MOVE_STOP_ANGLE = Math.PI * 0.68;

const TYPE1_SLOW_TURN_ANGLE = Math.PI * 0.42;

/** 進路をふさぐ車両を調べる前方の距離 [m]（§17-10） */
const VEHICLE_HOP_PROBE_METERS = [0.9, 1.8] as const;

/** 前方の判定点の半径 [m] */
const VEHICLE_HOP_PROBE_RADIUS = 0.3;

/** 車両の上面が足元よりこれ以上高ければ進路をふさぐとみなす [m] */
const VEHICLE_HOP_MIN_HEIGHT = 0.25;

/** 進路をふさぐ段差・白ガードレールを調べる前方の距離 [m] */
const OBSTACLE_HOP_PROBE_METERS = [0.85, 1.5] as const;

/** 段差・白ガードレール判定点の半径 [m] */
const OBSTACLE_HOP_PROBE_RADIUS = 0.35;

/** ジャンプで越えられるか調べる上空の高さ [m]（最高到達高度 3.24m より低い安全値） */
const OBSTACLE_HOP_CLEAR_HEIGHT_METERS = 2.8;

/**
 * 徒歩の移動（障害物の回避・立ち往生からの脱出・徘徊）。
 */
export class BotFootMovement {
  /**
   * @param world ワールド状態インターフェース
   * @param sense 周囲の把握
   * @param path 経路の追従
   * @param driving 車の運転
   */
  constructor(
    private readonly world: BotFootMovementWorld,
    private readonly sense: BotWorldSense,
    private readonly path: BotPathFollowing,
    private readonly driving: BotVehicleDriving,
  ) {}

  /**
   * 素手BOTの行動入力生成。
   * 近くの脅威からの逃走（近隣車両への乗車を含む）および武器ピックアップ探索を行う。
   * computeBotInput の非武装ブランチを分離して複雑度を低減するため切り出している。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  private botAvoidSide = new Map<string, 1 | -1>();

  botAvoidSideLock = new Map<string, number>();

  private botAvoidHold = new Map<string, { timer: number; angle: number }>();

  private botFootMoving = new Map<string, boolean>();

  private botStuckState = new Map<
    string,
    { x: number; y: number; timer: number; escapeTimer: number; escapeAngle: number }
  >();

  private botAreaStuck = new Map<
    string,
    {
      anchorX: number;
      anchorY: number;
      timer: number;
      escapeTimer: number;
      escapeGoalX: number;
      escapeGoalY: number;
      windowStartX: number;
      windowStartY: number;
      windowTimer: number;
      windowTravel: number;
      prevX: number;
      prevY: number;
    }
  >();

  private botRoamGoal = new Map<string, PathPoint>();

  /**
   * 停滞脱出時に1.4mおよび2.8mの連続クリアランスを確認して最良の脱出方向角を選ぶ。
   * @param bot 対象BOTプレイヤー
   * @param desiredAngle 本来の目標進行角
   * @param side 優先回避側（1 または -1）
   * @returns 選択された脱出方向角
   */
  private pickStuckEscapeAngle(bot: PlayerEntity, desiredAngle: number, side: 1 | -1): number {
    const candidates = [
      desiredAngle + side * Math.PI * 0.5,
      desiredAngle - side * Math.PI * 0.5,
      desiredAngle + side * Math.PI * 0.8,
      desiredAngle + Math.PI,
    ];
    let bestCand: number | null = null;
    let bestScore = -1;
    for (const cand of candidates) {
      if (this.sense.isFootPosBlocked(bot.x + Math.cos(cand) * 1.4, bot.y + Math.sin(cand) * 1.4, 0.5, bot.z)) continue;
      const clear2 = !this.sense.isFootPosBlocked(
        bot.x + Math.cos(cand) * 2.8,
        bot.y + Math.sin(cand) * 2.8,
        0.5,
        bot.z,
      );
      const score = clear2 ? 2 : 1;
      if (score > bestScore) {
        bestScore = score;
        bestCand = cand;
        if (score === 2) break;
      }
    }
    return bestCand ?? desiredAngle + Math.PI;
  }

  /**
   * BOTの移動停滞（ビル間スタック等）を検知し、必要なら脱出方向角を返す
   * @param bot 対象BOT
   * @param dt 経過時間（秒）
   * @param wantsMove 移動中かどうか
   * @param desiredAngle 本来の目標進行角
   * @returns 脱出動作中の場合は脱出角、通常時は null
   */
  updateStuckRecovery(bot: PlayerEntity, dt: number, wantsMove: boolean, desiredAngle: number): number | null {
    let st = this.botStuckState.get(bot.id);
    if (!st) {
      st = { x: bot.x, y: bot.y, timer: 0, escapeTimer: 0, escapeAngle: desiredAngle };
      this.botStuckState.set(bot.id, st);
    }
    if (st.escapeTimer > 0) {
      st.escapeTimer = Math.max(0, st.escapeTimer - dt);
      return st.escapeAngle;
    }
    if (!wantsMove || Math.hypot(bot.x - st.x, bot.y - st.y) >= STUCK_RADIUS_METERS) {
      st.x = bot.x;
      st.y = bot.y;
      st.timer = 0;
      return null;
    }
    st.timer += dt;
    if (st.timer < 0.45) return null;

    st.timer = 0;
    st.escapeTimer = SHORT_STUCK_ESCAPE_SEC;
    this.path.pathCache.delete(bot.id);
    const side = this.botAvoidSide.get(bot.id) ?? 1;
    this.botAvoidSide.set(bot.id, side === 1 ? -1 : 1);
    st.escapeAngle = this.pickStuckEscapeAngle(bot, desiredAngle, side);
    return st.escapeAngle;
  }

  /**
   * 指定半径の円周16点から通行可能な道路タイル座標を1点探す。
   * @param bot 対象BOTプレイヤー
   * @param radius 探索半径（m）
   * @param getTile タイル種別取得関数
   * @returns 道路座標（見つからない場合は null）
   */
  private findRoadPointAtRadius(
    bot: PlayerEntity,
    radius: number,
    getTile: (x: number, y: number) => TileType,
  ): PathPoint | null {
    let fallback: PathPoint | null = null;
    for (let i = 0; i < ROAD_ESCAPE_DIRECTIONS; i++) {
      const angle = (i * Math.PI * 2) / ROAD_ESCAPE_DIRECTIONS;
      const cx = bot.x + Math.cos(angle) * radius;
      const cy = bot.y + Math.sin(angle) * radius;
      if (getTile(cx, cy) !== TileType.ROAD || this.sense.isFootPosBlocked(cx, cy, 0.5, bot.z)) continue;
      if (this.sense.hasClearShotLine(bot.x, bot.y, cx, cy, bot.z)) {
        return { x: cx, y: cy };
      }
      if (!fallback) fallback = { x: cx, y: cy };
    }
    return fallback;
  }

  /**
   * 周辺同心円上で通行可能な最寄りの道路タイル座標を探索する。
   * @param bot 対象BOTプレイヤー
   * @returns 道路座標（見つからない場合は null）
   */
  private findNearestRoadPoint(bot: PlayerEntity): PathPoint | null {
    const getTile = this.world.getTileAtWorld?.bind(this.world);
    if (!getTile) return null;
    for (const radius of ROAD_ESCAPE_SEARCH_RADII) {
      const hit = this.findRoadPointAtRadius(bot, radius, getTile);
      if (hit) return hit;
    }
    return null;
  }

  /**
   * 周囲8方向の中で最も深く障害物のない座標を返す。
   * @param bot 対象BOTプレイヤー
   * @returns 最も開けた方向の到達目標座標
   */
  private findDeepestOpenPoint(bot: PlayerEntity): PathPoint {
    let bestPt: PathPoint = { x: bot.x, y: bot.y };
    let bestClearDist = 0;
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      let clearDist = 0;
      for (let d = 2; d <= 14; d += 2) {
        if (this.sense.isFootPosBlocked(bot.x + Math.cos(angle) * d, bot.y + Math.sin(angle) * d, 0.5, bot.z)) break;
        clearDist = d;
      }
      if (clearDist > bestClearDist) {
        bestClearDist = clearDist;
        bestPt = { x: bot.x + Math.cos(angle) * clearDist, y: bot.y + Math.sin(angle) * clearDist };
      }
    }
    return bestPt;
  }

  /**
   * 路地・袋小路からの脱出目標（最寄り道路タイル、見つからなければ最も深く開けた方向）を探す。
   * @param bot 対象BOTプレイヤー
   * @returns 脱出目標座標
   */
  private findNearestRoadOrOpenPoint(bot: PlayerEntity): PathPoint {
    return this.findNearestRoadPoint(bot) ?? this.findDeepestOpenPoint(bot);
  }

  /**
   * 脱出目標座標までの A* ウェイポイントへ向かう徒歩入力を生成する。
   * @param bot 対象BOTプレイヤー
   * @param goalX 脱出目標X座標
   * @param goalY 脱出目標Y座標
   * @param dt 経過時間（秒）
   * @param allowShortRecovery 短期スタック脱出の介入を許可するか
   * @returns 脱出移動入力
   */
  private buildRoadEscapeInput(
    bot: PlayerEntity,
    goalX: number,
    goalY: number,
    dt: number,
    allowShortRecovery = true,
  ): PlayerInputState {
    if (!allowShortRecovery) {
      const dist = Math.hypot(goalX - bot.x, goalY - bot.y);
      const wp = this.path.resolvePathWaypoint(bot, 'road_escape', goalX, goalY, dist, dt);
      const moveAngle = Math.atan2(wp.y - bot.y, wp.x - bot.x);
      return this.buildFootMoveInput(bot, moveAngle, moveAngle, InputAction.SPRINT, true, false, dt);
    }
    return this.buildPathSprintInput(bot, 'road_escape', goalX, goalY, dt);
  }

  /**
   * 長期滞留ステートを取得（未登録時は初期化）する。
   * @param bot 対象BOTプレイヤー
   * @returns 長期滞留ステート
   */
  private getOrCreateAreaStuckState(bot: PlayerEntity) {
    let st = this.botAreaStuck.get(bot.id);
    if (!st) {
      st = {
        anchorX: bot.x,
        anchorY: bot.y,
        timer: 0,
        escapeTimer: 0,
        escapeGoalX: bot.x,
        escapeGoalY: bot.y,
        windowStartX: bot.x,
        windowStartY: bot.y,
        windowTimer: 0,
        windowTravel: 0,
        prevX: bot.x,
        prevY: bot.y,
      };
      this.botAreaStuck.set(bot.id, st);
    }
    return st;
  }

  /**
   * 中長期のエリア滞留（ビル囲いの路地等での往復ループ）を検知し、道路復帰脱出モードの入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param dt 経過時間（秒）
   * @param wantsMove 移動中かどうか
   * @returns 脱出入力（通常時は null）
   */
  tryUpdateLongStuckEscape(bot: PlayerEntity, dt: number, wantsMove: boolean): PlayerInputState | null {
    const st = this.getOrCreateAreaStuckState(bot);
    if (st.escapeTimer > 0) {
      st.escapeTimer = Math.max(0, st.escapeTimer - dt);
      const reachedRoad = this.world.getTileAtWorld?.(bot.x, bot.y) === TileType.ROAD;
      const reachedGoal = Math.hypot(st.escapeGoalX - bot.x, st.escapeGoalY - bot.y) <= 2.5;
      if (reachedRoad || reachedGoal || st.escapeTimer <= 0) {
        st.escapeTimer = 0;
        st.anchorX = bot.x;
        st.anchorY = bot.y;
        st.timer = 0;
        st.windowStartX = bot.x;
        st.windowStartY = bot.y;
        st.windowTimer = 0;
        st.windowTravel = 0;
        st.prevX = bot.x;
        st.prevY = bot.y;
        return null;
      }
      return this.buildRoadEscapeInput(bot, st.escapeGoalX, st.escapeGoalY, dt, false);
    }
    const oscillating = wantsMove && this.driving.updateOscillationCheck(bot, st, dt);
    if (!oscillating) {
      if (!wantsMove || Math.hypot(bot.x - st.anchorX, bot.y - st.anchorY) >= LONG_STUCK_RADIUS_METERS) {
        st.anchorX = bot.x;
        st.anchorY = bot.y;
        st.timer = 0;
        return null;
      }
      st.timer += dt;
      if (st.timer < LONG_STUCK_WINDOW_SEC) return null;
    }

    const goal = this.findNearestRoadOrOpenPoint(bot);
    st.escapeGoalX = goal.x;
    st.escapeGoalY = goal.y;
    st.escapeTimer = ROAD_ESCAPE_DURATION_SEC;
    st.timer = 0;
    this.path.pathCache.delete(bot.id);
    this.botStuckState.delete(bot.id);
    return this.buildRoadEscapeInput(bot, goal.x, goal.y, dt, false);
  }

  /**
   * 巡回目標をプレイ可能境界の内側（無ければマップ端から 10m 内側）へクランプする（§15-1）。
   * @param x 候補X座標
   * @param y 候補Y座標
   * @returns クランプ後の座標
   */
  private clampRoamGoal(x: number, y: number): PathPoint {
    if (this.sense.getBotBounds()) return this.sense.clampToBotBounds(x, y);
    const mapWidth = this.world.map ? this.world.map.width * this.world.map.tileSize : 0;
    const mapHeight = this.world.map ? this.world.map.height * this.world.map.tileSize : 0;
    if (mapWidth <= 20 || mapHeight <= 20) return { x, y };
    return { x: Math.max(10, Math.min(mapWidth - 10, x)), y: Math.max(10, Math.min(mapHeight - 10, y)) };
  }

  /**
   * 巡回（ローミング）用の決定論的な目標座標を取得・更新する。
   * @param bot 対象BOTプレイヤー
   * @returns 巡回目標座標
   */
  getOrCreateRoamGoal(bot: PlayerEntity): PathPoint {
    const existing = this.botRoamGoal.get(bot.id);
    if (existing && Math.hypot(existing.x - bot.x, existing.y - bot.y) > ROAM_WAYPOINT_REACH_METERS) {
      return existing;
    }
    for (let attempt = 0; attempt < 6; attempt++) {
      const angle = this.world.random.next() * Math.PI * 2;
      const dist = ROAM_MIN_DIST_METERS + this.world.random.next() * (ROAM_MAX_DIST_METERS - ROAM_MIN_DIST_METERS);
      const { x: gx, y: gy } = this.clampRoamGoal(bot.x + Math.cos(angle) * dist, bot.y + Math.sin(angle) * dist);
      if (!this.sense.isFootPosBlocked(gx, gy, 0.6, bot.z)) {
        const pt = { x: gx, y: gy };
        this.botRoamGoal.set(bot.id, pt);
        return pt;
      }
    }
    const fallback = this.findNearestRoadOrOpenPoint(bot);
    this.botRoamGoal.set(bot.id, fallback);
    return fallback;
  }

  /**
   * 指定目標までの A* ウェイポイントへ、停滞脱出判定付きでスプリント移動する入力を生成する。
   * @param bot 対象BOTプレイヤー
   * @param goalId 目標識別子
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param dt 経過時間（秒）
   * @returns 移動入力状態
   */
  buildPathSprintInput(bot: PlayerEntity, goalId: string, goalX: number, goalY: number, dt: number): PlayerInputState {
    const dist = Math.hypot(goalX - bot.x, goalY - bot.y);
    const wp = this.path.resolvePathWaypoint(bot, goalId, goalX, goalY, dist, dt);
    const rawMoveAngle = Math.atan2(wp.y - bot.y, wp.x - bot.x);
    const recovery = this.updateStuckRecovery(bot, dt, true, rawMoveAngle);
    const moveAngle = recovery ?? rawMoveAngle;
    return this.buildFootMoveInput(bot, moveAngle, moveAngle, InputAction.SPRINT, true, Boolean(recovery), dt);
  }

  /**
   * 他プレイヤー不在時の巡回（ローミング）移動入力を生成する。
   * @param bot 対象BOTプレイヤー
   * @param dt 経過時間（秒）
   * @returns 巡回入力状態
   */
  computeRoamInput(bot: PlayerEntity, dt: number): PlayerInputState {
    const goal = this.getOrCreateRoamGoal(bot);
    return this.buildPathSprintInput(bot, 'roam', goal.x, goal.y, dt);
  }

  /**
   * 障害物回避角の保持タイマーを進め、保持中であれば保持角を返す。
   * @param botId BOTのプレイヤーID
   * @param rawAngle 本来の目標進行角
   * @param dt 経過時間（秒）
   * @returns 保持角または本来の目標進行角
   */
  private consumeAvoidHold(botId: string, rawAngle: number, dt: number): number {
    const hold = this.botAvoidHold.get(botId);
    if (!hold) return rawAngle;
    hold.timer -= dt;
    if (hold.timer > 0) return hold.angle;
    this.botAvoidHold.delete(botId);
    return rawAngle;
  }

  /**
   * 優先回避側とロック状態から回避候補オフセット角の一覧を構築する。
   * @param pref 優先回避側（1 または -1）
   * @param locked 回避側ロック中か
   * @returns 候補オフセット角配列（rad）
   */
  private buildAvoidOffsets(pref: 1 | -1, locked: boolean): number[] {
    if (locked) {
      return [
        pref * 0.42 * Math.PI,
        pref * 0.65 * Math.PI,
        pref * 0.85 * Math.PI,
        -pref * 0.42 * Math.PI,
        -pref * 0.65 * Math.PI,
        -pref * 0.85 * Math.PI,
      ];
    }
    return [
      pref * 0.42 * Math.PI,
      -pref * 0.42 * Math.PI,
      pref * 0.65 * Math.PI,
      -pref * 0.65 * Math.PI,
      pref * 0.85 * Math.PI,
      -pref * 0.85 * Math.PI,
    ];
  }

  /**
   * 徒歩進行方向前方の建物・壁を事前検知し、衝突前に左右の空き方向へ回避する。
   * 障害物境界での ON/OFF チャタリングを防ぐため、回避開始後は短時間回避角を保持する。
   * @param bot 対象BOT
   * @param rawAngle 目標進行角
   * @param dt 経過時間（秒）
   * @returns 回避後の進行角
   */
  private steerAroundBuilding(bot: PlayerEntity, rawAngle: number, dt: number): number {
    const frontNear = this.sense.isFootPosBlocked(
      bot.x + Math.cos(rawAngle) * 0.85,
      bot.y + Math.sin(rawAngle) * 0.85,
      0.5,
      bot.z,
    );
    const frontFar = this.sense.isFootPosBlocked(
      bot.x + Math.cos(rawAngle) * 1.4,
      bot.y + Math.sin(rawAngle) * 1.4,
      0.55,
      bot.z,
    );
    if (!frontNear && !frontFar) {
      return this.consumeAvoidHold(bot.id, rawAngle, dt);
    }

    const pref = this.botAvoidSide.get(bot.id) ?? 1;
    const locked = (this.botAvoidSideLock.get(bot.id) ?? 0) > 0;
    const offsets = this.buildAvoidOffsets(pref, locked);
    for (const off of offsets) {
      const cand = rawAngle + off;
      if (this.sense.isFootPosBlocked(bot.x + Math.cos(cand) * 1.3, bot.y + Math.sin(cand) * 1.3, 0.45, bot.z)) {
        continue;
      }
      this.botAvoidSide.set(bot.id, off >= 0 ? 1 : -1);
      this.botAvoidSideLock.set(bot.id, AVOID_SIDE_LOCK_SEC);
      this.botAvoidHold.set(bot.id, { timer: AVOID_HOLD_SEC, angle: cand });
      return cand;
    }
    return rawAngle;
  }

  /**
   * 徒歩 type1 旋回入力（moveX）をデッドゾーンとオーバーシュート防止クランプ付きで算出する。
   * @param diff 目標角との角度差（rad）
   * @param dt 経過時間（秒）
   * @returns クランプ済み旋回入力（-1〜1）
   */
  computeType1MoveX(diff: number, dt: number): number {
    const absDiff = Math.abs(diff);
    if (absDiff < TYPE1_STEER_DEADZONE_RAD) return 0;
    const maxTurn = dt > 0 ? absDiff / (TYPE1_TURN_RATE_RAD_PER_SEC * dt) : 1;
    const mag = Math.min(1, maxTurn, absDiff * TYPE1_STEER_GAIN);
    return diff > 0 ? mag : -mag;
  }

  /**
   * type1 旋回移動の前進入力（moveY）をヒステリシス付きで算出する。
   * @param botId BOTのプレイヤーID
   * @param absDiff 目標角との角度差絶対値（rad）
   * @param canMove 移動可能フラグ
   * @returns 前進スロットル（-1 / -0.45 / 0）
   */
  private computeType1MoveY(botId: string, absDiff: number, canMove: boolean): number {
    const prevMoving = this.botFootMoving.get(botId) ?? false;
    const threshold = prevMoving ? TYPE1_MOVE_STOP_ANGLE : TYPE1_MOVE_START_ANGLE;
    const keepMoving = canMove && absDiff <= threshold;
    this.botFootMoving.set(botId, keepMoving);
    if (!keepMoving) return 0;
    return absDiff > TYPE1_SLOW_TURN_ANGLE ? -0.45 : -1;
  }

  /**
   * 進行角（段差・白ガードレール越え時は回避せず目的地方向を維持）と追加ジャンプアクションを返す。
   * @param bot 対象BOT
   * @param rawMoveAngle 目標進行角
   * @param rawActions 既存のアクションビットマスク
   * @param canMove 移動するか
   * @param skipSteer 建物回避ステアリングをスキップするか
   * @param dt 経過時間（秒）
   * @param allowVehicleHop 進路をふさぐ車両をジャンプで越えてよいか
   * @returns 調整後の進行角とアクションビットマスク
   */
  private resolveFootMoveAngleAndActions(
    bot: PlayerEntity,
    rawMoveAngle: number,
    rawActions: number,
    canMove: boolean,
    skipSteer: boolean,
    dt: number,
    allowVehicleHop: boolean,
  ): { moveAngle: number; actions: number } {
    if (!canMove) return { moveAngle: rawMoveAngle, actions: rawActions };
    const canCheckObstacle = !skipSteer && (rawActions & (InputAction.JUMP_HANDBRAKE | InputAction.ENTER_EXIT)) === 0;
    const jumpableAhead = canCheckObstacle && this.hasJumpableObstacleAhead(bot, rawMoveAngle);
    const moveAngle = skipSteer || jumpableAhead ? rawMoveAngle : this.steerAroundBuilding(bot, rawMoveAngle, dt);
    const obstacleJump = jumpableAhead && !bot.lastJumpPressed ? InputAction.JUMP_HANDBRAKE : 0;
    const vehicleJump = allowVehicleHop ? this.resolveVehicleHopAction(bot, moveAngle, rawActions) : 0;
    return { moveAngle, actions: rawActions | obstacleJump | vehicleJump };
  }

  /**
   * 操作モード (type1 旋回 / casual ダイレクト) に応じた徒歩移動入力を生成する
   * @param bot 対象BOT
   * @param rawMoveAngle 目標進行角
   * @param aimAngle 照準角
   * @param rawActions アクションビットマスク（進路をふさぐ車両があればジャンプを加える）
   * @param canMove 移動するか
   * @param skipSteer 建物回避ステアリングをスキップするか（脱出行動時）
   * @param dt 経過時間（秒）
   * @param allowVehicleHop 進路をふさぐ車両をジャンプで越えてよいか（乗り込む車両の手前では false。§17-10）
   * @returns 生成されたプレイヤー入力状態
   */
  buildFootMoveInput(
    bot: PlayerEntity,
    rawMoveAngle: number,
    aimAngle: number,
    rawActions: number,
    canMove = true,
    skipSteer = false,
    dt = 1 / 60,
    allowVehicleHop = true,
  ): PlayerInputState {
    if (skipSteer) {
      this.botAvoidHold.delete(bot.id);
    }
    const { moveAngle, actions } = this.resolveFootMoveAngleAndActions(
      bot,
      rawMoveAngle,
      rawActions,
      canMove,
      skipSteer,
      dt,
      allowVehicleHop,
    );
    if ((this.world.controlPreset ?? 'type1') === 'type1') {
      const targetAngle = canMove ? moveAngle : aimAngle;
      const diff = Math.atan2(Math.sin(targetAngle - bot.angle), Math.cos(targetAngle - bot.angle));
      const moveX = this.computeType1MoveX(diff, dt);
      const moveY = this.computeType1MoveY(bot.id, Math.abs(diff), canMove);
      return {
        seq: 0,
        moveX,
        moveY,
        aimAngle,
        actions: actions | InputAction.TANK_MODE,
      };
    }
    return {
      seq: 0,
      moveX: canMove ? Math.cos(moveAngle) : 0,
      moveY: canMove ? Math.sin(moveAngle) : 0,
      aimAngle,
      actions,
    };
  }

  /**
   * 進む向きのすぐ先に、ジャンプで越えられる段差や白ガードレールがあるか調べる。
   * 建物・立入禁止の柵などジャンプ到達高度でも遮蔽される壁や水域には跳ばない。
   * @param bot 対象BOTプレイヤー
   * @param moveAngle 目的地方向角 [rad]
   * @returns 跳び越えられる段差・白ガードレールが前方にあり進めないなら true
   */
  private hasJumpableObstacleAhead(bot: PlayerEntity, moveAngle: number): boolean {
    const dirX = Math.cos(moveAngle);
    const dirY = Math.sin(moveAngle);
    const z = bot.z ?? 0;
    return OBSTACLE_HOP_PROBE_METERS.some((d) => {
      const px = bot.x + dirX * d;
      const py = bot.y + dirY * d;
      if (this.world.getTileAtWorld?.(px, py) === TileType.WATER) return false;
      return (
        this.world.isPointBlocked(px, py, OBSTACLE_HOP_PROBE_RADIUS, z) &&
        !this.world.isPointBlocked(px, py, OBSTACLE_HOP_PROBE_RADIUS, z + OBSTACLE_HOP_CLEAR_HEIGHT_METERS)
      );
    });
  }

  /**
   * 進む向きのすぐ先が車両の上ならジャンプで越える（§17-10）。
   * 車体の大きさ・向きを問わないよう、前方の判定点が車両の上面の内側かで調べる。ジャンプは押し始めでだけ跳ぶので、前のティックで押していれば押さない。
   * @param bot 対象BOTプレイヤー
   * @param moveAngle 進む向き [rad]
   * @param actions すでに決まっているアクション（ジャンプ・乗降を含むなら何もしない）
   * @returns 追加するアクション（JUMP_HANDBRAKE または 0）
   */
  private resolveVehicleHopAction(bot: PlayerEntity, moveAngle: number, actions: number): number {
    if (bot.lastJumpPressed || (actions & (InputAction.JUMP_HANDBRAKE | InputAction.ENTER_EXIT)) !== 0) return 0;
    // 車両の上面を引けない簡易ワールド（単体テストのモック等）では判定しない
    if (typeof this.world.getVehicleTopAtPoint !== 'function') return 0;
    const dirX = Math.cos(moveAngle);
    const dirY = Math.sin(moveAngle);
    const blocked = VEHICLE_HOP_PROBE_METERS.some((d) => {
      const top = this.world.getVehicleTopAtPoint(bot.x + dirX * d, bot.y + dirY * d, VEHICLE_HOP_PROBE_RADIUS);
      return top !== null && top > bot.z + VEHICLE_HOP_MIN_HEIGHT;
    });
    return blocked ? InputAction.JUMP_HANDBRAKE : 0;
  }

  /**
   * 指定の向きへ、停滞脱出付きで走って逃げる入力を返す（進む向きと向く向きを同じにする）。
   * @param bot 対象BOTプレイヤー
   * @param awayAngle 逃げる向き [rad]
   * @param dt 経過時間（秒）
   * @returns 入力状態
   */
  buildSprintAwayInput(bot: PlayerEntity, awayAngle: number, dt: number): PlayerInputState {
    const recovery = this.updateStuckRecovery(bot, dt, true, awayAngle);
    const fleeAngle = recovery ?? awayAngle;
    return this.buildFootMoveInput(bot, fleeAngle, fleeAngle, InputAction.SPRINT, true, Boolean(recovery));
  }
}
