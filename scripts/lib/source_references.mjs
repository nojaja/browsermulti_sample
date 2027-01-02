import { posix as path } from 'node:path';
import ts from 'typescript';

/** 相対指定の拡張子とディレクトリ入口を解決する。 */
export function sourcePath(sources, file, spec) {
  if (!spec.startsWith('.')) return;
  const base = path.join(path.dirname(file), spec.replace(/\.[jt]s$/, ''));
  return [base + '.ts', base + '/index.ts'].find((candidate) => Object.hasOwn(sources, candidate));
}

/** 索引と同じ入力だけで型検査器を作り、外部パッケージを探索しない。 */
export function sourceProgram(sources) {
  const options = { noLib: true, types: [], target: ts.ScriptTarget.Latest, module: ts.ModuleKind.ESNext };
  const host = ts.createCompilerHost(options);
  host.getCurrentDirectory = () => '';
  host.getSourceFile = (file) =>
    Object.hasOwn(sources, file) ? ts.createSourceFile(file, sources[file], options.target, true) : undefined;
  host.resolveModuleNames = (names, file) =>
    names.map((spec) => {
      const resolvedFileName = sourcePath(sources, file, spec);
      return resolvedFileName ? { resolvedFileName, extension: ts.Extension.Ts } : undefined;
    });
  return ts.createProgram(Object.keys(sources).sort(), options, host);
}

/** import 別名や再公開をたどって識別子の元の宣言を特定する。 */
export function originalSymbol(checker, node) {
  const symbol = checker.getSymbolAtLocation(node);
  return symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

/** 指定の入口が実際に参照される位置をファイルごとにまとめる。 */
export function referenceLocations(program, targets, classify = false) {
  const checker = program.getTypeChecker();
  const result = new Map();
  for (const tree of program.getSourceFiles()) {
    const lines = new Set();
    const types = new Set();
    /** import と再公開の宣言は利用箇所から除く。 */
    function visit(node) {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
      if (ts.isIdentifier(node)) {
        const symbol = originalSymbol(checker, node);
        if (
          symbol?.declarations?.some(
            (d) => d.name !== node && targets.has(d.getSourceFile().fileName + '#' + symbol.name),
          )
        ) {
          const group = classify && (ts.isPartOfTypeNode(node) || ts.isTypeQueryNode(node.parent)) ? types : lines;
          group.add(tree.getLineAndCharacterOfPosition(node.getStart()).line + 1);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(tree);
    if (lines.size) result.set((classify ? '値 ' : '') + tree.fileName, [...lines]);
    if (types.size) result.set('型 ' + tree.fileName, [...types]);
  }
  return [...result].sort(([a], [b]) => a.localeCompare(b)).map(([file, lines]) => file + ':' + lines.join(','));
}
