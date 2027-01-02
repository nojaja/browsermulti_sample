import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applySeeThroughToGroup,
  CEILING_LANE_STEPS,
  computeSeeThroughFade,
  computeSeeThroughView,
  createSeeThroughUniforms,
  type SeeThroughKind,
  updateSeeThroughUniforms,
} from '../../../src/map/shaders/SeeThroughShader';
import { compileShader } from '../../helpers/rendering/shaderHarness';

/** 自機の頭（原点に立つ） */
const HEAD = new THREE.Vector3(0, 0.8, 0);
const TILT = (15 * Math.PI) / 180;
/** 何でも抜ける場所にある床版の高さ [m] */
const DECK_Y = 10;

/**
 * 自機の南側から見下ろすゲームのカメラの位置
 * @param distance カメラと自機の距離 [m]
 * @returns 位置
 */
function cameraAt(distance: number): THREE.Vector3 {
  return new THREE.Vector3(0, distance * Math.cos(TILT), distance * Math.sin(TILT));
}

/**
 * 透かしの状態
 * @param occluded 自機が隠れているか
 * @param distance カメラと自機の距離 [m]
 * @param lane 天井のある向き（0 = 前、1 = 左、2 = 右。省略時は天井なし）
 * @param floorRise 先の路面が 1 点ごとに上がる高さ [m]
 * @returns ユニフォーム（補間は終わっている）
 */
function uniformsOf(occluded: boolean, distance = 30, lane = -1, floorRise = 0) {
  const uniforms = createSeeThroughUniforms();
  const camera = new THREE.PerspectiveCamera();
  camera.position.copy(cameraAt(distance));
  camera.updateMatrixWorld();
  const floors = Array.from({ length: CEILING_LANE_STEPS * 3 }, (_, i) => HEAD.y + floorRise * (Math.floor(i / 3) + 1));
  const covered = floors.map((_, i) => i % 3 === lane);
  // 北（画面の奥）へ進む
  const ceilings = { heading: -Math.PI / 2, floors, covered };
  updateSeeThroughUniforms(uniforms, { ...computeSeeThroughView(camera, HEAD), occluded, ceilings }, 1);
  return uniforms;
}

/**
 * 抜き量
 * @param kind 面の種類
 * @param at 位置（東・高さ・南 [m]）
 * @param uniforms 透かしの状態
 * @param distance カメラと自機の距離 [m]
 * @returns 抜き量 (0..1)
 */
function fadeAt(
  kind: SeeThroughKind,
  at: [number, number, number],
  uniforms = uniformsOf(true),
  distance = 30,
): number {
  return computeSeeThroughFade(kind, new THREE.Vector3(...at), cameraAt(distance), uniforms);
}

describe('透かす範囲（graphics_shadow_and_occlusion §2.3）', () => {
  it.each([15, 30, 64])('カメラが %i m のとき、坂道の地面はどの向きに上っていても消えない', (distance) => {
    const uniforms = uniformsOf(true, distance);
    for (const grade of [0.05, 0.15, 0.3, 0.6]) {
      for (let d = 1; d * grade < distance * 0.8 && d < 40; d++) {
        for (const [x, z] of [
          [0, d],
          [0, -d],
          [d, 0],
          [-d, 0],
          [d, d],
        ]) {
          expect(fadeAt('ground', [x, Math.hypot(x, z) * grade, z], uniforms, distance), `${grade} ${x},${z}`).toBe(0);
        }
      }
    }
  });

  it('奥や横の段差は、地面でも高架でも、自機から見上げる高さまで消えない', () => {
    for (const z of [-2, -4, -8]) {
      for (const y of [1, 2, 3, 4]) {
        for (const kind of ['ground', 'overhead', 'actor'] as const) expect(fadeAt(kind, [0, y, z])).toBe(0);
      }
      for (const y of [6, 9]) expect(fadeAt('ground', [0, y, z])).toBe(0);
    }
  });

  it.each([15, 30, 64])('カメラが %i m のとき、自機より奥と真横の建物は消えない', (distance) => {
    const uniforms = uniformsOf(true, distance);
    for (let y = 2; y < distance; y += 2) {
      for (const [x, z] of [
        [0, -2.5],
        [6, -2.5],
        [0, -12],
        [4, 0],
        [-4, 0],
        [6, -1],
      ]) {
        expect(fadeAt('solid', [x, y, z], uniforms, distance), `${x},${y},${z}`).toBe(0);
      }
    }
  });

  it('カメラと自機を結ぶ線の上にある建物・床版・地面は抜く。線の通らない高さと、頭より低い面は残す', () => {
    for (const kind of ['solid', 'overhead', 'ground'] as const) {
      for (const y of [3, 6, 12, 20])
        expect(fadeAt(kind, [0, y, (y - HEAD.y) * Math.tan(TILT)]), `${kind} ${y}`).toBe(1);
      expect(fadeAt(kind, [0, 0.7, 0])).toBe(0);
      expect(fadeAt(kind, [0, 3, 12])).toBe(0);
    }
  });

  it('自機が隠れていなければ、天井の無い所は何も抜かない', () => {
    const uniforms = uniformsOf(false);
    for (const kind of ['solid', 'overhead', 'ground', 'actor'] as const) {
      for (const y of [6, 20, 28]) expect(fadeAt(kind, [0, y, y * Math.tan(TILT)], uniforms)).toBe(0);
    }
  });

  it('手前の建物は自機の周りを隠す分だけを抜き、離れた建物は残す', () => {
    expect(fadeAt('solid', [0, 10, 5])).toBe(1);
    expect(fadeAt('solid', [0, 10, 22])).toBe(0);
    expect(fadeAt('solid', [25, 10, 5])).toBe(0);
  });

  it('頭上の床版とその上の車は自機の周りを丸く抜き、隣の車は残す', () => {
    for (const kind of ['overhead', 'actor'] as const) {
      expect(fadeAt(kind, [4, DECK_Y, -2])).toBe(1);
      expect(fadeAt(kind, [30, DECK_Y, 0])).toBe(0);
    }
    expect(fadeAt('actor', [0, 4.1, 1])).toBe(0);
  });
});

describe('前と左右の天井を抜く範囲（graphics_shadow_and_occlusion §2.3）', () => {
  // 進行方向は北なので、左は西・右は東
  const [FRONT, LEFT, RIGHT] = [0, 1, 2];
  const AT: Array<[number, number, number]> = [
    [0, DECK_Y, -24],
    [-24, DECK_Y, 0],
    [24, DECK_Y, 0],
  ];

  it.each([FRONT, LEFT, RIGHT])('天井のある向き %i だけ、道の幅で抜く', (lane) => {
    const uniforms = uniformsOf(false, 30, lane);
    for (const kind of ['overhead', 'actor'] as const) {
      expect(AT.map((at) => fadeAt(kind, at, uniforms))).toEqual([0, 1, 2].map((i) => Number(i === lane)));
    }
    const [x, y, z] = AT[lane];
    const beside: [number, number, number] = lane === FRONT ? [12, y, z] : [x, y, -12];
    expect(fadeAt('overhead', beside, uniforms)).toBe(0);
    expect(fadeAt('overhead', [0, DECK_Y, 24], uniforms)).toBe(0);
  });

  it('建物・地面と、路面から頭上 4m までの物は、天井があっても消えない', () => {
    const uniforms = uniformsOf(false, 30, FRONT);
    for (const kind of ['solid', 'ground'] as const) expect(fadeAt(kind, AT[FRONT], uniforms)).toBe(0);
    expect(fadeAt('overhead', [0, 4.5, -24], uniforms)).toBe(0);
    expect(fadeAt('actor', [0, 4.5, -24], uniforms)).toBe(0);
  });

  it('森では先に天井があっても帯状に抜かず、自機が隠れたときに周りを丸く抜く', () => {
    for (const lane of [FRONT, LEFT, RIGHT]) {
      const uniforms = uniformsOf(false, 30, lane);
      for (const at of AT) expect(fadeAt('foliage', at, uniforms)).toBe(0);
    }
    for (const [x, z] of [
      [4, -2],
      [-4, -2],
      [3, 6],
      [-3, 6],
    ])
      expect(fadeAt('foliage', [x, DECK_Y, z])).toBe(1);
  });

  it('上り坂の先では、その地点の路面の高さを基準にする', () => {
    const uniforms = uniformsOf(false, 30, FRONT, 1);
    expect(fadeAt('overhead', [0, 10, -24], uniforms)).toBe(0);
    expect(fadeAt('overhead', [0, 13, -24], uniforms)).toBe(1);
  });

  it('先読みの外側は抜かない。向きが覆われなくなれば閉じる', () => {
    const uniforms = uniformsOf(false, 30, FRONT);
    expect(fadeAt('overhead', [0, DECK_Y, -45], uniforms)).toBe(0);
    updateSeeThroughUniforms(uniforms, { head: HEAD, radiusMeters: 12, nearCutMeters: 0, occluded: false }, 1);
    expect(fadeAt('overhead', AT[FRONT], uniforms)).toBe(0);
  });
});

describe('カメラのそばの面を抜く条件', () => {
  it('自機が隠れているときは自機よりカメラ側だけ、開始のズーム中は全部を抜く。地面は抜かない', () => {
    const camera = 60;
    const hidden = uniformsOf(true, camera);
    const top = cameraAt(camera).y - 5;
    expect(fadeAt('solid', [8, top, 12], hidden, camera)).toBe(1);
    expect(fadeAt('solid', [0, top, -1], hidden, camera)).toBe(0);
    const open = uniformsOf(false, camera);
    expect(fadeAt('solid', [0, top, 12], open, camera)).toBe(0);
    open.uNearCutAlways.value = 1;
    expect(fadeAt('solid', [0, top, -1], open, camera)).toBeGreaterThan(0);
    expect(fadeAt('ground', [8, top, 12], open, camera)).toBe(0);
  });
});

describe('面の種類の割り当て', () => {
  it('印の付いたグループの中は同じ種類になり、印の無い物は頭上の物、除外の印がある物は差し込まない', () => {
    const materials = [0, 1, 2, 3].map(() => new THREE.MeshLambertMaterial());
    const [ground, solid, plain, skipped] = materials.map((m) => new THREE.Mesh(new THREE.BoxGeometry(), m));
    const pads = new THREE.Group().add(ground);
    pads.userData.seeThroughKind = 'ground';
    solid.userData.seeThroughKind = 'solid';
    skipped.userData.noSeeThrough = true;
    applySeeThroughToGroup(new THREE.Group().add(pads, solid, plain, skipped), createSeeThroughUniforms());
    expect(materials.map((m) => /see-through-?\w*/.exec(m.customProgramCacheKey())?.[0])).toEqual([
      'see-through-ground',
      'see-through-solid',
      'see-through-overhead',
      undefined,
    ]);
    const { vertexShader, fragmentShader } = THREE.ShaderLib.lambert;
    const sources = materials.slice(0, 3).map((m) => compileShader(m, vertexShader, fragmentShader).fragmentShader);
    expect(new Set(sources).size).toBe(3);
    for (const source of sources) expect(source).toContain('discard');
  });
});
