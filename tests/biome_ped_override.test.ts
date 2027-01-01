// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { EditorLayerController } from '../src/editor/EditorLayerController';
import { MapEditorStore } from '../src/editor/MapEditorStore';
import { renderMetaInfoPanel } from '../src/editor/MetaInfoPanel';
import { WorldState } from '../src/game-app/game/WorldState';
import { compileV3ProjectToCityMap } from '../src/map/V3RuntimeBridge';

interface BiomePedCountsInput {
  civilianCount?: number;
  carthiefCount?: number;
  muggerCount?: number;
  sideBySideWalkerCount?: number;
  hansyaCharCount?: number;
  policePedCount?: number;
}

/**
 * テスト用の最小 v3 プロジェクトを生成する
 * @param pedCounts バイオームの歩行者 NPC 別人数
 * @returns MapProject
 */
function makeBiomePedProject(pedCounts: BiomePedCountsInput): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'biome-ped-test',
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 123,
      hasCircularTrain: false,
      biomes: [
        {
          id: 'imperial_moat',
          name: 'Imperial Moat',
          ...pedCounts,
        },
      ],
    },
    chunkBiomes: { '0,0': 'imperial_moat' },
    nodes: [
      { id: 'n0', x: 20, y: 100, z: 0 },
      { id: 'n1', x: 180, y: 100, z: 0 },
    ],
    edges: [
      {
        id: 'e0',
        kind: 'road',
        from: 'n0',
        to: 'n1',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    objects: [],
    tileRoles: {},
  };
}

describe('バイオーム定義での歩行者 NPC 別人数指定', () => {
  it('zoningAreas が無いエリアでも spec.biomes の歩行者 NPC 別人数に従って歩行者がスポーンする', () => {
    const proj = makeBiomePedProject({
      civilianCount: 0,
      carthiefCount: 6,
      muggerCount: 0,
      sideBySideWalkerCount: 0,
      hansyaCharCount: 0,
      policePedCount: 0,
    });
    const cityMap = compileV3ProjectToCityMap(proj, 'shibuya');
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 50000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 6,
      },
      { project: proj },
    );
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 100;
    p1.y = 100;

    expect(cityMap.biomeSpawns?.imperial_moat?.ped_counts?.car_thief).toBe(6);
    expect(world.getBiomeAtWorld(100, 100)).toBe('imperial_moat');
    // 既存の歩行者をクリアしてから複数ステップ進めて環境歩行者をスポーンさせる
    world.npcManager.pedestrians.length = 0;
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
    }
    const ambientPeds = world.npcManager.pedestrians.filter((ped) => ped.alive && !ped.id.startsWith('driver_'));
    expect(ambientPeds).toHaveLength(6);
    expect(ambientPeds.map((ped) => ped.role)).toEqual(ambientPeds.map(() => 'car_thief'));
  });

  it('エディタのメタ情報パネルでバイオームの歩行者 NPC 別人数入力欄が表示される', () => {
    const proj = makeBiomePedProject({ civilianCount: 15, carthiefCount: 2, policePedCount: 3 });
    const ctrl = new EditorLayerController(new MapEditorStore(proj));
    const container = document.createElement('div');
    renderMetaInfoPanel(container, proj, ctrl, () => {});
    expect(container.querySelector('.meta-biome-civilian')).not.toBeNull();
    expect(container.querySelector('.meta-biome-carthief')).not.toBeNull();
    expect(container.querySelector('.meta-biome-mugger')).not.toBeNull();
    expect(container.querySelector('.meta-biome-side-by-side-walker')).not.toBeNull();
    expect(container.querySelector('.meta-biome-hansya-char')).not.toBeNull();
    expect(container.querySelector('.meta-biome-police-ped')).not.toBeNull();
  });
});
