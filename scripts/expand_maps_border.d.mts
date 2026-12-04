import type { MapProject } from '../domain/schema/mapSchema';

/**
 * マッププロジェクトを外周1チャンク（合計 +2 チャンク）拡張する
 * @param project - 拡張対象の MapProject
 * @returns 拡張後の MapProject
 */
export function expandMapProjectBorder(project: MapProject): MapProject;
