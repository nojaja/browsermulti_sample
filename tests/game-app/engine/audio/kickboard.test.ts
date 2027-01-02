import { describe, expect, it } from 'vitest';
import { isVehicleEngineRunning } from '../../../../src/game-app/engine/audio/VehicleEngineMix';
import { SpriteStackRenderer } from '../../../../src/game-app/engine/sprite/SpriteStackRenderer';
import { VEHICLES } from '../../../../src/game-app/game/constants';
import {
  computeLeftEdgeOffset,
  offsetPointToLeftEdge,
  snapToLane,
} from '../../../../src/game-app/game/npc/traffic/lane/LaneDriving';
import { beginEnter, beginExit, stepBoarding } from '../../../../src/game-app/game/systems/vehicle/VehicleBoarding';
import { gedge, gnode, makeRoadGraphWorld } from '../../../helpers/world/roadGraphWorld';
import { createMinimalTestWorld } from '../../../helpers/world/testMapProject';

describe('電動キックボード (kickboard)', () => {
  it('スペックが特定小型原動機付自転車の要件とオープン・左側端・静音設定を満たす', () => {
    const spec = VEHICLES.kickboard;
    expect(spec.name).toBe('電動キックボード');
    expect(spec.classKey).toBe('standard');
    expect(spec.trafficBucket).toBe('bad_car');
    expect(spec.aiMaxSpeed).toBeCloseTo(5.6, 2);
    expect(spec.maxSpeed).toBe(10);
    expect(spec.openRider).toBe(true);
    expect(spec.hasDoors).toBe(false);
    expect(spec.keepLeftEdge).toBe(true);
    expect(spec.engineSound).toBe('silent');
    expect(spec.mission).toBe('AT');
    expect(spec.driveType).toBe('FF');
    expect(spec.weightKg).toBe(19);
    expect(spec.riderOffset).toEqual({ forward: -0.12, up: 0.17 });
  });

  it('電動モーター静音車両としてエンジン稼働音の対象外になる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const kb = world.spawnVehicle('kickboard', 100, 100, 0);
    kb.driverId = 'p1';
    expect(isVehicleEngineRunning(kb)).toBe(false);
  });

  it('プレイヤーが乗車してもメッシュが非表示にならずデッキ上に立ち乗り表示される', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'Rider', false);
    const kb = world.spawnVehicle('kickboard', 120, 140, 0);
    kb.driverId = p.id;
    p.vehicleId = kb.id;
    p.x = kb.x;
    p.y = kb.y;
    p.z = kb.z;

    const renderer = new SpriteStackRenderer();
    renderer.sync(world, 1 / 60, 'p1');

    const pMesh = renderer.characterVisuals.playerMeshes.get('p1');
    expect(pMesh).toBeDefined();
    expect(pMesh?.visible).toBe(true);
    expect(pMesh?.position.x).toBeCloseTo(kb.x - 0.12, 3);
    expect(pMesh?.position.z).toBeCloseTo(kb.y, 3);
    expect(pMesh?.position.y).toBeGreaterThan(kb.z + 0.17);
    // 実体プレイヤーが乗っているため仮想ライダーは重複生成されない
    expect(renderer.characterVisuals.openRiderMeshes.has(kb.id)).toBe(false);
    // 扉のない車両なので運転席ドアピボットを持たない
    expect(renderer.vehicleVisuals.vehicleMeshes.get(kb.id)?.userData.driverDoor).toBeUndefined();
    renderer.dispose();
  });

  it('NPC ドライバーおよびゲスト側の乗車中フラグのみ同期された状態でもデッキ上にライダーが表示される', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'Observer', false);
    p.x = 120;
    p.y = 140;

    const npcKb = world.spawnVehicle('kickboard', 125, 140, Math.PI / 2);
    npcKb.isNpc = true;
    npcKb.driverId = `npc_${npcKb.id}`;

    const guestKb = world.spawnVehicle('kickboard', 130, 140, 0);
    guestKb.driverId = null;
    guestKb.lightsOccupied = true;

    const emptyKb = world.spawnVehicle('kickboard', 135, 140, 0);
    emptyKb.driverId = null;
    emptyKb.lightsOccupied = false;

    const renderer = new SpriteStackRenderer();
    renderer.sync(world, 1 / 60, 'p1');

    const npcRider = renderer.characterVisuals.openRiderMeshes.get(npcKb.id);
    expect(npcRider?.visible).toBe(true);
    expect(npcRider?.position.x).toBeCloseTo(npcKb.x, 3);
    expect(npcRider?.position.z).toBeCloseTo(npcKb.y - 0.12, 3);

    expect(renderer.characterVisuals.openRiderMeshes.get(guestKb.id)?.visible).toBe(true);
    expect(renderer.characterVisuals.openRiderMeshes.has(emptyKb.id)).toBe(false);

    // 爆発したらライダーも消える
    npcKb.exploded = true;
    renderer.sync(world, 1 / 60, 'p1');
    expect(renderer.characterVisuals.openRiderMeshes.has(npcKb.id)).toBe(false);
    renderer.dispose();
  });

  it('扉のない車両として乗降時に doorTimer を立てず開閉フェーズをスキップして乗降できる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'Rider', false);
    const kb = world.spawnVehicle('kickboard', 120, 140, 0);
    p.x = 120;
    p.y = 141.2;

    expect(beginEnter(world, p, kb)).toBe(true);
    let seated = false;
    for (let i = 0; i < 120; i++) {
      const ev = stepBoarding(world, p, 1 / 60);
      expect(kb.doorTimer).toBe(0);
      if (ev === 'seated') {
        seated = true;
        break;
      }
    }
    expect(seated).toBe(true);

    p.vehicleId = kb.id;
    kb.driverId = p.id;
    expect(beginExit(world, p, kb)).toBe(true);
    let exited = false;
    for (let i = 0; i < 120; i++) {
      const ev = stepBoarding(world, p, 1 / 60);
      expect(kb.doorTimer).toBe(0);
      if (ev === 'doorOpened') {
        p.vehicleId = null;
        kb.driverId = null;
      }
      if (ev === 'finished') {
        exited = true;
        break;
      }
    }
    expect(exited).toBe(true);
  });

  it('車道走行時は一番左の 0 番車線へ寄せ、さらに車線中心から左側端へオフセットして走行する', () => {
    expect(computeLeftEdgeOffset('kickboard')).toBeCloseTo(0.95, 5);
    expect(computeLeftEdgeOffset('compact')).toBe(0);

    // 東向き (heading = 0) の左法線は北 (-Y)
    const shifted = offsetPointToLeftEdge({ x: 10, y: 20, heading: 0 }, 0.95);
    expect(shifted.x).toBeCloseTo(10, 5);
    expect(shifted.y).toBeCloseTo(19.05, 5);

    const { world } = makeRoadGraphWorld({
      nodes: [gnode('a', 40, 200), gnode('b', 360, 200)],
      edges: [gedge('e1', 'a', 'b')],
    });
    const net = world.laneNetwork;
    expect(net).toBeDefined();
    if (!net) return;

    // 4車線道路の中央寄り（右車線側）からスナップしても 0 番車線の左側端へ寄る
    const eastRightLane = [...net.paths.values()].find(
      (l) => l.kind === 'lane' && l.laneIndex === 1 && l.points[1][0] > l.points[0][0],
    );
    expect(eastRightLane).toBeDefined();
    if (!eastRightLane) return;

    const mid = eastRightLane.points[0];
    const snapped = snapToLane(net, mid[0] + 10, mid[1], 0, 'kickboard');
    expect(snapped).not.toBeNull();
    expect(snapped?.path.laneIndex).toBe(0);

    const normalSnap = snapToLane(net, mid[0] + 10, mid[1], 0, 'compact');
    expect(normalSnap?.path.laneIndex).toBe(1);
    // 東向き左側通行では Y が小さいほど左（路肩側）
    expect(snapped!.y).toBeLessThan(normalSnap!.y);

    // 走行させても 0 番車線に留まり、車線中心より左側端（北側）を走る
    const kb = world.npcManager.spawnNpcVehicle('kickboard', mid[0] + 10, mid[1], 0, undefined, true);
    const lane0 = snapped!.path;
    const lane0Y = lane0.points[0][1];
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
    }
    expect(kb.aiDriver?.preferRightLane).toBe(false);
    expect(kb.y).toBeLessThan(lane0Y - 0.4);
  });
});
