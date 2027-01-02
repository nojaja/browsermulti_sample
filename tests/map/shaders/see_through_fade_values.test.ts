import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  attachSeeThroughShader,
  CEILING_LANE_COUNT,
  CEILING_LANE_STEPS,
  computeNearCutFade,
  computeSeeThroughFade,
  createSeeThroughUniforms,
  detectCameraOcclusion,
  SEE_THROUGH_FRAGMENT_HEADER,
  type SeeThroughKind,
  type SeeThroughUniforms,
  seeThroughCutout,
  updateSeeThroughUniforms,
} from '../../../src/map/shaders/SeeThroughShader';

type Offset = [number, number, number];

/** 自機の頭（原点からずらし、座標の取り違えを見つける） */
const HEAD = new THREE.Vector3(10, 2, -5);
/** 自機から見たカメラの位置（水平の向きは東 0.6・南 0.8） */
const CAMERA: Offset = [6, 20, 8];
/** カメラと自機を結ぶ線の、頭から 10m 上の点 */
const ON_LINE: Offset = [3, 10, 4];

/**
 * 自機が隠れていて、範囲の縁とカメラのそばの条件が効かない状態
 * @param reachMeters 見せる範囲の半径 [m]
 * @returns ユニフォーム
 */
function hidden(reachMeters = 1000): SeeThroughUniforms {
  const uniforms = createSeeThroughUniforms();
  uniforms.uPlayerHead.value.copy(HEAD);
  uniforms.uReachMeters.value = reachMeters;
  uniforms.uOccludedFactor.value = 1;
  return uniforms;
}

/**
 * 抜き量（位置は自機の頭からの差で渡す）
 * @param kind 面の種類
 * @param at 画素の位置
 * @param uniforms 透かしの状態
 * @param camera カメラの位置
 * @returns 抜き量 (0..1)
 */
function fade(kind: SeeThroughKind, at: Offset, uniforms = hidden(), camera = CAMERA): number {
  const [point, eye] = [at, camera].map((v) => new THREE.Vector3(...v).add(HEAD));
  return computeSeeThroughFade(kind, point, eye, uniforms);
}

/**
 * 頭から 10m 上で、カメラと自機を結ぶ線から真横へ離れた点
 * @param meters 離す距離 [m]
 * @returns 位置
 */
function besideLine(meters: number): Offset {
  return [ON_LINE[0] - 0.8 * meters, ON_LINE[1], ON_LINE[2] + 0.6 * meters];
}

describe('カメラと自機を結ぶ線のそばの抜き量', () => {
  it('円錐の縁では半分になり、半径は頭からの高さで決まる', () => {
    // 半径 4m の 9 割の所
    expect(fade('ground', besideLine(3.6))).toBeCloseTo(0.5, 6);
    expect(fade('ground', besideLine(-3.6))).toBeCloseTo(0.5, 6);
    // 頭から 0.5m 上では半径 0.875m
    expect(fade('ground', [0.15 - 0.8 * 0.7875, 0.5, 0.2 + 0.6 * 0.7875])).toBeCloseTo(0.5, 6);
  });

  it('隠している地面が見せる範囲の縁にあるときは半分になる', () => {
    // 線から 3.6m 離れた画素は、自機から 7.2m 先の地面を隠す
    expect(fade('overhead', besideLine(3.6), hidden(7.2 / 0.85))).toBeCloseTo(0.5, 6);
  });

  it('建物は、カメラの側から外れた向きほど抜き量を下げる', () => {
    const sin = Math.sqrt(1 - 0.3 ** 2);
    const at: Offset = [5 * (0.6 * 0.3 - 0.8 * sin), 10, 5 * (0.8 * 0.3 + 0.6 * sin)];
    expect(fade('solid', at)).toBeCloseTo(0.5, 6);
  });

  it.each([-5, 0])('カメラの高さが頭から %i m なら抜かない', (height) => {
    expect(fade('overhead', [0, 10, 0], hidden(), [0, height, 0])).toBe(0);
    expect(fade('ground', [0, 10, 0], hidden(), [0, height, 0])).toBe(0);
  });

  it('真上にカメラがあっても、自機と同じ段の車は残す', () => {
    expect(fade('actor', [0, 3, 0], hidden(), [0, 20, 0])).toBe(0);
  });
});

describe('前と左右の天井の抜き量', () => {
  /**
   * 東 0.6・南 0.8 へ進み、1 つの向きだけに天井がある状態
   * @param lane 向き（0 = 前、1 = 左、2 = 右）
   * @param open 点ごとの開き具合
   * @returns ユニフォーム（自機は隠れていない）
   */
  function withLane(lane: number, open: (step: number) => number): SeeThroughUniforms {
    const uniforms = createSeeThroughUniforms();
    uniforms.uPlayerHead.value.copy(HEAD);
    uniforms.uLaneDir.value.set(0.6, 0.8);
    uniforms.uLaneFloor.value.fill(HEAD.y);
    for (let i = 0; i < CEILING_LANE_STEPS; i++) uniforms.uLaneOpen.value[i * CEILING_LANE_COUNT + lane] = open(i);
    return uniforms;
  }

  /**
   * 向きに沿った点（頭から 10m 上）
   * @param lane 向き
   * @param meters 向きに沿った距離 [m]
   * @returns 位置
   */
  function along(lane: number, meters: number): Offset {
    const [x, z] = [
      [0.6, 0.8],
      [0.8, -0.6],
      [-0.8, 0.6],
    ][lane];
    return [x * meters, 10, z * meters];
  }

  it.each([0, 1, 2])('向き %i の開き具合を、調べた点の間で補間する', (lane) => {
    const uniforms = withLane(lane, (step) => step / 10);
    // 1 点目は 4m 先。18m 先は 4 点目と 5 点目の中間
    expect(fade('overhead', along(lane, 18), uniforms)).toBeCloseTo(0.35, 6);
    // 最後の点より先は開き具合を保ったまま、44m で 0 になるまで下げる
    expect(fade('overhead', along(lane, 42), uniforms)).toBeCloseTo(0.45, 6);
    expect(fade('overhead', along(lane, 44), uniforms)).toBe(0);
  });

  it('自機の真上から抜き始め、後ろは抜かない', () => {
    const uniforms = withLane(0, () => 1);
    expect(fade('overhead', [0, 10, 0], uniforms)).toBe(1);
    expect(fade('overhead', along(0, -0.1), uniforms)).toBe(0);
  });

  it('道の幅の外側へ向かって下げる', () => {
    const uniforms = withLane(0, () => 1);
    const [x, y, z] = along(0, 20);
    for (const side of [7.5, -7.5]) {
      expect(fade('overhead', [x - 0.8 * side, y, z + 0.6 * side], uniforms)).toBeCloseTo(0.5, 6);
    }
  });
});

describe('カメラのそばの面の抜き量', () => {
  it('距離 0 が無効のときは、カメラの位置の面も抜かない', () => {
    expect(computeNearCutFade(0, 0)).toBe(0);
    expect(computeNearCutFade(8.5, 10)).toBeCloseTo(0.5, 6);
  });

  it('頭と同じ高さか、それより低い面は抜かない', () => {
    const uniforms = hidden();
    uniforms.uNearCutAlways.value = 1;
    uniforms.uNearCutMeters.value = 100;
    for (const y of [0, -1]) expect(fade('solid', [1, y, 1], uniforms)).toBe(0);
    expect(fade('solid', [1, 0.1, 1], uniforms)).toBe(1);
  });

  it('自機が隠れているときは、カメラ側へ 1m 出るまでの間に抜き量を上げる', () => {
    const uniforms = hidden();
    uniforms.uNearCutMeters.value = 100;
    expect(fade('actor', [0.3, 1, 0.4], uniforms)).toBeCloseTo(0.5, 6);
  });
});

describe('シェーダと毎フレームの更新', () => {
  it('シェーダの式は参照実装と同じ定数を使い、面の種類ごとに決めた処理だけを入れる', () => {
    expect(SEE_THROUGH_FRAGMENT_HEADER).toMatchSnapshot('header');
    for (const kind of ['ground', 'solid', 'overhead', 'foliage', 'actor'] as const) {
      expect(seeThroughCutout(kind)).toMatchSnapshot(kind);
    }
  });

  it('コンパイル前に付け直しても、その後のコンパイル結果を次の付け直しで差し替える', () => {
    const material = new THREE.MeshLambertMaterial();
    const [first, second, third] = [0, 1, 2].map(() => createSeeThroughUniforms());
    attachSeeThroughShader(material, first);
    attachSeeThroughShader(material, second);
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: THREE.ShaderLib.lambert.vertexShader,
      fragmentShader: THREE.ShaderLib.lambert.fragmentShader,
    };
    material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(shader.uniforms.uPlayerHead).toBe(second.uPlayerHead);
    attachSeeThroughShader(material, third);
    expect(shader.uniforms.uPlayerHead).toBe(third.uPlayerHead);
  });

  it('天井の開き具合は時間で近づけ、点の数は変えない', () => {
    const uniforms = createSeeThroughUniforms();
    const count = CEILING_LANE_STEPS * CEILING_LANE_COUNT;
    const ceilings = { heading: 0, floors: Array(count).fill(1), covered: Array(count).fill(true) };
    const state = { head: HEAD, radiusMeters: 14, nearCutMeters: 0, occluded: false, ceilings };
    updateSeeThroughUniforms(uniforms, { ...state, nearCutAlways: true }, 1 / 24);
    expect(uniforms.uLaneOpen.value).toEqual(Array(count).fill(0.5));
    expect(uniforms.uNearCutAlways.value).toBe(1);
    updateSeeThroughUniforms(uniforms, state, 1 / 24);
    expect(uniforms.uLaneOpen.value).toEqual(Array(count).fill(0.75));
    expect(uniforms.uNearCutAlways.value).toBe(0);
  });

  it('遮蔽の判定は建物も数え、天井だけを調べるときは建物を除く', () => {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 10), new THREE.MeshBasicMaterial());
    roof.position.y = 10;
    roof.updateMatrixWorld();
    const [eye, target] = [new THREE.Vector3(0, 30, 0), new THREE.Vector3()];
    expect(detectCameraOcclusion(eye, target, roof, true)).toBe(true);
    roof.userData.seeThroughKind = 'solid';
    expect(detectCameraOcclusion(eye, target, roof)).toBe(true);
    expect(detectCameraOcclusion(eye, target, roof, true)).toBe(false);
  });
});
