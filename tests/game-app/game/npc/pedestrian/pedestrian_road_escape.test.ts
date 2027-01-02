import { describe, expect, it } from 'vitest';
import { PED_WALK_SPEED } from '../../../../../src/game-app/game/config/npcConfig';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld, runWorld } from '../../../../helpers/world/roadGraphWorld';

describe('車道上の歩行者NPCの速やかな歩道退避と停車車両スタック回避（npc_vehicle_ai.md §7.6）', () => {
  it('広い6車線道路の中央にいる歩行者NPCは、速やかに（通常歩行より速く）歩道へ退避する', () => {
    const base = crossRoads(false);
    const { world } = makeRoadGraphWorld({
      nodes: base.nodes,
      edges: base.edges.map((e) => ({ ...e, roadProfile: 'R4_6L_MED' as const })),
    });
    const surfaces = world.roadSurfaces!;
    // R4_6L_MED（半幅 11.25m）の東枝の中央（y = C）に配置（歩道まで 11.25m > 旧探索半径 10m）
    const ped = world.npcManager.spawnPedestrian('civilian', C + 60, C);
    ped.angle = 0;
    expect(surfaces.isRoad(ped.x, ped.y)).toBe(true);

    let maxSpeedOnRoad = 0;
    runWorld(world, 6, () => {
      if (surfaces.isRoad(ped.x, ped.y)) {
        maxSpeedOnRoad = Math.max(maxSpeedOnRoad, Math.hypot(ped.vx, ped.vy));
      }
    });

    // 通常歩行より速く移動し、6秒以内に歩道へ退避完了していること
    expect(maxSpeedOnRoad).toBeGreaterThan(PED_WALK_SPEED * 1.3);
    expect(surfaces.isRoad(ped.x, ped.y)).toBe(false);
  });

  it('横断歩道上に停車車両が塞いでいても、歩行者NPCはスタックせず迂回・引き返し等で歩道へ戻る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const surfaces = world.roadSurfaces!;
    // 東枝の横断歩道付近（x = C + 12, y = C）に停車車両を横置きして進路を塞ぐ
    const blocker = world.spawnVehicle('bus', C + 13, C, 0);
    blocker.vx = 0;
    blocker.vy = 0;

    // 停車車両のすぐ北側から南向き（横断方向）に歩行者を配置
    const ped = world.npcManager.spawnPedestrian('civilian', C + 13, C - 3.0);
    ped.angle = Math.PI / 2;
    ped.crossingAngle = Math.PI / 2;

    runWorld(world, 8);

    // 車両の前でスタックせず車道外（歩道）へ退避していること
    expect(surfaces.isRoad(ped.x, ped.y)).toBe(false);
  });

  it('車道上で停車車両に四方を囲まれて進めない場合、ジャンプして車両を飛び越え歩道へ脱出する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    const surfaces = world.roadSurfaces!;
    // 歩行者の周囲（北・南・東・西）を停車車両で完全に囲む
    const px = C + 60;
    for (const [vx, vy, ang] of [
      [px, C - 2.2, 0],
      [px, C + 2.2, 0],
      [px - 2.6, C, Math.PI / 2],
      [px + 2.6, C, Math.PI / 2],
    ] as const) {
      const car = world.spawnVehicle('compact', vx, vy, ang);
      car.vx = 0;
      car.vy = 0;
    }

    const ped = world.npcManager.spawnPedestrian('civilian', px, C);
    ped.angle = -Math.PI / 2;
    const baseZ = ped.z;
    let jumped = false;

    runWorld(world, 8, () => {
      if (ped.vz > 0.5 || ped.z > baseZ + 0.4) jumped = true;
    });

    // ジャンプを発動し、最終的に車道外（歩道）へ脱出していること
    expect(jumped).toBe(true);
    expect(surfaces.isRoad(ped.x, ped.y)).toBe(false);
  });
});
