import { describe, expect, it } from 'vitest';
import { moveWithSliding } from '../../../src/game-app/game/CharacterActor';

type Probe = { x: number; y: number; r: number; z: number };

/**
 * 問い合わせ座標を記録し、許可座標判定に従って進入可否を返す遮蔽判定を作る。
 * @param isFree 進入可能とみなす座標の判定
 * @returns 遮蔽判定関数と記録された問い合わせ一覧
 */
function recordingBlocker(isFree: (x: number, y: number) => boolean) {
  const probes: Probe[] = [];
  /**
   * 問い合わせを記録して遮蔽有無を返す。
   * @param x 問い合わせ X
   * @param y 問い合わせ Y
   * @param r 衝突半径
   * @param z 高さ
   * @returns 遮蔽されていれば true
   */
  function isPointBlocked(x: number, y: number, r: number, z: number): boolean {
    probes.push({ x, y, r, z });
    return !isFree(x, y);
  }
  return { probes, isPointBlocked };
}

/**
 * 2 点がほぼ一致するかを判定する。
 * @param ax 点 A の X
 * @param ay 点 A の Y
 * @param bx 点 B の X
 * @param by 点 B の Y
 * @returns 誤差 1e-9 以内なら true
 */
function near(ax: number, ay: number, bx: number, by: number): boolean {
  return Math.abs(ax - bx) < 1e-9 && Math.abs(ay - by) < 1e-9;
}

/** 仕様上の探索角度（度）: 15° 刻みで 15°〜105° */
const OFFSET_DEGREES = [15, 30, 45, 60, 75, 90, 105];

/**
 * 仕様どおりの探索点（+側, -側の順）を独立に計算する。
 * @param dx X 方向移動量
 * @param dy Y 方向移動量
 * @returns 探索順の座標一覧
 */
function expectedSlideProbes(dx: number, dy: number): Array<{ x: number; y: number }> {
  const dist = Math.hypot(dx, dy);
  const base = Math.atan2(dy, dx);
  const out: Array<{ x: number; y: number }> = [];
  for (const deg of OFFSET_DEGREES) {
    const off = (deg * Math.PI) / 180;
    const d = dist * Math.max(0.35, Math.cos(off));
    out.push({ x: Math.cos(base + off) * d, y: Math.sin(base + off) * d });
    out.push({ x: Math.cos(base - off) * d, y: Math.sin(base - off) * d });
  }
  return out;
}

/**
 * 指定の位置から動かし、動いた後の座標と移動有無を返す
 * @param x 現在 X
 * @param y 現在 Y
 * @param dx X 方向移動量
 * @param dy Y 方向移動量
 * @param r 衝突半径
 * @param z 高さ
 * @param isPointBlocked 遮蔽判定
 * @returns 動いた後の座標と移動有無
 */
function slideFrom(
  x: number,
  y: number,
  dx: number,
  dy: number,
  r: number,
  z: number,
  isPointBlocked: (x: number, y: number, r: number, z: number) => boolean,
) {
  const pos = { x, y };
  const moved = moveWithSliding(pos, dx, dy, r, z, isPointBlocked);
  return { ...pos, moved };
}

describe('moveWithSliding の壁ずり探索', () => {
  it('移動量が 1e-6 以下なら遮蔽判定を呼ばずに移動なしを返す', () => {
    for (const [dx, dy] of [
      [0, 0],
      [1e-6, 0],
    ]) {
      const { probes, isPointBlocked } = recordingBlocker(() => true);
      expect(slideFrom(3, 4, dx, dy, 0.4, 1, isPointBlocked)).toEqual({ x: 3, y: 4, moved: false });
      expect(probes).toHaveLength(0);
    }
  });

  it('目標が空いていればそのまま移動し、半径と高さを遮蔽判定へ渡す', () => {
    const { probes, isPointBlocked } = recordingBlocker(() => true);
    expect(slideFrom(1, 2, 0.5, -0.25, 0.4, 3, isPointBlocked)).toEqual({ x: 1.5, y: 1.75, moved: true });
    expect(probes).toEqual([{ x: 1.5, y: 1.75, r: 0.4, z: 3 }]);
  });

  it('全方向が塞がれていると 15° 刻みで左右交互に探索し、最後に軸ごとの移動を試す', () => {
    const { probes, isPointBlocked } = recordingBlocker(() => false);
    const res = slideFrom(0, 0, 0.6, 0.8, 0.4, 2, isPointBlocked);
    expect(res).toEqual({ x: 0, y: 0, moved: false });

    const expected = [{ x: 0.6, y: 0.8 }, ...expectedSlideProbes(0.6, 0.8), { x: 0.6, y: 0 }, { x: 0, y: 0.8 }];
    expect(probes).toHaveLength(expected.length);
    probes.forEach((p, i) => {
      expect(p.x).toBeCloseTo(expected[i].x, 9);
      expect(p.y).toBeCloseTo(expected[i].y, 9);
      expect(p.r).toBe(0.4);
      expect(p.z).toBe(2);
    });
  });

  it('+側の探索点が空いていればその点へ移動する', () => {
    const target = expectedSlideProbes(1, 0)[4];
    const { isPointBlocked } = recordingBlocker((x, y) => near(x, y, target.x, target.y));
    const res = slideFrom(0, 0, 1, 0, 0.4, 0, isPointBlocked);
    expect(res.moved).toBe(true);
    expect(res.x).toBeCloseTo(target.x, 9);
    expect(res.y).toBeCloseTo(target.y, 9);
  });

  it('-側の探索点だけが空いていればその点へ移動する', () => {
    const target = expectedSlideProbes(0, 1)[3];
    const { isPointBlocked } = recordingBlocker((x, y) => near(x, y, target.x, target.y));
    const res = slideFrom(0, 0, 0, 1, 0.4, 0, isPointBlocked);
    expect(res.moved).toBe(true);
    expect(res.x).toBeCloseTo(target.x, 9);
    expect(res.y).toBeCloseTo(target.y, 9);
  });

  it.each([
    { axis: 'X', openX: 10.75, openY: 5 },
    { axis: 'Y', openX: 10, openY: 5.5 },
  ])('探索点が全滅でも $axis 軸だけ進めるなら $axis 方向へ移動する', ({ openX, openY }) => {
    const { isPointBlocked } = recordingBlocker((x, y) => near(x, y, openX, openY));
    expect(slideFrom(10, 5, 0.75, 0.5, 0.4, 0, isPointBlocked)).toEqual({ x: openX, y: openY, moved: true });
  });

  it('移動量が 1e-6 以下の軸は軸フォールバックで移動扱いしない', () => {
    const cases: Array<[number, number]> = [
      [0, 1],
      [1, 0],
      [1e-6, 1],
      [1, 1e-6],
    ];
    for (const [dx, dy] of cases) {
      // 現在地と、1e-6 以下の軸だけ動かした点だけが空いている
      const { isPointBlocked } = recordingBlocker(
        (x, y) => near(x, y, 0, 0) || (Math.abs(dx) <= 1e-6 ? x === dx && y === 0 : x === 0 && y === dy),
      );
      expect(slideFrom(0, 0, dx, dy, 0.4, 0, isPointBlocked)).toEqual({ x: 0, y: 0, moved: false });
    }
  });
});
