import { readdirSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';

const gameApp = resolve(process.cwd(), 'src/game-app');

/**
 * 具象クラスと同じ別名や再エクスポート経由の参照を判定する。
 * @param moduleName インポート元のファイル名
 * @param binding 名前付きインポート
 * @returns 参照先の修正が必要な場合に真
 */
function needsDirectImport(moduleName: string, binding: ts.ImportSpecifier): boolean {
  const name = (binding.propertyName ?? binding.name).text;
  if (moduleName === 'WorldState') return !['WorldState', 'WorldStateOptions'].includes(name);
  if (moduleName !== 'WorldTypes') return false;
  if (['VehicleActor', 'RailVehicle'].includes(name)) return true;
  return ['IWorldState', 'INpcVehicleManager'].includes(name) && name !== binding.name.text;
}

/**
 * ワールドと車両の参照で、定義元や宣言名を見失うインポートを調べる。
 * @param statement 調査対象の import 文
 * @returns 経路または別名に問題のある識別子
 */
function indirectImports(statement: ts.ImportDeclaration): string[] {
  const bindings = statement.importClause?.namedBindings;
  if (!bindings || !ts.isNamedImports(bindings) || !ts.isStringLiteral(statement.moduleSpecifier)) return [];
  const moduleName = basename(statement.moduleSpecifier.text, '.ts');
  return bindings.elements
    .filter((binding) => needsDirectImport(moduleName, binding))
    .map((binding) => binding.getText());
}

/**
 * ソース内の対象インポートを構文解析して、修正が必要な名前を返す。
 * @param file ゲーム本体からの相対パス
 * @returns 違反したインポートの一覧
 */
function checkFile(file: string): string[] {
  const source = readFileSync(resolve(gameApp, file), 'utf8');
  if (!/WorldState|WorldTypes/.test(source)) return [];
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  return tree.statements.filter(ts.isImportDeclaration).flatMap(indirectImports);
}

it('ゲーム内ではワールドの具象クラスと型を区別し、車両型は定義元から参照する', () => {
  const errors: string[] = [];
  for (const file of readdirSync(gameApp, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.ts')) continue;
    const names = checkFile(file);
    if (names.length) errors.push(`${file} ${names.join(', ')}`);
  }
  expect(errors).toEqual([]);
});

/** IWorldState を丸ごと参照してよいファイル（宣言と実装） */
const WHOLE_WORLD_FILES = new Set(['WorldTypes.ts', 'WorldEntities.ts']);

/**
 * 項目を選ばずに IWorldState を受け取る型注釈を数える。
 * @param node 調べる構文木
 * @returns 件数
 */
function countWholeWorldTypes(node: ts.Node): number {
  let count = 0;
  const isWhole =
    ts.isTypeReferenceNode(node) &&
    node.typeName.getText() === 'IWorldState' &&
    !(ts.isTypeReferenceNode(node.parent) && node.parent.typeName.getText() === 'Pick');
  if (isWhole) count += 1;
  ts.forEachChild(node, (child) => {
    count += countWholeWorldTypes(child);
  });
  return count;
}

it('ゲーム内の各処理は IWorldState を丸ごと受け取らず、使う項目だけの型で受け取る', () => {
  const errors: string[] = [];
  for (const file of readdirSync(gameApp, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.ts') || WHOLE_WORLD_FILES.has(basename(file))) continue;
    const source = readFileSync(resolve(gameApp, file), 'utf8');
    if (!source.includes('IWorldState')) continue;
    const count = countWholeWorldTypes(ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true));
    if (count) errors.push(`${file} ${count}件`);
  }
  expect(errors).toEqual([]);
});
