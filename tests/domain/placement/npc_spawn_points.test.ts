import { describe, expect, it, vi } from 'vitest';
import type { EntrancePlacement } from '../../../src/domain/placement/streetDressing';
import type { ScrambleCorner } from '../../../src/domain/road/scrambleCrowd';
import {
  CROWD_APPROACH_MIN,
  type CrowdJunction,
  type CrowdSpawner,
  ScrambleCrowdSystem,
} from '../../../src/game-app/game/npc/pedestrian/ScrambleCrowd';
import {
  ENTRANCE_SPAWN_CHANCE,
  ENTRANCE_SPAWN_MAX_DIST,
  ENTRANCE_SPAWN_MIN_DIST,
  EntranceSpawner,
} from '../../../src/game-app/game/npc/traffic/spawning/EntranceSpawner';
import type { NpcPedestrian } from '../../../src/game-app/game/WorldTypes';
import { createStubNpcManager, TrafficStubWorld } from '../../helpers/world/trafficStubWorld';

/**
 * 塞がれていない
 * @returns 常に false
 */
const never = (): boolean => false;

/**
 * 出現する点が (x, 0) の入口
 * @param x - X
 * @returns 入口
 */
function door(x: number): EntrancePlacement {
  return { x, y: 0, angle: 0, width: 1.8, floorZ: 0, spawnX: x, spawnY: 0 };
}

describe('店の入口の選び方', () => {
  it('距離の下限・上限ちょうどの入口は選び、割合ちょうどの乱数では出さない', () => {
    for (const [x, eligible] of [
      [ENTRANCE_SPAWN_MIN_DIST, true],
      [ENTRANCE_SPAWN_MIN_DIST - 0.01, false],
      [ENTRANCE_SPAWN_MAX_DIST, true],
      [ENTRANCE_SPAWN_MAX_DIST + 0.01, false],
    ] as const) {
      expect(new EntranceSpawner([door(x)]).pick(0, 0, 0, 0, 0, never) !== null).toBe(eligible);
    }
    expect(new EntranceSpawner([door(20)]).pick(0, 0, 0, ENTRANCE_SPAWN_CHANCE, 0, never)).toBeNull();
    expect(new EntranceSpawner([]).pick(0, 0, 0, 0, 0, never)).toBeNull();
  });

  it('候補が複数あれば乱数で等分して選び、出したばかりの入口は候補から外す', () => {
    const doors = [door(100), door(20), door(25), door(30)];
    /**
     * 新しいスポーナーで選ぶ
     * @param r - 乱数
     * @returns 入口の番号
     */
    const pick = (r: number): number =>
      doors.indexOf(new EntranceSpawner(doors).pick(0, 0, 0, 0, r, never) as EntrancePlacement);
    expect([0, 0.33, 0.34, 0.66, 0.67, 1].map(pick)).toEqual([1, 1, 2, 2, 3, 3]);
    const s = new EntranceSpawner(doors);
    expect([0, 0, 0, 0].map(() => s.pick(0, 0, 5, 0, 0, never))).toEqual([doors[1], doors[2], doors[3], null]);
  });
});

/** スクランブル交差点の群衆の内部処理 */
interface CrowdInternals {
  round: number;
  findApproachPoint(corner: ScrambleCorner): { x: number; y: number } | null;
  isSlotTaken(slot: { x: number; y: number }, signalId: string): boolean;
  trySpawnForSlot(j: CrowdJunction, ci: number, slot: object): boolean;
  refill(j: CrowdJunction): void;
}

/**
 * 全面が歩道で、どこも見えていない世界の群衆
 * @returns 世界・歩行者・群衆
 */
function createCrowd() {
  const world = new TrafficStubWorld();
  world.addPlayer('hero', 0, 0);
  const isSidewalk = vi.fn((_x: number, _y: number) => true);
  Object.assign(world, { roadSurfaces: { isRoad: vi.fn(never), isSidewalk } });
  const manager = createStubNpcManager();
  const crowd = new ScrambleCrowdSystem(world.asWorld(), manager as unknown as CrowdSpawner);
  return {
    world,
    manager,
    spawn: manager as unknown as CrowdSpawner,
    crowd,
    parts: crowd as unknown as CrowdInternals,
    isSidewalk,
  };
}

describe('スクランブルの人だまりの補充', () => {
  const corner = { x: 3, y: 5, angle: 0.5 } as ScrambleCorner;

  it('角へ歩いて来る人は、回ごとに左右を入れ替えた斜め 45 度の歩道から出す', () => {
    const { parts, isSidewalk } = createCrowd();
    for (const [round, first] of [
      [1, 1],
      [2, -1],
    ]) {
      parts.round = round;
      isSidewalk.mockReturnValue(true);
      const near = parts.findApproachPoint(corner);
      const angle = 0.5 + (first * Math.PI) / 4;
      expect(near?.x).toBeCloseTo(3 + Math.cos(angle) * CROWD_APPROACH_MIN, 9);
      expect(near?.y).toBeCloseTo(5 + Math.sin(angle) * CROWD_APPROACH_MIN, 9);
      // 先に調べた側に歩道が無ければ、反対側から出す
      const other = 0.5 - (first * Math.PI) / 4;
      const target = { x: 3 + Math.cos(other) * 36, y: 5 + Math.sin(other) * 36 };
      isSidewalk.mockImplementation((x, y) => Math.hypot(x - target.x, y - target.y) < 1e-6);
      const far = parts.findApproachPoint(corner);
      expect([far?.x, far?.y]).toEqual([expect.closeTo(target.x, 9), expect.closeTo(target.y, 9)]);
      isSidewalk.mockReset();
    }
    isSidewalk.mockReturnValue(false);
    expect(parts.findApproachPoint(corner)).toBeNull();
  });

  it('同じ信号の人の行き先から 0.7m 未満の位置は使用中とみなす', () => {
    const { parts, spawn } = createCrowd();
    const ped = Object.assign(spawn.spawnPedestrian('civilian', 9, 9) as NpcPedestrian, {
      crowdSignalId: 's',
      crowdTargetX: 0,
      crowdTargetY: 0,
    });
    expect(parts.isSlotTaken({ x: 0.69, y: 0 }, 's')).toBe(true);
    expect(parts.isSlotTaken({ x: 0, y: -0.7 }, 's')).toBe(false);
    expect(parts.isSlotTaken({ x: 0.6, y: 0.6 }, 's')).toBe(false);
    expect(parts.isSlotTaken({ x: 0, y: 0 }, 'other')).toBe(false);
    Object.assign(ped, { crowdTargetX: undefined, crowdTargetY: undefined });
    expect(parts.isSlotTaken({ x: 9, y: 9 }, 's')).toBe(true);
  });

  it('歩行者を出せたかどうかを返し、出せた分だけ補充の枠を減らす', () => {
    const { parts, manager, world, isSidewalk } = createCrowd();
    const slot = { x: 1, y: 1, heading: 0, delay: 0 };
    const j = {
      tl: { id: 's', x: 0, y: 0 },
      corners: [corner, corner],
      slots: [[slot], [slot]],
    } as unknown as CrowdJunction;
    expect(parts.trySpawnForSlot(j, 0, slot)).toBe(true);
    expect(parts.trySpawnForSlot(j, 0, { ...slot, x: 500 })).toBe(false);
    world.outsideVisibilityAt = vi.fn((x: number, y: number) => x !== 1 || y !== 1);
    expect(parts.trySpawnForSlot(j, 0, slot)).toBe(true);
    isSidewalk.mockReturnValue(false);
    expect(parts.trySpawnForSlot(j, 0, slot)).toBe(false);
    expect(manager.pedestrians).toHaveLength(2);
  });

  it('群衆に属さない人は動かさず、0.8m ちょうどまで近づいたら待ち始める', () => {
    const { crowd, spawn } = createCrowd();
    const ped = spawn.spawnPedestrian('civilian', 0, 0) as NpcPedestrian;
    Object.assign(ped, { angle: 1, crowdTargetX: 0.8, crowdTargetY: 0, crowdCrossing: null, crowdSignalId: null });
    expect(crowd.steerWalker(ped, null, 0.1)).toBe(false);
    expect([ped.angle, ped.state]).toEqual([1, 'walk']);
    ped.crowdSignalId = 's';
    ped.crowdTargetX = 0.81;
    expect([crowd.steerWalker(ped, null, 0.1), ped.angle]).toEqual([false, 0]);
    ped.crowdTargetX = 0.8;
    expect([crowd.steerWalker(ped, null, 0.1), ped.state]).toEqual([true, 'wait_crosswalk']);
    Object.assign(ped, { state: 'walk', crowdTargetX: undefined });
    expect([crowd.steerWalker(ped, null, 0.1), ped.state]).toEqual([false, 'walk']);
  });
});
