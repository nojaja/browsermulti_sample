import { describe, expect, it } from 'vitest';
import { SnapshotInterpolator } from '../../../src/game-app/net/SnapshotInterpolator';
import { entity } from '../../helpers/app/snapshotEntity';

describe('描画スナップショットの履歴補間', () => {
  it('中間の2フレーム間で位置・標高・速度を補間し、新規と消滅を区別する', () => {
    const interpolator = new SnapshotInterpolator();
    expect(interpolator.sample(0)).toEqual([]);
    const first = entity({ numericId: 1, kind: 0, x: -8, y: 18 });
    const prior = { ...first, x: 10, y: 21, z: 2, vx: -4, vy: 6 };
    const next = { ...prior, x: 30, y: 13, z: 6, angle: 0.75, vx: 8, vy: -2, flags: 17 };
    const arriving = entity({ numericId: 3, kind: 3, x: 70 });
    interpolator.pushSnapshot(100, [first]);
    interpolator.pushSnapshot(200, [prior, entity({ numericId: 2, kind: 3 })]);
    interpolator.pushSnapshot(300, [next, arriving]);
    expect(interpolator.sample(180)).toEqual([first]);
    expect(interpolator.sample(305)).toEqual([
      { ...next, x: 15, y: 19, z: 3, angle: expect.closeTo(0.45, 8), vx: -1, vy: 4 },
      arriving,
    ]);
    expect(interpolator.sample(380)).toEqual([next, arriving]);
    expect(interpolator.sample(999)).toEqual([next, arriving]);
  });

  it('遅延0の履歴に最大20件を保持し、古い時刻を先頭に丸める', () => {
    const interpolator = new SnapshotInterpolator(0);
    for (let i = 0; i < 22; i++) interpolator.pushSnapshot(i * 10, [entity({ numericId: 1, kind: 0, x: i })]);
    expect(interpolator.sample(-100)[0].x).toBe(2);
    expect(interpolator.sample(25)[0].x).toBeCloseTo(2.5);
    expect(interpolator.sample(215)[0].x).toBe(21);
  });

  it('最新時刻以降は最新スナップショットの受信オブジェクトをそのまま返す', () => {
    const interpolator = new SnapshotInterpolator(0);
    const older = entity({ numericId: 1, kind: 0, x: 0.1, angle: 0.3 });
    const latest = entity({ numericId: 1, kind: 0, x: 0.3, angle: 2.9 });
    interpolator.pushSnapshot(100, [older]);
    interpolator.pushSnapshot(200, [latest]);
    expect(interpolator.sample(200)[0]).toBe(latest);
    expect(interpolator.sample(250)[0]).toBe(latest);
  });

  it('描画時刻が中間フレームと一致するときはそのフレームまでの区間を使う', () => {
    const interpolator = new SnapshotInterpolator(0);
    const onlyMiddle = entity({ numericId: 2, kind: 3 });
    const onlyLast = entity({ numericId: 3, kind: 3 });
    interpolator.pushSnapshot(100, [entity({ numericId: 1, kind: 0 })]);
    interpolator.pushSnapshot(200, [onlyMiddle]);
    interpolator.pushSnapshot(300, [onlyLast]);
    expect(interpolator.sample(200)).toEqual([onlyMiddle]);
  });

  it('clear で履歴を空にすると何も返さない', () => {
    const interpolator = new SnapshotInterpolator(0);
    interpolator.pushSnapshot(100, [entity({ numericId: 1, kind: 0 })]);
    interpolator.clear();
    expect(interpolator.sample(100)).toEqual([]);
  });

  it('巻き戻し後に同じIDの並びが変わっても新しい履歴だけをIDごとに補間する', () => {
    const interpolator = new SnapshotInterpolator(0);
    const a = entity({ numericId: 1, kind: 0, x: 10 });
    const b = entity({ numericId: 2, kind: 0, x: 80 });
    interpolator.pushSnapshot(900, [{ ...a, x: 500 }]);
    interpolator.clear();
    interpolator.pushSnapshot(100, [a, b]);
    interpolator.pushSnapshot(200, [{ ...b, x: 60 }, { ...a, x: 20 }]);
    expect(interpolator.sample(150).map(({ numericId, x }) => [numericId, x])).toEqual([
      [2, 70],
      [1, 15],
    ]);
  });
});
