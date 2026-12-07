// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { MapProject } from '../domain/schema/mapSchema';
import { EditorLayerController } from '../editor/EditorLayerController';
import { MapEditorStore } from '../editor/MapEditorStore';
import { renderMetaInfoPanel } from '../editor/MetaInfoPanel';
import { WorldState } from '../src/game/WorldState';
import { generateCityMap } from '../src/map/MapData';
import { getCachedV3MapProject } from '../src/map/V3RuntimeBridge';

/**
 * バイオーム別車両台数設定テスト用の MapProject を生成する
 * @returns MapProject
 */
function createBiomeCarCountProject(): MapProject {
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
          id: 'car_test_biome',
          name: '車両テスト街',
          color: '#38bdf8',
          goodCarCount: 2,
          badCarCount: 3,
          policeCarCount: 1,
          hansyaCarCount: 0,
          civilianCount: 0,
        },
      ],
    },
    chunkBiomes: Object.fromEntries(Object.keys(base.chunkBiomes ?? {}).map((k) => [k, 'car_test_biome'])),
    terrainCells: base.terrainCells.map(() => ({ z: 0, slopeEast: true, slopeSouth: true })),
  };
}

describe('バイオーム定義 (spec.biomes) の車両台数個別設定', () => {
  it('MetaInfoPanel は車両密度欄を持たず、高級・一般・パトカー・反社勢車の台数入力欄を持つ', () => {
    const proj = createBiomeCarCountProject();
    const store = new MapEditorStore(proj);
    const ctrl = new EditorLayerController(store);
    const container = document.createElement('div');
    renderMetaInfoPanel(container, store.getProject(), ctrl, () => {});

    expect(container.querySelector('.meta-biome-car')).toBeNull();
    const goodInput = container.querySelector<HTMLInputElement>('.meta-biome-good-car');
    const badInput = container.querySelector<HTMLInputElement>('.meta-biome-bad-car');
    const policeInput = container.querySelector<HTMLInputElement>('.meta-biome-police-car');
    const hansyaInput = container.querySelector<HTMLInputElement>('.meta-biome-hansya-car');

    expect(goodInput).not.toBeNull();
    expect(badInput).not.toBeNull();
    expect(policeInput).not.toBeNull();
    expect(hansyaInput).not.toBeNull();

    expect(goodInput?.value).toBe('2');
    expect(badInput?.value).toBe('3');
    expect(policeInput?.value).toBe('1');
    expect(hansyaInput?.value).toBe('0');

    if (policeInput) {
      policeInput.value = '4';
      policeInput.dispatchEvent(new Event('change'));
    }
    expect(store.getProject().spec.biomes[0].policeCarCount).toBe(4);
    expect(store.getProject().spec.biomes[0].goodCarCount).toBe(2);
  });

  it('ランタイムはバイオームで設定された各車両カテゴリの目標台数通りにスポーンする', () => {
    const proj = createBiomeCarCountProject();
    const world = new WorldState(
      { mode: 'points', mapId: 'shibuya', targetValue: 0, timeLimitSec: 0, copsEnabled: true, maxWantedLevel: 4 },
      { project: proj },
    );
    world.vehicles.clear();
    const p = world.addPlayer('p1', 'Tester', false);
    p.x = 240;
    p.y = 240;
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
    }

    const spawned = Array.from(world.vehicles.values()).filter((v) => v.isNpc && v.category !== 'bus');
    const goodCount = spawned.filter(
      (v) => v.category === 'sports' || v.category === 'taxi' || v.category === 'ae86',
    ).length;
    const policeCount = spawned.filter((v) => v.category === 'police').length;
    const hansyaCount = spawned.filter((v) => v.category === 'hansya_car').length;
    const badCount = spawned.length - goodCount - policeCount - hansyaCount;

    expect(goodCount).toBe(2);
    expect(badCount).toBe(3);
    expect(policeCount).toBe(1);
    expect(hansyaCount).toBe(0);
  });

  it('全車両台数が 0 のバイオームでは自然交通車両をスポーンしない', () => {
    const proj = createBiomeCarCountProject();
    proj.spec.biomes[0].goodCarCount = 0;
    proj.spec.biomes[0].badCarCount = 0;
    proj.spec.biomes[0].policeCarCount = 0;
    proj.spec.biomes[0].hansyaCarCount = 0;

    const world = new WorldState(
      { mode: 'points', mapId: 'shibuya', targetValue: 0, timeLimitSec: 0, copsEnabled: true, maxWantedLevel: 4 },
      { project: proj },
    );
    world.vehicles.clear();
    const p = world.addPlayer('p1', 'Tester', false);
    p.x = 240;
    p.y = 240;
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
    }

    const spawned = Array.from(world.vehicles.values()).filter((v) => v.isNpc && v.category !== 'bus');
    expect(spawned).toHaveLength(0);
  });
});
