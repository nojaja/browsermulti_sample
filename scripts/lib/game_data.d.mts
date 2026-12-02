export interface AggregatedGameData {
  vehicles: Record<string, Record<string, unknown>>;
  weapons: Record<string, Record<string, unknown>>;
  game: Record<string, unknown>;
  npc: Record<string, unknown>;
}

export function aggregateGameData(srcRoot: string): AggregatedGameData;

export function writeGameData(data: AggregatedGameData, outDir: string): void;
