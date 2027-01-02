import { posix as path } from 'node:path';
import ts from 'typescript';
import { referenceLocations, sourceProgram, sourcePath } from './source_references.mjs';

const header = '<!-- npm run docs で自動生成。分類と代表テストは scripts/implementation_index.json で編集 -->';

/** 関数・型・クラスの定義位置を収集する。呼び出しとコメントは定義に含めない。 */
function declarations(file, text, tagged) {
  const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const lines = new Map();
  /** 非公開メソッドと関数内のローカル関数も調べる。 */
  function visit(node) {
    if (
      node.name &&
      ts.isIdentifier(node.name) &&
      (ts.isFunctionDeclaration(node) ||
        ts.isMethodDeclaration(node) ||
        ts.isVariableDeclaration(node) ||
        ts.isClassDeclaration(node) ||
        ts.isInterfaceDeclaration(node) ||
        ts.isEnumDeclaration(node) ||
        ts.isTypeAliasDeclaration(node))
    ) {
      const name = node.name.text;
      const line = tree.getLineAndCharacterOfPosition(node.name.getStart(tree)).line + 1;
      lines.set(name, lines.has(name) ? null : line);
      if (tagged) collectFeature(node, file, name, tagged);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return lines;
}

/** 機能指定のある宣言を、短い説明と代表テスト付きで収集する。 */
function collectFeature(node, file, name, tagged) {
  const tags = ts.getJSDocTags(node);
  const feature = tags.find((tag) => tag.tagName.text === 'feature');
  if (!feature) return;
  const id = feature.comment?.trim();
  const summary = ts.getTextOfJSDocComment(feature.parent.comment)?.split('\n')[0].trim();
  const tests = tags
    .filter((tag) => tag.tagName.text === 'test')
    .map((tag) => tag.comment)
    .join(' ')
    .trim();
  if (!tagged.has(id) || !summary || !tests) {
    throw new Error(`${file} / ${name} の @feature ${id}、説明、@test を確認してください`);
  }
  const module = file.slice('src/'.length, -3);
  tagged.get(id).push([summary.replaceAll('|', '&#124;'), '@' + module + '.' + name, 'JSDoc から抽出', tests]);
}

/** 公開名を元の宣言に対応付け、別名や多段の再公開にも対応する。 */
function reexports(program) {
  const checker = program.getTypeChecker();
  const links = new Map();
  for (const tree of program.getSourceFiles()) {
    const module = checker.getSymbolAtLocation(tree);
    if (!module) continue;
    const exports = new Map();
    for (const entry of checker.getExportsOfModule(module)) {
      const symbol = entry.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(entry) : entry;
      const source = symbol.declarations?.[0]?.getSourceFile().fileName;
      if (source && source !== tree.fileName) exports.set(entry.name, { source, name: symbol.name });
    }
    if (exports.size) links.set(tree.fileName, exports);
  }
  return links;
}

/** 静的 import と文字列を指定した動的 import の対象を抽出する。 */
function testImports(tree) {
  const imports = [];
  const names = new Set();
  /** import 宣言だけの識別子は使用として数えない。 */
  function visit(node) {
    if (ts.isImportDeclaration(node)) {
      const bindings = node.importClause?.namedBindings;
      imports.push({
        spec: node.moduleSpecifier.text,
        items: bindings && ts.isNamedImports(bindings) ? bindings.elements : undefined,
      });
      return;
    }
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      imports.push({ spec: node.arguments[0].text });
    }
    if (ts.isIdentifier(node)) names.add(node.text);
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return { imports, names };
}

/** 直接参照と再公開経由のテストを元のソース別に集約する。 */
function testReferences(tests, sources, program) {
  const bySource = new Map();
  const links = reexports(program);
  for (const file of Object.keys(tests).sort()) {
    const { imports, names } = testImports(ts.createSourceFile(file, tests[file], ts.ScriptTarget.Latest));
    /** 同一テストで複数の別名が使われた場合も統合する。 */
    function record(source) {
      if (!bySource.has(source)) bySource.set(source, new Map());
      const refs = bySource.get(source);
      if (!refs.has(file)) refs.set(file, new Set(names));
      return refs.get(file);
    }
    for (const { spec, items } of imports) {
      const source = sourcePath(sources, file, spec);
      if (!source) continue;
      const refs = record(source);
      const used = items
        ? items.filter((item) => names.has(item.name.text)).map((item) => (item.propertyName ?? item.name).text)
        : names;
      for (const name of used) {
        refs.add(name);
        const original = links.get(source)?.get(name);
        if (original) record(original.source).add(original.name);
      }
    }
  }
  return bySource;
}

/** 同名が複数ある場合はディレクトリを指定させ、誤ったリンクを防ぐ。 */
function resolveFile(files, key, suffix) {
  const matches = files.filter((file) => file.endsWith('/' + key + suffix));
  if (matches.length !== 1)
    throw new Error(`${key}${suffix} の候補が ${matches.length} 件です。 ${matches.join(', ')}`);
  return matches[0];
}

/** 変更項目の参照を解決し、入口・影響先を直接使う追加テストを抽出する。 */
function renderRow([label, entry, impact, testKeys], context, feature) {
  const { id } = feature;
  const { sources, tests, lines, refs } = context;
  if (!label || !entry || !impact || !testKeys?.trim()) throw new Error('変更内容・入口・影響先・代表テストが必要です');
  const selected = testKeys
    .trim()
    .split(/\s+/)
    .map((key) => resolveFile(Object.keys(tests), key, '.test.ts'));
  const extra = new Map();
  const targets = new Set();
  /** モジュールの短縮名と宣言名をソースへのリンクに置き換える。 */
  function link(text, primary) {
    return text.replace(/@([\w/-]+)(?:\.(\w+))?/g, (token, module, name) => {
      const file = resolveFile(Object.keys(sources), module, '.ts');
      context.folders?.get(path.dirname(file))?.links.add(`[${feature.title}](${id}.md)`);
      if (!lines.has(file)) lines.set(file, declarations(file, sources[file]));
      const line = lines.get(file).get(name);
      if (name && !line) throw new Error(`${token} の定義を一意に特定できません (${file})`);
      if (primary && name) targets.add(file + '#' + name);
      for (const [test, names] of refs.get(file) ?? []) {
        if ((name && !names.has(name)) || selected.includes(test) || extra.has(test)) continue;
        extra.set(test, primary ? '入口' : '影響先');
      }
      return `[${path.basename(token.slice(1))}](../../${file}${line ? '#L' + line : ''})`;
    });
  }
  const first = link(entry, true);
  const next = link(impact, false);
  /** テスト名から対象スイートを開けるようにする。 */
  function testLink(file) {
    return `[${file.slice(6, -8)}](../../${file})`;
  }
  context.onRow?.({ feature, label, first, next, selected, extra, targets });
  const candidates = [...extra.keys()].sort().map((file) => extra.get(file) + ' ' + testLink(file));
  let more = extra.size ? ' ／ 自動 ' + candidates.join('、') : '';
  if (extra.size > 3) {
    const key = entry.match(/@([\w/-]+(?:\.\w+)?)/)?.[1] ?? 'entry';
    const base = 'tests-' + id + '-' + key.toLowerCase().replace(/[./]/g, '-');
    let anchor = base;
    for (let n = 2; context.anchors.has(anchor); n++) anchor = base + '-' + n;
    context.anchors.add(anchor);
    context.additional.push(
      `## ${anchor}\n\n${label}\n\n` + candidates.map((candidate) => '- ' + candidate).join('\n'),
    );
    more = ` ／ [自動 ${extra.size}件](additional-tests.md#${anchor})`;
  }
  return `| ${label} | ${first} | ${next} | ${selected.map(testLink).join('、')}${more} |`;
}

/** 同じ入力から常に同じ順序で、目次と各機能ページを組み立てる。 */
export function renderIndex(features, sources, tests, onRow, program = sourceProgram(sources)) {
  if (!features.length) throw new Error('機能定義が空です');
  const reverse = new Map(
    Object.keys(tests)
      .sort()
      .map((file) => [file, []]),
  );
  const context = {
    /** 各テストの掲載先と選定理由を記録する。 */
    onRow:
      onRow ??
      (({ feature, label, selected, extra }) => {
        for (const file of [...selected, ...extra.keys()]) {
          const role = selected.includes(file) ? '代表' : extra.get(file) + '候補';
          reverse.get(file).push(role + ' [' + feature.title + '](' + feature.id + '.md) ' + label);
        }
      }),
    sources,
    tests,
    lines: new Map(),
    refs: testReferences(tests, sources, program),
    additional: [],
    anchors: new Set(),
    folders: onRow ? undefined : sourceFolders(sources),
  };
  const tagged = new Map(features.map((feature) => [feature.id, []]));
  for (const file of Object.keys(sources).sort()) {
    if (sources[file].includes('@feature')) context.lines.set(file, declarations(file, sources[file], tagged));
  }
  const pages = {};
  const groups = new Map();
  for (const feature of features) {
    const { id, group, title, keywords, specs, rows, note } = feature;
    if (
      !/^[a-z][a-z0-9-]*$/.test(id) ||
      pages[id + '.md'] ||
      id === 'tests' ||
      id === 'additional-tests' ||
      id === 'shared-sources' ||
      id === 'long-functions' ||
      id === 'source-tree' ||
      !(rows.length || tagged.get(id).length)
    )
      throw new Error('機能IDまたは行が不正です ' + id);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(`| [${title}](${id}.md) | ${keywords} |`);
    const body = [...rows, ...tagged.get(id)].map((row) => {
      try {
        return renderRow(row, context, feature);
      } catch (error) {
        throw new Error(`${id} / ${row[0]} — ${error.message}`, { cause: error });
      }
    });
    pages[id + '.md'] = [
      header,
      '# ' + title,
      '',
      '[機能別索引](INDEX.md) ｜ 関連仕様 ' + specs,
      '',
      '| 変更内容 | 最初に読む箇所 | 変更に応じて確認する箇所 | 関連テスト |',
      '| --- | --- | --- | --- |',
      ...body,
      '',
      note,
      '',
    ].join('\n');
  }
  if (context.additional.length) {
    pages['additional-tests.md'] =
      [header, '# 追加テスト候補', '[機能別索引](INDEX.md)', ...context.additional].join('\n\n') + '\n';
  }
  const index = [
    header,
    '# 機能別の実装・テスト索引',
    '',
    '[ドキュメント目次](../INDEX.md) で仕様とADRを確認後、下の該当ページで変更内容に近い行を読む。入口のリンクは宣言位置を指す。影響先は変更に関係するものだけ辿る。',
    '',
    'テスト欄の先頭は代表例。「自動」は入口・影響先を直接または再公開経由で参照する追加候補（識別子による推定）。間接的な利用や仕様上の受け入れ条件も確認する。',
  ];
  for (const [group, rows] of groups)
    index.push('', '## ' + group, '', '| 機能 | 探す内容 |', '| --- | --- |', ...rows);
  const common = sharedSources(program, sources, context.refs);
  if (common.length) {
    index.push('', '[参照の多い共通部品](shared-sources.md)');
    pages['shared-sources.md'] = [
      header,
      '# 参照の多い共通部品',
      '',
      '[機能別索引](INDEX.md) ｜ 型・再公開を含む直接の利用元が20件以上、または関連テスト候補が30件以上のファイル。',
      '',
      '| ソース | 利用元 | テスト候補 |',
      '| --- | ---: | ---: |',
      ...common,
      '',
    ].join('\n');
  }
  if (!onRow) {
    index.push('', '[通常テストの逆引き](tests.md)');
    const missing = [...reverse.values()].filter((links) => !links.length).length;
    pages['tests.md'] = [
      header,
      '# 通常テストの逆引き',
      '',
      '[機能別索引](INDEX.md) ｜ 全' + reverse.size + '件、未分類' + missing + '件',
      '',
      '| テスト | 機能と変更内容 |',
      '| --- | --- |',
      ...[...reverse].map(
        ([file, links]) => '| [' + file.slice(6) + '](../../' + file + ') | ' + (links.join(' ／ ') || '未分類') + ' |',
      ),
      '',
    ].join('\n');
    index.push('', '[ソースのフォルダ構成](source-tree.md)');
    pages['source-tree.md'] = sourceTree(context.folders);
    index.push('', '[100行以上の関数とメソッド](long-functions.md)');
    pages['long-functions.md'] = longFunctions(program);
  }
  pages['INDEX.md'] = [...index, '', '[検索例と更新方法](../implementation-guide.md)', ''].join('\n');
  return pages;
}

/** 索引対象ファイルの親を含む各フォルダに、直下の件数と機能の集合を用意する。 */
function sourceFolders(sources) {
  const folders = new Map();
  for (const file of Object.keys(sources).sort()) {
    const direct = path.dirname(file);
    let dir = direct;
    while (dir !== path.dirname(dir) && !folders.has(dir)) {
      folders.set(dir, { count: 0, links: new Set() });
      dir = path.dirname(dir);
    }
    if (folders.has(direct)) folders.get(direct).count++;
  }
  return folders;
}

/** 機能別索引の入口・影響先をフォルダから逆引きできる一覧を生成する。 */
function sourceTree(folders) {
  return [
    header,
    '# ソースのフォルダ構成',
    '',
    '[設計と責務](../architecture.md) ｜ [機能別索引](INDEX.md) ｜ 件数は直下の索引対象 TypeScript ファイル。機能欄は直下のファイルを入口・影響先に指定したページ。',
    '',
    '| フォルダ | 直下の件数 | 関連機能 |',
    '| --- | ---: | --- |',
    ...[...folders.keys()].sort().map((dir) => {
      const { count, links } = folders.get(dir);
      return `| [${dir}](../../${dir}/) | ${count} | ${[...links].join(' ／ ') || '—'} |`;
    }),
    '',
  ].join('\n');
}

/** 本体のある関数を宣言開始から末尾までの物理行数で集計する。 */
function longFunctions(program) {
  const rows = [];
  for (const tree of program.getSourceFiles()) {
    /** ネストした関数やコールバックも独立して数える。 */
    function visit(node) {
      if (ts.isFunctionLike(node) && node.body) {
        const start = tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;
        const count = tree.getLineAndCharacterOfPosition(node.end - 1).line + 2 - start;
        if (count >= 100) {
          const parent = node.parent;
          const owner = ts.isClassLike(parent) && parent.name ? parent.name.text + '.' : '';
          const name = ts.isConstructorDeclaration(node)
            ? 'constructor'
            : (node.name?.getText(tree) ?? parent.name?.getText(tree) ?? '無名関数');
          rows.push({
            count,
            start,
            file: tree.fileName,
            label: owner + name.replaceAll('|', '\\|').replace(/\s+/g, ' '),
          });
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(tree);
  }
  rows.sort((a, b) => b.count - a.count || (a.file === b.file ? a.start - b.start : a.file < b.file ? -1 : 1));
  return [
    header,
    '# 100行以上の関数とメソッド',
    '',
    '[機能別索引](INDEX.md) ｜ 宣言開始から末尾までの物理行数。内部の空行やコメントも含む。',
    '',
    '| 行数 | 関数 | ソース |',
    '| ---: | --- | --- |',
    ...rows.map(({ count, label, file, start }) => `| ${count} | ${label} | [${file}](../../${file}#L${start}) |`),
    '',
  ].join('\n');
}

/** 宣言リンクをエディタで開けるファイル名と行番号に変換する。 */
function compactLinks(text) {
  return text.replace(
    /\[([^\]]+)\]\(\.\.\/\.\.\/([^)]+)\)/g,
    (_, label, target) => label + ' ' + target.replace('#L', ':'),
  );
}

/** 宣言の import、再公開、動的 import から利用元を重複なく逆引きする。 */
function importersBySource(program, sources) {
  const users = new Map();
  for (const tree of program.getSourceFiles()) {
    for (const spec of tree.imports ?? []) {
      const target = sourcePath(sources, tree.fileName, spec.text);
      if (!target) continue;
      if (!users.has(target)) users.set(target, new Set());
      users.get(target).add(tree.fileName);
    }
  }
  return users;
}

/** ファイルサイズに関係なく影響範囲の大きい共通部品を別ページにまとめる。 */
function sharedSources(program, sources, refs) {
  const users = importersBySource(program, sources);
  const rows = [];
  for (const file of Object.keys(sources).sort()) {
    const count = users.get(file)?.size ?? 0;
    const suites = refs.get(file)?.size ?? 0;
    if (count >= 20 || suites >= 30)
      rows.push('| [' + file + '](../../' + file + ') | ' + count + ' | ' + suites + ' |');
  }
  return rows;
}

/** 一覧の先頭だけを示し、残りは件数にまとめる。 */
function shorten(items, limit) {
  return items.slice(0, limit).join(' ') + (items.length > limit ? ' ほか' + (items.length - limit) + '件' : '');
}

/** 公開宣言とクラスのメンバーの行（関数内のローカル変数を除く）。 */
const OUTLINE = /^(?:export | {2}(?!const |let |var )\S)/;

/** 索引に無い語を宣言名とパスから探し、利用元と直接参照するテストを最大5ファイルまで示す。 */
function searchDeclarations(sources, tests, words, program) {
  const found = [];
  for (const file of Object.keys(sources).sort()) {
    const inPath = words.every((word) => file.toLowerCase().includes(word));
    const lines = sources[file].split('\n');
    if (!inPath && !words.every((word) => (file + sources[file]).toLowerCase().includes(word))) continue;
    const names = [...declarations(file, sources[file])].filter(
      ([name, line]) =>
        line &&
        (inPath
          ? OUTLINE.test(lines[line - 1])
          : words.every((word) => (file + '.' + name).toLowerCase().includes(word))),
    );
    if (inPath || names.length) found.push({ file, names });
  }
  if (!found.length) return '0件';
  const exact = ({ file }) => words.includes(path.basename(file, '.ts').toLowerCase());
  found.sort((a, b) => Number(exact(b)) - Number(exact(a)));
  const refs = testReferences(tests, sources, program);
  const importers = importersBySource(program, sources);
  const blocks = found.slice(0, 5).map(({ file, names }) => {
    const users = [...(importers.get(file) ?? [])].sort();
    const suites = [...(refs.get(file)?.keys() ?? [])];
    return [
      file,
      '宣言  ' +
        shorten(
          names.map(([name, line]) => name + ':' + line),
          8,
        ),
      '利用元 ' + users.length + '件  ' + shorten(users, 5),
      'テスト ' + suites.length + '件  ' + shorten(suites, 5),
    ].join('\n');
  });
  const more = found.length > 5 ? '（先頭5件を表示。検索語を追加して絞り込めます）' : '';
  return ['索引は0件。宣言・パスの一致 ' + found.length + '件' + more, ...blocks].join('\n');
}

/** 索引のどのページからも辿れない、指定文字数以上のソースを挙げる。 */
export function findUnlistedSources(pages, sources, minLength) {
  const { 'long-functions.md': _report, ...listed } = pages;
  const text = Object.values(listed).join('\n');
  return Object.keys(sources)
    .sort()
    .filter(
      (file) => sources[file].length >= minLength && !new RegExp('/' + file.replaceAll('.', '\\.') + '[)#]').test(text),
    );
}

/** 生成途中の行を全検索語で絞り、代表テストと影響先を最大5件まで表示する。 */
export function searchIndex(features, sources, tests, terms) {
  const words = terms.map((term) => term.trim().toLowerCase()).filter(Boolean);
  if (!words.length) throw new Error('--find に検索語を指定してください');
  const hits = [];
  const program = sourceProgram(sources);
  renderIndex(
    features,
    sources,
    tests,
    ({ feature, label, first, next, selected, extra, targets }) => {
      const text = [feature.id, feature.title, feature.keywords, label, first, next, ...selected, ...extra.keys()]
        .join(' ')
        .toLowerCase();
      if (!words.every((word) => text.includes(word))) return;
      if (hits.length >= 5) {
        hits.push('');
        return;
      }
      const users = targets.size ? referenceLocations(program, targets) : [];
      hits.push(
        [
          feature.id + ' / ' + label,
          '入口  ' + compactLinks(first),
          ...(extra.size
            ? [
                '候補  ' +
                  shorten(
                    [...extra].map(([file, reason]) => reason + ' ' + file),
                    5,
                  ),
              ]
            : []),
          ...(users.length ? ['参照  ' + shorten(users, 5)] : []),
          '影響  ' + compactLinks(next),
          '代表  ' + selected.join(' ') + (extra.size ? '  （追加候補 ' + extra.size + '件）' : ''),
        ].join('\n'),
      );
    },
    program,
  );
  if (!hits.length) {
    const matches = Object.keys(tests).filter((file) => words.every((word) => file.toLowerCase().includes(word)));
    if (matches.length) return ['テスト ' + matches.length + '件', ...matches.sort().slice(0, 5)].join('\n');
    return searchDeclarations(sources, tests, words, program);
  }
  const summary = hits.length + '件' + (hits.length > 5 ? '（先頭5件を表示。検索語を追加して絞り込めます）' : '');
  return [summary, ...hits.slice(0, 5)].join('\n');
}

/** 最上位宣言とクラスメンバーを対象にし、関数内部の同名変数を除外する。 */
function moduleMembers(tree) {
  const members = [];
  for (const node of tree.statements) {
    if (ts.isVariableStatement(node)) members.push(...node.declarationList.declarations);
    else if (node.name) members.push(node);
    if (ts.isClassDeclaration(node) || ts.isInterfaceDeclaration(node)) members.push(...node.members);
  }
  return members.filter((n) => n.name && ts.isIdentifier(n.name));
}

/** 見出し、JSDoc付きの宣言、利用元のいずれかを選んで表示する。 */
export function inspectSource(sources, mode, query, tests = {}) {
  if (!query?.trim()) throw new Error('ファイル名または宣言名を指定してください');
  if (mode === '--outline') {
    const file = resolveFile(Object.keys(sources), query.replace(/^src\//, '').replace(/\.ts$/, ''), '.ts');
    const tree = ts.createSourceFile(file, sources[file], ts.ScriptTarget.Latest, true);
    return [
      file,
      ...moduleMembers(tree).map(
        (n) => n.name.text + ':' + (tree.getLineAndCharacterOfPosition(n.name.getStart()).line + 1),
      ),
    ].join('\n');
  }
  const pos = query.lastIndexOf('.');
  const name = query.slice(pos + 1);
  const files =
    pos < 0
      ? Object.keys(sources)
      : [resolveFile(Object.keys(sources), query.slice(0, pos).replace(/^src\//, ''), '.ts')];
  const matches = [];
  for (const file of files) {
    if (!sources[file].includes(name)) continue;
    const tree = ts.createSourceFile(file, sources[file], ts.ScriptTarget.Latest, true);
    for (const node of moduleMembers(tree)) if (node.name.text === name) matches.push({ file, node, tree });
  }
  if (matches.length !== 1)
    throw new Error(query + ' の候補 ' + matches.length + '件 ' + matches.map((m) => m.file).join(' '));
  const { file, node, tree } = matches[0];
  const head = file + ':' + (tree.getLineAndCharacterOfPosition(node.name.getStart()).line + 1);
  if (mode === '--callers') {
    const program = sourceProgram(sources);
    const users = referenceLocations(program, new Set([file + '#' + name]), true);
    const refs = testReferences(tests, sources, program).get(file);
    const suites = [...(refs ?? [])].filter(([, names]) => names.has(name)).map(([test]) => test);
    return [head, users.length + '件', ...users, 'テスト候補 ' + suites.length + '件', ...suites].join('\n');
  }
  const declaration = ts.isVariableDeclaration(node) ? node.parent.parent : node;
  return head + '\n' + tree.text.slice(declaration.getStart(tree, true), declaration.end);
}

/** 相対パスか一意の末尾名からテストファイルを解決する。 */
export function suiteFile(files, query) {
  if (!query) throw new Error('テストファイル名を指定してください');
  const key = query
    .replaceAll('\\', '/')
    .replace(/^(?:\.\/)?tests\//, '')
    .replace(/\.test\.ts$/, '');
  return resolveFile(files, key, '.test.ts');
}

/** 修飾子・表データを取り除き、テスト宣言の種類を調べる。 */
function suiteKind(expression) {
  let node = expression;
  while (ts.isPropertyAccessExpression(node) || ts.isCallExpression(node) || ts.isTaggedTemplateExpression(node)) {
    node = ts.isTaggedTemplateExpression(node) ? node.tag : node.expression;
  }
  return ts.isIdentifier(node) && ['describe', 'suite', 'it', 'test'].includes(node.text) ? node.text : undefined;
}

/** 見出しと行番号を列挙し、検索時には一致したテスト本文だけを抜粋する。 */
export function inspectTests(tests, query, terms = []) {
  const file = suiteFile(Object.keys(tests), query);
  const tree = ts.createSourceFile(file, tests[file], ts.ScriptTarget.Latest);
  const rows = [];
  /** テストの入れ子を保ち、表データの呼び出しを二重に数えない。 */
  function visit(node, parents) {
    const kind = ts.isCallExpression(node) && suiteKind(node.expression);
    if (!kind || !node.arguments.length) {
      ts.forEachChild(node, (child) => visit(child, parents));
      return;
    }
    const title = node.arguments[0];
    const label = ts.isStringLiteralLike(title) ? title.text : title.getText(tree).replace(/\s+/g, ' ').slice(0, 100);
    const names = [...parents, label];
    const scope = kind === 'describe' || kind === 'suite';
    const line = tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;
    const name = names.join(' > ');
    if (!terms.length) rows.push(line + '  ' + '  '.repeat(parents.length) + kind + ' ' + label);
    else if (!scope && terms.every((term) => name.toLowerCase().includes(term.toLowerCase()))) {
      rows.push(file + ':' + line + ' ' + name + '\n' + node.getText(tree));
    }
    if (scope) for (const arg of node.arguments) visit(arg, names);
  }
  visit(tree, []);
  return [file + ' ' + rows.length + '件', ...(terms.length ? rows.slice(0, 5) : rows)].join('\n');
}

/** テスト用部品ごとに相対 import・再公開の逆方向をたどり、通常テストを重複なく集計する。 */
export function helperUsage(files) {
  const users = new Map(
    Object.keys(files)
      .sort()
      .map((file) => [file, new Set()]),
  );
  for (const [file, text] of Object.entries(files)) {
    const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
    const { imports } = testImports(tree);
    for (const stmt of tree.statements) {
      if (ts.isExportDeclaration(stmt) && stmt.moduleSpecifier) imports.push({ spec: stmt.moduleSpecifier.text });
    }
    for (const { spec } of imports) users.get(sourcePath(files, file, spec))?.add(file);
  }
  const result = new Map();
  for (const [helper, first] of users) {
    if (helper.endsWith('.test.ts')) continue;
    const seen = new Set(first);
    for (const file of seen) for (const caller of users.get(file)) seen.add(caller);
    const direct = [];
    const indirect = [];
    for (const file of [...seen].sort()) {
      if (file.endsWith('.test.ts')) (first.has(file) ? direct : indirect).push(file);
    }
    result.set(helper, { direct, indirect });
  }
  return result;
}

/** 依存数の一覧と指定した部品の利用テストを表示する。 */
export function helperReport(files, query) {
  const usage = helperUsage(files);
  if (query) {
    const file = resolveFile([...usage.keys()], query.replace(/^tests\//, '').replace(/\.ts$/, ''), '.ts');
    const { direct, indirect } = usage.get(file);
    return [file, '直接 ' + direct.length + '件', ...direct, '間接 ' + indirect.length + '件', ...indirect].join('\n');
  }
  return [
    header,
    '# テスト用部品の利用元',
    '',
    '[機能別索引](INDEX.md) ｜ 通常テストのファイル数。型参照を含む。',
    '',
    '| 部品 | 直接 | 間接のみ |',
    '| --- | ---: | ---: |',
    ...[...usage].map(
      ([file, { direct, indirect }]) =>
        '| [' + file + '](../../' + file + ') | ' + direct.length + ' | ' + indirect.length + ' |',
    ),
    '',
  ].join('\n');
}

/** Vitest の外部スナップショットを実行せず、代入式の文字列リテラルだけを取り出す。 */
function snapshotEntries(text) {
  const tree = ts.createSourceFile('snapshot.js', text, ts.ScriptTarget.Latest);
  const entries = new Map();
  for (const node of tree.statements) {
    const expr = ts.isExpressionStatement(node) && node.expression;
    if (!expr || !ts.isBinaryExpression(expr) || !ts.isElementAccessExpression(expr.left)) continue;
    const key = expr.left.argumentExpression;
    if (
      expr.left.expression.getText(tree) !== 'exports' ||
      !ts.isStringLiteralLike(key) ||
      !ts.isStringLiteralLike(expr.right)
    )
      continue;
    const body = expr.right
      .getText(tree)
      .slice(1, -1)
      .replace(/^\r?\n|\r?\n$/g, '')
      .replaceAll('\r\n', '\n');
    const line = tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;
    entries.set(key.text, { body, line });
  }
  return entries;
}

/** 見出し一覧、または HEAD から追加・変更・削除した項目だけを表示する。 */
function snapshotOutline(entries, previous) {
  const baseline = previous === undefined ? undefined : snapshotEntries(previous);
  const rows = [];
  for (const [name, { body, line }] of entries) {
    if (baseline?.get(name)?.body === body) continue;
    const status = baseline ? (baseline.has(name) ? '変更 ' : '追加 ') : '';
    rows.push(status + line + '行目 ' + name + ' (' + body.split('\n').length + '行)');
  }
  if (baseline) for (const name of baseline.keys()) if (!entries.has(name)) rows.push('削除 ' + name);
  return [rows.length + '件', ...rows].join('\n');
}

/** 一意に選んだ値を先頭からの行番号で切り出し、大きな数値列の出力を抑える。 */
export function inspectSnapshots(text, query, start = 1, count = 30, previous) {
  const entries = snapshotEntries(text);
  if (!query) return snapshotOutline(entries, previous);
  const names = entries.has(query) ? [query] : [...entries.keys()].filter((name) => name.includes(query));
  if (names.length !== 1) throw new Error('候補が' + names.length + '件です。' + names.slice(0, 5).join('、'));
  const lines = entries.get(names[0]).body.split('\n');
  if (![start, count].every((n) => Number.isSafeInteger(n) && n > 0) || start > lines.length)
    throw new Error('開始行と行数を確認してください');
  const excerpt = lines.slice(start - 1, start - 1 + count);
  return [
    names[0] + ' ' + start + '〜' + (start + excerpt.length - 1) + '行 / 全' + lines.length + '行',
    ...excerpt,
  ].join('\n');
}
