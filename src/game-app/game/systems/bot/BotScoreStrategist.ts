import { TileType } from '../../../../map/MapData';
import type { IWorldState, PlayerEntity } from '../../WorldTypes';
import {
  attackResponseGoal,
  type BotGoal,
  evaluateFlee,
  evaluateHunt,
  evaluateRunOver,
  type GoalStatus,
  isAhead,
  pickRunOverTarget,
  pushGoal,
  RUN_OVER_RULES,
  type RunOverCandidate,
  topGoal,
} from './BotGoalStack';
import {
  type BotPersonality,
  createBotPersonality,
  decideScoreStrategy,
  type ScoreStrategyDecision,
  type ScoreStrategyInput,
  shouldInterruptMissionForHunt,
} from './BotScoreStrategy';

/** {@link BotScoreStrategist} がワールドに求めるもの（直接使う項目） */
export type BotScoreStrategistWorld = Pick<
  IWorldState,
  'elapsedSec' | 'getTileAtWorld' | 'isPointBlocked' | 'players' | 'random' | 'rules' | 'vehicles'
>;

/** 先頭の目的に従った行動（default は目的を保留して従来の交戦） */
export type BotGoalDecision =
  | { kind: 'default' }
  | { kind: 'mission' }
  | { kind: 'hunt'; targetId: string }
  | { kind: 'run_over'; targetId: string }
  | { kind: 'retaliate'; targetId: string }
  | { kind: 'flee'; targetId: string };

/** 狙われているときの交戦・フリー行動の判断より優先する目的（攻撃されたときの反撃・逃走と、轢き殺し） */
const FIRST_PRIORITY_KINDS: ReadonlySet<BotGoal['kind']> = new Set(['run_over', 'retaliate', 'flee']);

/** 標準の交戦（スコア戦以外・狙われているとき） */
const DEFAULT_DECISION: BotGoalDecision = { kind: 'default' };

/** 相手の位置に車で入れるか調べる半径 [m] */
const DRIVABLE_PROBE_RADIUS = 1.0;

/** 相手（距離付き） */
type Opponents = ReadonlyArray<{ player: PlayerEntity; dist: number }>;

/** Bot の目標の表示用情報（隠しモードの参照モード F4 表示。replay_and_free_camera.md §5.2） */
export interface BotGoalDebugInfo {
  /** 直近の判断 */
  decision: BotGoalDecision;
  /** 判断した時刻（world.elapsedSec）[秒] */
  decidedAtSec: number;
  /** 目的スタックの写し（末尾が先頭） */
  goals: readonly BotGoal[];
  /** 経路探索の目標 ID（無ければ null） */
  pathTargetId: string | null;
}

/** Bot ごとの目的スタックの状態 */
interface GoalState {
  /** 目的（末尾が先頭） */
  goals: BotGoal[];
  /** 次に判断を見直すまでの秒数 */
  timer: number;
  /** 轢き殺しに失敗した相手と、狙い直せるまでの秒数 */
  runOverCooldown: Map<string, number>;
  /** 処理済みの被弾回数（PlayerEntity.attackedSeq） */
  seenAttackSeq: number;
  /** 直近の判断（まだ判断していなければ null） */
  lastDecision: BotGoalDecision | null;
  /** 直近の判断の時刻 [秒] */
  lastDecisionAtSec: number;
}

/**
 * スコア戦（Points Game）の Bot の目的スタックを管理する（game_rules_and_master_data §5.2 4.）。
 * フリー行動（スタックが空）のときと判断の見直し時刻に目的を決めて積み、完了・失敗した目的を取り除いて下の目的に戻る。
 * 乗車中に進行方向へ徒歩の相手がいれば轢き殺しを積む。狙われている間は目的を保留して従来の交戦に任せる。
 */
export class BotScoreStrategist {
  private readonly personalities = new Map<string, BotPersonality>();
  private readonly states = new Map<string, GoalState>();

  /**
   * スコア戦の目的スタックを作る。
   * @param world ワールド状態
   */
  constructor(private readonly world: BotScoreStrategistWorld) {}

  /**
   * Bot の性格を返す（初回はシードと Bot ID から決定論的に作る）。
   * @param botId Bot ID
   * @returns 性格
   */
  personalityOf(botId: string): BotPersonality {
    let p = this.personalities.get(botId);
    if (!p) {
      p = createBotPersonality(botId, this.world.random.seed);
      this.personalities.set(botId, p);
    }
    return p;
  }

  /**
   * Bot の目的スタックを返す（先頭は末尾。テスト・デバッグ用）。
   * @param botId Bot ID
   * @returns 目的の一覧
   */
  goalsOf(botId: string): readonly BotGoal[] {
    return this.states.get(botId)?.goals ?? [];
  }

  /**
   * Bot の直近の判断と目的スタックの写しを返す（隠しモードの F4 表示用。replay_and_free_camera.md §5.2）。
   * @param botId Bot ID
   * @returns 表示用情報（まだ判断していなければ null。経路の目標は呼び出し側で埋める）
   */
  debugInfoOf(botId: string): BotGoalDebugInfo | null {
    const st = this.states.get(botId);
    if (!st?.lastDecision) return null;
    return {
      decision: st.lastDecision,
      decidedAtSec: st.lastDecisionAtSec,
      goals: st.goals.map((g) => ({ ...g })),
      pathTargetId: null,
    };
  }

  /**
   * Bot の目的スタックの状態を返す（無ければ作る）。
   * @param botId Bot ID
   * @returns 状態
   */
  private stateOf(botId: string): GoalState {
    let st = this.states.get(botId);
    if (!st) {
      st = {
        goals: [],
        timer: 0,
        runOverCooldown: new Map(),
        seenAttackSeq: 0,
        lastDecision: null,
        lastDecisionAtSec: 0,
      };
      this.states.set(botId, st);
    }
    return st;
  }

  /**
   * 判断の入力を作る。
   * @param bot 対象 Bot
   * @param others 生存中の相手（距離付き）
   * @param hasWeapon 有効な武器を持っているか
   * @returns 判断の入力
   */
  private buildInput(bot: PlayerEntity, others: Opponents, hasWeapon: boolean): ScoreStrategyInput {
    return {
      hasWeapon,
      lastKillerId: bot.lastKilledBy ?? null,
      opponents: others.map(({ player, dist }) => ({
        id: player.id,
        score: player.score,
        wantedLevel: player.wantedLevel ?? 0,
        dist,
        heightDiff: Math.abs((player.z ?? 0) - (bot.z ?? 0)),
        targetingMe: player.botTargetId === bot.id,
        ahead: isAhead(this.headingOf(bot) ?? bot.angle, player.x - bot.x, player.y - bot.y),
      })),
    };
  }

  /**
   * 乗車中の Bot の車両の向きを返す。
   * @param bot 対象 Bot
   * @returns 向き [rad]（徒歩なら null）
   */
  private headingOf(bot: PlayerEntity): number | null {
    if (!bot.vehicleId) return null;
    return this.world.vehicles.get(bot.vehicleId)?.angle ?? bot.angle;
  }

  /**
   * 指定位置に車で入れるか（建物・壁・水域でない）。
   * @param p 相手
   * @returns 入れれば true
   */
  private isDrivableAt(p: PlayerEntity): boolean {
    if (this.world.isPointBlocked(p.x, p.y, DRIVABLE_PROBE_RADIUS, p.z)) return false;
    return this.world.getTileAtWorld?.(p.x, p.y) !== TileType.WATER;
  }

  /**
   * 1 つの目的の進み具合を返す。
   * @param bot 対象 Bot
   * @param goal 目的
   * @param hasWeapon 有効な武器を持っているか
   * @returns 進み具合
   */
  private evaluateGoal(bot: PlayerEntity, goal: BotGoal, hasWeapon: boolean): GoalStatus {
    if (goal.kind === 'mission') {
      return (bot.deliveredVehicleIds?.size ?? 0) > goal.deliveredBaseline ? 'success' : 'continue';
    }
    const target = this.world.players.get(goal.targetId);
    if (!target?.alive) return 'success';
    const dist = Math.hypot(target.x - bot.x, target.y - bot.y);
    if (goal.kind === 'hunt' || goal.kind === 'retaliate') {
      return evaluateHunt({ targetPresent: true, dist, maxDist: this.personalityOf(bot.id).huntMaxDist, hasWeapon });
    }
    if (goal.kind === 'flee') {
      return evaluateFlee({ attackerPresent: true, dist, sinceAttackSec: goal.sinceAttackSec, hasWeapon });
    }
    const heading = this.headingOf(bot);
    return evaluateRunOver({
      headingRad: heading ?? 0,
      dx: target.x - bot.x,
      dy: target.y - bot.y,
      heightDiff: Math.abs((target.z ?? 0) - (bot.z ?? 0)),
      targetAlive: true,
      targetOnFoot: !target.vehicleId,
      inVehicle: heading !== null,
      targetDrivable: this.isDrivableAt(target),
      elapsedSec: goal.elapsedSec,
    });
  }

  /**
   * 完了・失敗した目的を取り除く（轢き殺しの失敗はクールダウンに入れる）。
   * @param bot 対象 Bot
   * @param st 状態
   * @param hasWeapon 有効な武器を持っているか
   * @param dt 経過時間 [秒]
   */
  private pruneGoals(bot: PlayerEntity, st: GoalState, hasWeapon: boolean, dt: number): void {
    st.goals = st.goals.filter((goal) => {
      if (goal.kind === 'run_over') goal.elapsedSec += dt;
      if (goal.kind === 'flee') goal.sinceAttackSec += dt;
      const status = this.evaluateGoal(bot, goal, hasWeapon);
      if (status === 'fail' && goal.kind === 'run_over') {
        st.runOverCooldown.set(goal.targetId, RUN_OVER_RULES.retryCooldownSec);
      }
      return status === 'continue';
    });
  }

  /**
   * 轢き殺しのクールダウンを進める。
   * @param st 状態
   * @param dt 経過時間 [秒]
   */
  private tickCooldowns(st: GoalState, dt: number): void {
    for (const [id, remain] of st.runOverCooldown) {
      if (remain - dt <= 0) st.runOverCooldown.delete(id);
      else st.runOverCooldown.set(id, remain - dt);
    }
  }

  /**
   * 轢き殺しを積んでよい相手を返す（攻撃者への対応中はその攻撃者だけ、スコア戦以外ではそれ以外は無し）。
   * @param st 状態
   * @param points スコア戦か
   * @returns 相手の ID が対象なら true を返す関数（対象が無ければ null）
   */
  private runOverFilter(st: GoalState, points: boolean): ((id: string) => boolean) | null {
    const top = topGoal(st.goals);
    if (top?.kind === 'run_over') return null;
    // 攻撃者への対応（反撃・逃走）中は、その攻撃者だけを轢きに行く
    if (top?.kind === 'retaliate' || top?.kind === 'flee') {
      const attackerId = top.targetId;
      return (id) => id === attackerId;
    }
    return points ? () => true : null;
  }

  /**
   * 乗車中に進行方向へ徒歩の相手がいれば轢き殺しを積む。
   * @param bot 対象 Bot
   * @param st 状態
   * @param others 生存中の相手
   * @param points スコア戦か
   */
  private maybePushRunOver(bot: PlayerEntity, st: GoalState, others: Opponents, points: boolean): void {
    const heading = this.headingOf(bot);
    if (heading === null) return;
    const allowed = this.runOverFilter(st, points);
    if (!allowed) return;
    const candidates: RunOverCandidate[] = [];
    for (const { player, dist } of others) {
      if (dist > RUN_OVER_RULES.maxDist || player.vehicleId || !allowed(player.id)) continue;
      candidates.push({
        id: player.id,
        dx: player.x - bot.x,
        dy: player.y - bot.y,
        heightDiff: Math.abs((player.z ?? 0) - (bot.z ?? 0)),
        onFoot: true,
        alive: player.alive,
        drivable: this.isDrivableAt(player),
      });
    }
    const targetId = pickRunOverTarget(heading, candidates, (id) => st.runOverCooldown.has(id));
    if (targetId) pushGoal(st.goals, { kind: 'run_over', targetId, elapsedSec: 0 });
  }

  /**
   * 他プレイヤーから新しく攻撃されていれば、攻撃者への反撃（武器あり）または逃走（武器なし）を先頭に積む。
   * 同じ相手からの再度の攻撃では、その目的を先頭へ移して逃走の経過時間を 0 に戻す。
   * @param bot 対象 Bot
   * @param st 状態
   * @param hasWeapon 有効な武器を持っているか
   */
  private absorbAttack(bot: PlayerEntity, st: GoalState, hasWeapon: boolean): void {
    const seq = bot.attackedSeq ?? 0;
    if (seq <= st.seenAttackSeq) return;
    st.seenAttackSeq = seq;
    const attacker = bot.lastAttackedBy ? this.world.players.get(bot.lastAttackedBy) : undefined;
    if (!attacker?.alive || attacker.id === bot.id) return;
    pushGoal(st.goals, attackResponseGoal(attacker.id, hasWeapon));
    const top = topGoal(st.goals);
    if (top?.kind === 'flee') top.sinceAttackSec = 0;
  }

  /**
   * フリー行動（スタックが空）のとき、または判断の見直し時刻に目的を決めて積む。
   * @param bot 対象 Bot
   * @param st 状態
   * @param input 判断の入力
   * @param dt 経過時間 [秒]
   */
  private decideAndPush(bot: PlayerEntity, st: GoalState, input: ScoreStrategyInput, dt: number): void {
    st.timer -= dt;
    if (st.goals.length > 0 && st.timer > 0) return;
    const p = this.personalityOf(bot.id);
    st.timer = p.decisionIntervalSec;
    const decision = decideScoreStrategy(input, p, this.world.random.next());
    if (this.keepsMission(st, input, decision, p)) return;
    const goal = this.goalFromDecision(bot, decision);
    if (goal) pushGoal(st.goals, goal);
  }

  /**
   * 目的地ミッション中に PK を選んだが、切り替えの基準に届かないのでミッションを続けるか（§5.2 4.）。
   * @param st 状態
   * @param input 判断の入力
   * @param decision 見直しの判断
   * @param p 性格
   * @returns ミッションを続けるなら true（PK を積まない）
   */
  private keepsMission(
    st: GoalState,
    input: ScoreStrategyInput,
    decision: ScoreStrategyDecision,
    p: BotPersonality,
  ): boolean {
    if (decision.kind !== 'hunt' || topGoal(st.goals)?.kind !== 'mission') return false;
    const target = input.opponents.find((o) => o.id === decision.targetId);
    return !target || !shouldInterruptMissionForHunt(target, p);
  }

  /**
   * 判断を目的に変換する。
   * @param bot 対象 Bot
   * @param d 判断
   * @returns 目的（交戦なら null）
   */
  private goalFromDecision(bot: PlayerEntity, d: ScoreStrategyDecision): BotGoal | null {
    if (d.kind === 'hunt') return { kind: 'hunt', targetId: d.targetId };
    if (d.kind === 'mission') return { kind: 'mission', deliveredBaseline: bot.deliveredVehicleIds?.size ?? 0 };
    return null;
  }

  /**
   * 目的を行動に変換する。
   * @param goal 目的
   * @returns 行動
   */
  private decisionOf(goal: BotGoal | null): BotGoalDecision {
    if (!goal) return DEFAULT_DECISION;
    if (goal.kind === 'mission') return { kind: 'mission' };
    return { kind: goal.kind, targetId: goal.targetId };
  }

  /**
   * Bot の行動を目的スタックの先頭から解決する（相手不在は常に 'default'）。
   * 攻撃されたときの反撃・逃走（と轢き殺し）は全モードで最優先する。それ以外の目的はスコア戦だけで使う。
   * @param bot 対象 Bot
   * @param others 生存中の相手（距離付き）
   * @param hasWeapon 有効な武器を持っているか
   * @param dt 経過時間 [秒]
   * @returns 行動
   */
  resolve(bot: PlayerEntity, others: Opponents, hasWeapon: boolean, dt: number): BotGoalDecision {
    const decision = this.decide(bot, others, hasWeapon, dt);
    const st = this.stateOf(bot.id);
    st.lastDecision = decision;
    st.lastDecisionAtSec = this.world.elapsedSec ?? 0;
    return decision;
  }

  /**
   * 目的スタックを更新して先頭の目的から行動を決める（resolve の本体）。
   * @param bot 対象 Bot
   * @param others 生存中の相手（距離付き）
   * @param hasWeapon 有効な武器を持っているか
   * @param dt 経過時間 [秒]
   * @returns 行動
   */
  private decide(bot: PlayerEntity, others: Opponents, hasWeapon: boolean, dt: number): BotGoalDecision {
    if (others.length === 0) return DEFAULT_DECISION;
    // ルールを持たない簡易ワールド（単体テストのモック等）はスコア戦以外として扱う
    const points = this.world.rules?.config.mode === 'points';
    const st = this.stateOf(bot.id);
    this.absorbAttack(bot, st, hasWeapon);
    if (!points && st.goals.length === 0) return DEFAULT_DECISION;
    this.tickCooldowns(st, dt);
    this.pruneGoals(bot, st, hasWeapon, dt);
    this.maybePushRunOver(bot, st, others, points);
    // 反撃・逃走・轢き殺しは、狙われているときの交戦やフリー行動の判断より優先する
    const top = topGoal(st.goals);
    if (top && FIRST_PRIORITY_KINDS.has(top.kind)) return this.decisionOf(top);
    if (!points) return DEFAULT_DECISION;
    const input = this.buildInput(bot, others, hasWeapon);
    // 狙われているかは毎フレーム確認する（乱数は引かない）。目的は保留して残す
    if (decideScoreStrategy(input, this.personalityOf(bot.id), 1).kind === 'default') return DEFAULT_DECISION;
    this.decideAndPush(bot, st, input, dt);
    return this.decisionOf(topGoal(st.goals));
  }

  /**
   * 死亡・リスポーン時などに目的スタックを捨てる。
   * @param botId Bot ID
   */
  reset(botId: string): void {
    this.states.delete(botId);
  }
}
