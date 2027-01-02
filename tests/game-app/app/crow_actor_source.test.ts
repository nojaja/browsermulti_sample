import { describe, expect, it } from 'vitest';
import { createCrowActorSource } from '../../../src/game-app/app/CrowActorSource';

describe('カラスを驚かせる車両・人物（§9.1）', () => {
  it('爆発していない車両・徒歩のプレイヤー・生きている歩行者から半径内の最寄りを返す', () => {
    const world = {
      vehicles: new Map([
        ['a', { x: 5, y: 0, exploded: true }],
        ['b', { x: 9, y: 0, exploded: false }],
      ]),
      players: new Map([
        ['p', { x: 2, y: 0, alive: true, vehicleId: 'b' }],
        ['q', { x: 0, y: 7, alive: true, vehicleId: null }],
      ]),
      npcManager: {
        pedestrians: [
          { x: 0, y: -1, alive: false },
          { x: -11, y: 0, alive: true },
        ],
      },
    };
    const src = createCrowActorSource(() => world);
    const out = { x: 0, y: 0 };
    expect(src.findNearest(0, 0, 12, out)).toBe(true);
    expect(out).toEqual({ x: 0, y: 7 });
    expect(src.findNearest(0, 0, 6, out)).toBe(false);
    expect(createCrowActorSource(() => null).findNearest(0, 0, 12, out)).toBe(false);
  });
});

describe('驚く相手の位置の集め直し', () => {
  it('人数が多くても全員を調べ、同じ距離なら後の人を選ぶ。位置は refresh した時点のもの', () => {
    const pedestrians = Array.from({ length: 600 }, (_, i) => ({ x: i * 10, y: 0, alive: true }));
    const src = createCrowActorSource(() => ({ vehicles: new Map(), players: new Map(), npcManager: { pedestrians } }));
    const out = { x: 0, y: 0 };
    src.refresh();
    expect(src.findNearest(5985, 0, 5, out)).toBe(true);
    expect(out).toEqual({ x: 5990, y: 0 });
    pedestrians[599].x = -100;
    expect(src.findNearest(5990, 0, 5, out)).toBe(true);
    src.refresh();
    expect(src.findNearest(5990, 0, 5, out)).toBe(false);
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
