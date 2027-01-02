import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  BaseCameraController,
  CAMERA_TILT_RAD,
  computeCameraPose,
  SPAWN_ZOOM_DURATION_SEC,
  SPAWN_ZOOM_WIDE_HEIGHT,
} from '../../src/shared/BaseCameraController';

/** 補間が終わりきる長い経過時間 [s] */
const SETTLE = 1000;
/** 徒歩・乗車の基準の高さ [m] */
const ON_FOOT = 20.8 / 1.5;
const IN_CAR = 36 / 1.5;

/** 寄りを始めるマップの中心 */
const ORIGIN = { x: 0, y: 0, z: 0 };

/** 追従対象の状態（省略した項目は、原点に立つ歩行者） */
interface Target {
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  car?: boolean;
  panX?: number;
  panY?: number;
  dead?: boolean;
  z?: number;
  air?: number;
}

let cam: BaseCameraController;
beforeEach(() => {
  cam = new BaseCameraController(1.5, 'classic');
});

/**
 * カメラを進める
 * @param t 追従対象
 * @param dt 経過時間
 */
function step(t: Target = {}, dt = SETTLE): void {
  const { x = 0, y = 0, vx = 0, vy = 0, car = false } = t;
  cam.update(x, y, vx, vy, car, dt, t.panX, t.panY, t.dead, t.z, t.air);
}

/**
 * 補間中の注視点と高さ
 * @returns [X, Y, 高さ]
 */
const view = () => [cam.getCenterX(), cam.getCenterY(), cam.getHeight()];

/**
 * 値の並びがほぼ等しいことを確かめる
 * @param actual 値
 * @param expected 期待値
 */
function expectClose(actual: number[], expected: number[]): void {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((v, i) => {
    expect(v).toBeCloseTo(expected[i], 9);
  });
}

describe('カメラの姿勢', () => {
  it('真上のモードは 1.5m 南から、航空写真のモードは 15° 傾けて注視点を見る', () => {
    const lookAt = { x: 3, y: 7, z: 5 };
    expect(computeCameraPose('classic', 3, 5, 20, 7)).toEqual({ position: { x: 3, y: 27, z: 6.5 }, lookAt });
    const { position, lookAt: at } = computeCameraPose('aerial', 3, 5, 20, 7);
    expect(at).toEqual(lookAt);
    expectClose(
      [position.x, position.y, position.z],
      [3, 7 + 20 * Math.cos(CAMERA_TILT_RAD), 5 + 20 * Math.sin(CAMERA_TILT_RAD)],
    );
    expect(computeCameraPose('classic', 0, 0, 20).lookAt.y).toBe(0);
  });
});

describe('追従の目標', () => {
  it.each<{ name: string; target: Target; goal: number[] }>([
    { name: '徒歩で止まっている', target: { x: 5, y: 6 }, goal: [5, 6, ON_FOOT] },
    { name: '乗車して止まっている', target: { x: 5, y: 6, car: true }, goal: [5, 6, IN_CAR] },
    { name: '徒歩は 0.15 秒先を見る', target: { vx: 6, vy: -8 }, goal: [0.9, -1.2, ON_FOOT + 7.2] },
    { name: '乗車中は 0.45 秒先を見る', target: { vx: 6, vy: -8, car: true }, goal: [2.7, -3.6, IN_CAR + 9] },
    { name: '手動のずらし', target: { x: 1, y: 2, panX: 10, panY: -20 }, goal: [11, -18, ON_FOOT] },
    { name: '空中では高さの 0.45 倍だけ引く', target: { air: 2 }, goal: [0, 0, ON_FOOT + 0.9] },
    { name: '地面より下の高さは引く量に数えない', target: { air: -2 }, goal: [0, 0, ON_FOOT] },
    { name: '引くのは 64m まで', target: { vx: 100, car: true }, goal: [45, 0, 64] },
    {
      name: '倒れて止まると寄り、先読みも手動のずらしもしない',
      target: { x: 5, y: 6, vx: 0.5, panX: 9, panY: 9, air: 0.1, dead: true },
      goal: [5, 6, 14],
    },
    {
      name: '倒れても速く飛ばされている間は、少しだけ先を見る',
      target: { vx: 6, vy: -8, dead: true, car: true },
      goal: [0.3, -0.4, IN_CAR + 9],
    },
    { name: '倒れて真上へ飛ばされている間も寄らない', target: { air: 0.2, dead: true }, goal: [0, 0, ON_FOOT + 0.09] },
  ])('$name', ({ target, goal }) => {
    step(target);
    expectClose(view(), goal);
  });

  it('基礎ズームは基準の高さだけに掛かり、引いたときの上限は標準との差の分だけ上がる', () => {
    cam.setBaseZoom(2);
    step({ vx: 10 });
    expect(cam.getHeight()).toBeCloseTo(ON_FOOT / 2 + 7.2, 9);
    cam.setBaseZoom(0.1);
    step({ vx: 100, car: true });
    expect(cam.getHeight()).toBeCloseTo(64 + IN_CAR * 10 - 36, 9);
  });
});

describe('追従の補間', () => {
  it.each<{ name: string; target: Target; follow: number; zoom: number }>([
    { name: '生きている間', target: { x: 10, y: 20, z: 3 }, follow: 8, zoom: 4 },
    { name: '倒れて止まっている間', target: { x: 10, y: 20, z: 3, dead: true }, follow: 8, zoom: 4 },
    { name: '倒れて飛ばされている間', target: { x: 10, y: 20, z: 3, air: 2, dead: true }, follow: 5.5, zoom: 3.2 },
    { name: '空中にいる間', target: { x: 10, y: 20, z: 3, air: 2 }, follow: 8, zoom: 4 },
  ])('$name', ({ target, follow, zoom }) => {
    step(target);
    const goal = cam.getHeight();
    cam = new BaseCameraController(1.5, 'classic');
    // 注視点の高さは最初の 1 回だけ、補間せずに合わせる
    step({ z: 1 }, 0);
    expectClose([...view(), cam.camera.position.y], [0, 0, 32, 33]);
    step(target, 0.1);
    const near = 1 - Math.exp(-follow * 0.1);
    const height = 32 + (goal - 32) * (1 - Math.exp(-zoom * 0.1));
    expectClose([...view(), cam.camera.position.y], [10 * near, 20 * near, height, 1 + 2 * near + height]);
  });

  it('スポーン時は広域表示から 2 段で寄り、2 段目で通常の画角になる', () => {
    cam.startSpawnZoom(ORIGIN);
    expect(cam.getHeight()).toBe(SPAWN_ZOOM_WIDE_HEIGHT);
    const dt = 1 / 60;
    const frames = Math.ceil(SPAWN_ZOOM_DURATION_SEC / dt) + 1;
    const heights = Array.from({ length: frames }, () => {
      step({}, dt);
      return cam.getHeight();
    });
    // 止まっている高さ（2 フレーム続けて同じ）を順に並べる
    const held = heights.filter((h, i) => i > 0 && Math.abs(h - heights[i - 1]) < 1e-9);
    const stages = held.filter((h, i) => i === 0 || Math.abs(h - held[i - 1]) > 1e-6);
    const ratio = (ON_FOOT / SPAWN_ZOOM_WIDE_HEIGHT) ** (1 / 2);
    expectClose(stages.slice(0, 2), [SPAWN_ZOOM_WIDE_HEIGHT, SPAWN_ZOOM_WIDE_HEIGHT * ratio]);
    expect(heights.every((h, i) => i === 0 || h <= heights[i - 1] + 1e-9)).toBe(true);
    expect(cam.getHeight()).toBeCloseTo(ON_FOOT, 9);
  });

  it('寄っている途中で乗車したら乗車の画角へ寄り、倒れたら寄りをやめる', () => {
    cam.startSpawnZoom(ORIGIN);
    step({ car: true }, SPAWN_ZOOM_DURATION_SEC);
    expect(cam.getHeight()).toBeCloseTo(IN_CAR, 9);
    cam.startSpawnZoom(ORIGIN);
    step({ dead: true }, 0.1);
    expect(cam.getHeight()).toBeCloseTo(14 + (SPAWN_ZOOM_WIDE_HEIGHT - 14) * Math.exp(-0.4), 9);
  });

  it('マップの中心の上から始め、1 段目で自分の真上へ移り、2 段目はまっすぐ寄る', () => {
    const me = { x: 30, y: 40, z: 2 };
    cam.startSpawnZoom({ x: 700, y: 600, z: 9 });
    expect(view()).toEqual([700, 600, SPAWN_ZOOM_WIDE_HEIGHT]);
    expect(cam.isSpawnZooming()).toBe(true);
    const stage = SPAWN_ZOOM_DURATION_SEC / 2;
    step(me, 0.01);
    expectClose([...view(), cam.camera.position.y], [700, 600, SPAWN_ZOOM_WIDE_HEIGHT, SPAWN_ZOOM_WIDE_HEIGHT + 9]);
    step(me, stage - 0.15);
    expect(cam.getCenterX()).toBeGreaterThan(30);
    expect(cam.getCenterX()).toBeLessThan(700);
    step(me, 0.15);
    expectClose(view().slice(0, 2), [30, 40]);
    expect(cam.camera.position.y - cam.getHeight()).toBeCloseTo(2, 9);
    expect(cam.isSpawnZooming()).toBe(true);
    step(me, stage);
    expectClose(view(), [30, 40, ON_FOOT]);
    expect(cam.isSpawnZooming()).toBe(false);
  });

  it('スピード感のぼかしは、寄る速さに合わせて各段の中間が最も強く、止まっている間は掛けない', () => {
    expect(cam.getSpawnZoomBlur()).toBe(0);
    cam.startSpawnZoom(ORIGIN);
    const dt = 1 / 100;
    const blur = Array.from({ length: Math.ceil(SPAWN_ZOOM_DURATION_SEC / dt) + 1 }, () => {
      step({}, dt);
      return cam.getSpawnZoomBlur();
    });
    const peaks = blur.filter((b, i) => i > 0 && b > 0.9 && b > blur[i - 1] && b >= (blur[i + 1] ?? 0));
    expect(peaks).toHaveLength(2);
    // 止まっている間（1 段につき 0.15 秒）
    expect(blur.slice(0, 14).every((b) => b === 0)).toBe(true);
    expect(blur.at(-1)).toBe(0);
    expect(Math.max(...blur)).toBeLessThanOrEqual(1);
  });

  it('ぼかしは 1 段の寄りの前半で強まり後半で弱まる（2 段目も同じ強さになる）', () => {
    cam.startSpawnZoom(ORIGIN);
    // 1 段は 0.15 秒止まってから 1.5 秒かけて寄る。進み具合 t に対して 4t(1 - t)
    const blurAt = [0.15 + 0.375, 0.375, 0.375, 0.375 + 0.15 + 0.75].map((dt) => {
      step({}, dt);
      return cam.getSpawnZoomBlur();
    });
    expectClose(blurAt, [0.75, 1, 0.75, 1]);
  });

  it('寄りは目で追えるように、急に動き出さず、速くなりすぎない', () => {
    const dt = 1 / 60;
    cam.startSpawnZoom(ORIGIN);
    let prev = cam.getHeight();
    let prevRate = 0;
    while (cam.isSpawnZooming()) {
      step({}, dt);
      const rate = Math.log(prev / cam.getHeight()) / dt;
      expect(rate).toBeLessThan(3);
      expect(Math.abs(rate - prevRate)).toBeLessThan(0.5);
      prev = cam.getHeight();
      prevRate = rate;
    }
  });

  it('スナップは注視点だけをすぐに移す', () => {
    cam.snapTo(100, -50);
    expect(view()).toEqual([100, -50, 32]);
  });

  it('HUD の倍率は高さ 32m を 1 とし、0.4 を下回らない', () => {
    expect(cam.getHudZoomScale()).toBe(1);
    step({ dead: true });
    expect(cam.getHudZoomScale()).toBeCloseTo(14 / 32, 9);
    cam.setBaseZoom(2);
    step();
    expect(cam.getHudZoomScale()).toBe(0.4);
  });
});

describe('画面の揺れ', () => {
  /**
   * 揺れによるカメラの位置のずれ（注視点は原点）
   * @returns [X, Z]
   */
  const offset = () => [cam.camera.position.x, cam.camera.position.z - 1.5];
  /**
   * 揺れの式から求めたずれ
   * @param elapsed 揺れを進めた合計時間
   * @param amplitude 今の振幅
   * @returns [X, Z]
   */
  const wave = (elapsed: number, amplitude: number) => [
    Math.sin(elapsed * 55 * 1.7) * amplitude,
    Math.cos(elapsed * 55 * 2.3) * amplitude,
  ];

  it('振幅は残り時間に比例して小さくなり、終われば止まる', () => {
    cam.triggerShake(2, 0.5);
    step({}, 0.1);
    expectClose(offset(), wave(0.1, 1.6));
    step({}, 0.2);
    expectClose(offset(), wave(0.3, 0.8));
    step({}, 0.3);
    expectClose(offset(), [0, 0]);
    step({}, 0.1);
    expect(offset()).toEqual([0, 0]);
  });

  it('揺れていない間は波を進めず、次の揺れは必ず同じ動きで始まる', () => {
    step({}, 0.3);
    cam.triggerShake(2, 0.5);
    step({}, 0.1);
    expectClose(offset(), wave(0.1, 1.6));
  });

  it('注視点は位置の半分だけ揺れる', () => {
    cam.triggerShake(2, 0.5);
    step({}, 0.1);
    const [x, z] = offset();
    const still = new THREE.PerspectiveCamera();
    still.up.set(0, 0, -1);
    still.position.copy(cam.camera.position);
    still.lookAt(x / 2, 0, z / 2);
    expect(cam.camera.quaternion.angleTo(still.quaternion)).toBeLessThan(1e-6);
  });

  it('今の揺れより弱い揺れは無視し、弱まった後なら置き換える', () => {
    cam.triggerShake(2, 0.5);
    step({}, 0.1);
    cam.triggerShake(1.5, 9);
    step({}, 0.1);
    expectClose(offset(), wave(0.2, 1.2));
    cam.triggerShake(1.3, 1);
    step({}, 0.1);
    expectClose(offset(), wave(0.3, 1.17));
  });

  it('ごく弱い揺れは始めず、長さ 0 の揺れは動かさない', () => {
    cam.triggerShake(0.001, 1);
    step({}, 0.1);
    expect(offset()).toEqual([0, 0]);
    cam.triggerShake(3, 0);
    step({}, 0.1);
    expect(offset()).toEqual([0, 0]);
  });
});

describe('投影とモード', () => {
  /**
   * 投影の設定
   * @returns [視野角, 縦横比, 近い面, 遠い面, 画面の上向き]
   */
  const projection = () => {
    const { fov, aspect, near, far, up } = cam.camera;
    return [fov, aspect, near, far, up.toArray()];
  };

  it('北を画面の上にし、書き換えられた投影を元に戻せる', () => {
    const initial = projection();
    expect(initial).toEqual([48, 1.5, 1, 400, [0, 0, -1]]);
    const matrix = cam.camera.projectionMatrix.clone();
    Object.assign(cam.camera, { fov: 90, near: 5, far: 10 });
    cam.camera.up.set(0, 1, 0);
    cam.camera.updateProjectionMatrix();
    cam.restoreProjection();
    expect(projection()).toEqual(initial);
    expect(cam.camera.projectionMatrix.equals(matrix)).toBe(true);
  });

  it('画面の大きさに合わせて縦横比を変える（0.5 を下回らない）', () => {
    const before = cam.camera.projectionMatrix.clone();
    cam.resize(800, 200);
    expect(cam.camera.aspect).toBe(4);
    expect(cam.camera.projectionMatrix.equals(before)).toBe(false);
    cam.resize(100, 1000);
    expect(cam.camera.aspect).toBe(0.5);
    cam.resize(300, 0);
    expect(cam.camera.aspect).toBe(300);
  });

  it('既定は航空写真のモードで、切り替えると次の更新から傾きが変わる', () => {
    expect(new BaseCameraController(1).getMode()).toBe('aerial');
    step();
    expect(cam.camera.position.z).toBeCloseTo(1.5, 9);
    cam.setMode('aerial');
    expect(cam.getMode()).toBe('aerial');
    step();
    expect(cam.camera.position.z).toBeCloseTo(ON_FOOT * Math.sin(CAMERA_TILT_RAD), 9);
  });
});
