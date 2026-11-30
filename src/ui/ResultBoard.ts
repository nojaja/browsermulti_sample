import type { MatchRulesEngine } from '../game/rules/GameRules';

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
 * 処理名: リザルトボードデータ構築
 * 処理概要: 勝敗ラベル・勝者名・FRAGS順位表・KILLS撃破マトリクスを試合終了画面向けに整形する。
 * 実装理由: ロジック層とDOM描画を分離しリザルト集計を単体テスト可能にするため。
 * @param rules 試合ルールエンジン
 * @param localPlayerId ローカルプレイヤーID
 * @param colorMap プレイヤーIDとカラーコードの対応マップ
 * @returns 描画用のリザルトボードデータ
 */
export function buildResultBoardData(
  rules: MatchRulesEngine,
  localPlayerId: string,
  colorMap: Record<string, string>,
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
