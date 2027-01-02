import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildProjectTerrainSurface, getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import { getProjectWalkSurface } from '../../../src/domain/road/walkSurface';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { MapCollisionQuery } from '../../../src/game-app/game/systems/collision/MapCollisionQuery';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { buildPreviewSceneDescriptor, compileV3ProjectToCityMap } from '../../../src/map/V3RuntimeBridge';
import { populateV3SceneGroup } from '../../../src/map/V3SceneBuilder';
import { pickCase } from '../../road_patterns/roadPatternFixture';

/**
 * 固定乱数源
 * @returns 常に 0
 */
function fixedRandom(): number {
  return 0;
}

import { testMatchConfig } from '../../helpers/world/testMatchConfig';
import { buildSlopePatternProject, SLOPE_PATTERN_CASES } from '../../slope_patterns/slopePatternFixture';

/**
 * terrain_elevation_and_road_draping_spec.md §8 地形表面を参照する処理の統一
 * 崖を横切る道路（S07）だけを持つプロジェクトで、描画・車両の接地が同じ地形表面（崖スロープ化済み）を使うことを確認する。
 */

const full = buildSlopePatternProject();
const s07 = SLOPE_PATTERN_CASES.find((c) => c.id === 'S07_straight_cliff');
if (!s07) throw new Error('S07 not found');
const project: MapProject = { ...full, ...pickCase(full, s07.id) };
/** S07 の崖（x = チャンク中心）の 10m 手前、道路中心線上（スロープ化される位置） */
const onRamp: [number, number] = [s07.cx * 200 + 90, s07.cy * 200 + 100];
/** 同じ x で道路帯から十分離れた位置（崖のまま） */
const offRamp: [number, number] = [s07.cx * 200 + 90, s07.cy * 200 + 150];

describe('地形表面の共有（§8）', () => {
  it('getProjectTerrainSurface は同じプロジェクトでは同じ表面を返し、道路グラフが変われば作り直す', () => {
    const a = getProjectTerrainSurface(project);
    expect(getProjectTerrainSurface(project)).toBe(a);
    const changed = { ...project, edges: [...project.edges] };
    expect(getProjectTerrainSurface(changed)).not.toBe(a);
  });

  it('プレビュー記述子の地形メッシュは崖スロープ化を反映し、路面標示の密着メッシュを持つ', () => {
    const surface = buildProjectTerrainSurface(project);
    expect(surface.heightAt(...onRamp)).toBeCloseTo(1.8, 3);
    expect(surface.heightAt(...offRamp)).toBeCloseTo(0, 3);
    const desc = buildPreviewSceneDescriptor(project);
    expect(desc.decalVertices.length).toBeGreaterThan(0);
    const chunk = desc.terrainVertices[s07.cy * project.spec.chunksX + s07.cx];
    let hasRampVertex = false;
    for (let i = 0; i < chunk.length; i += 3) {
      if (
        Math.abs(chunk[i] - onRamp[0]) < 4 &&
        Math.abs(chunk[i + 2] - onRamp[1]) < 4 &&
        chunk[i + 1] > 1 &&
        chunk[i + 1] < 2.9
      )
        hasRampVertex = true;
    }
    expect(hasRampVertex).toBe(true);
  });

  it('車両の接地高さはスロープ化した道路上で坂に沿い、崖の壁判定も出ない', () => {
    const query = new MapCollisionQuery(compileV3ProjectToCityMap(project, 'shibuya'), () => [], {
      terrain: getProjectTerrainSurface(project),
      random: fixedRandom,
    });
    expect(query.surface.getGroundElevationAt(...onRamp)).toBeCloseTo(1.8, 3);
    expect(query.surface.getGroundElevationAt(...offRamp)).toBeCloseTo(0, 3);
  });

  it('地形メッシュは公園パッドより奥へ描画されるよう polygonOffsetFactor=2 が設定される', async () => {
    const group = new THREE.Group();
    // 素材は全チャンクで共通なので、S07 のチャンクだけを作る
    const chunkKeysFilter = new Set([`${s07.cx},${s07.cy}`]);
    await populateV3SceneGroup(group, project, { includePickupMarkers: false, chunkKeysFilter });
    const terrainMats: THREE.MeshLambertMaterial[] = [];
    group.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh &&
        obj.name === 'terrainMesh' &&
        obj.material instanceof THREE.MeshLambertMaterial
      ) {
        terrainMats.push(obj.material);
      }
    });
    expect(terrainMats.length).toBeGreaterThan(0);
    for (const mat of terrainMats) {
      expect(mat.polygonOffset).toBe(true);
      expect(mat.polygonOffsetFactor).toBeGreaterThanOrEqual(2);
      expect(mat.polygonOffsetUnits).toBeGreaterThanOrEqual(2);
    }
  });

  it('道路横断面水平化で生じたギャップ擁壁が徒歩（isPointBlocked）および車両衝突（SAT）の壁として機能する', () => {
    const cells = Array.from({ length: 64 }, (_, idx) => {
      const gy = Math.floor(idx / 8);
      // 北側 (gy <= 1, y <= 50) は z=6m、南側 (gy >= 3, y >= 75) は z=0m の横方向スロープ
      let z = 3;
      if (gy <= 1) z = 6;
      else if (gy >= 3) z = 0;
      return { z, slopeEast: true, slopeSouth: true };
    });
    const wallProj: MapProject = {
      version: '3.0',
      id: 'wall_test',
      spec: {
        id: 'wall_test',
        name: 'wall_test',
        description: 'wall_test',
        chunksX: 1,
        chunksY: 1,
        seed: 1,
        hasCircularTrain: false,
        hasBorderPadding: false,
        biomes: [
          {
            id: 'shibuya_neon',
            name: '渋谷',
            color: '#fff',
            carDensity: 0,
            civilianCount: 0,
            policePedCount: 0,
            carthiefCount: 0,
            muggerCount: 0,
            sideBySideWalkerCount: 0,
            hansyaCharCount: 0,
            goodCarCount: 0,
            badCarCount: 0,
            policeCarCount: 0,
            hansyaCarCount: 0,
          },
        ],
      },
      nodes: [
        { id: 'w0', x: 20, y: 62, z: 0 },
        { id: 'w1', x: 180, y: 62, z: 0 },
      ],
      edges: [
        {
          id: 'e_wall',
          kind: 'road',
          from: 'w0',
          to: 'w1',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [],
      terrainCells: cells,
    };

    const ws = getProjectWalkSurface(wallProj);
    const walls = ws.retainingWalls ?? [];
    expect(walls.length).toBeGreaterThan(0);

    // 谷側（南側）擁壁の座標を取得
    const southWall = walls.find((w) => w.y0 > 65 && Math.abs(w.x0 - 100) < 12);
    expect(southWall).toBeDefined();
    const wallY = southWall!.y0;

    const world = new WorldState(testMatchConfig({ mode: 'frag', targetValue: 10, maxWantedLevel: 0 }), {
      project: wallProj,
    });
    const groundZ = world.getGroundElevationAt(100, wallY + 2);
    const roadZ = world.getGroundElevationAt(100, 62);
    expect(roadZ - groundZ).toBeGreaterThan(1.0);

    // 1. 低い側（地面側）からの進入は isPointBlocked でブロックされる（壁として機能）
    expect(world.isPointBlocked(100, wallY + 0.1, 0.4, groundZ)).toBe(true);
    // 道路の上からは白いガードレールで止まり、その高さを跳び越えれば通れる
    expect(world.isPointBlocked(100, wallY - 0.3, 0.4, roadZ)).toBe(true);
    expect(world.isPointBlocked(100, wallY - 0.3, 0.4, roadZ + 1)).toBe(false);
    expect(world.isPointBlocked(100, wallY - 2, 0.4, roadZ)).toBe(false);

    // 2. 車両が低い側から擁壁へ向かって走行しても擁壁で押し戻され、道路下へ侵入できない
    const car = world.spawnVehicle('taxi', 100, wallY + 3.0, -Math.PI / 2);
    car.z = groundZ;
    car.vy = -12;
    for (let i = 0; i < 30; i++) {
      car.y += car.vy * (1 / 60);
      world.vehiclePhysics.resolveVehicleBuildingCollisions(car);
    }
    expect(car.y).toBeGreaterThan(wallY + 0.5);

    // 3. 道路の上を外へ向かって走る車両は、ガードレールで止まり下へ落ちない
    const upper = world.spawnVehicle('taxi', 60, wallY - 4, Math.PI / 2);
    upper.z = roadZ;
    upper.vy = 12;
    for (let i = 0; i < 30; i++) {
      upper.y += upper.vy * (1 / 60);
      world.vehiclePhysics.resolveVehicleBuildingCollisions(upper);
    }
    expect(upper.y).toBeLessThan(wallY - 0.5);
  });
});
