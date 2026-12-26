import { describe, expect, it } from 'vitest';
import { generateDefaultWorldObjects } from '../src/domain/placement/objects';
import { gedge, gnode } from './helpers/roadGraphWorld';
import { createTestMapProject } from './helpers/testMapProject';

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
  // 道路の中心から街灯・自販機まで 8.5m（車道の半幅 6.5 + 2）、アイテムまで 11m
  it('東西の道路では、街灯とアイテムを南側、自販機を北側に置き、街灯と自販機を道路へ向ける', () => {
    expect(place([100, 200.5], [300, 200.5])).toEqual({
      lamp: [200, 209, -90],
      vending: [200, 192, 90],
      pickup_weapon: [200, 212, 0],
    });
  });

  it('南北の道路では、街灯とアイテムを西側、自販機を東側に置く', () => {
    const { lamp, vending, pickup_weapon: item } = place([200.5, 100], [200.5, 300]);
    expect([lamp, item]).toEqual([
      [192, 200, 0],
      [190, 200, 0],
    ]);
    expect([vending[0], vending[1], Math.abs(vending[2])]).toEqual([209, 200, 180]);
  });

  it('15m 未満の道路には、原点から遠くても置かない', () => {
    expect(place([300, 200], [314, 200])).toEqual({});
    expect(Object.keys(place([300, 200], [316, 200]))).toHaveLength(3);
  });
});
