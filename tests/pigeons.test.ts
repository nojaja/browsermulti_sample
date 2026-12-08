import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../domain/math/prng';
import type { CrowRoost, CrowThreat } from '../domain/vfx/crows';
import {
  createPigeonFlocks,
  featherPose,
  PIGEON_ALERT_INTERVAL,
  PIGEON_FEATHER_COUNT,
  PIGEON_FEATHER_LIFE,
  PIGEON_FEATHER_RADIUS,
  PIGEON_FLEE_RADIUS,
  PIGEON_FLOCK_MAX,
  PIGEON_FLOCK_MIN,
  PIGEON_HOP_DURATION,
  PIGEON_HOP_HEIGHT,
  PIGEON_HOP_SPEED,
  PIGEON_RESPAWN_MAX,
  PIGEON_RESPAWN_MIN,
  PIGEON_SCATTER_RADIUS,
  PIGEON_WALK_SPEED,
  type PigeonBird,
  type PigeonFlock,
  type PigeonPose,
  type PigeonWorld,
  pigeonPose,
  selectPigeonRoosts,
  updatePigeonFlock,
  type VehicleFootprint,
  vehicleCoversPoint,
} from '../domain/vfx/pigeons';
import { type BirdActorSource, createCrowActorSource } from '../src/app/CrowActorSource';
import {
  createPigeonTextureData,
  PIGEON_TEXTURE_CELL,
  PIGEON_TEXTURE_FRAMES,
  PigeonFlockRenderer,
} from '../src/engine/PigeonFlockRenderer';

const ROOSTS: CrowRoost[] = [
  { x: 0, y: 0, z: 1, groundZ: 1 },
  { x: 300, y: 0, z: 1, groundZ: 1 },
];

/**
 * 車両が覆わない
 * @returns false
 */
function noCover(): boolean {
  return false;
}

/**
 * 探索の結果を決めた世界
 * @param threat 脅威の位置（null なら誰もいない）
 * @param covers 車両に轢かれる点か
 * @returns 世界
 */
function world(
  threat: { x: number; y: number } | null,
  covers: (x: number, y: number) => boolean = noCover,
): PigeonWorld {
  return {
    /**
     * 範囲内に脅威がいれば位置を書く
     * @param x X
     * @param y Y
     * @param r 半径
     * @param out 書き込み先
     * @returns いたか
     */
    findThreat(x: number, y: number, r: number, out: CrowThreat): boolean {
      if (!threat || Math.hypot(threat.x - x, threat.y - y) > r) return false;
      out.x = threat.x;
      out.y = threat.y;
      return true;
    },
    vehicleCovers: covers,
  };
}

/**
 * 群れを進める
 * @param flock 群れ
 * @param w 世界
 * @param seconds 秒数
 * @param rand 乱数
 * @param active 出る時間か
 */
function run(flock: PigeonFlock, w: PigeonWorld, seconds: number, rand: () => number, active = true): void {
  const scratch: CrowThreat = { x: 0, y: 0 };
  for (let t = 0; t < seconds; t += 0.05) updatePigeonFlock(flock, ROOSTS, w, 0.05, rand, scratch, active);
}

/**
 * 1 羽だけの群れ
 * @param seed 種
 * @returns 群れと鳥
 */
function single(seed = 1): { flock: PigeonFlock; bird: PigeonBird } {
  const flock = createPigeonFlocks(ROOSTS, seed)[0];
  flock.birds.length = 1;
  return { flock, bird: flock.birds[0] };
}

describe('ハトの止まり場と群れ（visual_update_daytime_tokyo_spec §9.5）', () => {
  it('地上の止まり場（屋上ではない）だけから、互いに 30m 以上離して選ぶ', () => {
    const cands: CrowRoost[] = [];
    for (let i = 0; i < 40; i++) cands.push({ x: i * 12, y: 0, z: 1, groundZ: 1 });
    cands.push({ x: 1000, y: 1000, z: 30, groundZ: 1 });
    const picked = selectPigeonRoosts(cands, 16, 7);
    expect(picked.length).toBeGreaterThan(0);
    expect(picked.every((p) => p.z - p.groundZ < 1)).toBe(true);
    for (const a of picked)
      for (const b of picked) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(30);
    expect(selectPigeonRoosts(cands, 16, 7)).toEqual(picked);
  });

  it('1 か所に 6〜14 羽を半径 3m に散らす（決定論的）', () => {
    const flocks = createPigeonFlocks(ROOSTS, 3);
    for (const f of flocks) {
      expect(f.birds.length).toBeGreaterThanOrEqual(PIGEON_FLOCK_MIN);
      expect(f.birds.length).toBeLessThanOrEqual(PIGEON_FLOCK_MAX);
      const r = ROOSTS[f.roost];
      for (const b of f.birds)
        expect(Math.hypot(b.x - r.x, b.y - r.y)).toBeLessThanOrEqual(PIGEON_SCATTER_RADIUS + 1e-9);
    }
    expect(createPigeonFlocks(ROOSTS, 3)).toEqual(flocks);
  });

  it('誰もいなければ 0.35m/秒以下で群れの中心から 3m 以内を歩き回る', () => {
    const flock = createPigeonFlocks(ROOSTS, 4)[0];
    const rand = mulberry32(9);
    const scratch: CrowThreat = { x: 0, y: 0 };
    const start = flock.birds.map((b) => [b.x, b.y]);
    let moved = 0;
    for (let i = 0; i < 400; i++) {
      const before = flock.birds.map((b) => [b.x, b.y]);
      updatePigeonFlock(flock, ROOSTS, world(null), 0.05, rand, scratch, true);
      flock.birds.forEach((b, k) => {
        expect(Math.hypot(b.x - before[k][0], b.y - before[k][1])).toBeLessThanOrEqual(PIGEON_WALK_SPEED * 0.05 + 1e-9);
        expect(Math.hypot(b.x, b.y)).toBeLessThanOrEqual(PIGEON_SCATTER_RADIUS + 1e-9);
        expect(b.state).toBe('ground');
      });
    }
    flock.birds.forEach((b, k) => {
      moved += Math.hypot(b.x - start[k][0], b.y - start[k][1]);
    });
    expect(moved).toBeGreaterThan(0.5);
  });
});

describe('近づいたとき（§9.5）', () => {
  it('6m 以内に来ても飛ぶのは約 2 割（8 割は飛ばない）', () => {
    let flew = 0;
    const trials = 2000;
    const rand = mulberry32(11);
    for (let i = 0; i < trials; i++) {
      const { flock, bird } = single(i + 1);
      bird.x = 0;
      bird.y = 0;
      updatePigeonFlock(flock, ROOSTS, world({ x: PIGEON_FLEE_RADIUS - 1, y: 0 }), 0.05, rand, { x: 0, y: 0 }, true);
      if (bird.state === 'hop') flew++;
    }
    expect(flew / trials).toBeGreaterThan(0.16);
    expect(flew / trials).toBeLessThan(0.24);
  });

  it('6m より遠ければ飛ばない。近くに居続けると 3 秒ごとに引き直す', () => {
    const { flock, bird } = single();
    const rand = mulberry32(2);
    run(flock, world({ x: PIGEON_FLEE_RADIUS + 3, y: 0 }), 5, rand);
    expect(bird.state).toBe('ground');
    bird.alertTimer = 0;
    // 必ず飛ばない乱数で 1 回引くと、3 秒は引き直さない
    updatePigeonFlock(flock, ROOSTS, world({ x: 1, y: 0 }), 0.05, () => 0.99, { x: 0, y: 0 }, true);
    expect(bird.state).toBe('ground');
    expect(bird.alertTimer).toBeCloseTo(PIGEON_ALERT_INTERVAL, 6);
    updatePigeonFlock(flock, ROOSTS, world({ x: 1, y: 0 }), 0.05, () => 0, { x: 0, y: 0 }, true);
    expect(bird.state).toBe('ground');
    bird.alertTimer = 0;
    updatePigeonFlock(flock, ROOSTS, world({ x: bird.x + 1, y: bird.y }), 0.05, () => 0, { x: 0, y: 0 }, true);
    expect(bird.state).toBe('hop');
  });

  it('飛んだ鳥は脅威と反対へ約 6.3m・高さ 1.6m の弧を描いて 1.4 秒ですぐに着地する', () => {
    const { flock, bird } = single();
    bird.x = 0;
    bird.y = 0;
    bird.alertTimer = 0;
    updatePigeonFlock(flock, ROOSTS, world({ x: 2, y: 0 }), 0.0001, () => 0, { x: 0, y: 0 }, true);
    expect(bird.state).toBe('hop');
    const pose: PigeonPose = {
      x: 0,
      y: 0,
      z: 0,
      heading: 0,
      flying: false,
      frame: 0,
      heightAboveGround: 0,
      groundZ: 0,
    };
    let maxH = 0;
    const scratch: CrowThreat = { x: 0, y: 0 };
    for (let t = 0; t < PIGEON_HOP_DURATION + 0.2; t += 0.01) {
      updatePigeonFlock(flock, ROOSTS, world(null), 0.01, () => 0.99, scratch, true);
      pigeonPose(bird, t, pose);
      maxH = Math.max(maxH, pose.heightAboveGround);
    }
    expect(bird.state).toBe('ground');
    expect(maxH).toBeGreaterThan(PIGEON_HOP_HEIGHT * 0.95);
    expect(maxH).toBeLessThanOrEqual(PIGEON_HOP_HEIGHT + 1e-6);
    expect(bird.x).toBeLessThan(-PIGEON_HOP_SPEED * PIGEON_HOP_DURATION * 0.95);
    expect(Math.abs(bird.y)).toBeLessThan(1e-6);
  });
});

describe('轢かれる（§9.5）', () => {
  const car: VehicleFootprint = { x: 0, y: 0, angle: Math.PI / 2, length: 4.4, width: 1.8, speed: 8 };

  it('車体の矩形（各辺 0.15m 広げる）の中で、2m/秒以上で走る車両だけが轢く', () => {
    expect(vehicleCoversPoint(car, 0, 2.2 + 0.1)).toBe(true);
    expect(vehicleCoversPoint(car, 0.9 + 0.1, 0)).toBe(true);
    expect(vehicleCoversPoint(car, 0, 2.2 + 0.2)).toBe(false);
    expect(vehicleCoversPoint(car, 1.2, 0)).toBe(false);
    expect(vehicleCoversPoint({ ...car, speed: 1.5 }, 0, 0)).toBe(false);
    expect(vehicleCoversPoint({ ...car, speed: -8 }, 0, 0)).toBe(true);
  });

  it('地上の鳥は車両に轢かれて死に、羽根が 8 枚散って 2.5 秒で舞い落ちて消える', () => {
    const { flock, bird } = single();
    flock.birds.push({ ...bird, x: 2.5, y: 2.5 });
    bird.x = 0.5;
    bird.y = 0.5;
    /**
     * (0.5, 0.5) の周りを車両が覆う
     * @param x X
     * @param y Y
     * @returns 覆うか
     */
    const covers = (x: number, y: number): boolean => Math.abs(x - 0.5) < 0.3 && Math.abs(y - 0.5) < 0.3;
    updatePigeonFlock(flock, ROOSTS, world(null, covers), 0.05, () => 0.99, { x: 0, y: 0 }, true);
    expect(bird.state).toBe('dead');
    expect(flock.birds[1].state).toBe('ground');
    const out = { x: 0, y: 0, z: 0, heading: 0 };
    for (let k = 0; k < PIGEON_FEATHER_COUNT; k++) {
      expect(featherPose(bird, k, 0.01, out)).toBe(true);
      expect(out.z).toBeGreaterThan(bird.groundZ + 0.5);
      expect(featherPose(bird, k, PIGEON_FEATHER_LIFE * 0.99, out)).toBe(true);
      expect(Math.hypot(out.x - bird.x, out.y - bird.y)).toBeLessThanOrEqual(PIGEON_FEATHER_RADIUS + 1e-9);
      expect(out.z).toBeLessThan(bird.groundZ + 0.1);
    }
    run(flock, world(null), PIGEON_FEATHER_LIFE + 0.1, mulberry32(1));
    expect(bird.state).toBe('gone');
    expect(featherPose(bird, 0, 0, out)).toBe(false);
  });

  it('飛んでいる鳥は轢かれない', () => {
    const { flock, bird } = single();
    bird.alertTimer = 0;
    updatePigeonFlock(flock, ROOSTS, world({ x: bird.x + 1, y: bird.y }), 0.0001, () => 0, { x: 0, y: 0 }, true);
    expect(bird.state).toBe('hop');
    run(
      flock,
      world(null, () => true),
      0.5,
      () => 0.99,
    );
    expect(bird.state).toBe('hop');
  });

  it('全羽が死ぬと画面外になり、20〜40 秒後に全羽を戻して別の止まり場に現れる', () => {
    const flock = createPigeonFlocks(ROOSTS, 5)[0];
    const n = flock.birds.length;
    const rand = mulberry32(4);
    run(
      flock,
      world(null, () => true),
      PIGEON_FEATHER_LIFE + 0.2,
      rand,
    );
    expect(flock.state).toBe('away');
    expect(flock.respawnTimer).toBeGreaterThanOrEqual(PIGEON_RESPAWN_MIN - PIGEON_FEATHER_LIFE - 0.3);
    expect(flock.respawnTimer).toBeLessThanOrEqual(PIGEON_RESPAWN_MAX);
    run(flock, world(null), PIGEON_RESPAWN_MAX + 1, rand);
    expect(flock.state).toBe('present');
    expect(flock.roost).toBe(1);
    expect(flock.birds).toHaveLength(n);
    expect(flock.birds.every((b) => b.state === 'ground')).toBe(true);
    for (const b of flock.birds) expect(Math.hypot(b.x - 300, b.y)).toBeLessThanOrEqual(PIGEON_SCATTER_RADIUS + 1e-9);
  });
});

describe('時間外（§9.5）', () => {
  it('時間外になると地上の鳥は飛び去り、群れは画面外で戻らない', () => {
    const flock = createPigeonFlocks(ROOSTS, 6)[0];
    const rand = mulberry32(8);
    run(flock, world(null), 0.1, rand, false);
    expect(flock.birds.every((b) => b.state === 'leave')).toBe(true);
    run(flock, world(null), 30, rand, false);
    expect(flock.state).toBe('away');
    run(flock, world(null), 120, rand, false);
    expect(flock.state).toBe('away');
  });
});

describe('ハトを轢く車両の探索（§9.5）', () => {
  it('爆発していない、2m/秒以上で走る車両の車体の矩形の中だけ。refresh で今のフレームの車両を集め直す', () => {
    const moving = { x: 0, y: 0, angle: 0, vx: 8, vy: 0, exploded: false, spec: { lengthMeters: 4, widthMeters: 2 } };
    const world = {
      vehicles: new Map([
        ['a', moving],
        ['b', { x: 20, y: 0, angle: 0, vx: 0.5, vy: 0, exploded: false, spec: { lengthMeters: 4, widthMeters: 2 } }],
        ['c', { x: 40, y: 0, angle: 0, vx: 9, vy: 0, exploded: true, spec: { lengthMeters: 4, widthMeters: 2 } }],
      ]),
      players: new Map(),
      npcManager: { pedestrians: [] },
    };
    const src = createCrowActorSource(() => world);
    src.refresh();
    expect(src.vehicleCovers(1.5, 0.5)).toBe(true);
    expect(src.vehicleCovers(3, 0)).toBe(false);
    expect(src.vehicleCovers(20, 0)).toBe(false);
    expect(src.vehicleCovers(40, 0)).toBe(false);
    moving.x = 100;
    expect(src.vehicleCovers(1.5, 0.5)).toBe(true);
    src.refresh();
    expect(src.vehicleCovers(1.5, 0.5)).toBe(false);
    expect(src.vehicleCovers(101, 0)).toBe(true);
  });
});

describe('ハトの描画（§9.5）', () => {
  const cands: CrowRoost[] = [
    { x: 0, y: 0, z: 1, groundZ: 1 },
    { x: 100, y: 0, z: 1, groundZ: 1 },
    { x: 0, y: 100, z: 30, groundZ: 1 },
  ];

  /**
   * 探索元
   * @param covers 轢くか
   * @returns 探索元
   */
  function source(covers: boolean): BirdActorSource {
    return {
      /**
       * 何もしない
       * @returns なし
       */
      refresh: () => undefined,
      /**
       * 脅威は無い
       * @returns false
       */
      findNearest: () => false,
      /**
       * 轢く車両があるか
       * @returns 指定の値
       */
      vehicleCovers: () => covers,
    };
  }

  it('鳥（羽根を含む）と影の 2 メッシュで描き、テクスチャは 4 コマ（翼の上げ下げ・たたむ・羽根）', () => {
    const r = new PigeonFlockRenderer(cands, 1);
    expect(r.group.children).toHaveLength(2);
    expect(r.roosts).toHaveLength(2);
    expect(createPigeonTextureData()).toHaveLength(
      PIGEON_TEXTURE_CELL * PIGEON_TEXTURE_FRAMES * PIGEON_TEXTURE_CELL * 4,
    );
    expect(PIGEON_TEXTURE_FRAMES).toBe(4);
    r.update(0.05, source(false), true);
    const birds = r.flocks.reduce((n, f) => n + f.birds.length, 0);
    expect(r.birdMesh.count).toBe(birds);
    expect(r.shadowMesh.count).toBe(0);
    r.update(0.05, source(true), true);
    expect(r.birdMesh.count).toBe(birds * PIGEON_FEATHER_COUNT);
    r.dispose();
  });

  it('時間外で始まると何も描かず、時間に入ると現れる', () => {
    const r = new PigeonFlockRenderer(cands, 1);
    r.update(0.05, source(false), false);
    expect(r.birdMesh.count).toBe(0);
    for (let i = 0; i < 100; i++) r.update(0.05, source(false), true);
    expect(r.birdMesh.count).toBeGreaterThan(0);
    r.dispose();
  });
});

describe('ゲーム本体への組み込み（§9.1・§9.5。ソース検査）', () => {
  const src = readFileSync('src/app/GameApp.ts', 'utf8');

  it('ハトは機能が有効なときだけ置き、時刻で出る時間かを渡して毎フレーム進め、破棄する', () => {
    expect(src).toMatch(/graphicsFeatures\.pigeons/);
    expect(src).toMatch(/new PigeonFlockRenderer\(/);
    expect(src).toMatch(
      /pigeonRenderer\?\.update\(rawDt, this\.crowActors, isBirdActive\('pigeon', this\.dayClockHours\)\)/,
    );
    expect(src).toMatch(/'pigeonRenderer'/);
  });

  it('カラスにも出る時間か（午前）を渡す', () => {
    expect(src).toMatch(
      /crowRenderer\?\.update\(rawDt, this\.crowActors, isBirdActive\('crow', this\.dayClockHours\)\)/,
    );
  });
});
