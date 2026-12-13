/**
 * 指定されたグループスクリプト配下で順に実行すべき npm script 名一覧を解決する。
 * @param scripts package.json の scripts マップ
 * @param groupName 対象グループのスクリプト名
 * @returns 実行順に並んだスクリプト名配列
 */
export function resolveMutationGroupScripts(
  scripts: Record<string, string>,
  groupName: string,
): string[];

/**
 * コマンドライン引数を解析する。
 * @param argv process.argv.slice(2)
 * @returns 解析結果
 */
export function parseGroupArgs(argv: string[]): {
  groupName: string;
  dryRun: boolean;
  passthrough: string[];
};
