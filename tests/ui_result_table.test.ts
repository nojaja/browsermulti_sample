// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MatchRulesEngine } from '../src/game-app/game/rules/GameRules';
import { buildResultBoardData } from '../src/game-app/ui/ResultBoard';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('リザルトの表', () => {
  it('順位は 1 から始め、色の指定が無い人は既定の色にし、勝者が居なければ - とする', () => {
    const rules = new MatchRulesEngine(
      { mode: 'frag' } as ConstructorParameters<typeof MatchRulesEngine>[0],
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ] as ConstructorParameters<typeof MatchRulesEngine>[1],
    );
    const board = buildResultBoardData(rules, 'a', { a: '#111111' });
    expect(board.fragsRows.map((r) => [r.rank, r.id, r.colorHex])).toEqual([
      [1, 'a', '#111111'],
      [2, 'b', '#38bdf8'],
    ]);
    expect(board.columns.map((c) => c.colorHex)).toEqual(['#111111', '#38bdf8']);
    expect(board.killsMatrix.map((k) => k.colorHex)).toEqual(['#111111', '#38bdf8']);
    expect([board.winnerName, board.outcomeLabel]).toEqual(['-', 'YOU LOSE!']);
  });
});
