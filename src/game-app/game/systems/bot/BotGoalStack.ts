/**
 * Bot のスコア戦の目的スタック（game_rules_and_master_data §5.2 4.）
 *
 * 後から積んだ目的ほど優先し、完了・失敗した目的は取り除いてその下の目的に戻る。
 * ここはワールドに依存しない純粋な規則（積み方・轢き殺しの開始と終了・狩り／反撃／逃走の終了）だけを持つ。
 */

/** 目的（mission: 車両を奪って目的地ミッション、hunt: PK、run_over: 轢き殺し、retaliate: 反撃、flee: 逃走） */
export type BotGoal =
  | {
      kind: 'mission';
      /** 積んだ時点の配達済み車両数（これより増えたら配達成立 = 完了） */
      deliveredBaseline: number;
    }
  | { kind: 'hunt'; targetId: string }
  | {
      kind: 'run_over';
      targetId: string;
      /** 開始からの経過秒 */
      elapsedSec: number;
    }
  | { kind: 'retaliate'; targetId: string }
  | {
      kind: 'flee';
      /** 逃げる相手（攻撃者） */
      targetId: string;
      /** 最後に攻撃されてからの秒数 */
      sinceAttackSec: number;
    };

/** スタックの最大件数（あふれたら最も古い目的を捨てる） */
export const MAX_GOAL_STACK_DEPTH = 4;

/** 轢き殺しの規則 */
export const RUN_OVER_RULES = {
  /** 進行方向とみなす角度（片側）[rad] */
  coneRad: Math.PI / 6,
  /** 狙う距離の上限 [m] */
  maxDist: 40,
  /** 狙える高低差の上限 [m]（これを超えたら車の入れない場所） */
  maxHeightDiff: 2.5,
  /** 相手が車両の前後方向でこれ以上後ろになったら通り過ぎた [m] */
  passedBehindMeters: 2,
  /** 打ち切るまでの秒数 */
  timeoutSec: 8,
  /** 失敗した相手を狙い直さない秒数 */
  retryCooldownSec: 5,
} as const;

/** 狩りを失敗とみなす距離（狙える距離に対する倍率） */
export const HUNT_GIVE_UP_DIST_RATIO = 1.5;

/** 轢き殺しの候補（dx, dy は相手 − 車両） */
export interface RunOverCandidate {
  id: string;
  dx: number;
  dy: number;
  /** 高低差の絶対値 [m] */
  heightDiff: number;
  /** 車に乗っていないか */
  onFoot: boolean;
  alive: boolean;
  /** 相手の位置に車で入れるか（建物・壁・水域でない） */
  drivable: boolean;
}

/** 轢き殺しの経過状態（dx, dy は相手 − 車両） */
export interface RunOverState {
  /** 車両の向き [rad] */
  headingRad: number;
  dx: number;
  dy: number;
  heightDiff: number;
  targetAlive: boolean;
  targetOnFoot: boolean;
  /** 自分が乗車中か */
  inVehicle: boolean;
  targetDrivable: boolean;
  elapsedSec: number;
}

/** 目的の進み具合 */
export type GoalStatus = 'continue' | 'success' | 'fail';

/**
 * 目的の同一性のキー（種類と相手）を返す。
 * @param goal 目的
 * @returns キー
 */
export function goalKey(goal: BotGoal): string {
  return goal.kind === 'mission' ? 'mission' : `${goal.kind}:${goal.targetId}`;
}

/**
 * 目的を積む。同じ目的が既にあればそれを先頭へ移し（積んだ時点の状態を保つ）、最大件数を超えたら最も古い目的を捨てる。
 * @param stack スタック（末尾が先頭）
 * @param goal 積む目的
 */
export function pushGoal(stack: BotGoal[], goal: BotGoal): void {
  const key = goalKey(goal);
  const idx = stack.findIndex((g) => goalKey(g) === key);
  const entry = idx >= 0 ? stack.splice(idx, 1)[0] : goal;
  stack.push(entry);
  while (stack.length > MAX_GOAL_STACK_DEPTH) stack.shift();
}

/**
 * 先頭（最も優先する）目的を返す。
 * @param stack スタック
 * @returns 先頭の目的（空なら null）
 */
export function topGoal(stack: readonly BotGoal[]): BotGoal | null {
  return stack.length > 0 ? stack[stack.length - 1] : null;
}

/**
 * 狩り（PK）の進み具合を返す。
 * @param h 状況
 * @param h.targetPresent 相手が生存して試合にいるか
 * @param h.dist 相手までの距離 [m]
 * @param h.maxDist 狙える距離 [m]
 * @param h.hasWeapon 武器を持っているか
 * @returns 相手の死亡・退出で success、遠ざかる・武器を失うと fail
 */
export function evaluateHunt(h: {
  targetPresent: boolean;
  dist: number;
  maxDist: number;
  hasWeapon: boolean;
}): GoalStatus {
  if (!h.targetPresent) return 'success';
  if (!h.hasWeapon || h.dist > h.maxDist * HUNT_GIVE_UP_DIST_RATIO) return 'fail';
  return 'continue';
}

/**
 * 相手が進行方向（±RUN_OVER_RULES.coneRad = ±30°）にいるか（轢き殺しの開始・ミッション中の PK への切り替えで使う）。
 * @param headingRad 車両の向き [rad]
 * @param dx 相手 − 車両の X
 * @param dy 相手 − 車両の Y
 * @returns 進行方向なら true
 */
export function isAhead(headingRad: number, dx: number, dy: number): boolean {
  const diff = Math.atan2(dy, dx) - headingRad;
  return Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) <= RUN_OVER_RULES.coneRad;
}

/**
 * 轢き殺しを始められる候補か（生存・徒歩・車で入れる・高低差と距離と向きの範囲内・クールダウン外）。
 * @param headingRad 車両の向き [rad]
 * @param c 候補
 * @param cooling クールダウン中か
 * @returns 始められれば true
 */
function isRunOverCandidate(headingRad: number, c: RunOverCandidate, cooling: (id: string) => boolean): boolean {
  if (!c.alive || !c.onFoot || !c.drivable || cooling(c.id)) return false;
  if (c.heightDiff > RUN_OVER_RULES.maxHeightDiff) return false;
  return Math.hypot(c.dx, c.dy) <= RUN_OVER_RULES.maxDist && isAhead(headingRad, c.dx, c.dy);
}

/**
 * 轢き殺しの相手を選ぶ（条件を満たす候補のうち最も近い相手）。
 * @param headingRad 車両の向き [rad]
 * @param candidates 候補
 * @param cooling 失敗後のクールダウン中か
 * @returns 相手の ID（いなければ null）
 */
export function pickRunOverTarget(
  headingRad: number,
  candidates: readonly RunOverCandidate[],
  cooling: (id: string) => boolean,
): string | null {
  let best: string | null = null;
  let bestDist = Infinity;
  for (const c of candidates) {
    if (!isRunOverCandidate(headingRad, c, cooling)) continue;
    const d = Math.hypot(c.dx, c.dy);
    if (d < bestDist) {
      bestDist = d;
      best = c.id;
    }
  }
  return best;
}

/**
 * 轢き殺しの進み具合を返す。
 * @param s 経過状態
 * @returns 相手の死亡で success、通り過ぎた・車の入れない場所へ逃げた・相手が乗車した・自分が降車した・時間切れで fail
 */
export function evaluateRunOver(s: RunOverState): GoalStatus {
  if (!s.targetAlive) return 'success';
  if (!s.inVehicle || !s.targetOnFoot || s.elapsedSec > RUN_OVER_RULES.timeoutSec) return 'fail';
  if (!s.targetDrivable || s.heightDiff > RUN_OVER_RULES.maxHeightDiff) return 'fail';
  const along = s.dx * Math.cos(s.headingRad) + s.dy * Math.sin(s.headingRad);
  return along < -RUN_OVER_RULES.passedBehindMeters ? 'fail' : 'continue';
}

/** 逃走の規則 */
export const FLEE_RULES = {
  /** 逃げ切ったとみなす相手との距離 [m] */
  safeDist: 60,
  /** 逃げ切ったとみなすのに必要な、最後に攻撃されてからの秒数 */
  safeSec: 6,
  /** 最後に攻撃されてからこの秒数がたったら逃走を終える */
  timeoutSec: 20,
  /** 逃げ込む車両を探す距離 [m] */
  vehicleSearchDist: 20,
} as const;

/**
 * 攻撃されたときの第一目標を返す（武器があれば反撃、無ければ逃走）。
 * @param attackerId 攻撃者の ID
 * @param hasWeapon 有効な武器を持っているか
 * @returns 目的
 */
export function attackResponseGoal(attackerId: string, hasWeapon: boolean): BotGoal {
  return hasWeapon
    ? { kind: 'retaliate', targetId: attackerId }
    : { kind: 'flee', targetId: attackerId, sinceAttackSec: 0 };
}

/**
 * 逃走の進み具合を返す。
 * @param f 状況
 * @param f.attackerPresent 攻撃者が生存して試合にいるか
 * @param f.dist 攻撃者までの距離 [m]
 * @param f.sinceAttackSec 最後に攻撃されてからの秒数
 * @param f.hasWeapon 武器を持っているか
 * @returns 相手の死亡・逃げ切り・時間切れで success、武器を手に入れたら fail
 */
export function evaluateFlee(f: {
  attackerPresent: boolean;
  dist: number;
  sinceAttackSec: number;
  hasWeapon: boolean;
}): GoalStatus {
  if (!f.attackerPresent) return 'success';
  if (f.hasWeapon) return 'fail';
  if (f.sinceAttackSec >= FLEE_RULES.timeoutSec) return 'success';
  return f.sinceAttackSec >= FLEE_RULES.safeSec && f.dist >= FLEE_RULES.safeDist ? 'success' : 'continue';
}
