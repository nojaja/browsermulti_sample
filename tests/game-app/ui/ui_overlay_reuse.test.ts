// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FloatingScorePool } from '../../../src/game-app/ui/FloatingScorePool';
import { MatchTimerHud } from '../../../src/game-app/ui/MatchTimerHud';
import { computeOrbitArrowPositions } from '../../../src/game-app/ui/RadarIndicator';
import { PlayerPointerOverlay, type ScreenPointer } from '../../../src/game-app/ui/ScreenPointer';
import { WorldHudRenderer } from '../../../src/game-app/ui/WorldHudRenderer';

const POINTER: ScreenPointer = { mode: 'edge', x: 100, y: 200, angleRad: 0, blend: 1 };

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * 要素のスタイルへの書き込みを、項目名で記録する
 * @param el 要素
 * @returns 書き込んだ項目名（あとから増える）
 */
function recordStyleWrites(el: HTMLElement): string[] {
  const writes: string[] = [];
  const style = new Proxy({ display: el.style.display } as Record<string, string>, {
    set: vi.fn((target: Record<string, string>, key: string, value: string) => {
      writes.push(key);
      target[key] = value;
      return true;
    }),
  });
  Object.defineProperty(el, 'style', { value: style });
  return writes;
}

describe('画面の矢印の要素の使い回し', () => {
  it('毎フレーム書くのは位置だけで、表示・色は変わったときだけ書く', () => {
    const root = document.createElement('div');
    const overlay = new PlayerPointerOverlay(root, 1);
    const [arrow, outline] = [...root.children] as HTMLElement[];
    const [arrowWrites, outlineWrites] = [arrow, outline].map(recordStyleWrites);
    /**
     * 1 フレーム分を書く
     * @param color 色（省略時は何も出さない）
     */
    const frame = (color?: string): void => {
      overlay.begin();
      if (color) overlay.push(color, POINTER);
      if (color) overlay.pushOutline(color, POINTER);
      overlay.end();
    };
    frame();
    expect([arrowWrites, outlineWrites]).toEqual([[], []]);
    frame('#ff0000');
    frame('#ff0000');
    frame('#00ff00');
    const expected = ['transform', 'color', 'display', 'transform', 'transform', 'color'];
    expect([arrowWrites, outlineWrites]).toEqual([expected, expected]);
    frame();
    frame();
    expect([arrowWrites, outlineWrites]).toEqual([
      [...expected, 'display'],
      [...expected, 'display'],
    ]);
  });

  it('目的地の矢印の図形は閉じた SVG 1 つにする', () => {
    const root = document.createElement('div');
    const html: string[] = [];
    vi.spyOn(HTMLDivElement.prototype, 'innerHTML', 'set').mockImplementation((value: string) => {
      html.push(value);
    });
    try {
      new PlayerPointerOverlay(root, 1).dispose();
    } finally {
      vi.restoreAllMocks();
    }
    expect(html).toHaveLength(1);
    expect(html[0]).toMatch(/^<svg [^>]*><polygon [^>]*\/><\/svg>$/);
  });
});

describe('残り時間の節目', () => {
  it.each([50, 60])('残り %i 秒から始めたら、時間の表示が途切れた後も過ぎた節目では出し直さない', (start) => {
    const hud = new MatchTimerHud([60, 30], 2);
    hud.update(start, 1);
    hud.update(null, 0);
    hud.update(start - 1, 0);
    expect(hud.isVisible()).toBe(false);
    hud.update(30, 0);
    expect(hud.isVisible()).toBe(true);
  });
});

describe('端末と位置に合わせた矢印', () => {
  it('画面端へ移動中の矢印は、自機が原点に居なくても公転の位置から動かす', () => {
    const ind = { id: 'p2', angleRad: 0, distanceMeters: 20, colorHex: '#fff', isTagTarget: false };
    const [ring, half] = [undefined, 0.5].map(
      (edgeBlend) =>
        computeOrbitArrowPositions(100, 40, false, [{ ...ind, edgeWorldX: 120, edgeWorldY: 60, edgeBlend }])[0],
    );
    expect(ring.worldY).toBeCloseTo(40, 9);
    expect(half.worldX).toBeCloseTo((ring.worldX + 120) / 2, 9);
    expect(half.worldY).toBeCloseTo(50, 9);
  });

  it('タッチ端末では目的地の矢印も 2 倍にする', () => {
    vi.stubGlobal('navigator', { ...navigator, maxTouchPoints: 5 });
    const renderer = new WorldHudRenderer();
    const mesh = renderer.group.children.filter((c): c is THREE.Mesh => c instanceof THREE.Mesh)[8];
    const arrow = {
      id: 'd',
      worldX: 3,
      worldY: 4,
      angleRad: 0,
      colorHex: '#ff8800',
      alpha: 1,
      scale: 0.5,
      distanceMeters: 9,
      isTagTarget: false,
    };
    renderer.sync(new FloatingScorePool(), [], [], 1, null, arrow);
    expect(mesh.scale.x).toBeCloseTo(0.5 * 2 * 1.15, 9);
  });
});

describe('得点表示のテクスチャ', () => {
  /**
   * 得点を 1 つずつ出しては消す
   * @param renderer 描画
   * @param amounts 得点の列
   * @returns 使ったテクスチャ（得点の順）
   */
  function show(renderer: WorldHudRenderer, amounts: number[]): THREE.Texture[] {
    return amounts.map((amount) => {
      const pool = new FloatingScorePool();
      pool.spawn(0, 0, 0, amount, 'minor_hit');
      renderer.sync(pool, [], []);
      const sprite = renderer.group.children.find((c): c is THREE.Sprite => c instanceof THREE.Sprite && c.visible);
      return sprite?.material.map as THREE.Texture;
    });
  }

  it('得点ごとに作って使い回し、材質の作り直しは最初にテクスチャを付けるときだけにする', () => {
    const renderer = new WorldHudRenderer();
    const [first] = show(renderer, [10]);
    const sprite = renderer.group.children.find((c): c is THREE.Sprite => c instanceof THREE.Sprite && c.visible);
    const version = sprite?.material.version ?? 0;
    expect(version).toBeGreaterThan(0);
    const [other, again] = show(renderer, [20, 10]);
    expect(other).not.toBe(first);
    expect(again).toBe(first);
    expect(sprite?.material.version).toBe(version);
  });

  it('64 種類を超えたら、表示していない古いものから GPU ごと解放する', () => {
    const renderer = new WorldHudRenderer();
    const textures = show(
      renderer,
      Array.from({ length: 64 }, (_, i) => i + 1),
    );
    const disposed: THREE.Texture[] = [];
    for (const tex of textures) tex.addEventListener('dispose', () => disposed.push(tex));
    expect(show(renderer, [64])).toEqual([textures[63]]);
    expect(disposed).toEqual([]);

    // 最も古い 1 点を表示したまま、新しい得点を足す
    const pool = new FloatingScorePool();
    pool.spawn(0, 0, 0, 1, 'minor_hit');
    pool.spawn(0, 0, 0, 1000, 'minor_hit');
    renderer.sync(pool, [], []);
    expect(disposed).toEqual([textures[1]]);
    // 消えた次のフレームからは、その 1 点も解放の対象になる
    renderer.sync(new FloatingScorePool(), [], []);
    show(renderer, [1001]);
    expect(disposed).toEqual([textures[1], textures[0]]);
    expect(show(renderer, [1])[0]).not.toBe(textures[0]);
  });
});
