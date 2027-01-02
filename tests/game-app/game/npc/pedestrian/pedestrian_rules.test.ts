import { describe, expect, it } from 'vitest';
import { findTrafficLightAt, getTrafficLightState } from '../../../../../src/game-app/game/npc/RoadNavigation';
import type { WorldState } from '../../../../../src/game-app/game/WorldState';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld, runWorld } from '../../../../helpers/world/roadGraphWorld';

/** R2_4L の車道半幅・歩道の中央（中心線からの距離） */
const ROAD_HALF = 6.5;
const SIDEWALK_MID = ROAD_HALF + 1.25;

/**
 * 地点が車道か（描画と同じ車道・歩道の範囲で判定）
 * @param world - ワールド
 * @param x - X
 * @param y - Y
 * @returns 車道なら true
 */
function onRoad(world: WorldState, x: number, y: number): boolean {
  return world.roadSurfaces?.isRoad(x, y) ?? false;
}

/**
 * 東の枝の交差点側の横断歩道
 * @param world - ワールド
 * @returns 横断歩道
 */
function eastCrosswalk(world: WorldState) {
  const cw = world.laneNetwork?.crosswalks.find((c) => c.x > C && Math.abs(c.y - C) < 1);
  if (!cw) throw new Error('東の枝の横断歩道がありません');
  return cw;
}

describe('歩行者は車道を避け、横断歩道でだけ渡る', () => {
  it('横断歩道の無い所では車道の手前で歩道沿いに向きを変え、車道に出ない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 90, C - SIDEWALK_MID);
    ped.angle = Math.PI / 2; // 南（車道）へ向かう
    let enteredRoad = false;
    runWorld(world, 8, () => {
      if (onRoad(world, ped.x, ped.y)) enteredRoad = true;
    });
    expect(enteredRoad).toBe(false);
  });

  it('歩行者用の青（横切る車道の車両側が赤）なら横断歩道に沿って向こう側の歩道まで渡る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const tl = findTrafficLightAt(world.map, C, C);
    if (!tl) throw new Error('信号がありません');
    world.elapsedSec = tl.phaseOffsetSec + tl.cycleSec / 2 + 0.2; // 東西の車両が赤 = 東の枝を横切る歩行者が青
    expect(getTrafficLightState(tl, world.elapsedSec, 0)).toBe('red');
    const cw = eastCrosswalk(world);
    const ped = world.npcManager.spawnPedestrian('civilian', cw.x, C - SIDEWALK_MID);
    ped.angle = Math.PI / 2;
    let maxOffCrosswalk = 0;
    runWorld(world, 10, () => {
      if (onRoad(world, ped.x, ped.y))
        maxOffCrosswalk = Math.max(maxOffCrosswalk, Math.abs(ped.x - cw.x) - cw.depth / 2);
    });
    expect(ped.y).toBeGreaterThan(C + ROAD_HALF);
    expect(maxOffCrosswalk).toBeLessThan(0.6);
  });

  it('歩行者用の赤なら歩道で待ち、青になってから渡る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const tl = findTrafficLightAt(world.map, C, C);
    if (!tl) throw new Error('信号がありません');
    world.elapsedSec = tl.phaseOffsetSec + tl.cycleSec * 1.5 - 5.8; // 東西の車両が青 = 東の枝を横切る歩行者は赤（あと 5.8 秒）
    const cw = eastCrosswalk(world);
    const ped = world.npcManager.spawnPedestrian('civilian', cw.x, C - SIDEWALK_MID);
    ped.angle = Math.PI / 2;
    let enteredWhileRed = false;
    runWorld(world, 4, () => {
      if (onRoad(world, ped.x, ped.y)) enteredWhileRed = true;
    });
    expect(enteredWhileRed).toBe(false);
    expect(ped.state).toBe('wait_crosswalk');
    runWorld(world, 12);
    expect(ped.y).toBeGreaterThan(C + ROAD_HALF);
  });

  it('車道に出てしまった歩行者は最寄りの歩道へ戻る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 90, C - ROAD_HALF + 1.5);
    ped.angle = 0;
    runWorld(world, 4);
    expect(onRoad(world, ped.x, ped.y)).toBe(false);
    expect(ped.y).toBeLessThan(C);
  });
});

describe('市民は危険から逃げ、離れたら通常の歩行へ戻る', () => {
  it('近くで銃声がすると発生地点から遠ざかる向きに逃げ出す', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 60, C - SIDEWALK_MID);
    world.npcManager.notifyDangerEvent(C + 70, C - SIDEWALK_MID, 'gunshot');
    runWorld(world, 0.1);
    expect(ped.state).toBe('flee');
    runWorld(world, 1);
    expect(ped.x).toBeLessThan(C + 58);
  });

  it('遠く (20m 超) の銃声では逃げない', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 60, C - SIDEWALK_MID);
    world.npcManager.notifyDangerEvent(C + 85, C - SIDEWALK_MID, 'gunshot');
    runWorld(world, 0.1);
    expect(ped.state).toBe('walk');
  });

  it('ダメージを受けると逃げ出す', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 60, C - SIDEWALK_MID);
    world.npcManager.damagePedestrian(ped, 5, null);
    expect(ped.state).toBe('flee');
  });

  it('近く (12m 以内) に死体を見つけると逃げ出す', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 60, C - SIDEWALK_MID);
    const victim = world.npcManager.spawnPedestrian('civilian', C + 70, C - SIDEWALK_MID);
    world.npcManager.killPedestrian(victim);
    runWorld(world, 0.1);
    expect(ped.state).toBe('flee');
  });

  it('逃げるときは車道も歩道も同じように通り、逃走開始地点から 30m 離れたら通常の歩行に戻る', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const ped = world.npcManager.spawnPedestrian('civilian', C + 90, C - SIDEWALK_MID);
    // 北側で銃声 → 南（車道の向こう）へ逃げる
    world.npcManager.notifyDangerEvent(C + 90, C - SIDEWALK_MID - 8, 'gunshot');
    let crossedRoad = false;
    runWorld(world, 8, () => {
      if (onRoad(world, ped.x, ped.y)) crossedRoad = true;
    });
    expect(crossedRoad).toBe(true);
    expect(ped.y).toBeGreaterThan(C + ROAD_HALF);
    expect(ped.state).toBe('walk');
  });
});
