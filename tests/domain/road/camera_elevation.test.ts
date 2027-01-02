import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import {
  CAMERA_TILT_RAD,
  CameraController,
  type CameraMode,
  computeCameraPose,
} from '../../../src/game-app/engine/camera/CameraController';
import { SpriteStackRenderer } from '../../../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { detectCameraOcclusion } from '../../../src/map/shaders/SeeThroughShader';
import { buildPreviewSceneDescriptor } from '../../../src/map/V3RuntimeBridge';
import { createSlopePlateauTestProject } from '../../helpers/world/testMapProject';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

const project = createSlopePlateauTestProject();

/**
 * テスト用ワールド（検証用坂道・高台プロジェクト。建物なし）
 * @returns ワールド
 */
function makeWorld(): WorldState {
  return new WorldState(testMatchConfig({ targetValue: 0, timeLimitSec: 0 }), { project });
}

const world = makeWorld();
const terrain = getProjectTerrainSurface(project);

/**
 * 描画している地形・車道・歩道だけのグループ（遮蔽判定の対象。建物は含めない）
 * @returns グループ
 */
function groundGroup(): THREE.Group {
  const g = new THREE.Group();
  const road = buildRoadNetworkGeometry(
    project?.nodes ?? [],
    project?.edges ?? [],
    project?.terrainCells,
    project?.spec.chunksX,
    terrain,
  );
  const desc = { terrainVertices: buildPreviewSceneDescriptorTerrain(), road };
  for (const verts of [...desc.terrainVertices, road.layer1RoadVertices, road.layer1SidewalkVertices]) {
    if (verts.length === 0) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
  }
  g.updateMatrixWorld(true);
  return g;
}

/**
 * 地形メッシュの頂点（描画と同じ）
 * @returns チャンクごとの頂点
 */
function buildPreviewSceneDescriptorTerrain(): Float32Array[] {
  return buildPreviewSceneDescriptor(project as NonNullable<typeof project>).terrainVertices;
}

/** 坂道・高台の地点 */
const SLOPE_POINTS: Array<[number, number]> = [
  [260, 260],
  [280, 260],
  [295, 280],
  [310, 300],
  [340, 300],
];

describe('カメラは自機の高さに追従する（坂道・高台でカメラが地面に近づかない）', () => {
  it('computeCameraPose は注視点の高さ baseZ だけカメラと注視点を持ち上げる', () => {
    const flat = computeCameraPose('aerial', 10, 20, 30);
    const high = computeCameraPose('aerial', 10, 20, 30, 12);
    expect(high.lookAt.y).toBeCloseTo(12, 9);
    expect(high.position.y).toBeCloseTo(12 + 30 * Math.cos(CAMERA_TILT_RAD), 9);
    expect(high.position.z).toBeCloseTo(flat.position.z, 9);
    expect(computeCameraPose('classic', 10, 20, 30, 12).position.y).toBeCloseTo(42, 9);
  });

  it('CameraController.update に自機の高さを渡すと、カメラは自機から一定の高さを保つ', () => {
    const cam = new CameraController(16 / 9, 'aerial');
    for (let i = 0; i < 300; i++) cam.update(100, 100, 0, 0, false, 1 / 30, 0, 0, false, 15);
    const flat = new CameraController(16 / 9, 'aerial');
    for (let i = 0; i < 300; i++) flat.update(100, 100, 0, 0, false, 1 / 30, 0, 0, false, 0);
    expect(cam.camera.position.y - 15).toBeCloseTo(flat.camera.position.y, 3);
  });

  it.each<CameraMode>(['aerial', 'classic'])(
    '%s: 建物の無い坂道・高台では地形や路面を遮蔽と判定しない (透過・X-Ray にならない)',
    (mode) => {
      const group = groundGroup();
      for (const [x, y] of SLOPE_POINTS) {
        const z = world.getGroundElevationAt(x, y);
        const cam = new CameraController(16 / 9, mode);
        for (let i = 0; i < 300; i++) cam.update(x, y, 0, 0, false, 1 / 30, 0, 0, false, z);
        cam.camera.updateMatrixWorld(true);
        const head = new THREE.Vector3(x, z + 0.8, y);
        expect(detectCameraOcclusion(cam.camera.position, head, group), `${mode} (${x}, ${y}) z=${z.toFixed(2)}`).toBe(
          false,
        );
      }
    },
  );
});

describe('自機の X-Ray シルエット（四角い板）は描かない（Phase 7 フィードバック）', () => {
  /**
   * 遮蔽されたときだけ描く板（GreaterDepth のメッシュ）を探す
   * @param renderer 描画
   * @returns 見つかった数
   */
  function countXrayPlanes(renderer: SpriteStackRenderer): number {
    let n = 0;
    renderer.group.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (o instanceof THREE.Mesh && mat && !Array.isArray(mat) && mat.depthFunc === THREE.GreaterDepth) n++;
    });
    return n;
  }

  it('徒歩でも乗車中でも、遮蔽時に出る四角いシルエットを置かない', () => {
    const w = makeWorld();
    w.vehicles.clear();
    const renderer = new SpriteStackRenderer('noon');
    const p = w.addPlayer('p1', 'Alice', false);
    const [x, y] = SLOPE_POINTS[0];
    p.x = x;
    p.y = y;
    p.z = w.getGroundElevationAt(x, y);
    renderer.sync(w, 1 / 60, 'p1');
    expect(countXrayPlanes(renderer)).toBe(0);

    const car = w.spawnVehicle('taxi', x, y, 0);
    car.driverId = p.id;
    p.vehicleId = car.id;
    renderer.sync(w, 1 / 60, 'p1');
    expect(countXrayPlanes(renderer)).toBe(0);
  });
});

describe('乗車中の自機の高さは車両に合わせる（坂を上った車内で自機が地面に埋まらない）', () => {
  it('低地で乗車して高台へ移動すると、自機の z が車両の z に追従する', () => {
    const w = makeWorld();
    w.vehicles.clear();
    const p = w.addPlayer('p1', 'Alice', false);
    const car = w.spawnVehicle('taxi', 300, 300, 0);
    p.x = car.x;
    p.y = car.y;
    p.z = w.getGroundElevationAt(car.x, car.y);
    car.driverId = p.id;
    p.vehicleId = car.id;
    // 高台 (標高約 12m) へ車両ごと移動する
    car.x = 340;
    car.y = 300;
    car.z = w.getGroundElevationAt(340, 300);
    for (let i = 0; i < 30; i++) {
      w.applyInput('p1', { seq: i, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      w.step(1 / 60);
    }
    expect(car.z).toBeGreaterThan(9);
    expect(p.z).toBeCloseTo(car.z, 6);
  });
});

describe('降車した自機は降りた地点の接地面に立つ', () => {
  it('坂道で降車しても自機は地面に埋まらず、浮かない', () => {
    const w = makeWorld();
    w.vehicles.clear();
    const p = w.addPlayer('p1', 'Alice', false);
    const [x, y] = SLOPE_POINTS[0];
    const car = w.spawnVehicle('taxi', x, y, Math.PI / 2);
    car.z = w.getGroundElevationAt(x, y);
    car.driverId = p.id;
    p.vehicleId = car.id;
    p.x = x;
    p.y = y;
    p.z = car.z;
    w.forceExitVehicle(p.id, 0);
    expect(p.vehicleId).toBeNull();
    expect(p.z).toBeCloseTo(w.getGroundElevationAt(p.x, p.y), 6);
  });
});
