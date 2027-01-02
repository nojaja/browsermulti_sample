import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CROW_FLOCK_MAX,
  type CrowPose,
  type CrowRoost,
  type CrowThreat,
  crowBirdPose,
  crowShadowOffset,
} from '../../../src/domain/vfx/crows';
import {
  CROW_SHADOW_OPACITY,
  CROW_TEXTURE_CELL,
  CROW_TEXTURE_FRAMES,
  type CrowActorSource,
  CrowFlockRenderer,
  createCrowTextureData,
  getCrowTexture,
  inEllipse,
} from '../../../src/game-app/engine/world/CrowFlockRenderer';
import { getLiveSun } from '../../../src/map/lighting/SunShadow';

/** 止まり場 2 か所（屋上と街路） */
const ROOSTS: CrowRoost[] = [
  { x: 0, y: 0, z: 30, groundZ: 2 },
  { x: 200, y: 0, z: 2.1, groundZ: 2 },
];

/** 誰もいない探索元 */
const NOBODY: CrowActorSource = {
  /**
   * 誰もいない
   * @returns 常に false
   */
  findNearest: () => false,
};

/** 止まり場のすぐ東に人がいる探索元 */
const NEAR: CrowActorSource = {
  /**
   * 3m 東に人がいる
   * @param x 調べる x
   * @param y 調べる y
   * @param _radius 半径
   * @param out 結果
   * @returns 常に true
   */
  findNearest: (x, y, _radius, out) => {
    out.x = x + 3;
    out.y = y + 1;
    return true;
  },
};

/**
 * FNV-1a ハッシュ（テクスチャの画素の固定値比較用）
 * @param data 画素
 * @returns ハッシュ
 */
function fnv1a(data: Uint8Array): number {
  let h = 0x811c9dc5;
  for (const b of data) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h;
}

/**
 * コマ内の 1 画素の RGBA
 * @param data 画素
 * @param frame コマ
 * @param px 横
 * @param py 縦
 * @returns RGBA
 */
function pixel(data: Uint8Array, frame: number, px: number, py: number): number[] {
  const w = CROW_TEXTURE_CELL * CROW_TEXTURE_FRAMES;
  const i = (py * w + frame * CROW_TEXTURE_CELL + px) * 4;
  return Array.from(data.slice(i, i + 4));
}

/**
 * 頂点シェーダ差し込みを実行する
 * @param mat マテリアル
 * @returns 差し込み後のシェーダ
 */
function compile(mat: THREE.Material): { uniforms: Record<string, { value: number }>; vertexShader: string } {
  const shader = {
    uniforms: {} as Record<string, { value: number }>,
    vertexShader: '#include <common>\n#include <uv_vertex>',
  };
  mat.onBeforeCompile(shader as never, undefined as never);
  return shader;
}

/**
 * 描かれるはずの鳥の姿勢を描画順に求める
 * @param r 描画
 * @param time 経過時間 [s]
 * @returns 姿勢と位相
 */
function visiblePoses(r: CrowFlockRenderer, time: number): { pose: CrowPose; phase: number }[] {
  return r.flocks.flatMap((flock) =>
    flock.birds.flatMap((bird) => {
      const pose: CrowPose = { x: 0, y: 0, z: 0, heading: 0, flying: false, heightAboveGround: 0, groundZ: 0 };
      return crowBirdPose(flock, bird, r.roosts[flock.roost], time, pose) ? [{ pose, phase: bird.phase }] : [];
    }),
  );
}

/**
 * 鳥のインスタンスの向き・位置・羽ばたき属性を確かめる
 * @param r 描画
 * @param i 番号
 * @param pose 姿勢
 * @param phase 位相
 */
function expectBirdInstance(r: CrowFlockRenderer, i: number, pose: CrowPose, phase: number): void {
  const m4 = new THREE.Matrix4();
  r.birdMesh.getMatrixAt(i, m4);
  const e = m4.elements;
  const want = [Math.cos(pose.heading), Math.sin(pose.heading), pose.x, pose.z, pose.y];
  [e[0], e[2], e[12], e[13], e[14]].forEach((v, k) => expect(v).toBeCloseTo(want[k], 4));
  const anim = r.birdMesh.geometry.getAttribute('aCrow') as THREE.InstancedBufferAttribute;
  expect([anim.getX(i), anim.getY(i)]).toEqual([pose.flying ? 1 : 0, Math.fround(phase)]);
}

/**
 * 影のインスタンスが太陽の向きへずれ、地面すれすれにあることを確かめる
 * @param r 描画
 * @param i 番号
 * @param pose 飛んでいる鳥の姿勢
 */
function expectShadowInstance(r: CrowFlockRenderer, i: number, pose: CrowPose): void {
  const off: CrowThreat = { x: 0, y: 0 };
  crowShadowOffset(pose.heightAboveGround, off, getLiveSun());
  const m4 = new THREE.Matrix4();
  r.shadowMesh.getMatrixAt(i, m4);
  const want = [pose.x + off.x, pose.groundZ + 0.06, pose.y + off.y];
  [m4.elements[12], m4.elements[13], m4.elements[14]].forEach((v, k) => expect(v).toBeCloseTo(want[k], 4));
  expect((r.shadowMesh.geometry.getAttribute('aCrow') as THREE.InstancedBufferAttribute).getX(i)).toBe(1);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('カラスのテクスチャ', () => {
  it('楕円の判定は中心からのずれで測り、縁ちょうどを含む', () => {
    expect(inEllipse(2, 0, 1, 0, 1, 1)).toBe(true);
    expect(inEllipse(3, 0, 1, 0, 1, 1)).toBe(false);
    expect(inEllipse(1, 3, 1, 0, 2, 3)).toBe(true);
  });

  it('3 コマの画素は固定値（体・頭・尾・翼・背中の艶）', () => {
    const data = createCrowTextureData();
    expect(fnv1a(data)).toBe(705773589);
    // 背中の艶（中央）と艶のない地の色
    expect(pixel(data, 2, 16, 17)).toEqual([27, 31, 44, 255]);
    expect(pixel(data, 2, 0, 0)).toEqual([22, 23, 30, 0]);
  });

  it('共有テクスチャは 3 コマを横に並べ、生成時に送信の印を付ける', () => {
    const tex = getCrowTexture();
    expect(tex).toBe(getCrowTexture());
    expect(tex.image.width).toBe(CROW_TEXTURE_CELL * CROW_TEXTURE_FRAMES);
    expect(tex.image.height).toBe(CROW_TEXTURE_CELL);
    expect(tex.version).toBeGreaterThan(0);
  });
});

describe('カラスの群れの描画の構成', () => {
  it('鳥と影のメッシュ・属性・マテリアルを用意し、元のジオメトリだけを破棄する', () => {
    const disposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');
    const r = new CrowFlockRenderer(ROOSTS, 5);
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    const capacity = ROOSTS.length * CROW_FLOCK_MAX;
    for (const m of [r.birdMesh, r.shadowMesh]) {
      expect(m.instanceMatrix.count).toBe(capacity);
      const anim = m.geometry.getAttribute('aCrow') as THREE.InstancedBufferAttribute;
      expect(anim.array.length).toBe(capacity * 2);
      expect(m.frustumCulled).toBe(false);
      expect(m.userData.noOcclusion).toBe(true);
      expect((m.material as THREE.MeshBasicMaterial).map).toBe(getCrowTexture());
    }
    expect(r.birdMesh.geometry.getAttribute('aCrow')).not.toBe(r.shadowMesh.geometry.getAttribute('aCrow'));
    expect(r.birdMesh.name).toBe('crowBirds');
    expect(r.shadowMesh.name).toBe('crowShadows');
    const birdMat = r.birdMesh.material as THREE.MeshLambertMaterial;
    expect(birdMat.alphaTest).toBe(0.5);
    expect(birdMat.side).toBe(THREE.DoubleSide);
    expect(birdMat.customProgramCacheKey()).toBe('crow-bird');
    const shadowMat = r.shadowMesh.material as THREE.MeshBasicMaterial;
    expect(shadowMat.transparent).toBe(true);
    expect(shadowMat.opacity).toBe(CROW_SHADOW_OPACITY);
    expect(shadowMat.depthWrite).toBe(false);
    expect(shadowMat.fog).toBe(false);
    expect(shadowMat.color.getHex()).toBe(0);
    expect(shadowMat.customProgramCacheKey()).toBe('crow-shadow');
    const vs = compile(shadowMat).vertexShader;
    expect(
      vs.startsWith('#include <common>\nuniform float uCrowTime;\nattribute vec2 aCrow;\n#include <uv_vertex>\n'),
    ).toBe(true);
    expect(vs.endsWith(`vMapUv.x = (vMapUv.x + crowFrame) / ${CROW_TEXTURE_FRAMES.toFixed(1)};`)).toBe(true);
    r.dispose();
  });

  it('経過時間を足し込んで uniform へ渡す', () => {
    const r = new CrowFlockRenderer(ROOSTS, 5);
    const shader = compile(r.birdMesh.material as THREE.Material);
    r.update(0.25, NOBODY);
    r.update(0.5, NOBODY);
    expect(shader.uniforms.uCrowTime.value).toBe(0.75);
    r.dispose();
  });

  it('破棄でジオメトリとマテリアルを解放する', () => {
    const r = new CrowFlockRenderer(ROOSTS, 5);
    const spies = [r.birdMesh, r.shadowMesh].flatMap((m) => [
      vi.spyOn(m.geometry, 'dispose'),
      vi.spyOn(m.material as THREE.Material, 'dispose'),
    ]);
    r.dispose();
    for (const s of spies) expect(s).toHaveBeenCalledTimes(1);
  });
});

describe('時間帯の切り替え', () => {
  it('時間内で始まれば止まり場にいる', () => {
    const r = new CrowFlockRenderer(ROOSTS, 5);
    r.update(0.1, NOBODY, true);
    for (const f of r.flocks) expect(f.state).toBe('perched');
    r.dispose();
  });

  it('時間外で始まれば画面外に置き、時間に入った瞬間だけ現れる待ち時間を引き直す', () => {
    const r = new CrowFlockRenderer(ROOSTS, 5);
    r.update(0.1, NOBODY, false);
    for (const f of r.flocks) expect([f.state, f.respawnTimer]).toEqual(['away', 0]);
    r.update(0.1, NOBODY, true);
    const waiting = r.flocks.filter((f) => f.state === 'away').map((f) => f.respawnTimer);
    expect(waiting.length).toBeGreaterThan(0);
    for (const t of waiting) expect(t).toBeGreaterThan(0);
    r.update(0, NOBODY, true);
    expect(r.flocks.filter((f) => f.state === 'away').map((f) => f.respawnTimer)).toEqual(waiting);
    r.dispose();
  });
});

describe('鳥と影のインスタンス', () => {
  it('止まる面の関数は止まり場が変わったときだけ呼ぶ', () => {
    const perch = vi.fn(() => 3);
    const r = new CrowFlockRenderer(ROOSTS, 5, perch);
    r.update(0.1, NOBODY);
    const calls = perch.mock.calls.length;
    expect(calls).toBe(r.flocks.reduce((n, f) => n + f.birds.length, 0));
    r.update(0.1, NOBODY);
    expect(perch).toHaveBeenCalledTimes(calls);
    r.dispose();
  });

  it('飛ぶ鳥は向き・位置・羽ばたき属性を書き、影は太陽の向きへずらして地面すれすれに置く', () => {
    const r = new CrowFlockRenderer(ROOSTS, 5);
    const versions = [r.birdMesh, r.shadowMesh].map((m) => [
      m.instanceMatrix.version,
      (m.geometry.getAttribute('aCrow') as THREE.BufferAttribute).version,
    ]);
    let time = 0;
    for (let i = 0; i < 8; i++) {
      r.update(0.25, NEAR);
      time += 0.25;
    }
    [r.birdMesh, r.shadowMesh].forEach((m, k) => {
      expect(m.instanceMatrix.version).toBeGreaterThan(versions[k][0]);
      expect((m.geometry.getAttribute('aCrow') as THREE.BufferAttribute).version).toBeGreaterThan(versions[k][1]);
    });
    const posed = visiblePoses(r, time);
    posed.forEach(({ pose, phase }, i) => expectBirdInstance(r, i, pose, phase));
    const flying = posed.filter(({ pose }) => pose.flying);
    flying.forEach(({ pose }, i) => expectShadowInstance(r, i, pose));
    expect(r.birdMesh.count).toBe(posed.length);
    expect(r.shadowMesh.count).toBe(flying.length);
    expect(flying.length).toBeGreaterThan(0);
    r.dispose();
  });
});
