import { describe, expect, it, vi } from 'vitest';
import { CROWD_CROSS_TIMEOUT, CROWD_MAX_PER_JUNCTION } from '../../../../../src/domain/road/scrambleCrowd';
import { MAX_AMBIENT_PEDS } from '../../../../../src/game-app/game/config/npcConfig';
import { CROWD_KEEP_RADIUS } from '../../../../../src/game-app/game/npc/pedestrian/ScrambleCrowd';
import type { WorldState } from '../../../../../src/game-app/game/WorldState';
import { createShibuyaTestWorld } from '../../../../helpers/world/testMapProject';

describe('スクランブル交差点の群衆制御（§9.3）', () => {
  /**
   * プレイヤーを渋谷のスクランブル交差点から指定距離に置く。
   * @param dist 交差点からの距離 [m]
   * @returns ワールド、対象の信号、プレイヤー
   */
  function setup(dist: number) {
    const world = createShibuyaTestWorld();
    const tl = world.map.trafficLightZones.find((zone) => zone.isScramble);
    if (!tl) throw new Error('スクランブルの信号がありません');
    const player = world.addPlayer('p1', 'Alice', false);
    player.x = tl.x + dist;
    player.y = tl.y;
    world.crowdWaveEnabled = true;
    return { world, tl, player };
  }

  /**
   * 指定の信号に属する生存中の群衆を取得する。
   * @param world ワールド
   * @param id 信号 ID
   * @returns 生存中の群衆
   */
  const crowdOf = (world: WorldState, id: string) =>
    world.npcManager.pedestrians.filter((ped) => ped.alive && ped.crowdSignalId === id);

  it('プレイヤーが90m以内にいるときだけ、生存中の群衆を差し引いて補充枠を確保する', () => {
    const { world, tl, player } = setup(90);
    const { scrambleCrowd: crowd } = world.npcManager;
    const member = world.npcManager.spawnPedestrian('civilian', tl.x, tl.y);
    member.crowdSignalId = tl.id;
    const dead = world.npcManager.spawnPedestrian('civilian', tl.x, tl.y);
    dead.crowdSignalId = tl.id;
    dead.alive = false;
    world.npcManager.spawnPedestrian('civilian', tl.x, tl.y);

    expect(crowd.ambientReserve()).toBe(39);
    player.x += 0.25;
    expect(crowd.ambientReserve()).toBe(0);
    crowd.update(0);
    expect(crowdOf(world, tl.id)).toEqual([member]);
    player.x = tl.x;
    player.alive = false;
    expect(crowd.ambientReserve()).toBe(0);
    player.alive = true;
    world.crowdWaveEnabled = false;
    expect(crowd.ambientReserve()).toBe(0);
  });

  it('交差点の待機枠が残り1人なら1人だけ補充し、満員になると次回も増やさない', () => {
    const { world, tl } = setup(50);
    const { scrambleCrowd: crowd } = world.npcManager;
    vi.spyOn(world, 'isOutsideAllPlayersVisibility').mockReturnValue(true);
    world.elapsedSec = tl.cycleSec * 0.3 - tl.phaseOffsetSec;
    const [{ slots }] = crowd.getJunctions();
    const first = slots[1][0];
    for (let i = 0; i < CROWD_MAX_PER_JUNCTION - 1; i++) {
      const ped = world.npcManager.spawnPedestrian('civilian', tl.x, tl.y);
      Object.assign(ped, { crowdSignalId: tl.id, crowdCrossing: null });
    }

    crowd.update(0);
    expect(crowdOf(world, tl.id)).toHaveLength(20);
    expect(crowdOf(world, tl.id).at(-1)).toMatchObject({
      x: first.x,
      y: first.y,
      state: 'wait_crosswalk',
      crossingAngle: first.heading,
      crowdTargetX: first.x,
      crowdTargetY: first.y,
    });
    crowd.update(0.5);
    expect(crowdOf(world, tl.id)).toHaveLength(20);
  });

  it('補充は0.5秒間隔で行い、横断中の歩行者も全体の生存上限に含める', () => {
    const { world, tl } = setup(50);
    const { scrambleCrowd: crowd, pedestrians } = world.npcManager;
    vi.spyOn(world, 'isOutsideAllPlayersVisibility').mockReturnValue(true);
    world.elapsedSec = tl.cycleSec * 0.3 - tl.phaseOffsetSec;
    for (let i = 0; i < MAX_AMBIENT_PEDS - 2; i++) {
      const ped = world.npcManager.spawnPedestrian('civilian', tl.x, tl.y);
      Object.assign(ped, { crowdSignalId: tl.id, crowdCrossing: 'entered' });
    }
    world.npcManager.spawnPedestrian('civilian', tl.x, tl.y).alive = false;

    crowd.update(0);
    expect(pedestrians.filter((ped) => ped.alive)).toHaveLength(MAX_AMBIENT_PEDS);
    const waiting = pedestrians.filter((ped) => ped.state === 'wait_crosswalk');
    expect(waiting).toHaveLength(2);
    waiting[0].alive = false;
    crowd.update(0.25);
    expect(pedestrians.filter((ped) => ped.alive)).toHaveLength(MAX_AMBIENT_PEDS - 1);
    crowd.update(0.25);
    expect(pedestrians.filter((ped) => ped.alive)).toHaveLength(MAX_AMBIENT_PEDS);
  });

  it.each([0.75, 0.95])('周期の%fで歩行者信号が青・点滅の場合は補充しない', (phase) => {
    const { world, tl } = setup(50);
    vi.spyOn(world, 'isOutsideAllPlayersVisibility').mockReturnValue(true);
    world.elapsedSec = tl.cycleSec * phase - tl.phaseOffsetSec;
    world.npcManager.scrambleCrowd.update(0);
    expect(crowdOf(world, tl.id)).toHaveLength(0);
  });

  it('全ての角の待機位置が使用中なら補充を終え、別の信号の歩行者や死者はその位置を塞がない', () => {
    const { world, tl } = setup(50);
    const { scrambleCrowd: crowd } = world.npcManager;
    const [junction] = crowd.getJunctions();
    const slots = junction.slots.map(([slot]) => [slot]);
    vi.spyOn(crowd, 'getJunctions').mockReturnValue([{ ...junction, slots }]);
    vi.spyOn(world, 'isOutsideAllPlayersVisibility').mockReturnValue(true);
    world.elapsedSec = tl.cycleSec * 0.3 - tl.phaseOffsetSec;
    const occupants = slots.map(([slot]) => {
      const ped = world.npcManager.spawnPedestrian('civilian', tl.x, tl.y);
      Object.assign(ped, { crowdSignalId: tl.id, crowdTargetX: slot.x + 0.3, crowdTargetY: slot.y - 0.3 });
      return ped;
    });

    crowd.update(0);
    expect(world.npcManager.pedestrians).toEqual(occupants);
    occupants[0].crowdSignalId = 'other';
    occupants[1].alive = false;
    crowd.update(0.5);
    expect(world.npcManager.pedestrians.slice(occupants.length)).toEqual([
      expect.objectContaining({ x: slots[0][0].x, y: slots[0][0].y }),
      expect.objectContaining({ x: slots[1][0].x, y: slots[1][0].y }),
    ]);
  });

  it('消去距離までの余裕がない位置やプレイヤーから見える歩道には補充しない', () => {
    const { world, tl, player } = setup(0);
    const { scrambleCrowd: crowd } = world.npcManager;
    const [junction] = crowd.getJunctions();
    const visibility = vi.spyOn(world, 'isOutsideAllPlayersVisibility').mockReturnValue(false);
    world.elapsedSec = tl.cycleSec * 0.3 - tl.phaseOffsetSec;
    const outside = { x: player.x + CROWD_KEEP_RADIUS, y: player.y, heading: 1, delay: 0 };
    vi.spyOn(crowd, 'getJunctions')
      .mockReturnValueOnce([{ ...junction, slots: junction.corners.map(() => [outside]) }])
      .mockReturnValue([junction]);

    crowd.update(0);
    expect(visibility).not.toHaveBeenCalled();
    crowd.update(0.5);
    expect(visibility).toHaveBeenCalled();
    expect(crowdOf(world, tl.id)).toHaveLength(0);
  });

  it('見える待機位置へは角から60mの見えない歩道を出発して向かう', () => {
    const { world, tl } = setup(0);
    const { scrambleCrowd: crowd } = world.npcManager;
    const [junction] = crowd.getJunctions();
    const offset = 60 / Math.sqrt(2);
    const from = { x: tl.x + offset, y: tl.y + offset };
    const slot = { x: tl.x, y: tl.y, heading: 0.5, delay: 0.25 };
    /**
     * 角から60mの位置だけを歩道と判定する。
     * @param x X 座標
     * @param y Y 座標
     * @returns 歩道なら true
     */
    const isSidewalk = (x: number, y: number) => Math.hypot(x - from.x, y - from.y) < 1e-6;
    const roadSurfaces = {
      /**
       * このテスト地形では車道がない。
       * @returns 常に false
       */
      isRoad: () => false,
      isSidewalk,
    };
    Object.assign(world, { roadSurfaces });
    vi.spyOn(world, 'isOutsideAllPlayersVisibility').mockImplementation((x, y) => x !== tl.x || y !== tl.y);
    const approachCorners = junction.corners.map((corner, i) =>
      i === 1 ? { ...corner, x: tl.x, y: tl.y, angle: 0 } : corner,
    );
    vi.spyOn(crowd, 'getJunctions').mockReturnValue([
      { ...junction, corners: approachCorners, slots: approachCorners.map((_, i) => (i === 1 ? [slot] : [])) },
    ]);
    world.elapsedSec = tl.cycleSec * 0.3 - tl.phaseOffsetSec;

    crowd.update(0);
    const [ped] = crowdOf(world, tl.id);
    expect(ped).toMatchObject({
      state: 'walk',
      crowdTargetX: tl.x,
      crowdTargetY: tl.y,
      crowdHeading: 0.5,
      crowdDelay: 0.25,
    });
    expect(ped.x).toBeCloseTo(from.x);
    expect(ped.y).toBeCloseTo(from.y);
    expect(ped.angle).toBeCloseTo((-3 * Math.PI) / 4);
  });

  it('角へ向かう歩行者は到着まで角を向き、到着した位置で横断待ちに入る', () => {
    const { world, tl } = setup(50);
    const { scrambleCrowd: crowd } = world.npcManager;
    const ped = world.npcManager.spawnPedestrian('civilian', 10, 20);
    Object.assign(ped, {
      crowdSignalId: tl.id,
      crowdTargetX: 13,
      crowdTargetY: 24,
      crowdHeading: 1.5,
      crowdDelay: 0.25,
    });

    expect(crowd.steerWalker(ped, null, 0.1)).toBe(false);
    expect(ped.angle).toBeCloseTo(Math.atan2(4, 3));
    ped.x = 13;
    ped.y = 23.25;
    expect(crowd.steerWalker(ped, null, 0.1)).toBe(true);
    expect(ped).toMatchObject({
      state: 'wait_crosswalk',
      crowdSignalId: tl.id,
      crowdTargetX: ped.x,
      crowdTargetY: ped.y,
      crossingAngle: 1.5,
      angle: 1.5,
      crowdDelay: 0.25,
    });
  });

  it('青の遅れを消化して枠を解放し、横断が時間切れになったら通常の歩行者に戻す', () => {
    const { world, tl } = setup(50);
    const { scrambleCrowd: crowd } = world.npcManager;
    crowd.getJunctions();
    const ped = world.npcManager.spawnPedestrian('civilian', tl.x, tl.y);
    Object.assign(ped, {
      state: 'wait_crosswalk',
      crowdSignalId: tl.id,
      crowdTargetX: tl.x,
      crowdTargetY: tl.y,
      crossingAngle: 1.5,
      crowdDelay: 0.25,
      vx: 1,
      vy: 2,
    });
    world.elapsedSec = tl.cycleSec * 0.75 - tl.phaseOffsetSec;

    expect(crowd.updateWaiting(ped, 0.125)).toBe(true);
    expect(ped).toMatchObject({ state: 'wait_crosswalk', crowdDelay: 0.125, vx: 0, vy: 0 });
    expect(crowd.updateWaiting(ped, 0.125)).toBe(true);
    expect(ped).toMatchObject({
      state: 'walk',
      crowdCrossing: 'pending',
      crowdTimer: 0,
      crowdTargetX: undefined,
      crowdTargetY: undefined,
      angle: 1.5,
    });
    ped.angle = 0;
    expect(crowd.steerWalker(ped, null, CROWD_CROSS_TIMEOUT)).toBe(true);
    expect(ped).toMatchObject({ crowdCrossing: 'pending', angle: 1.5 });
    expect(crowd.steerWalker(ped, null, 0.125)).toBe(false);
    expect(ped).toMatchObject({ crowdSignalId: null, crowdCrossing: null, crossingAngle: null, crowdRetired: true });
    expect(crowd.steerWalker(ped, null, 0.125)).toBe(false);
  });

  it('登録されていない信号の待機歩行者から群衆の状態を取り除く', () => {
    const { world, tl } = setup(50);
    const { scrambleCrowd: crowd } = world.npcManager;
    const ped = world.npcManager.spawnPedestrian('civilian', tl.x, tl.y);
    Object.assign(ped, { crowdSignalId: 'missing', crowdTargetX: tl.x, crowdTargetY: tl.y });

    expect(crowd.updateWaiting(ped, 0.125)).toBe(false);
    expect(ped).toMatchObject({
      crowdSignalId: null,
      crowdCrossing: null,
      crowdTargetX: undefined,
      crowdTargetY: undefined,
    });
  });
});
