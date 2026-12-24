// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { EditorLayerController } from '../src/editor/EditorLayerController';
import { MapEditorStore } from '../src/editor/MapEditorStore';
import { renderMetaInfoPanel } from '../src/editor/MetaInfoPanel';
import { WorldState } from '../src/game-app/game/WorldState';
import { generateCityMap, TileType } from '../src/map/MapData';
import { getCachedV3MapProject } from '../src/map/V3RuntimeBridge';
import { findOpenFlatArea } from './helpers/openArea';
import { buildParkTileRoles, createTestMapProject } from './helpers/testMapProject';

/**
 * バイオーム別 NPC 人数指定テスト用のプロジェクトを構築する
 * @returns MapProject
 */
function createBiomeCountProject(): MapProject {
  return createTestMapProject({
    chunksX: 2,
    chunksY: 2,
    tileRoles: buildParkTileRoles(2, 2),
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
        sideBySideWalkerCount: 1,
        hansyaCharCount: 1,
      },
    ],
    /**
     * 平坦スロープセル生成
     * @returns 平坦セル
     */
    configureCell: () => ({ z: 0, slopeEast: true, slopeSouth: true }),
  });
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
    expect(counts.side_by_side_walker).toBe(1);
    expect(counts.hansya_member).toBe(1);
  });

  it('ped_counts が未定義の場合は従来 ped_density へのフォールバックを行わずスポーンしない', () => {
    const proj = createBiomeCountProject();
    const world = new WorldState(
      { mode: 'points', mapId: 'shibuya', targetValue: 0, timeLimitSec: 0, copsEnabled: true, maxWantedLevel: 4 },
      { project: proj },
    );
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    const spawns = world.map.biomeSpawns as Record<string, { ped_counts?: unknown; ped_density: number }> | undefined;
    if (spawns?.test_biome) {
      delete spawns.test_biome.ped_counts;
      spawns.test_biome.ped_density = 1000;
    }

    const p = world.addPlayer('p1', 'Tester', false);
    p.x = 150;
    p.y = 150;
    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    expect(world.npcManager.pedestrians.filter((ped) => ped.alive)).toHaveLength(0);
  });

  it('hansya_member が 0 のバイオームでは hansya_car もスポーンせず、渋谷の shibuya_neon でも反社勢が出現しない', () => {
    const proj = createBiomeCountProject();
    proj.spec.biomes[0].hansyaCharCount = 0;
    const world = new WorldState(
      { mode: 'points', mapId: 'shibuya', targetValue: 0, timeLimitSec: 0, copsEnabled: false, maxWantedLevel: 4 },
      { project: proj },
    );
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    const p = world.addPlayer('p1', 'Tester', false);
    p.x = 150;
    p.y = 150;
    for (let i = 0; i < 180; i++) {
      world.step(1 / 60);
    }
    const hansyaCars = Array.from(world.vehicles.values()).filter((v) => v.category === 'hansya_car');
    const hansyaPeds = world.npcManager.pedestrians.filter((ped) => ped.role === 'hansya_member');
    expect(hansyaCars).toHaveLength(0);
    expect(hansyaPeds).toHaveLength(0);

    // 実際の shibuya マップの shibuya_neon バイオーム設定でも hansyaCarRatio が 0/未設定であること
    generateCityMap('shibuya');
    const shibuya = getCachedV3MapProject('shibuya')!;
    const neon = shibuya.spec.biomes.find((b) => b.id === 'shibuya_neon');
    expect(neon?.hansyaCharCount).toBe(0);
    expect(neon?.hansyaCarRatio ?? 0).toBe(0);
  });

  it('side_by_side_walker は先行する同ロール歩行者の横に並んで同じ方向へ歩く', () => {
    const proj = createBiomeCountProject();
    const world = new WorldState(
      { mode: 'points', mapId: 'shibuya', targetValue: 0, timeLimitSec: 0, copsEnabled: false, maxWantedLevel: 4 },
      { project: proj },
    );
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;

    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 4,
      halfHeightTiles: 2,
      allowedTiles: [TileType.SIDEWALK, TileType.PARK],
    });
    const bx = spot ? spot.x - 10 : 100;
    const by = spot ? spot.y : 100;
    const leader = world.npcManager.spawnPedestrian('side_by_side_walker', bx, by);
    leader.angle = 0;
    const follower = world.npcManager.spawnPedestrian('side_by_side_walker', bx - 2.5, by + 3.0);
    follower.angle = -Math.PI / 2;

    const initialLatOffset = Math.abs(follower.y - leader.y);
    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }
    const finalLatOffset = Math.abs(follower.y - leader.y);
    expect(finalLatOffset).toBeLessThan(initialLatOffset);
    expect(Math.abs(follower.angle - leader.angle)).toBeLessThan(0.5);
  });

  it('一般市民500人を指定した大規模バイオームでも旧上限72人に阻まれず目標人数までスポーンする', () => {
    const proj = createBiomeCountProject();
    proj.spec.biomes[0] = {
      ...proj.spec.biomes[0],
      civilianCount: 500,
      policePedCount: 0,
      carthiefCount: 0,
      muggerCount: 0,
      sideBySideWalkerCount: 0,
      hansyaCharCount: 0,
    };
    const world = new WorldState(
      { mode: 'points', mapId: 'shibuya', targetValue: 0, timeLimitSec: 0, copsEnabled: false, maxWantedLevel: 4 },
      { project: proj },
    );
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;

    const p = world.addPlayer('p1', 'Tester', false);
    p.x = 150;
    p.y = 150;
    // 補充は 0.6 秒周期なので、500 人分の更新を抑えるため 1/20 秒刻みで 40 秒進める（1/60 秒刻みは全体実行の負荷で時間切れになる）
    for (let i = 0; i < 20 * 40; i++) {
      world.step(1 / 20);
    }

    const aliveCivilians = world.npcManager.pedestrians.filter((ped) => ped.alive && ped.role === 'civilian');
    expect(aliveCivilians.length).toBeGreaterThanOrEqual(480);
    expect(aliveCivilians.length).toBeLessThanOrEqual(500);
  });
});
