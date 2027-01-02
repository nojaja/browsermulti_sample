import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../../src/domain/math/prng';
import { SHADOW_DIR, SHADOW_LENGTH_PER_METER } from '../../../src/domain/placement/projectedShadow';
import { BIRD_APPEAR_STAGGER } from '../../../src/domain/vfx/birdSchedule';
import {
  type CrowFlock,
  type CrowPose,
  type CrowRoost,
  createCrowFlocks,
  crowBirdPose,
  crowFlapFrame,
  crowShadowOffset,
  type FindCrowThreat,
  pickClearRespawnRoost,
  selectSpacedRoosts,
  updateCrowFlock,
  wakeCrowFlocks,
} from '../../../src/domain/vfx/crows';

const TAU = Math.PI * 2;

/**
 * 決めた値を順に返す乱数（使い切ったら最後の値を返し続ける）
 * @param values 値
 * @returns 乱数
 */
function scripted(...values: number[]): () => number {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

/**
 * 止まり場を作る
 * @param x X 座標
 * @param y Y 座標
 * @returns 止まり場
 */
function roostAt(x: number, y: number): CrowRoost {
  return { x, y, z: 10, groundZ: 2 };
}

/**
 * 1 羽だけの群れを作る
 * @param patch 上書きする項目
 * @returns 群れ
 */
function flockOf(patch: Partial<CrowFlock> = {}): CrowFlock {
  const bird = { ox: 2, oy: -1, heading: 0.3, phase: 0.2, delay: 0.25, perchZ: Number.NaN, surfaceZ: Number.NaN };
  return { state: 'perched', roost: 0, birds: [bird], dirX: 1, dirY: 0, flightTime: 0, respawnTimer: 0, ...patch };
}

/**
 * 姿勢の出力先を作る
 * @returns 空の姿勢
 */
const newPose = (): CrowPose => ({
  x: 0,
  y: 0,
  z: 0,
  heading: 0,
  flying: false,
  heightAboveGround: 0,
  groundZ: 0,
});

/**
 * だれも近くにいない探索
 * @returns 常に false
 */
const nobody: FindCrowThreat = () => false;

/**
 * 決めた位置に近づくものがいる探索を作る
 * @param x X 座標
 * @param y Y 座標
 * @returns 探索
 */
function threatAt(x: number, y: number): FindCrowThreat {
  return (_x, _y, _radius, out) => {
    out.x = x;
    out.y = y;
    return true;
  };
}

describe('カラスの止まり場の選び方', () => {
  it('乱数で候補を並べ替え、その順に選ぶ', () => {
    const far = [0, 1, 2, 3].map((i) => roostAt(i * 100, 0));
    /**
     * 同じ乱数で並べ替えた順番を求める
     * @param r 乱数の値
     * @returns 選ばれた番号
     */
    const order = (r: number) => selectSpacedRoosts(far, 4, 30, scripted(r)).map((c) => c.x / 100);
    expect(order(0)).toEqual([1, 2, 3, 0]);
    expect(order(0.5)).toEqual([0, 3, 1, 2]);
    expect(order(0.99)).toEqual([0, 1, 2, 3]);
  });

  it('間隔は X と Y の両方で測り、ちょうど最小間隔なら選ぶ', () => {
    const keepOrder = scripted(0.99);
    /**
     * (100, 100) と並べて選ばれる数を求める
     * @param b もう 1 つの候補
     * @returns 選ばれた数
     */
    const pick = (b: CrowRoost) => selectSpacedRoosts([roostAt(100, 100), b], 2, 5, keepOrder).length;
    expect(pick(roostAt(103, 104))).toBe(2);
    expect(pick(roostAt(103, 103.9))).toBe(1);
    expect(pick(roostAt(97, 96))).toBe(2);
    expect(pick(roostAt(101, 104))).toBe(1);
    expect(pick(roostAt(104, 101))).toBe(1);
  });

  it('再出現先は乱数で決めた番号から順に調べ、今の場所と人のいる場所を飛ばす', () => {
    const roosts = [0, 1, 2, 3].map((i) => roostAt(i * 100, 0));
    const scratch = { x: 0, y: 0 };
    /**
     * 指定の番号の止まり場にだけ人がいる探索を作る
     * @param index 番号
     * @returns 探索
     */
    const busyAt =
      (index: number): FindCrowThreat =>
      (x) =>
        x === index * 100;
    expect(pickClearRespawnRoost(0, roosts, 40, nobody, scripted(0.5), scratch)).toBe(2);
    expect(pickClearRespawnRoost(2, roosts, 40, nobody, scripted(0.5), scratch)).toBe(3);
    expect(pickClearRespawnRoost(0, roosts, 40, busyAt(2), scripted(0.5), scratch)).toBe(3);
    expect(pickClearRespawnRoost(3, roosts, 40, busyAt(0), scripted(0.8), scratch)).toBe(1);
    expect(pickClearRespawnRoost(0, roosts, 40, threatAt(0, 0), scripted(0), scratch)).toBe(-1);
    // 止まり場が 1 か所だけなら、同じ場所へ戻る
    expect(pickClearRespawnRoost(0, [roosts[0]], 40, nobody, scripted(0), scratch)).toBe(0);
  });
});

describe('カラスの群れの作り方', () => {
  it('羽数・散らばり・向き・位相・飛び立ちの遅れを乱数の順に決める', () => {
    const flocks = createCrowFlocks([roostAt(0, 0), roostAt(50, 0), roostAt(100, 0)], 77);
    const rand = mulberry32(77 ^ 0xc407);
    for (const [i, flock] of flocks.entries()) {
      expect(flock).toMatchObject({ state: 'perched', roost: i, dirX: 1, dirY: 0, flightTime: 0, respawnTimer: 0 });
      expect(flock.birds).toHaveLength(3 + Math.floor(rand() * 6));
      for (const b of flock.birds) {
        const angle = rand() * TAU;
        const radius = Math.sqrt(rand()) * 2.2;
        expect(b.ox).toBeCloseTo(Math.cos(angle) * radius, 9);
        expect(b.oy).toBeCloseTo(Math.sin(angle) * radius, 9);
        expect(b.heading).toBeCloseTo(rand() * TAU, 9);
        expect(b.phase).toBe(rand());
        expect(b.delay).toBeCloseTo(rand() * 0.5, 9);
      }
    }
  });
});

describe('カラスの群れの進み方', () => {
  const roosts = [roostAt(100, 50), roostAt(400, 50)];
  const scratch = { x: 0, y: 0 };

  it('近づいたものと反対の向きへ飛び立ち、真下に来たときは +X へ飛ぶ', () => {
    const flock = flockOf();
    updateCrowFlock(flock, roosts, threatAt(97, 46), 0.1, scripted(0), scratch);
    expect(flock.state).toBe('flying');
    expect(flock.dirX).toBeCloseTo(0.6, 9);
    expect(flock.dirY).toBeCloseTo(0.8, 9);
    const under = flockOf({ dirX: 0, dirY: 1 });
    updateCrowFlock(under, roosts, threatAt(100, 50), 0.1, scripted(0), scratch);
    expect(under).toMatchObject({ state: 'flying', dirX: 1, dirY: 0 });
  });

  it('時間外になると、止まっている群れは乱数の向きへ飛び去る', () => {
    const flock = flockOf({ flightTime: 9 });
    updateCrowFlock(flock, roosts, nobody, 0.1, scripted(0.125), scratch, false);
    expect(flock).toMatchObject({ state: 'flying', flightTime: 0 });
    expect(flock.dirX).toBeCloseTo(Math.SQRT1_2, 9);
    expect(flock.dirY).toBeCloseTo(Math.SQRT1_2, 9);
  });

  it('飛び立ちの遅れの分を除いて 110m 進むと画面外になり、8〜20 秒待つ', () => {
    const flock = flockOf({ state: 'flying', flightTime: 10.4 });
    updateCrowFlock(flock, roosts, nobody, 0.05, scripted(0.5), scratch);
    expect(flock.state).toBe('flying');
    updateCrowFlock(flock, roosts, nobody, 0.1, scripted(0.5), scratch);
    expect(flock.state).toBe('away');
    expect(flock.respawnTimer).toBeCloseTo(14, 9);
  });

  it('待ち時間がちょうど 0 になると再出現し、向きと遅れを決め直す', () => {
    const flock = flockOf({ state: 'away', respawnTimer: 0.5, flightTime: 11 });
    updateCrowFlock(flock, roosts, nobody, 0.25, scripted(0), scratch);
    expect(flock.state).toBe('away');
    updateCrowFlock(flock, roosts, nobody, 0.25, scripted(0, 0.25, 0.5), scratch);
    expect(flock).toMatchObject({ state: 'perched', roost: 1, flightTime: 0 });
    expect(flock.birds[0].heading).toBeCloseTo(Math.PI / 2, 9);
    expect(flock.birds[0].delay).toBeCloseTo(0.25, 9);
  });

  it('再出現先が無ければ、2 秒後に探し直す', () => {
    const flock = flockOf({ state: 'away', respawnTimer: 0.1 });
    updateCrowFlock(flock, roosts, threatAt(0, 0), 0.2, scripted(0), scratch);
    expect(flock).toMatchObject({ state: 'away', respawnTimer: 2 });
  });

  it('時間に入ると、画面外の群れだけを 0〜3 秒ずらして戻す', () => {
    const away = flockOf({ state: 'away', respawnTimer: 99 });
    const perched = flockOf({ respawnTimer: 7 });
    wakeCrowFlocks([away, perched], scripted(0.5));
    expect(away.respawnTimer).toBeCloseTo(BIRD_APPEAR_STAGGER * 0.5, 9);
    expect(perched.respawnTimer).toBe(7);
  });
});

describe('カラスの姿勢', () => {
  const roost = roostAt(100, 50);

  it('飛んでいる間は、遅れの後に広がりながら進んで上昇し、進む向きを向く', () => {
    const flock = flockOf({ state: 'flying', dirX: 0.6, dirY: 0.8, flightTime: 2.25 });
    const pose = newPose();
    expect(crowBirdPose(flock, flock.birds[0], roost, 1, pose)).toBe(true);
    // 遅れ 0.25 秒を引いた 2 秒間、毎秒 11m 進み、広がりは 1.7 倍
    expect(pose.x).toBeCloseTo(100 + 2 * 1.7 + 0.6 * 22, 9);
    expect(pose.y).toBeCloseTo(50 - 1.7 + 0.8 * 22, 9);
    expect(pose.z).toBeCloseTo(18, 9);
    expect(pose.heading).toBeCloseTo(Math.atan2(0.8, 0.6), 9);
    expect(pose).toMatchObject({ flying: true, groundZ: 2 });
    expect(pose.heightAboveGround).toBeCloseTo(16, 9);
  });

  it('飛び立つ前と止まっている間は、その場で首を振る', () => {
    const pose = newPose();
    const expected = 0.3 + Math.sin(3 * 0.8 + 0.2 * 6.283) * 0.5;
    for (const flock of [flockOf({ flightTime: 5 }), flockOf({ state: 'flying', flightTime: 0.25 })]) {
      crowBirdPose(flock, flock.birds[0], roost, 3, pose);
      expect(pose).toMatchObject({ x: 102, y: 49, z: 10, flying: false });
      expect(pose.heading).toBeCloseTo(expected, 9);
    }
  });

  it('影は今の太陽の向きと長さでずれ、省略すると固定の太陽を使う', () => {
    const out = { x: 0, y: 0 };
    expect(crowShadowOffset(4, out, { dirX: 0.6, dirY: -0.8, lengthPerMeter: 2 })).toBe(out);
    expect(out.x).toBeCloseTo(4.8, 9);
    expect(out.y).toBeCloseTo(-6.4, 9);
    crowShadowOffset(4, out);
    expect(out.x).toBeCloseTo(SHADOW_DIR.x * SHADOW_LENGTH_PER_METER * 4, 9);
    expect(out.y).toBeCloseTo(SHADOW_DIR.y * SHADOW_LENGTH_PER_METER * 4, 9);
  });

  it('羽ばたきは 1 秒に 5 回で、前半は翼を上げ、後半は下げる。位相の分だけ進む', () => {
    expect([0, 0.05, 0.1, 0.15, 0.2].map((t) => crowFlapFrame(true, t, 0))).toEqual([0, 0, 1, 1, 0]);
    expect(crowFlapFrame(true, 0.05, 0.5)).toBe(1);
    expect(crowFlapFrame(true, 2.05, 0)).toBe(0);
    expect(crowFlapFrame(true, 2.15, 0)).toBe(1);
    expect(crowFlapFrame(false, 0.15, 0)).toBe(2);
  });
});
