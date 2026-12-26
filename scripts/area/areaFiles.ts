/**
 * 地域の取り込みで読み書きするファイルの扱い
 */

/**
 * 1 つまたは複数のファイルを、指定の順に続けて読む
 * @param files ファイル
 * @param read 1 ファイルの読み方
 * @yields {T} 読んだ値
 */
export async function* readAll<T>(
  files: string | readonly string[],
  read: (file: string) => AsyncIterable<T>,
): AsyncGenerator<T> {
  for (const file of typeof files === 'string' ? [files] : files) yield* read(file);
}

/**
 * 手直ししたマップを消さないよう、既にある出力先への書き出しを止める
 * @param file 出力先
 * @param exists 既にあるか
 * @param force 上書きを指定したか
 */
export function checkAreaOutput(file: string, exists: boolean, force: boolean): void {
  if (!exists || force) return;
  throw new Error(
    `${file} は既にあります。取り込むと、エディタで直した内容が消えます。作り直すときは --force を付けてください`,
  );
}
