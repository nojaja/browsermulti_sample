import { describe, expect, it } from 'vitest';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { assignPolicePursuitRoles, evaluatePoliceTacticalStep } from '../src/game-app/game/npc/PolicePursuitTactics';
import { WorldState } from '../src/game-app/game/WorldState';
import { applyInterpolatedSnapshot } from '../src/game-app/net/GuestSnapshot';
import { buildHostSnapshotEntities } from '../src/game-app/net/HostSnapshot';

/**
 * テスト用の最小 v3 プロジェクトを生成する
 * @returns MapProject
 */
function makeMinimalProject(): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'phase3-test',
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 101,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [
      { id: 'n0', x: 20, y: 100, z: 0 },
      { id: 'n1', x: 220, y: 100, z: 0 },
    ],
    edges: [
      {
        id: 'e0',
        kind: 'road',
        from: 'n0',
        to: 'n1',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    objects: [],
    tileRoles: {},
  };
}

/**
 * テスト用ワールドを生成する
 * @param seed 乱数シード
 * @returns WorldState
 */
function makeTestWorld(seed = 42): WorldState {
  return new WorldState(
    {
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 6,
    },
    { project: makeMinimalProject(), seed },
  );
}

describe('警察車両の側方体当たり・幅寄せ制御（手配度別・時間毎再判定）', () => {
  it('手配度 Lv.1 では時間毎の再判定により高い割合で単純後方追尾モードが選ばれ、戦術幅寄せへ移行しにくい', () => {
    const world = makeTestWorld(123);
    const player = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('taxi', 120, 100, 0);
    pCar.vx = 12;
    player.vehicleId = pCar.id;
    player.x = pCar.x;
    player.y = pCar.y;
    player.angle = 0;
    player.wantedLevel = 1;

    const copCar = world.npcManager.spawnNpcVehicle('police', 105, 100, 0, 'police');
    copCar.policeTargetId = player.id;
    const ai = copCar.aiDriver!;
    ai.state = 'pursuing';
    ai.aggression = true;
    ai.policeRole = 'LEAD_CUTTER';
    ai.policeTacticalState = 'PURSUE';

    let simpleCount = 0;
    const trials = 30;
    for (let i = 0; i < trials; i++) {
      // タイマー満了を模擬して同一車両で時間毎の再判定を走らせる
      ai.policeSimpleChaseTimer = 0;
      ai.policeTacticalState = 'PURSUE';
      const metricsMap = assignPolicePursuitRoles([copCar], player, 12);
      const metrics = metricsMap.get(copCar.id)!;
      evaluatePoliceTacticalStep(world, copCar, ai, player, [copCar], metrics, 15, 12, 0.1);
      if (ai.policeSimpleChaseMode) {
        simpleCount++;
      }
    }
    // Lv.1 は単純後方追尾の行動率が高い（80%前後 -> 30回中18回以上）
    expect(simpleCount).toBeGreaterThanOrEqual(18);
  });

  it('手配度 Lv.3 以降では常に戦術機動が選ばれ、近接時に OVERTAKE_CLEAR 等へ移行する', () => {
    const world = makeTestWorld(456);
    const player = world.addPlayer('p1', 'Alice', false);
    const pCar = world.spawnVehicle('taxi', 120, 100, 0);
    pCar.vx = 12;
    player.vehicleId = pCar.id;
    player.x = pCar.x;
    player.y = pCar.y;
    player.angle = 0;
    player.wantedLevel = 3;

    const copCar = world.npcManager.spawnNpcVehicle('police', 105, 100, 0, 'police');
    copCar.policeTargetId = player.id;
    const ai = copCar.aiDriver!;
    ai.state = 'pursuing';
    ai.aggression = true;
    ai.policeRole = 'LEAD_CUTTER';
    ai.policeTacticalState = 'PURSUE';

    const metricsMap = assignPolicePursuitRoles([copCar], player, 12);
    const metrics = metricsMap.get(copCar.id)!;
    evaluatePoliceTacticalStep(world, copCar, ai, player, [copCar], metrics, 15, 12, 0.1);
    expect(ai.policeSimpleChaseMode).toBe(false);
    expect(ai.policeTacticalState).toBe('OVERTAKE_CLEAR');
  });
});

describe('ロード中プレイヤーの出待ち防止とスナップショット同期', () => {
  it('loading === true のプレイヤーはダメージを受けず、PeerSync スナップショットで同期される', () => {
    const hostWorld = makeTestWorld(777);
    const p1 = hostWorld.addPlayer('p1', 'Host', false);
    const p2 = hostWorld.addPlayer('guest_1', 'Guest', false);
    p2.loading = true;
    const initialHp = p2.hp;

    hostWorld.damagePlayer(p2.id, 50, p1.id);
    expect(p2.hp).toBe(initialHp);
    expect(p2.alive).toBe(true);

    const entities = buildHostSnapshotEntities(hostWorld);
    const guestWorld = makeTestWorld(777);
    guestWorld.addPlayer('p1', 'Host', false);
    const gp2 = guestWorld.addPlayer('guest_1', 'Guest', false);
    gp2.loading = false;

    applyInterpolatedSnapshot(guestWorld, entities);
    expect(gp2.loading).toBe(true);
    expect(guestWorld.players.get('p1')?.loading).toBe(false);
  });
});
