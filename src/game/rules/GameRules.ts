import { MapId } from '../constants';

export type GameMode = 'frag' | 'points' | 'tag';

import { formatKillMessage } from './KillMessageFormatter';

export enum KillCause {
  VEHICLE_RAM = 'vehicle_ram',
  WEAPON = 'weapon',
  CAR_BOMB = 'car_bomb',
  SUICIDE_OR_COP = 'suicide_or_cop',
}

export interface MatchConfig {
  mode: GameMode;
  mapId: MapId;
  targetValue: number; // Frag数 or Points($). 0で無制限
  timeLimitSec: number; // 0で無制限
  copsEnabled: boolean;
  maxWantedLevel: number;
}

export interface CombatantState {
  id: string;
  name: string;
  isBot: boolean;
  score: number;
  kills: number;
  deaths: number;
  tagTimeSec: number;
  isTagTarget: boolean;
}

export interface KillFeedEntry {
  timeSec: number;
  message: string;
}

/**
 * マルチプレイ（1〜6人）の勝敗判定・スコア集計ルールエンジン
 */
export class MatchRulesEngine {
  readonly config: MatchConfig;
  readonly combatants: CombatantState[];
  readonly killFeed: KillFeedEntry[] = [];
  readonly killsMatrix: Record<string, Record<string, number>> = {};
  elapsedSec = 0;
  private finished = false;
  private winner: CombatantState | null = null;

  constructor(config: MatchConfig, combatants: CombatantState[]) {
    this.config = config;
    this.combatants = combatants;
    for (const c of combatants) {
      this.killsMatrix[c.id] = {};
    }

    if (this.config.mode === 'tag' && this.combatants.length >= 2) {
      this.combatants.forEach((c) => {
        c.isTagTarget = false;
      });
      this.combatants[0].isTagTarget = true;
    }
  }

  tick(dtSec: number): void {
    if (this.finished) return;
    this.elapsedSec += dtSec;

    if (this.config.mode === 'tag') {
      const target = this.combatants.find((c) => c.isTagTarget);
      if (target) {
        target.tagTimeSec += dtSec;
      }
    }

    if (this.config.timeLimitSec > 0 && this.elapsedSec >= this.config.timeLimitSec) {
      this.finishMatch();
    }
  }

  addActionPoints(playerId: string, points: number): void {
    if (this.finished || points <= 0) return;
    const p = this.combatants.find((c) => c.id === playerId);
    if (!p) return;
    p.score += points;
    this.checkTargetWin(p);
  }

  recordKill(killerId: string | null, victimId: string, cause: KillCause, detail?: string): void {
    if (this.finished) return;
    const victim = this.combatants.find((c) => c.id === victimId);
    if (!victim) return;
    victim.deaths += 1;

    if (!killerId || killerId === victimId || cause === KillCause.SUICIDE_OR_COP) {
      victim.kills -= 1;
      const combatantName = killerId ? (this.combatants.find((c) => c.id === killerId)?.name ?? null) : null;
      const attackerName =
        combatantName ??
        (cause === KillCause.SUICIDE_OR_COP && killerId !== victimId && detail !== 'water' && detail !== 'suicide'
          ? '警察'
          : null);
      this.pushFeed(
        formatKillMessage({
          attackerName,
          victimName: victim.name,
          cause,
          detail,
        })
      );

      if (this.config.mode === 'tag' && victim.isTagTarget && this.combatants.length >= 2) {
        victim.isTagTarget = false;
        const next = this.combatants.find((c) => c.id !== victim.id) ?? this.combatants[0];
        next.isTagTarget = true;
      }
      return;
    }

    const killer = this.combatants.find((c) => c.id === killerId);
    if (!killer) return;

    killer.kills += 1;
    if (!this.killsMatrix[killer.id]) this.killsMatrix[killer.id] = {};
    this.killsMatrix[killer.id][victim.id] = (this.killsMatrix[killer.id][victim.id] ?? 0) + 1;
    let pts = 2000;
    if (cause === KillCause.VEHICLE_RAM) pts = 1000;
    if (cause === KillCause.CAR_BOMB) pts = 3000;
    killer.score += pts;

    this.pushFeed(
      formatKillMessage({
        attackerName: killer.name,
        victimName: victim.name,
        cause,
        detail,
      })
    );

    if (this.config.mode === 'tag' && victim.isTagTarget) {
      victim.isTagTarget = false;
      killer.isTagTarget = true;
      this.pushFeed(`${killer.name} が新たなターゲット！`);
    }

    this.checkTargetWin(killer);
  }

  private checkTargetWin(candidate: CombatantState): void {
    if (this.config.targetValue <= 0) return;
    if (this.config.mode === 'frag' && candidate.kills >= this.config.targetValue) {
      this.finished = true;
      this.winner = candidate;
    } else if (this.config.mode === 'points' && candidate.score >= this.config.targetValue) {
      this.finished = true;
      this.winner = candidate;
    }
  }

  forceFinish(): void {
    if (!this.finished) {
      this.finishMatch();
    }
  }

  private finishMatch(): void {
    this.finished = true;
    const sorted = this.getRankedCombatants();
    this.winner = sorted[0] ?? null;
  }

  getRankedCombatants(): CombatantState[] {
    return [...this.combatants].sort((a, b) => {
      if (this.config.mode === 'frag') {
        return b.kills - a.kills || b.score - a.score;
      }
      if (this.config.mode === 'tag') {
        return b.tagTimeSec - a.tagTimeSec || b.score - a.score;
      }
      return b.score - a.score || b.kills - a.kills;
    });
  }

  isFinished(): boolean {
    return this.finished;
  }

  getWinner(): CombatantState | null {
    return this.winner;
  }

  getRemainingSec(): number | null {
    if (this.config.timeLimitSec <= 0) return null;
    return Math.max(0, this.config.timeLimitSec - this.elapsedSec);
  }

  private pushFeed(message: string): void {
    this.killFeed.unshift({ timeSec: this.elapsedSec, message });
    if (this.killFeed.length > 5) {
      this.killFeed.pop();
    }
  }
}
