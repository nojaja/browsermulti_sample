import { describe, expect, it } from 'vitest';
import type { MapProject } from '../domain/schema/mapSchema';
import { EditorLayerController } from '../editor/EditorLayerController';
import { MapEditorStore } from '../editor/MapEditorStore';
import { renderMetaInfoPanel } from '../editor/MetaInfoPanel';
import { WorldState } from '../src/game/WorldState';
import { generateCityMap } from '../src/map/MapData';
import { getCachedV3MapProject } from '../src/map/V3RuntimeBridge';

/**
 * バイオーム別 NPC 人数指定テスト用のプロジェクトを構築する
 * @returns MapProject
 */
function createBiomeCountProject(): MapProject {
  generateCityMap('shibuya');
  const base = getCachedV3MapProject('shibuya');
  if (!base) throw new Error('shibuya の v3 マップが未登録');
  return {
    ...base,
    spec: {
      ...base.spec,
      hasBorderPadding: false,
      biomes: [
        {
          id: 'test_biome',
          name: 'テスト街',
          color: '#38bdf8',
          carDensity: 0,
          civilianCount: 4,
          policePedCount: 2,
          carthiefCount: 1,
          muggerCount: 1,
          elvisCount: 1,
          gangCharCount: 1,
        },
      ],
    },
    chunkBiomes: { '0,0': 'test_biome', '1,0': 'test_biome', '0,1': 'test_biome', '1,1': 'test_biome' },
    terrainCells: base.terrainCells.map(() => ({ z: 0, slopeEast: true, slopeSouth: true })),
  };
}

describe('バイオーム定義 (spec.biomes) の歩行者 NPC 人数指定', () => {
  it('MetaInfoPanel は歩行者密度欄を持たず、civilian を含む 6 種別の人数入力を持つ', () => {
    const proj = createBiomeCountProject();
    const store = new MapEditorStore(proj);
    const ctrl = new EditorLayerController(store);
    const container = document.createElement('div');
    renderMetaInfoPanel(container, store.getProject(), ctrl, () => {});

    expect(container.textContent).not.toContain('歩行者密度');
    expect(container.querySelector('.meta-biome-ped')).toBeNull();

    const civInput = container.querySelector<HTMLInputElement>('.meta-biome-civilian');
    expect(civInput).not.toBeNull();
    expect(civInput!.value).toBe('4');

    // 一般市民の人数を変更すると spec.biomes[0].civilianCount が更新される
    civInput!.value = '12';
    civInput!.dispatchEvent(new Event('change'));
    expect(store.getProject().spec.biomes[0].civilianCount).toBe(12);
    expect(store.getProject().spec.biomes[0].policePedCount).toBe(2);
  });

  it('ランタイムはバイオーム設定された各ロールの人数通りに歩行者NPCをスポーンする', () => {
    const proj = createBiomeCountProject();
    const world = new WorldState(
      { mode: 'points', mapId: 'shibuya', targetValue: 0, timeLimitSec: 0, copsEnabled: true, maxWantedLevel: 4 },
      { project: proj },
    );
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;

    // プレイヤーを街の歩道付近へ配置して十分なステップを進める
    const p = world.addPlayer('p1', 'Tester', false);
    p.x = 150;
    p.y = 150;
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
    }

    const peds = world.npcManager.pedestrians.filter((p) => p.alive);
    const counts: Record<string, number> = {};
    for (const p of peds) counts[p.role] = (counts[p.role] ?? 0) + 1;

    expect(peds).toHaveLength(10); // 4 + 2 + 1 + 1 + 1 + 1
    expect(counts.civilian).toBe(4);
    expect(counts.cop).toBe(2);
    expect(counts.car_thief).toBe(1);
    expect(counts.mugger).toBe(1);
    expect(counts.elvis).toBe(1);
    expect(counts.gang_member).toBe(1);
  });
});
