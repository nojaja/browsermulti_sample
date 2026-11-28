import { MatchRulesEngine } from '../game/rules/GameRules';

export interface ResultFragRow {
  rank: number;
  id: string;
  name: string;
  colorHex: string;
  kills: number;
  deaths: number;
  score: number;
}

export interface ResultKillMatrixRow {
  killerId: string;
  killerName: string;
  colorHex: string;
  killsByTarget: Record<string, number>;
}

export interface ResultBoardData {
  outcomeLabel: 'YOU WIN!' | 'YOU LOSE!';
  winnerName: string;
  fragsRows: ResultFragRow[];
  killsMatrix: ResultKillMatrixRow[];
  columns: { id: string; name: string; colorHex: string }[];
}

/**
 * 仕様 3.5: 試合終了リザルト（YOU WIN!/YOU LOSE! + FRAGS/KILLS 2段テーブル）構築
 */
export function buildResultBoardData(
  rules: MatchRulesEngine,
  localPlayerId: string,
  colorMap: Record<string, string>
): ResultBoardData {
  const ranked = rules.getRankedCombatants();
  const winner = rules.getWinner();
  const outcomeLabel = winner?.id === localPlayerId ? 'YOU WIN!' : 'YOU LOSE!';

  const fragsRows: ResultFragRow[] = ranked.map((c, idx) => ({
    rank: idx + 1,
    id: c.id,
    name: c.name,
    colorHex: colorMap[c.id] ?? '#38bdf8',
    kills: c.kills,
    deaths: c.deaths,
    score: c.score,
  }));

  const columns = ranked.map((c) => ({
    id: c.id,
    name: c.name,
    colorHex: colorMap[c.id] ?? '#38bdf8',
  }));

  const killsMatrix: ResultKillMatrixRow[] = ranked.map((killer) => {
    const rowMap: Record<string, number> = {};
    for (const target of ranked) {
      rowMap[target.id] = rules.killsMatrix[killer.id]?.[target.id] ?? 0;
    }
    return {
      killerId: killer.id,
      killerName: killer.name,
      colorHex: colorMap[killer.id] ?? '#38bdf8',
      killsByTarget: rowMap,
    };
  });

  return {
    outcomeLabel,
    winnerName: winner?.name ?? '-',
    fragsRows,
    killsMatrix,
    columns,
  };
}
