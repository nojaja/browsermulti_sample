import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../../src/domain/math/prng';
import { BIRD_APPEAR_STAGGER, isBirdActive } from '../../../src/domain/vfx/birdSchedule';
import {
  type CrowRoost,
  type CrowThreat,
  createCrowFlocks,
  hideCrowFlocks,
  updateCrowFlock,
  wakeCrowFlocks,
} from '../../../src/domain/vfx/crows';
import { CrowFlockRenderer } from '../../../src/game-app/engine/world/CrowFlockRenderer';

const ROOSTS: CrowRoost[] = [
  { x: 0, y: 0, z: 0, groundZ: 0 },
  { x: 200, y: 0, z: 0, groundZ: 0 },
];

/**
 * 誰もいない探索
 * @returns 常に false
 */
const nobody = (): boolean => false;

describe('鳥の時間帯（visual_update_daytime_tokyo_spec §9.1・§9.5）', () => {
  // カラスは午前（5〜12 時）だけ、ハトは昼〜夕方（12〜18 時）だけ
  it.each([
    ['crow', 4.9, false],
    ['crow', 5, true],
    ['crow', 8, true],
    ['crow', 11.99, true],
    ['crow', 12, false],
    ['crow', 20, false],
    ['pigeon', 11.99, false],
    ['pigeon', 12, true],
    ['pigeon', 15, true],
    ['pigeon', 17.99, true],
    ['pigeon', 18, false],
    ['pigeon', 3, false],
  ] as const)('%s は %s 時 → %s', (species, h, want) => {
    expect(isBirdActive(species, h)).toBe(want);
  });

  it('開始時間「なし」（昼固定 = null）は 12 時とみなし、カラスは出ずハトが出る', () => {
    expect(isBirdActive('crow', null)).toBe(false);
    expect(isBirdActive('pigeon', null)).toBe(true);
  });
});

describe('カラスの時間帯の切り替え（§9.1）', () => {
  it('時間外になると、止まっている群れは誰も近づかなくても飛び去り、画面外の群れは再出現しない', () => {
    const flocks = createCrowFlocks(ROOSTS, 1);
    const rand = mulberry32(3);
    const scratch: CrowThreat = { x: 0, y: 0 };
    const f = flocks[0];
    updateCrowFlock(f, ROOSTS, nobody, 0.1, rand, scratch, false);
    expect(f.state).toBe('flying');
    expect(Math.hypot(f.dirX, f.dirY)).toBeCloseTo(1, 9);
    for (let i = 0; i < 400; i++) updateCrowFlock(f, ROOSTS, nobody, 0.25, rand, scratch, false);
    expect(f.state).toBe('away');
    // 時間外のままなら何分経っても戻らない
    for (let i = 0; i < 2000; i++) updateCrowFlock(f, ROOSTS, nobody, 0.25, rand, scratch, false);
    expect(f.state).toBe('away');
  });

  it('時間外で始まった群れは最初から画面外にし、時間に入ると 0〜3 秒ずつずらして現れる', () => {
    const flocks = createCrowFlocks(ROOSTS, 1);
    hideCrowFlocks(flocks);
    expect(flocks.every((f) => f.state === 'away')).toBe(true);
    wakeCrowFlocks(flocks, mulberry32(5));
    for (const f of flocks) {
      expect(f.respawnTimer).toBeGreaterThanOrEqual(0);
      expect(f.respawnTimer).toBeLessThanOrEqual(BIRD_APPEAR_STAGGER);
    }
    const rand = mulberry32(3);
    const scratch: CrowThreat = { x: 0, y: 0 };
    for (let i = 0; i < 20; i++) for (const f of flocks) updateCrowFlock(f, ROOSTS, nobody, 0.25, rand, scratch, true);
    expect(flocks.every((f) => f.state === 'perched')).toBe(true);
  });
});

describe('カラスの描画器の時間帯（§9.1）', () => {
  it('時間外で始まると何も描かず、時間に入ると現れ、時間外になると飛び去って消える', () => {
    const r = new CrowFlockRenderer(ROOSTS, 1);
    const src = {
      /**
       * 脅威は無い
       * @returns false
       */
      findNearest: (): boolean => false,
    };
    r.update(0.05, src, false);
    expect(r.birdMesh.count).toBe(0);
    for (let i = 0; i < 100; i++) r.update(0.05, src, true);
    expect(r.birdMesh.count).toBeGreaterThan(0);
    for (let i = 0; i < 400; i++) r.update(0.05, src, false);
    expect(r.birdMesh.count).toBe(0);
    r.dispose();
  });
});
