import { expect, it } from 'vitest';
import { createInitialSampleProject } from '../../src/editor/EditorSampleProject';
import { MAX_TRAFFIC_NPCS } from '../../src/game-app/game/config/npcConfig';
import { VehiclePool } from '../../src/game-app/game/VehiclePool';
import { buildBiomeSpawnsFromMeta } from '../../src/map/runtime/BiomeTables';

it('初期マップの各地域で車種別の既定台数と地域別の市民数を使用する', () => {
  const project = createInitialSampleProject();
  const table = buildBiomeSpawnsFromMeta(project);
  expect(Object.values(table).map((spawn) => spawn.ped_counts?.civilian)).toEqual([22, 20, 14]);
  for (const biome of project.spec.biomes) {
    expect(biome).not.toHaveProperty('carDensity');
  }
  for (const spawn of Object.values(table)) {
    expect(spawn.car_counts).toEqual({ good_car: 4, bad_car: 6, police: 1, hansya_car: 0 });
  }
});

it.each([
  [{ goodCarCount: 0 }, MAX_TRAFFIC_NPCS],
  [{ goodCarCount: 12.5, badCarCount: -2, policeCarCount: 4, hansyaCarCount: 3 }, 80],
  [{ badCarCount: 900 }, MAX_TRAFFIC_NPCS * 4],
])('車両プールは旧密度より車種別の設定 %j を優先する', (counts, capacity) => {
  const biome = { id: 'city', name: '街', carDensity: 850, ...counts };
  expect(VehiclePool.computeMaxPoolCapacity([biome])).toBe(capacity + 24);
});
