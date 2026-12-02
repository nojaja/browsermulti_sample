import { createSessionSeed, parseSeed } from '../game/GameRandom';

/**
 * 試合シードの決定
 * ホストから配信されたシード → URL の ?seed= → 新しいシードの順に決める。
 * ゲストをホストと同じ乱数列で動かし、不具合が起きた試合を同じシードで再現するため。
 * @param search location.search 相当の文字列
 * @param source シード未指定時の乱数源
 * @param hostSeed ホストから配信されたシード（ホスト自身・未受信は null）
 * @returns 試合のシード
 */
export function resolveMatchSeed(
  search: string,
  source: () => number = Math.random,
  hostSeed: number | null = null,
): number {
  return hostSeed ?? parseSeed(new URLSearchParams(search).get('seed')) ?? createSessionSeed(source);
}

/**
 * 再現用 URL の組み立て
 * @param href 現在の URL
 * @param seed 試合のシード
 * @returns ?seed=<seed> を設定した URL（他のクエリ・ハッシュは保持）
 */
export function buildSeedReproUrl(href: string, seed: number): string {
  const url = new URL(href);
  url.searchParams.set('seed', String(seed));
  return url.toString();
}

/**
 * 画面通知用のシード表示文
 * @param seed 試合のシード
 * @returns 通知文
 */
export function formatSeedNotice(seed: number): string {
  return `SEED: ${seed} (?seed=${seed})`;
}
