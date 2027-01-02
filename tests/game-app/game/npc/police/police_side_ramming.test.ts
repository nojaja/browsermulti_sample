import { describe, expect, it } from 'vitest';
import {
  assignPolicePursuitRoles,
  evaluatePoliceTacticalStep,
} from '../../../../../src/game-app/game/npc/police/PolicePursuitTactics';
import { makeTestWorld } from '../../../../helpers/map/minimalRoadProject';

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
