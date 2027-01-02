import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { type CeilingWorld, sampleCeilings, travelHeading } from '../../../src/game-app/app/CeilingLookahead';

/** 平らな地面で建物の無いワールド */
const OPEN: CeilingWorld = {
  getGroundElevationAt: vi.fn(() => 0),
  isInsideBuilding: vi.fn(() => false),
};
const HEAD = new THREE.Vector3(0, 0.8, 0);
const CAMERA_Y = 50;

/**
 * 東の道の上に架かる床版
 * @param x 手前の縁の X [m]
 * @param width 道に沿った幅 [m]
 * @param z 高さ [m]
 * @returns ワールドのグループ
 */
function deckAt(x: number, width: number, z = 8): THREE.Group {
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 1, 60));
  deck.position.set(x + width / 2, z, 0);
  const group = new THREE.Group();
  group.add(deck);
  group.updateMatrixWorld(true);
  return group;
}

/**
 * 1 つの向きで天井に覆われている点の、自機からの距離
 * @param group ワールドのグループ
 * @param options 自機の状態
 * @param options.heading 進行方向 [rad]
 * @param options.lane 向き（0 = 前、1 = 左、2 = 右）
 * @param options.world ワールドの参照
 * @param options.head 自機の頭
 * @returns 距離 [m]
 */
function coveredAt(group: THREE.Group, { heading = 0, lane = 0, world = OPEN, head = HEAD } = {}): number[] {
  const { covered } = sampleCeilings(head, heading, CAMERA_Y, world, group);
  return covered.flatMap((isCovered, i) => (isCovered && i % 3 === lane ? [(Math.floor(i / 3) + 1) * 4] : []));
}

describe('進行方向の天井の先読み', () => {
  it.each([
    [10, [12, 16, 20]],
    [30, [32, 36, 40]],
    [41, []],
  ])('%f m 先から床版があるとき、覆われている点だけを 40m 先まで拾う', (x, expected) => {
    expect(coveredAt(deckAt(x, 11))).toEqual(expected);
  });

  it.each([
    ['前', 0, 0],
    ['左', Math.PI / 2, 1],
    ['右', -Math.PI / 2, 2],
    ['後ろ', Math.PI, -1],
  ])('床版が進行方向の%sにあるとき、その向きだけが覆われる', (_side, heading, expected) => {
    // 床版は東にあるので、進行方向を変えて前・左右・後ろに見立てる
    const near = deckAt(30, 11);
    near.children[0].scale.z = 0.2;
    near.updateMatrixWorld(true);
    for (const lane of [0, 1, 2]) {
      expect(coveredAt(near, { heading, lane })).toEqual(lane === expected ? [32, 36, 40] : []);
    }
  });

  it('信号機や街灯の腕のような細い物、カメラより上の物は天井とみなさない', () => {
    expect(coveredAt(deckAt(11.8, 0.4))).toEqual([]);
    expect(coveredAt(deckAt(10, 10, 60))).toEqual([]);
  });

  it('床版の上を走っているときは、足元の床版を天井とみなさず、床版の高さを路面とする', () => {
    const onDeck = { ...OPEN, getGroundElevationAt: vi.fn((_x: number, _y: number, z = 0) => (z > 5 ? 8.5 : 0)) };
    const deck = deckAt(-5, 60);
    const head = new THREE.Vector3(0, 9.3, 0);
    expect(coveredAt(deck, { world: onDeck, head })).toEqual([]);
    expect(sampleCeilings(head, 0, CAMERA_Y, onDeck, deck).floors.every((y) => y === 9.3)).toBe(true);
    expect(coveredAt(deck, { world: onDeck })).toHaveLength(10);
  });

  it('高い床版の上では、端の外にある低い床版を天井とみなさない（路面が途切れたら、その先は調べない）', () => {
    // 自機は高さ 20m の床版（東へ 10m まで）の上。その外には、地上から見れば天井になる高さ 10m の床版がある
    const onHighDeck = {
      ...OPEN,
      getGroundElevationAt: vi.fn((x: number, _y: number, z = 0) => (x <= 10 && z > 15 ? 20 : 0)),
    };
    const head = new THREE.Vector3(0, 20.8, 0);
    const low = deckAt(12, 28, 10);
    expect(coveredAt(low, { world: onHighDeck, head })).toEqual([]);
    // 地上から同じ向きを見れば天井になる
    expect(coveredAt(low)).not.toEqual([]);
  });

  it.each(['foliage', 'solid', 'ground'])('森や街路樹の樹冠・建物・地面（%s）は、道を覆う天井とみなさない', (kind) => {
    const group = deckAt(10, 20);
    expect(coveredAt(group)).not.toEqual([]);
    group.children[0].userData.seeThroughKind = kind;
    expect(coveredAt(group)).toEqual([]);
  });

  it('下り坂では路面を追い、その先の低い床版も天井とみなす', () => {
    const ramp = { ...OPEN, getGroundElevationAt: vi.fn((x: number) => Math.max(0, 6 - x / 4)) };
    expect(coveredAt(deckAt(27, 11), { world: ramp, head: new THREE.Vector3(0, 6.8, 0) })).toEqual([28, 32, 36]);
  });

  it('建物に突き当たる先は調べず、手前の路面の高さを続ける', () => {
    const slope = {
      getGroundElevationAt: vi.fn((x: number) => x / 4),
      isInsideBuilding: vi.fn((x: number) => x > 9),
    };
    expect(coveredAt(deckAt(10, 20, 20), { world: slope })).toEqual([]);
    const { floors } = sampleCeilings(HEAD, 0, CAMERA_Y, slope, new THREE.Group());
    expect(floors.filter((_, i) => i % 3 === 0).slice(0, 4)).toEqual([1.8, 2.8, 2.8, 2.8]);
  });

  it('動いていれば移動の向き、止まっていれば体の向きを進行方向とする', () => {
    expect(travelHeading({ vx: 0, vy: 3, angle: 1 })).toBeCloseTo(Math.PI / 2, 9);
    expect(travelHeading({ vx: 0.1, vy: 0, angle: 1 })).toBe(1);
  });
});
