import { describe, expect, it } from 'vitest';
import {
  inspectSnapshots,
  helperUsage,
  inspectTests,
  inspectSource,
  findUnlistedSources,
  renderIndex,
  searchIndex,
} from '../../scripts/lib/implementation_index.mjs';

const feature = {
  id: 'drive',
  group: 'ゲーム',
  title: '運転',
  keywords: '操作',
  specs: '[仕様](../specs/drive.md)',
  rows: [['発進', '@Car.start', '停止は @Car.stop', 'scenario']],
  note: '補足',
};
const car = 'export class Car {\n private start() {}\n stop() {}\n}';
const sources = { 'src/moved/Car.ts': car };
const tests = {
  'tests/flow/scenario.test.ts': 'it("操作", () => {});',
  'tests/car.test.ts': "import { Car } from '../src/moved/Car'; new Car().start();",
  'tests/other.test.ts': "// import { Car } from '../src/moved/Car'; start()",
};

describe('機能別索引', () => {
  it('移動後のパスと非公開メソッドの位置を解決し、代表テストと直接参照するテストを区別する', () => {
    const pages = renderIndex([feature], sources, tests);
    expect(pages['INDEX.md']).toContain('[運転](drive.md)');
    expect(pages['drive.md']).toContain('../../src/moved/Car.ts#L2');
    expect(pages['drive.md']).toContain('../../tests/flow/scenario.test.ts');
    expect(pages['drive.md']).toContain('../../tests/car.test.ts');
    expect(pages['drive.md']).not.toContain('other.test.ts');
    expect(renderIndex([feature], sources, tests)).toEqual(pages);
  });

  it('コメントや呼び出しだけ残ったメソッドを定義と誤認しない', () => {
    expect(() =>
      renderIndex([feature], { 'src/Car.ts': 'class Car { stop(){ this.start(); } } // start' }, tests),
    ).toThrow('Car.start');
  });

  it('同名のファイルを推測で選ばない', () => {
    expect(() => renderIndex([feature], { ...sources, 'src/Car.ts': car }, tests)).toThrow('Car');
  });

  it('消えた代表テストを報告する', () => {
    expect(() => renderIndex([feature], sources, {})).toThrow('scenario');
  });
});

it('JSDocで機能と代表テストを指定した宣言は移動後も同じページに載る', () => {
  const tagged = {
    ...sources,
    'src/game-app/brake/Brake.ts': '/** 減速する\n * @feature drive\n * @test scenario\n */\nexport function slow() {}',
  };
  const page = renderIndex([feature], tagged, tests)['drive.md'];
  expect(page).toContain('減速する');
  expect(page).toContain('../../src/game-app/brake/Brake.ts#L5');
  expect(page.match(/scenario\.test\.ts/g)).toHaveLength(2);
  expect(() => renderIndex([{ ...feature, id: 'other' }], tagged, tests)).toThrow('drive');
});

it('多数の候補は別ページにまとめ、入口の行から参照できる', () => {
  const direct = Object.fromEntries(
    Array.from({ length: 4 }, (_, i) => [`tests/case${i}.test.ts`, tests['tests/car.test.ts']]),
  );
  const many = { ...tests, ...direct };
  const pages = renderIndex([feature], sources, many);
  expect(pages['drive.md']).toContain('additional-tests.md#tests-drive-car-start');
  expect(pages['drive.md']).not.toContain('case1.test.ts');
  expect(pages['additional-tests.md']).toContain('## tests-drive-car-start');
  expect(pages['additional-tests.md']).toContain('../../tests/case1.test.ts');
  const after = renderIndex([{ ...feature, id: 'other' }, feature], sources, many);
  expect(after['drive.md']).toBe(pages['drive.md']);
  expect(after['other.md']).toContain('#tests-other-car-start');
});

it('名前付き import の別名は利用されたモジュールにだけ対応付ける', () => {
  const pages = renderIndex(
    [feature],
    { 'src/moved/Car.ts': 'export function start() {} export function stop() {}' },
    {
      'tests/flow/scenario.test.ts': tests['tests/flow/scenario.test.ts'],
      'tests/alias.test.ts': "import {start as go} from '../src/moved/Car.js'; go();",
      'tests/unused.test.ts': "import {start as go} from '../src/moved/Car';",
      'tests/unrelated.test.ts': "import {stop} from '../src/moved/Car'; import {start as go} from './helper'; go();",
    },
  );
  expect(pages['drive.md']).toContain('alias.test.ts');
  expect(pages['drive.md']).not.toMatch(/unused\.test|unrelated\.test/);
});

it('機能名と関数名を組み合わせて入口・影響先・代表テストだけを読む', () => {
  const data = [{ ...feature, rows: [...feature.rows, ['停止', '@Car.stop', '@Car', 'scenario']] }];
  const result = searchIndex(data, sources, tests, ['運転', 'CAR.START']);
  expect(result).toContain('drive / 発進');
  expect(result).toContain('src/moved/Car.ts:2');
  expect(result).toContain('停止は Car.stop');
  expect(result).toContain('tests/flow/scenario.test.ts');
  expect(result).not.toMatch(/drive \/ 停止|\]\(/);
  expect(searchIndex(data, sources, tests, ['tests/car.test.ts'])).toContain('drive / 発進');
  expect(searchIndex(data, sources, tests, ['未登録'])).toContain('0件');
  expect(() => searchIndex(data, sources, tests, [' '])).toThrow('検索語');
});

it('広い検索は先頭5件と総件数を表示する', () => {
  const data = Array.from({ length: 6 }, (_, i) => ({ ...feature, id: 'drive' + i }));
  const result = searchIndex(data, sources, tests, ['発進']);
  expect(result).toContain('6件');
  expect(result).toContain('drive4 / 発進');
  expect(result).not.toContain('drive5 / 発進');
});

it('索引に無い語は宣言とパスから探し、位置・利用元・直接参照するテストを示す', () => {
  const withUser = {
    ...sources,
    'src/moved/Wheel.ts': '/** 車輪 */\nexport function spinWheel() {}\nexport const HUB = 1;',
    'src/moved/Axle.ts': "import { spinWheel } from './Wheel';\nspinWheel();",
  };
  const suites = { ...tests, 'tests/wheel.test.ts': "import { HUB } from '../src/moved/Wheel'; HUB;" };
  const byName = searchIndex([feature], withUser, suites, ['SPINWHEEL']);
  expect(byName).toContain('索引は0件');
  expect(byName).toContain('src/moved/Wheel.ts');
  expect(byName).toContain('spinWheel:2');
  expect(byName).not.toContain('HUB');
  expect(byName).toContain('利用元 1件  src/moved/Axle.ts');
  expect(byName).toContain('tests/wheel.test.ts');
  expect(searchIndex([feature], withUser, suites, ['moved/wheel'])).toContain('HUB:3');
});

it('索引から辿れない大きなソースだけを挙げる', () => {
  const big = { ...sources, 'src/moved/Big.ts': 'x'.repeat(50), 'src/moved/Small.ts': 'x' };
  const pages = renderIndex([feature], big, tests);
  expect(findUnlistedSources(pages, big, 50)).toEqual(['src/moved/Big.ts']);
});

it('登録済みの入口も型で利用元を追い、同名の別メソッドとコメントを除く', () => {
  const result = searchIndex(
    [feature],
    {
      ...sources,
      'src/use.ts': "import {Car as Auto} from './moved/Car';\nnew Auto().start();\nnew Auto().start();",
      'src/unrelated.ts': 'const timer = {start(){}}; timer.start(); // new Car().start()',
    },
    tests,
    ['発進'],
  );
  expect(result).toContain('src/use.ts:2,3');
  expect(result).not.toContain('unrelated.ts');
});

it('ディレクトリの入口、別名再公開、全件再公開と動的importを追う', () => {
  const modules = {
    'src/moved/Car.ts': 'export function start() {} export function stop() {}',
    'src/api/index.ts': "export * from './public';",
    'src/api/public.ts': "export {start as run,stop} from '../moved/Car';",
  };
  const page = renderIndex([feature], modules, {
    'tests/scenario.test.ts': '',
    'tests/static.test.ts': "import {run as go} from '../src/api'; go();",
    'tests/dynamic.test.ts': "const {run} = await import('../src/api/index.js'); run();",
    'tests/stop.test.ts': "import {stop} from '../src/api'; stop();",
  })['drive.md'];
  expect(page).toContain('static.test.ts');
  expect(page).toContain('dynamic.test.ts');
  expect(page).toContain('影響先 [stop]');
  expect(page).not.toContain('入口 [stop]');
});

it('短くても利用元が20件以上または関連テストが30件以上なら共通部品の一覧に載る', () => {
  const shared = {
    ...sources,
    'src/shared.ts': 'export const a=1;',
    'src/helper.ts': 'export const b=2;',
    'src/rare.ts': 'export const c=3;',
  };
  const users = Object.fromEntries(
    Array.from({ length: 20 }, (_, i) => ['src/u' + i + '.ts', "import {a} from './shared'; a;"]),
  );
  const suites = Object.fromEntries(
    Array.from({ length: 30 }, (_, i) => ['tests/t' + i + '.test.ts', "import {b} from '../src/helper'; b;"]),
  );
  const pages = renderIndex([feature], { ...shared, ...users }, { ...tests, ...suites });
  expect(pages['INDEX.md']).toContain('shared-sources.md');
  expect(pages['shared-sources.md']).toContain('src/shared.ts');
  expect(pages['shared-sources.md']).toContain('src/helper.ts');
  expect(pages['shared-sources.md']).not.toContain('rare.ts');
});

it('宣言本体・見出し・参照位置を分けて取得し、曖昧な名前を拒否する', () => {
  const modules = {
    ...sources,
    'src/fn.ts': '/** 実行 */\nexport const run = () => { return 42; };\nexport const other = 0;',
    'src/main.ts': "import {run as go} from './fn';\ngo();",
  };
  const body = inspectSource(modules, '--symbol', 'fn.run');
  expect(body).toContain('/** 実行 */');
  expect(body).toContain('return 42;');
  expect(body).not.toContain('other');
  expect(inspectSource(modules, '--outline', 'Car')).toContain('start:2');
  expect(inspectSource(modules, '--callers', 'run')).toContain('src/main.ts:2');
  expect(() => inspectSource({ ...modules, 'src/sub/Car.ts': car }, '--symbol', 'Car.start')).toThrow('候補');
  expect(() => inspectSource(modules, '--symbol', 'fn.missing')).toThrow('候補');
});

it('共通部品の参照を値と型に分けて再公開経由のテストも絞り込む', () => {
  const modules = {
    ...sources,
    'src/api.ts': "export {Car as Auto} from './moved/Car';",
    'src/types.ts': "import type {Auto} from './api';\nexport type Parked=Auto;",
    'src/use.ts': "import {Auto} from './api';\nnew Auto();",
  };
  const result = inspectSource(modules, '--callers', 'Car.Car', {
    'tests/run.test.ts': "import {Auto} from '../src/api';new Auto()",
    'tests/no.test.ts': 'const Auto=1;',
  });
  expect(result).toContain('型 src/types.ts:2');
  expect(result).toContain('値 src/use.ts:2');
  expect(result).toContain('tests/run.test.ts');
  expect(result).not.toContain('tests/no.test.ts');
});

it('100行以上の関数を長い順に集計し、集計だけでは機能への登録とみなさない', () => {
  const file = 'src/Long.ts';
  const code = [
    'function short() {',
    ...Array(97).fill(''),
    '}',
    'class A {',
    'run() {',
    ...Array(98).fill(''),
    '}',
    '}',
    'const handle = () => {',
    ...Array(99).fill(''),
    '};',
  ].join('\n');
  const pages = renderIndex([feature], { ...sources, [file]: code }, tests);
  expect(pages['INDEX.md']).toContain('(long-functions.md)');
  const page = pages['long-functions.md'];
  expect(page).toContain('100 | A.run | [src/Long.ts](../../src/Long.ts#L101)');
  expect(page).toContain('101 | handle |');
  expect(page.indexOf('handle')).toBeLessThan(page.indexOf('A.run'));
  expect(page).not.toContain('short');
  expect(findUnlistedSources(pages, { [file]: code }, 1)).toEqual([file]);
});

it('ソース移動後のフォルダごとに直下の件数と実装を参照する機能を更新する', () => {
  const moved = { 'src/a/core/Car.ts': car, 'src/a/core/Other.ts': '', 'src/b/core/Misc.ts': '' };
  const pages = renderIndex([feature], moved, tests);
  expect(pages['INDEX.md']).toContain('(source-tree.md)');
  const tree = pages['source-tree.md'];
  expect(tree).toContain('[src/a/core](../../src/a/core/) | 2 | [運転](drive.md)');
  expect(tree).toContain('[src/b/core](../../src/b/core/) | 1 | —');
  expect(tree).toContain('[src/a](../../src/a/) | 0 | —');
  expect(tree).not.toContain('src/moved');
});

it('全テストの逆引きで代表・候補・未分類を識別する', () => {
  const page = renderIndex([feature], sources, tests)['tests.md'];
  expect(page).toMatch(/scenario.test.ts.*代表.*運転/);
  expect(page).toMatch(/car.test.ts.*候補.*運転/);
  expect(page).toMatch(/other.test.ts.*未分類/);
  expect(searchIndex([feature], sources, tests, ['other.test.ts'])).toContain('tests/other.test.ts');
});

it('影響先だけを呼ぶテストも理由付きで逆引きできる', () => {
  const suites = { ...tests, 'tests/brake.test.ts': "import { Car } from '../src/moved/Car'; new Car().stop();" };
  const pages = renderIndex([feature], sources, suites);
  expect(pages['drive.md']).toMatch(/影響先.*brake.test.ts/);
  expect(searchIndex([feature], sources, suites, ['brake.test.ts'])).toContain('影響先 tests/brake.test.ts');
});

it('テスト見出しとケース本文を入れ子・表形式でも区別する', () => {
  const input = {
    'tests/ui/demo.test.ts':
      "describe('画面', () => {\n it.each([1])('表示 %i', () => { expect(true).toBe(true); });\n test('非対象', () => {});\n});",
  };
  const outline = inspectTests(input, 'demo');
  expect(outline).toContain('画面');
  expect(outline).toContain('表示 %i');
  expect(outline).not.toContain('expect(true)');
  const result = inspectTests(input, 'ui/demo', ['画面', '表示']);
  expect(result).toContain('demo.test.ts:2');
  expect(result).toContain('expect(true)');
  expect(result).not.toContain('非対象');
});

it('共通部品の再公開・循環・動的参照をたどり、直接使用を優先する', () => {
  const files = {
    'tests/helpers/base.ts': "import './wrap'; export const create = 1;",
    'tests/helpers/wrap.ts': "export {create} from './base';",
    'tests/a.test.ts': "import './helpers/base'; import './helpers/wrap';",
    'tests/b.test.ts': "import('./helpers/wrap');",
  };
  expect(helperUsage(files).get('tests/helpers/base.ts')).toEqual({
    direct: ['tests/a.test.ts'],
    indirect: ['tests/b.test.ts'],
  });
});

it('スナップショットは名前・行数から選び、指定した部分だけ表示する', () => {
  const source = 'exports[`道路 1`] = `\nA\nB\nC\n`;\nexports[`信号 1`] = `別の値`;';
  const outline = inspectSnapshots(source);
  expect(outline).toContain('道路 1');
  expect(outline).toContain('信号 1');
  expect(outline).not.toContain('別の値');
  expect(inspectSnapshots(source, '道路', 2, 1)).toContain('B');
  expect(inspectSnapshots(source, '道路', 2, 1)).not.toMatch(/別の値|A|C/);
  expect(() => inspectSnapshots(source, '1')).toThrow('2件');
  expect(() => inspectSnapshots(source, '道路', 0)).toThrow('行');
});

it('スナップショット差分は追加・削除・変更だけを名前で示す', () => {
  const same = 'exports[`固定`] = `同じ`;';
  const old = same + 'exports[`旧`] = `a`; exports[`道路`] = `b`;';
  const diff = inspectSnapshots(same + 'exports[`新`] = `d`; exports[`道路`] = `c`;', undefined, 1, 30, old);
  expect(diff).toMatch(/追加.*新/);
  expect(diff).toMatch(/変更.*道路/);
  expect(diff).toContain('削除 旧');
  expect(diff).not.toContain('固定');
});
