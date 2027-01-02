import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

it('常設のテストは責務別のフォルダに置く', () => {
  const suites = readdirSync('tests').filter((name) => name.endsWith('.test.ts') && !name.startsWith('zz_'));
  expect(suites).toEqual([]);
});

it('大きな統合スイートから独立した機能を個別実行できる', () => {
  const suites = readdirSync('tests', { recursive: true, encoding: 'utf8' });
  for (const name of [
    'lobby_guest',
    'pedestrian_car_theft',
    'editor_entry_preview',
    'gameapp_frame_render',
    'match_net_broadcast',
  ]) {
    expect(
      suites.some((file) => file.endsWith('/' + name + '.test.ts')),
      name,
    ).toBe(true);
  }
});
