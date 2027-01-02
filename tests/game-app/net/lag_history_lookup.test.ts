import { describe, expect, it } from 'vitest';
import { GameRandom } from '../../../src/game-app/game/GameRandom';
import { LagCompensationBuffer } from '../../../src/game-app/net/LagCompensation';

describe('ラグ補償の位置履歴', () => {
  it('どの時刻でも、前後の記録を直線で結んだ位置を返す', () => {
    const rng = new GameRandom(7);
    const buffer = new LagCompensationBuffer(100);
    const frames: Array<{ t: number; x: number; y: number }> = [];
    let t = 0;
    for (let i = 0; i < 20; i++) {
      t += 0.01 + rng.next();
      const f = { t, x: rng.next() * 100, y: rng.next() * 100 };
      frames.push(f);
      buffer.recordFrame(t, [{ id: 'a', x: f.x, y: f.y }]);
    }
    for (let i = 0; i < 19; i++) {
      for (const k of [0, 0.3, 1]) {
        const [a, b] = [frames[i], frames[i + 1]];
        const p = buffer.getPositionAt('a', a.t + (b.t - a.t) * k);
        expect(p?.x).toBeCloseTo(a.x + (b.x - a.x) * k, 8);
        expect(p?.y).toBeCloseTo(a.y + (b.y - a.y) * k, 8);
      }
    }
  });

  it('端の記録の時刻ちょうどでは端の記録だけを使い、途中で現れた・消えた対象は残っている側の位置にする', () => {
    const buffer = new LagCompensationBuffer(10);
    expect(buffer.getPositionAt('a', 0)).toBeNull();
    buffer.recordFrame(1, [{ id: 'new', x: 0, y: 0 }]);
    buffer.recordFrame(2, [{ id: 'a', x: 5, y: 6 }]);
    buffer.recordFrame(3, []);
    buffer.recordFrame(4, [{ id: 'b', x: 7, y: 8 }]);
    expect(buffer.getPositionAt('a', 1)).toBeNull();
    expect(buffer.getPositionAt('a', 1.5)).toEqual({ x: 5, y: 6 });
    expect(buffer.getPositionAt('a', 3)).toEqual({ x: 5, y: 6 });
    expect(buffer.getPositionAt('a', 3.5)).toBeNull();
    expect(buffer.getPositionAt('a', 4)).toBeNull();
    expect(buffer.getPositionAt('b', 4)).toEqual({ x: 7, y: 8 });
  });

  it('保持時間ちょうどの記録は残し、それより古い記録は捨てる', () => {
    const buffer = new LagCompensationBuffer(1);
    for (const t of [0, 1, 2]) buffer.recordFrame(t, [{ id: 'a', x: t, y: 0 }]);
    expect(buffer.getPositionAt('a', 0)?.x).toBe(1);
    buffer.recordFrame(3.5, [{ id: 'a', x: 9, y: 0 }]);
    expect(buffer.getPositionAt('a', 0)?.x).toBe(9);
  });
});
