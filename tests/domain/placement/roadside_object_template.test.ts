import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generateDefaultWorldObjects } from '../../../src/domain/placement/objects';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 道路 1 本のマップの一括配置
 * @param from 道路の始点
 * @param to 道路の終点
 * @returns 種類ごとの [X, Y, 向き（度）]
 */
function place(from: [number, number], to: [number, number]): Record<string, number[]> {
  const nodes = [gnode('A', ...from), gnode('B', ...to)];
  const edges = [gedge('e', 'A', 'B', { roadProfile: 'R2_4L' })];
  const project = { ...createTestMapProject({ chunksX: 2, chunksY: 2 }), nodes, edges, terrainCells: [] };
  return Object.fromEntries(
    generateDefaultWorldObjects(project).map((o) => [
      o.kind,
      [o.x, o.y, Math.round(((o.rotationRad ?? Number.NaN) * 180) / Math.PI) + 0],
    ]),
  );
}

describe('沿道オブジェクトの一括配置', () => {
  // 道路の中心からアイテムまで 11m（車道の半幅 6.5 + 2 + 2.5）
  it.each<[string, [number, number], [number, number], number[]]>([
    ['東西の道路では南側', [100, 200.5], [300, 200.5], [200, 212, 0]],
    ['南北の道路では西側', [200.5, 100], [200.5, 300], [190, 200, 0]],
  ])('%s にアイテムだけを置き、街灯と自販機は置かない', (_side, from, to, at) => {
    expect(place(from, to)).toEqual({ pickup_weapon: at });
  });

  it('エディタの配置物のボタンに、街灯と自販機は無い', () => {
    const html = readFileSync('editor.html', 'utf8');
    const kinds = Array.from(html.matchAll(/data-obj-kind="(\w+)"/g), (m) => m[1]);
    expect(kinds).toContain('pickup_weapon');
    expect(kinds).not.toContain('lamp');
    expect(kinds).not.toContain('vending');
  });

  it('15m 未満の道路には、原点から遠くても置かない', () => {
    expect(place([300, 200], [314, 200])).toEqual({});
    expect(Object.keys(place([300, 200], [316, 200]))).toHaveLength(1);
  });
});
