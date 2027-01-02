import { describe, expect, it } from 'vitest';
import { getProjectLaneNetwork } from '../../../../../src/domain/road/laneNetwork';
import {
  CROWD_CROSS_TIMEOUT,
  CROWD_MAX_PER_JUNCTION,
  CROWD_RELEASE_STAGGER,
  CROWD_SPREAD,
  crowdSlotsAt,
  crowdSpawnQuota,
  findScrambleCorners,
  scrambleDiagonals,
  stepCrowdCrossing,
} from '../../../../../src/domain/road/scrambleCrowd';
import { PED_BLINK_SEC, pedestrianLampAt } from '../../../../../src/domain/road/signalTiming';
import { getProjectRoadSurfaces } from '../../../../../src/domain/road/walkSurface';
import { CROWD_RESERVE_PER_JUNCTION } from '../../../../../src/game-app/game/npc/pedestrian/ScrambleCrowd';
import { WorldState } from '../../../../../src/game-app/game/WorldState';
import { readTestMapProject } from '../../../../helpers/map/testMaps';
import { testMatchConfig } from '../../../../helpers/world/testMatchConfig';

const project = readTestMapProject('shibuya');
const node = project.nodes.find((n) => n.override === 'scramble');
if (!node) throw new Error('スクランブル交差点がありません');
const net = getProjectLaneNetwork(project);
const surfaces = getProjectRoadSurfaces(project);
const diagonals = scrambleDiagonals(net.crosswalks, node.x, node.y);
const corners = findScrambleCorners(node.x, node.y, diagonals, surfaces);

describe('スクランブル交差点の角（§9.3）', () => {
  it('斜めの横断歩道 2 本から 4 つの斜めの向きを作り、それぞれの向きの最初の歩道に角を置く', () => {
    expect(diagonals).toHaveLength(4);
    expect(corners).toHaveLength(4);
    for (const c of corners) {
      expect(surfaces.isSidewalk(c.x, c.y)).toBe(true);
      const d = Math.hypot(c.x - node.x, c.y - node.y);
      expect(d).toBeGreaterThan(5);
      expect(d).toBeLessThan(40);
      // 中心から角までの途中は車道（交差点の中）
      const mid = 0.5;
      expect(surfaces.isRoad(node.x + (c.x - node.x) * mid * 0.5, node.y + (c.y - node.y) * mid * 0.5)).toBe(true);
    }
  });

  it('スクランブルでない場所では斜めの向きが無い', () => {
    expect(scrambleDiagonals(net.crosswalks, node.x + 300, node.y)).toHaveLength(0);
  });
});

describe('人だまりと一斉横断（§9.3）', () => {
  it('人だまりは角の近くの歩道に並び、渡る向きは斜め向かい・左右の角のいずれか、遅れは上限以内', () => {
    for (let i = 0; i < corners.length; i++) {
      const slots = crowdSlotsAt(corners, i, 6, surfaces);
      expect(slots.length).toBeGreaterThan(0);
      for (const s of slots) {
        expect(surfaces.isSidewalk(s.x, s.y)).toBe(true);
        expect(Math.hypot(s.x - corners[i].x, s.y - corners[i].y)).toBeLessThanOrEqual(CROWD_SPREAD + 1e-9);
        expect(s.delay).toBeGreaterThanOrEqual(0);
        expect(s.delay).toBeLessThan(CROWD_RELEASE_STAGGER);
        // 渡る向きは他の角のどれかを向く
        const hitsCorner = corners.some((c, j) => {
          if (j === i) return false;
          const a = Math.atan2(c.y - s.y, c.x - s.x);
          return Math.abs(Math.atan2(Math.sin(a - s.heading), Math.cos(a - s.heading))) < 1e-9;
        });
        expect(hitsCorner).toBe(true);
      }
      expect(crowdSlotsAt(corners, i, 6, surfaces)).toEqual(slots);
    }
  });

  it('増やす人数は交差点の上限と歩行者全体の上限の残りの内側', () => {
    expect(crowdSpawnQuota(0, 10, 72)).toBe(CROWD_MAX_PER_JUNCTION);
    expect(crowdSpawnQuota(15, 10, 72)).toBe(CROWD_MAX_PER_JUNCTION - 15);
    expect(crowdSpawnQuota(0, 70, 72)).toBe(2);
    expect(crowdSpawnQuota(0, 80, 72)).toBe(0);
  });

  it('横断は車道に出る前は続け、車道に出た後に歩道へ上がったら終える。時間切れでも終える', () => {
    expect(stepCrowdCrossing('pending', false, false, 1)).toBe('pending');
    expect(stepCrowdCrossing('pending', true, false, 1)).toBe('entered');
    expect(stepCrowdCrossing('entered', false, true, 5)).toBe('entered');
    expect(stepCrowdCrossing('entered', false, false, 9)).toBe('done');
    expect(stepCrowdCrossing('pending', false, false, CROWD_CROSS_TIMEOUT + 1)).toBe('done');
  });
});

describe('ゲーム: スクランブル交差点の群衆の波（§9.3）', () => {
  /**
   * 渋谷のワールド（スクランブル交差点から離れた所にプレイヤー 1 人）
   * @param crowdWave 群衆の波を作るか
   * @param dist プレイヤーと交差点の距離 [m]
   * @returns ワールドと信号
   */
  function setup(crowdWave: boolean, dist: number) {
    const world = new WorldState(testMatchConfig());
    const tl = world.map.trafficLightZones.find((z) => z.isScramble);
    if (!tl) throw new Error('スクランブルの信号がありません');
    const p = world.addPlayer('p1', 'Alice', false);
    p.x = tl.x + dist;
    p.y = tl.y;
    p.z = world.getGroundElevationAt(p.x, p.y);
    world.crowdWaveEnabled = crowdWave;
    return { world, tl, player: p };
  }

  /**
   * ワールドを進める
   * @param world ワールド
   * @param seconds 秒
   * @param each 毎ステップの処理
   */
  function run(world: WorldState, seconds: number, each?: () => void): void {
    const dt = 1 / 20;
    for (let t = 0; t < seconds; t += dt) {
      world.step(dt);
      each?.();
    }
  }

  /**
   * 青直前の人だまりを、群衆が発生する時間帯から再現する。
   * @param world 対象ワールド
   * @param pedPhaseAt 歩行者信号が青になる時刻
   */
  function gather(world: WorldState, pedPhaseAt: number): void {
    const preRun = Math.min(pedPhaseAt - 0.2, 8);
    world.elapsedSec = pedPhaseAt - 0.2 - preRun;
    run(world, preRun);
  }

  /**
   * 指定信号の人だまりにいる歩行者
   * @param world ワールド
   * @param id 信号 ID
   * @returns 歩行者
   */
  const crowdOf = (world: WorldState, id: string) =>
    world.npcManager.pedestrians.filter((p) => p.alive && p.crowdSignalId === id);

  it('全車両赤の前に角へ人だまりを作り、歩行者用の青で一斉に渡り始め、渡り終えたら通常の歩行者に戻る', () => {
    const { world, tl } = setup(true, 50);
    const pedPhaseAt = tl.cycleSec * 0.7 - tl.phaseOffsetSec;
    gather(world, pedPhaseAt);
    const waiting = crowdOf(world, tl.id).filter((p) => p.state === 'wait_crosswalk');
    expect(waiting.length).toBeGreaterThanOrEqual(8);
    expect(waiting.length).toBeLessThanOrEqual(CROWD_MAX_PER_JUNCTION);
    const ids = new Set(waiting.map((p) => p.id));
    run(world, CROWD_RELEASE_STAGGER + 0.4);
    const started = world.npcManager.pedestrians.filter((p) => ids.has(p.id) && p.state === 'walk');
    expect(started.length).toBeGreaterThanOrEqual(waiting.length * 0.8);
    let enteredRoad = 0;
    run(world, 20, () => {
      for (const p of world.npcManager.pedestrians)
        if (ids.has(p.id) && p.crowdCrossing === 'entered') {
          ids.delete(p.id);
          enteredRoad++;
        }
    });
    expect(enteredRoad).toBeGreaterThanOrEqual(waiting.length * 0.6);
    // 渡り終えた人は通常の歩行者に戻る（見えない所にいれば消える）。車道に残る人はいない
    const remaining = world.npcManager.pedestrians.filter((p) => p.alive && waiting.some((w) => w.id === p.id));
    expect(remaining.length).toBeLessThan(waiting.length);
    for (const p of remaining.filter((q) => q.crowdSignalId === null)) {
      expect(world.roadSurfaces?.isRoad(p.x, p.y)).toBe(false);
    }
  });

  it('角がプレイヤーから見えるときは目の前で湧かせず、見えない歩道から角へ歩いて集まる', () => {
    const { world, tl, player } = setup(true, 0);
    const seen = new Set<string>();
    let nearSpawn = 0;
    run(world, 20, () => {
      for (const p of world.npcManager.pedestrians) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        if (p.crowdSignalId === tl.id && Math.hypot(p.x - player.x, p.y - player.y) < 28) nearSpawn++;
      }
    });
    expect(nearSpawn).toBe(0);
    expect(crowdOf(world, tl.id).length).toBeGreaterThan(0);
  });

  it('待つ人と渡っている人の 2 組分を取り置き、次の青までに人だまりをまた上限近くまで作れる', () => {
    const { world, tl } = setup(true, 50);
    const pedPhaseAt = tl.cycleSec * 0.7 - tl.phaseOffsetSec;
    // 人だまりが上限まで溜まる時間だけ手前から始める（周期の頭から全て進めると、全体実行の負荷で時間切れになる）
    gather(world, pedPhaseAt);
    const first = crowdOf(world, tl.id).filter((p) => p.state === 'wait_crosswalk').length;
    run(world, 2);
    const crossing = crowdOf(world, tl.id).filter((p) => p.crowdCrossing !== null).length;
    expect(crossing).toBeGreaterThan(0);
    expect(world.npcManager.scrambleCrowd.ambientReserve()).toBe(
      Math.max(0, CROWD_RESERVE_PER_JUNCTION - crowdOf(world, tl.id).length),
    );
    const target = Math.min(first, CROWD_MAX_PER_JUNCTION) * 0.8;
    const nextGreenAt = world.elapsedSec + tl.cycleSec - 2.4;
    let second = 0;
    // 目標の人数が集まった時点で結果が決まるので、残りの周期は進めない
    while (second < target && world.elapsedSec < nextGreenAt) {
      run(world, 1 / 20);
      if (pedestrianLampAt(tl, world.elapsedSec, 0) !== 'stop') continue;
      const waiting = crowdOf(world, tl.id).filter((p) => p.state === 'wait_crosswalk').length;
      if (waiting > second) second = waiting;
    }
    expect(second).toBeGreaterThanOrEqual(target);
  });

  it('渡り終えた人は、どのプレイヤーにも見えなければ消える', () => {
    const { world, tl } = setup(true, 50);
    const pedPhaseAt = tl.cycleSec * 0.7 - tl.phaseOffsetSec;
    gather(world, pedPhaseAt);
    run(world, CROWD_RELEASE_STAGGER + 0.6);
    const ids = new Set(
      crowdOf(world, tl.id)
        .filter((p) => p.crowdCrossing !== null)
        .map((p) => p.id),
    );
    expect(ids.size).toBeGreaterThan(0);
    run(world, 30);
    const left = world.npcManager.pedestrians.filter((p) => ids.has(p.id) && p.alive);
    expect(left.length).toBeLessThan(ids.size);
    expect(left.filter((p) => p.crowdRetired && world.isOutsideAllPlayersVisibility(p.x, p.y))).toHaveLength(0);
  });

  it('4 隅の人だまりは歩行者用の青になってから揃って（遅れの上限以内に）歩き出す', () => {
    const { world, tl } = setup(true, 50);
    const pedPhaseAt = tl.cycleSec * 0.7 - tl.phaseOffsetSec;
    gather(world, pedPhaseAt);
    const waiting = crowdOf(world, tl.id).filter((p) => p.state === 'wait_crosswalk');
    const startedAt = new Map<string, number>();
    const t0 = world.elapsedSec;
    run(world, 3, () => {
      for (const p of waiting)
        if (p.state === 'walk' && !startedAt.has(p.id)) startedAt.set(p.id, world.elapsedSec - t0);
    });
    expect(startedAt.size).toBe(waiting.length);
    const times = [...startedAt.values()];
    expect(Math.min(...times)).toBeGreaterThanOrEqual(0.15);
    expect(Math.max(...times) - Math.min(...times)).toBeLessThanOrEqual(CROWD_RELEASE_STAGGER + 0.1);
    const quadrants = new Set(waiting.map((p) => `${Math.sign(p.x - tl.x)},${Math.sign(p.y - tl.y)}`));
    expect(quadrants.size).toBeGreaterThanOrEqual(3);
  });

  it('青の途中に角に着いた人はそのまま渡り、点滅中・赤の間に着いた人は次の青まで待つ', () => {
    const { world, tl } = setup(true, 50);
    const pedPhaseAt = tl.cycleSec * 0.7 - tl.phaseOffsetSec;
    gather(world, pedPhaseAt);
    const [ped] = crowdOf(world, tl.id).filter((p) => p.state === 'wait_crosswalk');
    const crowd = world.npcManager.scrambleCrowd;
    /**
     * その時刻に待たせ直して 1 回進める
     * @param at 経過時間
     * @returns 歩き出したら true
     */
    const releasedAt = (at: number): boolean => {
      world.elapsedSec = at;
      ped.state = 'wait_crosswalk';
      ped.crowdCrossing = null;
      ped.crowdDelay = 0;
      crowd.updateWaiting(ped, 0.05);
      return (ped.state as string) === 'walk';
    };
    const cycleStart = pedPhaseAt - tl.cycleSec * 0.7;
    expect(releasedAt(cycleStart + tl.cycleSec * 0.75)).toBe(true);
    expect(releasedAt(cycleStart + tl.cycleSec - PED_BLINK_SEC + 0.5)).toBe(false);
    expect(releasedAt(cycleStart + tl.cycleSec * 0.3)).toBe(false);
  });

  it('無効なら人だまりを作らない', () => {
    const { world, tl } = setup(false, 50);
    // 有効なら人だまりができる時間帯（上のテストと同じ）から、歩行者用の青になるまで進める
    gather(world, tl.cycleSec * 0.7 - tl.phaseOffsetSec);
    expect(crowdOf(world, tl.id)).toHaveLength(0);
    run(world, CROWD_RELEASE_STAGGER);
    expect(crowdOf(world, tl.id)).toHaveLength(0);
  });
});
