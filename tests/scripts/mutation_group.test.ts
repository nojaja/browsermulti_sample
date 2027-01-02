import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseGroupArgs, resolveMutationGroupScripts } from '../../scripts/mutation_group.mjs';

const SCRIPT_MUTATION = 'test:mutation';
const SCRIPT_MUTATION_GAME = 'test:mutation:game';
const SCRIPT_MUTATION_MAP = 'test:mutation:map';

/**
 * package.json の scripts オブジェクトを読み込む。
 * @returns scripts マップ
 */
function loadPackageScripts(): Record<string, string> {
  const pkgPath = path.resolve(process.cwd(), 'package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { scripts: Record<string, string> };
  return pkg.scripts;
}

describe('mutation_group', () => {
  it('test:mutation:map は test:mutation:map:* を定義順に解決する', () => {
    const scripts = loadPackageScripts();
    const expected = Object.keys(scripts).filter((name) => name.startsWith(`${SCRIPT_MUTATION_MAP}:`));

    expect(expected.length).toBeGreaterThan(0);
    expect(resolveMutationGroupScripts(scripts, SCRIPT_MUTATION_MAP)).toEqual(expected);
  });

  it('test:mutation:game は test:mutation:game:* を定義順に解決する', () => {
    const scripts = loadPackageScripts();
    const expected = Object.keys(scripts).filter((name) => name.startsWith(`${SCRIPT_MUTATION_GAME}:`));

    expect(expected.length).toBeGreaterThan(0);
    expect(resolveMutationGroupScripts(scripts, SCRIPT_MUTATION_GAME)).toEqual(expected);
  });

  it('test:mutation は重複呼び出しなしでトップレベル対象を順に解決する', () => {
    const scripts = loadPackageScripts();
    const topTargets = resolveMutationGroupScripts(scripts, SCRIPT_MUTATION);

    expect(topTargets).toEqual([
      'test:mutation:app',
      'test:mutation:engine',
      'test:mutation:domain',
      'test:mutation:editor',
      SCRIPT_MUTATION_GAME,
      'test:mutation:input',
      SCRIPT_MUTATION_MAP,
      'test:mutation:net',
      'test:mutation:shared',
      'test:mutation:ui',
    ]);

    const expanded = topTargets.flatMap((name) => {
      const children = resolveMutationGroupScripts(scripts, name);
      return children.length > 0 ? children : [name];
    });
    const uniqueExpanded = new Set(expanded);
    const allParallelScripts = Object.keys(scripts).filter(
      (name) => name.startsWith(`${SCRIPT_MUTATION}:`) && scripts[name].includes('scripts/mutation_parallel.mjs'),
    );

    expect(expanded).toHaveLength(uniqueExpanded.size);
    expect(uniqueExpanded).toEqual(new Set(allParallelScripts));
  });

  it('src のソースはすべて、いずれか 1 つの対象にだけ入る', () => {
    const commands = Object.values(loadPackageScripts()).filter((c) => c.includes('scripts/mutation_parallel.mjs'));
    const covered = commands
      .flatMap((command) => [...command.matchAll(/--include "([^"]+)"/g)].map(([, pattern]) => pattern))
      .flatMap((pattern) => globSync(pattern))
      .map((file) => file.replaceAll('\\', '/'));
    const sources = globSync('src/**/*.ts')
      .map((file) => file.replaceAll('\\', '/'))
      .filter((file) => !/\.(d|test|spec)\.ts$/.test(file));
    expect(sources.length).toBeGreaterThan(400);
    expect(covered.filter((file) => !/\.(d|test|spec)\.ts$/.test(file)).sort()).toEqual(sources.sort());
  });

  it('parseGroupArgs はグループ名・dry-run・パススルー引数を正しく解析する', () => {
    expect(parseGroupArgs([SCRIPT_MUTATION_MAP])).toEqual({
      groupName: SCRIPT_MUTATION_MAP,
      dryRun: false,
      passthrough: [],
    });

    expect(parseGroupArgs([SCRIPT_MUTATION, '--shards', '4'])).toEqual({
      groupName: SCRIPT_MUTATION,
      dryRun: false,
      passthrough: ['--shards', '4'],
    });

    expect(parseGroupArgs([SCRIPT_MUTATION_GAME, '--dry-run', '--', '--shards', '2'])).toEqual({
      groupName: SCRIPT_MUTATION_GAME,
      dryRun: true,
      passthrough: ['--shards', '2'],
    });

    expect(() => parseGroupArgs(['--dry-run'])).toThrow();
  });
});

it('マップ・ゲームシステム・NPCの機能フォルダは同名のコマンドで配下全体を実行できる', () => {
  const scripts = loadPackageScripts();
  for (const [folder, prefix] of [
    ['src/map', 'map'],
    ['src/game-app/game/systems', 'game:systems'],
    ['src/game-app/game/npc', 'game:npc'],
  ]) {
    for (const dir of globSync(folder + '/*', { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
      expect(scripts['test:mutation:' + prefix + ':' + dir.name]).toContain(
        '--include "' + folder + '/' + dir.name + '/**/*.ts"',
      );
    }
  }
});
