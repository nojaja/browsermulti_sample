import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../../src/domain/math/prng';
import type { CrowRoost } from '../../../src/domain/vfx/crows';
import {
  createPigeonFlocks,
  type FeatherPose,
  featherPose,
  hidePigeonFlocks,
  type PigeonBird,
  type PigeonFlock,
  type PigeonPose,
  type PigeonWorld,
  pigeonPose,
  selectPigeonRoosts,
  updatePigeonFlock,
  vehicleCoversPoint,
  wakePigeonFlocks,
} from '../../../src/domain/vfx/pigeons';

const ROOSTS: CrowRoost[] = [
  { x: 10, y: 20, z: 1.2, groundZ: 1 },
  { x: 300, y: 50, z: 2.2, groundZ: 2 },
];

/**
 * 当てはまるものが無い
 * @returns false
 */
function none(): boolean {
  return false;
}

/** 誰もいない世界 */
const EMPTY: PigeonWorld = { findThreat: none, vehicleCovers: none };

/** 路面の高さの関数 */
type HeightFn = (x: number, y: number) => number;

/**
 * 傾いた路面
 * @param ax X 1m あたりの高さ
 * @param ay Y 1m あたりの高さ
 * @param base 原点の高さ
 * @returns 路面の高さの関数
 */
function plane(ax: number, ay: number, base = 0): HeightFn {
  return (x, y) => ax * x + ay * y + base;
}

/**
 * 決めた値を順に返す乱数（使い切ったら失敗させる）
 * @param values 値の列
 * @returns 乱数
 */
function scripted(...values: number[]): () => number {
  let i = 0;
  return () => {
    if (i >= values.length) throw new Error('乱数を引き過ぎた');
    return values[i++];
  };
}

/**
 * 位置と状態を決めた 1 羽だけの群れ
 * @param overrides 上書きする値
 * @returns 群れと鳥
 */
function lone(overrides: Partial<PigeonBird> = {}): { flock: PigeonFlock; bird: PigeonBird } {
  const bird: PigeonBird = {
    x: 10,
    y: 20,
    groundZ: 1.2,
    heading: 0,
    tx: 10,
    ty: 20,
    walkTimer: 100,
    alertTimer: 0,
    state: 'ground',
    t: 0,
    dirX: 1,
    dirY: 0,
    phase: 0.25,
    ...overrides,
  };
  return { flock: { state: 'present', roost: 0, birds: [bird], respawnTimer: 0 }, bird };
}

/**
 * 群れを 1 回進める
 * @param flock 群れ
 * @param dt 経過時間 [s]
 * @param opts 世界・乱数・出る時間か・路面の高さ
 * @param opts.world 世界
 * @param opts.rand 乱数
 * @param opts.active 出る時間か
 * @param opts.perchAt 路面の高さ
 */
function step(
  flock: PigeonFlock,
  dt: number,
  opts: {
    world?: PigeonWorld;
    rand?: () => number;
    active?: boolean;
    perchAt?: HeightFn;
  } = {},
): void {
  const { world = EMPTY, rand = scripted(), active = true, perchAt } = opts;
  updatePigeonFlock(flock, ROOSTS, world, dt, rand, { x: 0, y: 0 }, active, perchAt);
}

/**
 * 脅威がいる世界
 * @param x 脅威の X
 * @param y 脅威の Y
 * @returns 世界
 */
function threatAt(x: number, y: number): PigeonWorld {
  return {
    ...EMPTY,
    /**
     * 必ず脅威の位置を書く
     * @param _x X
     * @param _y Y
     * @param _r 半径
     * @param out 書き込み先
     * @returns true
     */
    findThreat: (_x, _y, _r, out) => {
      out.x = x;
      out.y = y;
      return true;
    },
  };
}

/**
 * 鳥の姿勢を求める
 * @param bird 鳥
 * @param time 経過時間 [s]
 * @returns 姿勢（描かないなら null）
 */
function poseOf(bird: PigeonBird, time: number): PigeonPose | null {
  const out = { x: 0, y: 0, z: 0, heading: 0, flying: false, frame: 0, heightAboveGround: 0, groundZ: 0 };
  return pigeonPose(bird, time, out) ? out : null;
}

describe('ハトの配置の値', () => {
  it('止まる面が地面からちょうど 1m 高い所は、地上の止まり場に含めない', () => {
    const roosts = [1, 0.9, 2].map((z, i): CrowRoost => ({ x: i * 100, y: 0, z, groundZ: 0 }));
    const picked = selectPigeonRoosts(roosts, 3, 1);
    expect(picked.map((r) => r.x)).toEqual([100]);
  });

  it('群れの羽数・散らばり・向き・歩き始めを、種の乱数から順に決める', () => {
    const seed = 5;
    const rand = mulberry32(seed ^ 0x51ce);
    for (const [i, flock] of createPigeonFlocks(ROOSTS, seed).entries()) {
      expect(flock.birds).toHaveLength(6 + Math.floor(rand() * 9));
      expect([flock.state, flock.roost, flock.respawnTimer]).toEqual(['present', i, 0]);
      for (const b of flock.birds) {
        expect(b.phase).toBe(rand());
        const angle = rand() * 2 * Math.PI;
        const radius = 3 * Math.sqrt(rand());
        expect(b.x).toBeCloseTo(ROOSTS[i].x + radius * Math.cos(angle), 9);
        expect(b.y).toBeCloseTo(ROOSTS[i].y + radius * Math.sin(angle), 9);
        expect([b.tx, b.ty, b.groundZ, b.state]).toEqual([b.x, b.y, ROOSTS[i].z, 'ground']);
        expect(b.heading).toBeCloseTo(rand() * 2 * Math.PI, 9);
        expect(b.walkTimer).toBeCloseTo(rand() * 5, 9);
      }
    }
  });
});

describe('ハトの歩き', () => {
  it('目標へ毎秒 0.35m で進み、向きを目標に合わせる', () => {
    const { flock, bird } = lone({ tx: 13, ty: 24 });
    step(flock, 2);
    expect(bird.x).toBeCloseTo(10 + 0.6 * 0.7, 9);
    expect(bird.y).toBeCloseTo(20 + 0.8 * 0.7, 9);
    expect(bird.heading).toBeCloseTo(Math.atan2(4, 3), 9);
    expect(bird.walkTimer).toBe(98);
  });

  it('目標に着いたら行き過ぎず、向きも変えない', () => {
    const { flock, bird } = lone({ tx: 10.1, heading: 2 });
    step(flock, 1);
    expect(bird.x).toBeCloseTo(10.1, 9);
    bird.heading = 2;
    bird.x = bird.tx;
    step(flock, 1);
    expect([bird.x, bird.y, bird.heading]).toEqual([10.1, 20, 2]);
  });

  it('時間が来たら、止まり場の周りの新しい目標と 2〜5 秒の間隔を引く', () => {
    const { flock, bird } = lone({ walkTimer: 0.5 });
    step(flock, 0.5, { rand: scripted(0.125, 0.25, 0.5) });
    expect(bird.tx).toBeCloseTo(10 + 1.5 * Math.SQRT1_2, 9);
    expect(bird.ty).toBeCloseTo(20 + 1.5 * Math.SQRT1_2, 9);
    expect(bird.walkTimer).toBeCloseTo(3.5, 9);
  });

  it('足元は今いる所の路面の高さに合わせ、止まり場の地面より下げない', () => {
    const { flock, bird } = lone({ tx: 13, ty: 24 });
    step(flock, 1, { perchAt: plane(0.1, 0.01) });
    expect(bird.groundZ).toBeCloseTo(bird.x / 10 + bird.y / 100, 9);
    step(flock, 1, { perchAt: plane(0, 0, 0.3) });
    expect(bird.groundZ).toBe(1);
  });
});

describe('ハトが飛び立つ・着地する', () => {
  it('脅威と反対の向きへ飛び、次の判定まで 3 秒空ける', () => {
    const { flock, bird } = lone();
    step(flock, 0.1, { world: threatAt(7, 16), rand: scripted(0.19) });
    expect(bird.state).toBe('hop');
    expect(bird.dirX).toBeCloseTo(0.6, 9);
    expect(bird.dirY).toBeCloseTo(0.8, 9);
    expect(bird.heading).toBeCloseTo(Math.atan2(0.8, 0.6), 9);
    expect([bird.t, bird.alertTimer]).toEqual([0, 3]);
  });

  it('飛ぶ確率は 2 割で、ちょうど 0.2 なら飛ばない', () => {
    const { flock, bird } = lone();
    step(flock, 0.1, { world: threatAt(7, 16), rand: scripted(0.2) });
    expect(bird.state).toBe('ground');
  });

  it('脅威と同じ位置なら +X へ飛ぶ', () => {
    const { flock, bird } = lone({ dirX: 0, dirY: 1 });
    step(flock, 0.1, { world: threatAt(10, 20), rand: scripted(0) });
    expect([bird.dirX, bird.dirY, bird.heading]).toEqual([1, 0, 0]);
  });

  it('判定の間隔が残っている間は、脅威がいても引かない', () => {
    const { flock, bird } = lone({ alertTimer: 1 });
    step(flock, 0.4, { world: threatAt(7, 16) });
    expect(bird.alertTimer).toBeCloseTo(0.6, 9);
    step(flock, 0.6, { world: threatAt(7, 16), rand: scripted(0) });
    expect(bird.state).toBe('hop');
  });

  it('飛んでいる間は毎秒 4.5m 進み、1.4 秒分を超えて進まずに着地する', () => {
    const { flock, bird } = lone({ state: 'hop', dirX: 0.6, dirY: 0.8 });
    step(flock, 1);
    expect(bird.state).toBe('hop');
    expect(bird.x).toBeCloseTo(10 + 4.5 * 0.6, 9);
    expect(bird.y).toBeCloseTo(20 + 4.5 * 0.8, 9);
    step(flock, 1, { perchAt: plane(1, 1) });
    expect(bird.state).toBe('ground');
    expect(bird.x).toBeCloseTo(10 + 6.3 * 0.6, 9);
    expect(bird.y).toBeCloseTo(20 + 6.3 * 0.8, 9);
    expect([bird.tx, bird.ty, bird.t]).toEqual([bird.x, bird.y, 0]);
    expect(bird.groundZ).toBeCloseTo(bird.x + bird.y, 9);
  });

  it('着地した所の路面が止まり場の地面より低ければ、地面の高さにする', () => {
    const { flock, bird } = lone({ state: 'hop', t: 1.4 });
    step(flock, 0.1, { perchAt: plane(0, 0, 0.5) });
    expect([bird.state, bird.groundZ]).toEqual(['ground', 1]);
    expect(bird.x).toBeCloseTo(10, 9);
  });

  it('時間外になると、引いた向きへ飛び去って 80m で消える', () => {
    const { flock, bird } = lone();
    step(flock, 0.1, { active: false, rand: scripted(0.125) });
    expect(bird.state).toBe('leave');
    expect(bird.dirX).toBeCloseTo(Math.SQRT1_2, 9);
    expect(bird.dirY).toBeCloseTo(Math.SQRT1_2, 9);
    step(flock, 8.8, { active: false });
    expect(bird.state).toBe('leave');
    step(flock, 0.1, { active: false, rand: scripted(0.5) });
    expect(bird.state).toBe('gone');
    expect([flock.state, flock.respawnTimer]).toEqual(['away', 30]);
  });

  it('轢かれた鳥は、羽根が 2.5 秒舞ってから消える', () => {
    const { flock, bird } = lone({ t: 9 });
    const car = { x: 10, y: 20, angle: 0, length: 0.1, width: 0.1, speed: 9 };
    step(flock, 0.1, { world: { ...EMPTY, vehicleCovers: vehicleCoversPoint.bind(null, car) } });
    expect([bird.state, bird.t]).toEqual(['dead', 0]);
    step(flock, 2.4);
    expect(bird.state).toBe('dead');
    step(flock, 0.1000001, { rand: scripted(0) });
    expect([bird.state, flock.respawnTimer]).toEqual(['gone', 20]);
  });
});

describe('ハトの群れの出入り', () => {
  it('隠した群れは全羽が消えて画面外になり、起こすと 0〜3 秒ずらして現れる', () => {
    const flocks = createPigeonFlocks(ROOSTS, 1);
    flocks[0].respawnTimer = 7;
    hidePigeonFlocks(flocks.slice(0, 1));
    expect([flocks[0].state, flocks[0].respawnTimer]).toEqual(['away', 0]);
    expect(flocks[0].birds.every((b) => b.state === 'gone')).toBe(true);
    wakePigeonFlocks(flocks, scripted(0.5));
    expect(flocks.map((f) => f.respawnTimer)).toEqual([1.5, 0]);
  });

  it('時間が来たら別の止まり場の路面に、全羽を地上の状態で戻す', () => {
    const { flock, bird } = lone({ state: 'gone', t: 4, alertTimer: 2 });
    Object.assign(flock, { state: 'away', respawnTimer: 1 });
    step(flock, 0.5, { active: false });
    expect(flock.respawnTimer).toBe(1);
    step(flock, 0.5);
    expect([flock.state, flock.respawnTimer]).toEqual(['away', 0.5]);
    step(flock, 0.5, { rand: scripted(...Array<number>(8).fill(0.25)), perchAt: plane(0.01, 0) });
    expect([flock.state, flock.roost, bird.state, bird.t, bird.alertTimer]).toEqual(['present', 1, 'ground', 0, 0]);
    expect(bird.x).toBeCloseTo(300, 9);
    expect(bird.y).toBeCloseTo(51.5, 9);
    expect(bird.groundZ).toBeCloseTo(3, 9);
  });

  it('どの止まり場にも誰かがいれば、2 秒後に選び直す', () => {
    const { flock } = lone({ state: 'gone' });
    Object.assign(flock, { state: 'away', respawnTimer: 0 });
    step(flock, 0.5, { world: threatAt(0, 0), rand: scripted(...Array<number>(8).fill(0)) });
    expect([flock.state, flock.respawnTimer, flock.roost]).toEqual(['away', 2, 0]);
  });

  it('止まり場の番号が範囲外の群れは進めない', () => {
    const { flock, bird } = lone({ tx: 13 });
    flock.roost = 9;
    step(flock, 1);
    expect(bird.x).toBe(10);
  });
});

describe('ハトが轢かれる範囲', () => {
  // 進行方向は (0.8, 0.6)
  const car = { x: 5, y: 7, angle: Math.atan2(0.6, 0.8), length: 4, width: 2, speed: 2 };

  it.each([
    [2.14, 1.14, true],
    [2.14, -1.14, true],
    [-2.14, 1.14, true],
    [2.16, 0, false],
    [-2.16, 0, false],
    [0, 1.16, false],
    [0, -1.16, false],
  ])('斜めの車両の前後 %s m・左右 %s m の点 → %s', (along, across, expected) => {
    const x = car.x + along * 0.8 - across * 0.6;
    const y = car.y + along * 0.6 + across * 0.8;
    expect(vehicleCoversPoint(car, x, y)).toBe(expected);
  });
});

describe('ハトの姿勢の値', () => {
  it('地上では翼をたたみ、首を小さく振る', () => {
    const { bird } = lone({ heading: 1 });
    const pose = poseOf(bird, 0.4)!;
    expect(pose).toMatchObject({ x: 10, y: 20, z: 1.2, groundZ: 1.2, flying: false, frame: 2, heightAboveGround: 0 });
    expect(pose.heading).toBeCloseTo(1 + 0.25 * Math.sin(1.2 + 0.25 * 6.283), 9);
  });

  it('短く飛ぶ間は高さ 1.6m の弧を描き、羽ばたきのコマを毎秒 7 回切り替える', () => {
    const { bird } = lone({ state: 'hop', t: 0.35, heading: 1 });
    const pose = poseOf(bird, 0)!;
    expect(pose.heightAboveGround).toBeCloseTo(1.6 * Math.SQRT1_2, 9);
    expect(pose.z).toBeCloseTo(1.2 + 1.6 * Math.SQRT1_2, 9);
    expect(pose).toMatchObject({ x: 10, y: 20, heading: 1, flying: true, frame: 0 });
    // 位相 0.25 から、半周期でコマが変わる
    expect([0.03, 0.04, 0.1, 0.11].map((t) => poseOf(bird, t)!.frame)).toEqual([0, 1, 1, 0]);
    bird.phase = 0.5;
    expect(poseOf(bird, 0)!.frame).toBe(1);
    bird.t = 9;
    expect(poseOf(bird, 0)!.heightAboveGround).toBeCloseTo(0, 9);
  });

  it('飛び去る間は毎秒 9m で遠ざかりながら毎秒 3m 上がる', () => {
    const { bird } = lone({ state: 'leave', t: 2, dirX: 0.6, dirY: 0.8 });
    const pose = poseOf(bird, 0)!;
    expect(pose.x).toBeCloseTo(20.8, 9);
    expect(pose.y).toBeCloseTo(34.4, 9);
    expect(pose.heightAboveGround).toBeCloseTo(6, 9);
  });

  it.each(['dead', 'gone'] as const)('%s の鳥は描かない', (state) => {
    expect(poseOf(lone({ state }).bird, 0)).toBeNull();
  });
});

describe('羽根の姿勢の値', () => {
  /**
   * 羽根の姿勢を求める
   * @param k 羽根の番号
   * @param t 死んでからの時間 [s]
   * @param phase 鳥の位相
   * @returns 姿勢（描かないなら null）
   */
  function feather(k: number, t: number, phase = 0.25): FeatherPose | null {
    const out = { x: 0, y: 0, z: 0, heading: 0 };
    return featherPose(lone({ state: 'dead', phase }).bird, k, t, out) ? out : null;
  }

  /**
   * 入力から決まる 0..1 の値
   * @param a 入力
   * @returns 小数部
   */
  function fraction(a: number): number {
    const v = 43758.5453 * Math.sin(a);
    return v - Math.floor(v);
  }

  it.each([
    [0, 0.5],
    [3, 0.5],
    [3, 2],
  ])('羽根 %s は %s 秒後、番号と位相で決まる向き・距離へ散り、ゆっくり下りる', (k, t) => {
    const u = t / 2.5;
    const angle = (k * Math.PI) / 4 + 0.25 * 6.283 + fraction(k * 12.9898 + 0.25 * 78.233);
    const reach = 1.2 * (0.3 + 0.7 * fraction(k * 39.3468 + 0.25 * 11.135));
    const spread = u * 3 >= 1 ? 1 : 1 - (1 - u * 3) ** 2;
    const pose = feather(k, t)!;
    expect(pose.x).toBeCloseTo(10 + Math.cos(angle) * reach * spread, 6);
    expect(pose.y).toBeCloseTo(20 + Math.sin(angle) * reach * spread, 6);
    expect(pose.z).toBeCloseTo(1.23 + 0.8 * (1 - u) ** 1.5, 9);
    expect(pose.heading).toBeCloseTo(angle + (k % 2 === 0 ? 2.5 : -2.5) * t, 6);
  });

  it('寿命ちょうどで描かなくなる', () => {
    expect(feather(0, 2.49)).not.toBeNull();
    expect(feather(0, 2.5)).toBeNull();
  });
});
