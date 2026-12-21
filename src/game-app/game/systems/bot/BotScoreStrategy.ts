import { mulberry32 } from '../../../../domain/math/prng';
import { CHUNK_METERS } from '../../../../domain/schema/mapSchema';
import { wantedKillMultiplier } from '../../rules/GameRules';

/**
 * Bot のスコア戦（Points Game）の行動選択（game_rules_and_master_data §5.2 4.）
 *
 * 標準: 狙われていなければ、点数を持つプレイヤーが少ないときは目的地ミッション、
 * 武器があり狙える場所に高点数プレイヤーがいればその相手を狙う。
 * Bot ごとに閾値を変える性格（BotPersonality）と、たまに標準から外れるイレギュラー行動（癖）を持つ。
 * 乱数は呼び出し側の GameRandom から渡し、性格はシードと Bot ID から決定論的に決める。
 */

/** イレギュラー行動の癖 */
export type BotQuirk = 'contrarian' | 'leader_hunter' | 'grudge' | 'mission_lover';

/** 癖の一覧（性格の抽選順） */
export const BOT_QUIRKS: readonly BotQuirk[] = ['contrarian', 'leader_hunter', 'grudge', 'mission_lover'];

/** Bot の性格（スコア戦の判断の閾値と癖） */
export interface BotPersonality {
  /** 狙う価値があるとみなす期待撃破報酬の下限 [pt] */
  huntMinReward: number;
  /** 狙える距離の上限 [m] */
  huntMaxDist: number;
  /** 点数を持つ相手の割合がこれ未満なら目的地ミッションを優先する */
  pointHolderRatioForHunt: number;
  /** この距離以内に相手がいれば狙われているとみなす [m]（自分を狙う Bot はこの 2 倍まで） */
  threatDist: number;
  /** 判断を見直す間隔 [秒] */
  decisionIntervalSec: number;
  /** 判断のたびにイレギュラー行動を起こす確率 */
  irregularChance: number;
  /** イレギュラー行動の癖 */
  quirk: BotQuirk;
}

/** 標準の性格（個体差の基準値） */
export const STANDARD_BOT_PERSONALITY: Readonly<BotPersonality> = {
  huntMinReward: 500,
  // 高点数プレイヤーが 2 チャンク以内にいれば PK を狙う
  huntMaxDist: 2 * CHUNK_METERS,
  pointHolderRatioForHunt: 0.5,
  threatDist: 25,
  decisionIntervalSec: 4,
  irregularChance: 0.1,
  quirk: 'contrarian',
};

/** 狙える高低差の上限 [m]（高架の上下など、すぐに届かない相手は狙わない） */
const HUNT_MAX_HEIGHT_DIFF = 6;

/** 判断に使う相手の情報 */
export interface ScoreStrategyOpponent {
  id: string;
  /** 所持ポイント */
  score: number;
  /** 手配度 */
  wantedLevel: number;
  /** 水平距離 [m] */
  dist: number;
  /** 高低差の絶対値 [m] */
  heightDiff: number;
  /** この相手（Bot）が自分を攻撃対象にしているか */
  targetingMe: boolean;
  /** 自分の進行方向（±30°）にいるか（省略時は false） */
  ahead?: boolean;
}

/** 判断の入力 */
export interface ScoreStrategyInput {
  /** 有効な武器を持っているか */
  hasWeapon: boolean;
  /** 生存中の相手 */
  opponents: ScoreStrategyOpponent[];
  /** 最後に自分を倒した相手の ID */
  lastKillerId: string | null;
}

/** 判断の結果 */
export type ScoreStrategyDecision =
  | { kind: 'default'; irregular: false }
  | { kind: 'mission'; irregular: boolean }
  | { kind: 'hunt'; targetId: string; irregular: boolean };

/**
 * 相手を倒したときの期待報酬（所持ポイントの半分 × 相手の手配度倍率、切り捨て）を返す。
 * @param o 相手
 * @returns 期待報酬 [pt]
 */
export function expectedKillReward(o: Pick<ScoreStrategyOpponent, 'score' | 'wantedLevel'>): number {
  const half = o.score > 0 ? Math.floor(o.score / 2) : 0;
  return Math.floor(half * wantedKillMultiplier(o.wantedLevel));
}

/** ミッション中に PK へ切り替える基準（game_rules_and_master_data §5.2 4.） */
export const MISSION_HUNT_SWITCH = {
  /** 期待報酬が huntMinReward のこの倍率以上なら切り替える */
  rewardRatio: 2,
  /** 相手が進行方向（±30°）のこの距離以内なら期待報酬によらず切り替える [m] */
  aheadDist: 30,
} as const;

/**
 * 目的地ミッション中に、この相手の PK へ切り替えるか（ミッションを始めた後は基準を上げ、目的がころころ変わるのを防ぐ）。
 * @param target PK の相手
 * @param p 性格
 * @returns 期待報酬が huntMinReward × 2 以上、または進行方向 30m 以内なら true
 */
export function shouldInterruptMissionForHunt(
  target: Pick<ScoreStrategyOpponent, 'score' | 'wantedLevel' | 'dist' | 'ahead'>,
  p: BotPersonality,
): boolean {
  if (target.ahead === true && target.dist <= MISSION_HUNT_SWITCH.aheadDist) return true;
  return expectedKillReward(target) >= p.huntMinReward * MISSION_HUNT_SWITCH.rewardRatio;
}

/**
 * 文字列の 32bit ハッシュ（FNV-1a）を返す。
 * @param key 文字列
 * @param seed シード
 * @returns ハッシュ値
 */
function hashKey(key: string, seed: number): number {
  let h = 2166136261 ^ (seed >>> 0);
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * 値域 [lo, hi] の一様乱数を返す。
 * @param rand 乱数
 * @param lo 下限
 * @param hi 上限
 * @returns 値
 */
function between(rand: () => number, lo: number, hi: number): number {
  return lo + (hi - lo) * rand();
}

/**
 * シードと Bot ID から決定論的に Bot の性格（標準値からの個体差と癖）を作る。
 * @param botId Bot ID
 * @param seed 試合のシード
 * @returns 性格
 */
export function createBotPersonality(botId: string, seed: number): BotPersonality {
  const rand = mulberry32(hashKey(botId, seed));
  const s = STANDARD_BOT_PERSONALITY;
  return {
    huntMinReward: Math.round(s.huntMinReward * between(rand, 0.6, 1.8)),
    huntMaxDist: s.huntMaxDist * between(rand, 0.65, 1.4),
    pointHolderRatioForHunt: between(rand, 0.25, 0.75),
    threatDist: s.threatDist * between(rand, 0.75, 1.3),
    decisionIntervalSec: between(rand, 3, 6),
    irregularChance: between(rand, 0.04, 0.2),
    quirk: BOT_QUIRKS[Math.min(BOT_QUIRKS.length - 1, Math.floor(rand() * BOT_QUIRKS.length))],
  };
}

/**
 * 自分が狙われているか（至近に相手がいる、または自分を狙う Bot が近くにいる）。
 * @param opponents 相手
 * @param p 性格
 * @returns 狙われていれば true
 */
function isUnderThreat(opponents: ScoreStrategyOpponent[], p: BotPersonality): boolean {
  return opponents.some((o) => o.dist <= p.threatDist || (o.targetingMe && o.dist <= p.threatDist * 2));
}

/**
 * 期待報酬が最大の相手（同点なら近い方）を返す。
 * @param candidates 候補
 * @returns 最も稼げる相手（候補が無ければ null）
 */
function pickRichest(candidates: ScoreStrategyOpponent[]): ScoreStrategyOpponent | null {
  let best: ScoreStrategyOpponent | null = null;
  let bestReward = 0;
  for (const o of candidates) {
    const r = expectedKillReward(o);
    if (r > bestReward || (r === bestReward && best !== null && r > 0 && o.dist < best.dist)) {
      best = o;
      bestReward = r;
    }
  }
  return best;
}

/**
 * 狙える相手（距離・高低差の範囲内）を返す。
 * @param opponents 相手
 * @param p 性格
 * @returns 狙える相手
 */
function reachableOpponents(opponents: ScoreStrategyOpponent[], p: BotPersonality): ScoreStrategyOpponent[] {
  return opponents.filter((o) => o.dist <= p.huntMaxDist && o.heightDiff <= HUNT_MAX_HEIGHT_DIFF);
}

/**
 * 標準の判断（狙われていない前提）。
 * @param input 判断入力
 * @param p 性格
 * @returns 判断
 */
function decideStandard(input: ScoreStrategyInput, p: BotPersonality): ScoreStrategyDecision {
  const { opponents } = input;
  if (!input.hasWeapon || opponents.length === 0) return { kind: 'mission', irregular: false };
  const holders = opponents.filter((o) => o.score > 0).length;
  if (holders / opponents.length < p.pointHolderRatioForHunt) return { kind: 'mission', irregular: false };
  const best = pickRichest(reachableOpponents(opponents, p));
  if (!best || expectedKillReward(best) < p.huntMinReward) return { kind: 'mission', irregular: false };
  return { kind: 'hunt', targetId: best.id, irregular: false };
}

/**
 * 癖に従ったイレギュラー行動を返す（武器が無いときに狙う系の癖は標準に戻す）。
 * @param input 判断入力
 * @param p 性格
 * @param standard 標準の判断
 * @returns イレギュラー行動（起こせない場合は null）
 */
function decideIrregular(
  input: ScoreStrategyInput,
  p: BotPersonality,
  standard: ScoreStrategyDecision,
): ScoreStrategyDecision | null {
  if (p.quirk === 'mission_lover') return { kind: 'mission', irregular: true };
  if (!input.hasWeapon) return null;
  let target: ScoreStrategyOpponent | null = null;
  if (p.quirk === 'contrarian') {
    if (standard.kind === 'hunt') return { kind: 'mission', irregular: true };
    target = pickRichest(input.opponents);
  } else if (p.quirk === 'leader_hunter') {
    target = pickRichest(input.opponents);
  } else {
    target = input.opponents.find((o) => o.id === input.lastKillerId) ?? null;
  }
  return target ? { kind: 'hunt', targetId: target.id, irregular: true } : null;
}

/**
 * スコア戦での Bot の行動を選ぶ。
 * 狙われているときは 'default'（標準の交戦）、それ以外は標準の判断に、確率 irregularChance で癖によるイレギュラー行動を混ぜる。
 * @param input 判断入力
 * @param p 性格
 * @param roll 0 以上 1 未満の乱数（GameRandom から渡す）
 * @returns 判断
 */
export function decideScoreStrategy(input: ScoreStrategyInput, p: BotPersonality, roll: number): ScoreStrategyDecision {
  if (isUnderThreat(input.opponents, p)) return { kind: 'default', irregular: false };
  const standard = decideStandard(input, p);
  if (roll >= p.irregularChance) return standard;
  return decideIrregular(input, p, standard) ?? standard;
}
