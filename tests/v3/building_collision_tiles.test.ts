import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../domain/placement/proceduralStructures';
import type { MapProject } from '../../domain/schema/mapSchema';
import { MapCollisionQuery } from '../../src/game/systems/MapCollisionQuery';
import { TileType } from '../../src/map/MapData';
import { compileV3ProjectToCityMap } from '../../src/map/V3RuntimeBridge';

/**
 * shibuya マップを物理用タイルマップへコンパイルする
 * @returns コンパイル済みマップ
 */
function compileShibuya(): ReturnType<typeof compileV3ProjectToCityMap> {
  const project = JSON.parse(fs.readFileSync('assets/map/v3/shibuya.json', 'utf8')) as MapProject;
  return compileV3ProjectToCityMap(project, 'shibuya' as never);
}

describe('建物の当たり判定が斜め道路の旧タイル化で消えない (collision_dent_shadow_and_vehicle_tuning_spec §1)', () => {
  const map = compileShibuya();

  it('全ての建物当たり矩形の中心タイルが BUILDING になる', () => {
    const boxes = map.buildingBoxes ?? [];
    expect(boxes.length).toBeGreaterThan(100);
    const inactive = boxes.filter((b) => {
      const tx = Math.floor((b.minX + b.maxX) / 2 / map.tileSize);
      const ty = Math.floor((b.minY + b.maxY) / 2 / map.tileSize);
      return map.tiles[ty * map.width + tx] !== TileType.BUILDING;
    });
    expect(inactive).toEqual([]);
  });

  it('乗り入れる施設（カークラッシャー・塗装ショップ）の周囲 6m のブロックには建物を生成しない', () => {
    const project = JSON.parse(fs.readFileSync('assets/map/v3/shibuya.json', 'utf8')) as MapProject;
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

  it('(174, 215) 付近の箱ビル（中心 (175, 220)）に当たり判定がある', () => {
    const query = new MapCollisionQuery(map, Array.prototype.values.bind([]), { terrain: null, random: Math.random });
    const hits = query.getActiveBuildingBoxesNear(173.5, 174.5, 214.5, 215.5);
    expect(hits.length).toBeGreaterThan(0);
    expect(query.getActiveBuildingBoxesNear(174.5, 175.5, 219.5, 220.5).length).toBeGreaterThan(0);
  });
});
