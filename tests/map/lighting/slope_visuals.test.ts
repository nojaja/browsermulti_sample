import * as THREE from 'three';
import { expect, it } from 'vitest';
import { planTactilePaving, TACTILE_MIN_SIDEWALK } from '../../../src/domain/placement/tactilePaving';
import { getProjectRoadSurfaces } from '../../../src/domain/road/walkSurface';
import { CameraController } from '../../../src/game-app/engine/camera/CameraController';
import {
  type LightPoolVehicle,
  VehicleLightPoolRenderer,
} from '../../../src/game-app/engine/lighting/VehicleLightPoolRenderer';
import { buildAwningAndPoleMesh } from '../../../src/map/environment/StreetDressingMesh';
import { buildNightGlowMesh, collectNightGlowQuads } from '../../../src/map/lighting/NightGlowMesh';
import { buildGrassShadowMesh, buildParkTreeShadowMesh } from '../../../src/map/lighting/WorldShadowBuilder';
import { detectCameraOcclusion } from '../../../src/map/shaders/SeeThroughShader';
import { populateV3SceneGroup } from '../../../src/map/V3SceneBuilder';
import { makeSlopeProject } from '../../helpers/map/slopeProjects';

describe('急なスロープの描画', () => {
  it('6. 標高差36以上のスロープで Xray が動作せず、高架下では引き続き動作する', async () => {
    const project = makeSlopeProject(
      [0, 0, 36, 72, 72, 72, 72, 72],
      [
        {
          id: 'viaduct_1',
          kind: 'road',
          from: 'viaduct_1_a',
          to: 'viaduct_1_b',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'viaduct',
          viaductHeightMeters: 8,
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    );
    const group = new THREE.Group();
    await populateV3SceneGroup(group, project);
    group.updateMatrixWorld(true);

    // 標高差36以上のスロープ区間（x = 62.5, y = 100）に自機がいるとき南側カメラからのレイが遮蔽判定にならない
    const headZ = 36;
    const head = new THREE.Vector3(62.5, headZ + 0.8, 100);
    const cam = new CameraController(16 / 9, 'aerial');
    for (let i = 0; i < 120; i++) cam.update(62.5, 100, 0, 0, false, 1 / 30, 0, 0, false, headZ);
    cam.camera.updateMatrixWorld(true);
    expect(detectCameraOcclusion(cam.camera.position, head, group)).toBe(false);

    // 一方で高架道路メッシュは noOcclusion を持たないため、高架下では遮蔽が検出される
    let groundRoadCount = 0;
    let elevatedRoadCount = 0;
    group.traverse((o) => {
      if (o.name === 'roadSurface') {
        if (o.userData.noOcclusion && o.userData.noSeeThrough) groundRoadCount++;
        else elevatedRoadCount++;
      }
    });
    expect(groundRoadCount).toBeGreaterThan(0);
    expect(elevatedRoadCount).toBeGreaterThan(0);
  });

  it('7. 標高差36以上のスロープでもロービームが表示され、斜面のピッチ角に沿う', () => {
    // 25m あたり 36m 上昇（勾配 1.44）
    const grade = 36 / 25;
    /**
     * テスト用急スロープ地面高さ
     * @param x X 座標
     * @returns 標高 [m]
     */
    const groundAt = (x: number) => 1 + x * grade;
    const r = new VehicleLightPoolRenderer(8);
    const v: LightPoolVehicle = {
      x: 20,
      y: 0,
      z: groundAt(20),
      angle: 0,
      isAlive: true,
      spec: { lengthMeters: 4.4, widthMeters: 2.0 },
      driverId: 'p1',
      honking: false,
      numericId: 1,
    };
    r.update([v], 1, 20, 0, 21, 0, groundAt);
    expect(r.group.visible).toBe(true);
    expect(r.headMesh.count).toBe(2);

    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    r.headMesh.getMatrixAt(0, m);
    m.decompose(p, q, s);
    // ロービーム中心がその地点の地面より上にあり、ピッチ角が斜面に一致すること
    expect(p.y).toBeCloseTo(groundAt(p.x) + 0.08, 1);
    const euler = new THREE.Euler().setFromQuaternion(q, 'YXZ');
    expect(euler.z).toBeCloseTo(Math.atan(grade), 2);
    r.dispose();
  });

  it('8. 標高差36以上のスロープでも黄色の点字ブロックが生成され、傾斜に沿って歩道上面の上に表示される', () => {
    const project = makeSlopeProject([0, 0, 36, 72, 72, 72, 72, 72]);
    const surfaces = getProjectRoadSurfaces(project);
    /**
     * テスト用急スロープ地面高さ
     * @param x X 座標
     * @returns 標高 [m]
     */
    const groundAt = (x: number) => Math.max(0, (x - 25) * (36 / 25));
    const tiles = planTactilePaving(project, surfaces, groundAt);
    // スロープ区間 (x: 25..75) に点字ブロックが存在すること
    const slopeTiles = tiles.filter((t) => t.x > 30 && t.x < 70);
    expect(TACTILE_MIN_SIDEWALK).toBeGreaterThanOrEqual(2);
    expect(slopeTiles.length).toBeGreaterThan(10);
    // 各タイルの 4 隅の高さがスロープの勾配に応じて傾いており、水平潰れしていないこと
    const angled = slopeTiles.find((t) => t.zCorners && Math.abs(t.zCorners[1] - t.zCorners[0]) > 0.5);
    expect(angled).toBeDefined();

    const mesh = buildAwningAndPoleMesh([], [], slopeTiles);
    expect(mesh).not.toBeNull();
    const pos = mesh!.geometry.getAttribute('position');
    expect(pos.count).toBe(slopeTiles.length * 6);
  });

  it('11. 標高差36の連続する3タイルのスロープで草木の影が斜面に沿って傾き欠けずに描画される', () => {
    const grade = 36 / 25;
    /**
     * 標高差36/25mの連続スロープ地面高さ
     * @param x X 座標
     * @returns 標高 [m]
     */
    const groundAt = (x: number) => Math.max(0, (x - 25) * grade);
    const grassMesh = buildGrassShadowMesh(
      [{ x: 50, y: 100, z: groundAt(50), rotationRad: 0, scale: 1, scaleY: 1 }],
      1.4,
      0.65,
      Number.POSITIVE_INFINITY,
      groundAt,
    );
    const treeMesh = buildParkTreeShadowMesh(
      [{ x: 60, y: 100, z: groundAt(60), height: 6, canopyRadius: 2.5, rotationRad: 0, tint: 0 }],
      groundAt,
    );
    expect(grassMesh).not.toBeNull();
    expect(treeMesh).not.toBeNull();

    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    treeMesh!.getMatrixAt(0, m);
    m.decompose(p, q, s);
    // 影の円板が投影先 (p.x) の地面高さの上にあり、斜面のピッチ角 atan(36/25) で傾いていること
    expect(p.y).toBeGreaterThanOrEqual(groundAt(p.x));
    const euler = new THREE.Euler().setFromQuaternion(q, 'YZX');
    expect(euler.z).toBeCloseTo(Math.atan(grade), 2);
  });

  it('12. 標高差36の連続する3タイルのスロープで街灯の地面光が地形に沿って分割・追従し欠けない', () => {
    const project = makeSlopeProject([0, 0, 36, 72, 108, 108, 108, 108]);
    const grade = 36 / 25;
    /**
     * 標高差36/25mの連続スロープ地面高さ
     * @param x X 座標
     * @returns 標高 [m]
     */
    const groundAt = (x: number) => Math.max(0, (x - 50) * grade);
    const quads = collectNightGlowQuads(project, [], groundAt, null, {
      streetLights: [
        {
          edgeId: 'road_main',
          side: 'left',
          along: 50,
          x: 62.5,
          y: 95,
          z: groundAt(62.5),
          angle: Math.PI / 2,
          height: 8,
          headX: 62.5,
          headY: 97,
        },
      ],
    });
    const mesh = buildNightGlowMesh(quads, groundAt);
    expect(mesh).not.toBeNull();
    const pos = mesh!.geometry.getAttribute('position');
    // 坂の折れ目をまたぐ光だまりが分割され、全頂点がその地点の地面高さ以上に配置されていること
    expect(pos.count).toBeGreaterThan(quads.length * 4);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      expect(vy).toBeGreaterThanOrEqual(groundAt(vx) + 0.04);
    }
  });
});
