import { describe, expect, it } from 'vitest';
import { isRailEdge, networkKind } from '../../../src/domain/rail/railEdge';
import { groupEdgesByNode } from '../../../src/domain/road/edgeIncidence';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { createCivilianDriverAi } from '../../../src/game-app/game/npc/traffic/civilianDriverAi';

/**
 * 点を結ぶ線を作る
 * @param id 線の ID
 * @param from 始点
 * @param to 終点
 * @returns 線
 */
function edge(id: string, from: string, to: string): MapEdge {
  return { id, from, to } as MapEdge;
}

describe('点ごとの接続している線', () => {
  it('両端の点へ、線を並び順のまま登録する', () => {
    const [ab, bc, bd] = [edge('ab', 'a', 'b'), edge('bc', 'b', 'c'), edge('bd', 'b', 'd')];
    const map = groupEdgesByNode([ab, bc, bd]);
    expect([...map.entries()]).toEqual([
      ['a', [ab]],
      ['b', [ab, bc, bd]],
      ['c', [bc]],
      ['d', [bd]],
    ]);
    expect(groupEdgesByNode([]).size).toBe(0);
  });
});

describe('線路の線の種別', () => {
  it('駅は線路とつながり、列車が通る', () => {
    expect(networkKind('station')).toBe('rail');
    expect(networkKind('rail')).toBe('rail');
    expect(networkKind('road')).toBe('road');
    expect((['station', 'rail', 'road'] as const).map((kind) => isRailEdge({ kind }))).toEqual([true, true, false]);
  });
});

describe('一般ドライバーの AI の初期値', () => {
  it('武器を使わず、脅威を探さずに巡回する', () => {
    expect(createCivilianDriverAi()).toEqual({
      role: 'civilian',
      state: 'patrol',
      aggression: false,
      maxDriveSpeed: null,
      stayInCar: false,
      useCarWeapon: false,
      isAggressivePersonality: false,
      stateTimer: 0,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: 'none',
      threatReaction: 'none',
      crewDeployed: false,
      missionOrder: null,
    });
    // 車ごとに別の状態を持つ
    expect(createCivilianDriverAi()).not.toBe(createCivilianDriverAi());
  });
});
