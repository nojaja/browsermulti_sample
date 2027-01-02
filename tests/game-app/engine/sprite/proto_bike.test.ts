import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SpriteStackRenderer } from '../../../../src/game-app/engine/sprite/SpriteStackRenderer';
import { VEHICLES } from '../../../../src/game-app/game/constants';
import { computeLeftEdgeOffset, snapToLane } from '../../../../src/game-app/game/npc/traffic/lane/LaneDriving';
import type { MissionProgress } from '../../../../src/game-app/game/systems/mission/MissionProgress';
import { stepVehicleLeanAngle } from '../../../../src/game-app/game/systems/vehicle/VehicleLean';
import { InputAction } from '../../../../src/game-app/input/InputManager';
import { createPartsView } from '../../../helpers/app/partsView';
import { gedge, gnode, makeRoadGraphWorld } from '../../../helpers/world/roadGraphWorld';
import { createMinimalTestWorld } from '../../../helpers/world/testMapProject';

describe('試験型高速二輪車 (proto_bike)', () => {
  it('スペックがオープン搭乗・左側端走行・バンク傾きの要件を満たす', () => {
    const spec = VEHICLES.proto_bike;
    expect(spec.name).toBe('試験型高速二輪車');
    expect(spec.classKey).toBe('standard');
    expect(spec.trafficBucket).toBe('good_car');
    expect(spec.seats).toBe(1);
    expect(spec.openRider).toBe(true);
    expect(spec.hasDoors).toBe(false);
    expect(spec.keepLeftEdge).toBe(true);
    expect(spec.riderOffset).toEqual({ forward: -0.4, up: 0 });
    expect(spec.riderPose).toBe('bike');
    expect(spec.leanMaxRad).toBeGreaterThan(0.2);
    expect(spec.spawnWithNpcDriver).toBe(true);
    const atlasMeta = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'public', 'assets', 'assets_atlas_meta.json'), 'utf8'),
    ).assets;
    expect(atlasMeta['characters/weapon_bike_grip']).toBeDefined();
  });

  it('初めから乗っている運転者の番号は、通りの歩行者・ミッションの乗客と重ならない', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const riders = [0, 1, 2].map((i) => world.spawnVehicle('proto_bike', 100 + i * 10, 140, 0).npcDriver);
    const walkers = [0, 1, 2, 3].map((i) => world.npcManager.pedManager.spawnPedestrian('civilian', 100 + i, 120));
    const { port } = createPartsView<MissionProgress>(world.vehicleMissions, ['progress']);
    const ids = [...riders, ...walkers].map((p) => p?.numericId).concat(port.nextPedestrianNumericId());
    expect(new Set(ids).size).toBe(8);
  });

  it('スポーンした直後から NPC 運転者が乗車しており、オープンライダーとして描画される', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'Observer', false);
    p.x = 120;
    p.y = 140;

    const bike = world.spawnVehicle('proto_bike', 125, 140, 0);
    expect(bike.isNpc).toBe(true);
    expect(bike.driverId).toBe(`npc_${bike.id}`);
    expect(bike.npcDriver).not.toBeNull();
    expect(bike.npcDriver?.vehicleId).toBe(bike.id);

    const renderer = new SpriteStackRenderer();
    renderer.sync(world, 1 / 60, 'p1');
    expect(renderer.characterVisuals.openRiderMeshes.get(bike.id)?.visible).toBe(true);
    renderer.dispose();
  });

  it('車道走行時は一番左の 0 番車線へ寄せ、車線中心から左側端へオフセットされる', () => {
    // 1.25 - widthMeters(1.0) / 2 = 0.75m
    expect(computeLeftEdgeOffset('proto_bike')).toBeCloseTo(0.75, 5);

    const { world } = makeRoadGraphWorld({
      nodes: [gnode('a', 40, 200), gnode('b', 360, 200)],
      edges: [gedge('e1', 'a', 'b')],
    });
    const net = world.laneNetwork;
    expect(net).toBeDefined();
    if (!net) return;

    const eastRightLane = [...net.paths.values()].find(
      (l) => l.kind === 'lane' && l.laneIndex === 1 && l.points[1][0] > l.points[0][0],
    );
    expect(eastRightLane).toBeDefined();
    if (!eastRightLane) return;

    const mid = eastRightLane.points[0];
    const snapped = snapToLane(net, mid[0] + 10, mid[1], 0, 'proto_bike');
    expect(snapped).not.toBeNull();
    expect(snapped?.path.laneIndex).toBe(0);

    const normalSnap = snapToLane(net, mid[0] + 10, mid[1], 0, 'van');
    expect(normalSnap?.path.laneIndex).toBe(1);
    expect(snapped!.y).toBeLessThan(normalSnap!.y);
  });

  it('左右に操作すると車体がバランスを取るように傾き、入力を離すと直立へ戻る', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'Biker', false);
    const bike = world.spawnVehicle('proto_bike', 120, 120, 0);
    bike.driverId = p.id;
    p.vehicleId = bike.id;
    bike.vx = 14;
    bike.vy = 0;

    const rightInput = {
      seq: 1,
      moveX: 1,
      moveY: -1,
      aimAngle: 0,
      actions: InputAction.NONE,
      weaponSlot: 0,
    };
    world.applyInput(p.id, rightInput);
    for (let i = 0; i < 20; i++) world.step(1 / 60);
    expect(bike.leanAngle).toBeGreaterThan(0.15);

    const leftInput = {
      seq: 2,
      moveX: -1,
      moveY: -1,
      aimAngle: 0,
      actions: InputAction.NONE,
      weaponSlot: 0,
    };
    world.applyInput(p.id, leftInput);
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(bike.leanAngle).toBeLessThan(-0.15);

    const straightInput = {
      seq: 3,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.NONE,
      weaponSlot: 0,
    };
    world.applyInput(p.id, straightInput);
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(Math.abs(bike.leanAngle)).toBeLessThan(0.02);
  });

  it('NPC 運転の旋回でも傾きが追従し、四輪車 (van) は傾かない', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const bike = world.spawnVehicle('proto_bike', 100, 100, 0);
    bike.driverId = 'npc_b1';
    bike.vx = 10;
    bike.prevLeanAngleHeading = 0;
    bike.angle = 0.04;
    stepVehicleLeanAngle(bike, 1 / 60);
    expect(bike.leanAngle).toBeGreaterThan(0.02);

    const van = world.spawnVehicle('van', 110, 100, 0);
    van.driverId = 'npc_v1';
    van.vx = 10;
    van.prevLeanAngleHeading = 0;
    van.angle = 0.04;
    stepVehicleLeanAngle(van, 1 / 60);
    expect(van.leanAngle).toBe(0);
  });

  it('乗車中も搭乗者が見えており、車体の傾きが車両メッシュとライダー双方に反映され降車時にリセットされる', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'Biker', false);
    const bike = world.spawnVehicle('proto_bike', 120, 140, 0);
    bike.driverId = p.id;
    p.vehicleId = bike.id;
    bike.leanAngle = 0.3;

    const npcBike = world.spawnVehicle('proto_bike', 130, 140, 0);
    npcBike.isNpc = true;
    npcBike.driverId = `npc_${npcBike.id}`;
    npcBike.leanAngle = -0.25;

    const renderer = new SpriteStackRenderer();
    renderer.sync(world, 1 / 60, 'p1');

    const bikeMesh = renderer.vehicleVisuals.vehicleMeshes.get(bike.id);
    const pMesh = renderer.characterVisuals.playerMeshes.get(p.id);
    const npcRiderMesh = renderer.characterVisuals.openRiderMeshes.get(npcBike.id);

    expect(bikeMesh?.rotation.x).toBeCloseTo(0.3, 4);
    expect(pMesh?.visible).toBe(true);
    expect(pMesh?.rotation.x).toBeCloseTo(0.3, 4);
    expect(npcRiderMesh?.visible).toBe(true);
    expect(npcRiderMesh?.rotation.x).toBeCloseTo(-0.25, 4);

    // 降車すると徒歩状態の傾き X は 0 に戻る
    p.vehicleId = null;
    bike.driverId = null;
    renderer.sync(world, 1 / 60, 'p1');
    expect(pMesh?.rotation.x).toBe(0);
    renderer.dispose();
  });
});
