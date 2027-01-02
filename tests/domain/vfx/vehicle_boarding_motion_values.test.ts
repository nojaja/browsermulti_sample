import { describe, expect, it } from 'vitest';
import { JUMP_AIR_SEC, JUMP_SPEED, planPathJump } from '../../../src/domain/vfx/boardingJump';
import {
  type BoardingKind,
  type BoardingPose,
  type BoardingVariant,
  BOARD_MOVE_SPEED,
  buildDoorPath,
  computeDoorLayout,
  DOOR_MAX_RAD,
  type DoorPath,
  doorPathAt,
  doorPathSec,
  type DoorRoute,
  sampleBoardingPose,
  sampleMoveToDoorPose,
} from '../../../src/domain/vfx/vehicleBoardingMotion';

/** 側面が 1m、ヒンジが前へ 1m の車体と、基準の長さの扉 */
const CAR = { lengthMeters: 4, widthMeters: 2 };
const DOOR = { hingeX: 1, length: 1.008 } as Parameters<typeof computeDoorLayout>[1];
const LAYOUT = computeDoorLayout(CAR, DOOR);

/** 前後・左右・向き・大きさ・傾き・腕の伸び・隠れるか */
type PoseRow = readonly [number, number, number, number, number, number, boolean];

/**
 * 姿勢を表の 1 行と比べる
 * @param pose 姿勢
 * @param row 期待する値
 */
function expectPose(pose: BoardingPose, row: PoseRow): void {
  const actual = [pose.lx, pose.ly, pose.angle, pose.scale, pose.lean, pose.armReach];
  for (const [i, value] of actual.entries()) expect(value).toBeCloseTo(row[i] as number, 3);
  expect(pose.hidden).toBe(row[6]);
  expect(pose.rise).toBe(0);
}

describe('乗り降りの基準点', () => {
  it('扉の長さに比例して後ろへ、側面から決まった距離だけ外へ置く', () => {
    const back = { stand: 0.88, stepBack: 1.06, grab: 0.76, haul: 1.12, exitStand: 1, opening: 0.76, seat: 0.64 };
    const long = computeDoorLayout(CAR, { ...DOOR, length: 2.016 });
    for (const [key, value] of Object.entries(back) as Array<[keyof typeof back, number]>) {
      expect(LAYOUT[key].lx).toBeCloseTo(1 - value, 9);
      expect(long[key].lx).toBeCloseTo(1 - value * 2, 9);
      expect(long[key].ly).toBe(LAYOUT[key].ly);
    }
    expect(LAYOUT.stand.ly).toBeCloseTo(1.62, 9);
    expect(LAYOUT.seat.ly).toBeCloseTo(0.44, 9);
    expect(LAYOUT.ejectEnd).toEqual({ lx: expect.closeTo(-0.32, 9), ly: 2.55 });
    expect(DOOR_MAX_RAD).toBeCloseTo(1.18682, 5);
  });
});

describe('乗り降りの姿勢', () => {
  it.each<[string, BoardingKind, Parameters<typeof sampleBoardingPose>[1], BoardingVariant, Array<[number, PoseRow]>]>([
    [
      '外から扉を引く',
      'enter',
      'openDoor',
      {},
      [
        [0.3, [0.0876, 1.6488, -1.3685, 1, -0.1456, 0.809, false]],
        [0.8, [-0.0456, 1.7672, -1.4239, 1, -0.1058, 0.5878, false]],
      ],
    ],
    [
      '運転者を掴んで引きずり出し、扉の前へ戻る',
      'enter',
      'pullNpc',
      {},
      [
        [0.1, [0.1395, 1.4874, -1.6706, 1, -0.2328, 0.6651, false]],
        [0.45, [0.0013, 1.6582, -2.2843, 1, 0.0279, 0.7348, false]],
        [0.6, [-0.1077, 1.8036, -2.5418, 1, 0.2006, 0.6136, false]],
        [0.8, [-0.0884, 1.7936, -2.4389, 1, 0.191, 0, false]],
        [0.95, [0.1034, 1.6338, -1.6398, 1, 0.0152, 0, false]],
      ],
    ],
    [
      '一歩引いた位置から乗り込む',
      'enter',
      'enterCar',
      {},
      [
        [0.1, [-0.0481, 1.752, -1.5708, 1, -0.22, 0, false]],
        [0.45, [0.1535, 1.2228, -1.3474, 0.9752, -0.1952, 0, false]],
        [0.7, [0.311, 0.6723, -0.5027, 0.8865, -0.1065, 0, false]],
        [0.95, [0.3588, 0.4464, -0.014, 0.7977, -0.0177, 0, true]],
      ],
    ],
    [
      '引きずり出した後は扉の前から乗り込む',
      'enter',
      'enterCar',
      { pulled: true },
      [[0.3, [0.1632, 1.4224, -1.5568, 1, -0.22, 0, false]]],
    ],
    ['車内から扉を押す', 'exit', 'openDoor', {}, [[0.5, [0.36, 0.44, 0, 0.78, 0, 0, true]]]],
    [
      '降りて車体側へ振り返る',
      'exit',
      'exitCar',
      {},
      [
        [0.02, [0.3455, 0.5157, 0.1472, 0.7876, 0, 0, true]],
        [0.1, [0.2861, 0.7957, 0.6441, 0.8179, 0, 0, false]],
        [0.3, [0.1505, 1.3328, 1.3548, 0.8938, -0.154, 0, false]],
        [0.7, [0.0129, 1.799, 1.8493, 1, -0.066, 0, false]],
        [0.95, [0.0001, 1.8398, 4.6036, 1, 0, 0, false]],
      ],
    ],
    [
      '急いで降りるときは外を向いたまま',
      'exit',
      'exitCar',
      { hurried: true },
      [[0.8, [0.0038, 1.8278, 1.5708, 1, -0.044, 0, false]]],
    ],
    [
      '外から扉を押し閉める',
      'exit',
      'closeDoor',
      {},
      [
        [0.3, [0.0267, 1.7777, -1.4252, 1, -0.178, 0.809, false]],
        [0.8, [0.0194, 1.7947, -1.465, 1, -0.1293, 0.5878, false]],
      ],
    ],
    [
      '一歩離れて外を向く',
      'exit',
      'settle',
      {},
      [
        [0.1, [0, 1.8888, -0.9919, 1, 0, 0, false]],
        [0.7, [0, 2.0151, 0.5078, 1, 0, 0, false]],
      ],
    ],
    [
      '車外へ放り出される',
      'ejected',
      'dragged',
      {},
      [
        [0.05, [0.2816, 0.8358, 0.2913, 0.8688, 0, 0, true]],
        [0.1, [0.211, 1.192, 0.5534, 0.8875, 0, 0, false]],
        [0.3, [-0.057, 1.9783, 1.3416, 0.9625, 0, 0, false]],
        [0.7, [-0.2993, 2.505, 1.9869, 1, 0, 0, false]],
      ],
    ],
  ])('%s', (_label, kind, phase, how, rows) => {
    for (const [t, row] of rows) expectPose(sampleBoardingPose(kind, phase, t, LAYOUT, how), row);
  });
});

describe('扉の前までの経路の形', () => {
  /** 行き方・始点・点の数・長さ・中間（道のりの半分）の位置と進む向き */
  type PathRow = readonly [DoorRoute, readonly [number, number], number, number, readonly [number, number, number]];

  it.each<PathRow>([
    ['walk', [-3, 0], 24, 4.0939, [-1.9219, 1.5526, 0.1879]],
    ['walk', [3, 0], 32, 3.9111, [2.0735, 1.5751, 2.9593]],
    ['walk', [-0.5, -2], 40, 7.4433, [-2.6383, 0.2412, 1.5585]],
    ['walk', [1.5, -2], 48, 6.4526, [2.6183, 0.6073, 1.6393]],
    ['walk', [-3, -2], 40, 6.0957, [-2.6141, 0.9144, 1.2909]],
    ['walk', [3, -2], 48, 5.9669, [2.5972, 0.8491, 1.6767]],
    ['walk', [0, 3], 2, 1.3852, [0.06, 2.31, -1.4841]],
    ['detour', [-3, 0], 56, 11.4834, [1.8299, -1.4531, 0.2998]],
    ['detour', [3, 0], 48, 11.6122, [-1.8914, -1.4341, 2.8418]],
    ['detour', [-0.5, -2], 48, 8.2341, [2.6381, -0.283, 1.557]],
    ['detour', [1.5, -2], 40, 9.3082, [-2.6257, -0.691, 1.6078]],
    ['detour', [-3, -2], 56, 10.6792, [2.2069, -1.3168, 0.4717]],
    ['detour', [3, -2], 48, 10.8079, [-2.2643, -1.2875, 2.6699]],
    ['straight', [-0.5, -2], 2, 3.6727, [-0.19, -0.19, 1.4012]],
    ['across', [-1.5, -1.2], 24, 4.3714, [0.0922, -0.5645, 1.3983]],
    ['across', [-1.5, -2.5], 24, 5.2956, [0.1015, -1.0273, 1.5147]],
  ])('%s で %j から向かう', (route, [lx, ly], count, total, [midX, midY, dir]) => {
    const path = buildDoorPath({ lx, ly }, CAR, LAYOUT, route);
    expect(path.points).toHaveLength(count);
    expect(path.total).toBeCloseTo(total, 3);
    const mid = doorPathAt(path, path.total / 2);
    expect(mid.lx).toBeCloseTo(midX, 3);
    expect(mid.ly).toBeCloseTo(midY, 3);
    expect(mid.dir).toBeCloseTo(dir, 3);
  });

  it.each([
    ['側面から 0.1m 内側までは反対側', [0, -0.95], 40],
    ['それより内側は扉側', [0, -0.85], 2],
    ['後端から 0.1m 内側までは後ろ', [-1.95, 1.2], 24],
    ['それより内側は横', [-1.85, 1.2], 2],
    ['前端から 0.1m 内側までは前', [1.95, 1.2], 32],
    ['それより内側は横', [1.85, 1.2], 2],
  ] as const)('%s', (_label, [lx, ly], count) => {
    expect(buildDoorPath({ lx, ly }, CAR, LAYOUT).points).toHaveLength(count);
  });
});

describe('扉の前まで進む姿勢', () => {
  /** 前後に 10m まっすぐ進む経路 */
  const STRAIGHT: DoorPath = {
    points: [
      { lx: 0, ly: 0 },
      { lx: 10, ly: 0 },
    ],
    cum: [0, 10],
    total: 10,
  };

  it('歩くときは、始めの 2 割で進む向きへ、終わりの 2 割で扉へ向き直り、なめらかに加減速する', () => {
    /**
     * @param t 段階の進み
     * @returns 進んだ距離と向き
     */
    const at = (t: number) => {
      const pose = sampleMoveToDoorPose(STRAIGHT, t, 1);
      expect(pose).toMatchObject({ scale: 1, lean: 0, armReach: 0, hidden: false, rise: 0 });
      return [pose.lx, pose.angle];
    };
    expect(at(0)).toEqual([0, 1]);
    expect(at(0.1)).toEqual([expect.closeTo(0.2, 9), expect.closeTo(0.5, 9)]);
    expect(at(0.5)).toEqual([expect.closeTo(5, 9), expect.closeTo(0, 9)]);
    expect(at(0.89)).toEqual([expect.closeTo(9.758, 9), expect.closeTo(-Math.PI / 4, 9)]);
    expect(at(1)).toEqual([10, expect.closeTo(-Math.PI / 2, 9)]);
  });

  it('扉のそば（0.6m 未満）では、進む向きへ振り向かずに扉を向く', () => {
    const near = { ...STRAIGHT, points: [STRAIGHT.points[0], { lx: 0.5, ly: 0 }], cum: [0, 0.5], total: 0.5 };
    expect(sampleMoveToDoorPose(near, 0.5, 0).angle).toBeCloseTo((-Math.PI / 2) * 0.875, 9);
  });

  it('飛び越えるときは、踏み切りまで走り、空中では弧を描き、着地してから走り切る', () => {
    const jump = planPathJump(10, 4, 6, 1);
    if (!jump) throw new Error('飛び越えられるはず');
    const path = { ...STRAIGHT, jump };
    const runSec = (10 - (jump.to - jump.from)) / BOARD_MOVE_SPEED;
    const total = JUMP_AIR_SEC + runSec;
    expect(doorPathSec(path)).toBeCloseTo(total, 9);
    const takeOff = jump.from / BOARD_MOVE_SPEED;
    /**
     * @param sec 走り始めてからの時間 [s]
     * @returns 進んだ距離と高さ
     */
    const at = (sec: number) => {
      const pose = sampleMoveToDoorPose(path, sec / total, 0);
      return [pose.lx, pose.rise];
    };
    expect(at(takeOff / 2)).toEqual([expect.closeTo(jump.from / 2, 9), 0]);
    expect(at(takeOff + JUMP_AIR_SEC / 2)).toEqual([
      expect.closeTo(5, 9),
      expect.closeTo((JUMP_SPEED * JUMP_AIR_SEC) / 4, 9),
    ]);
    expect(at(takeOff + JUMP_AIR_SEC + 0.2)).toEqual([expect.closeTo(jump.to + 1, 9), 0]);
    expect(at(total)).toEqual([expect.closeTo(10, 9), 0]);
  });
});
