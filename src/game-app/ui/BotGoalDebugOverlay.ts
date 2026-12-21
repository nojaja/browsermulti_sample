import type { BotGoal } from '../game/systems/bot/BotGoalStack';
import type { BotGoalDebugInfo, BotGoalDecision } from '../game/systems/bot/BotScoreStrategist';

/** 判断からの経過秒を表示し始める秒数 */
const STALE_DECISION_SEC = 0.5;

/** 目標の種類の表示名 */
const GOAL_LABELS: Record<BotGoalDecision['kind'], string> = {
  default: '交戦・フリー行動',
  mission: '目的地ミッション',
  hunt: 'PK',
  run_over: '轢き殺し',
  retaliate: '反撃',
  flee: '逃走',
};

/** 表示する Bot */
export interface BotGoalDebugSubject {
  id: string;
  name: string;
}

/**
 * 目標の種類と相手を表示文字列にする
 * @param goal 目標（相手 ID があれば相手の名前を付ける）
 * @param nameOf プレイヤー ID から名前を引く関数
 * @returns 表示文字列
 */
function describeGoalHead(goal: BotGoalDecision | BotGoal, nameOf: (id: string) => string): string {
  const label = GOAL_LABELS[goal.kind];
  return 'targetId' in goal ? `${label} → ${nameOf(goal.targetId)}` : label;
}

/**
 * 目的スタックの 1 件に添える詳細（経過秒など）を返す
 * @param goal 目的
 * @returns 詳細（無ければ空文字）
 */
function describeGoalDetail(goal: BotGoal): string {
  switch (goal.kind) {
    case 'run_over':
      return `（${goal.elapsedSec.toFixed(1)}秒経過）`;
    case 'flee':
      return `（被弾から${goal.sinceAttackSec.toFixed(1)}秒）`;
    case 'mission':
      return `（配達済み基準 ${goal.deliveredBaseline}台）`;
    default:
      return '';
  }
}

/**
 * 目的スタックを先頭（最優先）から 1 行ずつの表示にする
 * @param goals 目的スタック（末尾が先頭）
 * @param nameOf プレイヤー ID から名前を引く関数
 * @returns 表示行
 */
function describeGoalStack(goals: readonly BotGoal[], nameOf: (id: string) => string): string[] {
  if (goals.length === 0) return ['（なし）'];
  return [...goals]
    .reverse()
    .map((g, i) => `${i === 0 ? '▶' : ' '} ${describeGoalHead(g, nameOf)}${describeGoalDetail(g)}`);
}

/**
 * Bot の目標の表示行を作る（replay_and_free_camera_spec §5.2）
 * @param bot 表示する Bot
 * @param info 目標の表示用情報（この端末で Bot AI を実行していなければ null）
 * @param nowSec 現在の試合経過時間 [秒]
 * @param nameOf プレイヤー ID から名前を引く関数
 * @returns 表示行
 */
export function formatBotGoalDebugLines(
  bot: BotGoalDebugSubject,
  info: BotGoalDebugInfo | null,
  nowSec: number,
  nameOf: (id: string) => string,
): string[] {
  const header = `BOT ${bot.name} (${bot.id})`;
  if (!info) return [header, '目標情報なし（この端末では Bot AI を実行していません）'];
  const ageSec = nowSec - info.decidedAtSec;
  const age = ageSec >= STALE_DECISION_SEC ? `（${ageSec.toFixed(1)}秒前）` : '';
  return [
    header,
    `現在の目標: ${describeGoalHead(info.decision, nameOf)}${age}`,
    `経路の目標: ${info.pathTargetId ?? '-'}`,
    '目標スタック:',
    ...describeGoalStack(info.goals, nameOf),
  ];
}

/**
 * 参照モードで表示中の Bot の目標を画面左上に出すデバッグパネル（隠しモード F4。replay_and_free_camera_spec §5.1）
 */
export class BotGoalDebugOverlay {
  private readonly container: HTMLDivElement;
  private enabled = false;
  private lines: readonly string[] | null = null;

  /**
   * パネルを作って親要素へ追加する（初期状態は OFF）
   * @param parent マウント先の親要素
   */
  constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.setAttribute('data-bot-goal-overlay', 'true');
    this.container.style.cssText =
      'position:fixed;top:96px;left:8px;z-index:90;white-space:pre;' +
      'background:rgba(15,23,42,0.88);color:#f8fafc;padding:8px 10px;' +
      'border-radius:6px;border:1px solid #334155;font:12px/1.5 monospace;' +
      'pointer-events:none;user-select:none;';
    parent.appendChild(this.container);
    this.applyVisibility();
  }

  /**
   * ON / OFF を切り替える
   * @returns 切り替え後に ON か
   */
  toggle(): boolean {
    this.enabled = !this.enabled;
    this.applyVisibility();
    return this.enabled;
  }

  /**
   * @returns ON か
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * 表示行を差し替える
   * @param lines 表示行（表示中のプレイヤーが Bot でなければ null で隠す）
   */
  render(lines: readonly string[] | null): void {
    this.lines = lines;
    if (lines) this.container.textContent = lines.join('\n');
    this.applyVisibility();
  }

  /**
   * パネルを DOM から外す
   */
  dispose(): void {
    this.container.remove();
  }

  /**
   * ON かつ表示行があるときだけ見せる
   */
  private applyVisibility(): void {
    this.container.style.display = this.enabled && this.lines ? 'block' : 'none';
  }
}
