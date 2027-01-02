import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../src/domain/placement/proceduralStructures';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { MapCollisionQuery } from '../../src/game-app/game/systems/collision/MapCollisionQuery';
import { TileType } from '../../src/map/MapData';
import { compileV3ProjectToCityMap } from '../../src/map/V3RuntimeBridge';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';
import { seededRandom } from '../helpers/world/seededRandom';
import { createTestMapProject } from '../helpers/world/testMapProject';

/**
 * 斜め道路・施設・建物群を含む検証用 v3 プロジェクトを構築する
 * @returns MapProject
 */
function buildCollisionTestProject(): MapProject {
  const tileRoles: Record<string, string> = {};
  for (let by = 0; by < 24; by++) {
    for (let bx = 0; bx < 24; bx++) {
      tileRoles[`${bx},${by}`] = 'commercial';
    }
  }
  return createTestMapProject({
    chunksX: 4,
    chunksY: 4,
    seed: 101,
    tileRoles,
    nodes: [gnode('A', 120, 120), gnode('B', 420, 420)],
    edges: [gedge('eAB', 'A', 'B')],
    objects: [
      { id: 'fac_crusher', kind: 'crusher', x: 220, y: 120, z: 0, rotationRad: 0 },
      { id: 'fac_paint', kind: 'paint_shop', x: 300, y: 120, z: 0, rotationRad: 0 },
    ],
  });
}

describe('建物の当たり判定が斜め道路の旧タイル化で消えない (collision_dent_shadow_and_vehicle_tuning_spec §1)', () => {
  const project = buildCollisionTestProject();
  const map = compileV3ProjectToCityMap(project, 'shibuya' as never);

  it('全ての建物当たり矩形の中心タイルが BUILDING になる', () => {
    const boxes = map.buildingBoxes ?? [];
    expect(boxes.length).toBeGreaterThan(20);
    const inactive = boxes.filter((b) => {
      const tx = Math.floor((b.minX + b.maxX) / 2 / map.tileSize);
      const ty = Math.floor((b.minY + b.maxY) / 2 / map.tileSize);
      return map.tiles[ty * map.width + tx] !== TileType.BUILDING;
    });
    expect(inactive).toEqual([]);
  });

  it('乗り入れる施設（カークラッシャー・塗装ショップ）の周囲 6m のブロックには建物を生成しない', () => {
    const facilities = (project.objects ?? []).filter((o) => o.kind === 'crusher' || o.kind === 'paint_shop');
    expect(facilities.length).toBeGreaterThan(0);
    const { buildings } = buildProceduralEnvironment(project, { includeVisualDetails: false });
    for (const f of facilities) {
      for (const b of buildings) {
        for (const p of b.collisionParts) {
          const nx = Math.max(p.x - p.w / 2, Math.min(f.x, p.x + p.w / 2));
          const ny = Math.max(p.y - p.d / 2, Math.min(f.y, p.y + p.d / 2));
          expect(Math.hypot(nx - f.x, ny - f.y), `${f.id}`).toBeGreaterThan(0.5);
        }
      }
    }
  });

  it('配置された建物の角付近・中心に連続当たり判定ボックスが存在する', () => {
    const boxes = map.buildingBoxes ?? [];
    expect(boxes.length).toBeGreaterThan(0);
    const sample = boxes[0];
    const cx = (sample.minX + sample.maxX) * 0.5;
    const cy = (sample.minY + sample.maxY) * 0.5;
    const query = new MapCollisionQuery(map, Array.prototype.values.bind([]), {
      terrain: null,
      random: seededRandom(),
    });
    const cornerHits = query.getActiveBuildingBoxesNear(
      sample.minX + 0.1,
      sample.minX + 1.0,
      sample.minY + 0.1,
      sample.minY + 1.0,
    );
    expect(cornerHits.length).toBeGreaterThan(0);
    expect(query.getActiveBuildingBoxesNear(cx - 0.5, cx + 0.5, cy - 0.5, cy + 0.5).length).toBeGreaterThan(0);
  });
});
