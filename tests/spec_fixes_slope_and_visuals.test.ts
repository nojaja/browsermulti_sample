import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createCrowPerchFn } from '../src/domain/placement/crowRoosts';
import { roundAcutePolygonCorners } from '../src/domain/placement/proceduralStructures';
import { planTactilePaving, TACTILE_MIN_SIDEWALK } from '../src/domain/placement/tactilePaving';
import { buildRoadNetworkGeometry } from '../src/domain/road/roadNetwork';
import { getProjectRoadSurfaces } from '../src/domain/road/walkSurface';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { buildTerrainSurface } from '../src/domain/terrain/terrainSurface';
import { createPigeonFlocks, updatePigeonFlock } from '../src/domain/vfx/pigeons';
import { drawEditor2D } from '../src/editor/Editor2DRenderer';
import { TILE_ROLE_COLORS } from '../src/editor/EditorLayerController';
import { AudioEngine } from '../src/game-app/engine/audio/AudioEngine';
import { CameraController } from '../src/game-app/engine/camera/CameraController';
import {
  type LightPoolVehicle,
  VehicleLightPoolRenderer,
} from '../src/game-app/engine/lighting/VehicleLightPoolRenderer';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { computeVehicleGroundPose } from '../src/game-app/engine/sprite/VehicleGroundPose';
import { PigeonFlockRenderer } from '../src/game-app/engine/world/PigeonFlockRenderer';
import { VEHICLES } from '../src/game-app/game/constants';
import { WorldState } from '../src/game-app/game/WorldState';
import { buildNightGlowMesh, collectNightGlowQuads } from '../src/map/NightGlowMesh';
import { detectCameraOcclusion } from '../src/map/SeeThroughShader';
import { buildAwningAndPoleMesh } from '../src/map/StreetDressingMesh';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import { buildGrassShadowMesh, buildParkTreeShadowMesh } from '../src/map/WorldShadowBuilder';
import { RENDER_LAYERS } from '../src/shared/LightingShadowSystem';
import { installFakeAudio } from './helpers/fakeAudio';

/**
 * X方向に連続スロープと歩道付き道路を持つテスト用 MapProject を生成する
 * @param cellElevationsX X列 (0..7) ごとの標高 [m]
 * @param extraEdges 追加エッジ（高架テスト用など）
 * @returns MapProject
 */
function makeSlopeProject(cellElevationsX: readonly number[], extraEdges: MapProject['edges'] = []): MapProject {
  const terrainCells = Array.from({ length: 64 }, (_, idx) => {
    const rx = idx % 8;
    const z = cellElevationsX[Math.min(rx, cellElevationsX.length - 1)] ?? 0;
    return { z, slopeEast: true, slopeSouth: true };
  });
  return {
    version: '3.0.0',
    spec: {
      name: 'slope-test',
      description: 'slope verification map',
      chunksX: 1,
      chunksY: 1,
      seed: 42,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [
      { id: 'n1', x: 10, y: 100, z: 0 },
      { id: 'n2', x: 190, y: 100, z: 0 },
      ...extraEdges.flatMap((e) => [
        { id: `${e.id}_a`, x: 10, y: 140, z: 0 },
        { id: `${e.id}_b`, x: 190, y: 140, z: 0 },
      ]),
    ],
    edges: [
      {
        id: 'road_main',
        kind: 'road',
        from: 'n1',
        to: 'n2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
      ...extraEdges,
    ],
    zoningAreas: [],
    terrainCells,
    objects: [],
  };
}

/**
 * 多角形の最小内角 [rad] を算出する
 * @param poly 多角形頂点列
 * @returns 最小内角 [rad]
 */
function minInteriorAngleRad(poly: ReadonlyArray<readonly [number, number]>): number {
  let minAngle = Math.PI;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const prev = poly[(i - 1 + n) % n];
    const curr = poly[i];
    const next = poly[(i + 1) % n];
    const ux = prev[0] - curr[0];
    const uy = prev[1] - curr[1];
    const vx = next[0] - curr[0];
    const vy = next[1] - curr[1];
    const lu = Math.hypot(ux, uy);
    const lv = Math.hypot(vx, vy);
    if (lu < 1e-6 || lv < 1e-6) continue;
    const cos = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lu * lv)));
    minAngle = Math.min(minAngle, Math.acos(cos));
  }
  return minAngle;
}

/**
 * テスト用のモック 2D キャンバスコンテキストを生成する
 * @returns 塗りつぶし色を記録するコンテキストと記録配列
 */
function createRecording2DContext(): {
  ctx: CanvasRenderingContext2D;
  filledColors: string[];
} {
  const filledColors: string[] = [];
  /** 何もしない描画モック関数 */
  const noop = () => {};
  /** 塗りつぶし色を記録するモック関数 */
  const recordFill = () => {
    filledColors.push(String(ctx.fillStyle));
  };
  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '12px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    fillRect: recordFill,
    strokeRect: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    setLineDash: noop,
    fillText: noop,
  } as unknown as CanvasRenderingContext2D;
  return { ctx, filledColors };
}

describe('10項目の不具合修正・機能追加検証', () => {
  it('1. 30度以下の角になるビル多角形は角丸になり、30度以下の鋭角が残らない', () => {
    // 約 20 度（tan = 3.6/10）の鋭角を持つ三角形を丸める
    const sharpTriangle: Array<[number, number]> = [
      [0, 0],
      [10, 0],
      [10, 3.6],
    ];
    const rounded = roundAcutePolygonCorners(sharpTriangle);
    expect(rounded.length).toBeGreaterThan(sharpTriangle.length);
    // 元の30度以下の角が丸められ、最小内角が 30度 (PI/6) より大きくなる
    expect(minInteriorAngleRad(rounded)).toBeGreaterThan(Math.PI / 6);

    // 90度のみの矩形は角丸化されない
    const rect: Array<[number, number]> = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    expect(roundAcutePolygonCorners(rect)).toEqual(rect);
  });

  it('2. ハトは点字ブロックより上の描画順かつ歩道上の高さで描画される', () => {
    const roosts = [{ x: 10, y: 10, z: 0.17, groundZ: 0 }];
    const renderer = new PigeonFlockRenderer(roosts, 123);
    expect(renderer.birdMesh.renderOrder).toBe(RENDER_LAYERS.PED.renderOrder);
    renderer.dispose();

    // 目標点が歩道の外（車道）にあっても、ハト自身が歩道上にいる限り groundZ は点字ブロック（+0.162）より上に保たれる
    const flocks = createPigeonFlocks(roosts, 123);
    const bird = flocks[0].birds[0];
    bird.x = 10;
    bird.y = 10;
    bird.tx = 20; // 歩道外の目標点
    bird.ty = 20;
    bird.walkTimer = 1;
    /**
     * テスト用の地面高さ（常に 0）
     * @returns 0
     */
    const flatGround = () => 0;
    /**
     * テスト用の歩道範囲判定
     * @param x X 座標
     * @param y Y 座標
     * @returns 歩道内なら true
     */
    const inSidewalk = (x: number, y: number) => Math.hypot(x - 10, y - 10) < 3;
    /**
     * 脅威探索ダミー
     * @returns false
     */
    const noThreat = () => false;
    /**
     * 車両接触ダミー
     * @returns false
     */
    const noVehicle = () => false;
    /**
     * 固定乱数ダミー
     * @returns 0.5
     */
    const fixedRand = () => 0.5;
    const perchAt = createCrowPerchFn(flatGround, { isSidewalk: inSidewalk });
    updatePigeonFlock(
      flocks[0],
      roosts,
      { findThreat: noThreat, vehicleCovers: noVehicle },
      0.016,
      fixedRand,
      { x: 0, y: 0 },
      true,
      perchAt,
    );
    expect(bird.groundZ).toBeCloseTo(0.17, 6);
  });

  it('3. マップエディタ2D編集の配置物 (object) レイヤーでは背景として区画役割を表示する', () => {
    const project = makeSlopeProject([0]);
    project.tileRoles = { '0,0': 'commercial', '1,0': 'park' };
    const { ctx, filledColors } = createRecording2DContext();
    /** @returns 編集レイヤー名 */
    const getActiveLayer = () => 'object';
    /** @returns 選択なし */
    const getSelectedItem = () => null;
    /** @returns タイル行数 */
    const getTileRows = () => 2;
    /** @returns タイル列数 */
    const getTileCols = () => 2;
    /**
     * テスト用区画役割を返す
     * @param bx ブロック列
     * @returns 区画役割
     */
    const getTileRoleAt = (bx: number) => (bx === 1 ? 'park' : 'commercial');
    /** @returns 配置物なし */
    const getObjectAt = () => undefined;
    /** @returns 表示有効 */
    const isVisible = () => true;
    /** @returns 不透明度 1 */
    const getOpacity = () => 1;
    drawEditor2D({
      ctx,
      width: 400,
      height: 400,
      project,
      layerCtrl: {
        getActiveLayer,
        getSelectedItem,
        getTileRows,
        getTileCols,
        getTileRoleAt,
        getObjectAt,
        isVisible,
        getOpacity,
      } as unknown as Parameters<typeof drawEditor2D>[0]['layerCtrl'],
      camX: 10,
      camY: 10,
      zoom: 2,
      subTool: 'select',
      dragMode: 'none',
      dragStartWorld: { x: 0, y: 0 },
      dragCurrWorld: { x: 0, y: 0 },
      hoverWx: 0,
      hoverWy: 0,
      hoverTarget: null,
    });
    expect(filledColors).toContain(TILE_ROLE_COLORS.commercial);
    expect(filledColors).toContain(TILE_ROLE_COLORS.park);
  });

  it('4. 警察やカージャッカーがプレイヤーを引きずり下ろすときにも車両の扉が開く', () => {
    const project = makeSlopeProject([0, 0, 0, 0]);
    const world = new WorldState(
      { mode: 'points', mapId: 'shibuya', targetValue: 10000, timeLimitSec: 300, copsEnabled: true, maxWantedLevel: 4 },
      { project },
    );
    const renderer = new SpriteStackRenderer('noon');

    const p1 = world.addPlayer('p1', 'Driver', false);
    const car = world.spawnVehicle('taxi', 50, 100, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    p1.wantedLevel = 2;

    // 警察が引きずり下ろして逮捕するとき
    world.bustPlayer(p1.id);
    expect(car.doorTimer).toBeGreaterThanOrEqual(0.6);
    renderer.sync(world, 1 / 60, 'p1');
    // 0.6 -> 0.5 付近のフレームで扉が開いている（0.6 ちょうどだと sin(PI)=0 のため少し進める）
    car.tickTimers(0.2);
    renderer.sync(world, 1 / 60, 'p1');
    expect(Math.abs(renderer.getVehicleDoorAngle(car.id))).toBeGreaterThan(0.1);

    // カージャッカー（forceExitVehicle）がプレイヤーを引きずり下ろすとき
    const p2 = world.addPlayer('p2', 'Victim', false);
    const car2 = world.spawnVehicle('sports', 70, 100, 0);
    car2.z = world.getGroundElevationAt(car2.x, car2.y);
    car2.driverId = p2.id;
    p2.vehicleId = car2.id;
    world.forceExitVehicle(p2.id, 2.0);
    expect(car2.doorTimer).toBeGreaterThanOrEqual(0.6);
    car2.tickTimers(0.2);
    renderer.sync(world, 1 / 60, 'p2');
    expect(Math.abs(renderer.getVehicleDoorAngle(car2.id))).toBeGreaterThan(0.1);
  });

  it('5. BGMロード時のラジオノイズはワンショットSEを使わずシームレスなループ用ノイズバッファを使用する', () => {
    installFakeAudio();
    const audio = new AudioEngine();
    audio.unlock();
    const requestSpy = vi
      .spyOn(audio as unknown as { requestBuffer: (k: string) => string }, 'requestBuffer')
      .mockReturnValue('loading');
    audio.enterVehicleRadio('veh1');
    audio.selectRadioStation(1);
    audio.updateEngine(true, 0, 1, 0.016, 'taxi');
    const staticLoop = (
      audio as unknown as {
        radioStaticLoop: { key: string; source: { buffer: AudioBuffer | null; loop: boolean } } | null;
      }
    ).radioStaticLoop;
    expect(staticLoop).not.toBeNull();
    expect(staticLoop?.key).toBe('procedural/radio_static_loop');
    expect(staticLoop?.source.loop).toBe(true);
    const buf = staticLoop?.source.buffer;
    expect(buf).not.toBeNull();
    if (buf) {
      const ch = buf.getChannelData(0);
      // クロスフェードにより先頭と末尾のサンプル差が大きく跳ねない（クリックノイズなし）
      expect(Math.abs(ch[0] - ch[ch.length - 1])).toBeLessThan(0.3);
    }
    requestSpy.mockRestore();
  });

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

  it('9. 標高差6の連続する3タイルのスロープで車両がジャンプを繰り返さず、角度も斜面と一致する', () => {
    // 標高差6の連続する3タイルのスロープ（セル1:0, セル2:6, セル3:12, セル4:18）
    const project = makeSlopeProject([0, 0, 6, 12, 18, 18, 18, 18]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const p1 = world.addPlayer('p1', 'Driver', false);

    // 下り坂走行（x=95 -> x=30 へ西向き走行）
    const car = world.spawnVehicle('sports', 95, 100, Math.PI);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = -22;

    const spec = VEHICLES.sports;
    let maxAirGap = 0;
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 1, aimAngle: Math.PI, actions: 0 });
      world.step(1 / 60);
      const gz = world.getGroundElevationAt(car.x, car.y, car.z);
      maxAirGap = Math.max(maxAirGap, Math.abs(car.z - gz));
      expect(car.vz).toBe(0);
    }
    expect(maxAirGap).toBeLessThanOrEqual(0.05);

    // スロープ中央 (x=62.5) での姿勢角が斜面勾配 atan(6/25) と一致すること
    const midX = 62.5;
    const midZ = world.getGroundElevationAt(midX, 100);
    const pose = computeVehicleGroundPose(
      (gx, gy) => world.getGroundElevationAt(gx, gy, midZ),
      midX,
      100,
      0,
      spec,
      midZ,
    );
    expect(pose.pitch).toBeCloseTo(Math.atan(6 / 25), 2);
  });

  it('10. 標高差6の連続する3タイルのスロープでプレイヤーがジャンプを繰り返さず路面を走る', () => {
    const project = makeSlopeProject([0, 0, 6, 12, 18, 18, 18, 18]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const p1 = world.addPlayer('p1', 'Runner', false);
    p1.x = 90;
    p1.y = 100;
    p1.z = world.getGroundElevationAt(p1.x, p1.y);

    // 西向きに下り坂をダッシュ走行
    let maxAirGap = 0;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: -1, moveY: 0, aimAngle: Math.PI, actions: 0 });
      world.step(1 / 60);
      const gz = world.getGroundElevationAt(p1.x, p1.y, p1.z);
      maxAirGap = Math.max(maxAirGap, Math.abs(p1.z - gz));
      expect(p1.vz).toBe(0);
    }
    expect(maxAirGap).toBeLessThanOrEqual(0.05);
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

  it('13. 標高差30の連続する3タイルのスロープを車両が登るとき地面に埋まらず角度も斜面と一致する', () => {
    // slopeSouth: false の東西連続スロープ（標高差30: 0 -> 30 -> 60 -> 90）
    const terrainCells = Array.from({ length: 64 }, (_, idx) => {
      const rx = idx % 8;
      const elevs = [0, 0, 30, 60, 90, 90, 90, 90];
      return { z: elevs[rx] ?? 90, slopeEast: true, slopeSouth: false };
    });
    const project = { ...makeSlopeProject([0, 0, 30, 60, 90, 90, 90, 90]), terrainCells };
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const renderer = new SpriteStackRenderer('noon');
    const p1 = world.addPlayer('p1', 'Climber', false);
    const car = world.spawnVehicle('sports', 30, 100, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 18;

    const spec = VEHICLES.sports;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      const gz = world.getGroundElevationAt(car.x, car.y, car.z);
      // 車両が崖判定で押し戻されたり地面に埋まったりしないこと
      expect(car.z).toBeGreaterThanOrEqual(gz - 0.05);
      expect(car.z).toBeLessThanOrEqual(gz + 0.1);
    }
    // 3タイル登坂後（x > 70）まで到達し、描画メッシュの姿勢角と底面が斜面に沿っていること
    expect(car.x).toBeGreaterThan(70);
    renderer.sync(world, 1 / 60, 'p1');
    const carMesh = (renderer as unknown as { vehicleMeshes: Map<string, THREE.Group> }).vehicleMeshes.get(car.id)!;
    expect(carMesh.rotation.z).toBeCloseTo(Math.atan(30 / 25), 2);
    carMesh.updateMatrixWorld(true);
    for (const [f, r] of [
      [0.5, 0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [-0.5, -0.5],
    ]) {
      const corner = new THREE.Vector3(f * spec.lengthMeters, 0, r * spec.widthMeters).applyMatrix4(
        carMesh.matrixWorld,
      );
      expect(corner.y).toBeGreaterThanOrEqual(world.getGroundElevationAt(corner.x, corner.z, car.z) - 0.05);
    }
  });

  it('14. [30,60,66,66] のスロープ頂上付近でも車両が地面に埋まらない', () => {
    const project = makeSlopeProject([30, 30, 60, 66, 66, 66, 66, 66]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const renderer = new SpriteStackRenderer('noon');
    const p1 = world.addPlayer('p1', 'SummitDriver', false);
    const car = world.spawnVehicle('sports', 35, 100, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 18;

    const spec = VEHICLES.sports;
    for (let i = 0; i < 140; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      renderer.sync(world, 1 / 60, 'p1');
      const carMesh = (renderer as unknown as { vehicleMeshes: Map<string, THREE.Group> }).vehicleMeshes.get(car.id)!;
      carMesh.updateMatrixWorld(true);
      // 車体中央底面と四隅底面が地面に埋まらないこと
      const centerWorld = new THREE.Vector3(0, 0, 0).applyMatrix4(carMesh.matrixWorld);
      expect(centerWorld.y).toBeGreaterThanOrEqual(
        world.getGroundElevationAt(centerWorld.x, centerWorld.z, car.z) - 0.05,
      );
      for (const [f, r] of [
        [0.5, 0.5],
        [0.5, -0.5],
        [-0.5, 0.5],
        [-0.5, -0.5],
      ]) {
        const corner = new THREE.Vector3(f * spec.lengthMeters, 0, r * spec.widthMeters).applyMatrix4(
          carMesh.matrixWorld,
        );
        expect(corner.y).toBeGreaterThanOrEqual(world.getGroundElevationAt(corner.x, corner.z, car.z) - 0.05);
      }
    }
  });

  it('15. [[60,66],[66,60]] の鞍点スロープ交差付近で道路メッシュがスパイク状に破綻しない', () => {
    const terrainCells = Array.from({ length: 64 }, (_, idx) => {
      const rx = idx % 8;
      const ry = Math.floor(idx / 8);
      // [[60, 66], [66, 60]] の 4 セル交点 (25, 25) および (50, 50) 付近の鞍点地形
      const z = (rx % 2 === 0) !== (ry % 2 === 0) ? 66 : 60;
      return { z, slopeEast: true, slopeSouth: true };
    });
    const project: MapProject = {
      ...makeSlopeProject([60]),
      terrainCells,
      nodes: [
        { id: 'c', x: 25, y: 25, z: 60 },
        { id: 'w', x: 5, y: 25, z: 60 },
        { id: 'e', x: 75, y: 25, z: 60 },
        { id: 'n', x: 25, y: 5, z: 60 },
        { id: 's', x: 25, y: 75, z: 60 },
      ],
      edges: [
        {
          id: 'ew1',
          kind: 'road',
          from: 'w',
          to: 'c',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'ew2',
          kind: 'road',
          from: 'c',
          to: 'e',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'ns1',
          kind: 'road',
          from: 'n',
          to: 'c',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'ns2',
          kind: 'road',
          from: 'c',
          to: 's',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
    };
    const geo = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, 1);
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 1; i < geo.layer1RoadVertices.length; i += 3) {
      minY = Math.min(minY, geo.layer1RoadVertices[i]);
      maxY = Math.max(maxY, geo.layer1RoadVertices[i]);
    }
    // 標高 60..66 の地形上なので、道路面の高さが異常なスパイク (67m超や59m未満) にならないこと
    expect(minY).toBeGreaterThanOrEqual(59.9);
    expect(maxY).toBeLessThanOrEqual(66.5);
  });
});

/** スロープ組み合わせパターン種別 */
type SlopePatternKind = 'checker_AB_BA' | 'step_AABB' | 'ridge_ABA' | 'double_AABC';

/** パラメータ化テストのケース定義 */
interface SlopePatternCase {
  label: string;
  kind: SlopePatternKind;
  diff: number;
}

const SLOPE_PATTERN_CASES: SlopePatternCase[] = (
  ['checker_AB_BA', 'step_AABB', 'ridge_ABA', 'double_AABC'] as const
).flatMap((kind) =>
  [
    { tag: '小', diff: 6 },
    { tag: '中', diff: 18 },
    { tag: '大', diff: 36 },
  ].map(({ tag, diff }) => ({
    label: `${kind} 標高差${tag}(${diff})`,
    kind,
    diff,
  })),
);

/**
 * パターン種別に応じたセル標高を算出する
 * @param kind パターン種別
 * @param rx Xタイルインデックス
 * @param ry Yタイルインデックス
 * @param base 基準標高 [m]
 * @param diff 標高差 [m]
 * @returns セル標高 [m]
 */
function computePatternCellZ(kind: SlopePatternKind, rx: number, ry: number, base: number, diff: number): number {
  if (kind === 'checker_AB_BA') return rx % 2 === ry % 2 ? base : base + diff;
  if (kind === 'step_AABB') return rx >= 4 ? base + diff : base;
  if (kind === 'ridge_ABA') return rx === 2 || rx === 3 ? base + diff : base;
  return computeDoubleAabcZ(rx, base, diff);
}

/**
 * double_AABC パターンのセル標高を算出する
 * @param rx Xタイルインデックス
 * @param base 基準標高 [m]
 * @param diff 標高差 [m]
 * @returns セル標高 [m]
 */
function computeDoubleAabcZ(rx: number, base: number, diff: number): number {
  if (rx >= 4) return base + diff * 2;
  return rx === 3 ? base + diff : base;
}

/**
 * テスト用の地上道路エッジ記述子を作成する
 * @param id エッジID
 * @param from 始点ノードID
 * @param to 終点ノードID
 * @returns MapEdge
 */
function makePatternRoadEdge(id: string, from: string, to: string): MapProject['edges'][number] {
  return {
    id,
    kind: 'road',
    from,
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
  };
}

/**
 * パターン種別と標高差から 8x8 地形セル配列とテスト用道路付き MapProject を生成する
 * @param kind パターン種別
 * @param diff A/B/C間の標高差 [m]
 * @returns 十字路付き MapProject
 */
function makePatternProject(kind: SlopePatternKind, diff: number): MapProject {
  const base = 10;
  const terrainCells = Array.from({ length: 64 }, (_, idx) => ({
    z: computePatternCellZ(kind, idx % 8, Math.floor(idx / 8), base, diff),
    slopeEast: true,
    slopeSouth: true,
  }));
  return {
    ...makeSlopeProject([base]),
    terrainCells,
    nodes: [
      { id: 'c', x: 75, y: 75, z: base },
      { id: 'w', x: 15, y: 75, z: base },
      { id: 'e', x: 135, y: 75, z: base },
      { id: 'n', x: 75, y: 15, z: base },
      { id: 's', x: 75, y: 135, z: base },
    ],
    edges: [
      makePatternRoadEdge('ew1', 'w', 'c'),
      makePatternRoadEdge('ew2', 'c', 'e'),
      makePatternRoadEdge('ns1', 'n', 'c'),
      makePatternRoadEdge('ns2', 'c', 's'),
    ],
  };
}

/**
 * 車両ローカル15グリッド点での描画高さと地面高さの最小クリアランスを計算する
 * @param groundAt 地面高さ関数
 * @param x 車両X
 * @param y 車両Y
 * @param angle 車両向き
 * @param pose 車両ポーズ
 * @param spec 車体サイズ
 * @param spec.lengthMeters 全長 [m]
 * @param spec.widthMeters 幅 [m]
 * @returns 最小クリアランス [m]
 */
function minVehiclePoseClearance(
  groundAt: (gx: number, gy: number) => number,
  x: number,
  y: number,
  angle: number,
  pose: ReturnType<typeof computeVehicleGroundPose>,
  spec: { lengthMeters: number; widthMeters: number },
): number {
  const hl = spec.lengthMeters * 0.5;
  const hw = spec.widthMeters * 0.5;
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const sinP = Math.sin(pose.pitch);
  const cosP = Math.cos(pose.pitch);
  const sinR = Math.sin(pose.roll);
  const cosR = Math.cos(pose.roll);
  let minClearance = Infinity;
  for (const f of [-1, -0.5, 0, 0.5, 1]) {
    for (const r of [-1, 0, 1]) {
      const lx = f * hl * cosP;
      const lz = r * hw * cosR;
      const wx = x + fx * lx - fy * lz;
      const wy = y + fy * lx + fx * lz;
      const planeY = pose.y + f * hl * sinP - r * hw * sinR * cosP;
      minClearance = Math.min(minClearance, planeY - groundAt(wx, wy));
    }
  }
  return minClearance;
}

/**
 * ヘッドライト1インスタンスの8分割カーブ頂点が地形以下に潜っていないか最小クリアランスを求める
 * @param mesh ヘッドライトInstancedMesh
 * @param idx インスタンス番号
 * @param groundAt 地面高さ関数
 * @returns 最小クリアランス [m]
 */
function minHeadlightCurveClearance(
  mesh: THREE.InstancedMesh,
  idx: number,
  groundAt: (gx: number, gy: number) => number,
): number {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(idx, m);
  const c0 = mesh.geometry.getAttribute('aCurve0') as THREE.InstancedBufferAttribute;
  const c1 = mesh.geometry.getAttribute('aCurve1') as THREE.InstancedBufferAttribute;
  const cp = mesh.geometry.getAttribute('aCurvePitchLen') as THREE.InstancedBufferAttribute;
  const sinLenInv = cp.getX(idx);
  const cosP = cp.getY(idx);
  const offsets = [
    c0.getX(idx),
    c0.getY(idx),
    c0.getZ(idx),
    c0.getW(idx),
    c1.getX(idx),
    c1.getY(idx),
    c1.getZ(idx),
    c1.getW(idx),
  ];
  const v = new THREE.Vector3();
  let minClearance = Infinity;
  for (let k = 0; k < 8; k++) {
    const lx = -0.5 + k / 7;
    const off = offsets[k];
    for (const lz of [-0.5, 0, 0.5]) {
      v.set(lx + sinLenInv * off, cosP * off, lz).applyMatrix4(m);
      minClearance = Math.min(minClearance, v.y - groundAt(v.x, v.z));
    }
  }
  return minClearance;
}

describe('スロープ組み合わせパターン（大小中）の網羅検証とNPC車強奪', () => {
  it.each(SLOPE_PATTERN_CASES)('16. 道路破綻なし ($label)', ({ kind, diff }) => {
    const project = makePatternProject(kind, diff);
    const surface = buildTerrainSurface({ cells: project.terrainCells, chunksX: 1, corridors: [] });
    const geo = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, 1, surface);
    expect(geo.layer1RoadVertices.length).toBeGreaterThan(0);
    let maxSink = 0;
    let maxFloat = -Infinity;
    for (let i = 0; i < geo.layer1RoadVertices.length; i += 3) {
      const vx = geo.layer1RoadVertices[i];
      const vy = geo.layer1RoadVertices[i + 1];
      const vz = geo.layer1RoadVertices[i + 2];
      expect(Number.isFinite(vy)).toBe(true);
      const gz = surface.heightAt(vx, vz);
      maxSink = Math.max(maxSink, gz - vy);
      maxFloat = Math.max(maxFloat, vy - gz);
    }
    // 路面は地形の低い方と高い方の平均に置くので、掘り下げも浮き上がりも、片側に寄せたとき（diff=36で23.8m等）より小さい
    const limit = Math.max(3.3, diff * 0.3);
    expect(maxSink).toBeLessThanOrEqual(limit);
    expect(maxFloat).toBeLessThanOrEqual(limit);
  });

  it.each(SLOPE_PATTERN_CASES)('17. スロープ通過時の車両埋没・ジャンプ破綻なし ($label)', ({ kind, diff }) => {
    const project = makePatternProject(kind, diff);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const p1 = world.addPlayer('p1', 'Driver', false);
    const car = world.spawnVehicle('taxi', 20, 75, 0, false);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    const spec = VEHICLES[car.category];

    let minClearance = Infinity;
    for (let step = 0; step < 120; step++) {
      world.applyInput('p1', { seq: step + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      // 坂を登り切って下りに転じる形（市松・尾根）では、頂上から飛び出してよい
      if (kind !== 'checker_AB_BA' && kind !== 'ridge_ABA') expect(car.vz).toBe(0);
      /**
       * 車両現在高さ付近の地面高さを返す
       * @param gx X座標
       * @param gy Y座標
       * @returns 地面高さ [m]
       */
      const groundAt = (gx: number, gy: number) => world.getGroundElevationAt(gx, gy, car.z);
      const pose = computeVehicleGroundPose(groundAt, car.x, car.y, car.angle, spec, car.z);
      minClearance = Math.min(minClearance, minVehiclePoseClearance(groundAt, car.x, car.y, car.angle, pose, spec));
    }
    expect(car.x).toBeGreaterThan(35);
    expect(minClearance).toBeGreaterThanOrEqual(-0.02);
  });

  it.each(SLOPE_PATTERN_CASES)('18. 街灯の光・草木の影・ヘッドライトの光が欠けない ($label)', ({ kind, diff }) => {
    const project = makePatternProject(kind, diff);
    const surface = buildTerrainSurface({ cells: project.terrainCells, chunksX: 1, corridors: [] });
    /**
     * 地形表面の地面高さを返す
     * @param gx X座標
     * @param gy Y座標
     * @returns 地面高さ [m]
     */
    const groundAt = (gx: number, gy: number) => surface.heightAt(gx, gy);

    // 街灯の光だまり：セル境界(x=50, 75, 100)をまたぐ位置で全頂点が地形以上
    const glowQuads = collectNightGlowQuads(project, [], groundAt, null, {
      streetLights: [
        {
          edgeId: 'ew1',
          side: 'left',
          along: 35,
          x: 50,
          y: 75,
          z: groundAt(50, 75),
          angle: 0,
          height: 8,
          headX: 50,
          headY: 75,
        },
        {
          edgeId: 'ew2',
          side: 'left',
          along: 10,
          x: 75,
          y: 75,
          z: groundAt(75, 75),
          angle: 0,
          height: 8,
          headX: 75,
          headY: 75,
        },
      ],
    });
    const glowMesh = buildNightGlowMesh(glowQuads, groundAt);
    expect(glowMesh).not.toBeNull();
    const glowPos = glowMesh!.geometry.getAttribute('position');
    for (let i = 0; i < glowPos.count; i++) {
      expect(glowPos.getY(i)).toBeGreaterThanOrEqual(groundAt(glowPos.getX(i), glowPos.getZ(i)) - 0.001);
    }

    // 草木の影：セル境界をまたぐ位置でディスク四隅が地面以上
    const treeMesh = buildParkTreeShadowMesh(
      [
        { x: 50, y: 75, z: groundAt(50, 75), height: 6, canopyRadius: 2.5, rotationRad: 0, tint: 0 },
        { x: 75, y: 75, z: groundAt(75, 75), height: 6, canopyRadius: 2.5, rotationRad: 0, tint: 0 },
      ],
      groundAt,
    );
    expect(treeMesh).not.toBeNull();
    const m = new THREE.Matrix4();
    const corner = new THREE.Vector3();
    for (let idx = 0; idx < treeMesh!.count; idx++) {
      treeMesh!.getMatrixAt(idx, m);
      for (const [lx, lz] of [
        [0, 0],
        [-0.5, -0.5],
        [0.5, -0.5],
        [-0.5, 0.5],
        [0.5, 0.5],
      ]) {
        corner.set(lx, 0, lz).applyMatrix4(m);
        expect(corner.y).toBeGreaterThanOrEqual(groundAt(corner.x, corner.z) - 0.001);
      }
    }

    // ヘッドライトの光：セル境界をまたぐ車両のカーブオフセット適用後全頂点が地面以上
    const renderer = new VehicleLightPoolRenderer(4);
    const cars: LightPoolVehicle[] = [
      {
        x: 70,
        y: 75,
        z: groundAt(70, 75),
        angle: 0,
        isAlive: true,
        driverId: 'p1',
        honking: false,
        spec: { lengthMeters: 4.5, widthMeters: 1.8 },
      },
    ];
    renderer.update(cars, 1, 70, 75, 22, 0, (gx, gy) => groundAt(gx, gy));
    expect(renderer.headMesh.count).toBe(2);
    expect(minHeadlightCurveClearance(renderer.headMesh, 0, groundAt)).toBeGreaterThanOrEqual(-0.001);
    expect(minHeadlightCurveClearance(renderer.headMesh, 1, groundAt)).toBeGreaterThanOrEqual(-0.001);
  });

  it('19. NPCがプレイヤーの車を奪うとき扉が開き、プレイヤーは開いた扉側に出て、NPCは扉を閉めるまで待ってから発進する', () => {
    const project = makeSlopeProject([0, 0, 0, 0, 0, 0, 0, 0]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const p1 = world.addPlayer('p1', 'Victim', false);
    const car = world.spawnVehicle('taxi', 50, 100, 0, false);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    p1.x = car.x;
    p1.y = car.y;

    // 運転席側 (+Math.PI/2 => +Y方向) のすぐ近くに車泥棒NPCを配置
    const thief = world.npcManager.pedManager.spawnPedestrian('car_thief', 50, 103.5);
    thief.state = 'steal_car';
    thief.targetId = car.id;
    const doorDirX = Math.cos(car.angle + Math.PI / 2);
    const doorDirY = Math.sin(car.angle + Math.PI / 2);

    // 接近して強奪が完了するまでステップ実行
    let stolen = false;
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (car.driverId === thief.id) {
        stolen = true;
        break;
      }
    }
    expect(stolen).toBe(true);
    // 1. 車両の扉が開いていること
    expect(car.doorTimer).toBeGreaterThanOrEqual(0.5);
    // 2. プレイヤーは開いた扉側 (+Math.PI/2) に出ていること
    expect(p1.vehicleId).toBeNull();
    const playerSideDot = (p1.x - car.x) * doorDirX + (p1.y - car.y) * doorDirY;
    expect(playerSideDot).toBeGreaterThan(1.0);

    // 3. NPCは奪った直後、扉を閉めるモーションの間 (0.3s) は発進せず待機すること
    const posAtTakeoverX = car.x;
    const posAtTakeoverY = car.y;
    for (let i = 0; i < 18; i++) {
      world.step(1 / 60);
      expect(car.throttleActive).toBe(false);
    }
    expect(Math.hypot(car.x - posAtTakeoverX, car.y - posAtTakeoverY)).toBeLessThan(0.2);

    // 4. 扉が閉まりきった後は通常通りアクセルを踏んで発進すること
    for (let i = 0; i < 40; i++) {
      world.step(1 / 60);
    }
    expect(car.doorTimer).toBe(0);
    expect(Math.hypot(car.x - posAtTakeoverX, car.y - posAtTakeoverY)).toBeGreaterThan(0.5);
  });

  it('20. 上りスロープ頂上を高速で越えたとき車両が空中に飛び出してジャンプできる', () => {
    const project = makeSlopeProject([0, 0, 12, 24, 12, 0, 0, 0]);
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 10000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const p1 = world.addPlayer('p1', 'StuntDriver', false);
    const car = world.spawnVehicle('sports', 55, 100, 0, false);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 28;

    let jumped = false;
    let maxAirClearance = 0;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      const gz = world.getGroundElevationAt(car.x, car.y, car.z);
      if (car.vz > 0) jumped = true;
      maxAirClearance = Math.max(maxAirClearance, car.z - gz);
    }
    expect(jumped).toBe(true);
    expect(maxAirClearance).toBeGreaterThan(0.5);
  });
});
