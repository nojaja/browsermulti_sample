import { describe, expect, it } from 'vitest';
import { LagCompensationBuffer } from '../../../src/game-app/net/LagCompensation';

describe('ラグ補償の位置履歴', () => {
  it('最新から200 msちょうどの位置を保持し、その範囲外は端点の位置を返す', () => {
    const buffer = new LagCompensationBuffer();
    expect(buffer.getPositionAt('target', 0)).toBeNull();
    const sample = { id: 'target', x: 1, y: 2 };
    buffer.recordFrame(0, [sample]);
    sample.x = 99;
    buffer.recordFrame(0.2, [{ id: 'target', x: 5, y: 6 }]);
    expect(buffer.getPositionAt('target', -1)).toEqual({ x: 1, y: 2 });
    expect(buffer.getPositionAt('target', 0.2)).toEqual({ x: 5, y: 6 });
    buffer.recordFrame(0.25, [{ id: 'target', x: 8, y: 3 }]);
    expect(buffer.getPositionAt('target', 0)).toEqual({ x: 5, y: 6 });
    expect(buffer.getPositionAt('target', 1)).toEqual({ x: 8, y: 3 });
  });

  it('直近の隣接フレームを使い、出入りしたエンティティは取得可能な端点を返す', () => {
    const buffer = new LagCompensationBuffer(1);
    buffer.recordFrame(0, [{ id: 'moving', x: -3, y: 8 }]);
    buffer.recordFrame(0.25, [
      { id: 'moving', x: 2, y: 6 },
      { id: 'leaving', x: 1, y: 4 },
    ]);
    buffer.recordFrame(0.75, [
      { id: 'moving', x: 10, y: 2 },
      { id: 'entering', x: 20, y: 21 },
    ]);
    expect(buffer.getPositionAt('moving', 0.375)).toEqual({ x: 4, y: 5 });
    expect(buffer.getPositionAt('moving', 0.25)).toEqual({ x: 2, y: 6 });
    expect(buffer.getPositionAt('leaving', 0.5)).toEqual({ x: 1, y: 4 });
    expect(buffer.getPositionAt('entering', 0.5)).toEqual({ x: 20, y: 21 });
    expect(buffer.getPositionAt('leaving', 0.8)).toBeNull();
    expect(buffer.getPositionAt('entering', -1)).toBeNull();
    expect(buffer.getPositionAt('unknown', 0.5)).toBeNull();
  });

  it('時間が大きく進むと期限切れのフレームをまとめて破棄する', () => {
    const buffer = new LagCompensationBuffer(1);
    buffer.recordFrame(0, [{ id: 'target', x: 1, y: 2 }]);
    buffer.recordFrame(0.5, [{ id: 'target', x: 3, y: 4 }]);
    buffer.recordFrame(2, [{ id: 'target', x: 5, y: 6 }]);

    expect(buffer.getPositionAt('target', 0)).toEqual({ x: 5, y: 6 });
  });
});
